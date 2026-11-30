// H2/H3 throw-away test bench. Mic + calibration + classification copied from spike vj.html; vj-core.js is unchanged.
'use strict';
const LABEL = ['ee', 'ah', 'oo', 'er'], DIR = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const $ = id => document.getElementById(id), st = m => $('status').textContent = m;
const DWELL_MS = 600, STOP_DWELL_MS = 1500, FREEHAND_END_MS = 500, FIXED_PX_S = 220, HOP_S = 0.01, SHAPE_COMMIT_MS = 1200; // coordinator: shape end needs a longer pause than a breath (H2 parameter)
const stage = $('stage'), board = $('board'), ink = $('ink').getContext('2d'), ov = $('ov').getContext('2d');
const BX = 26, BY = 26, BW = 800, BH = 560; // board inner origin in stage coords (24 + 2px border)
let ctx, mic = null, model = null, gateDb = null, onFrame = () => {};
const LVL = [];
function rmsDb(f) { let s = 0; for (let i = 0; i < f.length; i++) s += f[i] * f[i]; return 10 * Math.log10(s / f.length + 1e-12); }
async function ensureMic() {
  if (mic) return mic;
  ctx = new AudioContext({ sampleRate: VJ.SR });
  mic = await VJ.openMic(ctx, (frame, meta) => { const db = rmsDb(frame); LVL.push(db); if (LVL.length > 300) LVL.shift(); onFrame(frame, meta); });
  return mic;
}
// ---- calibration: identical to the spike (2 s silence floor, gate = p90 + 12 dB, 5 s per vowel) ----
const ARROW = ['↑', '↓', '←', '→'], MIN_CAL = 120;
async function calibrate() {
  await ensureMic(); const samples = [], floor = [], got = [0, 0, 0, 0]; let phase = 'floor', cur = -1;
  onFrame = (f) => { const db = rmsDb(f);
    if (phase === 'floor') floor.push(db);
    else if (phase === 'v' && db > gateDb) { samples.push({ c: VJ.mfcc(f), y: cur }); got[cur]++; calUI(got); } };
  st('🤫 Im lặng 2 giây (đo tiếng ồn nền)…'); await sleep(2000);
  floor.sort((a, b) => a - b); const p90 = floor[Math.floor(floor.length * 0.9)];
  if (p90 <= -115) { onFrame = () => {}; throw new Error('Micro không có tín hiệu — có thể đang TẮT TIẾNG. Bật micro rồi bấm lại.'); }
  if (p90 > -50) { onFrame = () => {}; throw new Error(`Lúc đo im lặng vẫn ồn (${p90.toFixed(0)} dB). Im lặng hẳn 2 giây đầu rồi bấm lại.`); }
  gateDb = p90 + 12; calUI(got);
  for (let k = 0; k < 4; k++) {
    for (let at = 1; at <= 3 && got[k] < MIN_CAL; at++) {
      phase = 'pause'; st(at === 1 ? `Chuẩn bị: "${LABEL[k]}" (${ARROW[k]})` : `Chưa đủ mẫu "${LABEL[k]}" — làm lại, kéo dài đều hơn`); await sleep(1200);
      cur = k; phase = 'v'; st(`🗣️ Kéo dài "${LABEL[k]}" ${ARROW[k]} (4 giây)`); await sleep(4000); phase = 'pause';
    }
  }
  model = VJ.fitGauss(samples, 4); model.gateDb = gateDb;
  if (model.cnt.some(c => c < 30)) { onFrame = () => {}; throw new Error('Có âm gần như không thu được mẫu (' + model.cnt.join('/') + '). Bấm lại.'); }
  st(`✅ Đã dạy xong. Mẫu mỗi âm ${model.cnt.join('/')}; ngưỡng ${gateDb.toFixed(0)} dB. Giờ chọn Task rồi bấm Begin trial.`);
  onFrame = step;
}
function calUI(got) { $('cal').innerHTML = LABEL.map((l, k) => `<span class="${got[k] >= MIN_CAL ? 'ok' : ''}">${l} ${ARROW[k]} ${Math.min(100, Math.round(100 * got[k] / MIN_CAL))}%</span>`).join(' '); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- targets ----
const DOCK = ['Move', 'Freehand', 'Line', 'Circle', 'Undo'];
const targets = {}; // id -> {el, x,y,w,h, need}
DOCK.forEach((name, i) => { const el = document.createElement('div'); el.className = 'tgt'; el.dataset.id = name;
  el.innerHTML = name + '<div class="fill"></div>'; el.style.left = (24 + i * 152) + 'px'; el.style.top = '608px'; el.style.width = '136px';
  $('dock').appendChild(el); });
document.querySelectorAll('.tgt').forEach(el => { const id = el.dataset.id;
  targets[id] = { el, need: id === 'stop' ? STOP_DWELL_MS : DWELL_MS }; });
function layout() { const s = stage.getBoundingClientRect();
  for (const t of Object.values(targets)) { const r = t.el.getBoundingClientRect(); Object.assign(t, { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }); } }
function hit(x, y) { for (const [id, t] of Object.entries(targets)) if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) return id; return null; }
const onBoard = (x, y) => x >= BX && x <= BX + BW && y >= BY && y <= BY + BH;

// ---- interaction state (D-01, D-18, D-19) ----
const S = { x: 490, y: 330, tool: 'Move', phase: 'idle' /* idle|armed|inking|preview */, start: null, pts: [], silentMs: 0,
  dwellId: null, dwellMs: 0, canvasDwellMs: 0, ops: [], hist: [], voiced: false, pendingSel: null };
let speedMode = 'FIXED';
function step(f) {
  const db = rmsDb(f); let cls = -1, margin = 0;
  if (db > model.gateDb) { const r = VJ.classify(model, VJ.mfcc(f)); cls = r.cls; margin = r.margin; } // gate 1: silence
  S.hist.push(cls); if (S.hist.length > 3) S.hist.shift();
  const cnt = [0, 0, 0, 0]; S.hist.forEach(h => h >= 0 && cnt[h]++); let sm = cls < 0 ? -1 : cnt.indexOf(Math.max(...cnt));
  if (sm >= 0 && cnt[sm] < 2) sm = -1; // gate 2: confidence = majority of last 3 frames agrees (spike smoothing, made strict)
  const voiced = sm >= 0;
  if (voiced && !S.voiced) trialEv('burst');
  S.voiced = voiced;
  if (voiced) {
    S.silentMs = 0; S.dwellMs = 0; S.canvasDwellMs = 0;
    const sp = speedMode === 'FIXED' ? FIXED_PX_S * HOP_S : Math.min(6, 1 + (db - model.gateDb) / 6);
    const px = S.x, py = S.y;
    S.x = Math.max(4, Math.min(976, S.x + DIR[sm][0] * sp)); S.y = Math.max(4, Math.min(696, S.y + DIR[sm][1] * sp));
    trialEv('move', Math.hypot(S.x - px, S.y - py));
    if (S.phase === 'inking' || S.phase === 'preview') {
      if (!onBoard(S.x, S.y)) { S.phase === 'inking' ? commitFreehand() : cancelShape(); }
      else if (S.phase === 'inking') { const last = S.pts[S.pts.length - 1]; S.pts.push([S.x - BX, S.y - BY]); inkSeg(last, S.pts[S.pts.length - 1]); }
      else S.pts = [S.start, [S.x - BX, S.y - BY]];
    }
  } else if (db > model.gateDb) {
    // coordinator fix (30/11): voicing but not confident = stand still; it is NOT silence, so it must not advance
    // dwell or end a stroke (keeps latched values < 0 untouched)
    S.silentMs = 0; if (S.dwellMs > 0) S.dwellMs = 0; if (S.canvasDwellMs > 0) S.canvasDwellMs = 0;
  } else {
    S.silentMs += 10;
    if (S.phase === 'inking' && S.silentMs >= FREEHAND_END_MS) commitFreehand();
    const id = hit(S.x, S.y);
    if (id) { if (id !== S.dwellId) { S.dwellId = id; S.dwellMs = 0; } S.dwellMs += 10;
      if (S.dwellMs >= targets[id].need) { S.dwellMs = -1e9; select(id); } }
    else { S.dwellId = null; S.dwellMs = 0; }
    if (onBoard(S.x, S.y) && (S.phase === 'armed' || S.phase === 'preview')) {
      S.canvasDwellMs += 10;
      if (S.canvasDwellMs >= (S.phase === 'preview' ? SHAPE_COMMIT_MS : DWELL_MS)) { S.canvasDwellMs = -1e9; canvasDwell(); }
    }
  }
  hud(sm, db, margin);
}
function select(id) {
  trialEv('select', id);
  if (id === 'stop') { stopMic(); return; }
  if (S.phase === 'inking') commitFreehand(); if (S.phase === 'preview') cancelShape();
  if (id === 'Undo') { const op = S.ops.pop(); trialEv('undo'); redraw(); return; }
  S.tool = id; S.phase = id === 'Move' ? 'idle' : 'armed';
}
function canvasDwell() {
  const p = [S.x - BX, S.y - BY];
  if (S.phase === 'armed') {
    if (S.tool === 'Freehand') { S.phase = 'inking'; S.pts = [p]; S.silentMs = 0; }
    else { S.phase = 'preview'; S.start = p; S.pts = [p, p]; }
  } else if (S.phase === 'preview') {
    if (Math.hypot(p[0] - S.start[0], p[1] - S.start[1]) < 6) { S.canvasDwellMs = 0; return; } // same point: keep waiting
    S.ops.push({ kind: S.tool, a: S.start, b: p }); trialEv('shape', { kind: S.tool, a: S.start, b: p });
    S.phase = 'idle'; S.tool = 'Move'; redraw();
  }
}
function commitFreehand() { if (S.pts.length > 1) { S.ops.push({ kind: 'Freehand', pts: S.pts }); trialEv('ink', S.pts); }
  S.pts = []; S.phase = 'idle'; S.tool = 'Move'; redraw(); }
function cancelShape() { S.phase = 'idle'; S.tool = 'Move'; S.pts = []; }
function stopMic() { onFrame = () => {}; if (mic) mic.stream.getTracks().forEach(t => t.stop()); if (ctx) ctx.close(); mic = null; st('Mic stopped (dwell on Stop Mic).'); }

// ---- drawing ----
function inkSeg(a, b) { ink.strokeStyle = '#F4F1EA'; ink.lineWidth = 3; ink.lineCap = 'round'; ink.beginPath(); ink.moveTo(...a); ink.lineTo(...b); ink.stroke(); }
function drawShape(g, op) {
  g.beginPath();
  if (op.kind === 'Line') { g.moveTo(...op.a); g.lineTo(...op.b); }
  else if (op.kind === 'Circle') { g.arc(op.a[0], op.a[1], Math.hypot(op.b[0] - op.a[0], op.b[1] - op.a[1]), 0, 7); }
  else { g.moveTo(...op.pts[0]); op.pts.forEach(p => g.lineTo(...p)); }
  g.stroke();
}
function redraw() { ink.clearRect(0, 0, BW, BH); ink.strokeStyle = '#F4F1EA'; ink.lineWidth = 3; ink.lineCap = 'round'; S.ops.forEach(op => drawShape(ink, op)); }
function frame() {
  ov.clearRect(0, 0, BW, BH);
  const T = trial && trial.target;
  if (T) { ov.strokeStyle = '#FFD166'; ov.lineWidth = 2; ov.setLineDash([6, 6]);
    if (T.A) { [T.A, T.B].forEach((p, i) => { ov.beginPath(); ov.arc(p[0], p[1], 20, 0, 7); ov.stroke(); ov.fillStyle = '#FFD166'; ov.fillText('AB'[i], p[0] + 24, p[1]); }); ov.beginPath(); ov.moveTo(...T.A); ov.lineTo(...T.B); ov.stroke(); }
    if (T.C) { ov.beginPath(); ov.arc(T.C[0], T.C[1], T.R, 0, 7); ov.stroke(); ov.beginPath(); ov.arc(T.C[0], T.C[1], 4, 0, 7); ov.stroke(); }
    if (T.from) { ov.beginPath(); ov.arc(T.from[0], T.from[1], 20, 0, 7); ov.stroke(); }
    ov.setLineDash([]); }
  if (S.phase === 'preview') { ov.strokeStyle = '#FF8A3D'; ov.lineWidth = 3; ov.setLineDash([4, 4]); drawShape(ov, { kind: S.tool, a: S.pts[0], b: S.pts[1] }); ov.setLineDash([]); }
  $('cursor').style.left = S.x + 'px'; $('cursor').style.top = S.y + 'px';
  $('cursor').style.borderColor = S.phase === 'inking' ? '#FF7A7A' : S.phase === 'idle' ? '#FFD166' : '#5EE6A8';
  for (const [id, t] of Object.entries(targets)) { const on = id === S.dwellId && S.dwellMs > 0;
    t.el.classList.toggle('on', on || id === S.tool); t.el.querySelector('.fill').style.width = on ? Math.min(100, 100 * S.dwellMs / t.need) + '%' : '0'; }
  requestAnimationFrame(frame);
}
function drawLvl() {
  const c = $('lvl'), g = c.getContext('2d'), W = c.width, H = c.height, y = d => H - Math.max(0, Math.min(1, (d + 100) / 90)) * H;
  g.clearRect(0, 0, W, H); g.strokeStyle = '#333'; for (const d of [-80, -60, -40, -20]) { g.beginPath(); g.moveTo(0, y(d)); g.lineTo(W, y(d)); g.stroke(); }
  if (gateDb !== null) { g.strokeStyle = '#FFD166'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, y(gateDb)); g.lineTo(W, y(gateDb)); g.stroke(); g.setLineDash([]); }
  const n = LVL.length, stp = W / 300; g.beginPath(); LVL.forEach((d, i) => i ? g.lineTo(W - (n - i) * stp, y(d)) : g.moveTo(W - (n - i) * stp, y(d)));
  g.strokeStyle = '#5bb4ff'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; requestAnimationFrame(drawLvl);
}
requestAnimationFrame(drawLvl);
function hud(sm, db, margin) {
  const h = $('hear');
  if (sm >= 0) { h.textContent = LABEL[sm] + ' ' + ARROW[sm]; h.className = 'hear on'; }
  else if (db > model.gateDb) { h.textContent = '? (chưa chắc — đứng yên)'; h.className = 'hear unsure'; }
  else { h.textContent = '· im lặng' + (S.dwellId ? ` — đang chọn ${S.dwellId}` : ''); h.className = 'hear'; }
 $('hud').textContent = `class ${sm >= 0 ? LABEL[sm] : '—'}  ${db.toFixed(0)} dBFS  margin ${margin.toFixed(1)}\ntool ${S.tool} / ${S.phase}  silent ${S.silentMs} ms  ops ${S.ops.length}`; }

// ---- trials & logging ----
const LOG = { created: new Date().toISOString(), params: { DWELL_MS, STOP_DWELL_MS, FREEHAND_END_MS, FIXED_PX_S, SHAPE_COMMIT_MS }, trials: [] }; window.__h2h3 = LOG;
let trial = null;
const rnd = (a, b) => a + Math.random() * (b - a);
function beginTrial() {
  if (trial) endTrial();
  layout(); const task = $('task').value;
  trial = { mode: speedMode, task, tStart: Date.now(), tEnd: null, bursts: 0, accidental: 0, intended: 0, extraInkPx: 0, undo: 0,
    endpointErrPx: null, selections: [], effort: null, target: null, prompts: [], promptIdx: 0, travelPx: 0 };
  if (task === 'dock-dwell' || task === 'dock-pass') trial.prompts = Array.from({ length: 5 }, () => DOCK[Math.floor(Math.random() * 4)]); // exclude Undo to keep ops intact
  if (task === 'line') trial.target = { A: [rnd(80, 300), rnd(80, 480)], B: [rnd(500, 720), rnd(80, 480)] };
  if (task === 'circle') trial.target = { C: [rnd(250, 550), rnd(200, 360)], R: rnd(80, 150) };
  if (task === 'route') { trial.target = { from: [rnd(100, 700), rnd(80, 300)] }; trial.prompts = [DOCK[Math.floor(Math.random() * 5)]]; }
  if (trial.target && trial.target.from) { S.x = BX + trial.target.from[0]; S.y = BY + trial.target.from[1]; }
  S.hist = []; S.voiced = false;
  $('passdone').disabled = task !== 'dock-pass'; $('end').disabled = false; showPrompt();
}
function showPrompt() {
  document.querySelectorAll('.tgt').forEach(e => e.classList.remove('prompt'));
  if (!trial) { $('prompt').textContent = ''; return; }
  const p = trial.prompts[trial.promptIdx], t = trial.task;
  if (p) targets[p].el.classList.add('prompt');
  $('prompt').textContent = `[${trial.mode}] ` + ({ 'dock-dwell': `Dwell-select "${p}" (${trial.promptIdx + 1}/5)`,
    'dock-pass': `Voice ACROSS "${p}" without stopping on it (${trial.promptIdx + 1}/5), then experimenter clicks Pass done`,
    line: 'Line: select Line, dwell at A, travel, dwell at B', circle: 'Circle: select Circle, dwell at centre, travel to rim, dwell',
    route: `From the ring, travel to "${p}" and dwell-select it` })[t];
}
function trialEv(kind, v) {
  if (!trial || trial.tEnd) return;
  if (kind === 'burst') trial.bursts++;
  if (kind === 'move') { trial.travelPx += v; }
  if (kind === 'undo') trial.undo++;
  if (kind === 'ink') { const len = v.reduce((s, p, i) => i ? s + Math.hypot(p[0] - v[i - 1][0], p[1] - v[i - 1][1]) : 0, 0);
    trial.extraInkPx += Math.round(len); } // freehand ink is unintended in every H2/H3 task
  if (kind === 'select') {
    const expected = trial.prompts[trial.promptIdx];
    const ok = trial.task === 'dock-dwell' || trial.task === 'route' ? v === expected
      : (trial.task === 'line' && v === 'Line') || (trial.task === 'circle' && v === 'Circle');
    trial.selections.push({ t: Date.now() - trial.tStart, id: v, ok });
    if (ok) trial.intended++; else trial.accidental++;
    if (ok && trial.task === 'route') { const t = targets[v]; trial.endpointErrPx = Math.round(Math.hypot(S.x - (t.x + t.w / 2), S.y - (t.y + t.h / 2))); endTrial(); return; }
    if (ok && trial.task === 'dock-dwell') { trial.promptIdx++; if (trial.promptIdx >= 5) { endTrial(); return; } showPrompt(); }
  }
  if (kind === 'shape') { const T = trial.target, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (trial.task === 'line' && v.kind === 'Line') { const e1 = Math.max(d(v.a, T.A), d(v.b, T.B)), e2 = Math.max(d(v.a, T.B), d(v.b, T.A));
      trial.endpointErrPx = Math.round(Math.min(e1, e2)); endTrial(); }
    if (trial.task === 'circle' && v.kind === 'Circle') { trial.centreErrPx = Math.round(d(v.a, T.C)); trial.radiusErrPx = Math.round(Math.abs(d(v.a, v.b) - T.R));
      trial.endpointErrPx = Math.max(trial.centreErrPx, trial.radiusErrPx); endTrial(); } }
}
function endTrial() {
  if (!trial || trial.tEnd) return;
  trial.tEnd = Date.now(); trial.durationS = +((trial.tEnd - trial.tStart) / 1000).toFixed(2);
  trial.correctionBursts = Math.max(0, trial.bursts - 1); trial.travelPx = Math.round(trial.travelPx);
  const e = $('effort').value; trial.effort = e ? +e : null;
  const rec = Object.assign({}, trial); delete rec.target; rec.targetGeom = trial.target; delete rec.promptIdx;
  LOG.trials.push(rec); trial = null;
  $('passdone').disabled = true; $('end').disabled = true; showPrompt(); renderTrials();
}
function renderTrials() { $('trials').innerHTML = '<pre id="status">' + LOG.trials.map((t, i) =>
  `${i + 1} ${t.mode.padEnd(8)} ${t.task.padEnd(10)} ${t.durationS}s err ${t.endpointErrPx ?? '-'} corr ${t.correctionBursts} acc ${t.accidental} ink ${t.extraInkPx} undo ${t.undo} eff ${t.effort ?? '?'}`).join('\n') + '</pre>'; }
// late effort entry applies to the last finished trial
$('effort').onchange = () => { if (!trial && LOG.trials.length) { LOG.trials[LOG.trials.length - 1].effort = +$('effort').value || null; renderTrials(); } };

// ---- panel wiring ----
$('start').onclick = async () => { $('start').disabled = true; try { layout(); await calibrate(); } catch (e) { st('❌ ' + (e.message || e)); $('start').disabled = false; } };
$('speed').onchange = () => { speedMode = $('speed').value; $('mode').textContent = speedMode; };
$('begin').onclick = beginTrial; $('end').onclick = endTrial;
$('passdone').onclick = () => { if (!trial) return; trial.promptIdx++; if (trial.promptIdx >= 5) endTrial(); else showPrompt(); };
$('next').onclick = () => { if (trial) endTrial(); $('effort').value = ''; speedMode = speedMode === 'FIXED' ? 'LOUDNESS' : 'FIXED'; $('speed').value = speedMode; $('mode').textContent = speedMode; beginTrial(); };
$('dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(LOG, null, 2)], { type: 'application/json' }));
  a.download = `h2h3-log-${Date.now()}.json`; a.click(); };
window.addEventListener('resize', layout);
$('mode').textContent = speedMode; layout(); requestAnimationFrame(frame);
