// Headless Chromium end-to-end: WAV as fake microphone -> vj.html?test=<spk> -> per-frame log.
// Scoring: align logged voiced frames to the known cyclic layout using ONLY the energy envelope (no labels), then accuracy.
// Usage: node headless.cjs <spk> [secs]   (needs: python3 -m http.server 8765 --bind 127.0.0.1 running in this folder)
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
const spk = process.argv[2] || 'm01', secs = +(process.argv[3] || 8);
(async () => {
  const wav = path.resolve(__dirname, `testkit/${spk}_mic.wav`), prof = fs.mkdtempSync(path.join(__dirname, 'chrome-profile-'));
  const ctx = await chromium.launchPersistentContext(prof, { executablePath: '/usr/bin/chromium', headless: true,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'] });
  const page = await ctx.newPage(); page.on('console', m => console.error('[page]', m.text()));
  await page.goto(`http://127.0.0.1:8765/vj.html?test=${spk}&secs=${secs}`);
  await page.waitForFunction(() => window.__vj && window.__vj.done, null, { timeout: (secs + 30) * 1000 });
  const r = await page.evaluate(() => ({ LOG: window.__vj.LOG, settings: window.__vj.settings, ctxRate: window.__vj.ctxRate, baseLatency: window.__vj.baseLatency, calFrames: window.__vj.calFrames, error: window.__vj.error, ua: navigator.userAgent }));
  await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });
  if (r.error) { console.log(JSON.stringify({ spk, error: r.error })); process.exit(1); }
  const meta = JSON.parse(fs.readFileSync(path.join(__dirname, `testkit/${spk}.json`)));
  const L = r.LOG, cyc = meta.cycle_ms, HOP = 10;
  // truth per cycle-position (ms) -> class or -1 (gap); frame centre = frame end - 12.5 ms
  const truthAt = (ms) => { const p = ((ms % cyc) + cyc) % cyc; for (const [vi, a, b] of meta.test_segments) if (p >= a + 12.5 && p <= b - 12.5) return vi; return -2; }; // -2 = boundary/gap
  const voiced = L.map(e => e.cls >= 0 ? 1 : 0);
  // energy-only alignment: choose offset maximising agreement between voiced flag and "inside a segment"
  let best = 0, bestScore = -1;
  for (let off = 0; off < cyc; off += 2) { let s = 0; for (let i = 0; i < L.length; i++) { const t = truthAt(i * HOP + off); s += ((t >= 0) === (voiced[i] === 1)) ? 1 : 0; } if (s > bestScore) { bestScore = s; best = off; } }
  const conf = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], confS = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]; let n = 0, ok = 0, okS = 0, missed = 0;
  const skip = Math.ceil(400 / HOP); // drop the first 400 ms (device start-up)
  for (let i = skip; i < L.length; i++) { const t = truthAt(i * HOP + best); if (t < 0) continue; n++; const e = L[i];
    if (e.cls < 0) { missed++; continue; } conf[t][e.cls]++; if (e.cls === t) ok++; if (e.sm >= 0) { confS[t][e.sm]++; if (e.sm === t) okS++; } }
  const proc = L.map(e => e.procMs).sort((a, b) => a - b), q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  const dl = L.map(e => e.deliverMs).filter(x => x != null).sort((a, b) => a - b), aq = L.map(e => e.audioQueueMs).filter(x => x != null).sort((a, b) => a - b);
  const span = (L[L.length - 1].tPerf - L[0].tPerf) / 1000;
  const out = { spk, frames_logged: L.length, frames_per_s: +(L.length / span).toFixed(1), calFrames: r.calFrames, ctxRate: r.ctxRate, baseLatency: r.baseLatency, settings: r.settings,
    align_offset_ms: best, align_energy_agreement: +(bestScore / L.length).toFixed(3), n_scored: n, gated_missed: missed,
    acc_raw_of_voiced: +(ok / Math.max(1, n - missed)).toFixed(3), acc_raw_incl_missed: +(ok / Math.max(1, n)).toFixed(3), acc_smoothed3: +(okS / Math.max(1, n - missed)).toFixed(3),
    confusion_raw: conf, proc_ms: { p50: q(proc, .5), p95: q(proc, .95), p99: q(proc, .99), max: proc[proc.length - 1] },
    audio_queue_ms: { p50: q(aq, .5), p95: q(aq, .95) }, ua: r.ua };
  fs.writeFileSync(path.join(__dirname, `results/browser_${spk}.json`), JSON.stringify({ ...out, LOG: L }, null, 0));
  console.log(JSON.stringify(out));
})().catch(e => { console.error(e); process.exit(1); });
