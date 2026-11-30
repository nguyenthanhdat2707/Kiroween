// Coordinator launcher: visible Chromium with the REAL webcam + mic for owner test T1–T6.
// Auto-saves window.__h4 every 5 s to h4-log-<time>.json (survives closing the window). Nothing is sent anywhere.
const path = require('path'), fs = require('fs');
const { chromium } = require('/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/node_modules/playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: false, args: ['--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ permissions: ['microphone', 'camera'], viewport: null, acceptDownloads: true });
  const page = await ctx.newPage();
  const off = []; ctx.on('request', r => { if (!r.url().startsWith('http://127.0.0.1:8772/')) off.push(r.method() + ' ' + r.url()); });
  await page.goto('http://127.0.0.1:8772/');
  const file = path.join(__dirname, `h4-log-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  console.log('\n=== H4 đã mở (webcam + mic thật). Làm theo các tab 0 → T1…T6 trên trang. Log tự lưu vào:\n' + file);
  let last = '';
  const timer = setInterval(async () => {
    try { const j = await page.evaluate(() => JSON.stringify(window.__h4));
      if (j && j !== last) { const o = JSON.parse(j); o.coordinatorOffOriginRequests = off; fs.writeFileSync(file, JSON.stringify(o)); last = j; } } catch {}
  }, 5000);
  browser.on('disconnected', () => { clearInterval(timer); fs.appendFileSync(path.join(__dirname, 'h4.status'), `H4_CLOSED ${file} offOrigin=${off.length}\n`); console.log('Đã đóng. Log: ' + file + ' · request ngoài origin: ' + off.length); process.exit(0); });
})().catch(e => { console.error('ERROR', e.message); fs.appendFileSync(path.join(__dirname, 'h4.status'), `H4_ERROR ${e.message}\n`); process.exit(1); });
