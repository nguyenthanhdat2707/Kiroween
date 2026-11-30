// H1 live mic test driver: opens a visible Chromium with the REAL microphone, auto-grants permission,
// clicks Start, waits for the 24-trial test, downloads the JSON and prints the verdict.
// Usage: node run-h1.cjs [quiet|noisy]
const path = require('path'), fs = require('fs'), readline = require('readline');
const { chromium } = require('/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/node_modules/playwright-core');
const label = process.argv[2] === 'noisy' ? 'noisy' : 'quiet';
const outDir = __dirname;
// const ask = q => new Promise(r => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, a => { rl.close(); r(a); }); });
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: false,
    args: ['--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ permissions: ['microphone'], acceptDownloads: true, viewport: { width: 1100, height: 760 } });
  const page = await ctx.newPage();
  page.on('close', () => console.log('\n[!] Cửa sổ test đã bị đóng. Nếu chưa thấy "Kết quả", hãy chạy lại; đừng đóng cửa sổ khi test đang chạy.'));
  browser.on('disconnected', () => console.log('[!] Chromium đã thoát.'));
  page.on('console', m => { if (m.type() === 'error') console.log('[page error]', m.text()); });
  await page.goto('http://127.0.0.1:8765/live-test2.html');
  if (label === 'noisy') await page.check('#noisy');
  console.log(`\n=== H1 v2 (${label}) — cửa sổ Chromium đã mở, dùng MIC THẬT của laptop ===`);
  console.log('Làm trên trang: bấm "1. Kiểm tra micro" → khi báo ✅ thì bấm "2–3. Dạy máy + thử". Trang báo đúng/sai từng lượt.');
  console.log('Terminal này tự lưu kết quả khi xong. ĐỪNG đóng cửa sổ trước khi thấy dòng "Kết quả" ở đây.');
  await page.waitForFunction(() => !document.getElementById('dl').disabled || window.h1Fatal, null, { timeout: 20 * 60 * 1000 });
  const fatal = await page.evaluate(() => window.h1Fatal || null);
  if (fatal) throw new Error('page stopped: ' + fatal);
  // Read the result straight from the page (no download dialog, survives a later window close).
  const json = await page.evaluate('JSON.stringify(result)');
  const file = path.join(outDir, `h1-${label}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(file, json);
  const r = JSON.parse(json); const s = r.summary || {};
  const gatedFrac = s.framesScored ? s.gatedOut / s.framesScored : NaN;
  const verdict = s.accOfVoiced >= 0.85 && gatedFrac <= 0.2 ? 'PASS' : s.accOfVoiced < 0.70 ? 'KILL-zone' : 'INCONCLUSIVE';
  console.log(`\nKết quả: accOfVoiced=${(s.accOfVoiced * 100).toFixed(1)}%  gated=${(gatedFrac * 100).toFixed(1)}%  → ${verdict}`);
  console.log(`Đã lưu: ${file}`);
  fs.appendFileSync(path.join(outDir, 'h1.status'), `H1_DONE ${label} ${verdict} ${file}\n`);
  console.log('Trình duyệt sẽ đóng sau 15 s.'); await page.waitForTimeout(15000).catch(() => {});
  await browser.close(); process.exit(0);
})().catch(e => { console.error('H1 ERROR:', e.message); fs.appendFileSync(path.join(outDir, 'h1.status'), `H1_ERROR ${e.message}\n`); process.exit(1); });
