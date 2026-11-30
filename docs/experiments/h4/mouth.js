// H4 v4 personal mouth classifier. Pure module: no DOM, no clock, no network, no dependencies. Numbers are hypotheses until the V4 mouth test has run (km/findings.md).
// Source: kiroween-research/runs/2026-11-30-clutch-undo/km/findings.md. Ideas reused (re-implemented, no code copied):
//  · Lip-gap geometry (inner-lip gap / mouth width, "MAR") and hysteresis on an open-mouth score: Tracky Mouse core/src/gestures.js detectMouthOpen
//    (https://github.com/1j01/tracky-mouse, MIT licence). Differences: 3D distances normalised by the inter-ocular distance (landmarks 33–263), averaged over three lip pairs.
//  · Personal classifier with negative classes and a per-class reject distance of p95 × 1.5 plus a standard-deviation floor: Tokk core/classify/knn.ts and core/constants.ts
//    (https://github.com/subniin/tokk, MIT licence). Differences: nearest class CENTROID in z-scored space (not k-nearest neighbours); training takes < 5 ms.
// Landmarks used (MediaPipe Face Mesh topology, inner lips): 13/14 centre pair, 78/308 mouth corners, 81–178 and 311–402 side pairs, 33/263 outer eye corners.
const med = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]; };

export const MOUTH_CLASSES = ['rest', 'open', 'talk', 'smile'];       // head-down takes are stored under rest / open (flag `down`), not as a new class (km, step 6)
const BLEND = ['jawOpen', 'mouthClose', 'mouthFunnel', 'mouthPucker', 'mouthSmile', 'mouthStretch', 'mouthLowerDown', 'mouthPress'];
export const FEATURE_NAMES = ['khe/IOD', 'rộng/IOD', 'MAR', ...BLEND];

// One 11-number vector per camera frame. lms = normalised landmarks (x,y in 0..1, z on the x scale: ASSUMPTION, km could not open the documentation), vw/vh = video pixels,
// cats = MediaPipe blendshape categories. Returns { x, iod, missing } or null when the landmarks are not usable.
export function mouthFeatures(lms, vw, vh, cats) {
  if (!lms || lms.length < 403) return null;
  const P = i => lms[i], d = (a, b) => Math.hypot((P(a).x - P(b).x) * vw, (P(a).y - P(b).y) * vh, ((P(a).z || 0) - (P(b).z || 0)) * vw);
  const iod = d(33, 263); if (!(iod > 1)) return null;
  const gap = (d(81, 178) + d(13, 14) + d(311, 402)) / 3, wid = d(78, 308);
  const map = {}; for (const c of cats || []) map[c.categoryName] = c.score;
  const missing = [], val = n => {
    if (n in map) return map[n];
    const l = map[n + 'Left'], r = map[n + 'Right'];
    if (l !== undefined || r !== undefined) return ((l || 0) + (r || 0)) / ((l !== undefined && r !== undefined) ? 2 : 1);
    missing.push(n); return 0;
  };
  const x = new Float64Array(3 + BLEND.length); x[0] = gap / iod; x[1] = wid / iod; x[2] = wid > 1e-6 ? gap / wid : 0;
  BLEND.forEach((n, i) => { x[3 + i] = val(n); });
  return { x, iod, missing };
}

// samples: [{ x, label (one of MOUTH_CLASSES), down }]. Needs >= opt.minFrames per class. The last 20% of each class (in recording order) is held out to report
// how often an open mouth is mistaken for talking or smiling (km: > 10% → tell the user to open a little wider).
export function trainMouth(samples, opt) {
  const D = samples.length ? samples[0].x.length : 0, counts = {}; for (const c of MOUTH_CLASSES) counts[c] = samples.filter(s => s.label === c).length;
  const few = MOUTH_CLASSES.filter(c => counts[c] < opt.minFrames);
  if (few.length) return { ok: false, msg: `Thiếu khung cho: ${few.map(c => `${c} ${counts[c]}/${opt.minFrames}`).join(', ')}.`, counts };
  const mean = new Float64Array(D), std = new Float64Array(D);
  for (const s of samples) for (let j = 0; j < D; j++) mean[j] += s.x[j] / samples.length;
  for (let j = 0; j < D; j++) {
    let v = 0, mn = Infinity, mx = -Infinity;
    for (const s of samples) { v += (s.x[j] - mean[j]) ** 2; if (s.x[j] < mn) mn = s.x[j]; if (s.x[j] > mx) mx = s.x[j]; }
    std[j] = Math.max(Math.sqrt(v / samples.length), opt.stdFloorRange * (mx - mn), opt.stdFloorAbs);   // Tokk STD_FLOOR_RANGE_FRACTION / STD_FLOOR_ABSOLUTE
  }
  const z = x => { const o = new Float64Array(D); for (let j = 0; j < D; j++) o[j] = (x[j] - mean[j]) / std[j]; return o; };
  const centroid = rows => { const c = new Float64Array(D); for (const r of rows) for (let j = 0; j < D; j++) c[j] += r[j] / rows.length; return c; };
  const dist = (a, b) => { let s = 0; for (let j = 0; j < D; j++) s += (a[j] - b[j]) ** 2; return Math.sqrt(s); };
  const byClass = {}, train = {}, held = {};
  for (const c of MOUTH_CLASSES) { const rows = samples.filter(s => s.label === c).map(s => z(s.x)), cut = Math.floor(rows.length * 0.8); byClass[c] = rows; train[c] = rows.slice(0, cut); held[c] = rows.slice(cut); }
  const cent = {}, tau = {};
  for (const c of MOUTH_CLASSES) { cent[c] = centroid(byClass[c]); tau[c] = opt.tauFactor * pct(byClass[c].map(r => dist(r, cent[c])), 0.95); }
  const trainCent = {}; for (const c of MOUTH_CLASSES) trainCent[c] = centroid(train[c]);
  const nearest = (row, cs) => MOUTH_CLASSES.reduce((b, c) => dist(row, cs[c]) < dist(row, cs[b]) ? c : b, MOUTH_CLASSES[0]);
  const conf = {}; for (const c of MOUTH_CLASSES) { conf[c] = {}; for (const r of held[c]) { const p = nearest(r, trainCent); conf[c][p] = (conf[c][p] || 0) + 1; } }
  const nOpen = held.open.length || 1, openAsNeg = (nOpen - (conf.open.open || 0)) / nOpen, openAsTalkSmile = ((conf.open.talk || 0) + (conf.open.smile || 0)) / nOpen;
  const accHeld = MOUTH_CLASSES.reduce((a, c) => a + (conf[c][c] || 0), 0) / Math.max(1, MOUTH_CLASSES.reduce((a, c) => a + held[c].length, 0));
  return { ok: true, classes: MOUTH_CLASSES.slice(), mean, std, cent, tau, counts, report: { heldAccuracy: accHeld, openMissed: openAsNeg, openAsTalkOrSmile: openAsTalkSmile, confusion: conf, downFrames: samples.filter(s => s.down).length },
    z, dist };
}

// Per frame. Returns { cls ('unknown' if farther than the class reject distance), conf (0.5..1: 2nd distance / sum), s (−1..+1 open score), d }.
// s = (dNeg − dOpen) / (dNeg + dOpen) with dNeg the nearest negative class; s = −1 when the frame is outside the `open` sample region (tau.open).
export function classifyMouth(model, x) {
  const z = model.z(x), d = {}; for (const c of model.classes) d[c] = model.dist(z, model.cent[c]);
  const order = model.classes.slice().sort((a, b) => d[a] - d[b]), best = order[0], second = order[1];
  const dNeg = Math.min(d.rest, d.talk, d.smile), s = d.open <= model.tau.open ? (dNeg - d.open) / (dNeg + d.open + 1e-9) : -1;
  return { cls: d[best] <= model.tau[best] ? best : 'unknown', conf: d[second] / (d[best] + d[second] + 1e-9), s, d };
}

// Temporal logic on the open score (km "Máy trạng thái"): median of 3, ON when s ≥ MOUTH_OPEN_S_ON for 2 frames in a row, OFF when s ≤ MOUTH_OPEN_S_OFF; ≥ TALK_TOGGLES opens
// within TALK_WINDOW_MS set `talking` for TALK_BLOCK_MS (blocks silent gestures). `blocked` (head turning fast, face too small …) stops a NEW open from starting.
export function createMouthState(C) {
  let buf = [], open = false, onCnt = 0, onFirst = 0, opens = [], talkUntil = 0;
  return {
    reset() { buf = []; open = false; onCnt = 0; opens = []; talkUntil = 0; },
    step(t, s, blocked) {
      buf.push(s); if (buf.length > 3) buf.shift();
      const m = buf.length === 3 ? med(buf) : s; let event = null;
      if (!open) {
        if (m >= C.MOUTH_OPEN_S_ON && !blocked) { if (!onCnt) onFirst = t; if (++onCnt >= 2) { open = true; onCnt = 0; event = 'open'; opens.push(t); } } else onCnt = 0;
      } else if (m <= C.MOUTH_OPEN_S_OFF || blocked === 'lost') { open = false; event = 'close'; }
      opens = opens.filter(x => x > t - C.TALK_WINDOW_MS);
      if (event === 'open' && opens.length >= C.TALK_TOGGLES) talkUntil = t + C.TALK_BLOCK_MS;
      return { open, event, onsetT: onFirst, talking: t < talkUntil, score: m };
    },
  };
}
