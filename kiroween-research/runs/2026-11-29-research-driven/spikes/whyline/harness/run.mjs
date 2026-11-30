// Whyline spike harness: serves plain/traced app on 127.0.0.1, drives scenarios in headless
// system Chromium via playwright-core, scores tracer answers, measures overhead.
// Usage: node harness/run.mjs [--reps 30] [--runs 3]
import http from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const REPS = arg('--reps', 30), WARM = 5, RUNS = arg('--runs', 3);
const GT = JSON.parse(readFileSync(join(ROOT, 'ground_truth/ground_truth.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = http.createServer((req, res) => {
  const [, mode, ...rest] = req.url.split('?')[0].split('/');
  const name = rest.join('/') || 'index.html';
  let file;
  if (mode === 'plain') file = join(ROOT, 'app', name);
  else if (mode === 'traced') file = name === 'whyline.js' ? join(ROOT, 'tracer', name) : join(ROOT, 'build', name);
  if (!file || !existsSync(file) || name.includes('..')) { res.writeHead(404); return res.end(); }
  let body = readFileSync(file);
  if (mode === 'traced' && name === 'index.html') {
    body = body.toString().replace('<script src="app.js"></script>', '<script src="whyline-meta.js"></script><script src="whyline.js"></script><script src="app.js"></script>');
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const profile = join(ROOT, 'harness', '.profile-' + Date.now());
const ctx = await chromium.launchPersistentContext(profile, { executablePath: '/usr/bin/chromium', headless: true, viewport: { width: 1000, height: 800 } });

const SCEN = {
  A_overlay: { el: '#save-draft', prep: async (p) => p.fill('#draft', 'boo'), clicks: 1 },
  B_stopPropagation: { el: '#task-list li:nth-child(2) .del', clicks: 1 },
  C_wrong_guard: { el: '#apply-coupon', prep: async (p) => p.fill('#coupon', 'SAVE10'), clicks: 1 },
  D_stale_closure: { el: '#qty-plus', clicks: 2 },
  E_swallowed_rejection: { el: '#export', clicks: 1 },
  F_theme_ok: { el: '#theme-toggle', clicks: 1 },
  G_add_task_ok: { el: '#add-task', prep: async (p) => p.fill('#new-task', 'Buy pumpkins'), clicks: 1 },
};
const center = async (p, sel) => { const b = await p.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

async function askScenario(id) {
  const sc = SCEN[id];
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`${BASE}/traced/index.html`);
  if (sc.prep) await sc.prep(p);
  const pt = await center(p, sc.el);
  for (let i = 0; i < sc.clicks; i++) { await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(400); }
  // --- user actions start here ---
  const t0 = Date.now();
  let actions = 0;
  await p.keyboard.down('Alt'); await p.mouse.click(pt.x, pt.y); await p.keyboard.up('Alt'); actions++; // 1: Alt+click the spot
  const idx = await p.evaluate((sel) => {
    const target = document.querySelector(sel);
    return (window.__wl.lastMenu || []).findIndex((el) => el === target);
  }, sc.el);
  const menu = await p.evaluate(() => [...document.querySelectorAll('.__wl_q')].map((b) => b.textContent));
  if (idx < 0) { await p.close(); return { id, actions, menu, answer: null, error: 'element not offered in menu' }; }
  await p.locator(`.__wl_q[data-idx="${idx}"]`).click(); actions++;                // 2: pick the question
  await p.waitForFunction(() => window.__wl.lastAnswer);
  const answer = await p.evaluate(() => { const a = window.__wl.lastAnswer; return { question: a.question, verdict: a.verdict, cause: a.cause, kind: a.kind, origin: a.origin || null, chain: a.chain }; });
  const ms = Date.now() - t0;
  const shot = join(ROOT, 'results', `shot-${id}.png`);
  await p.screenshot({ path: shot });
  await p.close();
  return { id, actions, ms, menu, answer, pageErrors: errors };
}

function score(id, cause) {
  if (GT.bugs[id]) return GT.bugs[id].accept.includes(cause) ? 'correct' : cause ? 'wrong' : 'no-answer';
  return cause ? 'confident-wrong' : 'correct';
}

// ---------- accuracy ----------
mkdirSync(join(ROOT, 'results/tracer'), { recursive: true });
const runs = [];
for (let r = 0; r < RUNS; r++) {
  const res = [];
  for (const id of Object.keys(SCEN)) {
    const out = await askScenario(id);
    out.score = score(id, out.answer && out.answer.cause);
    res.push(out);
  }
  runs.push(res);
}
for (const out of runs[0]) {
  const a = out.answer || { chain: [], cause: null, verdict: 'error' };
  writeFileSync(join(ROOT, 'results/tracer', out.id + '.md'),
    `# Tracer answer — ${out.id}\n\nCAUSE: ${a.cause || 'none'}\nVERDICT: ${a.verdict}\nUSER_ACTIONS: ${out.actions}\n\n## ${a.question || ''}\n\n` + a.chain.map((c, i) => `${i + 1}. ${c}`).join('\n') + '\n');
}
const determinism = Object.keys(SCEN).map((id) => ({ id, causes: runs.map((rr) => (rr.find((x) => x.id === id).answer || {}).cause || 'none') }));

// ---------- overhead ----------
const INTER = {
  A_overlay: { el: '#save-draft' }, B_stopPropagation: { el: '#task-list li:nth-child(2) .del' },
  C_wrong_guard: { el: '#apply-coupon', fill: ['#coupon', 'SAVE10'] }, D_stale_closure: { el: '#qty-plus' },
  E_swallowed_rejection: { el: '#export' }, F_theme_ok: { el: '#theme-toggle' },
  G_add_task_ok: { el: '#add-task', fill: ['#new-task', 'Buy pumpkins'] },
};
const stats = (a) => { const s = [...a].sort((x, y) => x - y); const q = (f) => s[Math.min(s.length - 1, Math.floor(f * s.length))]; return { n: s.length, median: q(0.5), p95: q(0.95), mean: s.reduce((x, y) => x + y, 0) / s.length }; };
// plain and traced pages are open side by side and sampled ALTERNATELY, to cancel drift
// (CPU frequency, GC, background load) that otherwise moves the plain baseline by ~2x between runs.
async function sampleSync(p, pt, fill) {
  // performance.now() is coarsened to 0.1 ms here, so each sample times a batch of K=25 complete
  // interactions (fill + hit-test + 5 dispatched events each) in ONE window and divides.
  return p.evaluate(({ x, y, fill }) => {
    if (state.tasks.length > 3) state.tasks = state.tasks.slice(0, 3); // bound list size (outside timing)
    const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0 };
    const K = 25;
    const t0 = performance.now();
    for (let k = 0; k < K; k++) {
      if (fill) document.querySelector(fill[0]).value = fill[1];
      const tgt = document.elementFromPoint(x, y);
      tgt.dispatchEvent(new PointerEvent('pointerdown', o));
      tgt.dispatchEvent(new MouseEvent('mousedown', o));
      tgt.dispatchEvent(new PointerEvent('pointerup', o));
      tgt.dispatchEvent(new MouseEvent('mouseup', o));
      tgt.dispatchEvent(new MouseEvent('click', o));
    }
    return (performance.now() - t0) / K;
  }, { ...pt, fill });
}
async function sampleWall(p, pt, fill) {
  await p.evaluate((f) => { if (state.tasks.length > 3) state.tasks = state.tasks.slice(0, 3); if (f) document.querySelector(f[0]).value = f[1]; }, fill);
  const t0 = performance.now();
  await p.mouse.click(pt.x, pt.y); // real input event through CDP, then one round-trip
  await p.evaluate(() => 0);
  return performance.now() - t0;
}
async function measurePair(id) {
  const it = INTER[id];
  const pages = {};
  for (const mode of ['plain', 'traced']) { pages[mode] = await ctx.newPage(); await pages[mode].goto(`${BASE}/${mode}/index.html`); }
  const pt = await center(pages.plain, it.el);
  const out = { plain: { sync: [], wall: [] }, traced: { sync: [], wall: [] } };
  for (let i = 0; i < WARM + REPS; i++) for (const mode of (i % 2 ? ['traced', 'plain'] : ['plain', 'traced'])) {
    const v = await sampleSync(pages[mode], pt, it.fill || null); if (i >= WARM) out[mode].sync.push(v);
  }
  for (let i = 0; i < WARM + REPS; i++) for (const mode of (i % 2 ? ['traced', 'plain'] : ['plain', 'traced'])) {
    await pages[mode].bringToFront();
    const v = await sampleWall(pages[mode], pt, it.fill || null); if (i >= WARM) out[mode].wall.push(v);
  }
  const logLen = await pages.traced.evaluate(() => window.__wl.log.length);
  for (const p of Object.values(pages)) await p.close();
  return { plain: { sync: stats(out.plain.sync), wall: stats(out.plain.wall) }, traced: { sync: stats(out.traced.sync), wall: stats(out.traced.wall), traceRecords: logLen } };
}
const overhead = {};
for (const id of Object.keys(INTER)) {
  const { plain, traced } = await measurePair(id);
  overhead[id] = { plain, traced, ratioSyncMedian: traced.sync.median / plain.sync.median, ratioWallMedian: traced.wall.median / plain.wall.median };
}

const summary = {
  when: new Date().toISOString(), chromium: ctx.browser() ? ctx.browser().version() : 'persistent-context', reps: REPS, warmup: WARM, runs: RUNS,
  accuracy: runs[0].map((o) => ({ id: o.id, cause: o.answer && o.answer.cause, verdict: o.answer && o.answer.verdict, kind: o.answer && o.answer.kind, score: o.score, actions: o.actions, askMs: o.ms, menu: o.menu, pageErrors: o.pageErrors, error: o.error })),
  determinism, overhead,
};
writeFileSync(join(ROOT, 'results/summary.json'), JSON.stringify(summary, null, 2));
await ctx.close();
server.close();

const bugs = summary.accuracy.filter((a) => GT.bugs[a.id]);
const ctl = summary.accuracy.filter((a) => GT.controls[a.id]);
console.log('ACCURACY');
summary.accuracy.forEach((a) => console.log(`  ${a.id.padEnd(24)} ${String(a.cause).padEnd(14)} ${String(a.verdict).padEnd(8)} ${a.score.padEnd(16)} actions=${a.actions}${a.error ? ' ERR ' + a.error : ''}`));
console.log(`  bugs correct ${bugs.filter((a) => a.score === 'correct').length}/${bugs.length}; controls correct ${ctl.filter((a) => a.score === 'correct').length}/${ctl.length}`);
console.log('DETERMINISM', determinism.every((d) => new Set(d.causes).size === 1) ? 'all identical across runs' : JSON.stringify(determinism));
console.log('OVERHEAD (median ms: plain -> traced, ratio)');
for (const [id, o] of Object.entries(overhead)) console.log(`  ${id.padEnd(24)} sync ${o.plain.sync.median.toFixed(3)} -> ${o.traced.sync.median.toFixed(3)} (x${o.ratioSyncMedian.toFixed(2)})   wall ${o.plain.wall.median.toFixed(2)} -> ${o.traced.wall.median.toFixed(2)} (x${o.ratioWallMedian.toFixed(2)})  p95 sync ${o.plain.sync.p95.toFixed(3)} -> ${o.traced.sync.p95.toFixed(3)}  records=${o.traced.traceRecords}`);
