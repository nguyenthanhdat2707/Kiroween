// Step 2: drive pre-registered tasks via CDP input events; screenshot before/after each task.
// spec: {sim:{stage:[w,h], setup:[actions], tasks:[{id, actions:[...], wait_ms}]}}
// action: {click:[x,y]} | {drag:[x1,y1,x2,y2], steps} | {key:"a"} | {type:"text"} | {wait:ms} | {dblclick:[x,y]}
import { launchTarget, closeTarget, connect, sleep, waitPort } from './cdp.mjs';
import fs from 'node:fs';
const [,, outDir, specFile, only] = process.argv; const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
await waitPort(9222);
for (const [sim, s] of Object.entries(spec)) {
  if (only && only !== sim) continue;
  const [w, h] = s.stage; const od = `${outDir}/${sim}`; fs.mkdirSync(od, { recursive: true });
  const t = await launchTarget(9222, 'about:blank'); const c = await connect(t.webSocketDebuggerUrl);
  const cons = [], net = [];
  c.on((m, p) => { if (m === 'Runtime.consoleAPICalled') cons.push(p.args.map(a => a.value ?? '').join(' '));
    if (m === 'Network.requestWillBeSent') net.push(p.request.url); });
  await c.send('Runtime.enable'); await c.send('Network.enable'); await c.send('Page.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await c.send('Page.navigate', { url: `http://127.0.0.1:8765/player.html?sim=${sim}&w=${w}&h=${h}` });
  await sleep(s.boot_ms || 15000);
  const shot = async (name) => { const r = await c.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }); fs.writeFileSync(`${od}/${name}.png`, Buffer.from(r.data, 'base64')); };
  const mouse = (type, x, y, extra = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...extra });
  const run = async (a) => {
    if (a.click) { const [x, y] = a.click; await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0 }); await sleep(80); await mouse('mousePressed', x, y); await sleep(80); await mouse('mouseReleased', x, y); }
    else if (a.drag) { const [x1, y1, x2, y2] = a.drag; const n = a.steps || 15;
      await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1, y: y1, buttons: 0 }); await sleep(80); await mouse('mousePressed', x1, y1); await sleep(80);
      for (let i = 1; i <= n; i++) { await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1 + (x2 - x1) * i / n, y: y1 + (y2 - y1) * i / n, button: 'left', buttons: 1 }); await sleep(40); }
      await sleep(80); await mouse('mouseReleased', x2, y2); }
    else if (a.key) { for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: a.key, code: a.code || a.key, windowsVirtualKeyCode: a.vk || 0, text: type === 'keyDown' && a.key.length === 1 ? a.key : undefined }); }
    else if (a.type) { await c.send('Input.insertText', { text: a.type }); }
    else if (a.wait) await sleep(a.wait);
    await sleep(a.after || 300);
  };
  const t0 = Date.now(); await shot('00-boot');
  for (const a of s.setup || []) await run(a);
  await shot('01-after-setup'); const log = [];
  for (const task of s.tasks) {
    await shot(`${task.id}-before`);
    for (const a of task.actions) await run(a);
    await sleep(task.wait_ms || 1500); await shot(`${task.id}-after`); log.push({ id: task.id, done_ms: Date.now() - t0 });
  }
  fs.writeFileSync(`${od}/func.json`, JSON.stringify({ sim, log, warn_count: cons.filter(x => x.includes('WARN')).length, errors: cons.filter(x => x.includes('ERROR')).slice(0, 20), offhost: net.filter(u => !u.startsWith('http://127.0.0.1')) }, null, 1));
  c.close(); await closeTarget(9222, t.id); console.log(sim, 'func done');
}
process.exit(0);
