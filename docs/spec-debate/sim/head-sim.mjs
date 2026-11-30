// Synthetic head-pointer spike: current filter (One Euro + 4 px leash) vs adaptive settle (hysteresis).
// All signals are SYNTHETIC (no real pose trace exists in the H4 logs). Numbers = estimates, not measurements.
const FPS = 30, DT = 1 / FPS, W = 1280, YAW_RANGE = 22, PXDEG = W / (2 * YAW_RANGE);
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

class OneEuro {
  constructor(minCut = 0.5, beta = 0.05, dCut = 1) { Object.assign(this, { minCut, beta, dCut }); this.x = null; }
  a(c) { const r = 2 * Math.PI * c * DT; return r / (1 + r); }
  step(raw) {
    if (this.x === null) { this.x = raw; this.prev = raw; this.v = 0; return raw; }
    const d = (raw - this.prev) / DT; this.prev = raw;
    this.v += this.a(this.dCut) * (d - this.v);
    const c = this.minCut + this.beta * Math.abs(this.v);
    this.x += this.a(c) * (raw - this.x); return this.x;
  }
}

// A: current production path (head.ts): One Euro on yaw, then leash 4 px.
function makeCurrent() {
  const f = new OneEuro(); let aim = null;
  return (yaw) => {
    const t = f.step(yaw) * PXDEG;
    if (aim === null) aim = t; else if (Math.abs(t - aim) > 4) aim = t - Math.sign(t - aim) * 4;
    return aim;
  };
}

// B: adaptive settle. Jitter sigma learned online while slow; settle when slow for SETTLE_MS;
// leave only if deviation > max(R_MIN, K*sigma) or speed > V_OUT. Glide on exit.
function makeSettle({ vIn = 2, vOut = 5, settleMs = 150, rMin = 0.2, k = 3, glideMs = 120 } = {}) {
  const f = new OneEuro(); let sigma2 = 0.02, slowFor = 0, held = null, glide = 0, last = null, prevF = null, aim = null;
  return (yaw) => {
    const fy = f.step(yaw);
    const speed = prevF === null ? 0 : Math.abs(fy - prevF) / DT; prevF = fy;
    if (speed < vIn) { const e = yaw - fy; sigma2 += 0.02 * (e * e - sigma2); slowFor += DT * 1000; } else slowFor = 0;
    const r = Math.max(rMin, k * Math.sqrt(sigma2));
    if (held === null && slowFor >= settleMs) held = fy;
    if (held !== null && (Math.abs(fy - held) > r || speed > vOut)) { held = null; glide = glideMs; }
    const target = (held ?? fy) * PXDEG;
    if (aim === null) aim = target;
    else if (glide > 0) { aim += (target - aim) * Math.min(1, DT * 1000 / glide); glide -= DT * 1000; }
    else aim = target;
    last = aim; return aim;
  };
}


// C: adaptive leash. Leash radius (px) grows with learned jitter while slow, shrinks to base when fast. Continuous: no freeze, no jump.
function makeAdaptiveLeash({ vIn = 2, k = 2.5, base = 4, maxPx = 12, alpha = 0.02 } = {}) {
  const f = new OneEuro(); let sigma2 = 0.01, prevF = null, aim = null;
  return (yaw) => {
    const fy = f.step(yaw);
    const speed = prevF === null ? 0 : Math.abs(fy - prevF) / DT; prevF = fy;
    if (speed < vIn) { const e = yaw - fy; sigma2 += alpha * (e * e - sigma2); }
    const slowR = Math.min(maxPx, Math.max(base, k * Math.sqrt(sigma2) * PXDEG));
    const r = speed < vIn ? slowR : base + (slowR - base) * Math.max(0, 1 - (speed - vIn) / vIn);
    const t = fy * PXDEG;
    if (aim === null) aim = t; else if (Math.abs(t - aim) > r) aim = t - Math.sign(t - aim) * r;
    return aim;
  };
}

function signal(kind, n) {
  const out = []; let sway = 0;
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    const jitter = 0.12 * gauss();                       // tracker noise, deg (estimate)
    sway = 0.97 * sway + 0.03 * 0.6 * gauss();            // slow postural drift
    const breath = 0.15 * Math.sin(2 * Math.PI * 0.25 * t); // breathing, 15/min
    let intent = 0;
    if (kind === 'speak') intent = (t > 1 && t < 2.2) ? 0.8 * Math.sin(Math.PI * (t - 1) / 1.2) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 5 * t)) : 0;
    if (kind === 'small') intent = t > 1 ? Math.min(1, (t - 1) / 0.5) * 0.4 : 0;   // deliberate 0.4 deg (~23 px)
    if (kind === 'large') intent = t > 1 ? Math.min(1, (t - 1) / 0.4) * 10 : 0;    // deliberate 10 deg
    out.push({ t, yaw: intent + jitter + sway + breath, intent });
  }
  return out;
}

function run(kind, make) {
  const s = signal(kind, FPS * 4); const step = make(); const xs = s.map((p) => step(p.yaw));
  const settle = xs.slice(FPS * 0.5);
  const wander = Math.max(...settle) - Math.min(...settle);
  let pathPx = 0; for (let i = FPS * 0.5 + 1; i < xs.length; i++) pathPx += Math.abs(xs[i] - xs[i - 1]);
  let jump = 0; for (let i = FPS + 1; i < xs.length; i++) jump = Math.max(jump, Math.abs(xs[i] - xs[i - 1]));
  const final = xs.at(-1) - xs[FPS * 0.9], want = s.at(-1).intent * PXDEG;
  const tgt = 0.9 * want; let t90 = null;
  for (let i = FPS; i < xs.length; i++) if (Math.abs(xs[i] - xs[FPS * 0.9]) >= Math.abs(tgt)) { t90 = Math.round((i - FPS) * DT * 1000); break; }
  return { jumpPx: +jump.toFixed(1), wanderPx: +wander.toFixed(1), pathPx: +pathPx.toFixed(0), finalShiftPx: +final.toFixed(1), wantPx: +want.toFixed(1), t90ms: t90 };
}

for (const kind of ['still', 'speak', 'small', 'large']) {
  const rows = { current: [], settle: [], aleash: [] };
  for (let rep = 0; rep < 20; rep++) {
    seed = 1000 + rep; rows.current.push(run(kind, makeCurrent));
    seed = 1000 + rep; rows.settle.push(run(kind, () => makeSettle()));
    seed = 1000 + rep; rows.aleash.push(run(kind, () => makeAdaptiveLeash()));
  }
  const mean = (a, k) => { const v = a.map((r) => r[k]).filter((x) => x !== null); return v.length ? +(v.reduce((p, q) => p + q, 0) / v.length).toFixed(1) : null; };
  for (const [name, a] of Object.entries(rows)) {
    console.log(kind.padEnd(6), name.padEnd(8), JSON.stringify({ jumpPx: mean(a, 'jumpPx'), wanderPx: mean(a, 'wanderPx'), pathPx: mean(a, 'pathPx'), finalShiftPx: mean(a, 'finalShiftPx'), wantPx: mean(a, 'wantPx'), t90ms: mean(a, 't90ms'), t90miss: a.filter((r) => r.t90ms === null).length }));
  }
}
