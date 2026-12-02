// Task 6.7 — the browser shell: binds the DOM-free session, runtime pipeline, calibration controller and stores to
// the mic/camera adapters and the screens (ARCHITECTURE-v2 §4 "Pipeline and shell": `runEffect(effect, ports)`).
// R1.2–R1.12, R1.14, R7.1, R12.2–R12.8. No getUserMedia before the start gesture; Stop and page close end every
// track and the audio context. Only the Profile and settings reach browser storage.
import type { MonoMs, Point, Pose, TargetId } from '@vj/contracts';
import { buildTaughtWordTemplate, CONSTANTS, type Mfcc12, type SpeakerScore } from '@vj/dsp';
import {
  DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, lockProgress, normaliseEyes, resolveEyeProfile, stepEyes, winkProgress, type EyeGestureState, type EyeProfile, type HeadSample,
  INITIAL_DOUBLE_BLINK_STATE, stepDoubleBlink, type DoubleBlinkState,
} from '@vj/vision';
import { createEyeCheck } from './calibration/eyeCheck.ts';
import type { AppEffect, AppEvent, FaceFrame, FillRegionSignature, Profile, Rect, Tag, TimerKind, UiAction } from './model/index.ts';
import { createSession, PALETTE, type Session } from './core/session.ts';
import { CONTROL, centreOf, colourTarget, confineToCanvas, hitTest, layoutSnapshot, parseDockTarget, shapeTarget, SHAPES_CLOSE, stickyHit, widthTarget } from './layout/index.ts';
import { GUIDES } from './model/guideConstants.ts';
import { INK_COLOURS, INK_WIDTH_NAMES, INK_WIDTHS_PX } from './draw/model/state.ts';
import {
  createRuntimePipeline, defaultProjector, drawGainPreset, nextDrawGainId, parseDrawGainId,
  type DrawGainId, type PipelineClock, type RuntimePipeline,
} from './pipeline/index.ts';
import { createAudioClock, createMicFrameSource, type AudioSource } from './audio/index.ts';
import { createCameraSource, type CameraSource } from './camera/index.ts';
import { renderOperations, renderPreview, renderCompletion, paintSnapTarget, renderThumbnail, exportCanvasPng } from './draw/render/index.ts';
import { floodFill } from './draw/model/fillEngine.ts';
import { rasterBarrier } from './draw/render/fillRaster.ts';
import { STAMPS, stampOf } from './draw/model/stamps.ts';
import { mirrorPreview } from './draw/model/symmetry.ts';
import { parseOverlayTarget } from './core/commandTable.ts';
import {
  ERASE_HIT_TOLERANCE_PX, isPathPen, operationBounds, previewGeometry, topmostOperationAt,
} from './draw/model/operations.ts';
import { createCalibrationController, DEFAULT_LABELS, type CalibrationProgress } from './calibration/controller.ts';
import { median } from './calibration/silence.ts';
import { createProfileStore, type ProfileStore, type StorageLike } from './storage/store.ts';
import { AUTOSAVE_DEBOUNCE_MS, PROJECT_LIMITS, ProjectStorageError, createProject, createProjectStore,
  parseProject, serializeProject, type ProjectDocument } from './storage/project.ts';
import { createVoiceTeachStore, EMPTY_VOICE_TEACH, rebuildSpeakerProfile } from './storage/voiceTeachStore.ts';
import { mountScreens, type ControlFace, type ScreenView, type SettingsItem } from './ui/screens.ts';
import type { TeachPanelView, TeachRecordingView } from './ui/teachPanel.ts';
import type { AppMode } from './model/index.ts';
import { createSpokenController, positionAt, type PositionSample, type SpokenController } from './audio/spoken.ts';
import { createVoskEngine, voskModelUrl } from './audio/asrVosk.ts';
import { createVoiceSegmenter } from './audio/voiceSegmenter.ts';
import { voiceGrammarFor, type VoiceLanguage } from './core/voiceIntent.ts';
import {
  CORE_VOICE_COMMANDS, SPEAKER_GATE_MIN_COMMANDS, TEACH_TAKES_REQUIRED, coreCommandPhrase,
  type CoreVoiceCommand, type StoredTaughtTemplate, type VoiceTeachData,
} from './model/voiceTeach.ts';
import { selectGuideRows, type GuideContext } from './model/guide.ts';
import type { WordsHeard, WordsStep } from './ui/wordsCard.ts';

const { MIN_TARGET_PX } = CONSTANTS.ui;
const { RECENTRE_HOLD_MS } = CONSTANTS.head;

function fillRegionSignature(spans: readonly number[], area: number): FillRegionSignature {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  let hash = 2166136261;
  for (let i = 0; i + 2 < spans.length; i += 3) {
    const y = spans[i]!; const x0 = spans[i + 1]!; const x1 = spans[i + 2]!;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (x0 < minX) minX = x0;
    if (x1 > maxX) maxX = x1;
    hash = Math.imul(hash ^ y, 16777619) >>> 0;
    hash = Math.imul(hash ^ x0, 16777619) >>> 0;
    hash = Math.imul(hash ^ x1, 16777619) >>> 0;
  }
  const bounds: Rect = Number.isFinite(minX)
    ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
    : { x: 0, y: 0, width: 0, height: 0 };
  return { area, bounds, hash };
}

function sameRegionSignature(a: FillRegionSignature, b: FillRegionSignature): boolean {
  return a.area === b.area && a.hash === b.hash
    && a.bounds.x === b.bounds.x && a.bounds.y === b.bounds.y
    && a.bounds.width === b.bounds.width && a.bounds.height === b.bounds.height;
}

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

/** Vietnamese names of the preset inks (bottom row labels), by colour value. */
const COLOUR_LABEL: Readonly<Record<string, string>> = {
  '#EA580C': 'Cam', '#7C3AED': 'Tím', '#16A34A': 'Xanh lá', '#1B1B1F': 'Đen',
  '#DC2626': 'Đỏ', '#2563EB': 'Xanh dương', '#CA8A04': 'Vàng', '#DB2777': 'Hồng',
};

/** What each control does, for the guide line while it is pointed at (owner 2026-12-01). `{c}` = the click verb. */
const CONTROL_HELP: Readonly<Record<string, string>> = {
  [CONTROL.recentre]: 'Căn giữa: nhìn thẳng vào giữa màn hình 1 giây để con trỏ về giữa',
  [CONTROL.move]: 'Di chuyển: bỏ công cụ, con trỏ chỉ di chuyển, không vẽ',
  [CONTROL.line]: 'Đường thẳng: chọn nút, {c} ở điểm đầu, quay đầu tới điểm cuối rồi {c} lần nữa',
  [CONTROL.circle]: 'Hình tròn: chọn nút, {c} ở tâm, quay đầu ra xa rồi {c} lần nữa',
  [CONTROL.rect]: 'Chữ nhật: chọn nút, {c} ở một góc, quay đầu tới góc đối diện rồi {c} lần nữa',
  [CONTROL.free]: 'Bút chì: chọn nút, {c} trong vùng vẽ để hạ bút, quay đầu để vẽ, {c} để nhấc bút',
  [CONTROL.fill]: 'Tô màu: chọn nút, chọn màu ở hàng dưới rồi {c} vào vùng kín muốn tô',
  [CONTROL.eraseShape]: 'Tẩy hình: chọn nút rồi {c} vào hình muốn xoá trên vùng vẽ',
  [CONTROL.erasePen]: 'Tẩy nét: chọn nút, {c} trong vùng vẽ để hạ tẩy, quay đầu để tẩy, {c} để nhấc tẩy',
  [CONTROL.shapes]: 'Hình mẫu: mở bảng hình, chọn một ô rồi đặt tâm và kích thước; đường cong có ba điểm',
  [CONTROL.undo]: 'Hoàn tác: xoá hình vừa vẽ (khi đang vẽ dở, nút thành “Hủy” và chỉ bỏ nét dở; cũng có thể nhắm giữ mắt TRÁI)',
  [CONTROL.redo]: 'Làm lại: đưa hình vừa hoàn tác trở lại',
  [CONTROL.lock]: 'Giữ trỏ: giữ con trỏ cố định một chỗ dù đầu di chuyển (để thả lỏng cổ hoặc xoay đầu về giữa); thả bằng nhắm hai mắt 1,5 giây hoặc nói “thả”',
  [CONTROL.export]: 'Xuất PNG: lưu bức vẽ thành ảnh trên máy',
  [CONTROL.pause]: 'Nghỉ: tạm dừng mọi lệnh; muốn tiếp tục thì chọn lại nút này',
  [CONTROL.help]: 'Hướng dẫn: bật / tắt các dòng chữ hướng dẫn này',
  [CONTROL.stop]: 'Tắt camera và micro: chỉ bấm bằng chuột (nhắm mắt không bấm nút này)',
};

const RIGHT_MIN_MOVE_PX = 20;
/** A real turn to the right, not head drift or tracker noise (review v6 #4): below this the direction is not changed. */
const RIGHT_MIN_TURN_DEG = 6;

/** Role of a one-eye hold: left-eye-only users click with left eye (no eye Back); otherwise right clicks and left goes back. */
function eyeRole(side: 'left' | 'right', profile: EyeProfile | null): 'click' | 'back' | null {
  if (profile === null) return side === 'right' ? 'click' : 'back';
  if (profile.winkLeft && !profile.winkRight) return side === 'left' ? 'click' : null;
  // Owner 2026-12-01 (after use): the eye check no longer silently disables an eye; only a left-eye-only user changes
  // the roles. Back is undoable, so a mis-measured check must not hide it.
  return side === 'right' ? 'click' : 'back';
}

/** True when turning right during centring moved the cursor left under the current horizontal direction. */
function shouldFlipInvertX(
  pose: Pose, samples: readonly HeadSample[], invertX: boolean, yawRangeDeg: number, stageWidth: number,
): boolean {
  if (samples.length === 0 || yawRangeDeg <= 0 || stageWidth <= 0) return false;
  const dyaws = samples.map((s) => s.yawDeg - pose.yawDeg).sort((a, b) => Math.abs(b) - Math.abs(a));
  const top = dyaws.slice(0, Math.max(1, Math.ceil(dyaws.length * 0.25)));
  const sorted = [...top].sort((a, b) => a - b);
  const peakDyaw = sorted[Math.floor(sorted.length / 2)]!;
  const dxPx = (invertX ? -1 : 1) * peakDyaw * (stageWidth / (2 * yawRangeDeg));
  return Math.abs(peakDyaw) >= RIGHT_MIN_TURN_DEG && dxPx <= -RIGHT_MIN_MOVE_PX;
}

/**
 * Face of every head-pointer target for the current mode (labels mirror the shared native operation). Debate v5:
 * every tool, action, colour and width is a target, so the whole studio works by head + wink (or dwell) alone.
 */
export function controlFaces(mode: AppMode, words = false, guide = true, lang: VoiceLanguage = 'vi'): ReadonlyMap<TargetId, ControlFace> {
  const stopped = mode.availability === 'stopped';
  const rest = mode.availability === 'Rest';
  // Hints name the spoken word in Words mode (interaction v3), the calibrated sound otherwise.
  const h = (sound: string, wordVi: string, wordEn?: string): string => (words ? (lang === 'en' && wordEn ? wordEn : wordVi) : sound);
  const ph = mode.draw.phase;
  const tool = ph.kind === 'Move' ? 'Move' : ph.tool;
  const draft = ph.kind !== 'Move' || mode.overlay.kind === 'Shapes';
  const held = mode.pointer.kind === 'Held' || mode.pointer.kind === 'Reanchor';
  const faces = new Map<TargetId, ControlFace>([
    [CONTROL.start, stopped
      ? { label: 'Start', hint: 'camera + mic', icon: 'play', cls: 'pri' }
      : { label: 'Camera and mic on', hint: 'running', icon: 'play', disabled: true }],
    [CONTROL.recentre, { label: 'Căn giữa', hint: h('look ahead', '“căn giữa”', '“recenter”'), icon: 'target', disabled: stopped }],
    [CONTROL.move, { label: 'Di chuyển', hint: 'không vẽ', icon: 'move', pressed: tool === 'Move' }],
    [CONTROL.line, { label: 'Đường', hint: h('ah → arm', '“đường thẳng”', '“line”'), icon: 'line', pressed: tool === 'Line' }],
    [CONTROL.circle, { label: 'Tròn', hint: h('2 điểm', '“hình tròn”', '“circle”'), icon: 'circle', pressed: tool === 'Circle' }],
    [CONTROL.rect, { label: 'Chữ nhật', hint: h('2 điểm', '“chữ nhật”', '“rectangle”'), icon: 'rect', pressed: tool === 'Rect' || tool === 'Square' }],
    [CONTROL.free, { label: 'Bút chì', hint: h('hạ / nhấc', '“bút chì”', '“pencil”'), icon: 'free', pressed: tool === 'Free' }],
    [CONTROL.shapes, { label: stampOf(tool)?.name ?? (tool === 'Curve' ? 'Đường cong' : 'Hình mẫu'),
      hint: h('chọn hình', '“hình mẫu”', '“shapes”'), icon: 'shapes',
      pressed: stampOf(tool) !== undefined || tool === 'Curve' || mode.overlay.kind === 'Shapes' }],
    // The Undo control drops a draft first (it reads Hủy then), so it never deletes a finished shape by surprise.
    [CONTROL.undo, draft
      ? { label: 'Hủy', hint: h('bỏ nét dở', '“hủy”', '“cancel”'), icon: 'undo', cls: 'pri' }
      : { label: `Hoàn tác (${mode.draw.ink.operations.length})`, hint: h('ah / oo', '“hoàn tác”', '“undo”'), icon: 'undo' }],
    [CONTROL.redo, { label: 'Làm lại', hint: h('redo', '“làm lại”', '“redo”'), icon: 'redo' }],
    [CONTROL.lock, held
      ? { label: 'Thả trỏ', hint: h('ee', 'nhắm 2 mắt'), icon: 'unlock', pressed: true, disabled: stopped || rest }
      : { label: 'Giữ trỏ', hint: h('ee', 'nhắm 2 mắt'), icon: 'lock', disabled: stopped || rest }],
    [CONTROL.export, { label: 'Xuất PNG', hint: 'lưu ảnh', icon: 'image' }],
    [CONTROL.pause, rest
      ? { label: 'Tiếp tục', hint: h('ah → resume', '“tiếp tục”', '“resume”'), icon: 'play', cls: 'pri' }
      : { label: 'Nghỉ', hint: h('ah → rest', '“tạm nghỉ”', '“rest”'), icon: 'pause', disabled: stopped }],
    [CONTROL.help, { label: 'Hướng dẫn', hint: guide ? 'đang bật' : 'đang tắt', icon: 'help', pressed: guide }],
    // Short labels: the 13-cell top row is 80 px wide at 1366 px (R8.8 name kept in the hint and the guide line).
    [CONTROL.stop, { label: 'Stop', hint: 'camera + mic', icon: 'stop', cls: 'stop' }],
  ]);
  if (mode.overlay.kind === 'Shapes') {
    for (const stamp of STAMPS) faces.set(shapeTarget(stamp.id), {
      label: stamp.name, hint: stamp.aspect === 'free' ? 'co giãn hai chiều' : 'giữ tỉ lệ', icon: 'shapes', thumbnail: stamp.id,
    });
    faces.set(shapeTarget('Curve'), { label: 'Đường cong', hint: 'đầu · cuối · uốn', icon: 'curve', thumbnail: 'Curve' });
    faces.set(SHAPES_CLOSE, { label: 'Đóng', hint: lang === 'en' ? 'or say “cancel”' : 'hoặc nói “hủy”', icon: 'undo' });
  }
  faces.set(CONTROL.fill, {
    label: 'Tô màu', hint: h('đổ màu vùng', '“tô màu”', '“fill”'), icon: 'fill', pressed: tool === 'Fill',
  });
  faces.set(CONTROL.eraseShape, {
    label: 'Tẩy hình', hint: h('xoá 1 hình', '“tẩy hình”', '“erase shape”'), icon: 'eraseShape', pressed: tool === 'EraseShape',
  });
  faces.set(CONTROL.erasePen, {
    label: 'Tẩy nét', hint: h('hạ / nhấc', '“tẩy nét”', '“erase stroke”'), icon: 'erasePen', pressed: tool === 'ErasePen',
  });
  // Guide off (owner 2026-12-01): labels only on the top row, a calmer screen for a user who knows the tools.
  if (!guide) {
    for (const [id, f] of faces) if (id !== CONTROL.help && id !== CONTROL.start) faces.set(id, { ...f, hint: '' });
  }
  for (const c of INK_COLOURS) {
    faces.set(colourTarget(c.value), {
      label: COLOUR_LABEL[c.value] ?? c.name, hint: mode.draw.ink.colour === c.value ? 'đang dùng' : '', icon: 'line',
      swatch: c.value, pressed: mode.draw.ink.colour === c.value,
    });
  }
  INK_WIDTHS_PX.forEach((w, i) => {
    faces.set(widthTarget(w), {
      label: INK_WIDTH_NAMES[i] ?? `${w} px`, hint: `${w} px`, icon: 'line', stroke: w, pressed: mode.draw.ink.widthPx === w,
    });
  });
  return faces;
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

  let correctionNotice: (NonNullable<Notice> & { untilMs: number }) | null = null;
  const say = (text: string, tone: NonNullable<Notice>['tone'] = 'info'): void => { notice = { text, tone }; };

  // ---- profile load (R1.11) ----
  const initial = store.load();
  initial?.classes.forEach((c, i) => { if (i < 3) draftLabels[i] = c.label; });
  const issue = store.lastIssue();
  if (issue?.kind === 'discarded') say(`The saved profile was invalid (${issue.reason}) and was removed. Please calibrate again.`, 'warn');
  else if (issue?.kind === 'unavailable') say('Browser storage is unavailable; a new calibration will last for this page only.', 'warn');

  const prefs: StorageLike | null = deps.storage !== undefined ? deps.storage
    : (() => { try { return win?.localStorage ?? null; } catch { return null; } })();
  const projectStore = createProjectStore(prefs);
  let projectStatus = '';
  let projectUnreadable = false;
  let projectPaused = false;
  let projectBusy = false;
  let projectAutosave = '';
  let projectTimer: ReturnType<typeof setTimeout> | null = null;
  let projectPending = false;
  let projectRevision = 0;
  let restoredProject: ProjectDocument | null = null;
  const projectFailure = (e: unknown, autosave = false): void => {
    const reason = e instanceof ProjectStorageError ? e.reason : 'unavailable';
    if (reason === 'unreadable' && autosave) { projectUnreadable = true; projectPaused = true; }
    projectStatus = '';
    const messages = {
      unavailable: 'Project storage is unavailable. Download a project file to keep your work.',
      denied: 'Browser access to project storage was denied. Download a project file to keep your work.',
      quota: 'Browser storage is full. Autosave failed; download a project file to keep your work.',
      unreadable: autosave ? 'Unreadable autosave preserved. Autosave is paused until you confirm its removal.'
        : 'Previous drawing is unreadable and has been preserved. Your current drawing and autosave are unchanged.',
      invalid: `Project could not be saved: ${e instanceof Error ? e.message : 'invalid content'}`,
    };
    projectAutosave = messages[reason];
  };
  try { restoredProject = projectStore.load(); } catch (e) { projectFailure(e, true); }
  const ONBOARDING_KEY = 'vj-guide-onboarding';
  let onboarding = (() => {
    try {
      const raw: unknown = JSON.parse(prefs?.getItem(ONBOARDING_KEY) ?? 'null');
      if (typeof raw === 'object' && raw !== null) {
        const value = raw as Record<string, unknown>;
        if (typeof value['clicks'] === 'number' && Number.isInteger(value['clicks']) && value['clicks'] >= 0
          && typeof value['shapeDrawn'] === 'boolean') {
          return { clicks: Math.min(8, value['clicks']), shapeDrawn: value['shapeDrawn'] };
        }
      }
    } catch { /* unavailable or malformed storage: start onboarding in memory */ }
    return { clicks: 0, shapeDrawn: false };
  })();
  const onboardingComplete = (): boolean => onboarding.clicks >= 8 && onboarding.shapeDrawn;
  const saveOnboarding = (): void => {
    try { prefs?.setItem(ONBOARDING_KEY, JSON.stringify(onboarding)); } catch { /* this page only */ }
  };
  const countGuideClick = (): void => {
    if (onboarding.clicks >= 8) return;
    onboarding = { ...onboarding, clicks: onboarding.clicks + 1 };
    saveOnboarding();
  };
  // Manual left/right eye swap on top of the measured/default one (owner 2026-12-01: left and right were reversed).
  const EYE_SWAP_FLIP_KEY = 'vj-eye-swap-flip';
  let eyeSwapFlip = (() => { try { return prefs?.getItem(EYE_SWAP_FLIP_KEY) === '1'; } catch { return false; } })();
  const INVERT_X_KEY = 'vj-invert-x';
  let invertX = (() => { try { return prefs?.getItem(INVERT_X_KEY) === '1'; } catch { return false; } })();
  const ASSIST_KEY = 'vj-shape-assist';
  const assistOn = (() => { try { return prefs?.getItem(ASSIST_KEY) !== '0'; } catch { return true; } })();
  const SUGGESTIONS_KEY = 'vj-completion-suggestions';
  const suggestionsOn = (() => { try { return prefs?.getItem(SUGGESTIONS_KEY) !== '0'; } catch { return true; } })();
  const GRID_KEY = 'vj-dot-grid';
  const gridOn = (() => { try { return prefs?.getItem(GRID_KEY) !== '0'; } catch { return true; } })();
  const SYMMETRY_KEY = 'vj-symmetry';
  const symmetryOn = (() => { try { return prefs?.getItem(SYMMETRY_KEY) === '1'; } catch { return false; } })();
  const DRAW_GAIN_KEY = 'vj-draw-sensitivity';
  let drawGainId: DrawGainId = (() => { try { return parseDrawGainId(prefs?.getItem(DRAW_GAIN_KEY)); } catch { return 'medium'; } })();
  const VOICE_LANG_KEY = 'vj-voice-lang';
  let voiceLang: VoiceLanguage = (() => { try { return prefs?.getItem(VOICE_LANG_KEY) === 'en' ? 'en' : 'vi'; } catch { return 'vi'; } })();
  const voiceTeachStore = createVoiceTeachStore(prefs);
  let voiceTeach: VoiceTeachData = voiceTeachStore.load();
  let teachOpen = false;
  // Settings window (owner 2026-12-02): opened by voice or a deliberate double blink; head tilt scrolls it.
  let settingsOpen = false;
  let settingsResumeTool: 'Free' | 'ErasePen' | null = null;
  let doubleBlink: DoubleBlinkState = INITIAL_DOUBLE_BLINK_STATE;
  let tiltLastMs: number | null = null;
  let lastSpeakerScore: SpeakerScore | null = null;
  let teachQueue: CoreVoiceCommand[] = [];
  let teachCmd: CoreVoiceCommand | null = null;
  let teachTakes: { activeMfccs: readonly Mfcc12[]; voicedMfccs: readonly Mfcc12[] }[] = [];
  let teachMeasuring = false;
  let teachLevel = 0;
  let teachSpeaking = false;
  let teachStatus = '';
  let teachRetryReason = '';

  const speakerGateReady = (): boolean => (
    voiceTeach.speakerProfile !== null
    && voiceTeach.templates[voiceLang].length >= SPEAKER_GATE_MIN_COMMANDS
  );
  const effectiveSpeakerOnly = (): boolean => voiceTeach.speakerOnly && speakerGateReady();

  const syncSpokenVoiceConfig = (): void => {
    spoken?.setVoiceConfig?.({
      templates: voiceTeach.templates[voiceLang],
      speakerProfile: voiceTeach.speakerProfile,
      speakerOnly: effectiveSpeakerOnly(),
      speakerMargin: voiceTeach.speakerMargin,
    });
  };
  const cancelTeachRecording = (): void => {
    teachQueue = [];
    teachCmd = null;
    teachTakes = [];
    teachMeasuring = false;
    teachSpeaking = false;
    teachLevel = 0;
    teachStatus = '';
    teachRetryReason = '';
    teachSegmenter.reset();
  };
  const startTeachCommand = (cmd: CoreVoiceCommand, prefix = ''): void => {
    teachCmd = cmd;
    teachTakes = [];
    teachMeasuring = true;
    teachRetryReason = '';
    teachSegmenter.reset();
    teachStatus = prefix ? `${prefix} Chờ đo tiếng ồn phòng (0,5 giây)…` : 'Chờ đo tiếng ồn phòng (0,5 giây)…';
  };
  const teachSegmenter = createVoiceSegmenter({
    endSilenceMs: 300,
    maxDurationMs: 1600,
    minActiveFrames: 8,
    roomMeasureMs: 500,
    speechAboveFloorDb: 12,
    onsetMinVoicedFrames: 3,
    onState(info) {
      teachSpeaking = info.speaking;
      const rel = Math.max(0, Math.min(1, (info.levelDb - info.floorDb) / 30));
      teachLevel = rel;
      if (teachCmd === null) return;
      if (info.measuring) {
        teachMeasuring = true;
      } else if (teachMeasuring) {
        teachMeasuring = false;
        if (!info.speaking) {
          if (teachRetryReason !== '') {
            teachStatus = teachRetryReason;
            teachRetryReason = '';
          } else {
            teachStatus = teachTakes.length > 0
              ? `✓ Đã nhận lần ${teachTakes.length}/${TEACH_TAKES_REQUIRED}! Nói tiếp…`
              : 'Đang chờ bạn nói…';
          }
        }
      } else if (info.speaking) {
        teachStatus = 'Đang ghi âm…';
      }
    },
    onSegment(seg) {
      if (teachCmd === null) return;
      if (seg.timedOut || seg.frameCount > 160) {
        teachMeasuring = true;
        teachRetryReason = 'Dài quá 1,6 giây — nói ngắn gọn lại';
        teachSegmenter.reset();
        teachStatus = 'Dài quá 1,6 giây — chờ…';
        return;
      }
      if (seg.activeMfccs.length < 8 || seg.voicedMfccs.length < 4) {
        teachMeasuring = true;
        teachRetryReason = 'Chưa nghe rõ — đọc lại';
        teachSegmenter.reset();
        teachStatus = 'Chưa nghe rõ — chờ…';
        return;
      }
      teachTakes.push({ activeMfccs: seg.activeMfccs, voicedMfccs: seg.voicedMfccs });
      if (teachTakes.length < TEACH_TAKES_REQUIRED) {
        teachMeasuring = true;
        teachRetryReason = '';
        teachSegmenter.reset();
        teachStatus = `✓ Đã nhận lần ${teachTakes.length}/${TEACH_TAKES_REQUIRED}! Chờ…`;
        return;
      }
      const tpl = buildTaughtWordTemplate(teachCmd, teachTakes.map((t) => t.activeMfccs));
      if (tpl === null) {
        teachTakes = [];
        teachMeasuring = true;
        teachRetryReason = 'Chưa nghe rõ — đọc lại';
        teachSegmenter.reset();
        teachStatus = 'Chưa nghe rõ — chờ…';
        return;
      }
      const stored: StoredTaughtTemplate = {
        ...tpl,
        voicedTakes: teachTakes.map((t) => t.voicedMfccs),
      };
      const prevList = voiceTeach.templates[voiceLang].filter((x) => x.command !== teachCmd);
      const nextTemplates = { ...voiceTeach.templates, [voiceLang]: [...prevList, stored] };
      const speakerProfile = rebuildSpeakerProfile(nextTemplates);
      voiceTeach = {
        ...voiceTeach,
        templates: nextTemplates,
        speakerProfile,
        speakerOnly: speakerProfile !== null && voiceTeach.speakerOnly,
      };
      voiceTeachStore.save(voiceTeach);
      syncSpokenVoiceConfig();
      const finishedPhrase = coreCommandPhrase(teachCmd, voiceLang);
      const nextCmd = teachQueue.shift() ?? null;
      if (nextCmd !== null) {
        startTeachCommand(nextCmd, `✓ Xong “${finishedPhrase}”!`);
      } else {
        cancelTeachRecording();
        say(`Đã dạy xong “${finishedPhrase}”.`, 'ok');
      }
    },
  });

  const setLanguage = (next: VoiceLanguage): void => {
    if (next === voiceLang) return;
    cancelTeachRecording();
    voiceLang = next;
    try { prefs?.setItem(VOICE_LANG_KEY, next); } catch { /* storage unavailable */ }
    spokenLoadSeq += 1;
    spokenLoading = false;
    spoken?.dispose();
    spoken = null;
    listening = null;
    latchMarker = null;
    if (micLive && (wordsMode || initial === null)) {
      void ensureSpoken();
    } else {
      say(next === 'en' ? 'Speech language: English.' : 'Ngôn ngữ nói: Tiếng Việt.', 'info');
    }
  };

  const toggleSpeakerOnly = (): void => {
    if (!speakerGateReady()) {
      say(`Cần dạy ít nhất ${SPEAKER_GATE_MIN_COMMANDS} lệnh trong “Dạy giọng” trước (hồ sơ cần nhiều nguyên âm).`, 'warn');
      return;
    }
    const next = !voiceTeach.speakerOnly;
    voiceTeach = { ...voiceTeach, speakerOnly: next };
    voiceTeachStore.save(voiceTeach);
    syncSpokenVoiceConfig();
    say(next ? 'Đã bật “Chỉ nghe giọng tôi”.' : 'Đã tắt “Chỉ nghe giọng tôi”.', 'info');
  };

  const setSpeakerMargin = (margin: number): void => {
    if (!Number.isFinite(margin)) return;
    const clamped = Math.max(0.6, Math.min(1.8, margin));
    voiceTeach = { ...voiceTeach, speakerMargin: clamped };
    voiceTeachStore.save(voiceTeach);
    syncSpokenVoiceConfig();
  };

  const deleteAllVoiceTeach = (): void => {
    cancelTeachRecording();
    if (win !== null && !win.confirm('Xoá toàn bộ mẫu giọng đã dạy và hồ sơ “Chỉ nghe giọng tôi”?')) return;
    voiceTeachStore.delete();
    voiceTeach = EMPTY_VOICE_TEACH;
    lastSpeakerScore = null;
    syncSpokenVoiceConfig();
    say('Đã xoá toàn bộ dữ liệu giọng nói.', 'info');
  };

  const screens = mountScreens(root, {
    onSaveProject: () => saveProjectFile(),
    onOpenProject: (file) => { void openProjectFile(file); },
    onRestoreProject: () => restoreProject(),
    onDiscardProject: () => {
      if (!projectUnreadable || win?.confirm('Discard unreadable autosave? This removes only the unreadable browser copy.') !== true) return;
      try {
        projectStore.discardUnreadable();
        projectUnreadable = false;
        projectAutosave = '';
        if (projectStore.load() !== null) {
          projectPaused = true;
          projectStatus = '';
          projectAutosave = 'Autosave changed in another tab and was preserved. Reload to open it; autosave remains paused.';
          return;
        }
        projectPaused = false;
        projectStatus = 'Unreadable autosave discarded. Future drawing changes will autosave in this browser.';
        if (projectPending) {
          if (projectTimer !== null) clearTimeout(projectTimer);
          projectTimer = setTimeout(flushProject, AUTOSAVE_DEBOUNCE_MS);
          projectStatus = 'Unreadable autosave discarded. Saving your completed drawing in this browser…';
        }
      } catch (e) { projectFailure(e); }
    },
    onControl: (id, gesture) => onControl(id, gesture),
    onQuickCalibrate: (gesture) => quickCalibrate(gesture),
    onWordsOnly: () => {
      wordsMode = true; // remembered (WORDS_KEY) only once the speech model has loaded (agy v4 flows #1)
      if (micLive) void ensureSpoken();
      dispatch({ type: 'native-action', action: { kind: 'words-only' }, tMs: mono() });
    },
    onDeleteProfile: () => deleteProfile(),
    onToggleInvertX: () => setInvertX(!invertX),
    onResetGuide: () => {
      onboarding = { clicks: 0, shapeDrawn: false };
      saveOnboarding();
      setGuide(true);
    },
    onToggleShapeAssist: () => {
      const enabled = session.state().draw.ink.shapeAssist === false;
      dispatch({ type: 'native-action', action: { kind: 'set-shape-assist', enabled }, tMs: mono() });
      try { prefs?.setItem(ASSIST_KEY, enabled ? '1' : '0'); } catch { /* this page only */ }
      say(enabled ? 'Đã bật Tự chỉnh hình' : 'Đã tắt Tự chỉnh hình');
    },
    onToggleSuggestions: () => {
      const enabled = session.state().draw.ink.suggestions === false;
      dispatch({ type: 'native-action', action: { kind: 'set-suggestions', enabled }, tMs: mono() });
      try { prefs?.setItem(SUGGESTIONS_KEY, enabled ? '1' : '0'); } catch { /* this page only */ }
    },
    onToggleDotGrid: () => {
      const enabled = session.state().draw.ink.dotGrid === false;
      dispatch({ type: 'native-action', action: { kind: 'set-dot-grid', enabled }, tMs: mono() });
      try { prefs?.setItem(GRID_KEY, enabled ? '1' : '0'); } catch { /* this page only */ }
    },
    onToggleSymmetry: () => setSymmetry(!(session.state().draw.ink.symmetry ?? false)),
    onCycleDrawSensitivity: () => {
      drawGainId = nextDrawGainId(drawGainId);
      const preset = drawGainPreset(drawGainId);
      try { prefs?.setItem(DRAW_GAIN_KEY, drawGainId); } catch { /* this page only */ }
      pipeline.setDrawGain?.(preset.gain);
      say(`Độ nhạy khi vẽ: ${preset.label}`);
    },
    onToggleEyeSwap: () => {
      eyeSwapFlip = !eyeSwapFlip;
      try { prefs?.setItem(EYE_SWAP_FLIP_KEY, eyeSwapFlip ? '1' : '0'); } catch { /* this page only */ }
      eyeState = INITIAL_EYE_STATE;
      noteEyes(eyeSwapFlip ? 'Đã đổi mắt trái/phải' : 'Mắt trái/phải về mặc định', 3000);
    },
    onLanguage: (lang) => setLanguage(lang),
    onSettingsToggle: (open) => {
      settingsOpen = open;
      tiltLastMs = null;
      if (open) {
        eyeState = INITIAL_EYE_STATE;
        dwell = null;
        dispatch({ type: 'clear-completion', tMs: mono() });
        const ph = session.state().draw.phase;
        if (ph.kind === 'Preview' && isPathPen(ph.tool)) {
          settingsResumeTool = ph.tool as 'Free' | 'ErasePen';
          dispatch({ type: 'native-action', action: { kind: 'lift-pen' }, tMs: mono() });
        } else {
          settingsResumeTool = null;
        }
      } else if (settingsResumeTool !== null) {
        const tool = settingsResumeTool;
        settingsResumeTool = null;
        if (session.state().draw.phase.kind === 'Move') {
          dispatch({ type: 'native-action', action: { kind: 'select-tool', tool }, tMs: mono() });
        }
      }
    },
    onOpenTeach: () => {
      teachOpen = !teachOpen;
      if (teachOpen) { spoken?.setEnabled(false); dispatch({ type: 'clear-completion', tMs: mono() }); }
      else cancelTeachRecording();
    },
    onToggleSpeakerOnly: () => toggleSpeakerOnly(),
    teach: {
      onClose: () => { teachOpen = false; cancelTeachRecording(); },
      onStartAll: () => {
        if (!micLive) return;
        const missing = CORE_VOICE_COMMANDS.map((c) => c.id)
          .filter((id) => !voiceTeach.templates[voiceLang].some((t) => t.command === id));
        const list = missing.length > 0 ? missing : CORE_VOICE_COMMANDS.map((c) => c.id);
        teachQueue = list.slice(1);
        startTeachCommand(list[0]!);
      },
      onTeachOne: (cmd) => {
        if (!micLive) return;
        teachQueue = [];
        startTeachCommand(cmd);
      },
      onCancelRecord: () => cancelTeachRecording(),
      onToggleSpeakerOnly: () => toggleSpeakerOnly(),
      onSpeakerMargin: (m) => setSpeakerMargin(m),
      onDeleteAll: () => deleteAllVoiceTeach(),
    },
    onLabel: (i, label) => { draftLabels[i] = label; },
    paint: {
      ink: (g, w, h, dpr) => renderOperations(g, session.state().draw.ink, w, h, dpr),
      thumbnail: renderThumbnail,
      preview: (g, cursorLocal, w, h, dpr) => {
        if (session.state().overlay.kind === 'Shapes') return;
        const d = session.state().draw;
        const shape = previewGeometry(d, cursorLocal, undefined, { width: w, height: h });
        const shapes = shape === null ? null : d.ink.symmetry ? [shape, mirrorPreview(shape, w / 2)] : shape;
        renderPreview(g, shapes, d.ink, w, h, dpr);
        if (d.phase.kind === 'Preview') renderCompletion(g, d.phase.completion?.displayed ?? null, w, h, dpr,
          root.ownerDocument.documentElement.dataset.theme === 'dark');
        if (d.phase.kind !== 'Move' && d.phase.snap?.target) {
          g.save(); g.scale(dpr, dpr);
          paintSnapTarget(g, d.phase.snap.from, d.phase.snap.target.point,
            root.ownerDocument.documentElement.dataset.theme === 'dark');
          g.restore();
        }
      },
    },
  });
  // Words mode is the default direction (owner, 2026-11-30): once chosen, open Voice Studio directly next time;
  // the vowel calibration stays available for Sounds mode only. Only this flag is stored, nothing audio-derived.
  const WORDS_KEY = 'vj-words-mode';
  // `?words=0` overrides a remembered choice so a user is never stuck in Words mode (agy v4 flows #1).
  const wordsWanted = win?.location?.search.includes('words=0') !== true;
  const wordsChosen = wordsWanted && (() => { try { return prefs?.getItem(WORDS_KEY) === '1'; } catch { return false; } })();
  const session = createSession(screens.stage(), initial !== null || wordsChosen || restoredProject !== null, initial);
  session.dispatch({ type: 'native-action', action: { kind: 'set-shape-assist', enabled: assistOn }, tMs: mono() });
  session.dispatch({ type: 'native-action', action: { kind: 'set-suggestions', enabled: suggestionsOn }, tMs: mono() });
  session.dispatch({ type: 'native-action', action: { kind: 'set-dot-grid', enabled: gridOn }, tMs: mono() });
  session.dispatch({ type: 'native-action', action: { kind: 'set-symmetry', enabled: symmetryOn }, tMs: mono() });
  if (restoredProject !== null) {
    session.dispatch({ type: 'native-action', action: { kind: 'load-project',
      draw: { ink: restoredProject.draw.ink, phase: { kind: 'Move' } } }, tMs: mono() });
    projectStatus = 'Restored autosave from this browser (not a file backup).';
    const canvas = session.state().layout.canvas;
    if (canvas.width !== restoredProject.canvas.width || canvas.height !== restoredProject.canvas.height) {
      projectStatus += ` Canvas ${restoredProject.canvas.width} × ${restoredProject.canvas.height}; current ${canvas.width} × ${canvas.height}. Coordinates are unchanged; some content may be outside the view.`;
    }
  }
  let projectObservedInk = session.state().draw.ink;
  const projectSnapshot = (): ProjectDocument => {
    const canvas = session.state().layout.canvas;
    return createProject(session.state().draw, canvas.width > 0 && canvas.height > 0 ? canvas : screens.stage());
  };
  const projectReady = (allowStudioEntry = false): boolean => {
    if ((!allowStudioEntry && session.state().screen !== 'Voice Studio') || session.state().draw.phase.kind !== 'Move' || projectBusy) {
      projectStatus = 'Finish or cancel the shape first';
      return false;
    }
    return true;
  };
  const flushProject = (): void => {
    if (projectTimer !== null) clearTimeout(projectTimer);
    projectTimer = null;
    if (!projectPending || projectPaused) return;
    try {
      projectStore.save(projectSnapshot());
      projectPending = false;
      projectAutosave = 'Autosaved in this browser (not a file backup)';
    } catch (e) { projectFailure(e, true); }
  };
  const observeProject = (): void => {
    const ink = session.state().draw.ink;
    if (ink === projectObservedInk) return;
    projectObservedInk = ink;
    projectRevision++;
    projectPending = true;
    if (projectPaused) return;
    if (projectTimer !== null) clearTimeout(projectTimer);
    projectTimer = setTimeout(flushProject, AUTOSAVE_DEBOUNCE_MS);
  };
  const saveProjectFile = (): void => {
    if (!projectReady()) return;
    try {
      const text = serializeProject(projectSnapshot());
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
      const link = doc.createElement('a');
      link.href = url;
      link.download = 'ghostbrush.ghostbrush.json';
      root.append(link);
      try { link.click(); } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
      projectStatus = 'Download started';
    } catch (e) { projectFailure(e); }
  };
  const installProject = (project: ProjectDocument, label: string): void => {
    // No replacement until the old drawing has a recoverable, validated snapshot.
    projectStore.recover(projectSnapshot());
    if (session.state().profile === null) wordsMode = true;
    calibrateAfterStart = false;
    controller.cancel();
    // Shell-owned centring/eye state must not complete an action begun on the previous document.
    centre = null;
    eyeState = INITIAL_EYE_STATE;
    holdLayoutRev = null;
    cursorHistory = [];
    dispatch({ type: 'native-action', action: { kind: 'load-project',
      draw: { ink: project.draw.ink, phase: { kind: 'Move' } } }, tMs: mono() });
    projectStatus = label;
    const canvas = session.state().layout.canvas;
    if (canvas.width !== project.canvas.width || canvas.height !== project.canvas.height) {
      projectStatus += ` Canvas ${project.canvas.width} × ${project.canvas.height}; current ${canvas.width} × ${canvas.height}. Coordinates are unchanged; some content may be outside the view.`;
    }
    observeProject();
  };
  const openProjectFile = async (file: File): Promise<void> => {
    if (!projectReady(true)) return;
    if (file.size > PROJECT_LIMITS.maxBytes) { projectStatus = 'bytes: project exceeds 10 MiB'; return; }
    const ink = session.state().draw.ink;
    const revision = projectRevision;
    projectBusy = true;
    try {
      const parsed = parseProject(await file.text());
      if (!alive) return;
      if (!parsed.ok) { projectStatus = parsed.error; return; }
      if (session.state().draw.ink !== ink || projectRevision !== revision || session.state().draw.phase.kind !== 'Move') {
        projectStatus = 'Drawing changed while reading the file. Finish or cancel the shape and open the file again.';
        return;
      }
      installProject(parsed.project, 'Opened project');
    } catch (e) {
      if (e instanceof ProjectStorageError) projectFailure(e);
      else projectStatus = 'Could not read the project file. Your drawing is unchanged.';
    }
    finally { projectBusy = false; }
  };
  const restoreProject = (): void => {
    if (!projectReady()) return;
    try {
      const previous = projectStore.previous();
      if (previous === null) { projectStatus = 'No previous drawing'; return; }
      installProject(previous, 'Restored previous drawing');
    } catch (e) { projectFailure(e); }
  };
  const setSymmetry = (enabled: boolean): void => {
    dispatch({ type: 'native-action', action: { kind: 'set-symmetry', enabled }, tMs: mono() });
    try { prefs?.setItem(SYMMETRY_KEY, enabled ? '1' : '0'); } catch { /* this page only */ }
    say(enabled ? 'Đã bật Vẽ đối xứng' : 'Đã tắt Vẽ đối xứng');
  };
  let wordsMode = wordsChosen || (restoredProject !== null && initial === null);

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
  let confined = false;
  let boundaryContact = false;
  const dispatch = (e: AppEvent): void => {
    const current = session.state(); const before = current.draw.phase;
    // An onset just before canvas entry can still refer to the row in a look-back ring. Head commands stay confined;
    // native mouse actions deliberately bypass this so any button remains reachable by the helper.
    if (confined && current.pointer.kind !== 'Held' && current.pointer.kind !== 'Reanchor') {
      if (e.type === 'spoken' && e.value.latchedPosition !== null) e = { ...e, value: { ...e.value,
        latchedPosition: confineToCanvas(e.value.latchedPosition, current.layout.canvas, true).position } };
      if (e.type === 'command') e = { ...e, value: { ...e.value,
        latchedPosition: confineToCanvas(e.value.latchedPosition, current.layout.canvas, true).position, targetId: 'canvas' } };
    }
    const prevOps = current.draw.ink.operations;
    const prevNotice = correctionNotice;
    session.dispatch(e);
    observeProject();
    const m = session.state(); const after = m.draw.phase;
    if (correctionNotice === prevNotice && m.draw.ink.operations !== prevOps) correctionNotice = null;
    // A committed drawing counts even when placed by voice/mouse; redo and eraser operations do not.
    if (!onboarding.shapeDrawn && m.draw.ink.operations.length > current.draw.ink.operations.length
      && ((before.kind === 'Preview' && before.tool !== 'ErasePen')
        || (e.type === 'spoken' && e.value.parse.ok && e.value.parse.intent.kind === 'shape'))) {
      onboarding = { ...onboarding, shapeDrawn: true };
      saveOnboarding();
    }
    const wasConfined = confined;
    if (after.kind === 'Move' || m.availability === 'Rest' || m.availability === 'stopped') confined = false;
    else if (before.kind !== 'Move' && after.tool !== before.tool) confined = false;
    if (wasConfined && !confined) pipeline.setFineMode?.(false);
  };
  const tagNow = (request: number): Tag => {
    const m = session.state();
    return { generation: m.generation, context: m.context, request };
  };

  let lastAvailability: string | null = null;
  // On-screen guide (owner 2026-12-01): on by default, remembered locally (one flag, nothing else).
  const GUIDE_KEY = 'vj-guide';
  let guideOn = (() => { try { return prefs?.getItem(GUIDE_KEY) !== '0'; } catch { return true; } })();
  let fullGuideOpen = false;
  let guideRelevantKey = '';
  let guideChangedAt = 0;
  const SETTINGS_VOICE_ITEMS: Readonly<Record<string, SettingsItem>> = {
    'set-guide-reset': 'guide-reset', 'set-teach': 'teach', 'set-speaker': 'speaker', 'set-invert': 'invert',
    'set-assist': 'assist', 'set-suggest': 'suggest', 'set-grid': 'grid', 'set-sensitivity': 'sensitivity',
    'set-eyeswap': 'eyeswap', 'set-recal': 'recal', 'set-delete': 'delete', 'set-save': 'save',
  };
  /** Voice for the settings window. Returns true when the phrase was a settings phrase (handled or deliberately ignored). */
  const handleSettingsVoice = (kind: string): boolean => {
    if (kind !== 'settings-open' && kind !== 'settings-close' && kind !== 'settings-down' && kind !== 'settings-up'
      && !(kind in SETTINGS_VOICE_ITEMS)) return false;
    const outcome = (text: string, tone: 'ok' | 'info' = 'ok'): void => {
      if (heardList[0] !== undefined) heardList[0] = { ...heardList[0], outcome: { text, tone } };
    };
    const m = session.state();
    if (kind === 'settings-open') {
      if (m.screen !== 'Voice Studio' || (m.availability !== 'live' && m.availability !== 'Rest')) return true;
      screens.settings.open();
      outcome('đã mở cài đặt');
    } else if (!settingsOpen) {
      // Item names only act while the window is open, so ordinary speech cannot flip a setting.
      return true;
    } else if (kind === 'settings-close') {
      screens.settings.close();
      outcome('đã đóng cài đặt');
    } else if (kind === 'settings-down' || kind === 'settings-up') {
      screens.settings.scrollBy(kind === 'settings-down' ? 220 : -220);
      outcome(kind === 'settings-down' ? 'cuộn xuống' : 'cuộn lên');
    } else {
      const item = SETTINGS_VOICE_ITEMS[kind]!;
      outcome(screens.settings.activate(item) ? 'đã chọn mục cài đặt' : 'mục này chưa dùng được', 'info');
    }
    return true;
  };
  /** Head tilt scrolls the settings window: look up = up, look down = down, after a 5 degree dead zone. */
  const settingsTiltTick = (s: HeadSample): void => {
    if (!settingsOpen || !s.faceFound) { tiltLastMs = null; return; }
    const dt = tiltLastMs === null ? 0 : Math.min(0.1, (s.tMs - tiltLastMs) / 1000);
    tiltLastMs = s.tMs;
    const d = s.pitchDeg - neutralPose.pitchDeg; // positive = head up (cursor up)
    const over = Math.abs(d) - 5;
    if (over <= 0 || dt <= 0) return;
    screens.settings.scrollBy(-Math.sign(d) * Math.min(over, 12) * 70 * dt);
  };
  const setGuide = (on: boolean): void => {
    guideOn = on;
    fullGuideOpen = on && onboardingComplete();
    guideRelevantKey = '';
    guideChangedAt = now();
    try { prefs?.setItem(GUIDE_KEY, on ? '1' : '0'); } catch { /* storage unavailable: this page only */ }
    noteEyes(on ? 'Đã bật hướng dẫn' : 'Đã tắt hướng dẫn');
  };
  // Once the pop-up has collapsed, a request opens help even if the big guide line is still on.
  const toggleGuide = (): void => setGuide(!guideOn || (onboardingComplete() && !fullGuideOpen));
  const HOVER_EXIT_PX = 12;
  /** Highlighted target per pointer sample: an eye click acts on what was highlighted at its onset (Codex verify N2). */
  let hoverHistory: { tMs: number; id: TargetId | null }[] = [];
  const hoverAt = (tMs: number): TargetId | null => {
    let best: TargetId | null = null;
    for (const h of hoverHistory) { if (h.tMs <= tMs) best = h.id; else break; }
    return best;
  };
  let autoCentre = false; // set when media start without a profile; cleared when Recentre is requested
  const projectNormally = defaultProjector(() => CONSTANTS.head.MAGNET_PX);
  const pipeline: RuntimePipeline = createRuntimePipeline(clock, {
    decision: (d) => {
      if (d.kind !== 'command') return;
      // Requirement C: while "Dạy giọng" is open no live command of any kind acts, including Sounds-mode pipeline decisions.
      if (teachOpen || settingsOpen) return;
      // Words mode and Sounds mode are exclusive (interaction v3 §7 #3): no voice burst acts while ASR is on.
      if (spoken?.enabled && d.event.source === 'voice') return;
      dispatch({ type: 'command', value: d.event, tMs: mono() });
    },
    pointer: (p) => {
      // Hover uses the same hysteresis as dwell, so the highlighted target is the one that will act (agy v5 #6).
      if (p.position !== null) {
        cursor = p.position;
        const pointer = session.state().pointer;
        hovered = confined && pointer.kind !== 'Held' && pointer.kind !== 'Reanchor'
          ? 'canvas' : stickyHit(p.position, session.state().layout, hovered, HOVER_EXIT_PX);
      }
      hoverHistory.push({ tMs: p.tMs, id: p.position === null ? null : hovered });
      if (hoverHistory.length > 0 && hoverHistory[0]!.tMs < p.tMs - 3000) hoverHistory = hoverHistory.filter((q) => q.tMs >= p.tMs - 2500);
      spoken?.pushPointer({ tMs: p.tMs, position: p.position });
      cursorHistory.push({ tMs: p.tMs, position: p.position });
      // Pruned by time, not count (agy v4 #5): at 60 fps 60 samples were only 1 s of history.
      if (cursorHistory.length > 0 && cursorHistory[0]!.tMs < p.tMs - 3000) cursorHistory = cursorHistory.filter((q) => q.tMs >= p.tMs - 2500);
      // Freehand pen down ("vẽ tự do"): the head pointer draws until "xong" / "chốt" / "hủy" / a wink.
      const ph = session.state().draw.phase;
      if (p.position === null) {
        if (ph.kind === 'Preview' && ph.tool === 'Free' && (ph.completion?.displayed || ph.completion?.pending || ph.completionHold)) {
          dispatch({ type: 'clear-completion', tMs: p.tMs });
        }
      } else if (ph.kind !== 'Move' && !settingsOpen) {
        dispatch({ type: 'stroke-point', point: p.position, boundaryContact, tMs: p.tMs });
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
      // Re-send when the session left the state on its own (Resume sets 'waiting'); a manual Pause ignores it.
      const agrees = m.availability === want || (m.availability === 'Rest' && m.restKind === 'manual');
      if (want === lastAvailability && agrees) return;
      lastAvailability = want;
      dispatch({ type: 'availability', state: want, tag: tagNow(0), tMs: mono() });
    },
    lock: (event, position, _t, neutral) => {
      if (neutral !== undefined) neutralPose = neutral; // eye gestures' frontal gate follows the shifted neutral (agy #9)
      dispatch({ type: 'lock-event', event, position, tMs: mono() });
    },
    neutral: (pose) => { neutralPose = pose; },
    requestTimer: (timer, dueMs) => dispatch({ type: 'timer-request', timer, tag: tagNow(Math.floor(dueMs)), dueMs, tMs: mono() }),
  }, {
    layout: session.state().layout, context: session.state().context, invertX, drawGain: drawGainPreset(drawGainId).gain,
    // Project before the pipeline records its rings: Sounds-mode latches and Words/eye/dwell share this position.
    project: (aim, layout) => {
      const m = session.state(); const ph = m.draw.phase;
      const drawing = m.screen === 'Voice Studio' && ph.kind !== 'Move' && ph.tool !== 'EraseShape' && ph.tool !== 'Fill'
        && !settingsOpen && m.overlay.kind === 'None' && m.availability !== 'Rest' && m.availability !== 'stopped';
      const wasConfined = confined;
      if (!drawing) { confined = false; boundaryContact = false; }
      if (!drawing || m.pointer.kind === 'Held' || m.pointer.kind === 'Reanchor') {
        if (wasConfined && !confined) pipeline.setFineMode?.(false);
        return projectNormally(aim, layout);
      }
      const result = confineToCanvas(aim, layout.canvas, confined);
      boundaryContact = result.active && (result.position.x !== aim.x || result.position.y !== aim.y);
      confined = result.active;
      if (confined !== wasConfined) pipeline.setFineMode?.(confined, result.position);
      if (confined) return { position: result.position, targetId: 'canvas' };
      return projectNormally(aim, layout);
    },
  });
  pipeline.setProfile(initial);
  const setInvertX = (next: boolean, showNote = true): void => {
    invertX = next;
    try { prefs?.setItem(INVERT_X_KEY, next ? '1' : '0'); } catch { /* storage unavailable */ }
    pipeline.setInvertX?.(next);
    if (showNote) noteEyes(next ? 'Đã bật đảo chiều ngang' : 'Đã tắt đảo chiều ngang');
  };

  const controller = createCalibrationController({ now });
  controller.onProgress((p) => { calibration = p; });

  // ---- timers (tagged; a context change cancels its timers) ----
  const timers = new Set<{ id: ReturnType<typeof setTimeout>; tag: Tag }>();
  const schedule = (timer: TimerKind, dueMs: number, tag: Tag): void => {
    const entry = { id: setTimeout(() => {
      timers.delete(entry);
      if (timer === 'centre-deadline' && centre !== null && centre.tag.request === tag.request && centre.tag.context === tag.context) {
        if (centre.phase === 'right') {
          const { pose, samples } = centre;
          if (shouldFlipInvertX(pose, samples, invertX, CONSTANTS.head.YAW_RANGE_DEG, screens.stage().width)) setInvertX(!invertX, false);
          centred = true;
        }
        centre = null;
      }
      dispatch({ type: 'timer', timer, tag, tMs: mono() });
      if (timer === 'png-status' && notice?.tone === 'ok') notice = null;
    }, Math.max(0, dueMs - now())), tag };
    timers.add(entry);
  };
  const cancelTimers = (context: number): void => {
    for (const t of [...timers]) if (t.tag.context === context) { clearTimeout(t.id); timers.delete(t); }
  };

  // ---- recentre: median pose over RECENTRE_HOLD_MS, then 1.5 s right-turn direction check ----
  const RIGHT_CHECK_MS = 1500;
  let centre:
    | { phase: 'centre'; tag: Tag; untilMs: number; samples: HeadSample[] }
    | { phase: 'right'; tag: Tag; untilMs: number; pose: Pose; samples: HeadSample[] }
    | null = null;
  const onFaceForCentre = (s: HeadSample): void => {
    if (centre === null) return;
    if (s.faceFound) centre.samples.push(s);
    if (now() < centre.untilMs) return;
    if (centre.phase === 'centre') {
      const { tag, samples } = centre;
      if (samples.length === 0) {
        centre = null;
        // No face during the measure: without a profile, try again as soon as a face is tracked.
        if (session.state().profile === null && !centred) autoCentre = true;
        dispatch({ type: 'centre-result', tag, result: { ok: false, error: 'face-invalid' }, tMs: mono() });
        return;
      }
      const pose: Pose = { yawDeg: median(samples.map((x) => x.yawDeg)), pitchDeg: median(samples.map((x) => x.pitchDeg)) };
      pipeline.setNeutral(pose);
      neutralPose = pose;
      centre = { phase: 'right', tag, untilMs: now() + RIGHT_CHECK_MS, pose, samples: [] };
      say('Quay đầu sang PHẢI ~1,5 giây…', 'info');
      return;
    }
    const { tag, pose, samples } = centre;
    centre = null;
    if (shouldFlipInvertX(pose, samples, invertX, CONSTANTS.head.YAW_RANGE_DEG, screens.stage().width)) {
      setInvertX(!invertX, false);
    }
    centred = true;
    say('Đã căn giữa.', 'ok');
    dispatch({ type: 'centre-result', tag, result: { ok: true, value: pose }, tMs: mono() });
  };

  /**
   * A centring that ran over (no face frames arrived, or its deadline timer was cancelled by a context change,
   * review v6 #5) is finished here so the target never stays on screen and Căn giữa is not blocked.
   */
  const finishCentreIfOverdue = (t: number): void => {
    if (centre === null || t < centre.untilMs + 1500) return;
    const c = centre;
    centre = null;
    if (c.phase === 'right') {
      centred = true;
      say('Đã căn giữa.', 'ok');
      dispatch({ type: 'centre-result', tag: c.tag, result: { ok: true, value: c.pose }, tMs: mono() });
    } else {
      dispatch({ type: 'centre-result', tag: c.tag, result: { ok: false, error: 'timeout' }, tMs: mono() });
    }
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

  // Eye gestures: one-eye wink = click (debate v4), long both-eye closure = lock / unlock (debate v5).
  // Disabled with ?eyes=0. The point is latched at the gesture onset − LATCH_LEAD_MS (no speech, so no head nod).
  const eyesWanted = win?.location?.search.includes('eyes=0') !== true;
  let eyeState: EyeGestureState = INITIAL_EYE_STATE;
  let neutralPose: Pose = initial?.neutralPose ?? { yawDeg: 0, pitchDeg: 0 };
  let cursorHistory: PositionSample[] = [];
  // Per-user eye range and abilities from the eye check (stored locally; no audio/video data, only 6 numbers).
  const EYE_KEY = 'vj-eye-profile';
  let eyeProfile: EyeProfile | null = (() => {
    try {
      const raw = prefs?.getItem(EYE_KEY);
      const p: unknown = raw ? JSON.parse(raw) : null;
      // Only a well-formed profile is used (agy v5 #7); anything else means "not checked yet".
      const range = (r: unknown): boolean => typeof r === 'object' && r !== null
        && typeof (r as { open?: unknown }).open === 'number' && typeof (r as { closed?: unknown }).closed === 'number';
      if (typeof p !== 'object' || p === null) return null;
      const q = p as Record<string, unknown>;
      return range(q['left']) && range(q['right']) && typeof q['winkLeft'] === 'boolean' && typeof q['winkRight'] === 'boolean'
        ? p as EyeProfile : null;
    } catch { return null; }
  })();
  /** The eye profile as used at runtime: measured or default swap, then the manual flip (owner 2026-12-01). */
  const activeEye = (): Readonly<{ profile: EyeProfile | null; swap: boolean }> => resolveEyeProfile(eyeProfile, eyeSwapFlip);
  const eyeCheck = createEyeCheck();
  let eyeCheckOffered = false;
  let eyeCheckFailed = false;
  let holdDone: { side: 'left' | 'right'; untilMs: number; action: 'click' | 'back' | 'lock' | 'unlock' } | null = null;
  /** A short, quiet local tone (Web Audio, nothing recorded or sent): feedback while the eyes are closed. */
  let beepCtx: AudioContext | null = null;
  const beep = (hz: number): void => {
    try {
      const AC = win?.AudioContext;
      if (AC === undefined) return;
      beepCtx = beepCtx ?? new AC();
      const t0 = beepCtx.currentTime;
      const osc = beepCtx.createOscillator();
      const gain = beepCtx.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      osc.connect(gain).connect(beepCtx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    } catch { /* audio output unavailable: the on-screen note still shows */ }
  };
  let holdLayoutRev: number | null = null;
  /** The one-eye hold bar (owner 2026-12-01): progress of a hold this user can make, or the click/back just done. */
  const holdBar = (t: number): ScreenView['hold'] => {
    const m = session.state();
    if (!eyesWanted || eyeCheck.running || m.screen !== 'Voice Studio' || (m.availability !== 'live' && m.availability !== 'Rest')) return null;
    if (holdDone !== null && t < holdDone.untilMs) {
      if (holdDone.action === 'back' && m.availability === 'Rest') return null;
      return { side: holdDone.side, progress: 1, done: true, action: holdDone.action };
    }
    // Both eyes closing: the lock bar (visible if the user peeks; the tone confirms it).
    const lp = lockProgress(eyeState, DEFAULT_EYE_PARAMS);
    if (lp !== null && lp >= 0.15 && m.availability === 'live') {
      return { side: 'right', progress: lp, done: false, action: m.pointer.kind === 'Held' ? 'unlock' : 'lock' };
    }
    const p = winkProgress(eyeState, DEFAULT_EYE_PARAMS);
    if (p === null || p.progress < 0.1) return null;
    const role = eyeRole(p.side, activeEye().profile);
    if (role === null || (role === 'back' && (m.availability === 'Rest' || m.pointer.kind === 'Held'))) return null;
    return { side: p.side, progress: p.progress, done: false, action: role };
  };
  let eyeNote: { text: string; untilMs: number } | null = null;
  let eyeLive: { left: number; right: number } | null = null;
  const noteEyes = (text: string, ms = 1500): void => { eyeNote = { text, untilMs: now() + ms }; };
  const startEyeCheck = (): void => {
    eyeCheck.start(now());
    eyeState = INITIAL_EYE_STATE;
  };
  const finishEyeCheck = (): void => {
    const summary = eyeCheck.finish();
    if (summary === null) {
      // No usable result: dwell selection turns on so the user can still act without a wink, unless an earlier
      // check already confirmed a wink (a failed re-check must not override it, agy v5 #7).
      eyeCheckFailed = eyeProfile === null || (!eyeProfile.winkLeft && !eyeProfile.winkRight);
      noteEyes('Kiểm tra mắt: không thấy mặt đủ lâu — dừng con trỏ trên nút để chọn; nói “kiểm tra mắt” để thử lại.', 6000);
      return;
    }
    eyeCheckFailed = false;
    eyeProfile = summary.profile;
    try { prefs?.setItem(EYE_KEY, JSON.stringify(eyeProfile)); } catch { /* storage unavailable */ }
    noteEyes(summary.text, 8000);
  };
  const onEyes = (s: HeadSample): void => {
    if (!eyesWanted || teachOpen) return;
    if (eyeCheck.running) {
      // During the check the meter shows raw scores so the user sees each closure being picked up.
      eyeLive = s.eyes === undefined || !s.faceFound ? null : normaliseEyes(s.eyes, null, activeEye().swap);
      eyeCheck.push(now(), s.eyes);
      return;
    }
    const eye = activeEye();
    const eyes = s.eyes === undefined ? undefined : normaliseEyes(s.eyes, eye.profile, eye.swap);
    eyeLive = eyes === undefined || !s.faceFound ? null : { left: eyes.left, right: eyes.right };
    if (eyes !== undefined) {
      const usable = s.faceFound && Math.abs(s.yawDeg - neutralPose.yawDeg) <= 25
        && Math.abs(s.pitchDeg - neutralPose.pitchDeg) <= 25 && s.jawOpen <= 0.35 && (eyes.smile ?? 0) <= 0.6;
      const db = stepDoubleBlink(doubleBlink, { tMs: s.tMs, left: eyes.left, right: eyes.right, usable });
      doubleBlink = db.state;
      const sm = session.state();
      if (db.fired && sm.screen === 'Voice Studio' && (sm.availability === 'live' || sm.availability === 'Rest')) {
        if (settingsOpen) screens.settings.close();
        else { screens.settings.open(); noteEyes('✓ Nháy đôi hai mắt → mở cài đặt', 3000); }
        return;
      }
    }
    if (settingsOpen) { eyeState = INITIAL_EYE_STATE; return; }
    const wasClosed = eyeState.closure !== null;
    const r = stepEyes(eyeState, eyes === undefined ? s : { ...s, eyes }, DEFAULT_EYE_PARAMS, neutralPose);
    eyeState = r.state;
    // The layout a hold began on (review 7162930 #1): if the panel opened/closed meanwhile, the latched point means
    // something else now, so that click is dropped.
    if (!wasClosed && eyeState.closure !== null) holdLayoutRev = session.state().layout.revision;
    const wink = winkProgress(eyeState, DEFAULT_EYE_PARAMS);
    if (wink && eyeRole(wink.side, activeEye().profile) === 'click') {
      dispatch({ type: 'completion-hold', source: 'eye', onsetMs: eyeState.closure!.startMs,
        progress: wink.progress, tMs: s.tMs });
    } else if (eyeState.closure === null || eyeState.closure.which === 'both') {
      dispatch({ type: 'completion-hold', source: 'eye', onsetMs: null, tMs: s.tMs });
    }
    const g = r.gesture;
    const m = session.state();
    // In Rest only a wink on the Resume target acts (debate v5); everything else needs the studio live.
    if (g === null || m.screen !== 'Voice Studio' || (m.availability !== 'live' && m.availability !== 'Rest')) return;
    if (m.availability === 'Rest' && g.kind !== 'wink') return;
    // Gestures the eye check did not confirm for this user are ignored (e.g. a side they cannot wink). A profile from
    // before debate v5 has no `longClose` yet: allowed until the check runs again.
    if (g.kind === 'wink' && eyeRole(g.side, activeEye().profile) === null) return;
    // Both gestures latch at the closure onset: the head may drift while the eyes are closed.
    const onsetMs = g.onsetMs;
    if (holdLayoutRev !== null && holdLayoutRev !== m.layout.revision) {
      noteEyes('Màn hình vừa đổi — nhắm giữ lại một lần nữa.');
      return;
    }
    const latched = positionAt(cursorHistory, onsetMs - CONSTANTS.fusion.LATCH_LEAD_MS);
    if (g.kind === 'wink') {
      const role = eyeRole(g.side, activeEye().profile);
      if (role === null) return;
      if (role === 'back') {
        if (m.availability === 'Rest') return;
        holdDone = { side: g.side, untilMs: now() + 400, action: 'back' };
        const what = m.overlay.kind === 'Shapes' ? 'đóng bảng hình'
          : m.draw.phase.kind !== 'Move' ? 'hủy nét dở' : 'hoàn tác';
        noteEyes(`✓ Nhắm giữ mắt trái → ${what}`);
        const intentKind = m.draw.phase.kind !== 'Move' || m.overlay.kind !== 'None' ? 'cancel' as const : 'undo' as const;
        const text = '(nhắm giữ mắt trái)';
        heardList = [{ text, parse: { ok: true as const, intent: { kind: intentKind }, text } }, ...heardList].slice(0, 5);
        dispatch({ type: 'native-action', action: { kind: 'back', onsetMs }, tMs: mono() });
        return;
      }
      holdDone = { side: g.side, untilMs: now() + 400, action: 'click' };
      const side = g.side === 'left' ? 'trái' : 'phải';
      actAt(latched, onsetMs, `(nhắm giữ mắt ${side})`, `✓ Nhắm giữ mắt ${side}`);
      return;
    }
    holdDone = { side: 'right', untilMs: now() + 900, action: m.pointer.kind === 'Held' ? 'unlock' : 'lock' };
    // The eyes are closed: a short tone tells the user the hold is done (owner 2026-12-01).
    beep(m.pointer.kind === 'Held' ? 520 : 780);
    noteEyes(m.pointer.kind === 'Held' ? '✓ Nhắm 2 mắt → thả con trỏ' : '✓ Nhắm 2 mắt → giữ con trỏ');
    const kind = m.pointer.kind === 'Held' ? 'release' as const : 'hold' as const;
    const text = '(nhắm hai mắt)';
    const parse = { ok: true as const, intent: { kind }, text };
    heardList = [{ text, parse }, ...heardList].slice(0, 5);
    dispatch({ type: 'spoken', value: { text, parse, latchedPosition: latched, onsetMs }, tMs: mono() });
  };

  /**
   * One "click" by action (a wink, or a finished dwell) at a latched point (debate v5): a control (tool, action,
   * colour, width, Resume) is activated in every drawing phase; on the canvas it places a point or finishes the draft.
   */
  const actAt = (latched: Point | null, onsetMs: MonoMs, text: string, note: string, held?: TargetId | null): void => {
    const m = session.state();
    // The target highlighted at the onset wins inside its hysteresis, so what was lit is what acts.
    if (confined && latched !== null && m.pointer.kind !== 'Held' && m.pointer.kind !== 'Reanchor') {
      latched = confineToCanvas(latched, m.layout.canvas, true).position;
    }
    const prev = held !== undefined ? held : hoverAt(onsetMs - CONSTANTS.fusion.LATCH_LEAD_MS);
    const target = latched === null ? null : confined && m.pointer.kind !== 'Held' && m.pointer.kind !== 'Reanchor'
      ? 'canvas' : stickyHit(latched, m.layout, prev, HOVER_EXIT_PX);
    // A wink must never stop the camera: Stop needs a deliberate click or voice.
    if (target === CONTROL.stop) { noteEyes('Nút “Stop” chỉ bấm bằng chuột.'); return; }
    if (m.availability === 'Rest' && target !== CONTROL.pause && target !== CONTROL.help) return;
    if (target === CONTROL.help) { toggleGuide(); countGuideClick(); return; }
    if (latched !== null && target !== null && target !== 'canvas') {
      noteEyes(`${note} → ${controlName(target)}`);
      // Act at the latched point when the session resolves the same target there (Lock keeps that exact point),
      // otherwise at the target's centre so the session's own hit test resolves the highlighted target.
      const r = m.layout.targets.find((x) => x.id === target);
      const position = r === undefined || hitTest(latched, m.layout) === target ? latched : centreOf(r.rect);
      const beforeCentre = centre;
      dispatch({ type: 'native-action', action: { kind: 'place', position, onsetMs }, tMs: mono() });
      countSuccessfulClick(m, beforeCentre !== centre);
      return;
    }
    noteEyes(`${note} → chốt`);
    if (m.overlay.kind === 'Shapes') return;
    const kind = m.draw.phase.kind === 'Preview' ? 'confirm' as const : 'place' as const;
    const parse = { ok: true as const, intent: { kind }, text };
    heardList = [{ text, parse }, ...heardList].slice(0, 5);
    dispatch({ type: 'spoken', value: { text, parse, latchedPosition: latched, onsetMs }, tMs: mono() });
    countSuccessfulClick(m);
  };

  const countSuccessfulClick = (before: AppMode, centredNow = false): void => {
    const after = session.state();
    // Consumption timestamps alone are not success: a rejected/off-canvas/stale click must not advance the counter.
    if (centredNow || before.draw !== after.draw || before.overlay !== after.overlay
      || before.pointer !== after.pointer || before.availability !== after.availability || before.pending !== after.pending) countGuideClick();
  };

  /** Short name of a control for the eye note. */
  const controlName = (id: TargetId): string => {
    const dock = parseDockTarget(id);
    if (dock !== null) return 'colour' in dock ? `màu ${COLOUR_LABEL[dock.colour] ?? dock.colour}` : `nét ${dock.widthPx} px`;
    return controlFaces(session.state(), true).get(id)?.label ?? id;
  };

  // ---- dwell selection (debate v5): for users whose eye check shows no wink, or ?dwell=1 ----
  // Hold the cursor on a target: 1000 ms on a button (1500 ms on Undo/Hủy, Export, Pause, Lock), 1200 ms within
  // DWELL_CANVAS_PX on the canvas while a tool is armed or a draft is open (never in Move, never on Stop). After it
  // fires, the cursor must leave the target (or move DWELL_CANVAS_PX on the canvas) before it can fire again.
  const dwellParam = win?.location?.search.match(/[?&]dwell=([01])/)?.[1];
  const DWELL_MS = 1000;
  const DWELL_SLOW_MS = 1500;
  const DWELL_CANVAS_MS = 1200;
  const DWELL_CANVAS_PX = 20;
  const DWELL_GRACE_MS = 200;
  const SLOW: ReadonlySet<TargetId> = new Set([CONTROL.undo, CONTROL.export, CONTROL.pause]);
  let dwell: { target: TargetId; startMs: number; anchor: Point; fired: boolean; holdOnsetMs: number | null } | null = null;
  const dwellOn = (): boolean => dwellParam === '1' || (dwellParam !== '0'
    && (eyeCheckFailed || (eyeProfile !== null && !eyeProfile.winkLeft && !eyeProfile.winkRight)));
  const stepDwell = (t: number): ScreenView['dwell'] => {
    const m = session.state();
    const releaseDwell = (): void => {
      dispatch({ type: 'completion-hold', source: 'dwell', onsetMs: null, tMs: t as MonoMs });
    };
    if (!dwellOn() || m.screen !== 'Voice Studio' || teachOpen || settingsOpen) { dwell = null; releaseDwell(); return null; }
    // A face flicker, the eye check or a re-anchor pauses dwell but keeps a fired latch: it re-arms only when the
    // cursor leaves the target (Codex v5 #3).
    const ok = cursor !== null && !eyeCheck.running && (m.availability === 'live' || m.availability === 'Rest')
      && m.pointer.kind !== 'Reanchor';
    if (!ok || cursor === null) { if (dwell !== null && !dwell.fired) dwell = null; releaseDwell(); return null; }
    // The highlighted target (same hysteresis as hover, agy v5 #6): what is lit is what dwell acts on.
    let target = hovered !== null && m.layout.targets.some((x) => x.id === hovered) ? hovered : null;
    if (target === CONTROL.stop || (m.availability === 'Rest' && target !== CONTROL.pause && target !== CONTROL.help)) target = null;
    if (target === 'canvas' && m.draw.phase.kind === 'Move') target = null;
    // Dwell never acts on Lock, and nothing is dwelt on while locked (Codex verify #1, agy v5 #2): a lock by dwell
    // parks the cursor on its own button, which then either unlocks by itself or can never be left. Lock/unlock by
    // long closure, "giữ"/"thả", F9 or the mouse.
    if (target === CONTROL.lock || m.pointer.kind === 'Held') target = null;
    if (target === null) { dwell = null; releaseDwell(); return null; }
    const moved = target === 'canvas' && dwell !== null && Math.hypot(cursor.x - dwell.anchor.x, cursor.y - dwell.anchor.y) > DWELL_CANVAS_PX;
    // Nghỉ → Tiếp tục is the same target: the cursor must leave and come back, or the pause would end by itself
    // (Codex verify N1).
    if (dwell === null || dwell.target !== target || moved) {
      releaseDwell();
      dwell = { target, startMs: t, anchor: { ...cursor }, fired: false, holdOnsetMs: null };
    }
    if (dwell.fired) { releaseDwell(); return null; }
    const need = target === 'canvas' ? DWELL_CANVAS_MS : SLOW.has(target) ? DWELL_SLOW_MS : DWELL_MS;
    const elapsed = t - dwell.startMs;
    if (elapsed >= need) {
      dwell.fired = true;
      const r = m.layout.targets.find((x) => x.id === target);
      // A control acts at its centre (inside its hit area); the canvas at the point the user held still on.
      const at = target === 'canvas' || r === undefined ? dwell.anchor : centreOf(r.rect);
      const onset = target === 'canvas' ? (dwell.holdOnsetMs ?? dwell.startMs) : dwell.startMs;
      actAt(at, onset as MonoMs, '(dừng con trỏ)', '✓ Dừng con trỏ', target);
      releaseDwell();
      return null;
    }
    if (elapsed < DWELL_GRACE_MS) return null;
    if (target === 'canvas' && dwell.holdOnsetMs === null) {
      dwell.holdOnsetMs = t;
      dispatch({ type: 'completion-hold', source: 'dwell', onsetMs: t, tMs: t as MonoMs });
    }
    const point = target === 'canvas' ? dwell.anchor : cursor;
    return { point, progress: (elapsed - DWELL_GRACE_MS) / (need - DWELL_GRACE_MS) };
  };

  const onFace = (f: FaceFrame): void => {
    traceFace(f);
    pipeline.pushFace(f);
    controller.pushFace(f);
    onFaceForCentre(f.sample);
    onEyes(f.sample);
    settingsTiltTick(f.sample);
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
  // Includes a Words-only start whose speech model failed or has no mic (agy v5 #5): the guide and eye feedback stay.
  const wordsHints = (): boolean => session.state().inputMode === 'Voice' && (spoken !== null || spokenLoading || wordsChosen || wordsMode);
  // Owner test T-asr: every recognised utterance and partial, kept in memory; key L downloads it (local only).
  const asrLog: unknown[] = [];
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'h' && e.key !== 'H') return;
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.tagName === 'INPUT')) return;
    toggleGuide();
  });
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
  let spokenLoadSeq = 0;
  async function ensureSpoken(): Promise<void> {
    if (!wordsWanted || spoken !== null || spokenLoading) return;
    spokenLoading = true;
    const loadSeq = ++spokenLoadSeq;
    const targetLang = voiceLang;
    say(
      targetLang === 'en'
        ? 'Loading the English speech model (first time ~40 MB, then cached)…'
        : 'Loading the Vietnamese speech model (first time ~34 MB, then cached)…',
      'info',
    );
    try {
      const engine = await createVoskEngine(doc, voiceGrammarFor(targetLang), 16000, voskModelUrl(targetLang));
      if (!alive || loadSeq !== spokenLoadSeq) {
        engine.dispose();
        return;
      }
      spoken = createSpokenController({
        engine,
        sampleRate: 16000,
        language: targetLang,
        templates: voiceTeach.templates[targetLang],
        speakerProfile: voiceTeach.speakerProfile,
        speakerOnly: voiceTeach.speakerOnly && voiceTeach.speakerProfile !== null
          && voiceTeach.templates[targetLang].length >= SPEAKER_GATE_MIN_COMMANDS,
        speakerMargin: voiceTeach.speakerMargin,
        onSpeakerScore: (s) => { lastSpeakerScore = s; },
        emit: (value) => {
          if (teachOpen) return;
          listening = null;
          if (value.gated !== undefined) {
            heardList = [{ text: value.text, parse: value.parse, gated: value.gated }, ...heardList].slice(0, 5);
            asrLog.push({ atMs: Math.round(now()), onsetMs: Math.round(value.onsetMs), heard: value.text, gated: value.gated });
            if (value.gated === 'not-enough-voice') say('Không đủ tiếng để nhận giọng — nói rõ hơn', 'warn');
            return;
          }
          heardList = [{
            text: value.text,
            parse: value.parse,
            unclear: value.unclear ?? false,
            matchedBy: value.matchedBy,
          }, ...heardList].slice(0, 5);
          if (value.parse.ok && handleSettingsVoice(value.parse.intent.kind)) return;
          if (settingsOpen && !(value.parse.ok && (value.parse.intent.kind === 'symmetry-on' || value.parse.intent.kind === 'symmetry-off'
            || value.parse.intent.kind === 'guide-on' || value.parse.intent.kind === 'guide-off'))) {
            // The window covers the studio: drawing commands wait until it is closed.
            return;
          }
          if (value.parse.ok && (value.parse.intent.kind === 'guide-on' || value.parse.intent.kind === 'guide-off')) {
            const on = value.parse.intent.kind === 'guide-on';
            heardList[0] = { ...heardList[0]!, outcome: { text: on ? 'đã bật hướng dẫn' : 'đã tắt hướng dẫn', tone: 'ok' } };
            setGuide(on);
            return;
          }
          if (value.parse.ok && (value.parse.intent.kind === 'symmetry-on' || value.parse.intent.kind === 'symmetry-off')) {
            const on = value.parse.intent.kind === 'symmetry-on';
            heardList[0] = { ...heardList[0]!, outcome: { text: on ? 'đã bật đối xứng' : 'đã tắt đối xứng', tone: 'ok' } };
            setSymmetry(on);
            return;
          }
          if (value.parse.ok && value.parse.intent.kind === 'eye-check' && session.state().availability !== 'Rest') {
            heardList[0] = { ...heardList[0]!, outcome: { text: 'bắt đầu kiểm tra mắt', tone: 'ok' } };
            startEyeCheck();
            return;
          }
          asrLog.push({
            atMs: Math.round(now()), onsetMs: Math.round(value.onsetMs), heard: value.text,
            unclear: value.unclear ?? false, matchedBy: value.matchedBy, words: value.words ?? [],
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
      spoken.setEnabled(session.state().inputMode === 'Voice' && !teachOpen);
      if (wordsMode) { try { prefs?.setItem(WORDS_KEY, '1'); } catch { /* storage unavailable: this page only */ } }
      say(
        targetLang === 'en'
          ? 'English voice commands on: say “square four centimeters”, “color red”, “undo”…'
          : 'Words mode on: say “hình vuông bốn phân”, “màu đỏ”, “hoàn tác”…',
        'ok',
      );
    } catch {
      if (loadSeq === spokenLoadSeq) {
        // Keep a working Vietnamese Words-mode preference when an English model load fails.
        if (targetLang === 'vi') {
          try { prefs?.removeItem(WORDS_KEY); } catch { /* storage unavailable */ }
          say('Không tải được bộ nhận giọng nói. Tải lại trang để thử lại, hoặc mở trang với ?words=0 để dùng lệnh âm thanh.', 'warn');
        } else {
          say('Không tải được bộ nhận giọng tiếng Anh. Chạy scripts/fetch-vosk.sh hoặc chuyển lại Tiếng Việt.', 'warn');
        }
      }
    } finally {
      if (loadSeq === spokenLoadSeq) spokenLoading = false;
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
        if (teachOpen && teachCmd !== null) {
          teachSegmenter.push(b.pcm, now());
        }
        if (spoken !== null) {
          // ASR runs only while drawing live in Voice mode: not during calibration, Rest, SafetyHold, Voice-Rest, or Voice Teaching.
          const m = session.state();
          // A face flicker ('locked', ~120 ms) keeps the recogniser running so a sentence is not cut (agy v4 flows #8).
          // In Rest it keeps listening for "tiếp tục" only (the session ignores everything else then, debate v5).
          const wantOn = !teachOpen && m.inputMode === 'Voice' && m.screen === 'Voice Studio'
            && (m.availability === 'live' || m.availability === 'locked' || (m.availability === 'Rest' && (face === 'ok' || face === 'locked')));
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
    spokenLoadSeq += 1;
    spokenLoading = false;
    spoken?.setEnabled(false);
    cancelTeachRecording();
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
        centre = { phase: 'centre', tag: fx.tag, untilMs: now() + RECENTRE_HOLD_MS, samples: [] };
        say('Nhìn thẳng vào giữa màn hình 1 giây…', 'info');
        break;
      case 'export-ink': void exportInk(fx); break;
      case 'fill-region': {
        const w = Math.max(1, Math.round(fx.bounds.width));
        const h = Math.max(1, Math.round(fx.bounds.height));
        try {
          const inkOps = fx.operations.filter((op) => op.tool !== 'Fill');
          const barrier = rasterBarrier(inkOps, w, h, (g, ops) => renderOperations(g, { operations: ops }, w, h, 1));
          let result = floodFill(barrier, w, h, fx.point, { allowLarge: fx.allowLarge });
          let region: FillRegionSignature | undefined;
          if (!result.ok && result.reason === 'leak') {
            const probe = floodFill(barrier, w, h, fx.point, { allowLarge: true });
            if (probe.ok) {
              const sig = fillRegionSignature(probe.spans, probe.area);
              if (fx.confirmRegion && sameRegionSignature(fx.confirmRegion, sig)) result = probe;
              else region = sig;
            }
          }
          dispatch({
            type: 'fill-result',
            tag: fx.tag,
            point: fx.point,
            bounds: { width: w, height: h },
            colour: fx.colour,
            widthPx: fx.widthPx,
            ...(region !== undefined ? { region } : {}),
            result,
            tMs: mono(),
          });
        } catch {
          say('Không thể tô màu lúc này.', 'bad');
        }
        break;
      }
      case 'voice-feedback':
        say(fx.text, fx.tone);
        if (fx.text.startsWith('Đã chỉnh thành ')) correctionNotice = { text: fx.text, tone: fx.tone, untilMs: now() + GUIDES.correctionNoticeMs };
        // The executed outcome replaces the parse description on the card (e.g. size rejected, aim at the canvas).
        if (heardList.length > 0) heardList[0] = { ...heardList[0]!, outcome: { text: fx.text.replace(/^“[^”]*”: /, ''), tone: fx.tone } };
        break;
    }
  });

  // ---- native controls: the same operations as the voice commands (R8.5) ----
  function onControl(id: TargetId, gesture: boolean): void {
    const m = session.state();
    let action: UiAction | null = null;
    if (m.overlay.kind === 'Shapes') {
      if (id === CONTROL.stop) dispatch({ type: 'native-action', action: { kind: 'stop' }, tMs: mono() });
      else if (id === CONTROL.undo) dispatch({ type: 'native-action', action: { kind: 'cancel' }, tMs: mono() });
      else if (parseOverlayTarget(id)?.overlay === 'Shapes') {
        const target = m.layout.targets.find((t) => t.id === id);
        if (target) dispatch({ type: 'native-action', action: { kind: 'place', position: centreOf(target.rect) }, tMs: mono() });
      }
      return;
    }
    // Like a wink (session activate): a control clicked while the freehand pen is down lifts the pen and keeps the
    // stroke first, except Hủy and Stop (Codex v5 #8).
    const pen = m.draw.phase;
    if (pen.kind === 'Preview' && isPathPen(pen.tool) && id !== CONTROL.undo && id !== CONTROL.stop) {
      dispatch({ type: 'native-action', action: { kind: 'lift-pen' }, tMs: mono() });
      if (session.state().draw.phase !== pen) { onControl(id, gesture); return; }
    }
    if (id === CONTROL.help) { toggleGuide(); return; }
    const dock = parseDockTarget(id);
    if (dock !== null) {
      action = 'colour' in dock ? { kind: 'select-colour', colour: dock.colour } : { kind: 'select-width', widthPx: dock.widthPx };
      dispatch({ type: 'native-action', action, tMs: mono() });
      return;
    }
    const ph = m.draw.phase;
    // A click on a tool while its own draft is open turns it off (back to Move), like the old Line toggle.
    const toolAction = (tool: 'Line' | 'Circle' | 'Rect' | 'Free' | 'Fill' | 'EraseShape' | 'ErasePen'): UiAction =>
      ({ kind: 'select-tool', tool: ph.kind !== 'Move' && ph.tool === tool ? 'Move' : tool });
    switch (id) {
      case CONTROL.start: action = gesture ? { kind: 'start' } : null; break; // R12.2
      case CONTROL.stop: action = { kind: 'stop' }; break;
      case CONTROL.line: action = toolAction('Line'); break;
      case CONTROL.circle: action = toolAction('Circle'); break;
      case CONTROL.rect: action = toolAction('Rect'); break;
      case CONTROL.shapes: action = { kind: 'shapes' }; break;
      case CONTROL.free: action = toolAction('Free'); break;
      case CONTROL.fill: action = toolAction('Fill'); break;
      case CONTROL.eraseShape: action = toolAction('EraseShape'); break;
      case CONTROL.erasePen: action = toolAction('ErasePen'); break;
      case CONTROL.move: action = { kind: 'select-tool', tool: 'Move' }; break;
      case CONTROL.redo: action = { kind: 'redo' }; break;
      case CONTROL.lock: action = { kind: 'clutch' }; break;
      // Hủy while a draft is open (debate v5), Undo otherwise: the same rule as a wink on this control.
      case CONTROL.undo: action = ph.kind === 'Move' ? { kind: 'undo' } : { kind: 'select-tool', tool: 'Move' }; break;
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
    const layout = layoutSnapshot(m.screen, screens.stage(), MIN_TARGET_PX, m.layout.revision + 1, m.layout.previewSnap, PALETTE, m.overlay);
    dispatch({ type: 'layout-changed', layout, tMs: mono() });
  };
  // R12.5: page close stops every track and closes the audio context and the Vision_Runtime.
  const onPageHide = (): void => { observeProject(); flushProject(); controller.cancel(); mic.stop(); camera.stop(); };
  win?.addEventListener('resize', onResize);
  win?.addEventListener('pagehide', onPageHide);

  // ---- frame loop: drive time-based steps and paint at most once per animation frame ----
  let raf = 0;
  // Interaction v3 overlay feedback (the H4 bench rings): centre target while Recentre measures, the latched point
  // while an utterance is recognised, what the recogniser hears, and why commands are blocked.
  const clickEyeName = (): string => (eyeProfile !== null && eyeProfile.winkLeft && !eyeProfile.winkRight ? 'mắt TRÁI' : 'mắt PHẢI');
  const hasEyeBack = (): boolean => !dwellOn() && (eyeProfile === null || (eyeProfile.winkRight && eyeProfile.winkLeft));

  const overlayFeedback = (t: number): Pick<ScreenView, 'centre' | 'latch' | 'listening' | 'cursorTag' | 'wordsCard' | 'dwell'> => {
    const m = session.state();
    const { width, height } = m.layout.bounds;
    const centreView = centre === null ? null : centre.phase === 'centre'
      ? {
        target: { x: width / 2, y: height / 2 },
        progress: Math.max(0, Math.min(1, 1 - (centre.untilMs - t) / RECENTRE_HOLD_MS)),
      }
      : {
        target: { x: width * 0.78, y: height / 2 },
        progress: Math.max(0, Math.min(1, 1 - (centre.untilMs - t) / RIGHT_CHECK_MS)),
        label: 'QUAY ĐẦU SANG PHẢI',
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
    const clickEye = clickEyeName();
    const backHint = hasEyeBack() ? 'nhắm giữ mắt TRÁI hoặc nút “Hủy”' : 'nút “Hủy”';
    const blocked = deviceError !== null ? `Lỗi thiết bị: ${deviceError}. Kiểm tra quyền camera/micro ở biểu tượng ổ khoá trên thanh địa chỉ.`
      : m.availability === 'stopped' ? 'Bấm “Bật camera và micro” ở giữa màn hình.'
      : face === 'waiting' ? 'Không thấy khuôn mặt — hãy nhìn vào camera.'
        : face === 'locked' ? 'Lệnh tạm khoá — quay đầu về phía màn hình.'
          : m.availability === 'Rest' && m.restKind === 'manual'
            ? `Đang nghỉ — trỏ vào nút “Tiếp tục” rồi nhắm giữ ${clickEye} (hoặc nói “tiếp tục”).`
            : face === 'rest' || m.availability === 'Rest' ? 'Đang nghỉ — nhìn lại màn hình để tiếp tục.' : null;
    const ph = m.draw.phase;
    const check = eyeCheck.status(t);
    const pending = check !== null
      ? `Kiểm tra mắt ${check.step}/4: ${check.instruction} — còn ${Math.ceil(check.remainingMs / 1000)} s`
      : centre?.phase === 'right' ? 'Quay đầu sang PHẢI (~1,5 giây) để kiểm tra chiều con trỏ.'
      : m.pointer.kind === 'Held' ? 'ĐANG GIỮ con trỏ — đầu di chuyển tự do. Nhắm hai mắt 1,5 giây (hoặc nói “thả”) để thả.'
        : m.pointer.kind === 'Reanchor' ? 'Đang thả — giữ đầu yên một chút, con trỏ sẽ đi tiếp từ chỗ đã giữ.'
          : m.overlay.kind === 'Shapes' ? `Hình mẫu: trỏ vào một ô rồi nhắm giữ ${clickEye} (hoặc dừng con trỏ); “hủy” để đóng.`
          : ph.kind !== 'Preview' ? null
      : ph.tool === 'Free' ? `Bút chì đang vẽ: quay đầu để vẽ. Nhắm giữ ${clickEye} (hoặc nói “xong”) để nhấc bút; ${backHint} để bỏ nét.`
        : ph.tool === 'ErasePen' ? `Tẩy nét đang tẩy: quay đầu để tẩy. Nhắm giữ ${clickEye} (hoặc nói “xong”) để nhấc tẩy; ${backHint} để bỏ.`
        : ph.tool === 'Curve' && ph.b !== undefined ? `Quay đầu để uốn đường cong, nhắm giữ ${clickEye} (hoặc nói “chốt”) để vẽ.`
        : ph.tool === 'Curve' ? `Trỏ tới điểm cuối rồi nhắm giữ ${clickEye} (hoặc nói “chốt”); sau đó chọn điểm uốn.`
        : `Quay đầu tới điểm thứ hai rồi nhắm giữ ${clickEye} (hoặc nói “chốt”). ${backHint} để bỏ.`;
    const armedHint = ph.kind === 'Armed'
      ? (ph.tool === 'Free' ? `Bút chì: trỏ vào vùng vẽ rồi nhắm giữ ${clickEye} để hạ bút.`
        : ph.tool === 'ErasePen' ? `Tẩy nét: trỏ vào vùng vẽ rồi nhắm giữ ${clickEye} để hạ tẩy.`
          : ph.tool === 'EraseShape' ? `Tẩy hình: trỏ vào hình muốn xoá (hiện khung đỏ) rồi nhắm giữ ${clickEye}.`
            : ph.tool === 'Fill' ? `Tô màu: trỏ vào giữa vùng kín rồi nhắm giữ ${clickEye} để tô.`
            : `Trỏ tới điểm đầu tiên trong vùng vẽ rồi nhắm giữ ${clickEye}.`)
      : null;
    const context: GuideContext = {
      hovered, phase: ph, pointer: m.pointer.kind, rest: m.availability === 'Rest',
      shapesOpen: m.overlay.kind === 'Shapes', dwelling: dwellOn(),
    };
    const focused = selectGuideRows(context).focusedRowId;
    // Only semantic changes extend the 20 s request. Eye bars, partial speech, countdowns and transient notes do not.
    const relevantKey = JSON.stringify([hovered, focused, ph.kind, ph.kind === 'Move' ? null : ph.tool,
      ph.kind === 'Preview' && ph.b !== undefined, m.pointer.kind, m.availability, m.overlay.kind,
      face, voiceLang, check?.step, centre?.phase, [...done], heardList[0]?.text, heardList[0]?.gated, heardList[0]?.outcome]);
    if (relevantKey !== guideRelevantKey) { guideRelevantKey = relevantKey; guideChangedAt = t; }
    if (fullGuideOpen && t - guideChangedAt >= 20_000) fullGuideOpen = false;
    const presentation = !onboardingComplete() && guideOn ? 'onboarding' as const
      : fullGuideOpen && guideOn ? 'guide' as const : 'status' as const;
    const step = check !== null ? `Kiểm tra mắt ${check.step}/4: ${check.instruction}`
      : centre !== null ? centre.phase === 'right' ? 'Quay đầu sang PHẢI 1,5 giây.' : 'Nhìn thẳng 1 giây để căn giữa.'
        : blocked !== null ? m.availability === 'Rest' ? 'Chọn Tiếp tục để vẽ tiếp.'
          : deviceError !== null ? 'Kiểm tra quyền camera và micro.' : face === 'waiting' || face === 'locked' ? 'Nhìn lại vào camera.' : 'Bật camera và micro.'
          : m.pointer.kind === 'Held' ? 'Nhắm hai mắt 1,5 giây để thả.'
            : m.pointer.kind === 'Reanchor' ? 'Giữ đầu yên để thả con trỏ.'
              : m.overlay.kind === 'Shapes' ? 'Chọn hình rồi chốt.'
                : ph.kind === 'Armed' ? ph.tool === 'EraseShape' ? 'Trỏ vào nét muốn xoá rồi chốt.' : ph.tool === 'Fill' ? 'Trỏ vào giữa vùng rồi chốt để tô.' : 'Chốt trong giấy để bắt đầu.'
                  : ph.kind === 'Preview' ? ph.tool === 'Curve' && ph.b === undefined ? 'Chốt điểm cuối; tiếp theo: điểm uốn.'
                    : ph.tool === 'Free' || ph.tool === 'ErasePen' ? 'Quay đầu để vẽ / tẩy; chốt để nhấc.' : 'Quay đầu rồi chốt để xong hình.'
                    : 'Trỏ vào công cụ rồi chốt để chọn.';
    const wordsCard = wordsHints() ? {
      context, presentation, step, clickEye, eyeBack: hasEyeBack(),
      face: { off: 'Camera tắt', waiting: 'Chưa thấy mặt', ok: 'Đã thấy mặt', locked: 'Mất khuôn mặt', rest: 'Đang nghỉ' }[face],
      done, centreProgress: centre?.phase === 'centre' && centreView ? centreView.progress : null, blocked, pending: pending ?? armedHint,
      eyes: eyesWanted && eyeLive !== null ? { ...eyeLive, on: DEFAULT_EYE_PARAMS.closedAbove } : null,
      eyeNote: eyeNote !== null && t < eyeNote.untilMs ? eyeNote.text : null,
      listening: listening?.text ?? null, last: heardList[0] ?? null, history: heardList.slice(1), guide: guideOn,
    } : null;
    return { centre: centreView, latch: latchMarker, listening: listening?.text ?? null, cursorTag, wordsCard, dwell: stepDwell(t) };
  };

  /**
   * The guide line (owner 2026-12-01): one sentence for the next step, in the user's own click (wink or dwell), plus
   * what the pointed-at control does. Only states that need an action; null when the guide is off.
   */
  const guideLine = (t: number): ScreenView['guide'] => {
    const m = session.state();
    if (!guideOn || m.screen !== 'Voice Studio' || m.availability === 'stopped' || m.availability === 'starting') return null;
    const dwelling = dwellOn();
    const clickEye = clickEyeName();
    const eyeBack = hasEyeBack();
    const cancelTip = eyeBack ? 'Bỏ: nhắm giữ mắt TRÁI hoặc nút “Hủy”.' : 'Bỏ: nút “Hủy”.';
    const c = dwelling ? 'dừng con trỏ ~1 giây' : `nhắm giữ ${clickEye} (tới khi thanh đầy)`;
    const say = wordsHints() && spoken !== null;
    if (centre !== null) {
      return centre.phase === 'centre'
        ? { text: 'Căn giữa (1/2): nhìn thẳng vào giữa màn hình 1 giây…' }
        : { text: 'Căn giữa (2/2): quay đầu sang PHẢI ~1,5 giây để kiểm tra chiều di chuyển.' };
    }
    const check = eyeCheck.status(t);
    if (check !== null) return { text: `Kiểm tra mắt (${check.step}/4): ${check.instruction}`, sub: `Còn ${Math.ceil(check.remainingMs / 1000)} giây` };
    if (face === 'waiting' || face === 'off') return { text: 'Không thấy khuôn mặt — hãy ngồi trước camera, nhìn vào màn hình.', tone: 'warn' };
    if (m.availability === 'Rest') {
      return m.restKind === 'manual'
        ? { text: `Đang nghỉ. Trỏ vào nút “Tiếp tục” (góc trên bên phải) rồi ${c}.`, sub: say ? 'Hoặc nói “tiếp tục”.' : undefined }
        : { text: 'Đang nghỉ — nhìn lại vào màn hình để tiếp tục.' };
    }
    if (m.pointer.kind === 'Held') {
      return { text: 'Con trỏ ĐANG GIỮ cố định — đầu cử động tự do, con trỏ đứng yên.', sub: `Thả: nhắm hai mắt khoảng 1,5 giây${say ? ' hoặc nói “thả”' : ''}.`, tone: 'warn' };
    }
    if (m.pointer.kind === 'Reanchor') return { text: 'Đang thả — giữ đầu yên một chút, con trỏ sẽ đi tiếp từ chỗ đã giữ.' };
    const ph = m.draw.phase;
    const id = hovered;
    if (m.overlay.kind === 'Shapes') {
      const cell = parseOverlayTarget(id);
      const name = cell?.overlay === 'Shapes' && cell.cell === 'tool'
        ? stampOf(cell.tool)?.name ?? 'Đường cong' : null;
      return { text: name ? `${name}: ${c} để chọn.` : `Hình mẫu: trỏ vào một ô rồi ${c}.`,
        sub: `Đóng: chọn ô “Đóng”${eyeBack ? ', nhắm giữ mắt TRÁI' : ''} hoặc nói “hủy”.` };
    }
    if (id !== null && id !== 'canvas') {
      const dock = parseDockTarget(id);
      const what = dock !== null
        ? ('colour' in dock ? `Màu ${COLOUR_LABEL[dock.colour] ?? dock.colour} cho nét tiếp theo` : `Độ dày nét ${dock.widthPx} px cho nét tiếp theo`)
        : (CONTROL_HELP[id] ?? controlName(id)).replaceAll('{c}', dwelling ? 'dừng con trỏ' : 'chốt');
      return { text: what, sub: id === CONTROL.stop ? undefined : `${dwelling ? 'Giữ yên con trỏ trên nút ~1 giây' : `Nhắm giữ ${clickEye} tới khi thanh đầy`} để chọn.` };
    }
    if (ph.kind === 'Armed') {
      if (ph.tool === 'Free') return { text: `Trỏ vào vùng vẽ rồi ${c} để hạ bút.`, sub: cancelTip };
      if (ph.tool === 'ErasePen') return { text: `Trỏ vào vùng vẽ rồi ${c} để hạ tẩy.`, sub: cancelTip };
      if (ph.tool === 'EraseShape') return { text: `Trỏ vào hình muốn xoá rồi ${c}.`, sub: `Hình dưới con trỏ sẽ hiện khung đỏ. ${cancelTip}` };
      if (ph.tool === 'Fill') return { text: `Trỏ vào giữa vùng kín rồi ${c} để tô.`, sub: `Đổi màu ở hàng dưới bất cứ lúc nào. ${cancelTip}` };
      return { text: `Trỏ tới ${stampOf(ph.tool) ? 'tâm hình' : 'điểm đầu'} trong vùng vẽ rồi ${c}.`, sub: cancelTip };
    }
    if (ph.kind === 'Preview') {
      if (ph.tool === 'Curve') return ph.b === undefined
        ? { text: `Trỏ tới điểm cuối rồi ${c}.`, sub: `Tiếp theo: chọn điểm uốn. ${cancelTip}` }
        : { text: `Quay đầu để uốn đường cong rồi ${c} để chốt.`, sub: `Con trỏ là điểm điều khiển. ${cancelTip}` };
      if (ph.tool === 'Free') return { text: `Đang vẽ — quay đầu để vẽ, ${c} để nhấc bút.`, sub: `Con trỏ dừng ở mép giấy tới khi nhấc bút. ${cancelTip}` };
      if (ph.tool === 'ErasePen') return { text: `Đang tẩy nét — quay đầu để tẩy, ${c} để nhấc tẩy.`, sub: `Con trỏ dừng ở mép giấy tới khi nhấc tẩy. ${cancelTip}` };
      return { text: `Quay đầu tới điểm thứ hai rồi ${c} để chốt hình.`, sub: cancelTip };
    }
    return {
      text: `Trỏ đầu vào một nút rồi ${c} để chọn.`,
      sub: `Hàng trên: công cụ · Hàng dưới: màu, độ dày, tẩy · ${eyeBack ? 'Hủy / Hoàn tác: nhắm giữ mắt TRÁI · ' : ''}Giữ con trỏ: nhắm hai mắt 1,5 giây${say ? ' · Hoặc nói lệnh: “hình tròn”, “màu đỏ”…' : ''}`,
    };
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

  const teachView = (): TeachPanelView => {
    const taughtList = voiceTeach.templates[voiceLang];
    const recording: TeachRecordingView | null = teachCmd === null ? null : {
      command: teachCmd,
      takeIndex: teachTakes.length,
      takesTotal: TEACH_TAKES_REQUIRED,
      speaking: teachSpeaking,
      measuring: teachMeasuring,
      levelFraction: teachLevel,
      statusText: teachStatus,
    };
    return {
      open: teachOpen,
      language: voiceLang,
      micLive,
      taughtCommands: new Set(taughtList.map((t) => t.command)),
      recording,
      speakerOnly: effectiveSpeakerOnly(),
      hasSpeakerProfile: voiceTeach.speakerProfile !== null,
      baseThreshold: voiceTeach.speakerProfile?.threshold ?? null,
      speakerMargin: voiceTeach.speakerMargin,
      lastSpeakerScore,
    };
  };

  // ---- auto-centring (owner 2026-12-02): after a stroke is finished the head posture has usually drifted, so the
  // cursor sits off-centre. While the head is still, the cursor is over the canvas and nothing is being held, the
  // neutral pose is pulled so the cursor slides toward the canvas centre (max 2 steps per finished stroke). ----
  const AUTO_CENTRE_WINDOW_MS = 8000;
  const AUTO_CENTRE_CALM_MS = 500;
  const AUTO_CENTRE_STILL_PX = 6;
  const AUTO_CENTRE_MAX_STEPS = 2;
  const AUTO_CENTRE_FRACTION = 0.6;
  let autoCentreWatch: { untilMs: number; steps: number; lastPullAtMs: number } | null = null;
  let lastOpCount = session.state().draw.ink.operations.length;
  const autoCentreTick = (t: number): void => {
    const m = session.state();
    const kind = m.draw.phase.kind;
    const opCount = m.draw.ink.operations.length;
    if (opCount > lastOpCount) {
      autoCentreWatch = kind === 'Move' ? { untilMs: t + AUTO_CENTRE_WINDOW_MS, steps: 0, lastPullAtMs: t } : null;
    } else if (opCount < lastOpCount) {
      autoCentreWatch = null;
    }
    lastOpCount = opCount;
    const w = autoCentreWatch;
    if (w === null) return;
    if (t > w.untilMs || w.steps >= AUTO_CENTRE_MAX_STEPS) { autoCentreWatch = null; return; }
    if (kind !== 'Move' || settingsOpen || teachOpen || centre !== null || m.availability !== 'live'
      || m.pointer.kind !== 'Tracking' || m.overlay.kind !== 'None' || eyeState.closure !== null
      || dwell !== null || cursor === null || (hovered !== null && hovered !== 'canvas')) return;
    if (t - w.lastPullAtMs < AUTO_CENTRE_CALM_MS) return;
    const recent = cursorHistory.filter((q) => q.position !== null && q.tMs > w.lastPullAtMs && q.tMs >= t - AUTO_CENTRE_CALM_MS);
    if (recent.length < 5 || recent[0]!.tMs > t - AUTO_CENTRE_CALM_MS + 120) return;
    const still = recent.every((q) => Math.hypot(q.position!.x - cursor!.x, q.position!.y - cursor!.y) <= AUTO_CENTRE_STILL_PX);
    if (!still) return;
    const c = m.layout.canvas;
    const target = { x: c.x + c.width / 2, y: c.y + c.height / 2 };
    const d = Math.hypot(target.x - cursor.x, target.y - cursor.y);
    // Already central, or so far off that the user is deliberately looking at that part of the canvas.
    if (d < 12 || d > 0.4 * Math.min(c.width, c.height)) return;
    if (pipeline.pullCursorToward(target, AUTO_CENTRE_FRACTION)) {
      w.steps += 1;
      w.lastPullAtMs = Math.max(t, recent[recent.length - 1]!.tMs);
    }
  };

  let alive = true;
  const frame = (): void => {
    if (!alive) return;
    const t = now();
    controller.tick(t);
    finishCentreIfOverdue(t);
    autoCentreTick(t);
    syncLock();
    if (eyeCheck.running && eyeCheck.status(t) === null) finishEyeCheck();
    // Offer the eye check once, the first time a live face is tracked in Words mode without an eye profile.
    // A profile stored before debate v5 has no long-closure result: offer the check once more.
    if (eyesWanted && !eyeCheckOffered && (eyeProfile === null || eyeProfile.longClose === undefined) && face === 'ok'
      && (centred || session.state().profile !== null) && wordsHints()
      && session.state().availability === 'live') { eyeCheckOffered = true; startEyeCheck(); }
    if (session.state().availability !== 'stopped') pipeline.tick(t as MonoMs);
    const m = session.state();
    const ph = m.draw.phase;
    observeProject();
    let eraseHover: ScreenView['eraseHover'] = null;
    if (m.screen === 'Voice Studio' && m.overlay.kind === 'None' && ph.kind === 'Armed' && ph.tool === 'EraseShape'
      && cursor !== null && hitTest(cursor, m.layout) === 'canvas') {
      const local = { x: cursor.x - m.layout.canvas.x, y: cursor.y - m.layout.canvas.y };
      const idx = topmostOperationAt(m.draw.ink.operations, local, ERASE_HIT_TOLERANCE_PX);
      if (idx !== null) eraseHover = { index: idx, op: m.draw.ink.operations[idx]! };
    }
    const taughtCount = voiceTeach.templates[voiceLang].length;
    screens.render({
      mode: m, cursor, hovered, operationBounds, micLive, cameraLive, face, calibration,
      calibrationRunning: controller.running(), notice: correctionNotice && t < correctionNotice.untilMs ? correctionNotice : notice, labels: [draftLabels[0], draftLabels[1], draftLabels[2]],
      controls: controlFaces(m, wordsHints(), guideOn, voiceLang), words: wordsHints(),
      ...overlayFeedback(t), guide: guideLine(t), hold: holdBar(t), eraseHover, invertX, eyeSwapFlip,
      shapeAssist: m.draw.ink.shapeAssist !== false,
      suggestions: m.draw.ink.suggestions !== false, dotGrid: m.draw.ink.dotGrid !== false,
      symmetry: m.draw.ink.symmetry === true,
      drawSensitivityLabel: drawGainPreset(drawGainId).label,
      language: voiceLang,
      projectStatus: [projectStatus, projectAutosave].filter(Boolean).join(' · '), projectBusy, projectUnreadable,
      speakerOnly: effectiveSpeakerOnly(),
      hasSpeakerProfile: voiceTeach.speakerProfile !== null,
      taughtCount,
      teach: teachView(),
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
