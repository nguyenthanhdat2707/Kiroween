// How does the per-click DOM snapshot (body.outerHTML) scale with DOM size? Synthetic DOM, no app.
import { chromium } from 'playwright-core'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = await chromium.launchPersistentContext(join(ROOT, 'harness', '.profile-snap-' + Date.now()), { executablePath: '/usr/bin/chromium', headless: true });
const p = await ctx.newPage(); await p.setContent('<body></body>');
for (const n of [100, 1000, 5000, 20000]) {
  const r = await p.evaluate((n) => { document.body.innerHTML = ''; for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'row r' + i; d.textContent = 'item ' + i; document.body.appendChild(d); }
    const xs = []; for (let s = 0; s < 30; s++) { const t = performance.now(); for (let k = 0; k < 10; k++) document.body.outerHTML; xs.push((performance.now() - t) / 10); } xs.sort((a, b) => a - b); return xs[15]; }, n);
  console.log(`nodes=${n}\tsnapshot median ${r.toFixed(3)} ms (n=30 samples x10)`);
}
await ctx.close();
