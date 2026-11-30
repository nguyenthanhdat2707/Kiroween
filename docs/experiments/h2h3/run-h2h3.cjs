// Opens the H2/H3 bench in a visible Chromium with the REAL mic and auto-saves the trial log every 3 s
// to h2h3-log-live-<time>.json (no download needed; survives closing the window).
const path = require('path'), fs = require('fs');
const { chromium } = require('/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/node_modules/playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: false, args: ['--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ permissions: ['microphone'], viewport: { width: 1360, height: 760 } });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:8771/');
  const file = path.join(__dirname, `h2h3-log-live-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  console.log('\n=== H2/H3 bench đã mở (mic thật). Làm theo danh sách 1–6 ở cột phải. Log tự lưu vào:\n' + file);
  let last = '';
  const timer = setInterval(async () => {
    try { const j = await page.evaluate(() => JSON.stringify(window.__h2h3));
      if (j !== last) { fs.writeFileSync(file, j); last = j; const n = JSON.parse(j).trials.length; console.log(`[${new Date().toLocaleTimeString()}] đã lưu ${n} trial`); } } catch {}
  }, 3000);
  browser.on('disconnected', () => { clearInterval(timer); fs.appendFileSync(path.join(__dirname, 'h2h3.status'), `H2H3_CLOSED ${file}\n`); console.log('Đã đóng. Log: ' + file); process.exit(0); });
})().catch(e => { console.error('ERROR', e.message); fs.appendFileSync(path.join(__dirname, 'h2h3.status'), `H2H3_ERROR ${e.message}\n`); process.exit(1); });
