// Out-of-sample probe: 3 bug kinds the tracer rules were NOT designed for. Same ask flow as run.mjs.
import http from 'node:http'; import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import { join, dirname, extname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TRUTH = JSON.parse(readFileSync(join(ROOT, 'oos/oos_truth.json'), 'utf8'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => { const [, v, ...rest] = req.url.split('?')[0].split('/'); const name = rest.join('/') || 'index.html';
  const file = name === 'whyline.js' ? join(ROOT, 'tracer', name) : join(ROOT, 'oos', v, 'build', name);
  if (!TRUTH[v] || !existsSync(file)) { res.writeHead(404); return res.end(); } let b = readFileSync(file);
  if (name === 'index.html') b = b.toString().replace('<script src="app.js"></script>', '<script src="whyline-meta.js"></script><script src="whyline.js"></script><script src="app.js"></script>');
  res.writeHead(200, { 'content-type': T[extname(file)] }); res.end(b); });
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const BASE = `http://127.0.0.1:${server.address().port}`;
const ctx = await chromium.launchPersistentContext(join(ROOT, 'harness', '.profile-oos-' + Date.now()), { executablePath: '/usr/bin/chromium', headless: true, viewport: { width: 1000, height: 800 } });
const out = [];
for (const [v, t] of Object.entries(TRUTH)) {
  const p = await ctx.newPage(); await p.goto(`${BASE}/${v}/index.html`);
  if (t.element === '#add-task') await p.fill('#new-task', 'Buy pumpkins').catch(() => {});
  const b = await p.locator(t.element).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await p.mouse.click(x, y); await p.waitForTimeout(400);
  await p.keyboard.down('Alt'); await p.mouse.click(x, y); await p.keyboard.up('Alt');
  const idx = await p.evaluate((sel) => (window.__wl.lastMenu || []).findIndex((el) => el === document.querySelector(sel)), t.element);
  let a = null;
  if (idx >= 0) { await p.locator(`.__wl_q[data-idx="${idx}"]`).click(); await p.waitForFunction(() => window.__wl.lastAnswer); a = await p.evaluate(() => { const q = window.__wl.lastAnswer; return { verdict: q.verdict, cause: q.cause, chain: q.chain }; }); }
  const score = !a ? 'not-offered' : t.accept.includes(a.cause) ? 'correct' : a.cause ? 'confident-wrong' : 'no-answer (honest)';
  out.push({ v, change: t.change, cause: a && a.cause, verdict: a && a.verdict, score, chain: a && a.chain });
  await p.close();
}
writeFileSync(join(ROOT, 'results/oos.json'), JSON.stringify(out, null, 2));
for (const o of out) { console.log(`${o.v.padEnd(24)} cause=${o.cause} verdict=${o.verdict} -> ${o.score}`); (o.chain || []).forEach((c) => console.log('     ' + c)); }
await ctx.close(); server.close();
