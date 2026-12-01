// Task 6.7 — the browser shell: binds the DOM-free session, runtime pipeline, calibration controller and stores to
// the mic/camera adapters and the screens (ARCHITECTURE-v2 §4 "Pipeline and shell": `runEffect(effect, ports)`).
// R1.2–R1.12, R1.14, R7.1, R12.2–R12.8. No getUserMedia before the start gesture; Stop and page close end every
// track and the audio context. Only the Profile and settings reach browser storage.
import type { MonoMs, Point, Pose, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import {
  DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, normaliseEyes, stepEyes, type EyeGestureState, type EyeProfile, type HeadSample,
} from '@vj/vision';
import { createEyeCheck } from './calibration/eyeCheck.ts';
import type { AppEffect, AppEvent, FaceFrame, Profile, Tag, TimerKind, UiAction } from './model/index.ts';
import { createSession, type Session } from './core/session.ts';
import { CONTROL, hitTest, layoutSnapshot } from './layout/index.ts';
import { createRuntimePipeline, type PipelineClock, type RuntimePipeline } from './pipeline/index.ts';
import { createAudioClock, createMicFrameSource, type AudioSource } from './audio/index.ts';
import { createCameraSource, type CameraSource } from './camera/index.ts';
import { renderOperations, renderPreview, exportCanvasPng } from './draw/render/index.ts';
import { previewGeometry } from './draw/model/operations.ts';
import { createCalibrationController, DEFAULT_LABELS, type CalibrationProgress } from './calibration/controller.ts';
import { median } from './calibration/silence.ts';
import { createProfileStore, type ProfileStore, type StorageLike } from './storage/store.ts';
import { mountScreens, type ControlFace, type ScreenView } from './ui/screens.ts';
import type { AppMode } from './model/index.ts';
import { createSpokenController, positionAt, type PositionSample, type SpokenController } from './audio/spoken.ts';
import { createVoskEngine } from './audio/asrVosk.ts';
import { VOICE_GRAMMAR } from './core/voiceIntent.ts';
import type { WordsHeard, WordsStep } from './ui/wordsCard.ts';

const { MIN_TARGET_PX } = CONSTANTS.ui;
const { RECENTRE_HOLD_MS } = CONSTANTS.head;

export interface AppDeps {
  readonly storage?: StorageLike | null;
  readonly mic?: AudioSource;
  readonly camera?: CameraSource;
  readonly now?: () => number;
}

export interface App {
  session(): Session;
  destroy(): void;
}

type Notice = ScreenView['notice'];

const DEVICE_NAME = { microphone: 'Microphone', camera: 'Camera' } as const;
const REASON_TEXT = {
  denied: 'permission was denied',
  unavailable: 'no device was found or it is busy',
  failed: 'it could not start',
  stalled: 'it stopped sending data',
} as const;

/** Face of every Fixed_Control target for the current mode (labels mirror the shared native operation). */
export function controlFaces(mode: AppMode, words = false): ReadonlyMap<TargetId, ControlFace> {
  const stopped = mode.availability === 'stopped';
  const rest = mode.availability === 'Rest';
  // Hints name the spoken word in Words mode (interaction v3), the calibrated sound otherwise.
  const h = (sound: string, word: string): string => (words ? word : sound);
  return new Map<TargetId, ControlFace>([
    [CONTROL.start, stopped
      ? { label: 'Start', hint: 'camera + mic', icon: 'play', cls: 'pri' }
      : { label: 'Camera and mic on', hint: 'running', icon: 'play', disabled: true }],
    [CONTROL.line, { label: 'Line', hint: h('ah → arm', '“đường thẳng”'), icon: 'line', pressed: mode.draw.phase.kind !== 'Move' }],
    [CONTROL.undo, { label: `Undo (${mode.draw.ink.operations.length})`, hint: h('ah / oo', '“hoàn tác”'), icon: 'undo' }],
    [CONTROL.export, { label: 'Export PNG', hint: h('ah → save', 'aim + “chốt”'), icon: 'image' }],
    [CONTROL.pause, rest
      ? { label: 'Resume', hint: h('ah → resume', 'aim + “chốt”'), icon: 'play', cls: 'pri' }
      : { label: 'Pause', hint: h('ah → rest', 'aim + “chốt”'), icon: 'pause', disabled: stopped }],
    [CONTROL.recentre, { label: 'Recentre', hint: 'look ahead', icon: 'target', disabled: stopped }],
    [CONTROL.stop, { label: 'Stop Camera and Mic', hint: 'ends capture', icon: 'stop', cls: 'stop' }],
  ]);
}

export function createApp(root: HTMLElement, deps: AppDeps = {}): App {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const now = deps.now ?? (() => performance.now());
  const mono = (): MonoMs => now() as MonoMs;
  const store: ProfileStore = createProfileStore(deps.storage === undefined ? undefined : deps.storage);
  const mic = deps.mic ?? createMicFrameSource();
  const camera = deps.camera ?? createCameraSource();

  // ---- view state not owned by the session ----
  let cursor: Point | null = null;
  let hovered: TargetId | null = null;
  let micLive = false;
  let cameraLive = false;
  let face: ScreenView['face'] = 'off';
  let calibration: CalibrationProgress | null = null;
  let notice: Notice = null;
  let calibrateAfterStart = false;
  let profileRequest = 0;
  /** Sounds the user chose per Command (R1.1); defaults are the suggested vowels. */
  const draftLabels: [string, string, string] = [...DEFAULT_LABELS];

  const say = (text: string, tone: NonNullable<Notice>['tone'] = 'info'): void => { notice = { text, tone }; };

  // ---- profile load (R1.11) ----
  const initial = store.load();
  initial?.classes.forEach((c, i) => { if (i < 3) draftLabels[i] = c.label; });
  const issue = store.lastIssue();
  if (issue?.kind === 'discarded') say(`The saved profile was invalid (${issue.reason}) and was removed. Please calibrate again.`, 'warn');
  else if (issue?.kind === 'unavailable') say('Browser storage is unavailable; a new calibration will last for this page only.', 'warn');

  const screens = mountScreens(root, {
    onControl: (id, gesture) => onControl(id, gesture),
    onQuickCalibrate: (gesture) => quickCalibrate(gesture),
    onWordsOnly: () => {
      wordsMode = true; // remembered (WORDS_KEY) only once the speech model has loaded (agy v4 flows #1)
      if (micLive) void ensureSpoken();
      dispatch({ type: 'native-action', action: { kind: 'words-only' }, tMs: mono() });
    },
    onDeleteProfile: () => deleteProfile(),
    onLabel: (i, label) => { draftLabels[i] = label; },
    paint: {
      ink: (g, w, h, dpr) => renderOperations(g, session.state().draw.ink, w, h, dpr),
      preview: (g, cursorLocal, w, h, dpr) => {
        const d = session.state().draw;
        renderPreview(g, previewGeometry(d, cursorLocal), d.ink, w, h, dpr);
      },
    },
  });
  // Words mode is the default direction (owner, 2026-11-30): once chosen, open Voice Studio directly next time;
  // the vowel calibration stays available for Sounds mode only. Only this flag is stored, nothing audio-derived.
  const WORDS_KEY = 'vj-words-mode';
  const prefs: StorageLike | null = deps.storage !== undefined ? deps.storage
    : (() => { try { return win?.localStorage ?? null; } catch { return null; } })();
  // `?words=0` overrides a remembered choice so a user is never stuck in Words mode (agy v4 flows #1).
  const wordsWanted = win?.location?.search.includes('words=0') !== true;
  const wordsChosen = wordsWanted && (() => { try { return prefs?.getItem(WORDS_KEY) === '1'; } catch { return false; } })();
  const session = createSession(screens.stage(), initial !== null || wordsChosen, initial);
  let wordsMode = wordsChosen; // Words mode entered (this page or remembered): no automatic vowel calibration

  // ---- pipeline over the audio clock ----
  const audioClock = createAudioClock();
  const clock: PipelineClock = {
    now: mono,
    timeOfSample: (i) => audioClock.timeOfSample(i),
    observe: (p) => audioClock.observe(p),
    acceptBlock: (b) => audioClock.acceptBlock(b),
    state: () => audioClock.state(),
    reset: (cause) => audioClock.reset(cause),
    log: () => audioClock.log(),
  };
  const dispatch = (e: AppEvent): void => session.dispatch(e);
  const tagNow = (request: number): Tag => {
    const m = session.state();
    return { generation: m.generation, context: m.context, request };
  };

  let lastAvailability: string | null = null;
  let autoCentre = false; // set when media start without a profile; cleared when Recentre is requested
  const pipeline: RuntimePipeline = createRuntimePipeline(clock, {
    decision: (d) => {
      if (d.kind !== 'command') return;
      // Words mode and Sounds mode are exclusive (interaction v3 §7 #3): no voice burst acts while ASR is on.
      if (spoken?.enabled && d.event.source === 'voice') return;
      dispatch({ type: 'command', value: d.event, tMs: mono() });
    },
    pointer: (p) => {
      if (p.position !== null) { cursor = p.position; hovered = p.targetId; }
      spoken?.pushPointer({ tMs: p.tMs, position: p.position });
      cursorHistory.push({ tMs: p.tMs, position: p.position });
      // Pruned by time, not count (agy v4 #5): at 60 fps 60 samples were only 1 s of history.
      if (cursorHistory.length > 0 && cursorHistory[0]!.tMs < p.tMs - 3000) cursorHistory = cursorHistory.filter((q) => q.tMs >= p.tMs - 2500);
      // Freehand pen down ("vẽ tự do"): the head pointer draws until "xong" / "chốt" / "hủy".
      const ph = session.state().draw.phase;
      if (p.position !== null && ph.kind === 'Preview' && ph.tool === 'Free') {
        dispatch({ type: 'stroke-point', point: p.position, tMs: mono() });
      }
    },
    faceState: (state) => {
      face = state;
      // Words-only entry: measure the head centre as soon as the face is tracked (no stored profile pose).
      if (autoCentre && state === 'ok' && session.state().screen === 'Voice Studio'
        && session.state().availability !== 'starting') {
        autoCentre = false;
        queueMicrotask(() => dispatch({ type: 'native-action', action: { kind: 'recentre' }, tMs: mono() }));
      }
      const m = session.state();
      if (m.availability === 'stopped' || m.availability === 'starting') return;
      const want = state === 'ok' ? 'live' : state === 'locked' ? 'locked' : state === 'rest' ? 'Rest' : 'waiting';
      if (want === lastAvailability) return;
      lastAvailability = want;
      dispatch({ type: 'availability', state: want, tag: tagNow(0), tMs: mono() });
    },
    lock: (event, position, _t, neutral) => {
      if (neutral !== undefined) neutralPose = neutral; // eye gestures' frontal gate follows the shifted neutral (agy #9)
      dispatch({ type: 'lock-event', event, position, tMs: mono() });
    },
    requestTimer: (timer, dueMs) => dispatch({ type: 'timer-request', timer, tag: tagNow(Math.floor(dueMs)), dueMs, tMs: mono() }),
  }, { layout: session.state().layout, context: session.state().context });
  pipeline.setProfile(initial);

  const controller = createCalibrationController({ now });
  controller.onProgress((p) => { calibration = p; });

  // ---- timers (tagged; a context change cancels its timers) ----
  const timers = new Set<{ id: ReturnType<typeof setTimeout>; tag: Tag }>();
  const schedule = (timer: TimerKind, dueMs: number, tag: Tag): void => {
    const entry = { id: setTimeout(() => {
      timers.delete(entry);
      dispatch({ type: 'timer', timer, tag, tMs: mono() });
      if (timer === 'png-status' && notice?.tone === 'ok') notice = null;
    }, Math.max(0, dueMs - now())), tag };
    timers.add(entry);
  };
  const cancelTimers = (context: number): void => {
    for (const t of [...timers]) if (t.tag.context === context) { clearTimeout(t.id); timers.delete(t); }
  };

  // ---- recentre: median pose of found faces over RECENTRE_HOLD_MS ----
  let centre: { tag: Tag; untilMs: number; samples: HeadSample[] } | null = null;
  const onFaceForCentre = (s: HeadSample): void => {
    if (centre === null) return;
    if (s.faceFound) centre.samples.push(s);
    if (now() < centre.untilMs) return;
    const { tag, samples } = centre;
    centre = null;
    if (samples.length === 0) {
      // No face during the measure: without a profile, try again as soon as a face is tracked.
      if (session.state().profile === null && !centred) autoCentre = true;
      dispatch({ type: 'centre-result', tag, result: { ok: false, error: 'face-invalid' }, tMs: mono() });
      return;
    }
    centred = true;
    const pose: Pose = { yawDeg: median(samples.map((x) => x.yawDeg)), pitchDeg: median(samples.map((x) => x.pitchDeg)) };
    dispatch({ type: 'centre-result', tag, result: { ok: true, value: pose }, tMs: mono() });
  };

  // ---- devices ----
  // Owner test T-head (interaction v3 §6): key T records 60 s of raw HeadSamples to a local JSON download.
  // Nothing leaves the browser. Used to replay head filters offline instead of synthetic jitter.
  let headTrace: { untilMs: number; samples: FaceFrame['sample'][] } | null = null;
  const TRACE_MS = 60_000;
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 't' && e.key !== 'T') return;
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.tagName === 'INPUT')) return;
    if (headTrace !== null) return;
    headTrace = { untilMs: now() + TRACE_MS, samples: [] };
    say('Recording head trace for 60 s: hold still 20 s, read aloud 20 s, aim at small targets 20 s.', 'info');
  });
  const traceFace = (f: FaceFrame): void => {
    if (headTrace === null) return;
    headTrace.samples.push(f.sample);
    if (now() < headTrace.untilMs) return;
    const blob = new Blob([JSON.stringify({ kind: 'vj-head-trace', version: 1, samples: headTrace.samples })],
      { type: 'application/json' });
    headTrace = null;
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = `head-trace-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    doc.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say('Head trace saved.', 'ok');
  };

  // Eye gestures (debate v4, owner decision): one-eye wink = "chốt", three both-eye closures = lock / unlock.
  // Disabled with ?eyes=0. The point is latched at the gesture onset − LATCH_LEAD_MS (no speech, so no head nod).
  const eyesWanted = win?.location?.search.includes('eyes=0') !== true;
  let eyeState: EyeGestureState = INITIAL_EYE_STATE;
  let neutralPose: Pose = initial?.neutralPose ?? { yawDeg: 0, pitchDeg: 0 };
  let cursorHistory: PositionSample[] = [];
  // Per-user eye range and abilities from the eye check (stored locally; no audio/video data, only 6 numbers).
  const EYE_KEY = 'vj-eye-profile';
  let eyeProfile: EyeProfile | null = (() => {
    try { const raw = prefs?.getItem(EYE_KEY); return raw ? JSON.parse(raw) as EyeProfile : null; } catch { return null; }
  })();
  const eyeCheck = createEyeCheck();
  let eyeCheckOffered = false;
  let eyeNote: { text: string; untilMs: number } | null = null;
  let eyeLive: { left: number; right: number } | null = null;
  const noteEyes = (text: string, ms = 1500): void => { eyeNote = { text, untilMs: now() + ms }; };
  const startEyeCheck = (): void => {
    eyeCheck.start(now());
    eyeState = INITIAL_EYE_STATE;
  };
  const finishEyeCheck = (): void => {
    const summary = eyeCheck.finish();
    if (summary === null) { noteEyes('Kiểm tra mắt: không thấy mặt đủ lâu — nói “kiểm tra mắt” để thử lại.', 6000); return; }
    eyeProfile = summary.profile;
    try { prefs?.setItem(EYE_KEY, JSON.stringify(eyeProfile)); } catch { /* storage unavailable */ }
    noteEyes(summary.text, 8000);
  };
  const onEyes = (s: HeadSample): void => {
    if (!eyesWanted) return;
    if (eyeCheck.running) {
      // During the check the meter shows raw scores so the user sees each closure being picked up.
      eyeLive = s.eyes === undefined || !s.faceFound ? null : { left: s.eyes.left, right: s.eyes.right };
      eyeCheck.push(now(), s.eyes);
      return;
    }
    const eyes = s.eyes === undefined ? undefined : normaliseEyes(s.eyes, eyeProfile);
    eyeLive = eyes === undefined || !s.faceFound ? null : { left: eyes.left, right: eyes.right };
    const r = stepEyes(eyeState, eyes === undefined ? s : { ...s, eyes }, DEFAULT_EYE_PARAMS, neutralPose);
    eyeState = r.state;
    const g = r.gesture;
    const m = session.state();
    if (g === null || m.screen !== 'Voice Studio' || m.availability !== 'live') return;
    // Gestures the eye check did not confirm for this user are ignored (e.g. a side they cannot wink).
    if (eyeProfile !== null && (g.kind === 'wink' ? !(g.side === 'left' ? eyeProfile.winkLeft : eyeProfile.winkRight) : !eyeProfile.triple)) return;
    // A triple blink's onset is the FIRST of three closures, up to 2 s back (agy v4 #5): latch (and order it against
    // spoken commands) at the start of the last closure instead, which is at most blinkMaxMs before it ended.
    const onsetMs = g.kind === 'wink' ? g.onsetMs : Math.max(g.onsetMs, g.tMs - DEFAULT_EYE_PARAMS.blinkMaxMs) as MonoMs;
    const latched = positionAt(cursorHistory, onsetMs - CONSTANTS.fusion.LATCH_LEAD_MS);
    // A wink must never stop the camera: Stop needs a deliberate click or voice.
    if (g.kind === 'wink' && latched !== null && hitTest(latched, m.layout) === CONTROL.stop) {
      noteEyes('Nút “Stop” không nhận nháy mắt.');
      return;
    }
    noteEyes(g.kind === 'wink' ? `✓ Nháy mắt ${g.side === 'left' ? 'trái' : 'phải'} → chốt` : (m.pointer.kind === 'Held' ? '✓ Nhắm 3 lần → mở khoá' : '✓ Nhắm 3 lần → khoá con trỏ'));
    const kind = g.kind === 'wink'
      ? (m.draw.phase.kind === 'Preview' ? 'confirm' as const : 'place' as const)
      : (m.pointer.kind === 'Held' ? 'release' as const : 'hold' as const);
    const text = g.kind === 'wink' ? `(nháy mắt ${g.side === 'left' ? 'trái' : 'phải'})` : '(nhắm mắt 3 lần)';
    const parse = { ok: true as const, intent: { kind }, text };
    heardList = [{ text, parse }, ...heardList].slice(0, 5);
    dispatch({ type: 'spoken', value: { text, parse, latchedPosition: latched, onsetMs }, tMs: mono() });
  };

  const onFace = (f: FaceFrame): void => {
    traceFace(f);
    pipeline.pushFace(f);
    controller.pushFace(f);
    onFaceForCentre(f.sample);
    onEyes(f.sample);
  };

  // ---- Words mode (interaction v3): local Vosk ASR restricted to the command vocabulary ----
  // Disabled with ?words=0. Loads once; while it loads (or if it fails) Sounds mode works as before.
  let spoken: SpokenController | null = null;
  let latchMarker: Point | null = null;
  // Words card state: last utterances (newest first) and whether the head centre has been measured.
  let heardList: WordsHeard[] = [];
  let deviceError: string | null = null;
  let centred = false;
  let listening: { text: string; atMs: number } | null = null;
  const LISTEN_SHOW_MS = 1500;
  // Hints follow the mode the user is in (Words mode chosen or loaded), not whether the ASR is listening this instant.
  const wordsHints = (): boolean => session.state().inputMode === 'Voice' && (spoken !== null || spokenLoading || wordsChosen);
  // Owner test T-asr: every recognised utterance and partial, kept in memory; key L downloads it (local only).
  const asrLog: unknown[] = [];
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'l' && e.key !== 'L') return;
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.tagName === 'INPUT')) return;
    const blob = new Blob([JSON.stringify({ kind: 'vj-asr-log', version: 1, entries: asrLog })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = `asr-log-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    doc.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say(`ASR log saved (${asrLog.length} entries).`, 'ok');
  });
  let spokenLoading = false;
  async function ensureSpoken(): Promise<void> {
    if (!wordsWanted || spoken !== null || spokenLoading) return;
    spokenLoading = true;
    say('Loading the Vietnamese speech model (first time ~30 MB, then cached)…', 'info');
    try {
      const engine = await createVoskEngine(doc, VOICE_GRAMMAR, 16000);
      spoken = createSpokenController({
        engine,
        sampleRate: 16000,
        emit: (value) => {
          listening = null;
          heardList = [{ text: value.text, parse: value.parse, unclear: value.unclear ?? false }, ...heardList].slice(0, 5);
          if (value.parse.ok && value.parse.intent.kind === 'eye-check') {
            heardList[0] = { ...heardList[0]!, outcome: { text: 'bắt đầu kiểm tra mắt', tone: 'ok' } };
            startEyeCheck();
            return;
          }
          asrLog.push({
            atMs: Math.round(now()), onsetMs: Math.round(value.onsetMs), heard: value.text,
            unclear: value.unclear ?? false, words: value.words ?? [],
            result: value.parse.ok ? value.parse.intent : { refused: value.parse.reason, detail: value.parse.detail },
          });
          dispatch({ type: 'spoken', value, tMs: mono() });
        },
        partial: (text) => {
          if (text === '') return;
          asrLog.push({ atMs: Math.round(now()), partial: text });
          listening = { text, atMs: now() };
        },
        marker: (p) => { latchMarker = p; },
      });
      spoken.setEnabled(session.state().inputMode === 'Voice');
      if (wordsMode) { try { prefs?.setItem(WORDS_KEY, '1'); } catch { /* storage unavailable: this page only */ } }
      say('Words mode on: say “hình vuông bốn phân”, “màu đỏ”, “hoàn tác”…', 'ok');
    } catch {
      // Not remembered, so a reload does not reopen Words mode on a model that cannot load.
      try { prefs?.removeItem(WORDS_KEY); } catch { /* storage unavailable */ }
      say('Không tải được bộ nhận giọng nói. Tải lại trang để thử lại, hoặc mở trang với ?words=0 để dùng lệnh âm thanh.', 'warn');
    } finally {
      spokenLoading = false;
    }
  }

  async function startMedia(tag: Tag): Promise<void> {
    deviceError = null;
    // Without a profile there is no stored head centre: measure it once the face is tracked.
    if (session.state().profile === null) autoCentre = true;
    pipeline.setGeneration(tag.generation);
    const errors: string[] = [];
    let micOk = true;
    let camOk = true;
    const micStarted = mic.start(
      (b) => {
        pipeline.pushAudio(b);
        controller.pushAudio(b);
        if (spoken !== null) {
          // ASR runs only while drawing live in Voice mode: not during calibration, Rest, SafetyHold or Voice-Rest.
          const m = session.state();
          // A face flicker ('locked', ~120 ms) keeps the recogniser running so a sentence is not cut (agy v4 flows #8).
          const wantOn = m.inputMode === 'Voice' && m.screen === 'Voice Studio'
            && (m.availability === 'live' || m.availability === 'locked');
          if (spoken.enabled !== wantOn) spoken.setEnabled(wantOn);
          spoken.pushAudio(b);
        }
      },
      (err, detail) => {
        if (err.reason === 'stalled') { say('Microphone stopped sending audio. Commands pause until it resumes.', 'warn'); return; }
        micOk = false; micLive = false;
        errors.push(`${DEVICE_NAME.microphone}: ${REASON_TEXT[err.reason]}${detail === 'unsupported-sample-rate' ? ' (16 kHz is not supported)' : ''}`);
      },
      { generation: tag.generation, onClock: (p) => pipeline.observeClock(p) },
    );
    const camStarted = camera.start(onFace, (err) => {
      if (err.reason === 'stalled') return;
      camOk = false; cameraLive = false;
      errors.push(`${DEVICE_NAME.camera}: ${REASON_TEXT[err.reason]}`);
    }, { generation: tag.generation });
    await Promise.allSettled([micStarted, camStarted]);
    micLive = micOk;
    cameraLive = camOk;
    // The ~30 MB model loads only with a working mic, and not for a user who calibrated Sounds mode (agy v4 #6, #21).
    if (micOk && (wordsMode || initial === null)) void ensureSpoken();
    if (errors.length > 0) say(`${errors.join('. ')}. The controls stay usable.`, 'bad'); // R12.6
    deviceError = errors.length > 0 ? errors.join('. ') : null;
    if (!micOk && !camOk) {
      dispatch({ type: 'media-result', tag, result: { ok: false, error: { device: 'microphone', reason: 'failed' } }, tMs: mono() });
      return;
    }
    dispatch({ type: 'media-result', tag, result: { ok: true, value: 'started' }, tMs: mono() });
    // R12.2: calibration begins at once when no Profile exists (or when the start came from quick calibration).
    // Words mode needs no vowel calibration (interaction v3): only an explicit "calibrate" request starts it then.
    const autoCalibrate = session.state().profile === null && !wordsMode;
    if ((autoCalibrate || calibrateAfterStart) && session.state().availability !== 'stopped') runCalibration();
    calibrateAfterStart = false;
  }

  function stopMedia(tag: Tag): void {
    controller.cancel();
    mic.stop();
    camera.stop();
    audioClock.reset('stop');
    micLive = false;
    cameraLive = false;
    face = 'off';
    cursor = null;
    hovered = null;
    centre = null;
    lastAvailability = null;
    dispatch({ type: 'media-result', tag, result: { ok: true, value: 'stopped' }, tMs: mono() });
  }

  // ---- calibration and profile (R1, R1.14) ----
  function applyProfile(p: Profile | null, persisted: boolean): void {
    pipeline.setProfile(p);
    profileRequest += 1;
    dispatch({ type: 'profile-result', tag: tagNow(profileRequest), profile: p, persisted, tMs: mono() });
  }

  function runCalibration(): void {
    if (controller.running()) return;
    const labels = chosenLabels();
    if (labels === null) {
      say('Give each action its own short sound or word (three different, non-empty entries).', 'bad');
      return;
    }
    void controller.start(labels).then((r) => {
      if (!r.ok) {
        if (r.reason !== 'cancelled') say(r.message, 'bad');
        return;
      }
      let saved = true;
      try { store.save(r.profile); } catch { saved = false; }
      applyProfile(r.profile, saved);
      const flags = [r.noisy ? 'the room is noisy' : '', r.profile.lowSeparabilityFlag ? 'two sounds are similar' : ''].filter(Boolean);
      say(saved
        ? `Calibration saved${flags.length > 0 ? ` (note: ${flags.join(', ')})` : ''}.`
        : 'Calibration done, but it could not be saved; it lasts for this page only.', saved ? 'ok' : 'warn');
    });
  }

  function chosenLabels(): readonly [string, string, string] | null {
    const l = draftLabels.map((x) => x.trim()) as [string, string, string];
    const distinct = new Set(l.map((x) => x.toLocaleLowerCase())).size === 3;
    return l.every((x) => x.length > 0) && distinct ? l : null;
  }

  function quickCalibrate(gesture: boolean): void {
    if (chosenLabels() === null) { say('Give each action its own short sound or word (three different, non-empty entries).', 'bad'); return; }
    const m = session.state();
    if (m.availability === 'starting') return;
    if (m.availability === 'stopped') {
      if (!gesture) return; // R12.2: devices start only on a trusted gesture
      calibrateAfterStart = true;
      dispatch({ type: 'native-action', action: { kind: 'start' }, tMs: mono() });
      return;
    }
    runCalibration();
  }

  function deleteProfile(): void {
    if (win !== null && !win.confirm('Delete the saved calibration profile? You will need to calibrate again.')) return;
    store.delete();
    applyProfile(null, true);
    say('Profile deleted. Voice and mouth commands are off until you calibrate.', 'warn');
  }

  // ---- PNG export (R9.10): committed ink only, on a paper background ----
  async function exportInk(e: Extract<AppEffect, { type: 'export-ink' }>): Promise<void> {
    try {
      const { width, height } = e.bounds;
      const layer = doc.createElement('canvas');
      layer.width = Math.max(1, Math.round(width * e.scale));
      layer.height = Math.max(1, Math.round(height * e.scale));
      const g = layer.getContext('2d');
      const out = doc.createElement('canvas');
      out.width = layer.width;
      out.height = layer.height;
      const o = out.getContext('2d');
      if (g === null || o === null) throw new Error('no-2d');
      renderOperations(g, { operations: e.operations }, width, height, e.scale);
      o.fillStyle = '#FFFFFF';
      o.fillRect(0, 0, out.width, out.height);
      o.drawImage(layer, 0, 0);
      const blob = await exportCanvasPng(out);
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = `ghostbrush-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
      doc.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      say('PNG saved.', 'ok');
      dispatch({ type: 'export-result', tag: e.tag, result: { ok: true, value: 'saved' }, tMs: mono() });
    } catch {
      say('PNG export failed.', 'bad');
      dispatch({ type: 'export-result', tag: e.tag, result: { ok: false, error: 'encode' }, tMs: mono() });
    }
  }

  // ---- effects (one binding per effect type) ----
  const unsubscribe = session.effects((fx) => {
    switch (fx.type) {
      case 'start-media': void startMedia(fx.tag); break;
      case 'stop-media': stopMedia(fx.tag); break;
      case 'sync-context': pipeline.syncContext(fx.context, fx.cutoff, fx.layout); break;
      case 'schedule-timer': schedule(fx.timer, fx.dueMs, fx.tag); break;
      case 'cancel-timers': cancelTimers(fx.context); break;
      case 'pipeline-timer': pipeline.timer(fx.timer, fx.tMs); break;
      case 'set-neutral': pipeline.setNeutral(fx.pose); neutralPose = fx.pose; break;
      case 'measure-centre':
        centre = { tag: fx.tag, untilMs: now() + RECENTRE_HOLD_MS, samples: [] };
        say('Look at the centre of the screen for 1 second…', 'info');
        break;
      case 'export-ink': void exportInk(fx); break;
      case 'voice-feedback':
        say(fx.text, fx.tone);
        // The executed outcome replaces the parse description on the card (e.g. size rejected, aim at the canvas).
        if (heardList.length > 0) heardList[0] = { ...heardList[0]!, outcome: { text: fx.text.replace(/^“[^”]*”: /, ''), tone: fx.tone } };
        break;
    }
  });

  // ---- native controls: the same operations as the voice commands (R8.5) ----
  function onControl(id: TargetId, gesture: boolean): void {
    const m = session.state();
    let action: UiAction | null = null;
    switch (id) {
      case CONTROL.start: action = gesture ? { kind: 'start' } : null; break; // R12.2
      case CONTROL.stop: action = { kind: 'stop' }; break;
      case CONTROL.line: action = { kind: 'select-tool', tool: m.draw.phase.kind === 'Move' ? 'Line' : 'Move' }; break;
      case CONTROL.undo: action = { kind: 'undo' }; break;
      case CONTROL.export: action = { kind: 'export' }; break;
      case CONTROL.pause: action = { kind: m.availability === 'Rest' ? 'resume' : 'pause' }; break;
      case CONTROL.recentre: action = { kind: 'recentre' }; break;
      default: action = null;
    }
    if (action !== null) dispatch({ type: 'native-action', action, tMs: mono() });
  }

  // ---- resize: a new stage is a layout change (equal geometry is a no-op in the session) ----
  const onResize = (): void => {
    const m = session.state();
    const layout = layoutSnapshot(m.screen, screens.stage(), MIN_TARGET_PX, m.layout.revision + 1, m.layout.previewSnap);
    dispatch({ type: 'layout-changed', layout, tMs: mono() });
  };
  // R12.5: page close stops every track and closes the audio context and the Vision_Runtime.
  const onPageHide = (): void => { controller.cancel(); mic.stop(); camera.stop(); };
  win?.addEventListener('resize', onResize);
  win?.addEventListener('pagehide', onPageHide);

  // ---- frame loop: drive time-based steps and paint at most once per animation frame ----
  let raf = 0;
  // Interaction v3 overlay feedback (the H4 bench rings): centre target while Recentre measures, the latched point
  // while an utterance is recognised, what the recogniser hears, and why commands are blocked.
  const overlayFeedback = (t: number): Pick<ScreenView, 'centre' | 'latch' | 'listening' | 'cursorTag' | 'wordsCard'> => {
    const m = session.state();
    const { width, height } = m.layout.bounds;
    const centreView = centre === null ? null : {
      target: { x: width / 2, y: height / 2 },
      progress: Math.max(0, Math.min(1, 1 - (centre.untilMs - t) / RECENTRE_HOLD_MS)),
    };
    if (listening !== null && t - listening.atMs > LISTEN_SHOW_MS) listening = null;
    const cursorTag: ScreenView['cursorTag'] = m.availability === 'stopped' || m.availability === 'starting' ? null
      : face === 'waiting' ? { text: 'LOOKING FOR FACE', tone: 'error' }
        : face === 'locked' ? { text: 'COMMANDS PAUSED', tone: 'warn' }
          : face === 'rest' || m.availability === 'Rest' ? { text: 'REST', tone: 'closed' }
            : null;
    const done = new Set<WordsStep>();
    if (micLive && cameraLive) done.add('devices');
    if (centred || m.profile !== null) done.add('centre');
    if (spoken !== null) done.add('model');
    if (done.size === 3 && face === 'ok' && m.availability === 'live') done.add('ready');
    const blocked = deviceError !== null ? `Lỗi thiết bị: ${deviceError}. Kiểm tra quyền camera/micro ở biểu tượng ổ khoá trên thanh địa chỉ.`
      : m.availability === 'stopped' ? 'Bấm “Bật camera và micro” ở giữa màn hình.'
      : face === 'waiting' ? 'Không thấy khuôn mặt — hãy nhìn vào camera.'
        : face === 'locked' ? 'Lệnh tạm khoá — quay đầu về phía màn hình.'
          : face === 'rest' || m.availability === 'Rest' ? 'Đang nghỉ — nhìn lại màn hình để tiếp tục.' : null;
    const ph = m.draw.phase;
    const check = eyeCheck.status(t);
    const pending = check !== null
      ? `Kiểm tra mắt ${check.step}/4: ${check.instruction} — còn ${Math.ceil(check.remainingMs / 1000)} s`
      : m.pointer.kind === 'Held' ? 'ĐANG KHOÁ con trỏ — đầu di chuyển tự do. Nhắm hai mắt 3 lần hoặc nói “thả” để mở.'
        : m.pointer.kind === 'Reanchor' ? 'Đang mở khoá — giữ đầu yên một chút, con trỏ sẽ đi tiếp từ chỗ khoá.'
          : ph.kind !== 'Preview' ? null
      : ph.tool === 'Free' ? 'Đang vẽ tự do: quay đầu để vẽ. Nháy một mắt (hoặc nói “xong”) để nhấc bút; “hủy” để bỏ nét.'
        : 'Quay đầu tới điểm thứ hai rồi nháy một mắt (hoặc nói “chốt”). Nói “hủy” để bỏ.';
    const wordsCard = wordsHints() ? {
      done, centreProgress: centreView?.progress ?? null, blocked, pending,
      eyes: eyesWanted && eyeLive !== null ? { ...eyeLive, on: DEFAULT_EYE_PARAMS.closedAbove } : null,
      eyeNote: eyeNote !== null && t < eyeNote.untilMs ? eyeNote.text : null,
      listening: listening?.text ?? null, last: heardList[0] ?? null, history: heardList.slice(1),
    } : null;
    return { centre: centreView, latch: latchMarker, listening: listening?.text ?? null, cursorTag, wordsCard };
  };

  // Session pointer state → pipeline lock (debate v4): Held freezes the cursor, Reanchor waits for a still head.
  let lockShown: 'tracking' | 'held' | 'reanchor' = 'tracking';
  const syncLock = (): void => {
    const p = session.state().pointer;
    const want = p.kind === 'Held' ? 'held' : p.kind === 'Reanchor' ? 'reanchor' : 'tracking';
    if (want === lockShown) return;
    lockShown = want;
    if (want === 'tracking') pipeline.setLock({ kind: 'tracking' });
    else if (p.kind === 'Held' || p.kind === 'Reanchor') pipeline.setLock({ kind: want, position: p.position });
  };

  let alive = true;
  const frame = (): void => {
    if (!alive) return;
    const t = now();
    controller.tick(t);
    syncLock();
    if (eyeCheck.running && eyeCheck.status(t) === null) finishEyeCheck();
    // Offer the eye check once, the first time a live face is tracked in Words mode without an eye profile.
    if (eyesWanted && !eyeCheckOffered && eyeProfile === null && face === 'ok' && centred && wordsHints()
      && session.state().availability === 'live') { eyeCheckOffered = true; startEyeCheck(); }
    if (session.state().availability !== 'stopped') pipeline.tick(t as MonoMs);
    screens.render({
      mode: session.state(), cursor, hovered, micLive, cameraLive, face, calibration,
      calibrationRunning: controller.running(), notice, labels: [draftLabels[0], draftLabels[1], draftLabels[2]], controls: controlFaces(session.state(), wordsHints()), words: wordsHints(),
      ...overlayFeedback(t),
    });
    raf = win?.requestAnimationFrame(frame) ?? 0;
  };
  frame();

  return {
    session: () => session,
    destroy() {
      spoken?.dispose();
      spoken = null;
      alive = false;
      if (raf !== 0) win?.cancelAnimationFrame(raf);
      unsubscribe();
      for (const t of timers) clearTimeout(t.id);
      timers.clear();
      win?.removeEventListener('resize', onResize);
      win?.removeEventListener('pagehide', onPageHide);
      onPageHide();
      screens.destroy();
    },
  };
}
