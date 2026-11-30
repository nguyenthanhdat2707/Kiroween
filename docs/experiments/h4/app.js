// H4 multimodal bench engine — throw-away experiment, not product code. v2: pointer tuning + layered audio gate (PROMPT-v2.md). v3: full-screen drawing UI (PROMPT-v3-ui.md).
// v4 (PROMPT-v4.md): clutch (ee = Khoá/Nhả, Held → Reanchor, absolute mapping + offset, no jump), rain-proof segmentation shared with the teaching step (voicing.js),
// personal mouth classifier (mouth.js), live "what I hear" feedback, two-stack undo + history strip (history.js).
// Pointer/canvas coordinates are CSS pixels of the full viewport (STAGE follows window size).
// Nothing here talks to the network: no network API of any kind is called. All data stays in window.__h4.
// Design sources: kiroween-research/runs/2026-11-30-clutch-undo/{cd,ga,km,kc,cc,kv}/findings.md. Credits for reused ideas: see README.md and the comments at each function.
import { createYin, createFlatness, mahalanobis2, classD2p95, createSegmenter } from './voicing.js';
import { createHistory } from './history.js';
import { mouthFeatures, classifyMouth, createMouthState } from './mouth.js';

// ====================================================================================
// §2 of final-design.md as named constants. Initial values, NOT measured on the combined build.
// "v1 → v2" and "v3 → v4" mark changes. All of them are editable live in the tuning panel (right column) unless noted.
// ====================================================================================
export const C = {
  // §2.1 pointer
  YAW_RANGE_DEG: 22,              // v1 15 → v2 22: yaw ±22° spans the full width
  PITCH_UP_DEG: 10,               // v1 8 → v2 10: +10° (look up) = top edge
  PITCH_DOWN_DEG: 14,             // v1 12 → v2 14: −14° (look down) = bottom edge
  ONE_EURO_MIN_CUTOFF_HZ: 0.5,    // v1 1 → v2 0.5
  ONE_EURO_BETA: 0.05,            // v1 0.02 → v2 0.05. UNIT: the filter runs on ANGLES IN DEGREES (deg/s speed), so beta is in 1/deg. 1° ≈ W/44 px (≈31 px at 1366 px),
                                  // so 0.05 per degree ≈ 0.0016 per pixel: inside the pixel-unit range of the 1€ paper (0.001–0.007), not 50–500× above it (kv #8). Kept; tune live.
  LEASH_PX: 4,                    // displayed pointer moves only when the filtered target is farther than this
  MAGNET_PX: 24,                  // CSS px, centre of hovered button only; never above 24
  MIN_IOD_PX: 36,                 // ignore faces whose landmark 33–263 distance is below this (passers-by)
  CENTER_MS: 2000,                // median centre over 2 s
  // v4 clutch (cd "Hằng số cho lượt thử đầu"; cc offset idea). Offset limits are the full mapping range so that coming back to the screen centre from an edge never needs a jump.
  REANCHOR_STABLE_MS: 250,        // hypothesis (cd): stable pose window before the cursor continues from the held point
  REANCHOR_SWING_DEG: 3,          // max swing per axis inside the window (H4 STABLE_RANGE_DEG)
  REANCHOR_MIN_SAMPLES: 5,        // hypothesis (cd)
  REANCHOR_TIMEOUT_MS: 7000,      // Architecture-v2 value: back to Held when no stable pose within 7 s
  OFF_MAX_YAW_DEG: 22,            // |offset| allowed at re-anchor (= YAW_RANGE_DEG). cc proposed 18/10: that would forbid releasing at the edge, see README
  OFF_MAX_PITCH_DEG: 14,          // (= PITCH_DOWN_DEG)
  OFF_WARN_DEG: 12,               // owner decision: warn when the offset would be ≥ 12° (yaw; pitch uses the same fraction of its limit)
  // §2.2 timing / latch
  HISTORY_MS: 1000,
  LATCH_BACK_MS: 100,             // latch pointer at onset − 100 ms (hypothesis)
  LATCH_SHOW_AFTER_DECISION_MS: 100,
  // §2.3 voice
  CAL_SAMPLES_PER_SOUND: 5,
  CAL_SOUND_MS: 250,
  PRE_SILENCE_MS: 300,
  BURST_MIN_MS: 120,              // = 12 hops
  BURST_MAX_MS: 400,              // = 40 hops; v4: reject once ('too-long') and quarantine, never force-close
  LABEL_MAJORITY: 0.6,
  MEAN_POSTERIOR_MIN: 0.75,
  MOUTH_WINDOW_BEFORE_MS: 200,
  MOUTH_WINDOW_AFTER_MS: 200,
  MOUTH_MOVE_FRACTION: 0.25,      // of the user's comfortable amplitude per channel
  LOCKOUT_MS: 400,
  // §2.4 Voice-Rest (silent open-close)
  REST_ARM_FRACTION: 0.5,
  REST_RESET_FRACTION: 0.25,
  REST_OPEN_MIN_MS: 250,
  REST_OPEN_MAX_MS: 600,
  REST_CLOSE_MIN_MS: 100,
  REST_VOICE_VETO_BEFORE_MS: 300,
  // §2.5 pause / state machine / HUD
  TURN_LOCK_DEG: 28,              // v1 20 → v2 28: |yaw| > 28° or pitch down > 28°: lock now
  TURN_REST_HOLD_MS: 1000,        // held 1 s: enter rest
  FACE_LOST_LOCK_MS: 120,
  FACE_LOST_REST_MS: 500,
  RECENTER_HOLD_MS: 1000,
  HUD_WINDOW_MS: 120000,
  HUD_VOICE_CMD_PER_MIN_WARN: 10,
  HUD_GATE_OPEN_FRACTION_WARN: 0.10,
  // audio gate (v2 PROMPT-v2.md section B; v4 segmentation from cd). Level and voicing are computed on raw PCM, before pre-emphasis.
  ENERGY_OPEN_DB: 8,              // strong hop: db ≥ floor + 8
  ENERGY_HOLD_DB: 5,              // v4 new (replaces ENERGY_HYST_DB 3): a run keeps going while db ≥ floor + 5
  FLOOR_RISE_MS: 1000,            // EMA time constant when the floor rises (Tokk NOISE_FLOOR_RISE_TIME_CONSTANT_MS)
  FLOOR_SEED_MS: 2000,            // calibration silence
  FLOOR_SEED_QUANTILE: 0.7,       // seed = p70 of the calibration silence; the running floor is the p70 of the speech-free ring
  NOISE_WINDOW_MS: 2000,          // v4 new: speech-free ring (≤ 200 hops)
  NOISE_UPDATE_MS: 100,           // v4 new: floor update period
  NOISE_MIN_SAMPLES: 100,         // v4 new: fewer hops than this keep the last floor; also the minimum for an SFM baseline
  YIN_WIN_SAMPLES: 640,           // 40 ms at 16 kHz, raw PCM, 10 ms hop
  YIN_LAG_MIN: 40,                // 400 Hz
  YIN_LAG_MAX: 200,               // 80 Hz
  YIN_OPEN_SCORE: 0.82,           // score = 1 − CMND at the first dip; strong hop at ≥ this
  YIN_CLOSE_SCORE: 0.72,          // hold at ≥ this (also the Voice-Rest veto score)
  YIN_SHOW_MIN_SCORE: 0.5,        // display only: loosest dip for the voicing bar
  ONSET_HOPS: 2,                  // v4 new: strong hops in a row that start a run (at the first one)
  END_CONFIRM_HOPS: 6,            // v4: hops without a hold that end a run (v3: BURST_END_CONFIRM_MS 60 ms); also the quarantine release
  VOICED_FRAC_MIN: 0.6,           // held hops / span of the run
  SFM_MIN_HZ: 250, SFM_MAX_HZ: 3500, SFM_REL_EPS: 1e-8,
  SFM_REL_MARGIN: 0.10,           // v4 (v3: absolute SFM_VETO 0.5): reject when median SFM of held hops M ≥ B − margin (B = room baseline)
  SFM_BASE_MIN: 0.55,             // v4: the baseline counts only when B ≥ this …
  SFM_BASE_MAD_MAX: 0.15,         // … and MAD ≤ this …
  SFM_COVERAGE_MIN: 0.8,          // … and the burst has a valid SFM on ≥ 80% of its held hops. Otherwise the check is skipped (logged as sfm-skipped)
  SFM_VETO_ON: true,
  D2_FACTOR: 1.5,                 // reject a burst whose winning-class mean d² > D2_FACTOR × that class's calibration p95
  D2_PERCENTILE: 0.95,
  VETO_DB: 3, VETO_HOPS: 3,       // v4 new: silent-gesture voice veto = 3 hops in a row with YIN ≥ hold and db ≥ floor + 3 (rain without pitch no longer vetoes)
  // v4 live feedback + undo
  LABEL_HOP_WINDOW: 5, LABEL_HOP_AGREE: 2,   // hypothesis (cd): majority of the last 5 voiced hops, label changes after 2 agreeing hops
  RESULT_HOLD_MS: 1500,           // how long the accept/reject flash stays in the big label
  UNDO_CHAIN_MS: 3000,            // after an undo, the next oo within this window continues the chain (never removes anything by itself)
  HIST_THUMBS: 5,                 // thumbnails visible in the strip
  // v4 mouth (km; all hypotheses)
  MOUTH_OPEN_S_ON: 0.20, MOUTH_OPEN_S_OFF: 0.0,
  TALK_TOGGLES: 3, TALK_WINDOW_MS: 1500, TALK_BLOCK_MS: 1000,
  HEAD_SPEED_MAX_DPS: 90,
  MOUTH_MIN_IOD_PX: 60, MOUTH_YAW_PITCH_MAX_DEG: 35, LUMA_MIN: 50, LUMA_MAX: 230, GAP_NOISE_MAX: 0.01,
  MOUTH_TAU_FACTOR: 1.5,          // per-class reject distance = p95 × 1.5 (Tokk DISTANCE_THRESHOLD_FACTOR)
};
// Implementation choices NOT given by final-design (assumptions, all logged).
export const IMPL = {
  STAGE_W: 760, CANVAS_H: 480, DOCK_H: 64,   // v2 leftovers, unused
  HOP_MS: 10, HOP_JITTER_MS: 20, NOISE_RING_MAX: 200, BURST_FRAMES_MAX: 120,
  FLOOR_INITIAL_DB: -70,          // from Tokk NOISE_FLOOR_INITIAL_DBFS; used until the calibration silence seeds the floor
  FLOOR_MIN_DB: -90,              // from Tokk NOISE_FLOOR_MIN_DBFS
  MUTED_DB: -115, FLOOR_TOO_LOUD_DB: -50,   // −115: mic muted (error). −50: warning only ("phòng đang ồn")
  RAW_RING_SAMPLES: 1024,         // raw PCM ring; the 640-sample YIN window is read from it (extra room covers one 128-sample worklet block)
  AUDIO_TRACE_MAX: 3000, AUDIO_SEC_MAX: 1800,
  TUNE_COALESCE_MS: 400,
  POSTERIOR_TEMPERATURE: 1,       // softmax(−d²/(2T)); T=1 is the exact shared-variance Gaussian posterior
  HISTORY_MATCH_MAX_DT_MS: 60,
  PENDING_FACE_TIMEOUT_MS: 250,
  MIN_SHAPE_PX: 6,
  STABLE_RANGE_DEG: 3,            // "giữ yên" for recentre / centre
  JAW_MIN_AMPLITUDE: 0.08,        // jawOpen amplitude below this = too small to use
  CAL_MIN_FRAMES_PER_CLASS: 50,
  MOUTH_CAL_MIN_FRAMES: 30,       // km asks 50 per class; the smile/talk takes are short so 30 (≈ 1 s at 30 fps) is the floor here
  MOUTH_STD_FLOOR_RANGE: 0.05, MOUTH_STD_FLOOR_ABS: 0.01,
  LUMA_EVERY_MS: 500,
  TICKER_ROWS: 3, TICKER_TTL_MS: 12000,
  CAMERA: { width: 640, height: 480, frameRate: 30 },
  MP_DELEGATE: 'GPU',             // falls back to CPU, logged
  STALL_MS: 50,
  DIAG_EVERY_N_FRAMES: 3,
  LOG_CANDIDATES_MAX: 20000,
};
// v3: the stage IS the full-viewport canvas in CSS px. resizeCanvases() keeps it current.
export const STAGE = { W: window.innerWidth, H: window.innerHeight, CANVAS_H: window.innerHeight, dpr: 1 };
export const LABELS = ['ah', 'ee', 'oo'];
// v3b: the four inks follow the theme. readColors() fills COLORS from --vj-ink-0..3 in style.css (same tokens as the toolbar swatches).
const COLORS = ['#EA580C', '#7C3AED', '#16A34A', '#1B1B1F'] /* light defaults until readColors() runs */, COLOR_NAMES = ['Cam', 'Tím', 'Xanh', 'Đen'], WIDTHS = [3, 8];
// Short Vietnamese reason + what to do about it (ga dictionary). Keys are the candidate `reason` values; "locked:*" keeps the part before ':'.
export const REASON_VI = {
  'not-calibrated-sound': 'chưa hiệu chỉnh âm', 'not-calibrated-mouth': 'chưa hiệu chỉnh hàm',
  'unvoiced': 'không có cao độ giọng', 'flat-spectrum-relative': 'giống tiếng mưa/quạt (phổ phẳng)', 'flat-spectrum': 'phổ phẳng như tiếng ồn',
  'unknown-d2': 'âm lạ, khác mẫu đã dạy', 'no-mouth': 'không thấy miệng há', 'pre-silence': 'chưa ngắt quãng trước lệnh',
  'burst-short': 'quá ngắn (<120 ms)', 'too-long': 'quá dài (>400 ms)', 'stream-gap': 'mic bị gián đoạn',
  'label-majority': 'chưa rõ ah/ee/oo', 'posterior': 'chưa rõ ah/ee/oo (độ tin cậy thấp)', 'lockout': 'đang giãn cách 0,4 s',
  'locked': 'đang chặn lệnh', 'no-face-onset': 'không thấy mặt lúc nói', 'no-latch': 'thiếu mẫu con trỏ trước lúc nói',
  'no-face-data': 'thiếu dữ liệu mặt quanh lúc nói', 'ui-changed': 'giao diện/chế độ vừa đổi', 'voice-veto': 'có tiếng nói gần lúc mở hàm',
  'open-short': 'mở hàm quá nhanh (<250 ms)', 'open-long': 'mở hàm quá lâu (>600 ms)', 'face-lost': 'mất mặt', 'cleared': 'xoá do đổi chế độ/tạm dừng',
  'mode-voice-disabled': 'chế độ Nghỉ giọng tắt lệnh giọng', 'talking': 'đang nói chuyện (hàm đóng–mở liên tục)', 'mouth-unmeasurable': 'miệng không đo được',
  'too-few-frames': 'quá ít khung có cao độ', 'head-fast': 'đầu quay nhanh (>90°/s)',
};
export const HINT_VI = {
  'not-calibrated-sound': 'làm hiệu chỉnh ở bước 4–6', 'not-calibrated-mouth': 'làm bước 7 (hàm)', 'unvoiced': 'nói thành tiếng rõ, không thì thầm',
  'flat-spectrum-relative': 'nói vang hơn hoặc chuyển Nghỉ giọng', 'flat-spectrum': 'nói vang hơn hoặc chuyển Nghỉ giọng', 'unknown-d2': 'phát âm giống lúc dạy, hoặc dạy lại',
  'no-mouth': 'mở hàm rõ khi nói ah', 'pre-silence': 'ngừng ≥ 0,3 s trước khi nói', 'burst-short': 'kéo thêm chút (~0,25 s)', 'too-long': 'nói ngắn hơn',
  'stream-gap': 'thử lại', 'label-majority': 'nói dứt khoát một âm', 'posterior': 'nói dứt khoát một âm', 'lockout': 'đợi nửa giây rồi nói lại', 'locked': 'nhìn vào màn hình rồi thử lại',
  'no-face-onset': 'nhìn vào màn hình', 'voice-veto': 'im lặng khi mở–khép hàm', 'open-short': 'mở 0,25–0,6 s', 'open-long': 'mở 0,25–0,6 s', 'talking': 'ngừng nói rồi thử lại',
  'mouth-unmeasurable': 'ngồi gần, đủ sáng, nhìn thẳng', 'too-few-frames': 'nói to và rõ hơn một chút', 'head-fast': 'giữ đầu yên khi mở–khép hàm',
};
const EFFECT_VI = { 'set-A': 'đặt điểm A', 'commit-shape': 'lưu hình', 'hold': 'đã khóa', 'reanchor': 'nhả khóa, giữ yên…', 'back-to-held': 'về trạng thái khóa', undo: 'hoàn tác 1 hình', 'cancel-preview': 'huỷ hình đang vẽ',
  'noop:nothing-to-undo': 'chưa có hình', 'noop:nothing-to-redo': 'không có gì để làm lại', 'noop:no-target': 'không có nút hay canvas ở điểm này', 'noop:in-held': 'đang khóa: ee hoặc oo để nhả', 'noop:in-reanchor': 'đang nhả: giữ đầu yên',
  'cancel-armed': 'về Move', 'menu-open': 'mở menu', 'menu-close': 'đóng menu', 'history-close': 'đóng lịch sử', 'history-open': 'mở lịch sử', png: 'xuất PNG', 'tool-Move': 'công cụ Move', 'tool-Line': 'công cụ Line', 'tool-Circle': 'công cụ Circle' };

// ====================================================================================
// logging
// ====================================================================================
export const LOG = window.__h4 = {
  meta: { created: new Date().toISOString(), ua: navigator.userAgent, origin: location.origin, note: 'H4 v4 throw-away bench. Nothing is sent anywhere.' },
  constants: { fusion: C, impl: IMPL, initial: JSON.parse(JSON.stringify({ fusion: C, impl: IMPL })) },
  tuning: [],                                   // [{t, key, from, to, by}] every live change made in the tuning panel
  calibration: null, tests: {}, candidates: [], events: [],
  rejectCounts: {},                             // reason → count since the last reset of the "Lý do bị từ chối" box
  audioTrace: [],                               // bounded: [tMs, dB, floorDb, voicingScore, sfm|null, gateOpen, voiced] per 10 ms frame
  audioSec: [],                                 // bounded: one summary per second
  clutch: [],                                   // v4: every hold / reanchor / back-to-held with the offset and the first-frame jump
  perf: { camSettings: null, micSettings: null, delegate: null, clock: {}, iodRejected: 0 },
  ratings: { baseline: {}, afterT5: {}, plus60: {} },
};
export const logEvent = (type, data) => LOG.events.push(Object.assign({ t: +performance.now().toFixed(1), type }, data || {}));
const handlers = {};
export const on = (name, fn) => { (handlers[name] = handlers[name] || []).push(fn); return () => { handlers[name] = handlers[name].filter(f => f !== fn); }; };
export const emit = (name, data) => { let r = false; for (const f of (handlers[name] || []).slice()) { try { if (f(data) === true) r = true; } catch (e) { console.error(e); logEvent('handler-error', { name, msg: String(e) }); } } return r; };

// ====================================================================================
// utils
// ====================================================================================
export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const pctl = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]; };
const rmsDbRange = (f, a, b) => { let s = 0; for (let i = a; i < b; i++) s += f[i] * f[i]; return 10 * Math.log10(s / (b - a) + 1e-12); };
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
export const setSys = (t, cls) => { const e = $('sysStatus'); e.textContent = t; e.className = 'status ' + (cls || 'mut'); };
const reasonKey = r => String(r || '').split(':')[0];
const vi = r => { if (!r) return ''; const [k, ...rest] = String(r).split(':'); return (REASON_VI[k] || k) + (rest.length ? ' (' + rest.join(':') + ')' : ''); };
const viHint = r => { const k = reasonKey(r); return REASON_VI[k] ? REASON_VI[k] + (HINT_VI[k] ? ' — ' + HINT_VI[k] : '') : vi(r); };
// screen-reader status: one polite sentence per discrete event, never per frame (WCAG 4.1.3 / ARIA22). srAlert is for blocking problems only.
// A message identical to the previous one is still announced: the live region is cleared and set again on the next frame (a plain re-assignment of the same text is not announced).
let lastAnnounce = '', announceRaf = 0;
export const announce = t => {
  const e = $('srStatus'); if (!e) return;
  cancelAnimationFrame(announceRaf);
  if (t === lastAnnounce && e.textContent === t) { e.textContent = ''; announceRaf = requestAnimationFrame(() => { e.textContent = t; }); return; }
  lastAnnounce = t; e.textContent = t;
};
export const alertSr = t => { const e = $('srAlert'); if (e) e.textContent = t; };

// One Euro filter. Credit: Casiez, Roussel, Vogel, CHI 2012 (https://gery.casiez.net/1euro/). Input = angle in degrees, time in seconds, so beta is in 1/degree (see C.ONE_EURO_BETA).
class OneEuro {
  constructor(minCutoff, beta, dCutoff = 1) { this.minCutoff = minCutoff; this.beta = beta; this.dCutoff = dCutoff; this.reset(); }
  reset() { this.x = null; this.raw = null; this.dx = 0; this.t = null; }
  static alpha(cutoff, dt) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  filter(v, t) {
    if (this.x === null) { this.x = v; this.raw = v; this.t = t; return v; }
    const dt = Math.max(1e-3, t - this.t); this.t = t;
    const d = (v - this.raw) / dt; this.raw = v;
    this.dx += OneEuro.alpha(this.dCutoff, dt) * (d - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += OneEuro.alpha(cutoff, dt) * (v - this.x);
    return this.x;
  }
}
const fYaw = new OneEuro(C.ONE_EURO_MIN_CUTOFF_HZ, C.ONE_EURO_BETA), fPitch = new OneEuro(C.ONE_EURO_MIN_CUTOFF_HZ, C.ONE_EURO_BETA);

// ====================================================================================
// shared state
// ====================================================================================
export const S = {
  mediaOn: false, starting: false, mode: 'voice', restReason: null /* null|manual|turn|face-lost */, recentering: null,
  clutch: null,               // v4: null (Tracking) | { kind:'Held', x, y, t0, src } | { kind:'Reanchor', x, y, t0, minT, buf, progress, why, held }
  off: { yaw: 0, pitch: 0 },  // v4: mapping offset in degrees (absolute mapping on yawRel − off.yaw); the safety zone always uses yawRel/pitchRel (no offset)
  lastCmdWall: -1e9, magnetOnTargets: true, meterOn: false,
  faceSeen: false,            // start-up grace: FACE_LOST_* are not counted until the first valid face frame after media start
  mediaT0: 0,
  cal: { center: null, yawSign: -1, pitchSign: 1, floorDb: null, gateOpenDb: null, model: null, baseline: null, amp: null, mouth: null, mouthReport: null,
         soundReady: false, mouthReady: false, poseReady: false, rangeReady: false, burstsMouth: [] },
};
// Commands stay disabled until audio + head (centre and range/sign) + jaw/mouth calibration are all done.
export const calibrated = () => S.cal.soundReady && S.cal.poseReady && S.cal.rangeReady && S.cal.mouthReady;
export const calibrationMissing = () => [!S.cal.soundReady && 'âm', !(S.cal.poseReady && S.cal.rangeReady) && 'đầu', !S.cal.mouthReady && 'hàm'].filter(Boolean);
export const P = { x: STAGE.W / 2, y: STAGE.H / 2, fx: STAGE.W / 2, fy: STAGE.H / 2, tx: STAGE.W / 2, ty: STAGE.H / 2, leashOn: false,
  rawX: STAGE.W / 2, rawY: STAGE.H / 2, tgt: null,
  yawRel: 0, pitchRel: 0, yawRaw: null, pitchRaw: null, fyaw: 0, fpitch: 0, jaw: 0, stretch: 0, pucker: 0, valid: false, lastValidWall: -1e9, lastSampleT: -1e9,
  outside: false, outsideSince: null, stable: [], inferMs: 0, headSpeed: 0, prevPose: null, luma: null, mouth: { cls: null, conf: 0, s: -1, open: false, talking: false, why: null },
  offNow: { yaw: 0, pitch: 0, ratio: 0 }, pendingJump: null };
let uiEpoch = 0; export const bumpEpoch = () => { uiEpoch++; };
export const PERF = { on: false, t0: 0, camT: [], infer: [], stalls: [], audioBins: [], camBins: [], audioGaps: 0, errors: 0, captureProxyMs: [],
  rate: { camN: 0, audioN: 0, cam: 0, audio: 0, last: 0 } };
const hist = [];                           // face/pointer history (~1.5 s)
export const histRef = () => hist;
export const LVL = [];                     // raw dB history for the graph
export const FLR = [];                     // floor dB history for the graph (same length/phase as LVL)
// audio state. SEG = the shared segmenter (voicing.js); A.ctx = context captured at the start of the running burst (latch, lock reason).
const SEG = createSegmenter(C, IMPL);
const A = { gateOpen: false, voicedNow: false, hopN: 0, prevEndN: null, liveWall: -1e9, offMin: Infinity, offPrev: Infinity, offWinStart: 0, micLatencyMs: 0, db: -120, ctx: null, cls: null,
  floor: IMPL.FLOOR_INITIAL_DB, floorT0: 0, yin: { open: 0, hold: 0, show: 0, lag: 0 }, sfm: null, secStats: null, lastWall: 0,
  v5: [], candLabel: -1, candN: 0, liveLabel: -1, livePost: [0, 0, 0], liveD2: [0, 0, 0], liveT: -1e9, result: null };
const RAW = { buf: new Float32Array(IMPL.RAW_RING_SAMPLES), n: 0, chunkStart: 0, win: new Float32Array(C.YIN_WIN_SAMPLES) };
const YIN = createYin(C.YIN_WIN_SAMPLES, C.YIN_LAG_MIN, C.YIN_LAG_MAX);
const FLAT = createFlatness(VJ.FL, 512, VJ.SR);
const REJ = LOG.rejectCounts;
const pending = [];
const J = { state: 'idle', tOnset: 0, latch: null, closeT: 0, vetoed: false, lockSeen: null, progress: 0, vetoFlashUntil: 0, rec: null, noted: false, epoch: 0 };
const HUD = { voicedT: [], cmdT: [], start: performance.now() };
const marker = { x: 0, y: 0, until: null, on: false };
const MOUTH = createMouthState(C);
let candId = 0;

// ====================================================================================
// pointer / history
// ====================================================================================
// Absolute mapping on the offset-corrected angle: x = mapX(yawRel − off.yaw). The safety zone (outside / rest) always uses yawRel and pitchRel WITHOUT the offset (cd: two separate centres).
const mapX = yaw => clamp((yaw / (2 * C.YAW_RANGE_DEG) + 0.5) * STAGE.W, 0, STAGE.W);
const mapY = pitch => clamp((C.PITCH_UP_DEG - pitch) / (C.PITCH_UP_DEG + C.PITCH_DOWN_DEG) * STAGE.H, 0, STAGE.H);
const invMapX = x => (x / STAGE.W - 0.5) * 2 * C.YAW_RANGE_DEG;
const invMapY = y => C.PITCH_UP_DEG - y / STAGE.H * (C.PITCH_UP_DEG + C.PITCH_DOWN_DEG);
export let targets = [], blockers = [];
// ---- v3 layout helpers: the canvas fills the viewport, floating panels (.fl) and the drawer sit on top of it ----
export const DRAWER = { open: false, tab: 'tests' };
// left edge of the drawer in viewport px (STAGE.W when it is closed). Uses layout width, not the animated rect.
export const drawerLeft = () => DRAWER.open ? STAGE.W - 12 - $('drawer').offsetWidth : STAGE.W;
// rectangles of visible floating UI (toolbar, ctl, listen, strip, hud, banner, calibration cards, history panel, open drawer), in viewport px
export function floatingRects() {
  const out = [];
  document.querySelectorAll('.fl').forEach(el => {
    if (el.hidden || el.id === 'drawer') return;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || getComputedStyle(el).visibility === 'hidden') return;
    // the banner changes height with its cue size: always reserve its tallest normal height
    out.push({ id: el.id, x0: r.left, y0: el.id === 'banner' ? Math.min(r.top, STAGE.H - 12 - 150) : r.top, x1: r.right, y1: r.bottom });
  });
  if (DRAWER.open) out.push({ id: 'drawer', x0: drawerLeft(), y0: 0, x1: STAGE.W, y1: STAGE.H });
  return out;
}
// visible canvas area for placing test targets: below the toolbar, left of the drawer
export function freeBox() {
  const tb = $('toolbar').getBoundingClientRect(), m = 20;
  return { x0: m, x1: Math.max(m + 200, drawerLeft() - m), y0: tb.bottom + 24, y1: STAGE.H - m };
}
// Pointer targets. cd: "mọi mục tiêu nền vô hiệu khi có overlay": with the menu open only its tiles can be hit, with the history panel open only its controls.
export function refreshTargets() {
  const out = [], dl = drawerLeft();
  const add = el => { if (el.disabled) return; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.left + r.width / 2 < dl) out.push({ id: el.dataset.id, x: r.left, y: r.top, w: r.width, h: r.height, el }); };
  const scopes = D.menuOpen ? ['#menu'] : D.histOpen ? ['#history'] : ['#toolbar', '#historyStrip'];
  for (const sc of scopes) document.querySelectorAll(sc + ' [data-id]').forEach(add);
  targets = out; blockers = floatingRects();
}
function hitTest(x, y) {
  for (const t of targets) if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) return t;
  return null;
}
// a point under a floating panel is not a canvas point: a command there has no target
const hitId = (x, y) => { const t = hitTest(x, y); if (t) return t.id; for (const b of blockers) if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return null; return 'canvas'; };
function histAt(t, maxDt = IMPL.HISTORY_MATCH_MAX_DT_MS) {
  let best = null, bd = Infinity;
  for (const s of hist) { const d = Math.abs(s.t - t); if (d < bd) { bd = d; best = s; } }
  return best && bd <= maxDt ? best : null;
}
const latchAt = tOnset => { const s = histAt(tOnset - C.LATCH_BACK_MS); return s && s.valid ? s : null; };
function poseFromMatrix(m) {
  const colMajor = Math.abs(m[12]) + Math.abs(m[13]) + Math.abs(m[14]) > 1e-4;   // translation in last column (col-major) or bottom row is 0 (row-major)
  let fx, fy, fz;
  if (colMajor) { fx = m[8]; fy = m[9]; fz = m[10]; } else { fx = m[2]; fy = m[6]; fz = m[10]; }
  const n = Math.hypot(fx, fy, fz) || 1; fx /= n; fy /= n; fz /= n;
  return { yaw: Math.atan2(fx, fz) * 180 / Math.PI, pitch: Math.atan2(fy, Math.hypot(fx, fz)) * 180 / Math.PI, colMajor };
}
// A new centre also clears the clutch offset: the cursor goes back to the screen centre (v3 behaviour for recentre, rest-return, calibration).
export function setCenter(yaw, pitch, how, extra) {
  S.cal.center = { yaw, pitch, how }; S.off = { yaw: 0, pitch: 0 }; P.pendingJump = null; fYaw.reset(); fPitch.reset(); P.leashOn = false; bumpEpoch(); logEvent('center', Object.assign({ yaw, pitch, how }, extra || {}));
}
// luma of the camera picture (32×24, twice a second), for the "Tối quá" hint of the mouth detector (km T5)
const lumaCv = document.createElement('canvas'); lumaCv.width = 32; lumaCv.height = 24;
const lumaCtx = lumaCv.getContext('2d', { willReadFrequently: true }); let lumaT = 0;
function sampleLuma(wall) {
  if (wall - lumaT < IMPL.LUMA_EVERY_MS || !video || video.readyState < 2) return; lumaT = wall;
  try { lumaCtx.drawImage(video, 0, 0, 32, 24); const d = lumaCtx.getImageData(0, 0, 32, 24).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; P.luma = s / (d.length / 4); }
  catch (e) { P.luma = null; }
}
// km T5 quality gate: when it fails the mouth is "not measurable" and we say why instead of guessing
function mouthQuality(s) {
  if (s.iod < C.MOUTH_MIN_IOD_PX) return { ok: false, why: 'Mặt quá nhỏ, ngồi gần hơn' };
  if (Math.abs(s.yawRel) > C.MOUTH_YAW_PITCH_MAX_DEG || Math.abs(s.pitchRel) > C.MOUTH_YAW_PITCH_MAX_DEG) return { ok: false, why: 'Quay đầu quá nhiều, miệng không đo được' };
  if (P.luma != null && P.luma < C.LUMA_MIN) return { ok: false, why: 'Tối quá, bật đèn' };
  if (P.luma != null && P.luma > C.LUMA_MAX) return { ok: false, why: 'Sáng chói, giảm ánh sáng' };
  return { ok: true, why: null };
}

function onDetection(res, tCap, wall, inferMs) {
  const s = { t: tCap, wall, valid: false, epoch: uiEpoch, jaw: 0, stretch: 0, pucker: 0, yawRaw: null, pitchRaw: null, yawRel: P.yawRel, pitchRel: P.pitchRel,
              rawX: P.rawX, rawY: P.rawY, tx: P.tx, ty: P.ty, fx: P.fx, fy: P.fy, x: P.x, y: P.y, tgt: P.tgt, iod: null,
              mf: null, mcls: null, mconf: 0, mscore: -1, mopen: false, talking: false, mq: { ok: true, why: null } };
  const mat = res && res.facialTransformationMatrixes && res.facialTransformationMatrixes[0];
  const cats = res && res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories;
  const lms = res && res.faceLandmarks && res.faceLandmarks[0];
  let mfr = null;
  if (lms && lms.length && mat && cats) {
    // face validity: landmarks 33 and 263 are the outer eye corners; a small distance in px means a face far away (passer-by)
    const vw = (video && video.videoWidth) || IMPL.CAMERA.width, vh = (video && video.videoHeight) || IMPL.CAMERA.height;
    s.iod = lms.length > 263 ? Math.hypot((lms[33].x - lms[263].x) * vw, (lms[33].y - lms[263].y) * vh) : 0;
    if (s.iod < C.MIN_IOD_PX) { LOG.perf.iodRejected++; }
    else {
      const pose = poseFromMatrix(mat.data || mat);
      let sl = 0, sr = 0;
      for (const c of cats) { const n = c.categoryName; if (n === 'jawOpen') s.jaw = c.score; else if (n === 'mouthStretchLeft') sl = c.score; else if (n === 'mouthStretchRight') sr = c.score; else if (n === 'mouthPucker') s.pucker = c.score; }
      s.stretch = (sl + sr) / 2; s.yawRaw = pose.yaw; s.pitchRaw = pose.pitch;
      s.valid = Number.isFinite(pose.yaw) && Number.isFinite(pose.pitch);
      mfr = mouthFeatures(lms, vw, vh, cats); if (mfr && mfr.missing.length && !LOG.perf.mouthMissing) { LOG.perf.mouthMissing = mfr.missing.slice(); logEvent('mouth-blendshape-missing', { names: mfr.missing }); }
    }
  }
  P.inferMs = inferMs;
  if (s.valid) {
    if (!S.faceSeen) { S.faceSeen = true; logEvent('first-face', { afterMediaStartMs: +(wall - S.mediaT0).toFixed(0) }); }
    if (!S.cal.center) setCenter(s.yawRaw, s.pitchRaw, 'auto-first-sample');
    s.yawRel = S.cal.yawSign * (s.yawRaw - S.cal.center.yaw); s.pitchRel = S.cal.pitchSign * (s.pitchRaw - S.cal.center.pitch);
    if (P.prevPose && tCap > P.prevPose.t) { const v = Math.hypot(s.yawRaw - P.prevPose.yaw, s.pitchRaw - P.prevPose.pitch) / ((tCap - P.prevPose.t) / 1000); P.headSpeed += 0.5 * (v - P.headSpeed); }
    P.prevPose = { t: tCap, yaw: s.yawRaw, pitch: s.pitchRaw };
    P.lastValidWall = wall; P.yawRaw = s.yawRaw; P.pitchRaw = s.pitchRaw; P.jaw = s.jaw; P.stretch = s.stretch; P.pucker = s.pucker;
    P.outside = Math.abs(s.yawRel) > C.TURN_LOCK_DEG || s.pitchRel < -C.TURN_LOCK_DEG;
    // filter angles always (the Held ghost needs them); the cursor moves only when nothing freezes it
    const t = tCap / 1000;
    fYaw.minCutoff = fPitch.minCutoff = C.ONE_EURO_MIN_CUTOFF_HZ; fYaw.beta = fPitch.beta = C.ONE_EURO_BETA;   // live tuning
    const fy = fYaw.filter(s.yawRel, t), fp = fPitch.filter(s.pitchRel, t); P.fyaw = fy; P.fpitch = fp;
    const frozen = !!S.restReason || !!S.recentering || !!S.clutch;
    if (!frozen) {
      // First free sample after a release: the filters were just reset, so fy/fp ARE the first post-release filtered pose. Choose the offset so that this pose maps exactly onto the held point (no jump, no magnet).
      const jumping = P.pendingJump;
      if (jumping) S.off = { yaw: fy - invMapX(jumping.x), pitch: fp - invMapY(jumping.y) };
      const ey = fy - S.off.yaw, ep = fp - S.off.pitch;
      s.rawX = mapX(s.yawRel - S.off.yaw); s.rawY = mapY(s.pitchRel - S.off.pitch); s.tx = mapX(ey); s.ty = mapY(ep);
      // leash / dead-band: the displayed pointer stays put while the filtered target is within LEASH_PX, then follows keeping that distance.
      // Credit: idea of a "leash distance" from the TODO comment in Tracky Mouse core/src/tracky-mouse.js (https://github.com/1j01/tracky-mouse, MIT licence);
      // the yaw/pitch range scaling follows its headTiltYawRange / headTiltPitchRange idea (angle range → screen), re-implemented in mapX/mapY. No code copied.
      if (!P.leashOn) { P.fx = s.tx; P.fy = s.ty; P.leashOn = true; }
      else { const d = dist(s.tx, s.ty, P.fx, P.fy); if (d > C.LEASH_PX) { const k = (d - C.LEASH_PX) / d; P.fx += (s.tx - P.fx) * k; P.fy += (s.ty - P.fy) * k; } }
      s.fx = P.fx; s.fy = P.fy;
      let x = s.fx, y = s.fy; refreshTargetsIfStale();
      const mag = clamp(C.MAGNET_PX, 0, 24);         // never above 24 CSS px
      if (S.magnetOnTargets && mag > 0 && !jumping) { const h = hitTest(x, y); if (h && dist(x, y, h.x + h.w / 2, h.y + h.h / 2) <= mag) { x = h.x + h.w / 2; y = h.y + h.h / 2; } }   // no magnet on the release frame (it would snap to a button centre near the anchor)
      s.x = x; s.y = y; s.tgt = hitId(x, y);
      P.rawX = s.rawX; P.rawY = s.rawY; P.tx = s.tx; P.ty = s.ty; P.x = x; P.y = y; P.tgt = s.tgt;
      if (jumping) {   // how far did the cursor move from the held point? (owner test: ≤ 1 px)
        P.pendingJump = null; const jp = dist(x, y, jumping.x, jumping.y), e = LOG.clutch[jumping.idx];
        if (e) { e.firstFrameJumpPx = +jp.toFixed(3); e.offEstimate = e.off; e.off = { yaw: +S.off.yaw.toFixed(2), pitch: +S.off.pitch.toFixed(2) }; e.offOverLimit = Math.abs(S.off.yaw) > C.OFF_MAX_YAW_DEG || Math.abs(S.off.pitch) > C.OFF_MAX_PITCH_DEG; }
        emit('clutch', { kind: 'first-frame', jumpPx: jp });
      }
    }
    P.yawRel = s.yawRel; P.pitchRel = s.pitchRel;
    // personal mouth classifier + temporal logic (km)
    s.mq = mouthQuality(s); P.mouth.why = s.mq.ok ? null : s.mq.why; s.mf = mfr ? mfr.x : null;
    if (s.mf && S.cal.mouth) {
      const r = classifyMouth(S.cal.mouth, s.mf), st = MOUTH.step(tCap, r.s, !s.mq.ok || P.headSpeed > C.HEAD_SPEED_MAX_DPS);
      s.mcls = r.cls; s.mconf = r.conf; s.mscore = r.s; s.mopen = st.open; s.talking = st.talking;
      Object.assign(P.mouth, { cls: r.cls, conf: r.conf, s: st.score, open: st.open, talking: st.talking });
      if (st.event === 'open') { emit('mouthopen', { t: tCap, onsetT: st.onsetT }); logEvent('mouth-open', { onsetT: +st.onsetT.toFixed(0), headDps: +P.headSpeed.toFixed(0) }); }
    } else { P.mouth.cls = null; P.mouth.open = false; }
    if (S.clutch) clutchSample(s, fy, fp);
    if (S.recentering) recenterSample(s);
    else if (S.restReason && S.restReason !== 'manual') restExitSample(s);
  } else {
    P.stable.length = 0; P.prevPose = null; MOUTH.reset(); P.mouth.cls = null; P.mouth.open = false;
    if (S.recentering) S.recentering.buf.length = 0;
    if (S.clutch && S.clutch.kind === 'Reanchor') { S.clutch.buf.length = 0; S.clutch.progress = 0; S.clutch.why = 'chưa thấy mặt'; }   // cd: losing the face clears the stability window, keeps the anchor
  }
  P.lastSampleT = tCap;
  hist.push(s); while (hist.length && hist[0].t < tCap - 1500) hist.shift();
  emit('face', s);
  if (s.valid && S.mode === 'rest') jawStep(s, wall);
  resolvePending(wall);
}
let lastTargetsRefresh = 0;
function refreshTargetsIfStale() { const n = performance.now(); if (n - lastTargetsRefresh > 400) { lastTargetsRefresh = n; refreshTargets(); } }

// ---------- clutch: Tracking → Held → Reanchor → Tracking (cd state machine; owner decision 2) ----------
// Held: the cursor is frozen at the latched point, the preview (A→B) stays, the head is free. Offset-if-released-now is computed for the ghost needle and the 12° warning.
// Reanchor: wait for a stable pose with the mouth closed and no voice, then release. The offset is set on the FIRST free frame after the release: off = (first post-release filtered pose) − invMap(anchor),
// so that frame maps exactly onto the held point (no jump). At release only an estimate from the newest sample is stored (used for the limit check and as a fallback).
// Idea credit: Tracky Mouse "resume re-anchors the pointer" (updatePaused → mouseNeedsInitPos) and Project Gameface keeping prev_x/prev_y while skipping the first loops
// (https://github.com/1j01/tracky-mouse and https://github.com/google/project-gameface, MIT / Apache-2.0 licences), re-implemented as an offset on an absolute mapping (cc/kc findings). No code copied.
function clutchSample(s, fy, fp) {
  const k = S.clutch, oy = fy - invMapX(k.x), op = fp - invMapY(k.y);
  P.offNow = { yaw: oy, pitch: op, ratio: Math.max(Math.abs(oy) / C.OFF_MAX_YAW_DEG, Math.abs(op) / C.OFF_MAX_PITCH_DEG) };
  if (k.kind !== 'Reanchor') return;
  const reset = why => { k.buf = []; k.progress = 0; k.why = why; };
  if (!s.valid || P.outside) return reset(s.valid ? 'đầu ngoài vùng làm việc' : 'chưa thấy mặt');
  if (s.t < k.minT) { k.why = 'chờ hết tiếng nói'; return; }
  if (A.voicedNow || SEG.running) return reset('đang có tiếng, im lặng một chút');
  const jawOpen = S.cal.baseline && S.cal.amp && s.jaw > S.cal.baseline.jaw + C.REST_RESET_FRACTION * S.cal.amp.jaw;
  if (s.mopen || jawOpen) return reset('khép miệng');
  k.buf.push(s); while (k.buf.length > 1 && s.t - k.buf[0].t > C.REANCHOR_STABLE_MS + 150) k.buf.shift();
  if (rangeOf(k.buf.map(q => q.yawRel)) > C.REANCHOR_SWING_DEG || rangeOf(k.buf.map(q => q.pitchRel)) > C.REANCHOR_SWING_DEG) { k.buf = [s]; k.progress = 0; k.why = 'giữ đầu yên'; return; }
  k.progress = clamp((s.t - k.buf[0].t) / C.REANCHOR_STABLE_MS, 0, 1); k.why = 'giữ đầu yên';
  if (k.progress < 1 || k.buf.length < C.REANCHOR_MIN_SAMPLES) return;
  const yaw = s.yawRel, pitch = s.pitchRel, off = { yaw: yaw - invMapX(k.x), pitch: pitch - invMapY(k.y) };   // ESTIMATE from the newest sample (the stability window above only decides WHEN to release); the exact offset is fixed on the first free frame, see onDetection
  if (Math.abs(off.yaw) > C.OFF_MAX_YAW_DEG || Math.abs(off.pitch) > C.OFF_MAX_PITCH_DEG) { k.buf = [s]; k.progress = 0; k.why = 'đầu quá xa điểm khóa, quay gần lại'; return; }   // never jump: wait instead
  S.off = off; fYaw.reset(); fPitch.reset(); P.leashOn = true; P.x = P.fx = P.tx = k.x; P.y = P.fy = P.ty = k.y; P.offNow = { yaw: 0, pitch: 0, ratio: 0 };
  LOG.clutch.push({ t: +performance.now().toFixed(1), kind: 'reanchor', x: +k.x.toFixed(1), y: +k.y.toFixed(1), off: { yaw: +off.yaw.toFixed(2), pitch: +off.pitch.toFixed(2) }, waitMs: +(performance.now() - k.t0).toFixed(0), src: k.src });
  P.pendingJump = { x: k.x, y: k.y, idx: LOG.clutch.length - 1 };
  S.clutch = null; bumpEpoch(); logEvent('clutch-release', { off }); announce('Đã nhả khóa. Con trỏ tiếp tục từ điểm đã khóa.'); emit('clutch', { kind: 'reanchor', x: k.x, y: k.y, off });
}
export function holdAt(x, y, src) {
  if (S.clutch || S.restReason || S.recentering) return 'noop:clutch-busy';
  P.pendingJump = null;
  S.clutch = { kind: 'Held', x, y, t0: performance.now(), src };
  P.x = P.fx = P.tx = x; P.y = P.fy = P.ty = y; P.tgt = hitId(x, y); P.offNow = { yaw: 0, pitch: 0, ratio: 0 };
  bumpEpoch(); LOG.clutch.push({ t: +performance.now().toFixed(1), kind: 'hold', x: +x.toFixed(1), y: +y.toFixed(1), src, off: { yaw: +S.off.yaw.toFixed(2), pitch: +S.off.pitch.toFixed(2) }, phase: D.phase });
  logEvent('clutch-hold', { x, y, src }); announce('Đã khóa con trỏ. Nói ee hoặc oo để nhả.'); emit('clutch', { kind: 'hold', x, y }); return 'hold';
}
export function startReanchor(src, tOffset) {
  const k = S.clutch; if (!k || k.kind !== 'Held') return 'noop:not-held';
  S.clutch = { kind: 'Reanchor', x: k.x, y: k.y, t0: performance.now(), minT: (tOffset || 0) + 100, buf: [], progress: 0, why: 'giữ đầu yên', held: k, src };
  bumpEpoch(); LOG.clutch.push({ t: +performance.now().toFixed(1), kind: 'reanchor-start', src }); announce('Giữ đầu yên để nhả khóa.'); emit('clutch', { kind: 'reanchor-start' }); return 'reanchor';
}
export function backToHeld(why) {
  const k = S.clutch; if (!k || k.kind !== 'Reanchor') return 'noop:not-reanchor';
  S.clutch = k.held; bumpEpoch(); LOG.clutch.push({ t: +performance.now().toFixed(1), kind: 'back-to-held', why }); announce('Vẫn đang khóa.'); emit('clutch', { kind: 'back-to-held', why }); return 'back-to-held';
}
// Public reset for the test harness (and any caller that must not leave the cursor frozen): drops a leftover Held / Reanchor without announcing a release.
// Returns true when something was cleared. The filters are reset and the leash re-seeds, so the next frame follows the head.
export function clearClutch(why) {
  P.pendingJump = null;
  const k = S.clutch; if (!k) return false;
  S.clutch = null; fYaw.reset(); fPitch.reset(); P.leashOn = false; bumpEpoch();
  LOG.clutch.push({ t: +performance.now().toFixed(1), kind: 'cleared', why: why || 'external', from: k.kind }); logEvent('clutch-clear', { why: why || 'external', from: k.kind }); emit('clutch', { kind: 'cleared', why });
  return true;
}
// native Khoá/Nhả button and F9: uses the last displayed pointer position (cd); never a head-pointer target
export function lockButton() {
  const k = S.clutch;
  if (k && k.kind === 'Held') return startReanchor('button', 0);
  if (k) return 'noop:reanchoring';
  if (!S.mediaOn || S.restReason || S.recentering || D.menuOpen || D.histOpen || !S.faceSeen || performance.now() - P.lastValidWall > 1000) return 'noop:lock-unavailable';
  return holdAt(P.x, P.y, 'button');
}

// ---------- rest / recentre ----------
export function enterRest(reason) {
  if (S.restReason) return;
  S.restReason = reason; S.recentering = null; S.clutch = null; P.pendingJump = null; P.stable.length = 0; clearCandidates('cleared');
  D.A = null; D.tool = 'Move'; D.phase = 'Move'; closeMenu(true); closeHistory('rest', true); redrawInk(); bumpEpoch();
  logEvent('rest-enter', { reason }); announce(reason === 'manual' ? 'Tạm dừng.' : 'Nghỉ: ' + (reason === 'turn' ? 'đầu quay ra ngoài vùng' : 'mất mặt')); emit('rest', { on: true, reason });
}
export function exitRest(how) { if (!S.restReason) return; const r = S.restReason; S.restReason = null; P.stable.length = 0; P.outsideSince = null; clearCandidates('cleared'); bumpEpoch(); logEvent('rest-exit', { reason: r, how }); announce('Hết nghỉ.'); emit('rest', { on: false, reason: r }); }
function rangeOf(a) { let mn = Infinity, mx = -Infinity; for (const v of a) { if (v < mn) mn = v; if (v > mx) mx = v; } return mx - mn; }
function restExitSample(s) {
  P.stable.push(s); while (P.stable.length && s.t - P.stable[0].t > C.RECENTER_HOLD_MS + 100) P.stable.shift();
  if (rangeOf(P.stable.map(q => q.yawRaw)) > IMPL.STABLE_RANGE_DEG || rangeOf(P.stable.map(q => q.pitchRaw)) > IMPL.STABLE_RANGE_DEG) { P.stable = [s]; return; }
  P.restProgress = clamp((s.t - P.stable[0].t) / C.RECENTER_HOLD_MS, 0, 1);
  // face-lost rest = posture may have changed, so the old zone check cannot apply; turn-away rest requires being back inside the zone
  if (s.t - P.stable[0].t >= C.RECENTER_HOLD_MS && (S.restReason === 'face-lost' || !P.outside)) {
    const ny = median(P.stable.map(q => q.yawRaw)), np = median(P.stable.map(q => q.pitchRaw)), old = S.cal.center;
    // log how far the posture drifted while resting (v1 log: pitch centre moved −5.95° across one face-lost rest)
    setCenter(ny, np, 'rest-return', { restReason: S.restReason, driftYawDeg: +(ny - old.yaw).toFixed(2), driftPitchDeg: +(np - old.pitch).toFixed(2) });
    exitRest('stable-return');
  }
}
export function recenter() {
  if (!S.mediaOn) return; S.clutch = null; P.pendingJump = null; S.recentering = { t0: performance.now(), buf: [] }; clearCandidates('cleared'); bumpEpoch(); logEvent('recenter-start');
}
function recenterSample(s) {
  const r = S.recentering; r.buf.push(s);
  if (rangeOf(r.buf.map(q => q.yawRaw)) > IMPL.STABLE_RANGE_DEG || rangeOf(r.buf.map(q => q.pitchRaw)) > IMPL.STABLE_RANGE_DEG) { r.buf = [s]; }
  r.progress = clamp((s.t - r.buf[0].t) / C.RECENTER_HOLD_MS, 0, 1);
  if (s.t - r.buf[0].t >= C.RECENTER_HOLD_MS) { setCenter(median(r.buf.map(q => q.yawRaw)), median(r.buf.map(q => q.pitchRaw)), 'recenter'); S.recentering = null; }
}
function zoneUpdate(wall) {
  if (!S.mediaOn) return;
  if (!S.faceSeen) { P.outsideSince = null; return; }   // start-up grace: nothing is counted before the first valid face frame
  const k = S.clutch;
  if (k && k.kind === 'Reanchor' && wall - k.t0 > C.REANCHOR_TIMEOUT_MS) { backToHeld('timeout'); return; }
  if (k) { P.outsideSince = null; return; }             // cd: while Held / Reanchor, losing the face or turning away never enters Rest and never cancels A
  if (!S.restReason) {
    if (wall - P.lastValidWall > C.FACE_LOST_REST_MS) enterRest('face-lost');
    else if (P.outside) { if (P.outsideSince == null) P.outsideSince = wall; else if (wall - P.outsideSince >= C.TURN_REST_HOLD_MS) enterRest('turn'); }
    else P.outsideSince = null;
  }
}
export function lockReason() {
  if (!S.mediaOn) return 'no-media';
  if (S.restReason) return 'rest-' + S.restReason;
  if (S.recentering) return 'recentering';
  if (!calibrated()) return 'not-calibrated';
  if (!S.faceSeen) return 'waiting-face';
  if (performance.now() - P.lastValidWall > C.FACE_LOST_LOCK_MS) return 'face-lost';
  if (P.outside) return 'outside-zone';
  return null;
}

// ====================================================================================
// candidates: logging, clearing, command emission, "what I heard" ticker (ga)
// ====================================================================================
export const TICKER = [];                     // newest first: { t, ok, text, hint }
export function pushTicker(ok, text, hint) { TICKER.unshift({ t: performance.now(), ok, text, hint: hint || '' }); if (TICKER.length > 6) TICKER.length = 6; }
function newRec(src, tOnset) { return { id: ++candId, src, mode: S.mode, tOnset: +tOnset.toFixed(1), decision: null, reason: null }; }
function finishRec(rec, wall, accept, reason) {
  rec.decision = accept ? 'accept' : 'reject'; rec.reason = accept ? null : reason; rec.tDecision = +wall.toFixed(1);
  if (LOG.candidates.length < IMPL.LOG_CANDIDATES_MAX) LOG.candidates.push(rec);
  marker.until = wall + C.LATCH_SHOW_AFTER_DECISION_MS;
  if (!accept) {
    const key = reasonKey(reason); REJ[key] = (REJ[key] || 0) + 1;
    const lab = rec.label && rec.label !== 'jaw' ? rec.label : null, who = lab || (rec.src === 'jaw' ? 'hàm' : 'tiếng');
    pushTicker(false, `✗ ${who}${rec.conf != null ? ' ' + Math.round(rec.conf * 100) + '%' : ''} · ${REASON_VI[key] || key}`, HINT_VI[key] || '');
    A.result = { until: wall + C.RESULT_HOLD_MS, ok: false, label: lab, text: REASON_VI[key] || key };
    if (lab || rec.src === 'jaw') announce('Không nhận ' + who + ': ' + (REASON_VI[key] || key));
  }
  emit('candidate', rec);
}
export function clearCandidates(reason) {
  const wall = performance.now();
  for (const p of pending.splice(0)) finishRec(p.rec, wall, false, reason);
  A.ctx = null; J.state = 'idle'; marker.on = false;
}
function showMarker(latch) { if (latch) { marker.x = latch.x; marker.y = latch.y; marker.until = null; marker.on = true; } }

function shiftMetrics(tOnset, tEnd, latch) {
  const win = hist.filter(s => s.valid && s.t >= tOnset - C.LATCH_BACK_MS && s.t <= tEnd);
  let rawShift = 0; for (const s of win) rawShift = Math.max(rawShift, dist(s.rawX, s.rawY, latch.rawX, latch.rawY));
  const aim = hist.filter(s => s.valid && s.t >= tOnset - 500 && s.t <= tOnset - 200);
  let aimToCommit = null;
  if (aim.length >= 2) aimToCommit = dist(median(aim.map(s => s.x)), median(aim.map(s => s.y)), latch.x, latch.y);
  return { rawShiftPx: +rawShift.toFixed(1), aimToCommitPx: aimToCommit == null ? null : +aimToCommit.toFixed(1) };
}
export const trace = { keep: false };
// Command vocabulary (owner decision 1): ah = confirm / do it here, ee = lock / release, oo = cancel / undo. The silent mouth gesture counts as `confirm` (rec.src === 'jaw').
function accept(rec, p, wall) {
  const L = p.latch;
  Object.assign(rec, { latch: { t: +L.t.toFixed(1), x: +L.x.toFixed(1), y: +L.y.toFixed(1), rawX: +L.rawX.toFixed(1), rawY: +L.rawY.toFixed(1), tgt: L.tgt },
    commitPos: { x: +P.x.toFixed(1), y: +P.y.toFixed(1), rawX: +P.rawX.toFixed(1), rawY: +P.rawY.toFixed(1) }, tCommit: +wall.toFixed(1),
    latencyAfterOffsetMs: +(wall - p.tOffset).toFixed(1) });
  Object.assign(rec, shiftMetrics(p.tOnset, p.tOffset, L));
  if (trace.keep) rec.trace = hist.filter(s => s.t >= p.tOnset - 600 && s.t <= p.tOnset + 400).map(s => [Math.round(s.t), +s.x.toFixed(1), +s.y.toFixed(1), +s.rawX.toFixed(1), +s.rawY.toFixed(1), s.valid ? 1 : 0]);
  S.lastCmdWall = wall; HUD.cmdT.push(wall);
  if (S.meterOn) METER[S.mode].cmds++;
  rec.cmd = rec.label === 'ee' ? 'clutch' : rec.label === 'oo' ? 'cancel' : 'confirm';
  finishRec(rec, wall, true);
  const consumed = emit('command', rec);
  rec.consumed = consumed;
  rec.effect = consumed ? 'consumed-by-test' : route(rec);
  const who = rec.src === 'jaw' ? 'hàm câm' : rec.label, ef = EFFECT_VI[rec.effect] || rec.effect;
  pushTicker(true, `✓ ${who}${rec.conf != null ? ' ' + Math.round(rec.conf * 100) + '%' : ''} → ${consumed ? 'ghi nhận (bài thử)' : ef}`, '');
  A.result = { until: wall + C.RESULT_HOLD_MS, ok: true, label: rec.src === 'jaw' ? null : rec.label, text: ef };
  if (!consumed) announce(String(rec.effect).startsWith('noop') ? 'Không có tác dụng: ' + rec.effect.slice(5) : ef.charAt(0).toUpperCase() + ef.slice(1));
  emit('afterCommand', rec);
}
export const METER = { voice: { activeMs: 0, voicedMs: 0, cmds: 0 }, rest: { activeMs: 0, voicedMs: 0, cmds: 0 } };

// ====================================================================================
// audio: mic, segmentation (voicing.js), bursts, voice candidates
// ====================================================================================
let actx = null, analyser = null, node = null, framer = null, camStream = null, video = null, lm = null, vfMeta = null, trackList = [], gen = 0;
export const floorDb = () => SEG.noise.floor;
export const gateOpenDb = () => SEG.noise.floor + C.ENERGY_OPEN_DB;
export const noiseInfo = () => Object.assign({ floor: SEG.noise.floor, ring: SEG.noise.size }, SEG.noise.sfmBase());
// Seed the floor from the calibration silence (p70 of raw-PCM dB over C.FLOOR_SEED_MS).
export function seedFloor(db) {
  SEG.noise.seed(db); A.floor = SEG.noise.floor; S.cal.floorDb = db; S.cal.gateOpenDb = gateOpenDb();
  logEvent('floor-seed', { db: +db.toFixed(1), openDb: +gateOpenDb().toFixed(1) });
}
// Per-class p95 of Mahalanobis d² of the class's own calibration frames (Tokk knn idea, see voicing.js).
export function attachD2(model, framesPerClass) {
  model.d2p95 = classD2p95(model, framesPerClass, C.D2_PERCENTILE, pctl); logEvent('d2-calibrated', { d2p95: model.d2p95.map(v => +v.toFixed(2)) });
}
function post3(c) {
  const m = S.cal.model; if (!m) return null;
  const K = m.mu.length, d = new Array(K); let mn = Infinity;
  for (let k = 0; k < K; k++) { const s = mahalanobis2(m, c, k); d[k] = s; if (s < mn) mn = s; }
  const r = VJ.classify(m, c), T = IMPL.POSTERIOR_TEMPERATURE; let z = 0; const e = d.map(v => { const q = Math.exp(-(v - mn) / (2 * T)); z += q; return q; });
  return { cls: r.cls, margin: r.margin, post: e.map(q => q / z), d };
}
// copy the 640 raw samples ending at absolute sample index endN (exclusive) out of the ring; samples before the stream start are zero
function rawWindow(endN) {
  const size = RAW.buf.length, w = RAW.win, start = endN - w.length;
  for (let i = 0; i < w.length; i++) { const k = start + i; w[i] = k < 0 ? 0 : RAW.buf[k % size]; }
  return w;
}
function pushTrace(row) { const T = LOG.audioTrace; T.push(row); if (T.length > IMPL.AUDIO_TRACE_MAX * 1.2) T.splice(0, T.length - IMPL.AUDIO_TRACE_MAX); }
function secStats(wall, db, open, voiced, sfm) {
  const s = A.secStats || (A.secStats = { t0: wall, n: 0, dbs: [], open: 0, voiced: 0, sfms: [] });
  s.n++; s.dbs.push(db); if (open) s.open++; if (voiced) s.voiced++; if (sfm != null) s.sfms.push(sfm);
  if (wall - s.t0 >= 1000) {
    const R = LOG.audioSec; R.push({ t: +wall.toFixed(0), dbMed: +median(s.dbs).toFixed(1), floor: +A.floor.toFixed(1), gateOpenFrac: +(s.open / s.n).toFixed(3), voicedFrac: +(s.voiced / s.n).toFixed(3), sfmMed: s.sfms.length ? +median(s.sfms).toFixed(3) : null });
    if (R.length > IMPL.AUDIO_SEC_MAX) R.shift(); A.secStats = null;
  }
}
// live label for the "Máy đang nghe" card (ga/cd): majority of the last 5 voiced hops, the label changes after 2 agreeing hops; shown whether or not a command is accepted
function liveStep(cls, holds, wall) {
  if (holds && cls) {
    A.v5.push(cls.cls); if (A.v5.length > C.LABEL_HOP_WINDOW) A.v5.shift();
    const cnt = [0, 0, 0]; for (const v of A.v5) cnt[v]++; const cand = cnt.indexOf(Math.max(...cnt));
    if (cand === A.candLabel) A.candN++; else { A.candLabel = cand; A.candN = 1; }
    if (A.candN >= C.LABEL_HOP_AGREE) A.liveLabel = cand;
    for (let k = 0; k < 3; k++) A.livePost[k] += 0.5 * (cls.post[k] - A.livePost[k]);
    const p95 = S.cal.model && S.cal.model.d2p95; A.liveD2 = cls.d.map((d, k) => p95 && p95[k] ? d / p95[k] : 0); A.liveWall = wall;
  } else {
    for (let k = 0; k < 3; k++) A.livePost[k] *= 0.93;
    if (wall - (A.liveWall || -1e9) > 400) { A.liveLabel = -1; A.v5.length = 0; A.candN = 0; A.candLabel = -1; }
  }
}
function onAudioFrame(frame, meta, idx) {
  const wall = performance.now();
  // clock map: ctx time → performance clock via the minimum observed delivery offset
  const ctxMs = meta.tAudio * 1000, off = meta.tPerf - ctxMs;
  if (wall - A.offWinStart > 2000) { A.offPrev = A.offMin; A.offMin = Infinity; A.offWinStart = wall; }
  if (off < A.offMin) A.offMin = off;
  const offset = Math.min(A.offMin, A.offPrev);
  const tF = offset + ctxMs + (idx + 1) / VJ.SR * 1000 - 12.5 - A.micLatencyMs;
  // raw PCM window ending at the same sample as the MFCC frame (the framer gets the same samples, pre-emphasised)
  const endN = RAW.chunkStart + idx + 1, warm = endN >= C.YIN_WIN_SAMPLES && RAW.n - (endN - C.YIN_WIN_SAMPLES) <= RAW.buf.length;
  const dN = A.prevEndN == null ? 160 : endN - A.prevEndN, contiguous = dN > 0 && dN <= 320; A.prevEndN = endN;   // 160 samples = one 10 ms hop; more than two hops missing = stream gap
  const win = rawWindow(endN), c = VJ.mfcc(frame);        // MFCC on every frame on purpose: worst-case load for T1
  const db = rmsDbRange(win, C.YIN_WIN_SAMPLES - VJ.FL, C.YIN_WIN_SAMPLES);   // level on the last 25 ms of RAW PCM, before pre-emphasis
  const yin = warm ? YIN.analyze(win, 1 - C.YIN_OPEN_SCORE, 1 - C.YIN_CLOSE_SCORE, 1 - C.YIN_SHOW_MIN_SCORE) : { open: 0, hold: 0, show: 0, lag: 0 };
  const sfm = FLAT.flatness(frame, C.SFM_MIN_HZ, C.SFM_MAX_HZ, C.SFM_REL_EPS);   // Credit: Meyda spectralFlatness (https://github.com/meyda/meyda, MIT licence); see voicing.js createFlatness
  A.db = db; LVL.push(db); if (LVL.length > 300) LVL.shift();
  A.yin = { open: yin.open, hold: yin.hold, show: yin.show, lag: yin.lag }; A.sfm = sfm;
  PERF.rate.audioN++;
  if (PERF.on) { const sec = Math.floor((wall - PERF.t0) / 1000); PERF.audioBins[sec] = (PERF.audioBins[sec] || 0) + 1; if (A.lastWall && wall - A.lastWall > IMPL.STALL_MS) PERF.audioGaps++; }
  A.lastWall = wall;
  // Layers (cd pseudocode): strong/hold from energy + YIN, runs follow the voiced run, no force-close, quarantine after too-long / pre-silence, SFM relative to the room baseline.
  // Credit: YIN voicing idea from Tokk core/continuous/pitch.ts (https://github.com/subniin/tokk, MIT licence); see voicing.js createYin.
  const cls = S.cal.model && db >= SEG.noise.floor + C.ENERGY_HOLD_DB ? post3(c) : null;
  const events = SEG.push({ n: ++A.hopN, t: tF, db, yinOpen: yin.open, yinHold: yin.hold, sfm, warm, contiguous, c, cls: cls ? cls.cls : -1, post: cls ? cls.post : null, d2: cls ? cls.d : null });
  const holds = SEG.last.holds; A.floor = SEG.noise.floor; A.cls = cls; A.voicedNow = holds;
  A.gateOpen = SEG.running || SEG.last.strong || db >= A.floor + C.ENERGY_OPEN_DB;
  liveStep(cls, holds, wall);
  if (holds) HUD.voicedT.push(wall);
  if (S.meterOn && !S.restReason) { METER[S.mode].activeMs += 10; if (holds) METER[S.mode].voicedMs += 10; }
  emit('audio', { db, open: A.gateOpen, voiced: holds, floor: A.floor, score: yin.show, sfm, tF, wall, c });
  for (const ev of events) { if (ev.type === 'start') onBurstStart(ev, wall); else onBurstEnd(ev, wall); }
  FLR.push(A.floor); if (FLR.length > 300) FLR.shift();
  pushTrace([+tF.toFixed(0), +db.toFixed(1), +A.floor.toFixed(1), +yin.show.toFixed(2), sfm == null ? null : +sfm.toFixed(3), A.gateOpen ? 1 : 0, holds ? 1 : 0]);
  secStats(wall, db, A.gateOpen, holds, sfm);
}
let calBurstHandler = null; export const setCalBurstHandler = f => { calBurstHandler = f; };
function onBurstStart(ev, wall) {
  A.ctx = { tOnset: ev.t, wallOnset: wall, lockAtOnset: lockReason(), latch: S.mode === 'voice' && !calBurstHandler ? latchAt(ev.t) : null };
  showMarker(A.ctx.latch);        // a run exists only after two strong hops, so the marker appears once the sound has pitch
}
// Rules shared by teaching and runtime (owner decision 3): duration floor, voiced fraction, SFM relative to the room baseline. too-long / pre-silence / stream-gap come from the segmenter.
function judgeShared(b) {
  if (b.durMs < C.BURST_MIN_MS) return 'burst-short';
  if (b.voicedFrac < C.VOICED_FRAC_MIN) return 'unvoiced';
  const base = b.sfmBase;
  b.sfmState = !base || !base.ok ? 'sfm-skipped:baseline' : b.sfmCoverage < C.SFM_COVERAGE_MIN ? 'sfm-skipped:coverage' : 'sfm-checked';
  if (b.sfmState === 'sfm-checked') { b.sfmDelta = +(base.B - b.sfmMed).toFixed(3); if (C.SFM_VETO_ON && b.sfmMed >= base.B - C.SFM_REL_MARGIN) return 'flat-spectrum-relative'; }
  return null;
}
function vote(b) {
  const cnt = [0, 0, 0]; let voted = 0; for (const f of b.frames) if (f.cls >= 0) { cnt[f.cls]++; voted++; }
  if (!voted) return null;
  const win = cnt.indexOf(Math.max(...cnt)), share = cnt[win] / voted;
  let mp = 0, n = 0; for (const f of b.frames) if (f.post) { mp += f.post[win]; n++; } mp = n ? mp / n : 0;
  const d2s = b.frames.filter(f => f.d2).map(f => f.d2[win]), d2m = d2s.length ? d2s.reduce((a, v) => a + v, 0) / d2s.length : null, d2p = S.cal.model && S.cal.model.d2p95 ? S.cal.model.d2p95[win] : null;
  return { win, share, mp, d2m, d2p };
}
function onBurstEnd(ev, wall) {
  const b = ev.b, ctx = A.ctx || { lockAtOnset: lockReason(), latch: null }; A.ctx = null;
  b.lockAtOnset = ctx.lockAtOnset; b.latch = ctx.latch;
  const why = ev.reason || judgeShared(b);
  if (calBurstHandler) {                       // teaching: same segmentation, same shared rules, no model yet
    A.result = { until: wall + C.RESULT_HOLD_MS, ok: !why, label: null, text: why ? REASON_VI[reasonKey(why)] || why : 'đạt' };
    pushTicker(!why, `${why ? '✗' : '✓'} dạy · ${Math.round(b.durMs)} ms${why ? ' · ' + (REASON_VI[reasonKey(why)] || why) : ''}`, why ? HINT_VI[reasonKey(why)] || '' : '');
    calBurstHandler({ ok: !why, reason: why, b }); return;
  }
  if (S.mode !== 'voice') { marker.on = false; return; }       // Voice-Rest: mic is a veto only
  const rec = newRec('voice', b.tOnset), v = S.cal.model ? vote(b) : null;
  Object.assign(rec, { tOffset: +b.lastOpenT.toFixed(1), durMs: +b.durMs.toFixed(0), preSilenceMs: isFinite(b.preSilence) ? +b.preSilence.toFixed(0) : null, nFrames: b.n,
    voicedFrac: +b.voicedFrac.toFixed(2), sfmMedian: b.sfmMed == null ? null : +b.sfmMed.toFixed(3), sfmBaseline: b.sfmBase && b.sfmBase.B != null ? +b.sfmBase.B.toFixed(3) : null, sfmState: b.sfmState || null,
    floorAtOnsetDb: +b.floorAtOnset.toFixed(1), meanAboveFloorDb: +b.meanAboveFloor.toFixed(1) });
  if (v) Object.assign(rec, { label: LABELS[v.win], conf: +v.mp.toFixed(2), labelShare: +v.share.toFixed(2), meanPosterior: +v.mp.toFixed(3), d2Mean: v.d2m == null ? null : +v.d2m.toFixed(2), d2Ratio: v.d2m != null && v.d2p ? +(v.d2m / v.d2p).toFixed(2) : null });
  const rej = r => { finishRec(rec, wall, false, r); };
  if (!S.cal.soundReady) return rej('not-calibrated-sound');
  if (why) return rej(why);
  if (!v) return rej('unvoiced');
  if (v.share < C.LABEL_MAJORITY) return rej('label-majority');
  if (v.mp < C.MEAN_POSTERIOR_MIN) return rej('posterior');
  if (v.d2m != null && v.d2p && v.d2m > C.D2_FACTOR * v.d2p) return rej('unknown-d2');   // Credit: per-label p95 × 1.5 distance reject from Tokk core/classify/knn.ts (MIT)
  if (b.tOnset < S.lastCmdWall + C.LOCKOUT_MS) return rej('lockout');
  if (b.lockAtOnset) return rej('locked:' + b.lockAtOnset);
  const f0 = histAt(b.tOnset, 100); if (!f0 || !f0.valid) return rej('no-face-onset');
  if (!b.latch) return rej('no-latch');
  rec.latchEpoch = b.latch.epoch;
  pending.push({ rec, label: LABELS[v.win], latch: b.latch, tOnset: b.tOnset, tOffset: b.lastOpenT, deadline: wall + IMPL.PENDING_FACE_TIMEOUT_MS + C.MOUTH_WINDOW_AFTER_MS });
  resolvePending(wall);
}
// ah needs an open mouth: the v3 rule (jaw peak ≥ 25% of the user's amplitude) AND the personal classifier saw `open` in the window (km: keep the old rule as an AND at first).
function mouthCheck(label, tOnset) {
  const w = hist.filter(s => s.valid && s.t >= tOnset - C.MOUTH_WINDOW_BEFORE_MS && s.t <= tOnset + C.MOUTH_WINDOW_AFTER_MS);
  if (w.length < 3) return { ok: false, reason: 'no-face-data' };
  const { baseline: b, amp: a } = S.cal, F = C.MOUTH_MOVE_FRACTION;
  const jaw = w.map(s => s.jaw), str = w.map(s => s.stretch), puc = w.map(s => s.pucker);
  const jawPeak = Math.max(...jaw), det = { jawPeak: +jawPeak.toFixed(3), jawRange: +rangeOf(jaw).toFixed(3), stretchRange: +rangeOf(str).toFixed(3), puckerRange: +rangeOf(puc).toFixed(3) };
  let ok;
  if (label === 'ah') {
    ok = jawPeak - b.jaw >= F * a.jaw;
    if (S.cal.mouth) { det.mouthOpen = w.some(s => s.mopen); det.mouthCls = w.map(s => s.mcls).filter(Boolean).slice(-1)[0] || null; ok = ok && det.mouthOpen; }
  } else ok = rangeOf(jaw) >= F * a.jaw || rangeOf(str) >= F * a.stretch || rangeOf(puc) >= F * a.pucker;
  return { ok, reason: ok ? null : 'no-mouth', det };
}
function resolvePending(wall) {
  for (let i = pending.length - 1; i >= 0; i--) {
    const p = pending[i], need = p.tOnset + C.MOUTH_WINDOW_AFTER_MS;
    if (P.lastSampleT < need && wall < p.deadline) continue;
    pending.splice(i, 1);
    const rec = p.rec, rej = r => finishRec(rec, wall, false, r);
    if (P.lastSampleT < need) { rej('no-face-data'); continue; }
    if (!S.cal.mouthReady) { rej('not-calibrated-mouth'); continue; }
    const mc = mouthCheck(p.label, p.tOnset); rec.mouth = mc.det;
    if (!mc.ok) { rej(mc.reason); continue; }
    const lk = lockReason(); if (lk) { rej('locked:' + lk); continue; }
    if (S.mode !== 'voice' || p.latch.epoch !== uiEpoch) { rej('ui-changed'); continue; }
    if (wall < S.lastCmdWall + C.LOCKOUT_MS) { rej('lockout'); continue; }
    accept(rec, p, wall);
  }
}

// ---------- Voice-Rest: silent open-close (§2.4). v4: the personal mouth classifier (km) is ANDed with the v3 jaw thresholds, talking / fast head / unmeasurable mouth block it ----------
function jawStep(s, wall) {
  if (!S.cal.mouthReady || !S.cal.baseline) return;
  const b = S.cal.baseline.jaw, amp = S.cal.amp.jaw, arm = b + C.REST_ARM_FRACTION * amp, reset = b + C.REST_RESET_FRACTION * amp, mm = !!S.cal.mouth;
  const lk = lockReason(), blocked = !s.mq.ok || s.talking || P.headSpeed > C.HEAD_SPEED_MAX_DPS;
  const finish = (r) => { if (J.rec) { J.rec.tOffset = +J.closeT.toFixed(1); finishRec(J.rec, wall, false, r); } J.rec = null; J.state = 'idle'; J.progress = 0; };
  if (J.state === 'idle') {
    if (s.jaw <= reset) J.noted = false;
    if (s.jaw > arm && !lk) {
      if (blocked) { if (!J.noted) { J.noted = true; const r = !s.mq.ok ? 'mouth-unmeasurable' : s.talking ? 'talking' : 'head-fast'; finishRec(Object.assign(newRec('jaw', s.t), { label: 'jaw' }), wall, false, r); } return; }
      if (mm && !s.mopen) return;
      J.state = 'open'; J.tOnset = s.t; J.latch = latchAt(s.t); J.vetoed = false; J.lockSeen = null; J.rec = newRec('jaw', s.t); J.rec.label = 'jaw'; J.rec.lockAtOnset = lk;
      J.rec.armJaw = +arm.toFixed(3); J.rec.resetJaw = +reset.toFixed(3); J.rec.mouthCls = s.mcls; showMarker(J.latch); J.epoch = uiEpoch; J.progress = 0;
    }
    return;
  }
  if (SEG.vetoT >= J.tOnset - C.REST_VOICE_VETO_BEFORE_MS) { if (!J.vetoed) J.vetoFlashUntil = wall + 1200; J.vetoed = true; }
  if (lk) J.lockSeen = lk;
  const closed = s.jaw < reset || (mm && !s.mopen && s.jaw < arm);
  if (J.state === 'open') {
    const dur = s.t - J.tOnset; J.progress = clamp(dur / C.REST_OPEN_MIN_MS, 0, 1);
    if (closed) {
      J.closeT = s.t; J.rec.durMs = Math.round(dur);
      if (dur > C.REST_OPEN_MAX_MS) return finish('open-long');
      if (dur < C.REST_OPEN_MIN_MS) return finish('open-short');
      J.state = 'closing';
    }
  } else if (J.state === 'closing') {
    if (!closed) { J.state = 'open'; return; }
    J.progress = 1;
    if (s.t - J.closeT >= C.REST_CLOSE_MIN_MS) {
      if (J.vetoed || SEG.vetoT >= J.tOnset - C.REST_VOICE_VETO_BEFORE_MS) return finish('voice-veto');
      if (J.lockSeen) return finish('locked:' + J.lockSeen);
      if (!J.latch) return finish('no-latch');
      if (S.mode !== 'rest' || J.epoch !== uiEpoch) return finish('ui-changed');
      if (wall < S.lastCmdWall + C.LOCKOUT_MS || J.tOnset < S.lastCmdWall + C.LOCKOUT_MS) return finish('lockout');
      const rec = J.rec; J.rec = null; J.state = 'idle'; J.progress = 0;
      rec.tOffset = +J.closeT.toFixed(1); if (mm) rec.conf = Math.max(0, +s.mscore.toFixed(2));
      accept(rec, { latch: J.latch, tOnset: J.tOnset, tOffset: J.closeT }, wall);
    }
  }
}

// ====================================================================================
// drawing: Move → Armed → Preview → Move, toolbar Menu, two-stack undo + history (history.js), PNG
// ====================================================================================
const HIS = createHistory();
export const D = { shapes: HIS.shapes, tool: 'Move', phase: 'Move', A: null, color: 0, width: 0, menuOpen: false, histOpen: false, undoCount: 0, redoCount: 0, pngCount: 0, colorChanges: 0 };
export const history = HIS;
const HP = { n: 1, rev: 0 };                                    // history panel: how many newest shapes the next confirmed Undo removes, and the revision it was opened on
const UNDO = { chainUntil: 0, shownIds: [] };
const MH = { id: null };                                        // element id under the MOUSE (the head pointer uses hovEl)
const ink = $('ink').getContext('2d');
const PCOL = {};
function readColors() {   // pointer / graph colours come from the Lantern tokens in style.css, never hard-coded here
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  Object.assign(PCOL, { idle: v('--vj-focus'), armed: v('--vj-state-open'), preview: v('--vj-accent'), locked: v('--vj-state-closed'), text: v('--vj-text'), muted: v('--vj-text-muted'),
    warn: v('--vj-state-warn'), err: v('--vj-state-error'), bg: v('--vj-bg'), grid: v('--vj-border'), up: v('--p-class-up'), floor: v('--p-class-right'),
    paper: v('--vj-paper') || v('--vj-bg'), specA: parseFloat(v('--vj-spec-alpha')) || 0.45 });
  for (let i = 0; i < COLORS.length; i++) COLORS[i] = v('--vj-ink-' + i) || COLORS[i];   // v3b: ink colours per theme
}
export function redrawInk() {
  const c = $('ink'); ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, c.width, c.height); ink.setTransform(STAGE.dpr, 0, 0, STAGE.dpr, 0, 0);   // transparent: the page paints the dot grid
  for (const sh of D.shapes) { ink.strokeStyle = sh.ci != null ? COLORS[sh.ci] : sh.color; ink.lineWidth = sh.width; ink.lineCap = 'round'; strokeShape(ink, sh.kind, sh.a, sh.b); }
}
// Canvas = whole viewport. Called at start and on every window resize: sizes both canvases (device pixels), redraws shapes, refreshes pointer targets.
export function resizeCanvases() {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight, ow = STAGE.W, oh = STAGE.H;
  STAGE.W = W; STAGE.H = H; STAGE.CANVAS_H = H; STAGE.dpr = dpr;
  for (const id of ['ink', 'ov']) { const c = $(id); c.width = Math.max(1, Math.round(W * dpr)); c.height = Math.max(1, Math.round(H * dpr)); }
  if (S.clutch && ow > 0 && oh > 0) { const k = S.clutch; k.x *= W / ow; k.y *= H / oh; P.x = P.fx = P.tx = k.x; P.y = P.fy = P.ty = k.y; if (k.held) { k.held.x = k.x; k.held.y = k.y; } }   // cd: keep the held point in normalised stage coordinates
  P.x = clamp(P.x, 0, W); P.y = clamp(P.y, 0, H); P.fx = clamp(P.fx, 0, W); P.fy = clamp(P.fy, 0, H);
  if (P.pendingJump && ow > 0 && oh > 0) { P.pendingJump.x *= W / ow; P.pendingJump.y *= H / oh; P.fx = P.tx = P.pendingJump.x; P.fy = P.ty = P.pendingJump.y; }   // a release waiting for its first free frame keeps its held point
  redrawInk(); refreshTargets(); bumpEpoch(); renderHistoryUi(true); emit('layout', { W, H });
}
function strokeShape(g, kind, a, b) {
  g.beginPath();
  if (kind === 'Line') { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } else g.arc(a[0], a[1], Math.hypot(b[0] - a[0], b[1] - a[1]), 0, Math.PI * 2);
  g.stroke();
}
const histOp = (kind, extra) => { const e = Object.assign({ kind, count: HIS.shapes.length, redo: HIS.redoCount }, extra || {}); logEvent('hist-' + kind, { count: e.count, redo: e.redo }); emit('hist-op', e); };
// a finished shape is the ONLY thing that enters the history (nothing while A/B are being chosen); a new shape clears Redo
export function addShape(kind, a, b, ci = 0, wi = 0) { const sh = HIS.commit({ kind, a, b, ci, color: COLORS[ci], width: WIDTHS[wi] }); UNDO.chainUntil = 0; redrawInk(); renderHistoryUi(); return sh; }
export function clearDrawing() { HIS.clear(); UNDO.chainUntil = 0; D.A = null; D.tool = 'Move'; D.phase = 'Move'; closeMenu(true); closeHistory('clear', true); redrawInk(); renderHistoryUi(true); bumpEpoch(); }
// Menu = a fixed toolbar button (dock:menu), no longer opened by voice. `below` puts the grid under the toolbar next to the pointer.
export function openMenu(x, y, below) {
  const m = $('menu'); m.hidden = false;
  const w = m.offsetWidth, h = m.offsetHeight, right = drawerLeft() - 8;   // never under the open drawer, always inside the viewport
  let l, t;
  if (below) { l = clamp(x - w / 2, 8, Math.max(8, right - w)); t = clamp($('toolbar').getBoundingClientRect().bottom + 8, 8, Math.max(8, STAGE.H - h - 8)); }
  else { l = x + 28; if (l + w > right) l = x - 28 - w; l = clamp(l, 8, Math.max(8, right - w)); t = clamp(y - h / 2, 8, Math.max(8, STAGE.H - h - 8)); }
  m.style.left = l + 'px'; m.style.top = t + 'px'; D.menuOpen = true; refreshTargets(); syncToolUi(); bumpEpoch();
}
export function closeMenu(silent) { if (!D.menuOpen) return; $('menu').hidden = true; D.menuOpen = false; refreshTargets(); bumpEpoch(); if (!silent) histOp('cancel-menu'); }
function cancelPreview() { D.A = null; D.tool = 'Move'; D.phase = 'Move'; bumpEpoch(); histOp('cancel-draft'); return 'cancel-preview'; }
// --- undo / redo / history panel ---
export function undoN(n) {
  const batch = HIS.undo(n); if (!batch) return 'noop:nothing-to-undo';
  D.undoCount++; redrawInk(); UNDO.chainUntil = n === 1 ? performance.now() + C.UNDO_CHAIN_MS : 0;
  const ids = batch.map(s => s.id); histOp(batch.length > 1 ? 'batch-undo' : 'undo', { ids, shown: UNDO.shownIds.slice() }); emit('undo', { n: batch.length, ids });
  renderHistoryUi(); announce(batch.length > 1 ? `Đã hoàn tác ${batch.length} hình.` : `Đã hoàn tác hình ${HIS.shapes.length + 1}.`);
  return batch.length > 1 ? 'undo-batch' : 'undo';
}
export function redoOp() {
  const batch = HIS.redo(); if (!batch) return 'noop:nothing-to-redo';
  D.redoCount++; UNDO.chainUntil = 0; redrawInk(); histOp('redo', { ids: batch.map(s => s.id) }); renderHistoryUi(); announce(batch.length > 1 ? `Đã làm lại ${batch.length} hình.` : 'Đã làm lại 1 hình.'); return 'redo';
}
export function openHistory() {
  if (D.histOpen) return 'noop:history-open';
  if (!HIS.shapes.length) return 'noop:nothing-to-undo';
  if (S.clutch || D.menuOpen || D.phase !== 'Move') return 'noop:history-needs-move';          // cd: History opens only from Move while Tracking
  D.histOpen = true; HP.n = 1; HP.rev = HIS.revision; $('history').hidden = false; renderHistoryUi(true); refreshTargets(); bumpEpoch(); histOp('history-open'); announce('Đã mở lịch sử hình.'); return 'history-open';
}
export function closeHistory(why, silent) {
  if (!D.histOpen) return; D.histOpen = false; $('history').hidden = true; refreshTargets(); bumpEpoch(); renderHistoryUi(true);
  if (!silent && why !== 'confirm') { histOp('history-cancel'); announce('Đã đóng lịch sử, giữ nguyên hình.'); }
}
export function setHistN(n) { if (!D.histOpen) return 'noop:history-closed'; HP.n = clamp(Math.round(n), 1, Math.max(1, HIS.shapes.length)); renderHistoryUi(true); return 'history-n'; }
export function confirmHistory() {
  if (!D.histOpen) return 'noop:history-closed';
  if (HP.rev !== HIS.revision) { HP.rev = HIS.revision; HP.n = clamp(HP.n, 1, Math.max(1, HIS.shapes.length)); renderHistoryUi(true); announce('Lịch sử đã đổi. Kiểm tra lại rồi xác nhận.'); return 'noop:history-stale'; }   // cd: stale revision needs a fresh confirmation
  const n = HP.n; closeHistory('confirm', true); return undoN(n);
}
// what the next Undo would remove, drawn on the canvas BEFORE it happens (owner decision 5). Never part of the PNG: it is drawn on the overlay canvas.
const hoverId = () => (hovEl && hovEl.dataset.id) || MH.id;
function undoPreview() {
  const N = HIS.shapes.length; if (!N) return null;
  let n = 0;
  if (D.histOpen) n = HP.n;
  else if (!S.clutch && !D.menuOpen && D.phase === 'Move' && !S.restReason) {
    const hid = hoverId(), m = /^hist:m(\d+)$/.exec(hid || '');
    if (hid === 'dock:undo' || performance.now() < UNDO.chainUntil || (A.liveLabel === 2 && A.gateOpen && !(A.result && performance.now() < A.result.until))) n = 1;
    else if (m) n = HIS.countAfter(+m[1]);
  }
  if (!n) { UNDO.shownIds = []; return null; }
  const shapes = HIS.tail(n); UNDO.shownIds = shapes.map(s => s.id);
  return { shapes, label: n === 1 ? `✕ Sẽ xóa 1 hình (#${N})` : `✕ Sẽ xóa ${n} hình (#${N - n + 1}–#${N})` };
}
function drawUndoPreview(g, up) {
  g.save(); g.lineCap = 'round'; g.setLineDash([7, 5]); g.strokeStyle = PCOL.err; g.globalAlpha = 0.9;
  for (const sh of up.shapes) { g.lineWidth = sh.width + 6; strokeShape(g, sh.kind, sh.a, sh.b); }
  g.setLineDash([]); g.globalAlpha = 1;
  const last = up.shapes[up.shapes.length - 1], mx = last.kind === 'Line' ? (last.a[0] + last.b[0]) / 2 : last.a[0], my = (last.kind === 'Line' ? (last.a[1] + last.b[1]) / 2 : last.a[1]) - 14;
  g.font = '700 13px system-ui, sans-serif'; const w = Math.ceil(g.measureText(up.label).width) + 12, x = clamp(mx - w / 2, 4, STAGE.W - w - 4), y = clamp(my - 12, 4, STAGE.H - 24);
  g.fillStyle = PCOL.bg; g.fillRect(x, y, w, 22); g.strokeStyle = PCOL.err; g.lineWidth = 2; g.strokeRect(x, y, w, 22); g.fillStyle = PCOL.err; g.fillText(up.label, x + 6, y + 15);
  g.restore();
}
// thumbnails: the stage scaled uniformly into w×h (canvas = whole viewport), drawn with the shape's own ink
function thumb(sh, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), s = Math.min(w / STAGE.W, h / STAGE.H), ox = (w - STAGE.W * s) / 2, oy = (h - STAGE.H * s) / 2;
  g.fillStyle = PCOL.paper || '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = sh.ci != null ? COLORS[sh.ci] : sh.color; g.lineWidth = sh.width > 4 ? 3 : 1.6; g.lineCap = 'round';
  const pt = p => [ox + p[0] * s, oy + p[1] * s]; g.beginPath(); const a = pt(sh.a), b = pt(sh.b);
  if (sh.kind === 'Line') { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } else g.arc(a[0], a[1], Math.min(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.min(w, h) / 2), 0, Math.PI * 2);
  g.stroke(); return cv;
}
function chip(sh, k, w, h, cls, gone) {
  const b = document.createElement('button'); b.className = 'hchip' + (cls ? ' ' + cls : '') + (gone ? ' gone' : ''); b.dataset.id = 'hist:m' + k;
  b.setAttribute('aria-label', `Hình ${k + 1}, ${sh.kind === 'Line' ? 'đường thẳng' : 'hình tròn'}. Về mốc này.`); b.title = `#${k + 1} · ${sh.kind}${cls === 'next' ? ' · hình kế tiếp bị xóa' : ''}`;
  b.appendChild(thumb(sh, w, h)); const n = document.createElement('b'); n.textContent = '#' + (k + 1); b.appendChild(n); return b;
}
let histKey = '';
export function renderHistoryUi(force) {
  const N = HIS.shapes.length, key = [HIS.revision, HIS.redoCount, D.histOpen ? HP.n : 0, D.histOpen, STAGE.W, STAGE.H, document.documentElement.getAttribute('data-theme')].join('|');
  if (!force && key === histKey) return; histKey = key;
  const strip = $('hsChips'); strip.textContent = '';
  const first = Math.max(0, N - C.HIST_THUMBS);
  if (first > 0) { const p = document.createElement('span'); p.className = 'hmore'; p.textContent = `+${first}`; p.title = `${first} hình cũ hơn`; strip.appendChild(p); }
  for (let k = first; k < N; k++) strip.appendChild(chip(HIS.shapes[k], k, 28, 20, k === N - 1 ? 'next' : '', false));
  if (!N) { const e = document.createElement('span'); e.className = 'hmore'; e.textContent = 'Chưa có hình'; strip.appendChild(e); }
  if (D.histOpen) {
    const box = $('hpChips'); box.textContent = ''; const f2 = Math.max(0, N - 12), n = HP.n;
    if (f2 > 0) { const p = document.createElement('span'); p.className = 'hmore'; p.textContent = `+${f2} hình cũ`; box.appendChild(p); }
    for (let k = f2; k < N; k++) box.appendChild(chip(HIS.shapes[k], k, 56, 40, '', k >= N - n));
    $('hpN').textContent = `Xóa ${n} hình cuối (#${N - n + 1}–#${N}) · tổng ${N}`; $('hpConfirm').querySelector('.lbl').textContent = `Hoàn tác ${n} hình`;
    $('hpRedo').disabled = !HIS.redoCount; $('hpMinus').disabled = n <= 1; $('hpPlus').disabled = n >= N;
  }
  refreshTargets();
}
export function exportPng() {
  const src = $('ink'), cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;   // the live canvas is transparent: compose it on the current paper colour (v3b: light #FFFFFF, dark #0B0A12)
  readColors();
  const g = cv.getContext('2d'); g.fillStyle = PCOL.paper || '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0);
  cv.toBlob(blob => {
    if (!blob) return;
    const a = $('pngLink'); if (a.dataset.url) URL.revokeObjectURL(a.dataset.url);
    const url = URL.createObjectURL(blob); a.dataset.url = url; a.href = url; a.download = `thiep-h4-${S.mode}-${Date.now()}.png`; a.click();
    D.pngCount++; logEvent('png-export', { bytes: blob.size, shapes: D.shapes.length }); emit('export', { bytes: blob.size });
  }, 'image/png');
}
function canvasClick(pt) {
  if (D.phase === 'Armed') { D.A = [pt.x, pt.y]; D.phase = 'Preview'; bumpEpoch(); return 'set-A'; }
  if (D.phase === 'Preview') {
    if (dist(pt.x, pt.y, D.A[0], D.A[1]) < IMPL.MIN_SHAPE_PX) return 'noop:B-too-close';
    const sh = addShape(D.tool, D.A, [pt.x, pt.y], D.color, D.width); emit('shape', sh);
    D.A = null; D.tool = 'Move'; D.phase = 'Move'; bumpEpoch(); histOp('commit', { id: sh.id }); return 'commit-shape';
  }
  return 'noop:click-in-Move';
}
// One cancel path for `oo`, the Undo button and the "Hủy" label (cd table, priority: lock → menu → history → draft → undo one shape)
export function doCancel(src, tOffset) {
  const k = S.clutch;
  if (k) return k.kind === 'Held' ? startReanchor(src, tOffset) : backToHeld('cancel');
  if (D.menuOpen) { closeMenu(); return 'menu-close'; }
  if (D.histOpen) { closeHistory('cancel'); return 'history-close'; }
  if (D.phase === 'Preview') return cancelPreview();
  if (D.phase === 'Armed') { D.tool = 'Move'; D.phase = 'Move'; bumpEpoch(); histOp('cancel-draft'); return 'cancel-armed'; }
  return undoN(1);
}
const undoLabel = () => S.clutch ? (S.clutch.kind === 'Held' ? 'Hủy khóa' : 'Giữ khóa') : D.menuOpen ? 'Hủy menu' : D.histOpen ? 'Đóng lịch sử' : D.phase === 'Preview' ? 'Hủy hình đang tạo' : D.phase === 'Armed' ? 'Về Move' : `Hoàn tác (${HIS.shapes.length})`;
export function activate(id, pt) {
  const [grp, name] = id.split(':');
  if (grp === 'dock') {
    if (name === 'menu') { if (D.menuOpen) { closeMenu(); return 'menu-close'; } if (S.clutch || D.histOpen) return 'noop:menu-unavailable'; openMenu(P.x, P.y, true); return 'menu-open'; }
    if (name === 'undo') return doCancel('button', 0);
    if (name === 'redo') return redoOp();
    if (name === 'history') { if (D.histOpen) { closeHistory('toggle'); return 'history-close'; } return openHistory(); }
    if (name === 'png') { exportPng(); return 'png'; }
    if (name === 'pause') { togglePause(); return 'pause-toggle'; }
    if (name === 'recenter') { recenter(); return 'recenter'; }
  } else if (grp === 'hist') {
    if (name === 'close') { closeHistory('cancel'); return 'history-close'; }
    if (name === 'confirm') return confirmHistory();
    if (name === 'minus') return setHistN(HP.n - 1);
    if (name === 'plus') return setHistN(HP.n + 1);
    if (name === 'p5') return setHistN(HP.n + 5);
    if (name === 'p10') return setHistN(HP.n + 10);
    if (name === 'all') return setHistN(HIS.shapes.length);
    if (name[0] === 'm') {                       // "Về mốc này": keep shape k, remove everything after it (one confirmed batch)
      const k = +name.slice(1), n = HIS.countAfter(k); if (!n) return 'noop:already-here';
      if (!D.histOpen) { const r = openHistory(); if (!D.histOpen) return r; }
      return setHistN(n);
    }
  } else if (grp === 'menu') {
    if (name === 'Move') { D.tool = 'Move'; D.phase = 'Move'; D.A = null; closeMenu(true); return 'tool-Move'; }
    if (name === 'Line' || name === 'Circle') { D.tool = name; D.phase = 'Armed'; D.A = null; closeMenu(true); return 'tool-' + name; }
    if (name === 'close') { closeMenu(); return 'menu-close'; }
    if (name[0] === 'c') { const n = +name[1]; if (n !== D.color) D.colorChanges++; D.color = n; closeMenu(true); emit('color', n); return 'color-' + n; }
    if (name[0] === 'w') { D.width = +name[1]; closeMenu(true); return 'width-' + D.width; }
    if (name === 'recenter') { closeMenu(true); recenter(); return 'recenter'; }
  }
  return 'noop:unknown-target';
}
// Command table (cd "Bảng phân giải lệnh"). One command, one branch. Held/Reanchor ignore ah; Menu/History ignore ee; oo is the layered cancel.
function route(rec) {
  const L = rec.latch, cmd = rec.cmd, k = S.clutch;
  if (cmd === 'cancel') return doCancel('voice', rec.tOffset);
  if (k) {
    if (k.kind === 'Held' && (cmd === 'clutch' || (cmd === 'confirm' && rec.src === 'jaw'))) return startReanchor('voice', rec.tOffset);   // ee, or the silent open-close, releases
    return 'noop:in-' + k.kind.toLowerCase();
  }
  if (cmd === 'clutch') return D.menuOpen || D.histOpen ? 'noop:clutch-in-overlay' : holdAt(L.x, L.y, 'voice');   // latch(onset − 100 ms): valid even over empty canvas
  const tgt = L.tgt;
  if (tgt && /^(menu|dock|hist):/.test(tgt)) return activate(tgt, L);
  if (D.menuOpen || D.histOpen) return 'noop:click-outside-overlay';
  if (tgt === 'canvas') return canvasClick(L);
  return 'noop:no-target';
}
export function togglePause() {
  if (S.restReason === 'manual') exitRest('manual'); else if (S.restReason) { S.restReason = 'manual'; logEvent('rest-manual-override'); } else enterRest('manual');
}
export function setMode(m, why) {
  if (S.mode === m) return; S.mode = m; clearCandidates('cleared'); bumpEpoch(); HUD.voicedT.length = 0; HUD.cmdT.length = 0; HUD.start = performance.now();
  document.querySelectorAll('input[name=mode]').forEach(r => { r.checked = r.value === m; });
  logEvent('mode', { mode: m, why: why || 'user' }); announce(m === 'rest' ? 'Chế độ Nghỉ giọng: mở và khép hàm để xác nhận.' : 'Chế độ Có tiếng.'); emit('mode', m);
}

// ====================================================================================
// media start / stop
// ====================================================================================
async function createLandmarker() {
  const mp = await import('./vendor/mediapipe/vision_bundle.mjs');   // dynamic so a missing vendor file gives a readable error instead of a dead page
  const fileset = await mp.FilesetResolver.forVisionTasks('./vendor/mediapipe/wasm');
  const opts = d => ({ baseOptions: { modelAssetPath: './vendor/mediapipe/face_landmarker.task', delegate: d }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
  try { lm = await mp.FaceLandmarker.createFromOptions(fileset, opts(IMPL.MP_DELEGATE)); LOG.perf.delegate = IMPL.MP_DELEGATE; }
  catch (e) { logEvent('delegate-fallback', { from: IMPL.MP_DELEGATE, msg: String(e && e.message || e) }); lm = await mp.FaceLandmarker.createFromOptions(fileset, opts('CPU')); LOG.perf.delegate = 'CPU'; }
}
export async function startMedia() {
  if (S.mediaOn || S.starting) return true; S.starting = true; setSys('Đang xin quyền camera + mic…', 'warn');
  const g = ++gen;
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: IMPL.CAMERA.width }, height: { ideal: IMPL.CAMERA.height }, frameRate: { ideal: IMPL.CAMERA.frameRate } },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    trackList = camStream.getTracks();
    LOG.perf.camSettings = camStream.getVideoTracks()[0].getSettings(); LOG.perf.micSettings = camStream.getAudioTracks()[0].getSettings();
    A.micLatencyMs = (LOG.perf.micSettings.latency || 0) * 1000;
    actx = new AudioContext({ sampleRate: VJ.SR }); await actx.resume();
    await actx.audioWorklet.addModule('./tap-worklet.js');
    const src = actx.createMediaStreamSource(new MediaStream(camStream.getAudioTracks()));
    node = new AudioWorkletNode(actx, 'tap'); framer = VJ.Framer(onAudioFrame); RAW.n = 0; RAW.chunkStart = 0; RAW.buf.fill(0);
    // raw PCM ring fed in parallel with VJ.Framer (which stays unchanged and still feeds MFCC with pre-emphasised frames)
    node.port.onmessage = e => {
      const x = e.data.x, size = RAW.buf.length; RAW.chunkStart = RAW.n;
      for (let i = 0; i < x.length; i++) RAW.buf[(RAW.n + i) % size] = x[i];
      RAW.n += x.length;
      framer.push(x, { tAudio: e.data.t, tPerf: performance.now() });
    };
    const mute = actx.createGain(); mute.gain.value = 0; src.connect(node); node.connect(mute); mute.connect(actx.destination);
    analyser = actx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.6; src.connect(analyser);
    LOG.perf.audioCtx = { sampleRate: actx.sampleRate, baseLatency: actx.baseLatency };
    video = $('cam'); video.srcObject = new MediaStream(camStream.getVideoTracks()); await video.play();
    if (video.requestVideoFrameCallback) { const cb = (n, m) => { if (g !== gen) return; vfMeta = m; video.requestVideoFrameCallback(cb); }; video.requestVideoFrameCallback(cb); }
    setSys('Đang nạp mô hình mặt (tự host)…', 'warn');
    await createLandmarker();
    S.mediaOn = true; S.faceSeen = false; S.mediaT0 = performance.now(); A.floorT0 = S.mediaT0; SEG.reset(true); A.ctx = null; A.prevEndN = null; P.leashOn = false; S.clutch = null; MOUTH.reset();
    P.lastValidWall = performance.now(); S.restReason = null; HUD.start = performance.now(); refreshTargets();
    setSys('Đang chạy. Camera + mic bật; dữ liệu chỉ ở bộ nhớ trang.', 'ok'); logEvent('media-start', { delegate: LOG.perf.delegate });
    emit('media', { on: true }); S.starting = false; return true;
  } catch (e) {
    S.starting = false; stopMedia('start-failed'); setSys('Không bật được: ' + (e && e.message || e), 'bad'); alertSr('Không bật được camera hoặc mic.'); logEvent('media-error', { msg: String(e && e.message || e) }); return false;
  }
}
export function stopMedia(reason) {
  gen++; S.mediaOn = false; S.recentering = null; S.clutch = null; P.pendingJump = null; clearCandidates('cleared'); hist.length = 0; closeMenu(true); closeHistory('stop', true);
  for (const t of trackList) { try { t.stop(); } catch (e) { /* ignore */ } }
  try { if (node) { node.port.onmessage = null; node.disconnect(); } } catch (e) { /* ignore */ }
  try { if (actx) actx.close(); } catch (e) { /* ignore */ }
  try { if (lm) lm.close(); } catch (e) { /* ignore */ }
  if (video) video.srcObject = null;
  const live = trackList.filter(t => t.readyState === 'live').length;
  node = null; actx = null; analyser = null; lm = null; framer = null; A.gateOpen = false; A.voicedNow = false; A.ctx = null; SEG.reset(true); MOUTH.reset(); S.faceSeen = false;
  logEvent('media-stop', { reason, liveTracks: live }); emit('media', { on: false, liveTracks: live });
  if (reason !== 'start-failed') setSys('Đã dừng camera + mic (track còn chạy: ' + live + ').', live ? 'bad' : 'ok');
  return live;
}
export const liveTrackCount = () => trackList.filter(t => t.readyState === 'live').length;
export const getAnalyser = () => analyser;

// ====================================================================================
// main loop
// ====================================================================================
let lastVT = -1, lastTick = 0, frameNo = 0;
function tick() {
  requestAnimationFrame(tick);
  const wall = performance.now(); frameNo++;
  if (lastTick && PERF.on && document.visibilityState === 'visible' && wall - lastTick > IMPL.STALL_MS) PERF.stalls.push({ t: wall, gap: wall - lastTick });
  lastTick = wall;
  if (wall - PERF.rate.last >= 1000) { PERF.rate.cam = PERF.rate.camN; PERF.rate.audio = PERF.rate.audioN; PERF.rate.camN = 0; PERF.rate.audioN = 0; PERF.rate.last = wall; }
  if (S.mediaOn && lm && video && video.readyState >= 2 && video.currentTime !== lastVT) {   // newest frame only, once per rAF
    lastVT = video.currentTime;
    const t0 = performance.now(); let res = null;
    try { res = lm.detectForVideo(video, t0); } catch (e) { PERF.errors++; logEvent('infer-error', { msg: String(e && e.message || e) }); }
    const t1 = performance.now();
    let tCap = t1; if (vfMeta && vfMeta.captureTime && vfMeta.captureTime <= t1 && t1 - vfMeta.captureTime < 300) tCap = vfMeta.captureTime;
    PERF.rate.camN++;
    if (PERF.on) { PERF.camT.push(t1); PERF.infer.push({ t: t1, ms: t1 - t0 }); PERF.captureProxyMs.push(t1 - tCap); }
    onDetection(res, tCap, t1, t1 - t0);
  }
  if (S.mediaOn) sampleLuma(wall);
  zoneUpdate(wall); resolvePending(wall);
  if (marker.on && marker.until && wall > marker.until) marker.on = false;
  render(wall);
}

// ====================================================================================
// render: overlay + live panels
// ====================================================================================
const ov = $('ov').getContext('2d');
const TAU = Math.PI * 2;
function arcRing(g, x, y, r, w, col) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
// small text box next to a point, kept inside the viewport (lines: [text, colour?])
function labelBox(g, x, y, lines, col) {
  g.save(); g.font = '700 12px system-ui, sans-serif';
  const w = Math.max(...lines.map(l => Math.ceil(g.measureText(l[0]).width))) + 12, h = lines.length * 16 + 6;
  let bx = x + 26, by = y + 22; if (bx + w > STAGE.W - 4) bx = x - 26 - w; if (by + h > STAGE.H - 4) by = y - 22 - h; bx = clamp(bx, 4, STAGE.W - w - 4); by = clamp(by, 4, STAGE.H - h - 4);
  g.fillStyle = PCOL.bg + 'f0'; g.fillRect(bx, by, w, h); g.strokeStyle = col; g.lineWidth = 1.5; g.strokeRect(bx, by, w, h);
  lines.forEach((l, i) => { g.fillStyle = l[1] || PCOL.text; g.fillText(l[0], bx + 6, by + 14 + i * 16); }); g.restore();
}
// Clutch overlay (ga §3): double ring + lock glyph at the anchor + a head-direction needle ≤ 48 px (NOT a second full-screen cursor) with the remaining neck margin.
function drawClutch(g, k) {
  const x = k.x, y = k.y, re = k.kind === 'Reanchor', ratio = P.offNow.ratio, o = P.offNow;
  const warnNow = Math.abs(o.yaw) >= C.OFF_WARN_DEG || Math.abs(o.pitch) >= C.OFF_WARN_DEG * C.OFF_MAX_PITCH_DEG / C.OFF_MAX_YAW_DEG, over = ratio > 1;
  const col = re ? PCOL.armed : PCOL.warn, needleCol = over ? PCOL.err : warnNow ? PCOL.warn : PCOL.muted;
  g.save(); g.lineCap = 'round';
  for (const [lw, c] of [[7, PCOL.bg + 'd9'], [3, col]]) { g.lineWidth = lw; g.strokeStyle = c; g.setLineDash([]); g.beginPath(); g.arc(x, y, 12, 0, TAU); g.stroke(); g.setLineDash([5, 4]); g.beginPath(); g.arc(x, y, 19, 0, TAU); g.stroke(); }
  g.setLineDash([]); g.fillStyle = col; g.fillRect(x - 4.5, y - 1, 9, 7); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 1, 3.5, Math.PI, 0); g.stroke();
  if (re && k.progress > 0) { g.strokeStyle = PCOL.armed; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + k.progress * TAU); g.stroke(); }
  if (!re) {      // needle toward where the head points now (offset-free mapping); length grows with the offset, colour warns at ≥ 12° and when release would be refused
    const hx = mapX(P.fyaw) - x, hy = mapY(P.fpitch) - y, d = Math.hypot(hx, hy);
    if (d > 3) { const len = 8 + 40 * Math.min(1, ratio), ux = hx / d, uy = hy / d, ex = x + ux * (19 + len), ey = y + uy * (19 + len);
      g.strokeStyle = needleCol; g.fillStyle = needleCol; g.lineWidth = 3; g.beginPath(); g.moveTo(x + ux * 19, y + uy * 19); g.lineTo(ex, ey); g.stroke();
      g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - ux * 7 - uy * 4, ey - uy * 7 + ux * 4); g.lineTo(ex - ux * 7 + uy * 4, ey - uy * 7 - ux * 4); g.closePath(); g.fill(); }
  }
  g.restore();
  const faceOk = performance.now() - P.lastValidWall <= C.FACE_LOST_LOCK_MS, lines = [];
  if (re) { lines.push([`NEO LẠI… ${Math.round(k.progress * 100)}%`, PCOL.armed], [k.why, PCOL.text]); }
  else {
    lines.push(['KHÓA · ee hoặc oo để nhả', PCOL.warn]);
    if (!faceOk) lines.push(['Chưa thấy mặt · vẫn khóa', PCOL.err]);
    else { const dom = Math.abs(o.yaw) / C.OFF_MAX_YAW_DEG >= Math.abs(o.pitch) / C.OFF_MAX_PITCH_DEG, deg = Math.abs(dom ? o.yaw : o.pitch), lim = dom ? C.OFF_MAX_YAW_DEG : C.OFF_MAX_PITCH_DEG;
      lines.push([`Lệch ${dom ? 'ngang' : 'dọc'} ${deg.toFixed(0)}° / giới hạn ${lim}° · còn ${Math.max(0, lim - deg).toFixed(0)}°`, needleCol]);
      if (over) lines.push(['Quá xa điểm khóa: quay đầu gần lại', PCOL.err]); else if (warnNow) lines.push(['Sắp hết dải cổ: nên nhả sớm', PCOL.warn]); }
  }
  labelBox(g, x, y, lines, col);
}
// pointer: 22 px ring, 3 px stroke, colour by state + a text tag so colour is never the only cue (WCAG 1.4.1)
function drawPointer(g, wall) {
  if (!S.mediaOn) return;
  if (S.clutch) { drawClutch(g, S.clutch); return; }
  const lk = lockReason();
  let state = 'idle', tag = '';
  if (S.restReason) { state = 'locked'; tag = 'NGHỈ'; }
  else if (S.recentering) { state = 'locked'; tag = 'đặt lại tâm'; }
  else if (lk === 'face-lost') { state = 'err'; tag = 'MẤT MẶT'; }
  else if (lk === 'outside-zone') { state = 'err'; tag = 'NGOÀI VÙNG'; }
  else if (lk) { state = 'locked'; tag = 'chặn lệnh'; }
  else if (D.phase === 'Preview') { state = 'preview'; tag = 'B'; } else if (D.phase === 'Armed') { state = 'armed'; tag = 'A'; }
  if (!lk && S.mode === 'rest') {
    if (wall < J.vetoFlashUntil) { state = 'err'; tag = 'VETO! có tiếng'; } else if (J.state === 'open') tag = J.progress >= 1 ? 'Há… khép lại' : 'Há…'; else if (J.state === 'closing') tag = 'Khép chốt';
  }
  const col = PCOL[state], x = P.x, y = P.y;
  arcRing(g, x, y, 9.5, 6, PCOL.bg + 'd9');               // dark halo: readable over ink and over panels
  g.save(); if (state === 'err' || state === 'locked') g.setLineDash([4, 3]); arcRing(g, x, y, 9.5, 3, col); g.restore();
  const prog = S.recentering ? (S.recentering.progress || 0) : S.restReason && S.restReason !== 'manual' ? (P.restProgress || 0) : S.mode === 'rest' && J.state !== 'idle' ? J.progress : 0;
  if (prog > 0) { g.strokeStyle = S.mode === 'rest' && J.state !== 'idle' && !S.recentering && !S.restReason ? PCOL.up : PCOL.warn; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + prog * TAU); g.stroke(); }
  if (tag) {
    g.font = '700 12px system-ui, sans-serif'; const w = Math.ceil(g.measureText(tag).width) + 10;
    let tx = x + 18, ty = y - 24; if (tx + w > STAGE.W - 4) tx = x - 18 - w; if (ty < 4) ty = y + 12;
    g.fillStyle = PCOL.bg + 'e6'; g.fillRect(tx, ty, w, 18); g.fillStyle = col; g.fillText(tag, tx + 5, ty + 13);
  }
}
function render(wall) {
  const g = ov, cvs = $('ov'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cvs.width, cvs.height); g.setTransform(STAGE.dpr, 0, 0, STAGE.dpr, 0, 0);
  emit('draw', g);
  const up = undoPreview(); if (up) drawUndoPreview(g, up);
  if (D.phase === 'Preview' && D.A) { g.save(); g.strokeStyle = COLORS[D.color]; g.lineWidth = WIDTHS[D.width]; g.setLineDash([8, 6]); strokeShape(g, D.tool, D.A, [P.x, P.y]); g.restore(); g.fillStyle = PCOL.text; g.beginPath(); g.arc(D.A[0], D.A[1], 5, 0, 7); g.fill(); }
  if (marker.on) {   // ghost dot at the latched point (onset − 100 ms) while a candidate command is being decided
    g.save(); g.globalAlpha = 0.35; g.fillStyle = PCOL.idle; g.beginPath(); g.arc(marker.x, marker.y, 8, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = PCOL.idle; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.arc(marker.x, marker.y, 14, 0, TAU); g.stroke(); g.setLineDash([]);
  }
  drawPointer(g, wall);
  const h = S.mediaOn && !S.clutch ? hitTest(P.x, P.y) : null, he = h ? h.el : null;
  if (he !== hovEl) { if (hovEl) hovEl.classList.remove('hov'); if (he) he.classList.add('hov'); hovEl = he; }
  if (frameNo % IMPL.DIAG_EVERY_N_FRAMES) return;
  renderLive(wall);
}
let hovEl = null;
const sm = (id, v) => { $(id).style.width = Math.round(clamp(v, 0, 1) * 100) + '%'; };
const txt = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
const LOCK_VI = { 'no-media': 'chưa bật camera + mic', 'rest-manual': 'đang tạm dừng', 'rest-turn': 'nghỉ (quay đầu ra ngoài vùng)', 'rest-face-lost': 'nghỉ (mất mặt)', recentering: 'đang lấy lại tâm',
  'not-calibrated': 'chưa hiệu chỉnh', 'waiting-face': 'chờ khung mặt đầu tiên', 'face-lost': 'mất mặt', 'outside-zone': 'đầu ngoài vùng làm việc' };
const setChip = (id, cls, txtv) => { const e = $(id), k = cls + '|' + txtv; if (e.dataset.k !== k) { e.dataset.k = k; e.className = 'chip ' + cls; e.textContent = txtv; } };
// keep aria-pressed of the toolbar and menu in sync with the drawing state (accent fill + underline = selected)
function syncToolUi() {
  const want = new Set(['menu:' + D.tool, 'menu:c' + D.color, 'menu:w' + D.width]);
  document.querySelectorAll('[data-id^="menu:"]').forEach(el => {
    const id = el.dataset.id; if (!/^menu:(Move|Line|Circle|c\d|w\d)$/.test(id)) return;
    const v = want.has(id) ? 'true' : 'false'; if (el.getAttribute('aria-pressed') !== v) el.setAttribute('aria-pressed', v);
  });
}
// the big label of "Máy đang nghe", independent of whether a command is accepted (owner decision 4)
function listenView(wall) {
  const lv = A.liveLabel, res = A.result && wall < A.result.until ? A.result : null, pct = v => Math.round(clamp(v, 0, 1) * 100);
  if (S.mode === 'rest' && wall < J.vetoFlashUntil) return { cls: 'hear bad', big: '⚠ Có tiếng nói', conf: 'veto', cap: 'đang chặn cử chỉ hàm câm' };
  if (res) { const lab = res.label || (lv >= 0 ? LABELS[lv] : ''); return { cls: res.ok ? 'hear good' : 'hear bad', big: (res.ok ? '✓ ' : '✗ ') + (lab ? lab + ' · ' : '') + (res.ok ? 'ĐÃ NHẬN' : 'BỊ LOẠI'), conf: res.text, cap: '' }; }
  if (!A.gateOpen && lv < 0) return { cls: 'hear', big: '· im lặng', conf: '—', cap: S.mode === 'rest' ? 'Nghỉ giọng: mic chỉ để veto' : 'chờ lệnh' };
  if (!A.voicedNow && lv < 0) return { cls: 'hear unsure', big: '~ tiếng ồn', conf: `SFM ${A.sfm == null ? '—' : A.sfm.toFixed(2)}`, cap: 'to hơn sàn nhưng chưa có cao độ (mưa/quạt/gõ phím?)' };
  if (!S.cal.model) return { cls: 'hear voiced', big: 'có tiếng', conf: `cao độ ${A.yin.show.toFixed(2)}`, cap: 'chưa có mẫu âm (làm hiệu chỉnh)' };
  if (lv >= 0) return { cls: 'hear voiced', big: LABELS[lv] + ' ?', conf: pct(A.livePost[lv]) + '%', cap: 'tạm đoán, chưa chốt' };
  return { cls: 'hear unsure', big: '? chưa chắc', conf: '—', cap: 'có tiếng nhưng nhãn chưa ổn định' };
}
function renderLive(wall) {
  const fok = S.mediaOn && wall - P.lastValidWall <= C.FACE_LOST_LOCK_MS;
  const fi = $('faceInd'); fi.textContent = fok ? 'Có mặt' : S.mediaOn ? 'Mất mặt' : 'Chưa bật'; fi.className = 'pill' + (fok ? ' ok' : S.mediaOn ? ' bad' : '');
  const lk = lockReason(), k = S.clutch, si = $('stateInd');
  const st = k ? (k.kind === 'Held' ? ['Đã khóa', 'warn'] : ['Neo lại…', 'ok']) : S.restReason ? ['Nghỉ', 'bad'] : lk ? ['Chặn lệnh', 'bad'] : S.mode === 'rest' ? ['Hàm câm', 'ok'] : ['Đang trỏ', 'ok'];
  si.textContent = st[0]; si.className = 'pill ' + st[1]; si.title = lk ? 'Chặn lệnh: ' + (LOCK_VI[lk] || lk) : 'Trạng thái con trỏ';
  // status chips (top-left): camera, mic, face, calibration. Shape + text carry the state, not colour alone.
  setChip('chipCam', S.mediaOn ? 'ok' : S.starting ? 'warn' : 'off', S.mediaOn ? 'Camera bật' : S.starting ? 'Đang bật…' : 'Camera tắt');
  setChip('chipMic', S.mediaOn ? 'ok' : S.starting ? 'warn' : 'off', S.mediaOn ? 'Mic bật' : S.starting ? 'Đang bật…' : 'Mic tắt');
  setChip('chipFace', fok ? 'ok' : S.mediaOn ? 'bad' : 'off', fok ? 'Có mặt' : S.mediaOn ? 'Mất mặt' : 'Chưa có mặt');
  setChip('chipCal', calibrated() ? 'ok' : 'warn', calibrated() ? 'Đã hiệu chỉnh' : 'Chưa hiệu chỉnh');
  const pct = v => Math.round(clamp(v || 0, 0, 1) * 100);
  let msg = '';
  if (S.recentering) msg = `Nhìn giữa màn hình, giữ yên… ${pct(S.recentering.progress)}%`;
  else if (S.restReason === 'manual') msg = 'Tạm dừng. Bấm nút Tạm dừng để tiếp tục.';
  else if (S.restReason) msg = `Nghỉ (${S.restReason}). Giữ đầu yên 1 s trong vùng để lấy lại tâm… ${pct(P.restProgress)}%`;
  else if (k && k.kind === 'Reanchor') msg = `Giữ đầu yên để nhả… ${pct(k.progress)}% · ${k.why}`;
  else if (k) msg = fok ? 'Đã khóa · quay về nhìn màn hình rồi nói ee hoặc oo để nhả' : 'Chưa thấy mặt · vẫn khóa';
  else if (lk && lk !== 'no-media') msg = 'Chặn lệnh: ' + (LOCK_VI[lk] || lk);
  else if (Math.abs(S.off.yaw) >= C.OFF_WARN_DEG || Math.abs(S.off.pitch) >= C.OFF_WARN_DEG * C.OFF_MAX_PITCH_DEG / C.OFF_MAX_YAW_DEG) msg = `Con trỏ lệch tâm ${Math.abs(S.off.yaw).toFixed(0)}°/${Math.abs(S.off.pitch).toFixed(0)}°. Dùng menu → Đặt lại tâm khi tiện.`;
  const smEl = $('stateMsg'); smEl.hidden = !msg; if (msg && smEl.textContent !== msg) smEl.textContent = msg;
  $('btnStart').disabled = S.mediaOn || S.starting; $('btnStop').disabled = !S.mediaOn; $('btnPause').disabled = !S.mediaOn; $('btnRecenter').disabled = !S.mediaOn;
  $('btnPause').setAttribute('aria-pressed', S.restReason === 'manual' ? 'true' : 'false');
  // fixed buttons: Khoá/Nhả (native, never a head-pointer target), Undo with its priority label, Redo, history count
  const lockBtn = $('btnLock'); lockBtn.setAttribute('aria-pressed', k ? 'true' : 'false'); lockBtn.disabled = !S.mediaOn || (!k && !!(S.restReason || S.recentering || D.menuOpen || D.histOpen)) || (k && k.kind === 'Reanchor');
  txt('btnLockLbl', k ? 'Nhả' : 'Khoá');
  txt('btnUndoLbl', undoLabel()); $('btnUndo').disabled = !k && !D.menuOpen && !D.histOpen && D.phase === 'Move' && !HIS.shapes.length;
  $('btnRedo').disabled = !HIS.redoCount; $('btnHistory').disabled = !HIS.shapes.length && !D.histOpen; $('btnHistory').setAttribute('aria-pressed', D.histOpen ? 'true' : 'false');
  const chainOn = HIS.shapes.length > 0 && wall < UNDO.chainUntil, ch = $('undoChain'); ch.hidden = !chainOn;
  if (chainOn) { txt('undoChainTxt', `Đã xóa · nói “oo” tiếp để xóa #${HIS.shapes.length} (${((UNDO.chainUntil - wall) / 1000).toFixed(1)} s)`); sm('undoChainBar', (UNDO.chainUntil - wall) / C.UNDO_CHAIN_MS); }
  syncToolUi(); renderHistoryUi();
  $('poseTxt').textContent = `yaw ${P.yawRel.toFixed(1)}° · pitch ${P.pitchRel.toFixed(1)}° · lệch tâm ${S.off.yaw.toFixed(1)}°/${S.off.pitch.toFixed(1)}° · ${P.inferMs.toFixed(0)} ms`;
  $('jawVal').textContent = P.jaw.toFixed(2); sm('jawBar', P.jaw); sm('strBar', P.stretch); sm('pucBar', P.pucker);
  const showT = S.mode === 'rest' && S.cal.mouthReady;
  for (const [id, f] of [['mArm', C.REST_ARM_FRACTION], ['mReset', C.REST_RESET_FRACTION]]) { const e = $(id); e.style.display = showT ? '' : 'none'; if (showT) e.style.left = clamp(S.cal.baseline.jaw + f * S.cal.amp.jaw, 0, 1) * 100 + '%'; }
  // hear box: 3 tiers (big label + confidence + caption), per-class bars with the 75% line, mouth line, ticker of the last 3 recognitions
  if (!H.hearFlash || wall > H.hearFlash.until) { H.hearFlash = null; const v = listenView(wall); $('hearBox').className = v.cls; txt('hear', v.big); txt('hearConf', v.conf); txt('hearCap', v.cap || '\u00a0'); }
  const lv = A.liveLabel;
  for (let c = 0; c < 3; c++) { sm('cmb' + c, A.livePost[c]); txt('cmv' + c, pct(A.livePost[c]) + '%'); const el = $('cm' + c); el.dataset.lead = String(c === lv); el.dataset.odd = String(c === lv && S.cal.model && A.liveD2[c] > C.D2_FACTOR); txt('cmo' + c, c === lv && A.liveD2[c] > C.D2_FACTOR ? '! lạ' : ''); }
  const pm = P.mouth; txt('mouthLine', pm.why ? 'Miệng: ' + pm.why : S.cal.mouth ? `Miệng: ${pm.cls || '—'} ${pct(pm.conf)}%${pm.open ? ' · mở' : ''}${pm.talking ? ' · đang nói' : ''}` : 'Miệng: chưa có mẫu cá nhân (hiệu chỉnh bước 7)');
  for (let i = 0; i < IMPL.TICKER_ROWS; i++) {
    const it = TICKER[i], li = $('tk' + i), old = it && wall - it.t > IMPL.TICKER_TTL_MS;
    txt('tkt' + i, it ? it.text : (i ? '' : 'chưa có lệnh nào')); txt('tkh' + i, it ? it.hint : ''); li.dataset.ok = it ? String(it.ok) : 'none'; li.dataset.old = String(!!old);
  }
  // live gate numbers: level vs floor, voicing score bar, spectral flatness vs the room baseline
  const above = A.db - A.floor, lvPct = v => clamp((v + 100) / 90, 0, 1) * 100 + '%', nb = SEG.noise.sfmBase();
  $('hearLvl').textContent = `${A.db.toFixed(0)} dB · sàn ${A.floor.toFixed(0)} · ${above >= 0 ? '+' : ''}${above.toFixed(1)}`;
  sm('lvlBar', (A.db + 100) / 90); $('lvlFloor').style.left = lvPct(A.floor); $('lvlOpen').style.left = lvPct(A.floor + C.ENERGY_OPEN_DB);
  $('lvlBar').style.background = A.gateOpen ? 'var(--vj-state-open)' : 'var(--p-class-up)';
  sm('yinBar', A.yin.show); $('yinBar').style.background = A.yin.show >= C.YIN_OPEN_SCORE ? 'var(--vj-state-open)' : A.yin.show >= C.YIN_CLOSE_SCORE ? 'var(--vj-state-warn)' : 'var(--vj-accent)';
  $('yinOpenMark').style.left = C.YIN_OPEN_SCORE * 100 + '%'; $('yinCloseMark').style.left = C.YIN_CLOSE_SCORE * 100 + '%';
  $('hearYin').textContent = `cao độ ${A.yin.show.toFixed(2)}${A.yin.lag ? ' · ~' + (VJ.SR / A.yin.lag).toFixed(0) + ' Hz' : ''}`;
  $('hearSfm').textContent = `SFM ${A.sfm == null ? '—' : A.sfm.toFixed(2)} · nền ${nb.B == null ? '—' : nb.B.toFixed(2)}${nb.ok ? ` (ngưỡng <${(nb.B - C.SFM_REL_MARGIN).toFixed(2)})` : ' (chưa đủ nền)'}`;
  $('hearDetail').textContent = `mức ${A.db.toFixed(0)} dB · sàn ${A.floor.toFixed(0)} dB · hơn sàn ${above >= 0 ? '+' : ''}${above.toFixed(1)} dB (strong ≥ +${C.ENERGY_OPEN_DB}, giữ ≥ +${C.ENERGY_HOLD_DB}) · hop giữ ${A.voicedNow ? 'có' : 'không'} · ${SEG.running ? 'đang có burst' : SEG.quarantined ? 'cách ly (chờ hết tiếng)' : 'rảnh'}\n`
    + `cao độ (1−CMND) ${A.yin.show.toFixed(2)} (mở ≥${C.YIN_OPEN_SCORE}, giữ ≥${C.YIN_CLOSE_SCORE})\n`
    + `SFM ${A.sfm == null ? '—' : A.sfm.toFixed(2)}; nền B=${nb.B == null ? '—' : nb.B.toFixed(2)} MAD=${nb.mad == null ? '—' : nb.mad.toFixed(2)} n=${nb.n} ${nb.ok ? 'dùng được' : 'bỏ qua SFM'}; loại khi trung vị burst ≥ B − ${C.SFM_REL_MARGIN}${C.SFM_VETO_ON ? '' : ' (đang TẮT)'}`;
  // calibration banner + rejection reasons
  const missing = calibrationMissing(); $('calBanner').hidden = missing.length === 0 || !$('calCard').hidden; $('calMissing').textContent = missing.length ? 'Còn thiếu: ' + missing.join(', ') : '';
  const rk = Object.entries(REJ).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $('rejList').innerHTML = rk.length ? rk.map(([key, n]) => `<div><b>${n}</b> × ${key} <span class="cap">${REASON_VI[key] || ''}${HINT_VI[key] ? ' — ' + HINT_VI[key] : ''}</span></div>`).join('') : '<span class="cap">chưa có</span>';
  // HUD 120 s
  const cut = wall - C.HUD_WINDOW_MS; while (HUD.voicedT.length && HUD.voicedT[0] < cut) HUD.voicedT.shift(); while (HUD.cmdT.length && HUD.cmdT[0] < cut) HUD.cmdT.shift();
  const win = Math.max(1000, Math.min(C.HUD_WINDOW_MS, wall - HUD.start)), vs = HUD.voicedT.length * 0.01, frac = vs * 1000 / win, cpm = HUD.cmdT.length / (win / 60000);
  const warn = cpm > C.HUD_VOICE_CMD_PER_MIN_WARN || frac > C.HUD_GATE_OPEN_FRACTION_WARN;
  $('hudTxt').textContent = `Giọng ${(vs / (win / 60000)).toFixed(1)} s/phút · ${cpm.toFixed(1)} lệnh/phút${warn ? ' · vượt mốc' : ''}`;
  const hud = $('hud'); hud.classList.toggle('warn', warn);
  hud.title = `Có tiếng ${(vs / (win / 60000)).toFixed(1)} s/phút (${(frac * 100).toFixed(1)}% thời gian) · lệnh giọng ${cpm.toFixed(1)}/phút. ` + (warn ? 'Vượt mốc HUD (>10 lệnh/phút hoặc >10% gate mở). ' : '') + 'Chỉ báo dùng giọng, không phải ngưỡng an toàn.';
  $('drawTxt').textContent = `Vẽ: ${D.tool}/${D.phase} · hình ${D.shapes.length} (làm lại ${HIS.redoCount}) · màu ${COLOR_NAMES[D.color]} · nét ${WIDTHS[D.width]}px · chế độ ${S.mode === 'voice' ? 'Có tiếng' : 'Nghỉ giọng'} · camera ${PERF.rate.cam}/s · âm ${PERF.rate.audio}/s`;
  if (DRAWER.open && DRAWER.tab === 'signal') { drawLevel(); drawSpec(); }
}
// size a graph canvas to its CSS box in device pixels; returns null while its tab is hidden (zero size)
function fitGraph(c) {
  const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null;
  const pw = Math.round(w * STAGE.dpr), ph = Math.round(h * STAGE.dpr); if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
  const g = c.getContext('2d'); g.setTransform(STAGE.dpr, 0, 0, STAGE.dpr, 0, 0); g.clearRect(0, 0, w, h); return { g, W: w, Hh: h };
}
function drawLevel() {
  const f = fitGraph($('lvl')); if (!f) return;
  const { g, W, Hh } = f, y = db => Hh - clamp((db + 100) / 90, 0, 1) * Hh;
  g.strokeStyle = PCOL.grid; g.globalAlpha = 0.45; g.lineWidth = 1; g.fillStyle = PCOL.muted; g.font = '10px system-ui, sans-serif';
  for (const d of [-80, -60, -40, -20]) { g.beginPath(); g.moveTo(0, y(d)); g.lineTo(W, y(d)); g.stroke(); g.fillText(d + ' dB', 2, y(d) - 2); }
  g.globalAlpha = 1;
  const n = LVL.length, step = W / 300, X = i => W - (n - i) * step;
  const line = (arr, off, color, dash, lw) => { g.beginPath(); arr.forEach((d, i) => { const x = X(i); i ? g.lineTo(x, y(d + off)) : g.moveTo(x, y(d + off)); }); g.strokeStyle = color; g.lineWidth = lw; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  line(FLR, 0, PCOL.floor, [2, 3], 1.5);                       // adaptive floor (dotted)
  line(FLR, C.ENERGY_OPEN_DB, PCOL.warn, [5, 4], 1.5);         // strong threshold = floor + ENERGY_OPEN_DB (dashed)
  g.beginPath(); LVL.forEach((d, i) => { const x = X(i); i ? g.lineTo(x, y(d)) : g.moveTo(x, y(d)); });
  g.strokeStyle = A.gateOpen ? PCOL.armed : PCOL.up; g.lineWidth = 2; g.stroke();   // level (solid)
}
function drawSpec() {
  const f = fitGraph($('spec')); if (!f || !analyser) return;
  const { g, W, Hh } = f, buf = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(buf);
  const bars = 32, maxBin = Math.floor(buf.length * 4000 / (actx.sampleRate / 2));
  g.fillStyle = PCOL.up;
  for (let b = 0; b < bars; b++) { let v = 0; const a = Math.floor(b * maxBin / bars), e = Math.max(a + 1, Math.floor((b + 1) * maxBin / bars)); for (let k = a; k < e; k++) v = Math.max(v, buf[k]);
    const h = v / 255 * Hh; g.globalAlpha = PCOL.specA + (1 - PCOL.specA) * v / 255; g.fillRect(b * W / bars + 1, Hh - h, W / bars - 2, h); }
  g.globalAlpha = 1;
}
export function flashHear(ok, text, ms = 1200) {
  const box = $('hearBox'); $('hear').textContent = text; $('hearConf').textContent = ok ? 'ĐÚNG ✓' : 'SAI ✗'; $('hearCap').textContent = '\u00a0'; box.className = 'hear ' + (ok ? 'good' : 'bad'); H.hearFlash = { until: performance.now() + ms };
}

// ====================================================================================
// live tuning panel (collapsible, right column). Every change applies at once to C and is logged in window.__h4.tuning.
// ====================================================================================
const TUNE = [
  { g: 'Con trỏ đầu', key: 'YAW_RANGE_DEG', label: 'Dải yaw ± (độ)', min: 15, max: 35, step: 1 },
  { key: 'PITCH_UP_DEG', label: 'Pitch lên (độ)', min: 6, max: 16, step: 1 },
  { key: 'PITCH_DOWN_DEG', label: 'Pitch xuống (độ)', min: 8, max: 22, step: 1 },
  { key: 'ONE_EURO_MIN_CUTOFF_HZ', label: 'One Euro min-cutoff (Hz)', min: 0.1, max: 2, step: 0.05 },
  { key: 'ONE_EURO_BETA', label: 'One Euro beta (1/độ)', min: 0, max: 0.2, step: 0.005 },
  { key: 'LEASH_PX', label: 'Dây buộc / vùng chết (px)', min: 0, max: 10, step: 0.5 },
  { key: 'MAGNET_PX', label: 'Từ tính (px, tối đa 24)', min: 0, max: 24, step: 1 },
  { g: 'Khóa / nhả', key: 'REANCHOR_STABLE_MS', label: 'Giữ yên để nhả (ms)', min: 100, max: 1000, step: 50 },
  { key: 'REANCHOR_SWING_DEG', label: 'Dao động cho phép (độ)', min: 1, max: 6, step: 0.5 },
  { key: 'OFF_WARN_DEG', label: 'Cảnh báo lệch tâm ≥ (độ)', min: 6, max: 20, step: 1 },
  { g: 'Cổng âm', key: 'ENERGY_OPEN_DB', label: 'Hop mạnh ở sàn + (dB)', min: 4, max: 16, step: 0.5 },
  { key: 'ENERGY_HOLD_DB', label: 'Giữ tiếng ở sàn + (dB)', min: 2, max: 12, step: 0.5 },
  { key: 'FLOOR_RISE_MS', label: 'Sàn dâng τ (ms)', min: 200, max: 5000, step: 100 },
  { key: 'YIN_OPEN_SCORE', label: 'YIN mở ≥', min: 0.6, max: 0.95, step: 0.01 },
  { key: 'YIN_CLOSE_SCORE', label: 'YIN giữ ≥', min: 0.5, max: 0.9, step: 0.01 },
  { key: 'VOICED_FRAC_MIN', label: 'Tỉ lệ hop có cao độ ≥', min: 0.2, max: 1, step: 0.05 },
  { key: 'SFM_REL_MARGIN', label: 'SFM: loại khi ≥ nền − biên', min: 0, max: 0.3, step: 0.01 },
  { key: 'SFM_VETO_ON', label: 'Bật loại theo SFM tương đối', bool: true },
  { key: 'D2_FACTOR', label: 'Hệ số d² âm lạ ×p95', min: 1, max: 4, step: 0.1 },
  { g: 'Miệng', key: 'MOUTH_OPEN_S_ON', label: 'Ngưỡng mở (điểm s)', min: 0.05, max: 0.6, step: 0.05 },
];
function tuneLog(key, from, to, by) {
  const L = LOG.tuning, t = +performance.now().toFixed(0), last = L[L.length - 1];
  if (last && last.key === key && last.by === by && t - last.t < IMPL.TUNE_COALESCE_MS) { last.to = to; last.t = t; return; }   // one entry per slider drag
  L.push({ t, key, from, to, by });
}
export function setTune(key, value, by = 'user') {
  const spec = TUNE.find(s => s.key === key); if (!spec) return;
  let v = spec.bool ? !!value : clamp(+value, spec.min, spec.max);
  if (key === 'MAGNET_PX') v = Math.min(24, v);
  const from = C[key]; if (from === v) return; C[key] = v; tuneLog(key, from, v, by);
  // keep dependent constants consistent (each correction is logged as "auto")
  if (key === 'YIN_OPEN_SCORE' && C.YIN_CLOSE_SCORE > v) setTune('YIN_CLOSE_SCORE', v, 'auto');
  if (key === 'YIN_CLOSE_SCORE' && C.YIN_OPEN_SCORE < v) setTune('YIN_OPEN_SCORE', v, 'auto');
  if (key === 'ENERGY_OPEN_DB' && C.ENERGY_HOLD_DB > v) setTune('ENERGY_HOLD_DB', v, 'auto');
  if (key === 'ENERGY_HOLD_DB' && C.ENERGY_OPEN_DB < v) setTune('ENERGY_OPEN_DB', v, 'auto');
  if (key === 'YAW_RANGE_DEG' && C.TURN_LOCK_DEG < v + 6) { const o = C.TURN_LOCK_DEG; C.TURN_LOCK_DEG = v + 6; tuneLog('TURN_LOCK_DEG', o, C.TURN_LOCK_DEG, 'auto'); }
  syncTuneUi();
}
function syncTuneUi() {
  for (const s of TUNE) { const row = $('tune-' + s.key); if (!row) continue; const inp = row.querySelector('input'), out = row.querySelector('b'); if (s.bool) { inp.checked = !!C[s.key]; out.textContent = C[s.key] ? 'bật' : 'tắt'; } else { inp.value = C[s.key]; out.textContent = String(+(+C[s.key]).toFixed(3)); } }
  $('tuneNote').textContent = `Khoá lệnh khi quay > ${C.TURN_LOCK_DEG}° (tự giữ ≥ dải yaw + 6°). Số mặc định v4: yaw 22, pitch +10/−14, min-cutoff 0,5, beta 0,05 (1/độ), dây buộc 4 px, hop mạnh +8 dB, giữ +5 dB.`;
}
export function resetTuning() {
  const init = LOG.constants.initial.fusion; for (const s of TUNE) setTune(s.key, init[s.key], 'reset');
  if (C.TURN_LOCK_DEG !== init.TURN_LOCK_DEG) { const o = C.TURN_LOCK_DEG; C.TURN_LOCK_DEG = init.TURN_LOCK_DEG; tuneLog('TURN_LOCK_DEG', o, C.TURN_LOCK_DEG, 'reset'); syncTuneUi(); }
}
(function buildTuning() {
  const box = $('tuneRows'); let html = '';
  for (const s of TUNE) {
    if (s.g) html += `<div class="tg">${s.g}</div>`;
    html += s.bool ? `<div class="tr bool" id="tune-${s.key}"><label><input type="checkbox" id="tuneIn-${s.key}"> ${s.label}</label> <b></b></div>`
      : `<div class="tr" id="tune-${s.key}"><label for="tuneIn-${s.key}">${s.label}</label><input type="range" id="tuneIn-${s.key}" min="${s.min}" max="${s.max}" step="${s.step}"> <b></b></div>`;
  }
  box.innerHTML = html;
  for (const s of TUNE) { const inp = $('tune-' + s.key).querySelector('input'); inp.addEventListener(s.bool ? 'change' : 'input', () => setTune(s.key, s.bool ? inp.checked : inp.value, 'user')); }
  $('tuneReset').addEventListener('click', resetTuning);
  syncTuneUi();
})();

// ====================================================================================
// wiring
// ====================================================================================
export const H = { C, IMPL, S, P, D, PERF, LOG, STAGE, LABELS, METER, trace, hearFlash: null, TICKER,
  on, emit, setMode, startMedia, stopMedia, recenter, bumpEpoch, refreshTargets, lockReason, histRef, enterRest, exitRest, flashHear, addShape, clearDrawing,
  redrawInk, setCenter, setCalBurstHandler, gateOpenDb, floorDb, seedFloor, attachD2, calibrated, calibrationMissing, setTune, resetTuning, REASON_VI, HINT_VI,
  liveTrackCount, getAnalyser, logEvent, vi, viHint, $, clamp, median, pctl, setSys, floatingRects, freeBox, openDrawer, setDrawer, resizeCanvases,
  // v4
  history: HIS, undoN, redoOp, openHistory, closeHistory, setHistN, confirmHistory, doCancel, activate, holdAt, startReanchor, backToHeld, clearClutch, lockButton, noiseInfo, pushTicker, announce, undoPreview, renderHistoryUi,
  invMapX, invMapY, mapX, mapY, applyTheme: (t, persist) => applyTheme(t, persist),
  live: () => ({ label: A.liveLabel, post: A.livePost.slice(), gate: A.gateOpen, voiced: A.voicedNow, result: A.result, mouth: Object.assign({}, P.mouth) }) };
$('btnStart').addEventListener('click', () => { startMedia(); });
$('btnStop').addEventListener('click', () => { stopMedia('user'); });
$('btnPause').addEventListener('click', () => { if (S.mediaOn) togglePause(); });
$('btnRecenter').addEventListener('click', () => { recenter(); });
$('btnLock').addEventListener('click', () => { const e = lockButton(); logEvent('mouse-ui', { id: 'lock', effect: e }); });
$('rejReset').addEventListener('click', () => { for (const k of Object.keys(REJ)) delete REJ[k]; });
document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', () => { if (r.checked) setMode(r.value, 'user'); }));
// one delegated listener: toolbar, menu tiles, strip chips and history-panel controls (the last two are rebuilt at runtime)
document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-id]'); if (!el || el.disabled) return;
  const ef = activate(el.dataset.id, null); logEvent('mouse-ui', { id: el.dataset.id, effect: ef });
});
document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-id]'); MH.id = el ? el.dataset.id : null; });
document.addEventListener('mouseout', e => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-id]')) MH.id = null; });
$('btnJson').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(LOG, null, 1)], { type: 'application/json' }));
  a.download = `h4-log-${Date.now()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});
document.addEventListener('securitypolicyviolation', e => { (LOG.perf.csp = LOG.perf.csp || []).push({ t: +performance.now().toFixed(0), directive: e.violatedDirective, blocked: e.blockedURI }); });
// ---------- v3 drawer, "Máy đang nghe" card, keyboard ----------
const isNarrow = () => window.matchMedia('(max-width: 1100px)').matches;
function syncListenUi() {
  const L = $('listen'), open = isNarrow() ? L.dataset.expanded === 'true' : L.dataset.collapsed !== 'true';
  $('listenToggle').setAttribute('aria-expanded', String(open));
}
$('listenToggle').addEventListener('click', () => {
  const L = $('listen');
  if (isNarrow()) L.dataset.expanded = String(L.dataset.expanded !== 'true'); else L.dataset.collapsed = String(L.dataset.collapsed !== 'true');
  syncListenUi(); refreshTargets(); emit('layout', {});
});
export function showDrawerTab(name) {
  DRAWER.tab = name;
  document.querySelectorAll('#drawer [data-dtab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.dtab === name)));
  for (const id of ['tests', 'tune', 'signal']) $('dp-' + id).hidden = id !== name;
}
export function setDrawer(open) {
  if (DRAWER.open === open) return; DRAWER.open = open;
  const d = $('drawer'); if (open) d.setAttribute('data-open', ''); else d.removeAttribute('data-open');
  document.body.classList.toggle('drawer-open', open); $('btnDrawer').setAttribute('aria-expanded', String(open));
  bumpEpoch(); refreshTargets(); emit('layout', {}); setTimeout(() => { refreshTargets(); emit('layout', {}); }, 260);   // again after the slide transition
  logEvent('drawer', { open });
}
export function openDrawer(tab) { if (tab) showDrawerTab(tab); setDrawer(true); }
$('btnDrawer').addEventListener('click', () => setDrawer(!DRAWER.open));
$('drawerClose').addEventListener('click', () => setDrawer(false));
document.querySelectorAll('#drawer [data-dtab]').forEach(b => b.addEventListener('click', () => showDrawerTab(b.dataset.dtab)));
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target, typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(t.type)));
  if (typing) return;
  if (e.key === 'F9') { const ef = lockButton(); logEvent('key-ui', { key: 'F9', effect: ef }); e.preventDefault(); return; }   // native Khoá/Nhả (cd): works while a test runs too
  if (S.testRunning) return;   // keys typed during a test (R2 types on purpose) must not change the layout
  if (e.key === 'd' || e.key === 'D') { setDrawer(!DRAWER.open); e.preventDefault(); }
  else if (e.key === 'Escape' && DRAWER.open && isNarrow()) setDrawer(false);
});
let rszFrame = 0;
window.addEventListener('resize', () => { cancelAnimationFrame(rszFrame); rszFrame = requestAnimationFrame(() => { resizeCanvases(); syncListenUi(); }); });
// ---------- v3b theme: light by default, dark "Lantern" as an option. The choice is kept in localStorage (try/catch: storage can be blocked) and shown as data-theme on <html>. ----------
const THEME_KEY = 'h4-theme', INK3_NAME = { light: 'Đen', dark: 'Trắng' };
function storedTheme() { try { const v = localStorage.getItem(THEME_KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; } }
export function applyTheme(t, persist) {
  t = t === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
  if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* storage blocked: the choice lasts until the page is closed */ } }
  const label = t === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối', b = $('btnTheme');
  b.setAttribute('aria-label', label); b.title = label;
  const nm = INK3_NAME[t]; COLOR_NAMES[3] = nm;       // the 4th ink is near-black on light paper and bone on dark paper
  document.querySelectorAll('#toolbar [data-id="menu:c3"]').forEach(el => { el.setAttribute('aria-label', 'Màu ' + nm.toLowerCase()); el.title = nm; });
  document.querySelectorAll('#menu [data-id="menu:c3"] span').forEach(el => { el.textContent = nm; });
  readColors(); redrawInk(); renderHistoryUi(true);    // pointer, graph, ink colours and existing shapes follow the tokens of the new theme
  logEvent('theme', { theme: t, persisted: !!persist });
}
$('btnTheme').addEventListener('click', () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true));
applyTheme(storedTheme() || 'light', false); resizeCanvases(); showDrawerTab('tests'); syncListenUi(); setDrawer(window.innerWidth > 1100); syncToolUi(); renderHistoryUi(true);
requestAnimationFrame(tick);
