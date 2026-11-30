// Diagnostic: which tracer component costs the time? Sync dispatch timing only, K=10 per sample, 30 samples.
import http from 'node:http'; import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => { const [, mode, ...rest] = req.url.split('?')[0].split('/'); const name = rest.join('/') || 'index.html';
  const file = mode === 'plain' ? join(ROOT, 'app', name) : name === 'whyline.js' ? join(ROOT, 'tracer', name) : join(ROOT, 'build', name);
  if (!existsSync(file)) { res.writeHead(404); return res.end(); } let b = readFileSync(file);
  if (mode === 'traced' && name === 'index.html') b = b.toString().replace('<script src="app.js"></script>', '<script src="whyline-meta.js"></script><script src="whyline.js"></script><script src="app.js"></script>');
  res.writeHead(200, { 'content-type': T[extname(file)] }); res.end(b); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}`;
const ctx = await chromium.launchPersistentContext(join(ROOT, 'harness', '.profile-abl-' + Date.now()), { executablePath: '/usr/bin/chromium', headless: true, viewport: { width: 1000, height: 800 } });
const INTER = { A_overlay: '#save-draft', B_stopPropagation: '#task-list li:nth-child(2) .del', C_wrong_guard: '#apply-coupon', D_stale_closure: '#qty-plus', E_swallowed_rejection: '#export', F_theme_ok: '#theme-toggle', G_add_task_ok: '#add-task' };
const FILL = { C_wrong_guard: ['#coupon', 'SAVE10'], G_add_task_ok: ['#new-task', 'Buy pumpkins'] };
const variants = [['plain', ''], ['traced', ''], ['traced', 'nosnap'], ['traced', 'nostack'], ['traced', 'nosnap,nostack']];
const out = {};
for (const [id, sel] of Object.entries(INTER)) { out[id] = {};
  for (const [mode, abl] of variants) {
    const p = await ctx.newPage(); await p.goto(`${BASE}/${mode}/index.html${abl ? '?wl=' + abl : ''}`);
    const b = await p.locator(sel).boundingBox(); const pt = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    const xs = [];
    for (let i = 0; i < 35; i++) { const ms = await p.evaluate(({ x, y, fill }) => { if (state.tasks.length > 3) state.tasks = state.tasks.slice(0, 3);
      const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0 }; let t = 0;
      for (let k = 0; k < 10; k++) { if (fill) document.querySelector(fill[0]).value = fill[1]; const tg = document.elementFromPoint(x, y); const t0 = performance.now();
        for (const [C, ty] of [[PointerEvent, 'pointerdown'], [MouseEvent, 'mousedown'], [PointerEvent, 'pointerup'], [MouseEvent, 'mouseup'], [MouseEvent, 'click']]) tg.dispatchEvent(new C(ty, o));
        t += performance.now() - t0; } return t / 10; }, { ...pt, fill: FILL[id] || null }); if (i >= 5) xs.push(ms); }
    xs.sort((a, c) => a - c); out[id][mode + (abl ? '+' + abl : '')] = xs[15]; await p.close(); } }
writeFileSync(join(ROOT, 'results/ablation.json'), JSON.stringify(out, null, 2));
const cols = Object.keys(out.A_overlay); console.log('median ms (n=30 samples x10)'.padEnd(24), cols.join(' | '));
for (const [id, r] of Object.entries(out)) console.log(id.padEnd(24), cols.map((c) => r[c].toFixed(3) + (c === 'plain' ? '' : ' (x' + (r[c] / r.plain).toFixed(2) + ')')).join(' | '));
await ctx.close(); server.close();
