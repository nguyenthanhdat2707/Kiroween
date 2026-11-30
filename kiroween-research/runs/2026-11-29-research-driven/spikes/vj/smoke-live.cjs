// Smoke test live-test.html in headless Chromium with a fake mic: click start, run 40 s (noise floor + calibration + 3 trials), report JS errors.
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path');
(async () => {
  const prof = fs.mkdtempSync(path.join(__dirname, 'chrome-profile-')); const errs = [];
  const ctx = await chromium.launchPersistentContext(prof, { executablePath: '/usr/bin/chromium', headless: true,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${path.resolve(__dirname, 'testkit/m24_mic.wav')}`] });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(String(e))); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await page.goto('http://127.0.0.1:8765/live-test.html'); await page.click('#start'); await page.waitForTimeout(40000);
  const cue = await page.textContent('#cue'); await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });
  console.log(JSON.stringify({ cueAfter40s: cue, errors: errs.filter(e => !/favicon|404/.test(e)) }));
})();
