// H4 v2 voicing helpers: pure functions, no DOM, no network, no dependencies.
// Every function is a re-implementation of an idea from MIT/0BSD code; no file was copied. Credits are repeated in README.md.

// ---------------------------------------------------------------------------------
// YIN voicing score.
// Idea from Tokk `core/continuous/pitch.ts` (https://github.com/subniin/tokk, MIT licence):
// squared-difference function, cumulative-mean-normalised difference (CMND), first dip under a threshold inside a lag range.
// Original method: de Cheveigné & Kawahara, "YIN, a fundamental frequency estimator", JASA 2002, section II.
// Differences from Tokk: runs on 16 kHz raw PCM without down-sampling or low-pass, takes explicit lag bounds,
// and returns the score 1 − CMND at the dip instead of a frequency.
// ---------------------------------------------------------------------------------
export function createYin(winSamples, lagMin, lagMax) {
  const L = lagMax + 1, W = winSamples - L;            // integration length; the extra lag lets us see whether the dip keeps falling
  if (W <= 0) throw new Error('YIN window too short for lag range');
  const cmnd = new Float64Array(L + 1);
  const out = { open: 0, hold: 0, show: 0, lag: 0, valid: false };
  function compute(x) {
    let run = 0; cmnd[0] = 1;
    for (let tau = 1; tau <= L; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const d = x[i] - x[i + tau]; s += d * d; }
      run += s;
      cmnd[tau] = run > 1e-12 ? tau * s / run : 1;      // all-zero input: no periodicity
    }
  }
  // first dip below thr, then walk down to the local minimum. Returns the lag or 0.
  function firstDip(thr) {
    for (let tau = lagMin; tau <= lagMax; tau++) {
      if (cmnd[tau] < thr) {
        while (tau + 1 <= L && cmnd[tau + 1] < cmnd[tau]) tau++;
        return tau <= lagMax ? tau : 0;
      }
    }
    return 0;
  }
  // thresholds are CMND ceilings: openThr = 1 − YIN_OPEN_SCORE, holdThr = 1 − YIN_CLOSE_SCORE, showThr = 1 − YIN_SHOW_MIN_SCORE.
  // Returns a shared object; copy the numbers out before the next call.
  function analyze(x, openThr, holdThr, showThr) {
    compute(x);
    const lo = firstDip(openThr), lh = firstDip(holdThr), ls = firstDip(showThr);
    out.open = lo ? 1 - cmnd[lo] : 0; out.hold = lh ? 1 - cmnd[lh] : 0; out.show = ls ? 1 - cmnd[ls] : 0;
    out.lag = ls || lh || lo; out.valid = true;
    return out;
  }
  return { analyze, cmnd, lagMin, lagMax, winSamples };
}

// ---------------------------------------------------------------------------------
// Spectral flatness.
// Formula from Meyda `src/extractors/spectralFlatness.ts` (https://github.com/meyda/meyda, MIT licence):
// geometric mean / arithmetic mean of the AMPLITUDE spectrum. Differences: restricted to [minHz, maxHz],
// amplitudes are floored at relEps × max amplitude before the log (Meyda has no epsilon), all-zero spectrum returns null.
// vj-core.js keeps its FFT power array private, so this builds the same spectrum again: same Hamming window, same 512-point FFT,
// same pre-emphasised 400-sample frame that VJ.mfcc receives, so the numbers equal the "existing FFT power".
// ---------------------------------------------------------------------------------
export function createFlatness(frameLen, nfft, sampleRate) {
  const re = new Float64Array(nfft), im = new Float64Array(nfft), rev = new Uint16Array(nfft), win = new Float64Array(frameLen);
  const bits = Math.round(Math.log2(nfft));
  for (let i = 0; i < frameLen; i++) win[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (frameLen - 1));
  for (let i = 0; i < nfft; i++) { let r = 0; for (let b = 0, x = i; b < bits; b++, x >>= 1) r = (r << 1) | (x & 1); rev[i] = r; }
  const cosT = new Float64Array(nfft / 2), sinT = new Float64Array(nfft / 2);
  for (let k = 0; k < nfft / 2; k++) { cosT[k] = Math.cos(-2 * Math.PI * k / nfft); sinT[k] = Math.sin(-2 * Math.PI * k / nfft); }
  const pow = new Float64Array(nfft / 2 + 1);
  function spectrum(frame) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < frameLen; i++) re[rev[i]] = frame[i] * win[i];
    for (let size = 2; size <= nfft; size <<= 1) {
      const half = size >> 1, step = nfft / size;
      for (let s = 0; s < nfft; s += size) for (let j = 0; j < half; j++) {
        const wr = cosT[j * step], wi = sinT[j * step], a = s + j, b = a + half;
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
    for (let k = 0; k <= nfft / 2; k++) pow[k] = re[k] * re[k] + im[k] * im[k];
    return pow;
  }
  function flatness(frame, minHz, maxHz, relEps) {
    const p = spectrum(frame), k0 = Math.max(1, Math.ceil(minHz * nfft / sampleRate)), k1 = Math.min(nfft / 2, Math.floor(maxHz * nfft / sampleRate));
    let amax = 0; for (let k = k0; k <= k1; k++) { const a = Math.sqrt(p[k]); if (a > amax) amax = a; }
    if (!(amax > 0)) return null;
    const eps = relEps * amax; let sumLog = 0, sum = 0, n = 0;
    for (let k = k0; k <= k1; k++) { const a = Math.max(Math.sqrt(p[k]), eps); sumLog += Math.log(a); sum += a; n++; }
    return n ? Math.exp(sumLog / n) / (sum / n) : null;
  }
  return { flatness, spectrum, nfft };
}

// ---------------------------------------------------------------------------------
// Adaptive noise floor.
// Idea from Tokk `core/segment.ts` (https://github.com/subniin/tokk, MIT licence): the floor drops instantly to a lower level
// and rises with a first-order EMA of time constant NOISE_FLOOR_RISE_TIME_CONSTANT_MS (1000 ms there). The caller decides
// which frames may update it (gate closed, frame unvoiced); this function only does the arithmetic.
// ---------------------------------------------------------------------------------
export function updateFloor(floor, db, dtMs, riseMs, minDb) {
  if (db <= floor) return Math.max(minDb, db);
  return floor + (1 - Math.exp(-dtMs / Math.max(1, riseMs))) * (db - floor);
}

// ---------------------------------------------------------------------------------
// Unknown-sound distance.
// Idea from Tokk `core/classify/knn.ts` (https://github.com/subniin/tokk, MIT licence): a per-label distance threshold taken
// from the p95 of the training distances, times DISTANCE_THRESHOLD_FACTOR (1.5). Here the distance is the Mahalanobis d² of the
// existing shared-variance diagonal Gaussian (VJ.fitGauss model), not a k-nearest-neighbour distance.
// ---------------------------------------------------------------------------------
export function mahalanobis2(model, c, k) {
  let s = 0; for (let j = 0; j < model.vars.length; j++) s += (c[j + 1] - model.mu[k][j]) ** 2 / model.vars[j];
  return s;
}
export function classD2p95(model, framesPerClass, percentile, pctl) {
  return framesPerClass.map((fr, k) => pctl(fr.map(f => mahalanobis2(model, f.c, k)), percentile));
}

// =================================================================================
// v4 · rain-proof segmentation (kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md, "Âm thanh trong mưa").
// Pure functions again: no DOM, no clock, no network. app.js feeds one hop (10 ms) at a time and reads events back; the calibration
// teaching step consumes the SAME events and the SAME judge in app.js, so a burst that teaching accepts is a burst the runtime would segment.
// Ideas reused (re-implemented, nothing copied): noise floor with instant fall + EMA rise and a speech-free sample window from Tokk core/segment.ts
// (https://github.com/subniin/tokk, MIT licence); spectral flatness of the noise baseline compared with the burst (Meyda formula, MIT licence).
// =================================================================================
const quantile = (arr, p) => { if (!arr.length) return NaN; const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]; };
const medianOf = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Noise model: a ring of the last NOISE_WINDOW_MS (≤ 200 hops) of hops that are NOT speech. Every NOISE_UPDATE_MS the floor follows the p70 of the ring:
// down at once, up with an EMA of FLOOR_RISE_MS. With fewer than NOISE_MIN_SAMPLES the last floor is kept (the calibration seed, or the initial value).
// The same ring gives the spectral-flatness baseline (median B and MAD of SFM): usable only with enough samples, B ≥ SFM_BASE_MIN and MAD ≤ SFM_BASE_MAD_MAX.
export function createNoiseModel(C, IMPL) {
  const ring = []; let floor = IMPL.FLOOR_INITIAL_DB, seeded = false, lastUpd = -1e9;
  return {
    seed(db) { floor = Math.max(IMPL.FLOOR_MIN_DB, db); seeded = true; ring.length = 0; },
    reset() { floor = IMPL.FLOOR_INITIAL_DB; seeded = false; ring.length = 0; lastUpd = -1e9; },
    add(t, db, sfm) { ring.push({ t, db, sfm }); const cut = t - C.NOISE_WINDOW_MS; while (ring.length && (ring[0].t < cut || ring.length > IMPL.NOISE_RING_MAX)) ring.shift(); },
    update(t) {
      if (t - lastUpd < C.NOISE_UPDATE_MS) return; lastUpd = t;
      if (ring.length < C.NOISE_MIN_SAMPLES) return;
      const p = quantile(ring.map(r => r.db), C.FLOOR_SEED_QUANTILE);
      floor = p <= floor ? Math.max(IMPL.FLOOR_MIN_DB, p) : updateFloor(floor, p, C.NOISE_UPDATE_MS, C.FLOOR_RISE_MS, IMPL.FLOOR_MIN_DB);
    },
    sfmBase() {
      const v = ring.filter(r => r.sfm != null).map(r => r.sfm), n = v.length;
      if (!n) return { n: 0, B: null, mad: null, ok: false };
      const B = medianOf(v), mad = medianOf(v.map(x => Math.abs(x - B)));
      return { n, B, mad, ok: n >= C.NOISE_MIN_SAMPLES && B >= C.SFM_BASE_MIN && mad <= C.SFM_BASE_MAD_MAX };
    },
    get floor() { return floor; }, get seeded() { return seeded; }, get size() { return ring.length; },
  };
}

// Segmenter. One hop = { n (consecutive integer), t (ms), db, yinOpen, yinHold, sfm|null, warm, contiguous, ...payload }; payload fields are kept for held hops only.
//   strong = loud (db ≥ floor + ENERGY_OPEN_DB) and YIN open score ≥ YIN_OPEN_SCORE      → ONSET_HOPS strong hops in a row start a run at the FIRST strong hop
//   holds  = db ≥ floor + ENERGY_HOLD_DB and YIN hold score ≥ YIN_CLOSE_SCORE            → a run lives while holds keep coming; END_CONFIRM_HOPS without a hold end it
// There is no force-close: a note that keeps holding past BURST_MAX_MS is rejected once ('too-long') and the utterance is quarantined until END_CONFIRM_HOPS hops
// pass without a hold. Pre-silence is measured from the last hold before the streak of strong hops began; failing it rejects once and quarantines the utterance.
// Events returned by push(): { type:'start', t, preSilence } and { type:'end', reason|null, b } where b is the burst summary (held hops only feed SFM, MFCC, votes).
// vetoT: end time of the latest streak of VETO_HOPS hops with YIN hold ≥ YIN_CLOSE_SCORE and db ≥ floor + VETO_DB, independent of runs and labels (Voice-Rest veto).
export function createSegmenter(C, IMPL) {
  const noise = createNoiseModel(C, IMPL), hopMs = IMPL.HOP_MS;
  let run = null, quarantine = true, quiet = 0, streak = 0, streakFirst = null, streakHops = [], streakPre = -Infinity, lastHoldT = -Infinity, vetoRun = 0, vetoT = -1e9, last = { strong: false, holds: false };
  const summary = r => {
    const held = r.held, lastH = r.lastHold || r.first, span = lastH.n - r.first.n + 1, sf = held.map(x => x.sfm).filter(v => v != null);
    return { tOnset: r.first.t, lastOpenT: lastH.t, durMs: span * hopMs, n: span, nVoiced: held.length, voicedFrac: held.length / span,
      sfmMed: sf.length ? medianOf(sf) : null, sfmCoverage: held.length ? sf.length / held.length : 0, sfmBase: r.sfmBase, floorAtOnset: r.floorAtOnset,
      meanAboveFloor: held.reduce((a, x) => a + x.db - r.floorAtOnset, 0) / Math.max(1, held.length), preSilence: r.preSilence, frames: held.slice(0, IMPL.BURST_FRAMES_MAX) };
  };
  const clear = () => { run = null; streak = 0; quarantine = true; quiet = 0; vetoRun = 0; };
  function push(h) {
    const ev = []; last = { strong: false, holds: false };
    if (!h.warm || !h.contiguous) { if (run) ev.push({ type: 'end', reason: 'stream-gap', b: summary(run) }); clear(); return ev; }
    const floor = run ? run.floorAtOnset : noise.floor, maxHops = Math.round(C.BURST_MAX_MS / hopMs), endHops = C.END_CONFIRM_HOPS;
    const strong = h.db >= floor + C.ENERGY_OPEN_DB && h.yinOpen >= C.YIN_OPEN_SCORE, holds = h.db >= floor + C.ENERGY_HOLD_DB && h.yinHold >= C.YIN_CLOSE_SCORE;
    last = { strong, holds };
    if (strong) { if (streak === 0) { streakFirst = h; streakPre = lastHoldT; streakHops = []; } streakHops.push(h); streak++; } else streak = 0;   // streakPre = last hold BEFORE this streak (−Infinity when there was none since reset: preSilence is then Infinity, which callers log as null)
    vetoRun = h.yinHold >= C.YIN_CLOSE_SCORE && h.db >= noise.floor + C.VETO_DB ? vetoRun + 1 : 0; if (vetoRun >= C.VETO_HOPS) vetoT = h.t;
    if (holds) { quiet = 0; lastHoldT = h.t; } else quiet++;
    if (quarantine && quiet >= endHops) quarantine = false;
    if (!quarantine) {
      if (!run) {
        if (streak >= C.ONSET_HOPS) {
          const pre = streakFirst.t - streakPre;
          if (pre < C.PRE_SILENCE_MS) {
            ev.push({ type: 'end', reason: 'pre-silence', b: { tOnset: streakFirst.t, lastOpenT: h.t, durMs: 0, n: 0, nVoiced: 0, voicedFrac: 0, sfmMed: null, sfmCoverage: 0, sfmBase: null, floorAtOnset: floor, meanAboveFloor: 0, preSilence: pre, frames: [] } });
            quarantine = true; quiet = 0; streak = 0;
          } else {
            run = { first: streakFirst, lastHold: h, held: streakHops.slice(), floorAtOnset: noise.floor, sfmBase: noise.sfmBase(), preSilence: pre };   // every strong hop of the streak is a hold hop (YIN open ⇒ hold), so the run starts with all of them, whatever ONSET_HOPS is
            ev.push({ type: 'start', t: streakFirst.t, preSilence: pre });
          }
        }
      } else if (holds) {
        run.held.push(h); run.lastHold = h;
        if (h.n - run.first.n + 1 > maxHops) { ev.push({ type: 'end', reason: 'too-long', b: summary(run) }); run = null; quarantine = true; quiet = 0; streak = 0; }
      } else if (h.n - run.lastHold.n >= endHops) { ev.push({ type: 'end', reason: null, b: summary(run) }); run = null; }
    }
    if (!run && !quarantine && h.yinHold < C.YIN_CLOSE_SCORE && h.t - lastHoldT >= 60) noise.add(h.t, h.db, h.sfm);   // speech-free hops only
    noise.update(h.t);
    return ev;
  }
  return { push, noise, reset(keepNoise) { clear(); lastHoldT = -Infinity; vetoT = -1e9; if (!keepNoise) noise.reset(); },
    get running() { return run !== null; }, get quarantined() { return quarantine; }, get last() { return last; }, get vetoT() { return vetoT; }, get lastHoldT() { return lastHoldT; }, get streak() { return streak; } };
}
