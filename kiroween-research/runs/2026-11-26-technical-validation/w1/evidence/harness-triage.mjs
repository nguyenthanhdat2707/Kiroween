// Step 1 triage: load each SWF in Ruffle, real time, screenshot every second for DUR ms, log console + network.
import { launchTarget, closeTarget, connect, sleep, waitPort } from './cdp.mjs';
import fs from 'node:fs';
const [,, outDir, simsJson, durS] = process.argv; const DUR = (+durS || 20) * 1000;
const sims = JSON.parse(fs.readFileSync(simsJson, 'utf8'));
await waitPort(9222);
for (const [sim, info] of Object.entries(sims)) {
  const [w, h] = info.stage; const od = `${outDir}/${sim}`; fs.mkdirSync(od, { recursive: true });
  const t = await launchTarget(9222, 'about:blank'); const c = await connect(t.webSocketDebuggerUrl);
  const cons = [], net = [], exc = [];
  c.on((m, p) => {
    if (m === 'Runtime.consoleAPICalled') cons.push({ t: Date.now(), type: p.type, text: p.args.map(a => a.value ?? a.description ?? '').join(' ') });
    if (m === 'Runtime.exceptionThrown') exc.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (m === 'Network.requestWillBeSent') net.push({ t: Date.now(), url: p.request.url, method: p.request.method });
    if (m === 'Network.loadingFailed') net.push({ t: Date.now(), failed: p.requestId, err: p.errorText });
    if (m === 'Log.entryAdded') cons.push({ t: Date.now(), type: 'log.' + p.entry.level, text: p.entry.text + ' ' + (p.entry.url || '') });
  });
  await c.send('Runtime.enable'); await c.send('Network.enable'); await c.send('Log.enable'); await c.send('Page.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const t0 = Date.now();
  await c.send('Page.navigate', { url: `http://127.0.0.1:8765/player.html?sim=${sim}&w=${w}&h=${h}` });
  const shots = [];
  for (let k = 1; k * 1000 <= DUR; k++) {
    await sleep(t0 + k * 1000 - Date.now());
    const ts = Date.now() - t0;
    try { const s = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      const f = `${od}/t${String(k).padStart(2, '0')}.png`; fs.writeFileSync(f, Buffer.from(s.data, 'base64')); shots.push({ k, ts, f }); }
    catch (e) { shots.push({ k, ts, err: String(e) }); }
  }
  const ev = await c.send('Runtime.evaluate', { expression: 'JSON.stringify(window.__ev)', returnByValue: true });
  fs.writeFileSync(`${od}/run.json`, JSON.stringify({ sim, t0, harness: JSON.parse(ev.result.value || '[]'), console: cons.map(x => ({ ...x, t: x.t - t0 })), exceptions: exc, network: net.map(x => ({ ...x, t: x.t - t0 })), shots }, null, 1));
  c.close(); await closeTarget(9222, t.id);
  console.log(sim, 'done', cons.length, 'console msgs');
}
process.exit(0);
