// Coordinator helper: serve the production build (vite preview) and open a visible Chromium
// with the real webcam + mic for the owner. Nothing is uploaded; logs stay in the page.
const { spawn } = require('child_process');
const { chromium } = require('/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/node_modules/playwright-core');
const ROOT = '/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen';
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { cwd: ROOT + '/apps/web', stdio: 'inherit' });
  await new Promise(r => setTimeout(r, 2500));
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: false, args: ['--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ permissions: ['microphone', 'camera'], viewport: null });
  const page = await ctx.newPage(); const off = [];
  ctx.on('request', r => { if (!r.url().startsWith('http://127.0.0.1:4173/')) { off.push(r.url()); console.log('[OFF-ORIGIN]', r.url()); } });
  page.on('pageerror', e => console.log('[page error]', e.message));
  await page.goto('http://127.0.0.1:4173/');
  console.log('\n=== Ghostbrush (bản sản phẩm, lát cắt ngày 1) đã mở. Đóng cửa sổ để kết thúc. ===');
  browser.on('disconnected', () => { console.log('Đã đóng. Request ngoài origin:', off.length); srv.kill(); process.exit(0); });
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
