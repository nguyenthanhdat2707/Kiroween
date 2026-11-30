// Minimal CDP client over Node's built-in WebSocket (no npm packages).
export async function launchTarget(port, url) {
  const r = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  return await r.json();
}
export async function closeTarget(port, id) { await fetch(`http://127.0.0.1:${port}/json/close/${id}`); }
export function connect(wsUrl) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(wsUrl); let id = 0; const pend = new Map(); const handlers = [];
    ws.onmessage = (m) => { const d = JSON.parse(m.data);
      if (d.id && pend.has(d.id)) { const [a, b] = pend.get(d.id); pend.delete(d.id); d.error ? b(new Error(JSON.stringify(d.error))) : a(d.result); }
      else if (d.method) handlers.forEach(h => h(d.method, d.params)); };
    ws.onerror = rej;
    ws.onopen = () => res({
      send: (method, params = {}) => new Promise((a, b) => { const i = ++id; pend.set(i, [a, b]); ws.send(JSON.stringify({ id: i, method, params })); }),
      on: (h) => handlers.push(h), close: () => ws.close() });
  });
}
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export async function waitPort(port, tries = 100) {
  for (let i = 0; i < tries; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return await r.json(); } catch {} await sleep(200); } throw new Error('no devtools');
}
