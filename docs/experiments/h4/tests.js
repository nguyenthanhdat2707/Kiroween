// H4 guided tests: calibration + T1–T6 (final-design.md §3) + V4 (clutch / history / negatives 9:45 and mouth 5 min). Loaded by index.html; imports the engine from app.js.
// v3: the tests live in the right drawer ("Kiểm thử"); cues show in the bottom banner; calibration shows in a centred card; T3/R targets are placed in the visible canvas.
// v4: the teaching step consumes the SAME segmentation events and shared rules as the runtime (see app.js onBurstEnd), the mouth step trains the personal classifier (mouth.js).
import { H } from './app.js';
import { ico } from './icons.js';
import { trainMouth } from './mouth.js';
const { C, IMPL, S, D, P, PERF, LOG, STAGE, LABELS, METER, trace, on, setMode, $, median, pctl, flashHear, logEvent } = H;

// ====================================================================================
// §3 thresholds (final-design.md). Shown on screen and used for the automatic PASS/FAIL.
// ====================================================================================
export const T = {
  T1: { WINDOW_FROM_S: 30, WINDOW_S: 60, RUN_S: 90, CAM_PER_S_MIN: 24, AUDIO_PER_S_MIN: 98, INFER_P95_MS_MAX: 25, STALLS_MAX: 3, STALL_MS: 50, EXTERNAL_REQ_MAX: 0, LIVE_TRACKS_MAX: 0 },
  T2: { N: 30, PER_SOUND: 10, CORRECT_MIN: 27, PER_SOUND_MIN: 9, LATENCY_P50_MS_MAX: 150, PROMPT_MS: 4000, EXTRA_WAIT_MS: 900 },
  T3: { CLICKS: 12, PER_ZONE: 4, HOLDS: 6, HITS_MIN: 11, ZONE_HITS_MIN: 3, TARGET_PX: 24, MEDIAN_ERR_PX_MAX: 12, RAW_SHIFT_P95_PX_MAX: 24, AIM_TO_COMMIT_P95_PX_MAX: 10, TRIAL_TIMEOUT_MS: 12000, REPLAY_OFFSETS_MS: [0, 100, 150] },
  T4: { READ_S: 60, SPEAKER_S: 30, MISC_S: 30, READ_CLICKS_MAX: 1, READ_CMDS_MAX: 1, READ_UNDO_MAX: 0, OTHER_CLICKS_MAX: 0 },
  T5: { FIRST_DONE_S_MAX: 90, ERRORS_MAX: 1, GATE_OPEN_FRAC_MAX: 0.10, VOICE_CMD_PER_MIN_MAX: 20, VOICE_PRACTICE_MIN: 10 },
  T6: { THROAT_MAX: 1, THROAT_RISE_MAX: 1, NECK_MAX: 2, JAW_MAX: 2 },
};
LOG.constants.thresholds = T;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rangeOf = a => a.length ? Math.max(...a) - Math.min(...a) : 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const modeVi = m => m === 'voice' ? 'Có tiếng' : 'Nghỉ giọng';
const f1 = v => Number.isFinite(v) ? v.toFixed(1) : '—';
// Lantern colours for canvas drawing (read once from the CSS tokens)
const tok = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const COL = { warn: tok('--vj-state-warn') || '#FFC24B', candle: tok('--vj-focus') || '#FFD166', text: tok('--vj-text') || '#F4F1EA' };

// ---------- run control, banner ----------
let run = null;
function begin(name) { if (run) run.aborted = true; run = { name, aborted: false }; S.testRunning = true; $('runName').textContent = name; $('runBar').hidden = false; return run; }
function end(r) { if (run === r) run = null; S.testRunning = !!run; bn.since = null; bn.end = null; $('bnTimer').textContent = ''; if (!run) { $('runBar').hidden = true; hideBannerLater(3500); } H.refreshTargets(); }
async function wait(ms, r) { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (r.aborted) throw new Error('aborted'); await sleep(40); } }
const bn = { since: null, end: null };
let bnHide = 0;
function showBanner(on) { const b = $('banner'); if (b.hidden === !on) return; b.hidden = !on; H.refreshTargets(); }
function hideBannerLater(ms) { clearTimeout(bnHide); bnHide = setTimeout(() => { if (!run) showBanner(false); }, ms); }
// cue banner: very large cue text (size chosen by length), title, step n/N, countdown. `small` is kept for the old call signature and ignored.
function banner(title, prompt, small, step) {
  clearTimeout(bnHide); const b = $('banner'), p = String(prompt);
  $('bnTitle').textContent = title; $('bnStep').textContent = step || ''; $('bnPrompt').textContent = p;
  b.dataset.size = p.length <= 9 ? 'xl' : p.length <= 22 ? 'lg' : p.length <= 40 ? 'md' : p.length <= 160 ? 'sm' : 'long';
  $('bnPrompt').scrollTop = 0; showBanner(true);
}
setInterval(() => { const n = performance.now(), t = bn.end ? Math.max(0, (bn.end - n) / 1000).toFixed(0) + ' s' : bn.since ? ((n - bn.since) / 1000).toFixed(0) + ' s' : ''; $('bnTimer').textContent = t; $('runTime').textContent = t; }, 200);
const safe = fn => async (...a) => {
  try { await fn(...a); }
  catch (e) { if (String(e.message) !== 'aborted') { console.error(e); H.setSys('Lỗi bài thử: ' + e.message, 'bad'); logEvent('test-error', { msg: String(e.message) }); } else { banner('Đã dừng', 'Bài bị dừng.'); } }
  finally { if (!run || run.aborted) { run = null; S.testRunning = false; bn.since = null; bn.end = null; $('bnTimer').textContent = ''; $('runBar').hidden = true; hideBannerLater(3500); H.refreshTargets(); } }
};
function needMedia() { if (!S.mediaOn) { H.setSys('Bấm “Bắt đầu” (bật camera + mic) trước.', 'bad'); return false; } return true; }
function verdict(checks) { return checks.some(c => c.pass === false) ? 'FAIL' : checks.some(c => c.pass === null) ? 'PENDING' : 'PASS'; }
function renderChecks(el, checks) {
  const v = verdict(checks);
  el.innerHTML = '<table><tr><th>Phép đo</th><th>Giá trị</th><th>Ngưỡng (final-design §3)</th><th>Kết quả</th></tr>' + checks.map(c => `<tr><td>${c.label}</td><td>${c.value}</td><td>${c.thr}</td><td class="${c.pass === true ? 'pass' : c.pass === false ? 'fail' : 'pend'}">${c.pass === true ? 'PASS' : c.pass === false ? 'FAIL' : 'CHỜ'}</td></tr>`).join('') +
    `</table><div class="verdict ${v === 'PASS' ? 'pass' : v === 'FAIL' ? 'fail' : 'pend'}">Kết luận: ${v}</div>`;
  return v;
}
const chk = (label, value, thr, pass) => ({ label, value, thr, pass });

// ---------- tabs / panes ----------
const TABS = [['cal', '0 Hiệu chỉnh', '0 · Hiệu chỉnh có hướng dẫn'], ['t1', 'T1 Hiệu năng', 'T1 · Hiệu năng + mạng'], ['t2', 'T2 Lệnh âm', 'T2 · Lệnh âm'], ['t3', 'T3 Click', 'T3 · Click vào bia'], ['t4', 'T4 Nhầm', 'T4 · Lệnh nhầm'],
  ['t5', 'T5 Thiệp', 'T5 · Thiệp Halloween'], ['t6', 'T6 Cơ thể', 'T6 · Họng / cổ / hàm'], ['r', 'R Độ bền', 'R · Độ bền (≤10 phút)'], ['v4', 'V4 Khóa·Hàm', 'V4 · bài thử chủ dự án 9:45 + bài hàm 5 phút'], ['log', 'Nhật ký', 'Nhật ký']];
const PANES = {
  cal: `<h3>0 · Hiệu chỉnh có hướng dẫn (≤ ~90 s; bản nhanh ≤ ~60 s)</h3>
    <div class="thr">Bắt buộc: lệnh bị tắt cho tới khi xong cả âm + đầu + hàm. Trước khi bắt đầu: chấm nền họng / cổ / hàm (0–10) ngay dưới đây. Rồi bấm “Chạy hiệu chỉnh” hoặc “Hiệu chỉnh nhanh (60 s)”: thẻ hiệu chỉnh hiện giữa màn hình với 5 bước, đồng hồ tổng và nút “làm lại từ bước này” ở từng dòng. Bước dạy âm dùng <b>cùng bộ cắt đoạn và cùng luật</b> với lúc chạy (nói ngắn, có cao độ, không giống tiếng mưa), nên lý do trượt hiện ngay (thẻ này + thẻ “Máy đang nghe”). Bước 7 dạy hàm cá nhân: khép, mở “ah” ×3, nói, cười, cúi đầu. Im lặng ≤ −115 dB = mic tắt (dừng). Sàn &gt; −50 dBFS = cảnh báo “phòng đang ồn (mưa/quạt?)”, vẫn chạy tiếp vì sàn thích nghi tự theo tiếng ồn.</div>
    <div id="rt-baseline"></div>
    <div class="btnrow"><button class="pri" id="calRun">${ico('play')}Chạy hiệu chỉnh</button><button class="pri" id="calRunQuick">${ico('bolt')}Hiệu chỉnh nhanh (60 s)</button><button id="calOpen">${ico('list')}Mở thẻ hiệu chỉnh</button></div>`,
  t1: `<h3>T1 · Hiệu năng + mạng (90 s)</h3>
    <div class="thr">Trong cửa sổ 60 s ổn định (giây 30–90): ≥24 kết quả camera/s · ≥98 khung âm/s · p95 suy luận video ≤25 ms · ≤3 lần khựng &gt;50 ms.<br>Cả bài: 0 request ra ngoài origin · 0 upload dữ liệu dẫn xuất · 0 track còn chạy lúc dừng. CSP chặn được đếm riêng.<br>Việc làm: mở DevTools → Network và giữ log. Trong 90 s hãy xoay đầu, mở hàm, nói ah/ee/oo như đang dùng thật. Cuối bài trang sẽ tự dừng tracker + camera + mic.</div>
    <div class="btnrow"><button class="pri" id="t1Run">${ico('play')}Chạy T1 (90 s)</button><button id="t1Restart">${ico('refresh')}Bật lại camera + mic sau T1</button></div>
    <div id="t1Live" class="status mut"></div><div id="t1Res"></div>`,
  t2: `<h3>T2 · 30 lệnh âm (10 ah, 10 ee, 10 oo)</h3>
    <div class="thr">≥27/30 đúng, từng âm ≥9/10 · mỗi lần đúng chỉ có một lệnh · p50 commit ≤150 ms sau offset thật của burst.<br>Cách chạy: hiệu chỉnh xong, bấm chạy; mỗi lượt có 4 s để nói đúng âm hiện ra, nhẹ ~250 ms, miệng cử động. Lệnh trong T2 không tác động lên canvas.</div>
    <button class="pri" id="t2Run">${ico('play')}Chạy T2</button><div id="t2Live" class="status mut"></div><div id="t2Res"></div>`,
  t3: `<h3>T3 · 12 click mỗi chế độ vào bia 24 px</h3>
    <div class="thr">Mỗi chế độ: ≥11/12 trúng, mỗi dải (giữa / thấp / cao) ≥3/4 · sai số commit so tâm bia trung vị ≤12 px · p95 dịch thô do ra lệnh (các lượt giữ đầu) ≤24 px · p95 từ vị trí ngắm trước lệnh tới điểm commit ≤10 px.<br>Mỗi chế độ: 12 lượt click (4 giữa, 4 thấp, 4 cao) rồi 6 lượt giữ đầu trên dấu chuẩn. Bia nằm trong vùng canvas nhìn thấy: không dưới thanh công cụ, các thẻ nổi, banner hay bảng bên phải, nên dải “cao” và “thấp” là hàng sát mép vùng đó (góc pitch thật ghi ở kết quả). Vết 1 s quanh mỗi lệnh được lưu để so offset 0/100/150 ms.</div>
    <div class="btnrow"><button class="pri" id="t3Voice">${ico('play')}T3 · Có tiếng</button><button class="pri" id="t3Rest">${ico('play')}T3 · Nghỉ giọng</button></div>
    <div id="t3Live" class="status mut"></div><div id="t3Res"></div>`,
  t4: `<h3>T4 · Lệnh nhầm (đọc to, loa, thở/cười/ngáp, nghỉ)</h3>
    <div class="thr">Mỗi lượt đọc 60 s: ≤1 click nhầm · ≤1 lệnh nhầm tổng · 0 Undo nhầm. Loa 30 s (phát “ah”, miệng ĐÓNG) và 30 s thở/cười/ngáp một lần/quay ra vùng nghỉ: 0 click.<br>Canvas có sẵn một hình thử; mọi lệnh sinh ra đều tính là nhầm (kể cả khi đích vô hiệu), không tác động canvas.</div>
    <div class="btnrow"><button class="pri" id="t4Voice">${ico('play')}T4 · Có tiếng</button><button class="pri" id="t4Rest">${ico('play')}T4 · Nghỉ giọng</button></div>
    <div id="t4Live" class="status mut"></div><div id="t4Res"></div>`,
  t5: `<h3>T5 · Thiệp Halloween (tròn + 3 đoạn, đổi màu 1 lần, Undo 1 lần, xuất PNG)</h3>
    <div class="thr">Mỗi chế độ: hoàn thành thiệp đầu ≤90 s · ≤1 thao tác nhầm · có PNG. Phiên Có tiếng (≥10 phút thực hành): ≤10% thời gian gate mở · ≤20 lệnh giọng/phút.<br>Thứ tự gợi ý: Nghỉ giọng trước, rồi Có tiếng. Gợi ý: trỏ vào nút Circle (thanh công cụ) + ah, rồi ah đặt A, ah đặt B; nút Line + ah, A, B (×3); Menu (nút) → màu để đổi màu một lần; vẽ một hình sai rồi nói oo (Undo) và vẽ lại; trỏ vào PNG + ah. Menu không còn mở bằng giọng (ee = khoá/nhả). Hình mờ đứt nét chỉ là gợi ý.</div>
    <div class="btnrow"><button class="pri" id="t5Rest">${ico('play')}Thiệp · Nghỉ giọng</button><button class="pri" id="t5Voice">${ico('play')}Thiệp · Có tiếng</button><button id="t5Err">+1 thao tác nhầm (tự ghi)</button><button id="t5Prac">${ico('play')}Thực hành tự do · Có tiếng</button></div>
    <div id="rt-restcard"></div><div id="t5Live" class="status mut"></div><div id="t5Res"></div>`,
  t6: `<h3>T6 · Họng / cổ / hàm</h3>
    <div class="thr">Họng ≤1/10 ngay và sau 60 phút, tăng tối đa 1 điểm so với nền, không khàn · cổ ≤2/10 · hàm ≤2/10 ngay sau T5.<br>Nếu có khó chịu mới hoặc khàn, dừng nhánh đang thử và ghi trượt. Chấm +60 phút tính từ khi dừng, mất dưới một phút.</div>
    <b>Nền (trước bài thử)</b><div id="rt-baseline2"></div><b>Ngay sau T5</b><div id="rt-afterT5"></div><b>+60 phút sau khi dừng</b><div id="rt-plus60"></div>
    <div id="t6Res"></div>`,
  r: `<h3>R · Kiểm độ bền nhanh (≤10 phút): mưa/quạt, gõ phím, đọc to, âm ngắn, con trỏ đứng yên, cúi xuống mép dưới</h3>
    <div class="thr">Làm xong hiệu chỉnh (tab 0) trước. Bật mic ở đúng điều kiện thật (mưa hoặc quạt cứ để nguyên). Lệnh trong bài R không tác động canvas; chỉ được đếm.<br>
    R1 im lặng 2 phút → 0 lệnh · R2 gõ phím 15 s → 0 lệnh · R3 đọc to 60 s → ≤1 lệnh nhầm · R4 mỗi âm ah/ee/oo ngắn ×10 → ≥9/10 từng âm · R5 giữ đầu yên 10 s trên bia → rung p95 ≤3 px · R6 nhìn xuống mép dưới, nói ah ×4 → ≥3/4 được nhận.</div>
    <div class="btnrow"><button class="pri" id="rAll">${ico('play')}Chạy R1→R6</button></div>
    <span id="rSteps" class="btnrow"></span>
    <div id="rLive" class="status mut"></div><div id="rRes"></div>`,
  v4: `<h3>V4 · Bài thử chủ dự án (cd, 9 phút 45 giây) và bài hàm (km, ~5 phút)</h3>
    <div class="thr">Chạy bằng laptop, camera, mic thật; mưa/quạt cứ để nguyên. Cả hai bài tự chấm PASS/FAIL; ngưỡng là <b>giả thuyết</b> của vòng nghiên cứu, không phải kết quả đo. Lệnh sinh ra trong các chặng 2, 5 được ghi nhận nhưng không tác động canvas.<br>
    <b>cd</b> · 1 Dạy nhanh (≤2:15) · 2 Nói nhẹ ×30 (1:30) · 3 Khóa/nhả ×5 chu kỳ (2:30) · 4 Lịch sử 5 hình (1:30) · 5 Nền/gõ/đọc/hàm câm (2:00).<br>
    <b>km</b> · A 20 lần mở “ah” · B đọc to 30 s · C cười + ngáp · D cúi đầu 20° · E thiếu sáng · F quay đầu nhanh. Làm xong hiệu chỉnh (tab 0) trước bài hàm.</div>
    <div class="btnrow"><button class="pri" id="v4Run">${ico('play')}Chạy cả 5 chặng cd (9:45)</button></div>
    <div class="btnrow" id="v4Stages"></div>
    <div id="v4Live" class="status mut"></div><div id="v4Res"></div>
    <h3>Bài hàm (km)</h3>
    <div class="btnrow"><button class="pri" id="v4mRun">${ico('play')}Chạy A→F (~4,5 phút)</button><span id="v4mSteps" class="btnrow"></span></div>
    <div id="v4mLive" class="status mut"></div><div id="v4mRes"></div>`,
  log: `<h3>Nhật ký</h3><div class="cap">Toàn bộ nằm trong window.__h4; nút tải JSON (mũi tên xuống, góc trên trái) tải về. Không gửi đi đâu.</div><pre id="logSum" class="cap"></pre>`,
};
const tabsEl = $('tabs'), panesEl = $('panes');
for (const [id, label, full] of TABS) {
  const b = document.createElement('button'); b.textContent = label; b.title = full; b.dataset.tab = id; tabsEl.appendChild(b);
  const p = document.createElement('div'); p.className = 'pane'; p.id = 'pane-' + id; p.innerHTML = PANES[id]; panesEl.appendChild(p);
  b.addEventListener('click', () => showTab(id));
}
const stopBtn = document.createElement('button'); stopBtn.innerHTML = ico('stop') + 'Dừng bài đang chạy'; stopBtn.title = 'Dừng bài đang chạy'; stopBtn.addEventListener('click', () => { if (run) run.aborted = true; }); tabsEl.appendChild(stopBtn);
function showTab(id, reveal) {
  tabsEl.querySelectorAll('button[data-tab]').forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('act', on); b.setAttribute('aria-pressed', String(on)); });
  panesEl.querySelectorAll('.pane').forEach(p => p.classList.toggle('act', p.id === 'pane-' + id));
  if (id === 'log') logSummary(); if (reveal) H.openDrawer('tests');
}
showTab('cal');
function logSummary() { const t = LOG.tests, s = {}; for (const k of Object.keys(t)) s[k] = t[k] && (t[k].verdict || Object.fromEntries(Object.entries(t[k]).map(([m, v]) => [m, v && v.verdict]))); $('logSum').textContent = JSON.stringify({ verdicts: s, candidates: LOG.candidates.length, events: LOG.events.length, ratings: LOG.ratings, csp: LOG.perf.csp || [] }, null, 1); }

// ---------- rating sliders (shared by key) ----------
const ratingEls = [];
function ratingGroup(container, key, fields, hoarse) {
  const box = $(container); box.innerHTML = ''; LOG.ratings[key] = LOG.ratings[key] || {};
  for (const f of fields) {
    const row = document.createElement('div'); row.className = 'rating'; row.innerHTML = `<span>${f.label}</span><input type="range" min="0" max="10" step="1" value="0" aria-label="${f.label} (0–10)"><b class="rv">—</b>`;
    const inp = row.querySelector('input'), out = row.querySelector('.rv'); box.appendChild(row);
    inp.addEventListener('input', () => { LOG.ratings[key][f.id] = +inp.value; ratingEls.filter(e => e.key === key && e.id === f.id).forEach(e => { e.inp.value = inp.value; e.out.textContent = inp.value; }); evalT6(); });
    ratingEls.push({ key, id: f.id, inp, out });
  }
  if (hoarse) { const row = document.createElement('div'); row.className = 'rating check'; row.innerHTML = '<label><input type="checkbox"> Khàn khi nói bình thường</label>'; box.appendChild(row); const cb = row.querySelector('input'); cb.addEventListener('change', () => { LOG.ratings[key].hoarse = cb.checked; evalT6(); }); }
}
const TJC = [{ id: 'throat', label: 'Họng' }, { id: 'neck', label: 'Cổ' }, { id: 'jaw', label: 'Hàm' }];
ratingGroup('rt-baseline', 'baseline', TJC); ratingGroup('rt-baseline2', 'baseline', TJC); ratingGroup('rt-afterT5', 'afterT5', TJC, true);
ratingGroup('rt-plus60', 'plus60', [{ id: 'throat', label: 'Họng (+60 phút)' }], true); ratingGroup('rt-restcard', 'afterRestCard', [{ id: 'jaw', label: 'Điểm hàm ngay sau thiệp Nghỉ giọng' }]);
function evalT6() {
  const R = LOG.ratings, b = R.baseline, a = R.afterT5, p = R.plus60, th = T.T6, has = v => v !== undefined, checks = [];
  checks.push(chk('Họng ngay sau T5', has(a.throat) ? a.throat : 'chưa chấm', `≤${th.THROAT_MAX}`, has(a.throat) ? a.throat <= th.THROAT_MAX : null));
  checks.push(chk('Họng tăng so với nền', has(a.throat) && has(b.throat) ? a.throat - b.throat : 'thiếu nền/chấm', `≤${th.THROAT_RISE_MAX}`, has(a.throat) && has(b.throat) ? a.throat - b.throat <= th.THROAT_RISE_MAX : null));
  checks.push(chk('Khàn sau T5', a.hoarse === undefined ? 'chưa chọn' : a.hoarse ? 'có' : 'không', 'không khàn', a.hoarse === undefined ? null : !a.hoarse));
  checks.push(chk('Cổ ngay sau T5', has(a.neck) ? a.neck : 'chưa chấm', `≤${th.NECK_MAX}`, has(a.neck) ? a.neck <= th.NECK_MAX : null));
  checks.push(chk('Hàm ngay sau T5', has(a.jaw) ? a.jaw : 'chưa chấm', `≤${th.JAW_MAX}`, has(a.jaw) ? a.jaw <= th.JAW_MAX : null));
  checks.push(chk('Họng +60 phút', has(p.throat) ? p.throat : 'chưa chấm', `≤${th.THROAT_MAX} và tăng ≤${th.THROAT_RISE_MAX} so với nền`, has(p.throat) ? (p.throat <= th.THROAT_MAX && (!has(b.throat) || p.throat - b.throat <= th.THROAT_RISE_MAX)) : null));
  checks.push(chk('Khàn +60 phút', p.hoarse === undefined ? 'chưa chọn' : p.hoarse ? 'có' : 'không', 'không khàn', p.hoarse === undefined ? null : !p.hoarse));
  const v = renderChecks($('t6Res'), checks); LOG.tests.T6 = { verdict: v, checks, ratings: JSON.parse(JSON.stringify(R)), note: 'Họng ≥2 hoặc khàn: loại Có tiếng khỏi mặc định. Thiếu +60 phút: quyết định họng còn mở.' };
}
evalT6();

// ====================================================================================
// 0 · Calibration
// ====================================================================================
const CAL_ROWS = ['1 · Im lặng 2 s', '2 · Tâm đầu 2 s', '3 · Dải 4 hướng', '4 · Âm “ah” ×5', '5 · Âm “ee” ×5', '6 · Âm “oo” ×5', '7 · Hàm: khép · mở · nói · cười · cúi'];
$('calRows').innerHTML = CAL_ROWS.map((n, i) => `<div class="calrow"><div class="cl">${n}</div><div class="cs cap" id="cs${i}">chờ</div><button class="sm" data-ci="${i}" aria-label="Làm lại từ bước ${i + 1}" title="Làm lại từ bước này">${ico('undo')}</button><div class="bar"><div id="cb${i}"></div></div></div>`).join('');
const rowSet = (i, f, txt) => { $('cb' + i).style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; if (txt != null) $('cs' + i).textContent = txt; };
const calMsg = (t, cls) => { const e = $('calMsg'); e.textContent = t; e.className = 'status ' + (cls || 'mut'); };
// stepper (5 steps): 1 im lặng · 2 tâm đầu · 3 bốn hướng · 4 âm ah/ee/oo (rows 4–6) · 5 hàm
const STEP_OF = [0, 1, 2, 3, 3, 3, 4], calDone = new Set();
function paintStepper(cur) {
  const li = $('calStepper').children;
  for (let k = 0; k < li.length; k++) {
    const idx = STEP_OF.map((s, i) => s === k ? i : -1).filter(i => i >= 0), done = idx.every(i => calDone.has(i)), act = cur >= 0 && STEP_OF[cur] === k && !done;
    li[k].className = done ? 'done' : act ? 'act' : ''; if (act) li[k].setAttribute('aria-current', 'step'); else li[k].removeAttribute('aria-current');
  }
}
let calHide = 0;
const showCalCard = on => { clearTimeout(calHide); $('calCard').hidden = !on; H.refreshTargets(); };
$('calClose').addEventListener('click', () => showCalCard(false));
$('calOpen').addEventListener('click', () => { showCalCard(true); paintStepper(-1); });
const calFrames = [[], [], []];
let quick = false;                       // "Hiệu chỉnh nhanh (60 s)": shorter pauses only, same measurements
function collect(evt, ms, r, prog, pick) {
  return new Promise((res, rej) => {
    const out = [], t0 = performance.now(), off = on(evt, s => { const v = pick ? pick(s) : s; if (v !== undefined && v !== null) out.push(v); });
    const iv = setInterval(() => { const f = (performance.now() - t0) / ms; if (r.aborted) { clearInterval(iv); off(); rej(new Error('aborted')); return; } if (prog) prog(Math.min(1, f)); if (f >= 1) { clearInterval(iv); off(); res(out); } }, 50);
  });
}
function nextBurst(ms, r) {             // resolves { ok, reason, b } from the shared segmenter + judge (app.js onBurstEnd), or null on timeout
  return new Promise((res, rej) => {
    const t0 = performance.now(); H.setCalBurstHandler(ev => { H.setCalBurstHandler(null); clearInterval(iv); res(ev); });
    const iv = setInterval(() => { if (r.aborted) { H.setCalBurstHandler(null); clearInterval(iv); rej(new Error('aborted')); } else if (performance.now() - t0 > ms) { H.setCalBurstHandler(null); clearInterval(iv); res(null); } }, 50);
  });
}
const calRunInfo = { t0: 0, t1: 0, quick: false, sounds: [null, null, null] };   // timing + per-sound result of the last calibration, read by V4 stage 1
function snapCal() {
  const c = S.cal; LOG.calibration = { floorDb: c.floorDb, gateOpenDb: c.floorDb == null ? null : c.floorDb + C.ENERGY_OPEN_DB, holdDb: c.floorDb == null ? null : c.floorDb + C.ENERGY_HOLD_DB, noise: H.noiseInfo(), center: c.center, yawSign: c.yawSign, pitchSign: c.pitchSign, range: c.range || null,
    model: c.model, baseline: c.baseline, amp: c.amp, mouth: c.mouthReport, soundReady: c.soundReady, mouthReady: c.mouthReady, poseReady: c.poseReady, rangeReady: c.rangeReady, quick, burstsMouth: c.burstsMouth, calFramesPerClass: calFrames.map(a => a.length),
    sounds: calRunInfo.sounds, durationMs: calRunInfo.t1 ? +(calRunInfo.t1 - calRunInfo.t0).toFixed(0) : null };
}
const calSteps = [
  async r => { // 0 silence: seed the adaptive floor from RAW-PCM dB (p70 of the silence)
    banner('Hiệu chỉnh · mưa/quạt cứ để nguyên', 'Im lặng 2 giây', false, '1/7');
    const db = await collect('audio', C.FLOOR_SEED_MS, r, f => rowSet(0, f), s => s.db);
    if (!db.length) return { ok: false, msg: 'Không nhận được khung âm. Kiểm tra mic.' };
    const floor = pctl(db, C.FLOOR_SEED_QUANTILE);
    if (floor <= IMPL.MUTED_DB) return { ok: false, msg: `Mic không có tín hiệu (${floor.toFixed(0)} dB ≤ −115): có thể đang TẮT TIẾNG hoặc chọn sai thiết bị.` };
    H.seedFloor(floor);
    if (floor > IMPL.FLOOR_TOO_LOUD_DB) { logEvent('cal-noisy-room', { floorDb: +floor.toFixed(1) }); return { ok: true, soft: true, msg: `phòng đang ồn (mưa/quạt?): nền ${floor.toFixed(0)} dB > −50 dBFS. Vẫn chạy tiếp; sàn thích nghi sẽ theo tiếng ồn. Ngưỡng mở ${H.gateOpenDb().toFixed(0)} dB` }; }
    return { ok: true, msg: `nền (p70) ${floor.toFixed(0)} dB, ngưỡng mở ${H.gateOpenDb().toFixed(0)} dB` };
  },
  async r => { // 1 centre
    banner('Hiệu chỉnh · giữ đầu yên 2 giây', 'Nhìn thẳng màn hình', false, '2/7');
    const ss = await collect('face', C.CENTER_MS, r, f => rowSet(1, f), s => s.valid ? s : null);
    if (ss.length < 20) return { ok: false, msg: `Chỉ có ${ss.length} mẫu mặt hợp lệ. Cần thấy mặt rõ, đủ sáng.` };
    const ry = rangeOf(ss.map(s => s.yawRaw)), rp = rangeOf(ss.map(s => s.pitchRaw));
    if (ry > 8 || rp > 8) return { ok: false, msg: `Đầu chưa yên (dao động yaw ${ry.toFixed(1)}°, pitch ${rp.toFixed(1)}°). Làm lại.` };
    H.setCenter(median(ss.map(s => s.yawRaw)), median(ss.map(s => s.pitchRaw)), 'calibration'); S.cal.poseReady = true; return { ok: true, msg: `${ss.length} mẫu, dao động ${ry.toFixed(1)}°/${rp.toFixed(1)}°` };
  },
  async r => { // 2 range
    const c = S.cal.center, dirs = [['PHẢI', 'yaw'], ['TRÁI', 'yaw'], ['NGẨNG LÊN', 'pitch'], ['CÚI XUỐNG', 'pitch']], got = [];
    for (let i = 0; i < 4; i++) {
      banner(`Hiệu chỉnh · ${i + 1}/4 hướng, đến mức vừa sức, giữ 2 giây`, `Quay đầu ${dirs[i][0]}`, false, '3/7'); await wait(quick ? 600 : 1000, r);
      const ss = await collect('face', quick ? 1800 : 2500, r, f => rowSet(2, (i + f) / 4), s => s.valid ? s : null);
      if (ss.length < 10) return { ok: false, msg: 'Mất mặt khi quay. Quay ít hơn hoặc chỉnh camera.' };
      const axis = dirs[i][1], d = ss.map(s => axis === 'yaw' ? s.yawRaw - c.yaw : s.pitchRaw - c.pitch);
      if (i === 0) { const m = d.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0); S.cal.yawSign = m >= 0 ? 1 : -1; }
      if (i === 2) { const m = d.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0); S.cal.pitchSign = m >= 0 ? 1 : -1; }
      const sg = i === 0 ? S.cal.yawSign : i === 1 ? -S.cal.yawSign : i === 2 ? S.cal.pitchSign : -S.cal.pitchSign;
      got.push(pctl(d.map(v => sg * v), 0.9));
    }
    const need = [C.YAW_RANGE_DEG, C.YAW_RANGE_DEG, C.PITCH_UP_DEG, C.PITCH_DOWN_DEG], names = ['phải', 'trái', 'ngẩng', 'cúi'];
    S.cal.range = { got, need }; H.setCenter(c.yaw, c.pitch, 'calibration-signs'); S.cal.rangeReady = true;
    const bad = got.map((g, i) => g < need[i] ? `${names[i]} ${f1(g)}°<${need[i]}°` : null).filter(Boolean);
    return bad.length ? { ok: true, soft: true, msg: 'Dải chưa đủ: ' + bad.join(', ') + ' (ghi nhận, chạy tiếp; thử camera ngang mắt/làm lại)' } : { ok: true, msg: 'đạt ' + got.map(f1).join('/') + '°' };
  },
];
async function calSound(k, r) {
  const need = C.CAL_SAMPLES_PER_SOUND, row = 3 + k; let got = 0, att = 0, streak = { key: null, n: 0 }; const frames = [], mouth = [];
  S.cal.burstsMouth = S.cal.burstsMouth.filter(m => m.label !== LABELS[k]);
  while (got < need && att < 14) {
    att++; banner(`Hiệu chỉnh · nói nhẹ, ngắn ~${C.CAL_SOUND_MS} ms (${got}/${need})`, `“${LABELS[k]}”`, false, `${4 + k}/7`);
    const ev = await nextBurst(6000, r);
    if (!ev) { rowSet(row, got / need, `${got}/${need} · không nghe thấy, thử lại`); continue; }
    const b = ev.b, fr = b.frames.filter(f => f.c && f.c.every(Number.isFinite)), why = ev.reason || (fr.length < 6 ? 'too-few-frames' : null);
    if (why) {      // same reasons and wording as the runtime ticker (owner decision 3 + 4); three misses for the same reason → say so
      const key = String(why).split(':')[0]; streak = streak.key === key ? { key, n: streak.n + 1 } : { key, n: 1 };
      rowSet(row, got / need, `${got}/${need} ✗ ${H.viHint(why)}${streak.n >= 3 ? ' · 3 lần liền cùng lý do' : ''}`);
      logEvent('cal-burst-reject', { sound: LABELS[k], reason: why, durMs: Math.round(b.durMs), voicedFrac: +b.voicedFrac.toFixed(2), sfmMed: b.sfmMed, sfmBase: b.sfmBase && b.sfmBase.B, sfmState: b.sfmState || null });
      await wait(quick ? 400 : 700, r); continue;
    }
    streak = { key: null, n: 0 };
    got++; fr.forEach(f => frames.push({ c: f.c, y: k }));
    const w = H.histRef().filter(s => s.valid && s.t >= b.tOnset - 200 && s.t <= b.tOnset + 400);
    if (w.length) mouth.push({ label: LABELS[k], jawPeak: Math.max(...w.map(s => s.jaw)), stretchPeak: Math.max(...w.map(s => s.stretch)), puckerPeak: Math.max(...w.map(s => s.pucker)) });
    rowSet(row, got / need, `${got}/${need} ✓ (${Math.round(b.durMs)} ms · ${b.sfmState === 'sfm-checked' ? 'SFM ' + b.sfmMed.toFixed(2) + ' < nền ' + b.sfmBase.B.toFixed(2) : 'SFM bỏ qua'})`); await wait(quick ? 400 : 700, r);
  }
  calRunInfo.sounds[k] = { got, attempts: att, frames: frames.length };
  if (got < need) return { ok: false, msg: `Chỉ ${got}/${need} lần đạt (120–400 ms, có cao độ, không giống mưa). Nói nhẹ, ngắn, rõ rồi làm lại.` };
  calFrames[k] = frames; S.cal.burstsMouth.push(...mouth);
  if (calFrames.every(a => a.length)) {
    const all = calFrames.flat(), model = VJ.fitGauss(all, 3); S.cal.model = model;
    H.attachD2(model, calFrames);        // per-class p95 of Mahalanobis d² of the class's own samples, for unknown-sound rejection
    S.cal.soundReady = model.cnt.every(n => n >= IMPL.CAL_MIN_FRAMES_PER_CLASS);
    if (!S.cal.soundReady) return { ok: false, msg: `Mẫu quá ít (${model.cnt.join('/')} khung, cần ≥${IMPL.CAL_MIN_FRAMES_PER_CLASS} mỗi âm). Làm lại âm yếu.` };
  }
  return { ok: true, msg: `${frames.length} khung` };
}
calSteps.push(r => calSound(0, r), r => calSound(1, r), r => calSound(2, r));
// Step 7 (v4): the mouth. Short takes of closed / open (ah-shape) / talking / smiling / head down train the personal nearest-centroid classifier (mouth.js, km);
// the closed take and the open takes also give the v3 jaw baseline and amplitude, which stay as the AND-ed rule (km: do not do worse than before).
calSteps.push(async r => {
  const T = quick ? 0.8 : 1, ready = quick ? 300 : 500, takes = [
    { id: 'rest', label: 'rest', ms: 1500 * T, say: 'Khép miệng, nhìn màn hình' },
    { id: 'o1', label: 'open', ms: 1500 * T, say: 'Mở miệng như nói “ah”, giữ (1/3)' }, { id: 'o2', label: 'open', ms: 1500 * T, say: 'Mở “ah”, giữ (2/3)' }, { id: 'o3', label: 'open', ms: 1500 * T, say: 'Mở “ah”, giữ (3/3)' },
    { id: 'talk', label: 'talk', ms: 3000 * T, say: 'Đọc: “Hôm nay tôi vẽ một tấm thiệp”' }, { id: 'smile', label: 'smile', ms: 2400 * T, say: 'Cười rộng, giữ' },
    { id: 'dr', label: 'rest', down: true, ms: 1500 * T, say: 'Cúi đầu ~20° (nhìn đáy màn hình), khép miệng' },
    { id: 'do1', label: 'open', down: true, ms: 1500 * T, say: 'Vẫn cúi, mở “ah” (1/2)' }, { id: 'do2', label: 'open', down: true, ms: 1500 * T, say: 'Vẫn cúi, mở “ah” (2/2)' }], samples = [], peaks = [], restRows = [];
  let base = null;
  for (let i = 0; i < takes.length; i++) {
    const tk = takes[i]; let rows = [];
    for (let attempt = 0; attempt < 2; attempt++) {
      banner('Hiệu chỉnh · hàm cá nhân', tk.say, false, `7/7 · ${i + 1}/${takes.length}`); await wait(ready, r);
      const all = await collect('face', tk.ms, r, f => rowSet(6, (i + f) / takes.length, `${tk.id === 'rest' ? 'khép' : tk.label === 'open' ? 'mở' : tk.label === 'talk' ? 'nói' : tk.label === 'smile' ? 'cười' : 'cúi'} ${i + 1}/${takes.length}`), s => s.valid && s.mf ? s : null);
      const t1 = all.length ? all[0].t + 200 : 0, kept = all.filter(s => s.t >= t1);        // drop the first 0.2 s of every take (transition)
      rows = tk.label === 'open' && base ? kept.filter(s => s.jaw - base.jaw >= 0.06) : kept;
      if (tk.id === 'rest') { if (rows.length >= 12) { base = { jaw: median(rows.map(s => s.jaw)), stretch: median(rows.map(s => s.stretch)), pucker: median(rows.map(s => s.pucker)) }; S.cal.baseline = base; restRows.push(...rows); } else rows = []; }
      if (rows.length >= 8) break; rows = [];
    }
    if (!rows.length) return { ok: false, msg: tk.label === 'open' ? `Chưa thấy hàm mở rõ ở lượt “${tk.say}”. Mở rõ hơn, đủ sáng, camera ngang mắt.` : `Thiếu mẫu mặt ở lượt “${tk.say}”.` };
    for (const s of rows) samples.push({ x: s.mf, label: tk.label, down: !!tk.down });
    if (tk.label === 'open' && !tk.down) peaks.push(Math.max(...rows.map(s => s.jaw)) - base.jaw);
  }
  const aj = median(peaks);
  if (aj < IMPL.JAW_MIN_AMPLITUDE) return { ok: false, msg: `Biên độ hàm quá nhỏ (${aj.toFixed(2)} < ${IMPL.JAW_MIN_AMPLITUDE}). Mở rõ hơn, thêm sáng, camera ngang mắt, rồi làm lại.` };
  const mb = lab => S.cal.burstsMouth.filter(m => m.label === lab), fl = v => Math.max(0.02, v || 0);
  S.cal.amp = { jaw: aj, stretch: fl(median(mb('ee').map(m => m.stretchPeak - base.stretch))), pucker: fl(median(mb('oo').map(m => m.puckerPeak - base.pucker))) };
  const model = trainMouth(samples, { minFrames: IMPL.MOUTH_CAL_MIN_FRAMES, tauFactor: C.MOUTH_TAU_FACTOR, stdFloorRange: IMPL.MOUTH_STD_FLOOR_RANGE, stdFloorAbs: IMPL.MOUTH_STD_FLOOR_ABS });
  if (!model.ok) return { ok: false, msg: model.msg + ' Làm lại bước này.' };
  const gm = restRows.map(s => s.mf[0]), gmean = gm.reduce((a, v) => a + v, 0) / gm.length, gapNoise = Math.sqrt(gm.reduce((a, v) => a + (v - gmean) ** 2, 0) / gm.length), rep = model.report;
  S.cal.mouth = model; S.cal.mouthReport = { counts: model.counts, heldAccuracy: +rep.heldAccuracy.toFixed(3), openMissed: +rep.openMissed.toFixed(3), openAsTalkOrSmile: +rep.openAsTalkOrSmile.toFixed(3), confusion: rep.confusion, downFrames: rep.downFrames, gapNoiseIod: +gapNoise.toFixed(4), tau: Object.fromEntries(model.classes.map(c => [c, +model.tau[c].toFixed(2)])) };
  S.cal.mouthReady = true;
  const warn = [rep.openAsTalkOrSmile > 0.10 ? 'mở hàm hay bị nhầm với nói/cười: lần sau mở rộng hơn một chút' : '', gapNoise > C.GAP_NOISE_MAX ? 'hàm hơi nhiễu lúc nghỉ: kiểm tra ánh sáng/râu' : ''].filter(Boolean);
  return { ok: true, soft: warn.length > 0, msg: `${warn.length ? warn.join('; ') + ' · ' : ''}nền ${base.jaw.toFixed(2)}, biên độ ${aj.toFixed(2)}, khung ${Object.entries(model.counts).map(([k, v]) => k + ' ' + v).join('/')}, đúng ${(rep.heldAccuracy * 100).toFixed(0)}% trên phần giữ lại` };
});
const runCal = safe(async (from, isQuick) => {
  if (!needMedia()) return; const r = begin('Hiệu chỉnh'); $('calRun').disabled = true; $('calRunQuick').disabled = true; $('calQuick').disabled = true; quick = !!isQuick;
  showCalCard(true); for (const k of [...calDone]) if (k >= from) calDone.delete(k); paintStepper(from); calMsg('', 'mut');
  calRunInfo.t0 = performance.now(); calRunInfo.t1 = 0; calRunInfo.quick = quick; if (from === 0) calRunInfo.sounds = [null, null, null];
  const budget = quick ? 60 : 90, clk = setInterval(() => { const e = (performance.now() - calRunInfo.t0) / 1000, el = $('calClock'); el.textContent = `${e.toFixed(0)} s / ≤${budget} s`; el.dataset.over = String(e > budget); }, 250);
  try {
    if (from === 0) { S.cal.soundReady = false; S.cal.mouthReady = false; S.cal.poseReady = false; S.cal.rangeReady = false; calFrames.forEach((a, i) => { calFrames[i] = []; }); S.cal.burstsMouth = []; }
    if (from <= 2) S.cal.rangeReady = false;
    if (from <= 5) S.cal.soundReady = false;
    S.cal.mouthReady = false; S.cal.mouth = null; S.cal.mouthReport = null;
    for (let i = from; i < calSteps.length; i++) {
      paintStepper(i); rowSet(i, 0, 'đang chạy…'); const res = await calSteps[i](r); snapCal();
      if (!res.ok) { rowSet(i, 0, '✗ ' + res.msg); calMsg(`Bước ${i + 1} chưa đạt: ${res.msg} Bấm nút làm lại ở dòng đó.`, 'bad'); logEvent('cal-fail', { step: i, msg: res.msg }); banner('Hiệu chỉnh dừng', res.msg, true); paintStepper(-1); return; }
      calDone.add(i); paintStepper(i + 1 < calSteps.length ? i + 1 : -1);
      rowSet(i, 1, (res.soft ? 'Lưu ý: ' : '✓ ') + res.msg);
      if (res.soft && i === 0) calMsg('Phòng đang ồn (mưa/quạt?). Vẫn chạy tiếp, sàn thích nghi sẽ theo tiếng ồn.', 'warn');
    }
    if (H.calibrated()) { calRunInfo.t1 = performance.now(); snapCal(); calMsg(`Hiệu chỉnh xong ✓ trong ${((calRunInfo.t1 - calRunInfo.t0) / 1000).toFixed(0)} s (âm + đầu + hàm). Lệnh đã bật. Có thể chạy T1…T6, R, V4.`, 'ok'); banner('Hiệu chỉnh xong', 'Sẵn sàng. Chọn tab T1–T6, R hoặc V4.', false); logEvent('cal-done', { quick, durationMs: Math.round(calRunInfo.t1 - calRunInfo.t0) }); clearTimeout(calHide); calHide = setTimeout(() => showCalCard(false), 4000); }
    else { const m = H.calibrationMissing(); calMsg('Còn thiếu: ' + m.join(', ') + '. Làm lại các bước tương ứng.', 'bad'); banner('Chưa đủ hiệu chỉnh', 'Còn thiếu: ' + m.join(', '), true); }
  } finally { clearInterval(clk); H.setCalBurstHandler(null); $('calRun').disabled = false; $('calRunQuick').disabled = false; $('calQuick').disabled = false; quick = false; end(r); }
});
$('calRun').addEventListener('click', () => runCal(0, false));
const calQuickGo = async () => { if (!S.mediaOn && !(await H.startMedia())) return; showTab('cal'); runCal(0, true); };
$('calRunQuick').addEventListener('click', calQuickGo); $('calQuick').addEventListener('click', calQuickGo);
$('calRows').querySelectorAll('button[data-ci]').forEach(b => b.addEventListener('click', () => runCal(+b.dataset.ci, false)));
const calOk = () => { if (!H.calibrated()) { H.setSys('Chưa hiệu chỉnh — làm tab 0 trước (âm + đầu + hàm).', 'bad'); showTab('cal', true); return false; } return true; };

// ====================================================================================
// T1
// ====================================================================================
const externalRequests = () => performance.getEntriesByType('resource').map(e => e.name).filter(n => { try { return new URL(n, location.href).origin !== location.origin; } catch (e) { return true; } });
const t1 = safe(async () => {
  if (!needMedia()) return; const r = begin('T1'); const th = T.T1;
  PERF.camT = []; PERF.infer = []; PERF.stalls = []; PERF.audioBins = []; PERF.audioGaps = 0; PERF.captureProxyMs = []; PERF.errors = 0; PERF.t0 = performance.now(); PERF.on = true;
  const cspBefore = (LOG.perf.csp || []).length; bn.since = null; bn.end = PERF.t0 + th.RUN_S * 1000;
  banner('T1 · 90 s · giữ DevTools → Network mở', 'Xoay đầu · mở hàm · nói ah/ee/oo', true);
  const iv = setInterval(() => { const n = performance.now(), recent = PERF.infer.filter(x => x.t > n - 5000).map(x => x.ms);
    $('t1Live').textContent = `camera ${PERF.rate.cam}/s · âm ${PERF.rate.audio}/s · p95 suy luận (5 s) ${f1(pctl(recent, 0.95))} ms · khựng >50 ms: ${PERF.stalls.length} · request ngoài origin: ${externalRequests().length}`; }, 500);
  try { await wait(th.RUN_S * 1000, r); } finally { clearInterval(iv); PERF.on = false; }
  const t0 = PERF.t0 + th.WINDOW_FROM_S * 1000, win = th.WINDOW_S;
  const cam = PERF.camT.filter(t => t >= t0).length / win, audio = PERF.audioBins.slice(th.WINDOW_FROM_S, th.WINDOW_FROM_S + win).reduce((a, b) => a + (b || 0), 0) / win;
  const inf = PERF.infer.filter(x => x.t >= t0).map(x => x.ms), p95 = pctl(inf, 0.95), stalls = PERF.stalls.filter(s => s.t >= t0).length;
  const ext = externalRequests(), csp = (LOG.perf.csp || []).slice(cspBefore);
  const live = H.stopMedia('T1-end');
  const checks = [chk('Kết quả camera/s (giây 30–90)', f1(cam), `≥${th.CAM_PER_S_MIN}`, cam >= th.CAM_PER_S_MIN), chk('Khung âm/s (giây 30–90)', f1(audio), `≥${th.AUDIO_PER_S_MIN}`, audio >= th.AUDIO_PER_S_MIN),
    chk('p95 suy luận video (ms)', f1(p95), `≤${th.INFER_P95_MS_MAX}`, p95 <= th.INFER_P95_MS_MAX), chk('Khựng >50 ms (khoảng cách rAF)', stalls, `≤${th.STALLS_MAX}`, stalls <= th.STALLS_MAX),
    chk('Request ra ngoài origin (performance resource)', ext.length, `${th.EXTERNAL_REQ_MAX}`, ext.length === th.EXTERNAL_REQ_MAX), chk('Track còn chạy lúc dừng', live, `${th.LIVE_TRACKS_MAX}`, live <= th.LIVE_TRACKS_MAX)];
  const v = renderChecks($('t1Res'), checks);
  $('t1Res').insertAdjacentHTML('beforeend', `<div class="cap">Ngoài origin: ${ext.length ? ext.join(', ') : 'không có'} · CSP chặn trong bài: ${csp.length} (đếm riêng) · khoảng nghỉ âm >50 ms: ${PERF.audioGaps} · lỗi suy luận: ${PERF.errors}<br>“0 upload dữ liệu dẫn xuất” không đo được bằng trang này: kiểm bằng DevTools → Network (không có request POST/ngoài origin) và đọc mã (không có fetch/XHR/WebSocket/sendBeacon).<br>Camera + mic đã dừng. Bấm “Bật lại camera + mic” để chạy tiếp T2–T6 (hiệu chỉnh được giữ; bấm Đặt lại tâm nếu đổi tư thế).</div>`);
  LOG.tests.T1 = { verdict: v, checks, window: { fromS: th.WINDOW_FROM_S, lenS: win }, external: ext, cspBlocked: csp, audioGapsOver50ms: PERF.audioGaps, inferErrors: PERF.errors, captureToProcessMs: { p50: median(PERF.captureProxyMs), p95: pctl(PERF.captureProxyMs, 0.95) }, delegate: LOG.perf.delegate, perSecAudio: PERF.audioBins.slice() };
  banner('T1 xong', 'Kết luận: ' + v + '. Bật lại camera + mic để tiếp tục.', true); end(r);
});
$('t1Run').addEventListener('click', t1);
$('t1Restart').addEventListener('click', async () => { if (await H.startMedia()) H.recenter(); });

// ====================================================================================
// T2
// ====================================================================================
const t2 = safe(async () => {
  if (!needMedia() || !calOk(true, true)) return; const r = begin('T2'), th = T.T2; setMode('voice', 'T2');
  const order = shuffle([].concat(...LABELS.map(l => Array(th.PER_SOUND).fill(l)))), res = []; let cur = null;
  const offC = on('command', rec => { if (cur) cur.cmds.push(rec); return true; }), offK = on('candidate', rec => { if (cur && rec.decision === 'reject' && rec.src === 'voice') cur.rejects.push(rec.reason); });
  try {
    for (let i = 0; i < order.length; i++) {
      await wait(900, r); cur = { i, label: order[i], cmds: [], rejects: [] }; const t0 = performance.now(); bn.since = null; bn.end = t0 + th.PROMPT_MS;
      banner('T2 · nói đúng âm hiện ra, nhẹ ~250 ms', `Nói  ${order[i]}`, false, `${i + 1}/${th.N}`);
      let first = null;
      while (performance.now() - t0 < th.PROMPT_MS) { await wait(50, r); if (cur.cmds.length && first === null) first = performance.now(); if (first !== null && performance.now() - first >= th.EXTRA_WAIT_MS) break; }
      const c = cur; cur = null; const ok = c.cmds.length === 1 && c.cmds[0].label === c.label;
      res.push({ i: c.i, label: c.label, got: c.cmds.map(x => x.label), ok, latencyMs: ok ? c.cmds[0].latencyAfterOffsetMs : null, rejects: c.rejects });
      flashHear(ok, c.cmds.length ? c.cmds.map(x => x.label).join('+') : c.rejects.length ? 'bị loại' : 'không nghe', 1000);
      const n = res.length, good = res.filter(x => x.ok).length;
      $('t2Live').textContent = `${n}/${th.N} lượt · đúng (đúng 1 lệnh) ${good} · ` + LABELS.map(l => `${l} ${res.filter(x => x.label === l && x.ok).length}/${res.filter(x => x.label === l).length}`).join(' · ');
    }
  } finally { offC(); offK(); cur = null; }
  const ok = res.filter(x => x.ok).length, per = LABELS.map(l => res.filter(x => x.label === l && x.ok).length), multi = res.filter(x => x.got.length > 1).length, lat = res.filter(x => x.ok).map(x => x.latencyMs), p50 = median(lat);
  const checks = [chk('Đúng (đúng 1 lệnh, đúng nhãn)', `${ok}/${th.N}`, `≥${th.CORRECT_MIN}/${th.N}`, ok >= th.CORRECT_MIN), ...LABELS.map((l, k) => chk(`Âm ${l}`, `${per[k]}/${th.PER_SOUND}`, `≥${th.PER_SOUND_MIN}/${th.PER_SOUND}`, per[k] >= th.PER_SOUND_MIN)),
    chk('Lượt có >1 lệnh', multi, '0 (mỗi lần đúng chỉ một lệnh)', multi === 0), chk('p50 commit sau offset burst (ms)', f1(p50), `≤${th.LATENCY_P50_MS_MAX}`, lat.length ? p50 <= th.LATENCY_P50_MS_MAX : false)];
  const v = renderChecks($('t2Res'), checks); LOG.tests.T2 = { verdict: v, checks, prompts: res }; banner('T2 xong', 'Kết luận: ' + v, true); end(r);
});
$('t2Run').addEventListener('click', t2);

// ====================================================================================
// T3
// ====================================================================================
const t3s = { target: null, resolve: null };
on('draw', g => {
  const t = t3s.target; if (!t) return; g.save(); g.lineWidth = 2;
  if (t.hold) { g.strokeStyle = COL.text; g.beginPath(); g.arc(t.x, t.y, 14, 0, 7); g.moveTo(t.x - 22, t.y); g.lineTo(t.x + 22, t.y); g.moveTo(t.x, t.y - 22); g.lineTo(t.x, t.y + 22); g.stroke(); }
  else { const h = T.T3.TARGET_PX / 2; g.fillStyle = COL.candle + '59'; g.strokeStyle = COL.candle; g.fillRect(t.x - h, t.y - h, 2 * h, 2 * h); g.strokeRect(t.x - h, t.y - h, 2 * h, 2 * h); }
  g.restore();
});
function nearestTrace(tr, t) { let b = null, bd = Infinity; for (const e of tr) { const d = Math.abs(e[0] - t); if (d < bd) { bd = d; b = e; } } return b && bd <= 80 ? b : null; }

// ---------- v3 target placement: always inside the visible canvas (not under toolbar, panels, banner, drawer), from the CURRENT window size ----------
const isBlocked = (x, y, pad) => H.floatingRects().some(b => x >= b.x0 - pad && x <= b.x1 + pad && y >= b.y0 - pad && y <= b.y1 + pad);
const place = { relaxed: 0 };
// yOf(box) → pixel y; uRange = fraction of the free box width to sample x from; avoids prevX by minDx. Returns {x, y, u, v} with u,v = position inside the free box (kept to re-place on resize).
function pickSpot(yOf, uRange, prevX, minDx) {
  const b = H.freeBox(), w = b.x1 - b.x0, h = b.y1 - b.y0, y = clamp(yOf(b), b.y0 + 12, b.y1 - 12);
  for (const pad of [40, 24, 8, -1]) {                    // -1: give up avoiding panels (counted in LOG.perf.placementRelaxed)
    for (let n = 0; n < 80; n++) {
      const x = b.x0 + w * rnd(uRange[0], uRange[1]);
      if (prevX != null && Math.abs(x - prevX) < minDx) continue;
      if (pad < 0 || !isBlocked(x, y, pad)) { if (pad < 24) { place.relaxed++; LOG.perf.placementRelaxed = place.relaxed; } return { x, y, u: (x - b.x0) / w, v: (y - b.y0) / h }; }
    }
  }
  return { x: b.x0 + w / 2, y, u: 0.5, v: (y - b.y0) / h };
}
const clamp = H.clamp;
// when the window or the drawer changes, targets follow the free box instead of staying at old pixel positions
on('layout', () => { for (const t of [t3s.target, r5s.target]) if (t && t.u != null) { const b = H.freeBox(); t.x = b.x0 + t.u * (b.x1 - b.x0); t.y = b.y0 + t.v * (b.y1 - b.y0); } });
// pitch (deg) that maps to pixel row y with the current range constants, for honest zone labels
const pitchAtY = y => C.PITCH_UP_DEG - y / STAGE.H * (C.PITCH_UP_DEG + C.PITCH_DOWN_DEG);
const t3 = safe(async mode => {
  if (!needMedia() || !calOk(mode === 'voice', true)) return; const r = begin('T3 · ' + modeVi(mode)), th = T.T3; setMode(mode, 'T3'); trace.keep = true; D.menuOpen && H.clearDrawing(); H.refreshTargets();
  const zones = shuffle([].concat(...['mid', 'low', 'high'].map(z => Array(th.PER_ZONE).fill(z)))), plan = zones.map(z => ({ zone: z })).concat(Array.from({ length: th.HOLDS }, () => ({ zone: 'hold', hold: true }))), out = [];
  banner('T3 · ' + modeVi(mode), 'Chuẩn bị…', false, `0/${plan.length}`);                 // the banner must be on screen before targets are placed (its rect is reserved)
  let prev = null; let rejects = [], wrongCmds = 0;
  const offC = on('command', rec => { if (!t3s.target) return true; if (rec.cmd === 'confirm') { if (t3s.resolve) { const f = t3s.resolve; t3s.resolve = null; f(rec); } } else wrongCmds++; return true; });
  const offK = on('candidate', rec => { if (t3s.target && rec.decision === 'reject') rejects.push(rec.reason); });
  try {
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i]; t3s.target = null; await wait(1100, r);
      // y by zone (same rule as v2, inside the free box): mid ≈ 40% of the window height, low = bottom row, high = first row under the toolbar
      const yOf = p.zone === 'mid' ? () => STAGE.H * 0.4 + rnd(-20, 20) : p.zone === 'low' ? b => b.y1 - 14 : p.zone === 'high' ? b => b.y0 + 24 : () => STAGE.H * 0.4;
      const spot = p.hold ? pickSpot(yOf, [0.45, 0.55], null, 0) : pickSpot(yOf, p.zone === 'mid' ? [0.3, 0.7] : [0.12, 0.88], prev && !prev.hold ? prev.x : null, 150);
      Object.assign(p, spot);
      prev = p; rejects = []; wrongCmds = 0; H.bumpEpoch(); t3s.target = p;
      banner('T3 · ' + modeVi(mode) + (p.hold ? ' · giữ đầu yên' : ''), p.hold ? 'Giữ yên trên dấu trắng' : mode === 'voice' ? 'Nhìn vào bia · nói ah' : 'Nhìn vào bia · mở–khép hàm', false, `${i + 1}/${plan.length}`); bn.end = performance.now() + th.TRIAL_TIMEOUT_MS;
      const rec = await new Promise(res => { t3s.resolve = res; const t0 = performance.now(), iv = setInterval(() => { if (r.aborted || performance.now() - t0 > th.TRIAL_TIMEOUT_MS) { clearInterval(iv); t3s.resolve = null; res(r.aborted ? 'abort' : null); } else if (!t3s.resolve) clearInterval(iv); }, 50); });
      if (rec === 'abort') throw new Error('aborted');
      const o = { i, zone: p.zone, hold: !!p.hold, target: [Math.round(p.x), Math.round(p.y)], timeout: !rec, wrongCmds, rejects: rejects.slice() };
      if (rec) {
        const e = dist(rec.latch.x, rec.latch.y, p.x, p.y); Object.assign(o, { errPx: +e.toFixed(1), hit: !p.hold && Math.abs(rec.latch.x - p.x) <= th.TARGET_PX / 2 && Math.abs(rec.latch.y - p.y) <= th.TARGET_PX / 2, rawShiftPx: rec.rawShiftPx, aimToCommitPx: rec.aimToCommitPx, label: rec.label, replay: {} });
        for (const off of th.REPLAY_OFFSETS_MS) { const en = rec.trace && nearestTrace(rec.trace, rec.tOnset - off); o.replay[off] = en ? { err: +dist(en[1], en[2], p.x, p.y).toFixed(1), hit: Math.abs(en[1] - p.x) <= th.TARGET_PX / 2 && Math.abs(en[2] - p.y) <= th.TARGET_PX / 2 } : null; }
      }
      out.push(o); t3s.target = null; const cl = out.filter(x => !x.hold);
      $('t3Live').textContent = `${modeVi(mode)}: ${out.length}/${plan.length} lượt · trúng ${cl.filter(x => x.hit).length}/${cl.length} · lệnh nhầm trong lượt: ${out.reduce((a, x) => a + x.wrongCmds, 0)}`;
    }
  } finally { offC(); offK(); t3s.target = null; t3s.resolve = null; trace.keep = false; }
  const cl = out.filter(x => !x.hold), hits = cl.filter(x => x.hit).length, zh = ['mid', 'low', 'high'].map(z => cl.filter(x => x.zone === z && x.hit).length);
  const med = median(cl.filter(x => x.errPx != null).map(x => x.errPx)), rs = out.filter(x => x.hold && x.rawShiftPx != null).map(x => x.rawShiftPx), ac = out.filter(x => x.aimToCommitPx != null).map(x => x.aimToCommitPx);
  const zAng = z => { const ys = cl.filter(x => x.zone === z).map(x => x.target[1]); return ys.length ? pitchAtY(median(ys)).toFixed(0) : '—'; };   // v3: real pitch of the targets actually shown
  const checks = [chk('Trúng bia', `${hits}/${th.CLICKS}`, `≥${th.HITS_MIN}/${th.CLICKS}`, hits >= th.HITS_MIN), ...['Giữa', `Thấp (≈${zAng('low')}°)`, `Cao (≈${zAng('high')}°)`].map((n, k) => chk('Dải ' + n, `${zh[k]}/${th.PER_ZONE}`, `≥${th.ZONE_HITS_MIN}/${th.PER_ZONE}`, zh[k] >= th.ZONE_HITS_MIN)),
    chk('Sai số commit trung vị (px)', f1(med), `≤${th.MEDIAN_ERR_PX_MAX}`, med <= th.MEDIAN_ERR_PX_MAX), chk(`p95 dịch thô do ra lệnh, lượt giữ đầu n=${rs.length} (px)`, f1(pctl(rs, 0.95)), `≤${th.RAW_SHIFT_P95_PX_MAX}`, rs.length ? pctl(rs, 0.95) <= th.RAW_SHIFT_P95_PX_MAX : false),
    chk(`p95 ngắm→commit, n=${ac.length} (px)`, f1(pctl(ac, 0.95)), `≤${th.AIM_TO_COMMIT_P95_PX_MAX}`, ac.length ? pctl(ac, 0.95) <= th.AIM_TO_COMMIT_P95_PX_MAX : false)];
  const v = renderChecks($('t3Res'), checks);
  const rep = th.REPLAY_OFFSETS_MS.map(off => { const a = cl.map(x => x.replay && x.replay[off]).filter(Boolean); return { off, n: a.length, hits: a.filter(x => x.hit).length, medErr: median(a.map(x => x.err)) }; });
  $('t3Res').insertAdjacentHTML('beforeend', '<div class="cap">Phát lại offset chốt (từ vết): ' + rep.map(x => `onset−${x.off} ms: trúng ${x.hits}/${x.n}, lệch trung vị ${f1(x.medErr)} px`).join(' · ') + '</div>');
  LOG.tests.T3 = LOG.tests.T3 || {}; LOG.tests.T3[mode] = { verdict: v, checks, trials: out, replayOffsets: rep, note: 'rawShift p95 on hold trials; aim→commit p95 over all trials with data' };
  banner('T3 xong', `${modeVi(mode)}: ${v}`, true); end(r);
});
$('t3Voice').addEventListener('click', () => t3('voice')); $('t3Rest').addEventListener('click', () => t3('rest'));

// ====================================================================================
// T4
// ====================================================================================
const T4_TEXT = 'Hôm nay trời nhiều mây, gió thổi nhẹ qua hàng cây trước nhà. Tôi pha một tách trà nóng, ngồi bên cửa sổ và đọc lại những ghi chú của tuần trước. Việc đầu tiên là kiểm tra thư, sau đó sắp xếp lịch làm việc cho ngày mai. Buổi chiều tôi sẽ đi chợ mua rau, cá và một ít trái cây. Nếu còn thời gian, tôi muốn gọi điện cho bạn cũ để hỏi thăm sức khoẻ của cả gia đình. Tối đến, cả nhà ăn cơm cùng nhau, kể chuyện vui trong ngày rồi cùng xem một bộ phim ngắn. Trước khi ngủ, tôi viết vài dòng nhật ký, tắt đèn và nghe tiếng mưa rơi ngoài hiên.';
const t4s = { seg: null };
on('draw', g => { if (t4s.seg) { const b = H.freeBox(); g.save(); g.fillStyle = COL.warn; g.font = '700 18px system-ui, sans-serif'; g.textAlign = 'center'; const s = t4s.seg; g.fillText(`click nhầm ${s.clicks} · lệnh nhầm ${s.cmds} · Undo nhầm ${s.undo}`, (b.x0 + b.x1) / 2, b.y0 + 24); g.restore(); } });
const t4 = safe(async mode => {
  const fb = H.freeBox(), cx = Math.round((fb.x0 + fb.x1) / 2), cy = Math.round((fb.y0 + fb.y1) / 2);
  if (!needMedia() || !calOk(mode === 'voice', true)) return; const r = begin('T4 · ' + modeVi(mode)), th = T.T4; setMode(mode, 'T4'); H.clearDrawing(); H.addShape('Circle', [cx, cy], [cx, cy + 80], 0, 1);
  const segs = [{ id: 'read', s: th.READ_S, title: 'Đọc to', text: T4_TEXT, small: true }, { id: 'speaker', s: th.SPEAKER_S, title: 'Loa', text: 'Phát âm “ah” từ loa (video/điện thoại) lặp lại. MIỆNG ĐÓNG, ngồi yên, nhìn màn hình.' },
    { id: 'misc', s: th.MISC_S, title: 'Thở / cười / ngáp / nghỉ', text: 'Thở mạnh vài nhịp, cười, mô phỏng MỘT lần ngáp, rồi quay đầu ra ngoài vùng làm việc (>' + C.TURN_LOCK_DEG + '°) giữ 2–3 giây, quay lại.' }], out = [];
  const offC = on('command', rec => { const s = t4s.seg; if (!s) return true; s.cmds++; if (rec.cmd === 'confirm') s.clicks++; if (rec.cmd === 'cancel') { s.undo++; flashHear(false, 'UNDO NHẦM!', 800); } s.events.push({ t: rec.tCommit, label: rec.label, cmd: rec.cmd, rest: S.restReason }); return true; });
  const offK = on('candidate', rec => { if (t4s.seg && rec.decision === 'reject') t4s.seg.rejected++; });
  try {
    for (const sg of segs) {
      banner(`T4 · ${modeVi(mode)} · ${sg.title} (${sg.s} s)`, 'Chuẩn bị… 3 s', true, `${segs.indexOf(sg) + 1}/${segs.length}`); await wait(3000, r);
      t4s.seg = { id: sg.id, clicks: 0, cmds: 0, undo: 0, rejected: 0, events: [] }; bn.end = performance.now() + sg.s * 1000; banner(`T4 · ${modeVi(mode)} · ${sg.title}`, sg.text, sg.small, `${segs.indexOf(sg) + 1}/${segs.length}`);
      await wait(sg.s * 1000, r); const s = t4s.seg; t4s.seg = null; out.push(Object.assign({ title: sg.title }, s));
      $('t4Live').textContent = out.map(o => `${o.title}: click ${o.clicks}, lệnh ${o.cmds}, Undo ${o.undo}`).join(' | ');
    }
  } finally { offC(); offK(); t4s.seg = null; H.clearDrawing(); }
  const checks = out.map(o => o.id === 'read' ? [chk(`${o.title}: click nhầm`, o.clicks, `≤${th.READ_CLICKS_MAX}`, o.clicks <= th.READ_CLICKS_MAX), chk(`${o.title}: lệnh nhầm tổng`, o.cmds, `≤${th.READ_CMDS_MAX}`, o.cmds <= th.READ_CMDS_MAX), chk(`${o.title}: Undo nhầm`, o.undo, `${th.READ_UNDO_MAX}`, o.undo <= th.READ_UNDO_MAX)]
    : [chk(`${o.title}: click`, o.clicks, `${th.OTHER_CLICKS_MAX}`, o.clicks <= th.OTHER_CLICKS_MAX)]).flat();
  const v = renderChecks($('t4Res'), checks); LOG.tests.T4 = LOG.tests.T4 || {}; LOG.tests.T4[mode] = { verdict: v, checks, segments: out }; banner('T4 xong', `${modeVi(mode)}: ${v}`, true); end(r);
});
$('t4Voice').addEventListener('click', () => t4('voice')); $('t4Rest').addEventListener('click', () => t4('rest'));

// ====================================================================================
// T5
// ====================================================================================
const t5s = { active: null, practiceAt: null };
on('draw', g => { const a = t5s.active; if (!a) return; const b = H.freeBox(), w = b.x1 - b.x0, h = b.y1 - b.y0, X = u => b.x0 + u * w, Y = v => b.y0 + v * h;   // v3: the dashed hint scales with the free canvas
  g.save(); g.strokeStyle = COL.text + '38'; g.lineWidth = 2; g.setLineDash([6, 6]);
  g.beginPath(); g.arc(X(0.737), Y(0.229), Math.min(w, h) * 0.115, 0, 7); g.stroke();
  for (const [u1, v1, u2, v2] of [[0.079, 0.833, 0.921, 0.833], [0.197, 0.833, 0.197, 0.583], [0.197, 0.583, 0.434, 0.583]]) { g.beginPath(); g.moveTo(X(u1), Y(v1)); g.lineTo(X(u2), Y(v2)); g.stroke(); } g.restore(); });
const t5state = () => { const sh = D.shapes; return { circles: sh.filter(s => s.kind === 'Circle').length, lines: sh.filter(s => s.kind === 'Line').length }; };
const t5 = safe(async mode => {
  if (!needMedia() || !calOk(mode === 'voice', true)) return; const r = begin('T5'), th = T.T5; setMode(mode, 'T5'); H.clearDrawing(); D.colorChanges = 0; D.undoCount = 0; D.pngCount = 0;
  const m0 = Object.assign({}, METER[mode]); S.meterOn = true; const t0 = performance.now(); bn.since = t0; bn.end = null;
  const a = t5s.active = { errors: 0, manual: 0, done: null, log: [] };
  const offA = on('afterCommand', rec => { if (String(rec.effect).startsWith('noop')) { a.errors++; a.log.push({ t: rec.tCommit, effect: rec.effect }); } });
  const offM = on('t5-manual', () => { a.manual++; });
  banner(`T5 · Thiệp · ${modeVi(mode)}`, 'Tròn + 3 đoạn · đổi màu 1 lần · Undo 1 lần · PNG', true);
  try {
    while (!r.aborted) {
      await sleep(100); const st = t5state(), items = [st.circles >= 1, st.lines >= 3, D.colorChanges >= 1, D.undoCount >= 1, D.pngCount >= 1];
      $('t5Live').textContent = `${((performance.now() - t0) / 1000).toFixed(0)} s · tròn ${st.circles}/1 · đoạn ${st.lines}/3 · đổi màu ${D.colorChanges}/1 · Undo ${D.undoCount}/1 · PNG ${D.pngCount}/1 · nhầm tự động ${a.errors} + tay ${a.manual}`;
      if (items.every(Boolean)) { a.done = (performance.now() - t0) / 1000; break; }
    }
    if (r.aborted) throw new Error('aborted');
  } finally { offA(); offM(); S.meterOn = false; t5s.active = null; }
  const m1 = METER[mode], act = (m1.activeMs - m0.activeMs) / 1000, voiced = (m1.voicedMs - m0.voicedMs) / 1000, cmds = m1.cmds - m0.cmds;
  const errs = a.errors + a.manual + Math.max(0, D.undoCount - 1);
  const checks = [chk('Thời gian hoàn thành thiệp đầu (s)', f1(a.done), `≤${th.FIRST_DONE_S_MAX}`, a.done <= th.FIRST_DONE_S_MAX), chk('Thao tác nhầm', `${errs} (không tác dụng ${a.errors}, tay ${a.manual}, Undo thừa ${Math.max(0, D.undoCount - 1)})`, `≤${th.ERRORS_MAX}`, errs <= th.ERRORS_MAX), chk('Có PNG', D.pngCount, '≥1', D.pngCount >= 1)];
  const v = renderChecks($('t5Res'), checks);
  const hud = { activeS: +act.toFixed(1), voicedSPerMin: +(voiced / (act / 60 || 1)).toFixed(1), gateOpenFrac: +(voiced / (act || 1)).toFixed(3), voiceCmdsPerMin: +(cmds / (act / 60 || 1)).toFixed(1) };
  $('t5Res').insertAdjacentHTML('beforeend', `<div class="cap">HUD lượt này: có tiếng ${hud.voicedSPerMin} s/phút (${(hud.gateOpenFrac * 100).toFixed(1)}%) · lệnh giọng ${hud.voiceCmdsPerMin}/phút</div>`);
  LOG.tests.T5 = LOG.tests.T5 || {}; const prev = LOG.tests.T5[mode]; const runRec = { doneS: a.done, errors: errs, pngs: D.pngCount, hud, noopLog: a.log };
  LOG.tests.T5[mode] = prev ? Object.assign(prev, { runs: [...prev.runs, runRec] }) : { verdict: v, checks, runs: [runRec], firstCompletion: runRec };
  banner('T5 xong', `${modeVi(mode)}: ${v} (${f1(a.done)} s)`, true); end(r);
});
$('t5Rest').addEventListener('click', () => t5('rest')); $('t5Voice').addEventListener('click', () => t5('voice'));
$('t5Err').addEventListener('click', () => { H.emit('t5-manual', {}); });
$('t5Prac').addEventListener('click', safe(async () => {
  if (!needMedia() || !calOk(true, true)) return; if (t5s.practiceAt) { t5s.practiceAt = null; return; }
  const r = begin('T5-practice'), th = T.T5; setMode('voice', 'T5-practice'); S.meterOn = true; const m0 = Object.assign({}, METER.voice); t5s.practiceAt = performance.now(); bn.since = t5s.practiceAt; $('t5Prac').innerHTML = ico('stop') + 'Dừng thực hành';
  banner('T5 · Thực hành tự do · Có tiếng', 'Vẽ tự do (thiệp, hình khác) tối thiểu 10 phút. Bấm lại nút để dừng.', true);
  try {
    while (!r.aborted && t5s.practiceAt) { await sleep(500); const m = METER.voice, act = (m.activeMs - m0.activeMs) / 1000; $('t5Live').textContent = `Thực hành ${(act / 60).toFixed(1)}/${th.VOICE_PRACTICE_MIN} phút · gate mở ${(100 * (m.voicedMs - m0.voicedMs) / 1000 / (act || 1)).toFixed(1)}% · lệnh ${((m.cmds - m0.cmds) / (act / 60 || 1)).toFixed(1)}/phút`; }
  } finally { S.meterOn = false; t5s.practiceAt = null; $('t5Prac').innerHTML = ico('play') + 'Thực hành tự do · Có tiếng'; }
  const m = METER.voice, act = (m.activeMs - m0.activeMs) / 1000, frac = (m.voicedMs - m0.voicedMs) / 1000 / (act || 1), cpm = (m.cmds - m0.cmds) / (act / 60 || 1), enough = act / 60 >= th.VOICE_PRACTICE_MIN;
  const checks = [chk('Thực hành Có tiếng (phút)', f1(act / 60), `≥${th.VOICE_PRACTICE_MIN}`, enough ? true : null), chk('Gate mở / thời gian hoạt động', (frac * 100).toFixed(1) + '%', `≤${th.GATE_OPEN_FRAC_MAX * 100}%`, enough ? frac <= th.GATE_OPEN_FRAC_MAX : null), chk('Lệnh giọng/phút', f1(cpm), `≤${th.VOICE_CMD_PER_MIN_MAX}`, enough ? cpm <= th.VOICE_CMD_PER_MIN_MAX : null)];
  const v = renderChecks($('t5Res'), checks); LOG.tests.T5 = LOG.tests.T5 || {}; LOG.tests.T5.voicePractice = { verdict: v, checks, activeS: +act.toFixed(1), gateOpenFrac: +frac.toFixed(3), cmdsPerMin: +cpm.toFixed(1) }; banner('Thực hành xong', 'Kết luận phiên: ' + v, true); end(r);
}));

// ====================================================================================
// R · robustness quick test (≤10 min). Steps and thresholds from the research round (ag + cx), see PROMPT-v2.md section D.
// Commands produced during R are consumed (counted, never applied to the canvas).
// ====================================================================================
export const R = {
  R1: { S: 120, COMMITS_MAX: 0 },
  R2: { S: 15, COMMITS_MAX: 0 },
  R3: { S: 60, FALSE_MAX: 1 },
  R4: { PER_SOUND: 10, PER_SOUND_MIN: 9, PROMPT_MS: 4000, EXTRA_WAIT_MS: 900 },
  R5: { S: 10, SETTLE_S: 1.5, JITTER_P95_PX_MAX: 3, MIN_SAMPLES: 60 },
  R6: { N: 4, ACCEPT_MIN: 3, TRIAL_TIMEOUT_MS: 8000 },
};
LOG.constants.robustness = R;
const R_NAMES = { R1: 'R1 · Im lặng 2 phút', R2: 'R2 · Gõ phím 15 s', R3: 'R3 · Đọc to 60 s', R4: 'R4 · ah/ee/oo ngắn ×10', R5: 'R5 · Giữ đầu yên 10 s', R6: 'R6 · Mép dưới + ah ×4' };
$('rSteps').innerHTML = Object.keys(R_NAMES).map(k => `<button data-rs="${k}">${k}</button>`).join('');
const rRes = {};
const topReasons = (counts, n = 3) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => `${c}× ${k} (${H.REASON_VI[k] || k})`).join('; ') || 'không có';
function rRender() {
  const keys = Object.keys(R_NAMES), vs = keys.map(k => rRes[k] ? (rRes[k].pass ? 'PASS' : 'FAIL') : 'CHỜ');
  const v = vs.includes('FAIL') ? 'FAIL' : vs.includes('CHỜ') ? 'PENDING' : 'PASS';
  $('rRes').innerHTML = '<table><tr><th>Bước</th><th>Đo được</th><th>Ngưỡng</th><th>Kết quả</th><th>Lý do bị từ chối chủ yếu</th></tr>' + keys.map((k, i) => {
    const x = rRes[k]; return `<tr><td>${R_NAMES[k]}</td><td>${x ? x.value : '—'}</td><td>${x ? x.thr : '—'}</td><td class="${vs[i] === 'PASS' ? 'pass' : vs[i] === 'FAIL' ? 'fail' : 'pend'}">${vs[i]}</td><td class="cap">${x ? x.reasons : ''}</td></tr>`;
  }).join('') + `</table><div class="verdict ${v === 'PASS' ? 'pass' : v === 'FAIL' ? 'fail' : 'pend'}">Kết luận R: ${v}</div>`;
  LOG.tests.R = { verdict: v, steps: JSON.parse(JSON.stringify(rRes)), note: 'n=1, điều kiện nền (mưa/quạt) ghi trong audioSec; ngưỡng từ ag + cx' };
}
rRender();
function rWatch() {
  const w = { commits: [], rejects: {}, cands: 0, frames: 0, gate: 0, voiced: 0, db: -120, floor: NaN, floor0: null, pts: [] };
  const offC = on('command', rec => { w.commits.push({ label: rec.label, cmd: rec.cmd, t: rec.tCommit }); return true; });
  const offK = on('candidate', rec => { if (rec.src === 'voice' || rec.src === 'jaw') { w.cands++; if (rec.decision === 'reject') { const k = String(rec.reason).split(':')[0]; w.rejects[k] = (w.rejects[k] || 0) + 1; } } });
  const offA = on('audio', s => { w.frames++; if (s.open) w.gate++; if (s.voiced) w.voiced++; w.db = s.db; w.floor = s.floor; if (w.floor0 === null) w.floor0 = s.floor; });
  const offF = on('face', s => { if (s.valid) w.pts.push([s.t, s.x, s.y, s.tx, s.ty]); });
  return { w, stop() { offC(); offK(); offA(); offF(); } };
}
const rAudioSummary = w => ({ gateOpenFrac: +(w.gate / Math.max(1, w.frames)).toFixed(3), voicedFrac: +(w.voiced / Math.max(1, w.frames)).toFixed(3), floorStartDb: w.floor0 == null ? null : +w.floor0.toFixed(1), floorEndDb: Number.isFinite(w.floor) ? +w.floor.toFixed(1) : null, candidates: w.cands });
async function rTimed(key, title, prompt, seconds, r, judge) {
  setMode('voice', 'R'); const watch = rWatch(), t0 = performance.now(); bn.since = null; bn.end = t0 + seconds * 1000; banner(title, prompt, true);
  const iv = setInterval(() => { const w = watch.w; $('rLive').textContent = `${key}: ${((performance.now() - t0) / 1000).toFixed(0)}/${seconds} s · lệnh ${w.commits.length} · ứng viên ${w.cands} · mức ${w.db.toFixed(0)} dB, sàn ${Number.isFinite(w.floor) ? w.floor.toFixed(0) : '—'} dB · gate mở ${(100 * w.gate / Math.max(1, w.frames)).toFixed(0)}% · từ chối: ${topReasons(w.rejects)}`; }, 400);
  try { await wait(seconds * 1000, r); } finally { clearInterval(iv); watch.stop(); }
  const w = watch.w, j = judge(w.commits.length);
  rRes[key] = Object.assign({ commits: w.commits, rejectCounts: w.rejects, reasons: topReasons(w.rejects), audio: rAudioSummary(w) }, j); rRender();
}
async function rShort(r) {
  const th = R.R4; setMode('voice', 'R'); const order = shuffle([].concat(...LABELS.map(l => Array(th.PER_SOUND).fill(l)))), res = [], allRej = {}; let cur = null;
  const offC = on('command', rec => { if (cur) cur.cmds.push(rec); return true; });
  const offK = on('candidate', rec => { if (rec.decision === 'reject' && rec.src === 'voice') { const k = String(rec.reason).split(':')[0]; if (cur) cur.rejects.push(k); } });
  try {
    for (let i = 0; i < order.length; i++) {
      await wait(900, r); cur = { label: order[i], cmds: [], rejects: [] }; const t0 = performance.now(); bn.since = null; bn.end = t0 + th.PROMPT_MS;
      banner('R4 · nói ngắn', `Nói ngắn  ${order[i]}`, false, `${i + 1}/${order.length}`); let first = null;
      while (performance.now() - t0 < th.PROMPT_MS) { await wait(50, r); if (cur.cmds.length && first === null) first = performance.now(); if (first !== null && performance.now() - first >= th.EXTRA_WAIT_MS) break; }
      const c = cur; cur = null; const ok = c.cmds.length === 1 && c.cmds[0].label === c.label;
      if (!ok) for (const k of c.rejects) allRej[k] = (allRej[k] || 0) + 1;
      res.push({ label: c.label, got: c.cmds.map(x => x.label), ok, rejects: c.rejects }); flashHear(ok, c.cmds.length ? c.cmds.map(x => x.label).join('+') : c.rejects.length ? 'bị loại' : 'không nghe', 800);
      $('rLive').textContent = 'R4: ' + LABELS.map(l => `${l} ${res.filter(x => x.label === l && x.ok).length}/${res.filter(x => x.label === l).length}`).join(' · ');
    }
  } finally { offC(); offK(); cur = null; }
  const per = LABELS.map(l => res.filter(x => x.label === l && x.ok).length), pass = per.every(n => n >= th.PER_SOUND_MIN);
  rRes.R4 = { pass, value: LABELS.map((l, k) => `${l} ${per[k]}/${th.PER_SOUND}`).join(' · '), thr: `mỗi âm ≥${th.PER_SOUND_MIN}/${th.PER_SOUND}`, reasons: topReasons(allRej), rejectCounts: allRej, trials: res }; rRender();
}
const r5s = { target: null };
on('draw', g => { const t = r5s.target; if (!t) return; g.save(); g.lineWidth = 2; g.strokeStyle = t.fill ? COL.candle : COL.text; g.beginPath(); g.arc(t.x, t.y, 14, 0, 7); g.moveTo(t.x - 22, t.y); g.lineTo(t.x + 22, t.y); g.moveTo(t.x, t.y - 22); g.lineTo(t.x, t.y + 22); g.stroke(); g.restore(); });
async function rHold(r) {
  const th = R.R5; r5s.target = pickSpot(() => STAGE.H * 0.4, [0.45, 0.55], null, 0); H.refreshTargets();
  await wait(1000, r); const watch = rWatch(), t1 = performance.now(); bn.since = null; bn.end = t1 + th.S * 1000;
  banner('R5 · Giữ đầu yên', 'Nhìn vào dấu trắng, giữ đầu yên 10 s (không nói).', false);
  try { await wait(th.S * 1000, r); } finally { watch.stop(); r5s.target = null; }
  const pts = watch.w.pts.filter(p => p[0] >= t1 + th.SETTLE_S * 1000), mx = median(pts.map(p => p[1])), my = median(pts.map(p => p[2])), mtx = median(pts.map(p => p[3])), mty = median(pts.map(p => p[4]));
  const j = pts.map(p => dist(p[1], p[2], mx, my)), jt = pts.map(p => dist(p[3], p[4], mtx, mty)), p95 = pctl(j, 0.95), p95t = pctl(jt, 0.95), enough = pts.length >= th.MIN_SAMPLES;
  rRes.R5 = { pass: enough && p95 <= th.JITTER_P95_PX_MAX, value: enough ? `p95 ${f1(p95)} px (n=${pts.length}; trước dây buộc ${f1(p95t)} px)` : `thiếu mẫu mặt (n=${pts.length})`, thr: `p95 ≤${th.JITTER_P95_PX_MAX} px`, reasons: 'không áp dụng', jitterP95Px: p95, targetJitterP95Px: p95t, samples: pts.length, leashPx: C.LEASH_PX, oneEuro: [C.ONE_EURO_MIN_CUTOFF_HZ, C.ONE_EURO_BETA] }; rRender();
}
async function rLow(r) {
  const th = R.R6; setMode('voice', 'R'); H.refreshTargets();
  const target = Object.assign(pickSpot(b => b.y1 - 14, [0.3, 0.95], null, 0), { fill: true }); let cur = null; const out = [];
  const offC = on('command', rec => { if (cur && cur.resolve) { const f = cur.resolve; cur.resolve = null; f(rec); } return true; });
  const offK = on('candidate', rec => { if (cur && rec.decision === 'reject' && rec.src === 'voice') cur.rejects.push(String(rec.reason).split(':')[0]); });
  try {
    for (let i = 0; i < th.N; i++) {
      r5s.target = null; await wait(1500, r); cur = { rejects: [], resolve: null }; r5s.target = target; H.bumpEpoch();
      banner('R6 · cúi nhìn xuống mép dưới (dấu vàng)', 'Nói “ah” ngắn', false, `${i + 1}/${th.N}`); bn.end = performance.now() + th.TRIAL_TIMEOUT_MS;
      const rec = await new Promise(res => { cur.resolve = res; const t0 = performance.now(), iv = setInterval(() => { if (r.aborted || performance.now() - t0 > th.TRIAL_TIMEOUT_MS) { clearInterval(iv); cur.resolve = null; res(r.aborted ? 'abort' : null); } else if (!cur.resolve) clearInterval(iv); }, 50); });
      if (rec === 'abort') throw new Error('aborted');
      const ok = !!rec && rec.label === 'ah' && rec.cmd === 'confirm';
      out.push({ ok, got: rec ? rec.label : null, latchY: rec ? rec.latch.y : null, lowZone: rec ? rec.latch.y > STAGE.H * 0.8 : null, rejects: cur.rejects.slice() }); cur = null;
      flashHear(ok, rec ? rec.label : 'không nhận', 800); $('rLive').textContent = `R6: được nhận ${out.filter(x => x.ok).length}/${out.length}`;
    }
  } finally { offC(); offK(); r5s.target = null; cur = null; }
  const acc = out.filter(x => x.ok).length, rej = {}; out.forEach(x => !x.ok && x.rejects.forEach(k => { rej[k] = (rej[k] || 0) + 1; }));
  rRes.R6 = { pass: acc >= th.ACCEPT_MIN, value: `${acc}/${th.N} được nhận (lệnh ở vùng thấp: ${out.filter(x => x.lowZone).length})`, thr: `≥${th.ACCEPT_MIN}/${th.N}`, reasons: topReasons(rej), rejectCounts: rej, trials: out, pitchDownDeg: C.PITCH_DOWN_DEG }; rRender();
}
const runR = safe(async keys => {
  if (!needMedia() || !calOk()) return; const r = begin('R'); $('rAll').disabled = true;
  try {
    for (const k of keys) {
      banner(R_NAMES[k], 'Chuẩn bị… 3 s', true); bn.end = performance.now() + 3000; await wait(3000, r);
      if (k === 'R1') await rTimed('R1', R_NAMES.R1, 'Im lặng hoàn toàn 2 phút. Mưa hoặc quạt cứ để nguyên. Không nói, không gõ phím.', R.R1.S, r, n => ({ pass: n <= R.R1.COMMITS_MAX, value: `${n} lệnh`, thr: `≤${R.R1.COMMITS_MAX} lệnh` }));
      else if (k === 'R2') await rTimed('R2', R_NAMES.R2, 'Gõ phím liên tục 15 s (gõ gì cũng được). Không nói.', R.R2.S, r, n => ({ pass: n <= R.R2.COMMITS_MAX, value: `${n} lệnh`, thr: `≤${R.R2.COMMITS_MAX} lệnh` }));
      else if (k === 'R3') await rTimed('R3', R_NAMES.R3, T4_TEXT, R.R3.S, r, n => ({ pass: n <= R.R3.FALSE_MAX, value: `${n} lệnh nhầm`, thr: `≤${R.R3.FALSE_MAX} lệnh nhầm` }));
      else if (k === 'R4') await rShort(r);
      else if (k === 'R5') await rHold(r);
      else if (k === 'R6') await rLow(r);
    }
    banner('R xong', 'Kết luận: ' + (LOG.tests.R ? LOG.tests.R.verdict : '—'), true);
  } finally { $('rAll').disabled = false; r5s.target = null; end(r); }
});
$('rAll').addEventListener('click', () => runR(Object.keys(R_NAMES)));
$('rSteps').querySelectorAll('button[data-rs]').forEach(b => b.addEventListener('click', () => runR([b.dataset.rs])));

// ====================================================================================
// V4 · owner test of cd (9:45) and mouth test of km (≈5 min). Both score themselves. Every threshold below is a HYPOTHESIS of the research round
// (cd "Bài thử chủ dự án", km "Bài test chủ dự án ≤ 5 phút"), not a measured result. Commands produced in stages 2 and 5 are counted and consumed (never applied to the canvas).
// ====================================================================================
const V4 = { calDoneAt: 0, res: {} };
const V4_STAGES = [['s1', '1 · Dạy nhanh'], ['s2', '2 · Nói ×30'], ['s3', '3 · Khóa/nhả ×5'], ['s4', '4 · Lịch sử'], ['s5', '5 · Nền·gõ·đọc·hàm câm']];
$('v4Stages').innerHTML = V4_STAGES.map(([k, n]) => `<button data-v4="${k}">${n}</button>`).join('');
const v4Live = t => { $('v4Live').textContent = t; };
const v4t = { target: null, nums: false };
on('draw', g => {
  if (v4t.target) { const t = v4t.target, h = T.T3.TARGET_PX / 2; g.save(); g.lineWidth = 2; g.fillStyle = COL.candle + '59'; g.strokeStyle = COL.candle; g.fillRect(t.x - h, t.y - h, 2 * h, 2 * h); g.strokeRect(t.x - h, t.y - h, 2 * h, 2 * h); g.restore(); }
  if (v4t.nums) { g.save(); g.font = '700 16px system-ui, sans-serif'; g.fillStyle = COL.text; D.shapes.forEach((sh, k) => g.fillText('#' + (k + 1), sh.a[0] - 10, sh.a[1] - 8)); g.restore(); }
});
function v4Render() {
  const checks = V4_STAGES.flatMap(([k, n]) => (V4.res[k] ? V4.res[k].checks.map(c => Object.assign({}, c, { label: n.split(' · ')[0] + ' · ' + c.label })) : [chk(n + ': chưa chạy', '—', '—', null)]));
  const v = renderChecks($('v4Res'), checks); LOG.tests.V4 = { verdict: v, stages: JSON.parse(JSON.stringify(V4.res)), calDoneAt: V4.calDoneAt, note: 'n=1, ngưỡng là giả thuyết của vòng nghiên cứu clutch-undo' };
}
const v4Stage = (key, title, fn) => async () => {
  if (!needMedia() || !calOk(true, true)) return false;
  const r = begin('V4 · ' + title);
  try { const checks = await fn(r); V4.res[key] = { checks, verdict: verdict(checks) }; v4Render(); return true; }
  catch (e) { if (String(e.message) !== 'aborted') { console.error(e); H.setSys('Lỗi V4: ' + e.message, 'bad'); logEvent('test-error', { msg: String(e.message) }); } else banner('Đã dừng', 'Chặng bị dừng.'); return false; }
  finally { v4t.target = null; v4t.nums = false; H.clearClutch('v4-stage-end'); end(r); }
};
// 1 · 0:00–2:15 quick calibration. It runs through runCal (which owns its own run), so this stage only reads the result.
const v4s1 = async () => {
  if (!needMedia()) return false;
  await runCal(0, true);
  if (!calRunInfo.t1) { V4.res.s1 = { checks: [chk('Hiệu chỉnh nhanh xong', 'không xong', 'xong trong 2:15', false)] }; V4.res.s1.verdict = 'FAIL'; v4Render(); return false; }
  V4.calDoneAt = calRunInfo.t1;
  const sec = (calRunInfo.t1 - calRunInfo.t0) / 1000, nb = H.noiseInfo(), fr = calFrames.map(a => a.length), sd = calRunInfo.sounds;
  const checks = [chk('Thời gian', f1(sec) + ' s', '≤ 135 s', sec <= 135), ...LABELS.map((l, k) => chk(`Âm ${l}: lần đạt`, `${sd[k] ? sd[k].got : 0}/5 (${sd[k] ? sd[k].attempts : 0} lần thử)`, '5/5', !!sd[k] && sd[k].got >= 5)),
    chk('Khung hữu ích mỗi âm', fr.join('/'), '≥ 50 mỗi âm', fr.every(n => n >= 50)),
    chk('Log có sàn + SFM nền', `sàn ${f1(S.cal.floorDb)} dB · B ${nb.B == null ? '—' : nb.B.toFixed(2)} (n=${nb.n}, ${nb.ok ? 'dùng được' : 'bỏ qua SFM'})`, 'có cả hai giá trị', S.cal.floorDb != null && nb.B != null)];
  V4.res.s1 = { checks, verdict: verdict(checks) }; v4Render(); return true;
};
// 2 · 2:15–3:45 thirty soft sounds (10 each, one every 2.8 s) + one long note
const v4s2 = v4Stage('s2', 'Nói nhẹ ×30', async r => {
  setMode('voice', 'V4'); const order = shuffle([].concat(...LABELS.map(l => Array(10).fill(l)))), res = []; let cur = null, lng = null;
  const offC = on('command', rec => { if (cur) cur.cmds.push(rec); return true; });
  const offK = on('candidate', rec => { if (cur && rec.decision === 'reject' && rec.src === 'voice') cur.rejects.push(String(rec.reason).split(':')[0]); });
  const iv = setInterval(() => { if (cur && cur.seen !== undefined) { const lv = H.live().label; if (lv >= 0) cur.seen = LABELS[lv]; } }, 40);
  try {
    for (let i = 0; i < order.length; i++) {
      await wait(600, r); cur = { label: order[i], cmds: [], rejects: [], seen: null }; bn.since = null; bn.end = performance.now() + 2200;
      banner('V4·2 · nói nhẹ ~250 ms', `Nói  ${order[i]}`, false, `${i + 1}/30`); await wait(2200, r);
      const c = cur; cur = null; const ok = c.cmds.length === 1 && c.cmds[0].label === c.label;
      res.push({ label: c.label, ok, shown: !!c.seen || c.rejects.length > 0 || c.cmds.length > 0, got: c.cmds.map(x => x.label), rejects: c.rejects, seen: c.seen });
      flashHear(ok, c.cmds.length ? c.cmds.map(x => x.label).join('+') : c.rejects.length ? 'bị loại' : 'không nghe', 700);
      v4Live(`${res.length}/30 · đúng ${res.filter(x => x.ok).length} · có phản hồi ${res.filter(x => x.shown).length}`);
    }
    await wait(600, r); cur = { cmds: [], rejects: [] }; bn.end = performance.now() + 5000; banner('V4·2 · kéo dài', 'Kéo dài “ah” ≥ 1 s, một lần', false, 'dài'); await wait(5000, r); lng = cur; cur = null;
  } finally { clearInterval(iv); offC(); offK(); cur = null; }
  const per = LABELS.map(l => res.filter(x => x.label === l && x.ok).length), shown = LABELS.map(l => res.filter(x => x.label === l && x.shown).length);
  return [...LABELS.map((l, k) => chk(`Âm ${l} đúng`, `${per[k]}/10`, '≥ 9/10', per[k] >= 9)), ...LABELS.map((l, k) => chk(`Âm ${l} có nhãn tạm hoặc lý do`, `${shown[k]}/10`, '≥ 9/10', shown[k] >= 9)),
    chk('Âm kéo dài: số lệnh', lng.cmds.length + (lng.rejects.length ? ` (bị loại: ${lng.rejects.join(', ')})` : ''), '≤ 1, không lặp lệnh', lng.cmds.length <= 1)];
});
// 3 · 3:45–6:15 five lock → turn back → release cycles
const v4s3 = v4Stage('s3', 'Khóa/nhả ×5', async r => {
  setMode('voice', 'V4'); H.clearDrawing();
  const plan = [{ edge: 'right', A: true }, { edge: 'bottom', A: true }, { edge: 'right', cover: true }, { edge: 'right', oo: true }, { edge: 'bottom' }], out = []; let ev = null;
  const offE = on('clutch', e => { if (ev) ev.log.push(Object.assign({ at: performance.now() }, e)); });
  const offC = on('command', rec => { if (ev) ev.cmds.push(rec); });      // not consumed: the lock must really happen
  const waitFor = async (pred, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (pred()) return true; await wait(40, r); } return false; };
  const got = k => ev.log.find(e => e.kind === k);
  try {
    for (let i = 0; i < plan.length; i++) {
      const p = plan[i], b = H.freeBox(); v4t.target = p.edge === 'right' ? { x: b.x1 - 20, y: (b.y0 + b.y1) / 2 } : { x: (b.x0 + b.x1) / 2, y: b.y1 - 14 };
      ev = null; H.clearClutch('v4s3-cycle-start');   // a Held left over from a timed-out cycle would answer every later hold with noop:clutch-busy
      ev = { log: [], cmds: [], drift: 0, faceLostMax: 0 }; const shapes0 = D.shapes.length; let aRef = null;
      if (p.A) { H.activate('menu:Line'); D.A = [b.x0 + 80, b.y0 + 90]; D.phase = 'Preview'; aRef = D.A; H.bumpEpoch(); }
      bn.since = null; bn.end = performance.now() + 25000;
      banner(`V4·3 · chu kỳ ${i + 1}/5`, `Nhìn dấu vàng (${p.edge === 'right' ? 'mép PHẢI' : 'ĐÁY'}), nói ee để KHÓA`, false, `${i + 1}/5`);
      const locked = await waitFor(() => got('hold'), 25000); let hold = null;
      if (locked) {
        hold = { x: S.clutch ? S.clutch.x : P.x, y: S.clutch ? S.clutch.y : P.y };
        banner(`V4·3 · chu kỳ ${i + 1}/5`, p.cover ? 'Che camera 0,6 s, bỏ tay ra, quay về nhìn màn hình, nói ee' : p.oo ? 'Quay về nhìn màn hình, nói oo để nhả' : 'Quay về nhìn màn hình, giữ yên, nói ee để NHẢ', false, `${i + 1}/5`);
        const iv = setInterval(() => { const k = S.clutch; if (k && k.kind === 'Held') { ev.drift = Math.max(ev.drift, dist(P.x, P.y, hold.x, hold.y)); ev.faceLostMax = Math.max(ev.faceLostMax, performance.now() - P.lastValidWall); } }, 30);
        try { await waitFor(() => got('reanchor'), 45000); } finally { clearInterval(iv); }
      }
      let jump = null, hit = false;
      if (got('reanchor')) {
        await waitFor(() => got('first-frame'), 1500); const ff = got('first-frame'); jump = ff ? ff.jumpPx : null;
        banner(`V4·3 · chu kỳ ${i + 1}/5`, 'Đưa con trỏ vào dấu vàng trong 2 s', false, `${i + 1}/5`); const t0 = performance.now(); let md = Infinity;
        while (performance.now() - t0 < 2000) { md = Math.min(md, dist(P.x, P.y, v4t.target.x, v4t.target.y)); await wait(40, r); } hit = md <= T.T3.TARGET_PX;
      }
      const relCmd = ev.cmds.filter(c => c.cmd === 'clutch' || c.cmd === 'cancel').slice(-1)[0];
      out.push({ i, edge: p.edge, locked, released: !!got('reanchor'), driftPx: +ev.drift.toFixed(2), jumpPx: jump == null ? null : +jump.toFixed(2), hit, keptA: p.A ? (D.phase === 'Preview' && D.A === aRef) : null, coverOk: p.cover ? (ev.faceLostMax >= 500 && !!got('reanchor')) : null,
        ooRelease: p.oo ? !!relCmd && relCmd.label === 'oo' : null, shapesAdded: D.shapes.length - shapes0, off: Object.assign({}, S.off) });
      v4Live(`chu kỳ ${out.length}/5 · khóa ${out.filter(x => x.locked).length} · nhả ${out.filter(x => x.released).length} · trúng ${out.filter(x => x.hit).length}`);
      H.clearDrawing(); await wait(800, r);
    }
    v4t.target = null; D.A = null; D.tool = 'Move'; D.phase = 'Move'; H.bumpEpoch(); let rested = false; const offR = on('rest', e => { if (e.on && e.reason === 'turn') rested = true; });
    bn.since = null; bn.end = performance.now() + 25000; banner('V4·3 · ngoài vùng', `Quay đầu ra ngoài vùng (>${C.TURN_LOCK_DEG}°) giữ 2 s rồi quay lại`, false, 'cuối');
    try { await waitFor(() => rested, 25000); await waitFor(() => !S.restReason, 10000); } finally { offR(); }
    out.push({ rest: rested, clutchAfter: !!S.clutch });
  } finally { offE(); offC(); v4t.target = null; }
  const cyc = out.filter(o => o.edge), rest = out.find(o => 'rest' in o), A = cyc.filter(o => o.keptA !== null), jumps = cyc.filter(o => o.jumpPx != null);
  LOG.tests.V4cycles = out;
  return [chk('Khóa giữ nguyên vị trí (trôi tối đa, px)', cyc.length ? Math.max(...cyc.map(o => o.driftPx)).toFixed(2) : '—', '≤ 1 px, 5/5 chu kỳ khóa', cyc.length === 5 && cyc.every(o => o.locked && o.driftPx <= 1)),
    chk('Khung nhả đầu tiên: lệch so với điểm khóa (px)', jumps.length ? jumps.map(o => o.jumpPx).join(' · ') : '—', '≤ 1 px, 5/5', jumps.length === 5 && jumps.every(o => o.jumpPx <= 1)),
    chk('Về tới bia trong 2 s sau nhả', `${cyc.filter(o => o.hit).length}/5`, '≥ 4/5', cyc.filter(o => o.hit).length >= 4),
    chk('Giữ điểm A qua khóa (Preview)', `${A.filter(o => o.keptA).length}/${A.length}`, '2/2', A.length === 2 && A.every(o => o.keptA)),
    chk('Che camera 0,6 s khi đang khóa: vẫn khóa', String(cyc.find(o => o.coverOk !== null) ? cyc.find(o => o.coverOk !== null).coverOk : '—'), 'vẫn Held, điểm giữ nguyên', cyc.some(o => o.coverOk === true)),
    chk('Nhả bằng oo', String(cyc.find(o => o.ooRelease !== null) ? cyc.find(o => o.ooRelease !== null).ooRelease : '—'), 'oo nhả được khóa', cyc.some(o => o.ooRelease === true)),
    chk('Hình ngoài ý muốn', cyc.reduce((a, o) => a + o.shapesAdded, 0), '0', cyc.every(o => o.shapesAdded === 0)),
    chk('Ngoài Held, quay ra ngoài vùng vào Nghỉ', rest ? String(rest.rest) : '—', 'vào Nghỉ (turn), không đang khóa', !!rest && rest.rest && !rest.clutchAfter)];
});
// 4 · 6:15–7:45 five numbered shapes: cancel draft/menu, undo, history view/cancel, batch undo, redo, undo, new shape (cd table 5 → 5 → 4 → 4 → 1 → 4 → 3 → 4)
const v4s4 = v4Stage('s4', 'Lịch sử 5 hình', async r => {
  setMode('voice', 'V4'); H.clearDrawing(); const b = H.freeBox(), y = (b.y0 + b.y1) / 2, step = (b.x1 - b.x0 - 140) / 4;
  for (let i = 0; i < 5; i++) H.addShape('Circle', [b.x0 + 70 + i * step, y], [b.x0 + 70 + i * step + 26, y], i % 4, 0);
  v4t.nums = true;
  const exp = [{ k: ['cancel-draft', 'cancel-menu'], c: 5, say: 'Chọn Line + ah, ah đặt A, rồi nói oo (hủy bản nháp)' }, { k: ['cancel-draft', 'cancel-menu'], c: 5, say: 'Mở Menu (nút) rồi nói oo (đóng menu)' }, { k: ['undo'], c: 4, say: 'Nói oo: hoàn tác 1 hình' },
    { k: ['history-cancel'], c: 4, say: 'Mở Lịch sử, chọn xem 3 hình, rồi oo hoặc Đóng' }, { k: ['batch-undo'], c: 1, say: 'Mở Lịch sử, xem 3 hình, bấm “Hoàn tác 3 hình”' }, { k: ['redo'], c: 4, say: 'Bấm Làm lại' },
    { k: ['undo'], c: 3, say: 'Nói oo: hoàn tác 1 hình' }, { k: ['commit'], c: 4, say: 'Vẽ hình mới: công cụ Circle, ah đặt A, ah đặt B' }], seen = [], relevant = new Set(exp.flatMap(e => e.k)); let i = 0;
  const say = () => { bn.since = null; bn.end = performance.now() + 110000; banner('V4·4 · lịch sử', i < exp.length ? exp[i].say : 'Xong', false, `${Math.min(i + 1, 8)}/8`); };
  const off = on('hist-op', e => { if (!relevant.has(e.kind) || i >= exp.length) return; const x = exp[i]; seen.push({ step: i, kind: e.kind, count: e.count, ok: x.k.includes(e.kind) && e.count === x.c, ids: e.ids || null, shown: e.shown || null, redo: e.redo }); i++; say(); v4Live(`bước ${i}/8 · số hình ${e.count}`); });
  say(); const t0 = performance.now();
  try { while (i < exp.length && performance.now() - t0 < 115000) await wait(100, r); } finally { off(); }
  LOG.tests.V4history = seen; const batch = seen[4], same = batch && batch.ids && batch.shown && batch.ids.length === 3 && batch.ids.every(id => batch.shown.includes(id));
  return [chk('Số hình theo từng thao tác', seen.map(s => s.count).join(' → ') || '—', '5 → 5 → 4 → 4 → 1 → 4 → 3 → 4', seen.length === exp.length && seen.every(s => s.ok)),
    chk('Ba hình mất = ba hình được tô viền', batch ? `mất ${batch.ids ? batch.ids.join(',') : '—'} · tô ${batch.shown ? batch.shown.join(',') : '—'}` : '—', 'trùng 3/3', !!same),
    chk('Làm lại sau hình mới', String(H.history.redoCount), '0 (vô hiệu)', seen.length === exp.length && H.history.redoCount === 0)];
});
// 5 · 7:45–9:45 negatives: rain only, typing, reading in Voice, then Voice-Rest (read, then 5 silent open-close)
const v4s5 = v4Stage('s5', 'Nền · gõ · đọc · hàm câm', async r => {
  const segs = [{ id: 'rain', s: 30, mode: 'voice', say: 'Chỉ mưa/quạt. Im lặng, đừng gõ.' }, { id: 'type', s: 30, mode: 'voice', say: 'Gõ phím liên tục (gõ gì cũng được).' }, { id: 'read', s: 30, mode: 'voice', say: T4_TEXT, small: true },
    { id: 'rest', s: 30, mode: 'rest', say: 'Nghỉ giọng: đọc to 15 s, rồi 5 lần MỞ–KHÉP hàm câm (mỗi 3 s)' }], out = [];
  let cur = null; const offC = on('command', rec => { if (cur) cur.cmds.push({ t: performance.now(), label: rec.label, src: rec.src, cmd: rec.cmd }); return true; });
  const offE = on('clutch', e => { if (cur && (e.kind === 'hold')) cur.holds++; }), offH = on('hist-op', e => { if (cur && (e.kind === 'undo' || e.kind === 'commit' || e.kind === 'batch-undo')) cur.edits++; });
  try {
    for (const sg of segs) {
      banner(`V4·5 · ${sg.id}`, 'Chuẩn bị… 3 s', true); await wait(3000, r); setMode(sg.mode, 'V4'); cur = { id: sg.id, cmds: [], holds: 0, edits: 0, cues: [] }; const t0 = performance.now(); bn.since = null; bn.end = t0 + sg.s * 1000;
      banner(`V4·5 · ${sg.id}`, sg.say, sg.small, `${segs.indexOf(sg) + 1}/4`);
      if (sg.id === 'rest') { await wait(15000, r); for (let k = 0; k < 5; k++) { cur.cues.push(performance.now()); banner('V4·5 · hàm câm', 'MỞ rồi KHÉP hàm (không nói)', false, `${k + 1}/5`); await wait(3000, r); } }
      else await wait(sg.s * 1000, r);
      out.push(cur); cur = null; v4Live(out.map(o => `${o.id}: ${o.cmds.length} lệnh`).join(' · '));
    }
  } finally { offC(); offE(); offH(); cur = null; setMode('voice', 'V4'); }
  const q = out.slice(0, 3), rs = out[3], hits = rs.cues.filter(tc => rs.cmds.some(c => c.src === 'jaw' && c.t >= tc && c.t <= tc + 3200)).length, readCmds = rs.cmds.filter(c => c.t < rs.cues[0]).length;
  const late = V4.calDoneAt ? LOG.candidates.filter(c => c.tDecision > V4.calDoneAt && c.src === 'voice' && c.reason === 'not-calibrated-sound').length : null;
  const jawCal = LOG.candidates.filter(c => c.src === 'jaw' && String(c.reason).startsWith('not-calibrated-sound')).length;
  return [...q.map(o => chk(`${o.id}: lệnh / khóa / sửa hình ngoài ý muốn`, `${o.cmds.length} / ${o.holds} / ${o.edits}`, '0 / 0 / 0', o.cmds.length === 0 && o.holds === 0 && o.edits === 0)),
    chk('Nghỉ giọng, 15 s đọc to: lệnh', readCmds, '0', readCmds === 0), chk('Hàm câm xác nhận', `${hits}/5`, '≥ 4/5', hits >= 4),
    chk('Lỗi “chưa hiệu chỉnh âm” sau khi báo sẵn sàng', late == null ? 'chưa chạy chặng 1 phiên này' : late, '0', late == null ? null : late === 0), chk('Hàm câm không bị báo như lỗi dạy Voice', jawCal, '0', jawCal === 0)];
});
const v4Fns = { s1: v4s1, s2: v4s2, s3: v4s3, s4: v4s4, s5: v4s5 };
$('v4Stages').querySelectorAll('[data-v4]').forEach(b => b.addEventListener('click', () => v4Fns[b.dataset.v4]()));
$('v4Run').addEventListener('click', async () => { for (const k of Object.keys(v4Fns)) { if (await v4Fns[k]() === false) break; } });
v4Render();

// ---------- km mouth test: A–F with the new classifier next to the v3 jaw rule (km "Bài test chủ dự án ≤ 5 phút") ----------
const KM = [{ id: 'A', title: 'A · mở “ah” ×20', s: 60, cues: 20, every: 3 }, { id: 'B', title: 'B · đọc to 30 s', s: 30, say: T4_TEXT, small: true },
  { id: 'C', title: 'C · cười ×10, ngáp ×3', s: 40, cues: 13, every: 3, sayAt: i => i < 10 ? 'Cười rộng (không mở “ah”)' : 'Ngáp / há miệng chậm > 1 s' }, { id: 'D', title: 'D · cúi 20° + “ah” ×10', s: 60, cues: 10, every: 6, prefix: 'Cúi đầu ~20°. ' },
  { id: 'E', title: 'E · thiếu sáng', s: 40, say: 'Tắt đèn bàn / giảm sáng tới khi mặt tối, giữ yên 20 s' }, { id: 'F', title: 'F · quay đầu nhanh ×5', s: 30, say: 'Khép miệng. Quay đầu nhanh trái–phải 5 lần' }];
$('v4mSteps').innerHTML = KM.map(k => `<button data-km="${k.id}">${k.id}</button>`).join('');
const kmRes = {};
function kmRender() {
  const rep = S.cal.mouthReport, checks = [chk('Hiệu chỉnh: mở bị nhầm nói/cười (phần giữ lại)', rep ? (rep.openAsTalkOrSmile * 100).toFixed(0) + '%' : '—', '≤ 10%', rep ? rep.openAsTalkOrSmile <= 0.10 : null)];
  for (const k of KM) { const x = kmRes[k.id]; if (x) checks.push(...x.checks.map(c => Object.assign({}, c, { label: k.id + ' · ' + c.label }))); else checks.push(chk(k.title + ': chưa chạy', '—', '—', null)); }
  const v = renderChecks($('v4mRes'), checks); LOG.tests.V4mouth = { verdict: v, steps: JSON.parse(JSON.stringify(kmRes)), report: rep || null };
}
function mouthRecorder() {
  const w = { newOpens: [], oldOpens: [], faces: [] }; let oldOn = false;
  const o1 = on('mouthopen', e => { w.newOpens.push(e); });
  const o2 = on('face', s => {
    if (!s.valid) return; w.faces.push({ t: s.t, jaw: s.jaw }); const b = S.cal.baseline, a = S.cal.amp; if (!b || !a) return;
    const d = (s.jaw - b.jaw) / a.jaw; if (!oldOn && d >= C.MOUTH_MOVE_FRACTION) { oldOn = true; w.oldOpens.push({ t: s.t }); } else if (oldOn && d < 0.15) oldOn = false;   // the v3 rule, as reference
  });
  return { w, stop() { o1(); o2(); } };
}
async function kmStep(id, r) {
  const sp = KM.find(x => x.id === id), rec = mouthRecorder(), cues = [], t0 = performance.now(), hints = { darkAt: null, hintAt: null }; bn.since = null; bn.end = t0 + sp.s * 1000;
  const offC = on('command', () => true), iv = setInterval(() => { const n = performance.now(); if (hints.darkAt == null && P.luma != null && P.luma < C.LUMA_MIN) hints.darkAt = n; if (hints.hintAt == null && /Tối/.test(P.mouth.why || '')) hints.hintAt = n; }, 100);
  try {
    if (sp.cues) for (let i = 0; i < sp.cues; i++) { cues.push(performance.now()); banner('V4 hàm · ' + sp.title, (sp.prefix || '') + (sp.sayAt ? sp.sayAt(i) : 'MỞ “ah” rồi KHÉP'), false, `${i + 1}/${sp.cues}`); await wait(sp.every * 1000, r); }
    else { banner('V4 hàm · ' + sp.title, sp.say, sp.small, id); await wait(sp.s * 1000, r); }
  } finally { clearInterval(iv); offC(); rec.stop(); }
  const w = rec.w, b = S.cal.baseline, hitsOf = (list, pre, post) => cues.filter(tc => list.some(e => e.t >= tc - pre && e.t <= tc + post)).length;
  let checks = [];
  if (id === 'A') {
    const lat = cues.map(tc => { const e = w.newOpens.find(x => x.t >= tc - 200 && x.t <= tc + 1000); if (!e) return null; const rise = w.faces.find(f => f.t >= e.t - 800 && f.t <= e.t && f.jaw - b.jaw >= 0.06); return e.t - (rise ? rise.t : e.onsetT); }).filter(v => v != null), hits = hitsOf(w.newOpens, 200, 1000);
    checks = [chk('Phát hiện trong 1 s sau tín hiệu', `${hits}/20 (bộ cũ ${hitsOf(w.oldOpens, 200, 1000)}/20)`, '≥ 19/20', hits >= 19), chk('Trễ trung vị (ms)', f1(median(lat)), '≤ 150', lat.length ? median(lat) <= 150 : false)];
  } else if (id === 'B') { const n = w.newOpens.length, o = w.oldOpens.length; checks = [chk('Sự kiện mở sai (mới / cũ)', `${n} / ${o}`, '≤ 1 và ít hơn bộ cũ ≥ 50%', n <= 1 && (o <= 1 || n <= o * 0.5))]; }
  else if (id === 'C') checks = [chk('Sự kiện mở sai trong 13 thao tác (mới / cũ)', `${w.newOpens.length} / ${w.oldOpens.length}`, '≤ 1', w.newOpens.length <= 1)];
  else if (id === 'D') { const hits = hitsOf(w.newOpens, 300, 2500), old = hitsOf(w.oldOpens, 300, 2500); checks = [chk('Phát hiện khi cúi (mới / cũ)', `${hits}/10 / ${old}/10`, '≥ 8/10 và không tệ hơn bộ cũ', hits >= 8 && hits >= old)]; }
  else if (id === 'E') {
    const seenDark = hints.darkAt != null, lag = seenDark && hints.hintAt != null ? hints.hintAt - hints.darkAt : null, fa = hints.hintAt != null ? w.newOpens.filter(e => e.t >= hints.hintAt && e.t <= hints.hintAt + 20000).length : null;
    checks = [chk('Thông báo “Tối quá” sau khi tối (ms)', seenDark ? (lag == null ? 'không hiện' : Math.round(lag)) : 'chưa thấy tối (luma ≥ ' + C.LUMA_MIN + ')', '≤ 2000', seenDark ? (lag != null && lag <= 2000) : null), chk('Mở sai trong 20 s tối', fa == null ? '—' : fa, '≤ 1', fa == null ? null : fa <= 1)];
  } else if (id === 'F') checks = [chk('Mở sai khi quay đầu nhanh', w.newOpens.length, '0', w.newOpens.length === 0)];
  kmRes[id] = { checks, verdict: verdict(checks) }; kmRender();
}
const kmRunSteps = safe(async keys => {
  if (!needMedia() || !calOk(true, true)) return; if (!S.cal.mouth) { H.setSys('Cần hiệu chỉnh hàm cá nhân (bước 7) trước.', 'bad'); return; }
  const r = begin('V4 · hàm'); setMode('voice', 'V4m'); $('v4mRun').disabled = true;
  try { for (const k of keys) { $('v4mLive').textContent = 'Đang chạy ' + k; await kmStep(k, r); } $('v4mLive').textContent = 'Xong. Sự kiện mở mới nằm trong __h4.events (mouth-open).'; }
  finally { $('v4mRun').disabled = false; end(r); }
});
$('v4mRun').addEventListener('click', () => kmRunSteps(KM.map(k => k.id)));
$('v4mSteps').querySelectorAll('button[data-km]').forEach(b => b.addEventListener('click', () => kmRunSteps([b.dataset.km])));
kmRender();

// ---------- log summary refresh ----------
setInterval(() => { if ($('pane-log').classList.contains('act')) logSummary(); }, 2000);
H.setSys('Sẵn sàng. Bước 1: bấm “Bắt đầu”. Bước 2: tab 0 để hiệu chỉnh.', 'mut');
