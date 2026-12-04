import {
  createExcalidrawBridge, excalidrawModeSearch, flushHostedMultiBlink, HOST_MODAL_CLOSE, HOST_MODAL_PREFIX,
  HOST_ORIGIN, HOSTED_CONTROL, HOSTED_MAGNET, hostEventAllowed, hostVoiceEnabledSearch, hostedCoverLayout,
  hostedHitTest, hostedMagnetSnap, hostedStickyHit, INITIAL_HOSTED_BLINK_STATE, isHostClickTarget,
  parseHostChrome, parseHostControl, parseHostRoomReady, parseHostStatus, stepHostedMultiBlink,
  type HostChromeState, type HostedBlinkState, type UiPanelRects,
} from './core/excalidrawPort.ts';
// Task 6.7 — the browser shell: binds the DOM-free session, runtime pipeline, calibration controller and stores to
// the mic/camera adapters and the screens (ARCHITECTURE-v2 §4 "Pipeline and shell": `runEffect(effect, ports)`).
// R1.2–R1.12, R1.14, R7.1, R12.2–R12.8. No getUserMedia before the start gesture; Stop and page close end every
// track and the audio context. Only the Profile and settings reach browser storage.
import type { MonoMs, Point, Pose, TargetId } from '@vj/contracts';
import { buildTaughtWordTemplate, CONSTANTS, matchTaughtWords, type Mfcc12, type SpeakerScore } from '@vj/dsp';
import {
  CLOSE_STAGGER_MS, DEFAULT_DOUBLE_BLINK_PARAMS, DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, lockProgress, normaliseEyes, resolveEyeProfile, stepEyes, winkProgress, type EyeGestureParams, type EyeGestureState, type EyeProfile, type HeadSample,
  INITIAL_DOUBLE_BLINK_STATE, stepDoubleBlink, type DoubleBlinkState,
} from '@vj/vision';
import { createEyeCheck } from './calibration/eyeCheck.ts';
import type { AppEffect, AppEvent, FaceFrame, FillRegionSignature, LayoutSnapshot, Profile, Rect, Tag, TimerKind, UiAction } from './model/index.ts';
import { createSession, PALETTE, type Session } from './core/session.ts';
import {
  CONTROL, CONTROL_LOCK_PX, CONTROL_PULL_PX, centreOf, colourTarget, confineToCanvas, hitTest, layoutSnapshot,
  parseDockTarget, sameGeometry, shapeTarget, SHAPES_CLOSE, stickyHit, widthTarget,
} from './layout/index.ts';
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
import { rasterBarrier, paintSpans } from './draw/render/fillRaster.ts';
import { STAMPS, stampOf } from './draw/model/stamps.ts';
import { mirrorPreview } from './draw/model/symmetry.ts';
import { handlesOf, moveHandle, pickEdit } from './draw/model/edit.ts';
import { parseOverlayTarget } from './core/commandTable.ts';
import {
  ERASE_HIT_TOLERANCE_PX, eraseTargetAt, isPathPen, operationBounds, previewGeometry, topmostOperationAt,
} from './draw/model/operations.ts';
import { createCalibrationController, DEFAULT_LABELS, type CalibrationProgress } from './calibration/controller.ts';
import { median } from './calibration/silence.ts';
import { createProfileStore, type ProfileStore, type StorageLike } from './storage/store.ts';
import { AUTOSAVE_DEBOUNCE_MS, PROJECT_LIMITS, ProjectStorageError, createProject, createProjectStore,
  parseProject, serializeProject, type ProjectDocument } from './storage/project.ts';
import { createVoiceTeachStore, EMPTY_VOICE_TEACH, rebuildSpeakerProfile } from './storage/voiceTeachStore.ts';
import { mountScreens, type ControlFace, type ScreenView, type SettingsItem } from './ui/screens.ts';
import type { TeachPanelView, TeachRecordingView } from './ui/teachPanel.ts';
import type { AppMode, DrawOperation } from './model/index.ts';
import { mountSharePanel } from './ui/sharePanel.ts';
import { pngFileName } from './ui/shareImage.ts';
import { mountToast } from './ui/toast.ts';
import { exportExcalidraw, excalidrawFileName, EXCALIDRAW_MIME } from './draw/render/excalidraw.ts';
import { createTelegramStore } from './storage/telegramConfig.ts';
import { isConfigured, sendPhoto, findChats, type FetchLike } from './ui/telegramSend.ts';
import { createSpokenController, positionAt, type PositionSample, type SpokenController } from './audio/spoken.ts';
import { createVoskEngine, voskModelUrl } from './audio/asrVosk.ts';
import { createVoiceSegmenter } from './audio/voiceSegmenter.ts';
import { takeSpread } from './audio/takeSpread.ts';
import { rescueCommand, voiceGrammarFor, type VoiceLanguage } from './core/voiceIntent.ts';
import {
  CORE_VOICE_COMMANDS, SPEAKER_GATE_MIN_COMMANDS, TEACH_MAX_MS, TEACH_MAX_REJECT_THRESHOLD, TEACH_MIN_VOICED_FRAMES, TEACH_TAKES_REQUIRED, assessTakeQuality, coreCommandPhrase,
  type CoreVoiceCommand, type StoredTaughtTemplate, type VoiceTeachData,
} from './model/voiceTeach.ts';
import { selectGuideRows, type GuideContext } from './model/guide.ts';
import type { WordsHeard, WordsStep } from './ui/wordsCard.ts';

const { MIN_TARGET_PX } = CONSTANTS.ui;
const { RECENTRE_HOLD_MS } = CONSTANTS.head;
/** Repeat interval when holding head past the dead zone in Settings / Teach navigation (v10 C; was 900 ms in v9). */
export const HEAD_REPEAT_MS = 1500;
/** The head must stay past the dead zone this long before the FIRST navigation step, so a passing glance does nothing (v10 C). */
export const NAV_FIRST_STEP_MS = 350;
/** Both eyes closed this long toggles the cursor lock (v10 A.3; was 1500 ms, 800 ms locked by accident in v5). */
export const LOCK_TOGGLE_MS = 1000;
/** Longest taught sound (v10 B.3; was 1.6 s). */
export { TEACH_MAX_MS };
/** Room-noise measurement before a command's first take (v10 B.3; was 500 ms, and repeated after every take). */
export const TEACH_MEASURE_MS = 300;
/** A sound must rise this far above the room noise to count (dB); round 4: was 12. */
export const TEACH_ONSET_ABOVE_FLOOR_DB = 6;
const TEACH_NOISY_FLOOR_DB = -38;
const TEACH_QUIET_HINT_MS = 3000;
const TEACH_VERDICT_MS = 3000;
/** Level between this and the onset level above the floor, for this long, reads as "too quiet" (ms). */
const TEACH_QUIET_BAND_DB = 2;
const TEACH_QUIET_SHOW_MS = 500;
/** How long a "Heard: …" line stays visible (v10 B.4). */
export const HEARD_HOLD_MS = 1500;
const EYE_PARAMS = Object.freeze({ ...DEFAULT_EYE_PARAMS, longCloseHoldMs: LOCK_TOGGLE_MS });
/** Longest both-eye closure that still counts as one Settings blink (was 1000 ms); Lock needs LOCK_TOGGLE_MS, so they never overlap. */
export const SETTINGS_BLINK_MAX_MS = 900;
const DOUBLE_BLINK_PARAMS = Object.freeze({ ...DEFAULT_DOUBLE_BLINK_PARAMS, maxMs: SETTINGS_BLINK_MAX_MS });
const HEAD_NAV_DEAD_ZONE_DEG = 5;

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

/** English names of the preset inks (bottom row labels), by colour value. */
const COLOUR_LABEL: Readonly<Record<string, string>> = {
  '#EA580C': 'Orange', '#7C3AED': 'Violet', '#16A34A': 'Green', '#1B1B1F': 'Black',
  '#DC2626': 'Red', '#2563EB': 'Blue', '#CA8A04': 'Yellow', '#DB2777': 'Pink',
};

/** What each control does, for the guide line while it is pointed at. `{c}` = the click verb. */
const CONTROL_HELP: Readonly<Record<string, string>> = {
  [CONTROL.recentre]: 'Recenter: look straight at the center of the screen for 1 s to center the cursor',
  [CONTROL.move]: 'Move: clear tool so the cursor only moves without drawing',
  [CONTROL.line]: 'Line: select, {c} at the start point, move head to the end point and {c} again',
  [CONTROL.circle]: 'Circle: select, {c} at the center, move head outward and {c} again',
  [CONTROL.rect]: 'Rectangle: select, {c} at one corner, move head to the opposite corner and {c} again',
  [CONTROL.free]: 'Pencil: select, {c} on the canvas (1 s pen-down countdown), move head to draw, {c} to lift pen',
  [CONTROL.fill]: 'Fill: select, pick a color on the bottom row, then {c} inside a closed region',
  [CONTROL.edit]: 'Edit: select, then {c} near a shape to grab its nearest point (curve end or bend), move, {c} again to drop',
  [CONTROL.eraseShape]: 'Erase shape: select, then {c} on a shape to delete it, or inside a colored area to remove the color',
  [CONTROL.erasePen]: 'Eraser pen: select, {c} on the canvas (1 s countdown), move head to erase, {c} to lift',
  [CONTROL.shapes]: 'Shapes: open the shape panel, choose one, then place center and size; Curve takes three points',
  [CONTROL.undo]: 'Undo: remove the last shape (while drawing, becomes “Cancel” to drop the draft; left eye also works)',
  [CONTROL.redo]: 'Redo: restore the last undone shape',
  [CONTROL.lock]: 'Lock cursor: keep the cursor parked while moving your head freely; unlock by closing both eyes 1 s or saying “release”',
  [CONTROL.export]: 'Export PNG: save your drawing as a PNG image',
  [CONTROL.pause]: 'Rest: pause all commands; select Resume to continue',
  [CONTROL.help]: 'Guide: toggle these on-screen guide hints',
  [CONTROL.stop]: 'Stop camera and mic: mouse only (eye clicks never press Stop)',
  [HOSTED_CONTROL.settings]: 'Settings: open voice, sensitivity and mirror options (or close both eyes twice)',
  [HOSTED_CONTROL.share]: 'Share: open Excalidraw live collaboration (only Excalidraw control enabled)',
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
export function controlFaces(mode: AppMode, words = false, guide = true, lang: VoiceLanguage = 'en'): ReadonlyMap<TargetId, ControlFace> {
  const stopped = mode.availability === 'stopped';
  const rest = mode.availability === 'Rest';
  // Hints name the spoken word in Words mode (interaction v3), the calibrated sound otherwise.
  const h = (sound: string, wordVi: string, wordEn?: string): string => (words ? (lang === 'vi' ? wordVi : (wordEn ?? wordVi)) : sound);
  const ph = mode.draw.phase;
  const tool = ph.kind === 'Move' ? 'Move' : ph.tool;
  const draft = ph.kind !== 'Move' || mode.overlay.kind === 'Shapes';
  const held = mode.pointer.kind === 'Held' || mode.pointer.kind === 'Reanchor';
  const faces = new Map<TargetId, ControlFace>([
    [CONTROL.start, stopped
      ? { label: 'Start', hint: 'camera + mic', icon: 'play', cls: 'pri' }
      : { label: 'Camera and mic on', hint: 'running', icon: 'play', disabled: true }],
    [CONTROL.recentre, { label: 'Recenter', hint: h('look ahead', '“căn giữa”', '“recenter”'), icon: 'target', disabled: stopped }],
    [CONTROL.move, { label: 'Move', hint: 'no drawing', icon: 'move', pressed: tool === 'Move' }],
    [CONTROL.line, { label: 'Line', hint: h('ah → arm', '“đường thẳng”', '“line”'), icon: 'line', pressed: tool === 'Line' }],
    [CONTROL.circle, { label: 'Circle', hint: h('2 points', '“hình tròn”', '“circle”'), icon: 'circle', pressed: tool === 'Circle' }],
    [CONTROL.rect, { label: 'Rectangle', hint: h('2 points', '“chữ nhật”', '“rectangle”'), icon: 'rect', pressed: tool === 'Rect' || tool === 'Square' }],
    [CONTROL.free, { label: 'Pencil', hint: h('down / up', '“bút chì”', '“pencil”'), icon: 'free', pressed: tool === 'Free' }],
    [CONTROL.shapes, { label: stampOf(tool)?.name ?? (tool === 'Curve' ? 'Curve' : 'Shapes'),
      hint: h('pick shape', '“hình mẫu”', '“shapes”'), icon: 'shapes',
      pressed: stampOf(tool) !== undefined || tool === 'Curve' || mode.overlay.kind === 'Shapes' }],
    // The Undo control drops a draft first (it reads Cancel then), so it never deletes a finished shape by surprise.
    [CONTROL.undo, draft
      ? { label: 'Cancel', hint: h('drop draft', '“hủy”', '“cancel”'), icon: 'undo', cls: 'pri' }
      : { label: `Undo (${mode.draw.ink.operations.length})`, hint: h('ah / oo', '“hoàn tác”', '“undo”'), icon: 'undo' }],
    [CONTROL.redo, { label: 'Redo', hint: h('redo', '“làm lại”', '“redo”'), icon: 'redo' }],
    [CONTROL.lock, held
      ? { label: 'Release', hint: h('ee', 'close 2 eyes'), icon: 'unlock', pressed: true, disabled: stopped || rest }
      : { label: 'Lock', hint: h('ee', 'close 2 eyes'), icon: 'lock', disabled: stopped || rest }],
    [CONTROL.export, { label: 'Export PNG', hint: 'save image', icon: 'image' }],
    [CONTROL.pause, rest
      ? { label: 'Resume', hint: h('ah → resume', '“tiếp tục”', '“resume”'), icon: 'play', cls: 'pri' }
      : { label: 'Rest', hint: h('ah → rest', '“tạm nghỉ”', '“rest”'), icon: 'pause', disabled: stopped }],
    [CONTROL.help, { label: 'Guide', hint: guide ? 'on' : 'off', icon: 'help', pressed: guide }],
    // Short labels: the 13-cell top row is 80 px wide at 1366 px (R8.8 name kept in the hint and the guide line).
    [CONTROL.stop, { label: 'Stop', hint: 'camera + mic', icon: 'stop', cls: 'stop' }],
  ]);
  if (mode.overlay.kind === 'Shapes') {
    for (const stamp of STAMPS) faces.set(shapeTarget(stamp.id), {
      label: stamp.name, hint: stamp.aspect === 'free' ? 'free aspect' : 'keep aspect', icon: 'shapes', thumbnail: stamp.id,
    });
    faces.set(shapeTarget('Curve'), { label: 'Curve', hint: 'start · end · bend', icon: 'curve', thumbnail: 'Curve' });
    faces.set(SHAPES_CLOSE, { label: 'Close', hint: lang === 'vi' ? 'or say “hủy”' : 'or say “cancel”', icon: 'undo' });
  }
  faces.set(CONTROL.fill, {
    label: 'Fill', hint: h('fill region', '“tô màu”', '“fill”'), icon: 'fill', pressed: tool === 'Fill',
  });
  faces.set(CONTROL.edit, {
    label: 'Edit', hint: h('drag a point', '“sửa hình”', '“edit”'), icon: 'edit', pressed: tool === 'Edit',
  });
  faces.set(CONTROL.eraseShape, {
    label: 'Erase shape', hint: h('shape or color', '“tẩy hình”', '“erase shape”'), icon: 'eraseShape', pressed: tool === 'EraseShape',
  });
  faces.set(CONTROL.erasePen, {
    label: 'Eraser pen', hint: h('down / up', '“tẩy nét”', '“erase stroke”'), icon: 'erasePen', pressed: tool === 'ErasePen',
  });
  // Guide off (owner 2026-12-01): labels only on the top row, a calmer screen for a user who knows the tools.
  if (!guide) {
    for (const [id, f] of faces) if (id !== CONTROL.help && id !== CONTROL.start) faces.set(id, { ...f, hint: '' });
  }
  for (const c of INK_COLOURS) {
    faces.set(colourTarget(c.value), {
      label: COLOUR_LABEL[c.value] ?? c.name, hint: mode.draw.ink.colour === c.value ? 'active' : '', icon: 'line',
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
  const hosted = win !== null && excalidrawModeSearch(win.location.search);
  const voiceEnabled = win === null || hostVoiceEnabledSearch(win.location.search);
  const now = deps.now ?? (() => performance.now());
  const mono = (): MonoMs => now() as MonoMs;
  const store: ProfileStore = createProfileStore(deps.storage === undefined ? undefined : deps.storage);
  // In Excalidraw extension mode, resolve worklet relative to document.baseURI (/app/);
  // Note: asrVosk.ts hardcodes root-relative VOSK_SCRIPT_URL and exact-string OOV checks, so &voice=1
  // inside the extension iframe would require a separate asrVosk.ts change outside this host-only scope.
  const mic = deps.mic ?? createMicFrameSource(
    hosted ? { workletUrl: new URL('worklets/capture-worklet.js', doc.baseURI) } : undefined,
  );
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

  let hostRoomReady = !hosted;
  let hostedFaceOkSinceMs: number | null = null;
  let micSuspended = false;
  let resumeSuspendedMic: (() => Promise<boolean>) | null = null;
  let hostedChrome: HostChromeState | null = null;
  let hostedPanels: UiPanelRects | null = null;
  let onHostChromeUpdated: ((chrome: HostChromeState) => void) | null = null;
  let onHostControlClick: ((id: TargetId) => void) | null = null;

  const host = (() => {
    if (!hosted || win === null) return null;
    const status = (text: string): void => say(text, 'warn');
    const bridge = createExcalidrawBridge(msg => win.parent.postMessage(msg, HOST_ORIGIN), status);
    const receive = (e: MessageEvent<unknown>): void => {
      if (e.source !== win.parent || e.origin !== HOST_ORIGIN) return;
      const roomReady = parseHostRoomReady(e.data);
      if (roomReady !== null) { hostRoomReady = roomReady; return; }
      const chromeMsg = parseHostChrome(e.data);
      if (chromeMsg !== null) {
        hostedChrome = chromeMsg;
        onHostChromeUpdated?.(chromeMsg);
        return;
      }
      const ctrlId = parseHostControl(e.data);
      if (ctrlId !== null) {
        onHostControlClick?.(ctrlId);
        return;
      }
      const parsed = parseHostStatus(e.data);
      if (parsed !== null) bridge.onStatus(parsed);
    };
    win.addEventListener('message', receive);
    // Hosted cover-UI CSS: transparent stage over Excalidraw white canvas, keeping our big #gb-targets visible
    // over white cover panels, one-row bottom status band, and compact edge-docked Guide, Words & Camera cards.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync([
      'html,body,#app{background:transparent!important;background-image:none!important}',
      '#gb-ink,#gb-dock,#gb-startcta,.gb-startcta,#gb-project-status,[data-id="control:lock"],[data-id="control:menu"],[data-id="control:history"]{display:none!important}',
      '#gb-targets .gb-tgt{z-index:25!important}',
      '#gb-targets .gb-tgt.cell{padding:4px 3px!important;gap:1px!important}',
      '#gb-targets .gb-tgt.cell .sw,#gb-targets .gb-tgt.cell .st-wrap{height:15px!important;width:78%!important}',
      '#gb-targets .gb-tgt.cell .lbl{font-size:11px!important}',
      '#gb-targets .gb-tgt.cell .hint{font-size:9.5px!important}',
      '#gb-band{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:12px!important;transform:translateX(-50%)!important;width:auto!important;max-width:calc(100vw - 440px)!important;height:36px!important;padding:0 10px!important;border-radius:10px!important;background:rgba(255,255,255,0.96)!important;border:1px solid #d6d6dc!important;box-shadow:0 2px 8px rgba(0,0,0,0.08)!important;pointer-events:none!important}',
      '#gb-band .gb-notice-med,#gb-band .gb-settings,#gb-band .gb-lang,#gb-band .gb-sep:nth-of-type(1){display:none!important}',
      '#gb-guide{left:162px!important;top:96px!important;max-width:400px!important;padding:6px 10px!important;gap:8px!important}',
      '#gb-guide .g-ico{width:22px!important;height:22px!important;padding:3px!important}',
      '#gb-guide .gt{font-size:13px!important;line-height:1.25!important}',
      '#gb-guide .gs{font-size:11px!important;line-height:1.25!important}',
      '#gb-words{top:68px!important;right:10px!important;width:220px!important;max-height:156px!important;height:auto!important;padding:6px 8px!important;gap:3px!important;font-size:11px!important}',
      '#gb-words h2{font-size:13px!important;padding-bottom:3px!important}',
      'aside[aria-label="Live camera with eye tracking"]{width:136px!important;right:10px!important;bottom:58px!important;font-size:10px!important;border-radius:10px!important}',
    ].join(''));
    win.document.adoptedStyleSheets = [...win.document.adoptedStyleSheets, sheet];
    return {
      observe: bridge.observe,
      cursor: bridge.cursor,
      interactive: bridge.interactive,
      hostClick: bridge.hostClick,
      uiPanels: bridge.uiPanels,
      destroy(): void {
        win.removeEventListener('message', receive);
        win.document.adoptedStyleSheets = win.document.adoptedStyleSheets.filter(s => s !== sheet);
      },
    };
  })();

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
  try { if (!hosted) restoredProject = projectStore.load(); } catch (e) { projectFailure(e, true); }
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
  // Owner 2026-12-04: English only. A stored Vietnamese choice is ignored.
  let voiceLang: VoiceLanguage = 'en';
  const TEACH_GUIDE_KEY = 'vj-teach-guide-seen';
  const voiceTeachStore = createVoiceTeachStore(prefs);
  // Owner prioritises usable commands over speaker isolation. Keep taught samples, but require
  // an explicit opt-in to speaker filtering in each session (old saved profiles may have it on).
  let voiceTeach: VoiceTeachData = { ...voiceTeachStore.load(), speakerOnly: false };
  let teachOpen = false;
  let teachGuideOpen = false;
  // Settings / Teach modal head navigation (v9 section B & C).
  let settingsOpen = false;
  let settingsResumeTool: 'Free' | 'ErasePen' | null = null;
  let doubleBlink: DoubleBlinkState = INITIAL_DOUBLE_BLINK_STATE;
  let hostedBlink: HostedBlinkState = INITIAL_HOSTED_BLINK_STATE;
  let headNavDir: 'left' | 'right' | 'up' | 'down' | null = null;
  let headNavNextMs = 0;
  /** v10 C: when the head passed the dead zone in the current direction; null once the first step has fired. */
  let headNavSinceMs: number | null = null;
  let modalDwell: { key: string; startMs: number; fired: boolean } | null = null;
  let lastSpeakerScore: SpeakerScore | null = null;
  let teachQueue: CoreVoiceCommand[] = [];
  let teachCmd: CoreVoiceCommand | null = null;
  let teachTakes: { activeMfccs: readonly Mfcc12[]; voicedMfccs: readonly Mfcc12[] }[] = [];
  let teachMeasuring = false;
  let teachLevel = 0;
  let teachSpeaking = false;
  /** Why the last attempt failed, or the result of the last take; cleared when the next sound starts. */
  let teachNotice = '';
  let teachWaitSinceMs = 0;
  /** Loudest level above the room noise since the wait began (dB); drives the "too quiet / too noisy" reason. */
  let teachPeakDb = 0;
  let teachFloorDb = -90;
  /** Verdict of the last take, shown at once on the live line. */
  let teachVerdict: { text: string; ok: boolean; untilMs: number } | null = null;
  /** Milliseconds of sound heard below the onset level (builds while the user speaks too quietly). */
  let teachQuietMs = 0;
  const setVerdict = (text: string, ok: boolean): void => { teachVerdict = { text, ok, untilMs: now() + TEACH_VERDICT_MS }; };
  /** "Heard: …" line (normal HUD and Teach panel share it). */
  let heardNotice: { text: string; untilMs: number } | null = null;
  const noteHeard = (text: string): void => { heardNotice = { text, untilMs: now() + HEARD_HOLD_MS }; };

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
    teachNotice = '';
    teachVerdict = null;
    teachQuietMs = 0;
    teachSegmenter.reset();
    if (spoken !== null && session.state().inputMode === 'Voice') spoken.setEnabled(true);
  };
  const startTeachCommand = (cmd: CoreVoiceCommand, prefix = ''): void => {
    spoken?.setEnabled(false);
    teachCmd = cmd;
    teachTakes = [];
    teachMeasuring = true;
    teachNotice = prefix;
    teachWaitSinceMs = now();
    teachPeakDb = 0;
    teachQuietMs = 0;
    teachVerdict = null;
    teachSegmenter.reset();
  };
  /** The one line under the level bar: what the recorder is doing now, or why the last attempt failed and what to do. */
  const teachStatusText = (): string => {
    if (teachCmd === null) return '';
    if (teachMeasuring) return `${teachNotice ? `${teachNotice} ` : ''}Measuring room noise (${TEACH_MEASURE_MS / 1000} s)…`;
    if (teachSpeaking) return 'Recording…';
    if (teachNotice !== '') return teachNotice;
    if (now() - teachWaitSinceMs > TEACH_QUIET_HINT_MS && teachPeakDb < TEACH_ONSET_ABOVE_FLOOR_DB) {
      const peak = teachPeakDb.toFixed(0);
      return teachFloorDb > TEACH_NOISY_FLOOR_DB
        ? `Too noisy: room noise is ${teachFloorDb.toFixed(0)} dB and your loudest sound was only ${peak} dB above it (need ${TEACH_ONSET_ABOVE_FLOOR_DB}). Move somewhere quieter or closer to the microphone.`
        : `Too quiet: your loudest sound was ${peak} dB above room noise (need ${TEACH_ONSET_ABOVE_FLOOR_DB}). Speak louder or closer to the microphone.`;
    }
    return teachTakes.length > 0
      ? `✓ Take ${teachTakes.length}/${TEACH_TAKES_REQUIRED} recorded — say it again, about the same.`
      : 'Waiting for your sound…';
  };
  /** The line that always tells the user whether the app hears them (driven by the segmenter state, every frame). */
  const teachLive = (): { text: string; tone: 'idle' | 'hear' | 'ok' | 'warn' } => {
    if (teachMeasuring) return { text: 'Getting ready… stay quiet for a moment', tone: 'idle' };
    if (teachSpeaking) return { text: 'Hearing a sound… keep going', tone: 'hear' };
    if (teachVerdict !== null && now() < teachVerdict.untilMs) return { text: teachVerdict.text, tone: teachVerdict.ok ? 'ok' : 'warn' };
    if (teachQuietMs >= TEACH_QUIET_SHOW_MS) return { text: 'Too quiet — speak closer / louder', tone: 'warn' };
    return { text: 'Listening…', tone: 'idle' };
  };
  const teachSegmenter = createVoiceSegmenter({
    endSilenceMs: 300,
    maxDurationMs: TEACH_MAX_MS,
    minActiveFrames: 6,
    roomMeasureMs: TEACH_MEASURE_MS,
    speechAboveFloorDb: TEACH_ONSET_ABOVE_FLOOR_DB,
    // Any sound is allowed (a click, a hum, a word in any language), so the onset does not need a pitched voice.
    onsetMinVoicedFrames: 0,
    // A sound that runs past the limit is dropped whole: nothing after it counts until end silence is observed.
    drainAfterTimeout: true,
    onState(info) {
      teachSpeaking = info.speaking;
      const rel = Math.max(0, Math.min(1, (info.levelDb - info.floorDb) / 30));
      teachLevel = rel;
      if (teachCmd === null) return;
      teachMeasuring = info.measuring;
      teachFloorDb = info.floorDb;
      const above = info.levelDb - info.floorDb;
      if (info.speaking) { teachNotice = ''; teachQuietMs = 0; teachVerdict = null; }
      else if (!info.measuring) {
        teachPeakDb = Math.max(teachPeakDb, above);
        // Sound that stays between "a little above the room" and the onset level: the user speaks, but too softly.
        teachQuietMs = above >= TEACH_QUIET_BAND_DB && above < TEACH_ONSET_ABOVE_FLOOR_DB ? teachQuietMs + 10 : Math.max(0, teachQuietMs - 5);
      }
    },
    onSegmentSuppressed() {
      if (teachCmd === null) return;
      teachNotice = 'Too short: that sound lasted under 0.06 s. Make it a little longer (0.1–2 s).';
      setVerdict('Too short — say it a little longer', false);
    },
    onSegment(seg) {
      if (teachCmd === null) return;
      if (seg.timedOut) {
        teachNotice = `Too long: over ${(TEACH_MAX_MS / 1000).toFixed(1)} s. Use a shorter sound and stop after a moment.`;
        setVerdict(`Too long (over ${(TEACH_MAX_MS / 1000).toFixed(1)} s) — use a shorter sound`, false);
        return;
      }
      const quality = assessTakeQuality(seg.stats);
      if (!quality.ok) {
        teachNotice = quality.reason;
        setVerdict(quality.reason, false);
        return;
      }
      teachTakes.push({ activeMfccs: seg.activeMfccs, voicedMfccs: seg.voicedMfccs });
      const phrase = coreCommandPhrase(teachCmd, voiceLang);
      // Live feedback: what the recorder just heard, and which taught command it resembles (score = DTW distance).
      const known = voiceTeach.templates[voiceLang];
      const match = known.length > 0 ? matchTaughtWords(seg.activeMfccs, known) : null;
      noteHeard(match !== null && match.ok
        ? `Heard: ${coreCommandPhrase(match.command, voiceLang)} — matches your taught “${coreCommandPhrase(match.command, voiceLang)}” (score ${match.distance.toFixed(2)})`
        : `Heard: your voice (take ${teachTakes.length}/${TEACH_TAKES_REQUIRED})`);
      setVerdict(`Got take ${teachTakes.length}/${TEACH_TAKES_REQUIRED}`, true);
      if (teachTakes.length < TEACH_TAKES_REQUIRED) {
        teachNotice = `✓ Take ${teachTakes.length}/${TEACH_TAKES_REQUIRED} recorded — say it again, about the same.`;
        return;
      }
      // Round 4: similarity is only a score now; every take that passed the minimal check is kept.
      const spread = takeSpread(teachTakes.map((t) => t.activeMfccs));
      const spreadNote = spread.ok
        ? `your ${TEACH_TAKES_REQUIRED} takes are similar`
        : spread.reason === 'too-different'
          ? `your ${TEACH_TAKES_REQUIRED} takes are quite different (${spread.maxDistance.toFixed(1)}), still saved`
          : 'saved';
      const tpl = buildTaughtWordTemplate(teachCmd, teachTakes.map((t) => t.activeMfccs));
      if (tpl === null) {
        teachTakes = [];
        teachNotice = 'Could not build a template from these takes. Starting over: make the sound again.';
        setVerdict('Could not use these takes — starting over, say it again', false);
        return;
      }
      const stored: StoredTaughtTemplate = {
        // Never accept a wider spread than TEACH_MAX_REJECT_THRESHOLD in normal mode (selectivity for loose takes).
        ...tpl,
        rejectThreshold: Math.min(tpl.rejectThreshold, TEACH_MAX_REJECT_THRESHOLD),
        // Speaker enrollment uses voiced frames only; an unvoiced click contributes nothing to the voice profile.
        voicedTakes: teachTakes.map((t) => (t.voicedMfccs.length >= TEACH_MIN_VOICED_FRAMES ? t.voicedMfccs : [])),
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
        startTeachCommand(nextCmd, `✓ Saved “${finishedPhrase}” (${spreadNote}).`);
        setVerdict(`Saved “${finishedPhrase}” — ${spreadNote}`, true);
      } else {
        cancelTeachRecording();
        say(`Finished teaching “${finishedPhrase}” — ${spreadNote}.`, 'ok');
      }
    },
  });

  const setLanguage = (next: VoiceLanguage): void => {
    if (next !== 'en' || next === voiceLang) return; // English only (owner 2026-12-04)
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
      say(next === 'en' ? 'Speech language: English.' : 'Speech language: Vietnamese.', 'info');
    }
  };

  const toggleSpeakerOnly = (): void => {
    if (!speakerGateReady()) {
      say(`Teach at least ${SPEAKER_GATE_MIN_COMMANDS} phrases in “Teach voice” first (needs several vowels).`, 'warn');
      return;
    }
    const next = !voiceTeach.speakerOnly;
    voiceTeach = { ...voiceTeach, speakerOnly: next };
    voiceTeachStore.save(voiceTeach);
    syncSpokenVoiceConfig();
    say(next ? '“Only my voice” enabled.' : '“Only my voice” disabled.', 'info');
  };

  const setSpeakerMargin = (margin: number): void => {
    if (!Number.isFinite(margin)) return;
    const clamped = Math.round(Math.max(0.6, Math.min(1.8, margin)) * 100) / 100;
    voiceTeach = { ...voiceTeach, speakerMargin: clamped };
    voiceTeachStore.save(voiceTeach);
    syncSpokenVoiceConfig();
  };

  const stepSpeakerMargin = (delta: number): number => {
    const next = Math.round(Math.max(0.6, Math.min(1.8, voiceTeach.speakerMargin + delta)) * 100) / 100;
    setSpeakerMargin(next);
    say(`Voice match threshold: ×${next.toFixed(2)}`, 'info');
    return next;
  };

  const dismissTeachGuide = (): void => {
    teachGuideOpen = false;
    try { prefs?.setItem(TEACH_GUIDE_KEY, '1'); } catch { /* storage unavailable */ }
  };

  const startTeachAll = (): boolean => {
    if (!micLive) return false;
    dismissTeachGuide();
    const missing = CORE_VOICE_COMMANDS.map((c) => c.id)
      .filter((id) => !voiceTeach.templates[voiceLang].some((t) => t.command === id));
    const list = missing.length > 0 ? missing : CORE_VOICE_COMMANDS.map((c) => c.id);
    teachQueue = list.slice(1);
    startTeachCommand(list[0]!);
    return true;
  };

  const deleteAllVoiceTeach = (): void => {
    cancelTeachRecording();
    if (win !== null && !win.confirm('Delete all taught voice samples and the “Only my voice” profile?')) return;
    voiceTeachStore.delete();
    voiceTeach = EMPTY_VOICE_TEACH;
    lastSpeakerScore = null;
    syncSpokenVoiceConfig();
    say('Deleted all taught voice data.', 'info');
  };

  const screens = mountScreens(root, {
    onSaveProject: () => saveProjectFile(),
    onSendDrawing: () => { if (projectReady()) void sharePanel.open(); },
    onSendTelegram: () => { void sendToTelegram(); },
    onExportExcalidraw: () => exportExcalidrawFile(),
    onNewProject: () => newProject(),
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
      say(enabled ? 'Auto-correct shapes enabled' : 'Auto-correct shapes disabled');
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
      say(`Draw sensitivity: ${preset.label}`);
    },
    onToggleEyeSwap: () => {
      eyeSwapFlip = !eyeSwapFlip;
      try { prefs?.setItem(EYE_SWAP_FLIP_KEY, eyeSwapFlip ? '1' : '0'); } catch { /* this page only */ }
      eyeState = INITIAL_EYE_STATE;
      noteEyes(eyeSwapFlip ? 'Swapped left/right eyes' : 'Left/right eyes reset to default', 3000);
    },
    onLanguage: (lang) => setLanguage(lang),
    onSettingsToggle: (open) => {
      settingsOpen = open;
      headNavDir = null;
      headNavNextMs = 0;
      modalDwell = null;
      if (open) {
        eyeState = INITIAL_EYE_STATE;
        dwell = null;
        dispatch({ type: 'clear-completion', tMs: mono() });
        const st = session.state();
        const ph = st.draw.phase;
        if (st.penDown != null && ph.kind === 'Armed') {
          dispatch({ type: 'native-action', action: { kind: 'select-tool', tool: ph.tool }, tMs: mono() });
        }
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
      headNavDir = null;
      headNavNextMs = 0;
      modalDwell = null;
      eyeState = INITIAL_EYE_STATE;
      if (teachOpen) {
        const seen = (() => { try { return prefs?.getItem(TEACH_GUIDE_KEY) === '1'; } catch { return false; } })();
        teachGuideOpen = !seen;
        const st = session.state();
        if (st.penDown != null && st.draw.phase.kind === 'Armed') {
          dispatch({ type: 'native-action', action: { kind: 'select-tool', tool: st.draw.phase.tool }, tMs: mono() });
        }
        dispatch({ type: 'clear-completion', tMs: mono() });
      } else {
        teachGuideOpen = false;
        cancelTeachRecording();
      }
    },
    onToggleSpeakerOnly: () => toggleSpeakerOnly(),
    onSpeakerMarginStep: (delta) => { stepSpeakerMargin(delta); },
    teach: {
      onClose: () => { teachOpen = false; teachGuideOpen = false; modalDwell = null; cancelTeachRecording(); },
      onStartAll: () => { startTeachAll(); },
      onTeachOne: (cmd) => {
        if (!micLive) return;
        dismissTeachGuide();
        teachQueue = [];
        startTeachCommand(cmd);
      },
      onCancelRecord: () => cancelTeachRecording(),
      onToggleSpeakerOnly: () => toggleSpeakerOnly(),
      onSpeakerMargin: (m) => setSpeakerMargin(m),
      onDeleteAll: () => deleteAllVoiceTeach(),
      onDismissGuide: () => dismissTeachGuide(),
      onOpenGuide: () => { teachGuideOpen = true; },
    },
    onLabel: (i, label) => { draftLabels[i] = label; },
    paint: {
      ink: (g, w, h, dpr) => {
        const d = session.state().draw;
        // Edit tool: while a point is held, the shape is drawn only as its live preview, not twice.
        const held = d.phase.kind === 'Preview' && d.phase.tool === 'Edit' ? d.phase.edit?.index : undefined;
        const ink = held === undefined ? d.ink : { ...d.ink, operations: d.ink.operations.filter((_, i) => i !== held) };
        renderOperations(g, hosted ? { operations: [] } : ink, w, h, dpr);
      },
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
  const session = createSession(screens.stage(), hosted || initial !== null || wordsChosen || restoredProject !== null, initial);
  if (hosted) {
    const stage = screens.stage();
    const seeded = hostedCoverLayout(stage, PALETTE, hostedChrome, 1, null);
    hostedPanels = seeded.panels;
    session.dispatch({ type: 'layout-changed', layout: seeded.layout, tMs: mono() });
  }
  // Send drawing: PNG to WhatsApp, Telegram or any app. Only the image the user sees leaves the device, by their click.
  const telegramStore = createTelegramStore(prefs);
  let telegramReady = isConfigured(telegramStore.load());
  let telegramBusy = false;
  const tgFetch: FetchLike | null = win === null ? null : (url, init) => win.fetch(url, init);
  const toast = mountToast(doc);
  root.append(toast.el);
  // Every Telegram send (voice, Settings or the dialog) ends in a pop-up, so the result is seen without reading the status line.
  const tgSend = async (blob: Blob, name: string) => {
    const r = tgFetch === null ? { ok: false as const, reason: 'network' as const, detail: 'No connection to Telegram' }
      : await sendPhoto(tgFetch, telegramStore.load(), blob, name);
    toast.show(r.ok ? '✓ Sent to Telegram' : `✗ Not sent: ${r.detail}`, r.ok ? 'ok' : 'bad', r.ok ? 3500 : 6000);
    return r;
  };
  // Excalidraw export: an editable .excalidraw file (open it at excalidraw.com, then Live collaboration for a shared room).
  function exportExcalidrawFile(): void {
    if (!projectReady()) return;
    try {
      const m = session.state();
      const c = m.layout.canvas;
      const size = c.width > 0 && c.height > 0 ? c : screens.stage();
      const width = Math.max(1, Math.round(size.width));
      const height = Math.max(1, Math.round(size.height));
      const ops = m.draw.ink.operations;
      let fillImage: { dataUrl: string } | null = null;
      const fills = ops.filter((o) => o.tool === 'Fill' && o.spans !== undefined && o.spans.length > 0);
      if (fills.length > 0) {
        const layer = doc.createElement('canvas');
        layer.width = width;
        layer.height = height;
        const g = layer.getContext('2d');
        if (g !== null) {
          for (const f of fills) paintSpans(g, f.spans ?? [], f.colour);
          fillImage = { dataUrl: layer.toDataURL('image/png') };
        }
      }
      const result = exportExcalidraw(ops, { width, height, now: Date.now(), fillImage });
      if (result.elementCount === 0) { toast.show('Nothing to export yet', 'bad', 4000); return; }
      const url = URL.createObjectURL(new Blob([result.json], { type: EXCALIDRAW_MIME }));
      const a = doc.createElement('a');
      a.href = url;
      a.download = excalidrawFileName(new Date());
      doc.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const note = result.skippedErasers > 0 ? ` (${result.skippedErasers} eraser stroke${result.skippedErasers === 1 ? '' : 's'} not included)` : '';
      projectStatus = `Excalidraw file saved${note}`;
      toast.show(`✓ Excalidraw file saved${note}. Open it at excalidraw.com`, 'ok', 5000);
    } catch {
      toast.show('✗ Could not create the Excalidraw file', 'bad', 6000);
    }
  }
  async function sendToTelegram(): Promise<void> {
    if (hosted) { say('Sending images is unavailable in Excalidraw mode.', 'warn'); return; }
    if (telegramBusy || !projectReady()) return;
    if (!telegramReady) { void sharePanel.open(); return; }
    telegramBusy = true;
    projectStatus = 'Sending to Telegram…';
    toast.show('Sending to Telegram…', 'ok', 8000);
    try {
      const c = session.state().layout.canvas;
      const size = c.width > 0 && c.height > 0 ? c : screens.stage();
      const blob = await renderInkPng(session.state().draw.ink.operations, size, 1);
      const r = await tgSend(blob, pngFileName(new Date()));
      projectStatus = r.ok ? 'Sent to Telegram ✓' : `Telegram: ${r.detail}`;
      say(r.ok ? 'Sent to Telegram.' : `Telegram: ${r.detail}`, r.ok ? 'ok' : 'bad');
    } catch {
      projectStatus = 'Telegram: could not prepare the image';
      toast.show('✗ Not sent: could not prepare the image', 'bad', 6000);
    } finally {
      telegramBusy = false;
    }
  }
  const sharePanel = mountSharePanel(doc, {
    telegram: {
      load: () => telegramStore.load(),
      save: (c) => telegramStore.save(c),
      clear: () => telegramStore.clear(),
      send: tgSend,
      find: (token) => tgFetch === null ? Promise.resolve({ ok: false as const, reason: 'network' as const, detail: 'No connection to Telegram' }) : findChats(tgFetch, token),
    },
    onExcalidraw: () => exportExcalidrawFile(),
    onTelegramChange: () => { telegramReady = isConfigured(telegramStore.load()); },
    getPng: () => {
      const c = session.state().layout.canvas;
      const size = c.width > 0 && c.height > 0 ? c : screens.stage();
      return renderInkPng(session.state().draw.ink.operations, size, 1);
    },
    nav: win?.navigator ?? null,
    win,
    clipboardItem: typeof ClipboardItem === 'undefined' ? undefined : ClipboardItem,
    mac: /Mac|iPhone|iPad/.test(win?.navigator.platform ?? ''),
  });
  root.append(sharePanel.el);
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
    if (hosted) return; // Host owns committed ink; do not restore/save it into another room.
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
  const installProject = (project: ProjectDocument, label: string, preserveCurrent = true): void => {
    // No replacement until the old drawing has a recoverable, validated snapshot.
    if (preserveCurrent) projectStore.recover(projectSnapshot());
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
  const newProject = (): void => {
    if (!projectReady(true)) return;
    const hasDrawing = session.state().draw.ink.operations.length > 0;
    if (hasDrawing && win?.confirm('Start a new blank project? Your current drawing will be available under Restore previous drawing. Only one previous drawing is kept; use Save Project first for a permanent file backup.') !== true) return;
    try {
      const current = projectSnapshot();
      // Repeated New on a blank canvas must not overwrite the previous drawing with an empty recovery.
      installProject({ ...current, draw: { ink: { ...current.draw.ink, operations: [] } } },
        hasDrawing ? 'New project created. Restore previous drawing can recover your last drawing.' : 'New blank project created.', hasDrawing);
      screens.settings.close();
      flushProject();
    } catch (e) { projectFailure(e); }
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
    say(enabled ? 'Mirror symmetry enabled' : 'Mirror symmetry disabled');
  };
  let wordsMode = hosted || wordsChosen || (restoredProject !== null && initial === null);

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
    if (hosted && !hostEventAllowed(e, session.state())) { say('This tool is not supported in Excalidraw mode.', 'warn'); return; }
    if (e.type === 'command' || e.type === 'spoken') {
      // A voice commit/cancel ends any drift now (150 ms ease) and a new one needs a fresh hold.
      driftHushUntilMs = now() + 500;
      pipeline.setDriftSuppressed?.(true);
    }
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
    host?.observe(prevOps, m.draw.ink.operations, m.layout.canvas);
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
  let lastFaceFoundMs: number | null = null;
  /** Drift is held off until this time after a spoken or sound command (v11 A3). */
  let driftHushUntilMs = 0;
  let lastDriftTool = '';
  // On-screen guide (owner 2026-12-01): on by default, remembered locally (one flag, nothing else).
  const GUIDE_KEY = 'vj-guide';
  let guideOn = (() => { try { return prefs?.getItem(GUIDE_KEY) !== '0'; } catch { return true; } })();
  let fullGuideOpen = false;
  let guideRelevantKey = '';
  let guideChangedAt = 0;
  const SETTINGS_VOICE_ITEMS: Readonly<Record<string, SettingsItem>> = {
    'set-guide-reset': 'guide-reset', 'set-teach': 'teach', 'set-speaker': 'speaker', 'set-threshold': 'threshold',
    'set-invert': 'invert', 'set-assist': 'assist', 'set-suggest': 'suggest', 'set-grid': 'grid',
    'set-sensitivity': 'sensitivity', 'set-eyeswap': 'eyeswap', 'set-recal': 'recal', 'set-delete': 'delete',
    'set-save': 'save',
  };
  /** Voice for the settings window. Returns true when the phrase was a settings phrase (handled or deliberately ignored). */
  const handleSettingsVoice = (kind: string): boolean => {
    if (kind !== 'settings-open' && kind !== 'settings-close' && kind !== 'settings-down' && kind !== 'settings-up'
      && kind !== 'threshold-up' && kind !== 'threshold-down'
      && !(settingsOpen && (kind === 'place' || kind === 'modal-select'))
      && !(kind in SETTINGS_VOICE_ITEMS)) return false;
    const outcome = (text: string, tone: 'ok' | 'info' = 'ok'): void => {
      if (heardList[0] !== undefined) heardList[0] = { ...heardList[0], outcome: { text, tone } };
    };
    const m = session.state();
    if (kind === 'settings-open') {
      if (m.screen !== 'Voice Studio' || (m.availability !== 'live' && m.availability !== 'Rest')) return true;
      screens.settings.open();
      outcome('settings opened');
    } else if (!settingsOpen) {
      // Item names only act while the window is open, so ordinary speech cannot flip a setting.
      return true;
    } else if (kind === 'settings-close') {
      screens.settings.close();
      outcome('settings closed');
    } else if (kind === 'settings-down' || kind === 'settings-up') {
      screens.settings.scrollBy(kind === 'settings-down' ? 220 : -220);
      outcome(kind === 'settings-down' ? 'scrolled down' : 'scrolled up');
    } else if (kind === 'place' || kind === 'modal-select') {
      outcome(screens.settings.activateFocused() ? 'selected' : 'item unavailable', 'info');
    } else if (kind === 'threshold-up' || kind === 'threshold-down') {
      const next = stepSpeakerMargin(kind === 'threshold-up' ? 0.05 : -0.05);
      outcome(`threshold ×${next.toFixed(2)}`);
    } else {
      const item = SETTINGS_VOICE_ITEMS[kind]!;
      outcome(screens.settings.activate(item) ? 'selected setting' : 'item unavailable', 'info');
    }
    return true;
  };
  const stepModalFocus = (dir: 'left' | 'right' | 'up' | 'down'): void => {
    const dx: -1 | 0 | 1 = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
    const dy: -1 | 0 | 1 = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
    modalDwell = null;
    if (settingsOpen) screens.settings.moveFocus(dx, dy);
    else if (teachOpen) screens.teach?.moveFocus(dx, dy);
  };
  /** Head navigation for Settings and Teach modals (replaces scroll-by-nod, v9 section B & C). */
  const modalHeadNavTick = (s: HeadSample): void => {
    if ((!settingsOpen && !teachOpen) || !s.faceFound || eyeCheck.running) {
      headNavDir = null;
      headNavNextMs = 0;
      headNavSinceMs = null;
      return;
    }
    if (eyeState.closure !== null) return;
    const dxDeg = (invertX ? -1 : 1) * (s.yawDeg - neutralPose.yawDeg);
    const dyDeg = s.pitchDeg - neutralPose.pitchDeg;
    if (Math.abs(dxDeg) <= HEAD_NAV_DEAD_ZONE_DEG && Math.abs(dyDeg) <= HEAD_NAV_DEAD_ZONE_DEG) {
      headNavDir = null;
      headNavNextMs = 0;
      headNavSinceMs = null;
      return;
    }
    const dir: 'left' | 'right' | 'up' | 'down' = Math.abs(dxDeg) >= Math.abs(dyDeg)
      ? (dxDeg > 0 ? 'right' : 'left')
      : (dyDeg > 0 ? 'up' : 'down');
    if (dir !== headNavDir) {
      // A new direction starts a hold; the first step waits NAV_FIRST_STEP_MS so a passing glance moves nothing.
      headNavDir = dir;
      headNavSinceMs = s.tMs;
      headNavNextMs = 0;
    } else if (headNavSinceMs !== null) {
      if (s.tMs - headNavSinceMs >= NAV_FIRST_STEP_MS) {
        headNavSinceMs = null;
        headNavNextMs = s.tMs + HEAD_REPEAT_MS;
        stepModalFocus(dir);
      }
    } else if (s.tMs >= headNavNextMs) {
      headNavNextMs = s.tMs + HEAD_REPEAT_MS;
      stepModalFocus(dir);
    }
  };
  const setGuide = (on: boolean): void => {
    guideOn = on;
    fullGuideOpen = on && onboardingComplete();
    guideRelevantKey = '';
    guideChangedAt = now();
    try { prefs?.setItem(GUIDE_KEY, on ? '1' : '0'); } catch { /* storage unavailable: this page only */ }
    noteEyes(on ? 'Guide enabled' : 'Guide hidden');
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
      host?.cursor(p.position, p.tMs);
      // Hover uses the same hysteresis as dwell, so the highlighted target is the one that will act (agy v5 #6).
      if (p.position !== null) {
        cursor = p.position;
        const mNow = session.state();
        const pointer = mNow.pointer;
        hovered = confined && pointer.kind !== 'Held' && pointer.kind !== 'Reanchor'
          ? 'canvas'
          : hosted
            ? hostedStickyHit(p.position, mNow.layout, hovered, HOSTED_MAGNET.HOVER_EXIT_PX)
            : stickyHit(p.position, mNow.layout, hovered, HOVER_EXIT_PX);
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
      } else if (ph.kind !== 'Move' && !settingsOpen && !teachOpen && p.raw !== null) {
        // p.raw is null while the face is lost (v11 B): the cursor is frozen and no point is added.
        dispatch({ type: 'stroke-point', point: p.position, boundaryContact, tMs: p.tMs });
      }
    },
    faceState: (state) => {
      face = state;
      hostedFaceOkSinceMs = state === 'ok' ? (hostedFaceOkSinceMs ?? now()) : null;
      // Words-only entry: measure the head centre as soon as the face is tracked (no stored profile pose).
      // In hosted mode, defer auto-centre to frame() until the room dialog settles and face === 'ok' is stable.
      if (!hosted && autoCentre && state === 'ok' && session.state().screen === 'Voice Studio'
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
      dispatch({ type: 'availability', state: want, tag: tagNow(0), tMs: mono(), ...(lastFaceFoundMs === null ? {} : { lastFaceMs: lastFaceFoundMs }) });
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
      const penDownNow = m.penDown != null || ph.kind === 'Preview';
      const projectHost = (pt: Point, l: LayoutSnapshot): { position: Point; targetId: TargetId | null } => {
        const position = hostedMagnetSnap(pt, l, CONSTANTS.head.MAGNET_PX, penDownNow, CONTROL_PULL_PX, CONTROL_LOCK_PX);
        return { position, targetId: hostedHitTest(position, l) };
      };
      const c = layout.canvas;
      const aimInCanvas = hosted
        ? hostedHitTest(aim, layout) === 'canvas'
        : aim.x >= c.x && aim.y >= c.y && aim.x <= c.x + c.width && aim.y <= c.y + c.height;
      // In hosted skin mode, canvas fills the viewport underneath floating islands, so confine only while pen is down.
      const drawing = m.screen === 'Voice Studio' && ph.kind !== 'Move' && ph.tool !== 'EraseShape' && ph.tool !== 'Fill'
        && !settingsOpen && !teachOpen && m.overlay.kind === 'None' && m.availability !== 'Rest' && m.availability !== 'stopped'
        && (!hosted || penDownNow)
        && !(m.penDown != null && !aimInCanvas);
      const wasConfined = confined;
      if (!drawing) { confined = false; boundaryContact = false; }
      if (!drawing || m.pointer.kind === 'Held' || m.pointer.kind === 'Reanchor') {
        if (wasConfined && !confined) pipeline.setFineMode?.(false);
        return hosted ? projectHost(aim, layout) : projectNormally(aim, layout);
      }
      const result = confineToCanvas(aim, layout.canvas, confined);
      boundaryContact = result.active && (result.position.x !== aim.x || result.position.y !== aim.y);
      confined = result.active;
      if (confined !== wasConfined) pipeline.setFineMode?.(confined, result.position);
      if (confined) return { position: result.position, targetId: 'canvas' };
      return hosted ? projectHost(aim, layout) : projectNormally(aim, layout);
    },
  });
  pipeline.setProfile(initial);
  const setInvertX = (next: boolean, showNote = true): void => {
    invertX = next;
    try { prefs?.setItem(INVERT_X_KEY, next ? '1' : '0'); } catch { /* storage unavailable */ }
    pipeline.setInvertX?.(next);
    if (showNote) noteEyes(next ? 'Horizontal invert enabled' : 'Horizontal invert disabled');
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
      say('Turn head RIGHT for ~1.5 s…', 'info');
      return;
    }
    const { tag, pose, samples } = centre;
    centre = null;
    if (shouldFlipInvertX(pose, samples, invertX, CONSTANTS.head.YAW_RANGE_DEG, screens.stage().width)) {
      setInvertX(!invertX, false);
    }
    centred = true;
    say('Recentered.', 'ok');
    dispatch({ type: 'centre-result', tag, result: { ok: true, value: pose }, tMs: mono() });
  };

  /**
   * A centring that ran over (no face frames arrived, or its deadline timer was cancelled by a context change,
   * review v6 #5) is finished here so the target never stays on screen and Recenter is not blocked.
   */
  const finishCentreIfOverdue = (t: number): void => {
    if (centre === null || t < centre.untilMs + 1500) return;
    const c = centre;
    centre = null;
    if (c.phase === 'right') {
      centred = true;
      say('Recentered.', 'ok');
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
    const inModal = settingsOpen || teachOpen;
    // Both eyes closing: the lock bar (disabled while a modal is open, and disabled in hosted mode where Lock = double blink).
    if (!inModal && !hosted) {
      const lp = lockProgress(eyeState, lockEyeParams());
      if (lp !== null && lp >= 0.15 && m.availability === 'live') {
        return { side: 'right', progress: lp, done: false, action: m.pointer.kind === 'Held' ? 'unlock' : 'lock' };
      }
    }
    const p = winkProgress(eyeState, EYE_PARAMS);
    if (p === null || p.progress < 0.1) return null;
    const role = eyeRole(p.side, activeEye().profile);
    if (role === null || (role === 'back' && !inModal && (m.availability === 'Rest' || m.pointer.kind === 'Held'))) return null;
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
      noteEyes('Eye check: face not seen long enough — keep cursor still on a button to select; say “eye check” to retry.', 6000);
      return;
    }
    eyeCheckFailed = false;
    eyeProfile = summary.profile;
    try { prefs?.setItem(EYE_KEY, JSON.stringify(eyeProfile)); } catch { /* storage unavailable */ }
    noteEyes(summary.text, 8000);
  };
  /**
   * Lock counts strictly from BOTH eyes closed. The vision detector starts its timer at the first eye to close when the
   * second follows within CLOSE_STAGGER_MS; the extra time it backdates is added to the hold here, so the toggle fires
   * only after LOCK_TOGGLE_MS of both-eye closure (the Settings blink measures from the same moment).
   */
  const lockEyeParams = (): EyeGestureParams => {
    if (hosted) return { ...EYE_PARAMS, longCloseHoldMs: Infinity };
    const bothMs = eyeState.closure?.bothMs;
    if (bothMs === undefined) return EYE_PARAMS;
    const since = doubleBlink.closedSinceMs;
    const backdated = since === null ? CLOSE_STAGGER_MS : Math.min(CLOSE_STAGGER_MS, Math.max(0, since - bothMs));
    return backdated === 0 ? EYE_PARAMS : { ...EYE_PARAMS, longCloseHoldMs: LOCK_TOGGLE_MS + backdated };
  };
  const toggleEyeLock = (latched: Point | null, onsetMs: MonoMs, source: 'double-blink' | 'long-close'): void => {
    const m = session.state();
    const held = m.pointer.kind === 'Held';
    holdDone = { side: 'right', untilMs: now() + 900, action: held ? 'unlock' : 'lock' };
    // The eyes are closed: a short tone tells the user the hold is done (owner 2026-12-01).
    beep(held ? 520 : 780);
    const prefix = source === 'double-blink' ? '✓ Double blink' : '✓ Both eyes closed';
    noteEyes(held ? `${prefix} → unlock cursor` : `${prefix} → lock cursor`);
    const kind = held ? 'release' as const : 'hold' as const;
    const text = source === 'double-blink' ? '(double blink)' : '(both eyes closed)';
    const parse = { ok: true as const, intent: { kind }, text };
    heardList = [{ text, parse }, ...heardList].slice(0, 5);
    dispatch({ type: 'spoken', value: { text, parse, latchedPosition: latched, onsetMs }, tMs: mono() });
  };
  const onEyes = (s: HeadSample): void => {
    if (!eyesWanted) return;
    if (eyeCheck.running) {
      // During the check the meter shows raw scores so the user sees each closure being picked up.
      eyeLive = s.eyes === undefined || !s.faceFound ? null : normaliseEyes(s.eyes, null, activeEye().swap);
      eyeCheck.push(now(), s.eyes);
      return;
    }
    const eye = activeEye();
    const eyes = s.eyes === undefined ? undefined : normaliseEyes(s.eyes, eye.profile, eye.swap);
    eyeLive = eyes === undefined || !s.faceFound ? null : { left: eyes.left, right: eyes.right };
    if (eyes !== undefined && !teachOpen) {
      const usable = s.faceFound && Math.abs(s.yawDeg - neutralPose.yawDeg) <= 25
        && Math.abs(s.pitchDeg - neutralPose.pitchDeg) <= 25 && s.jawOpen <= 0.35 && (eyes.smile ?? 0) <= 0.6;
      const sm = session.state();
      if (hosted) {
        const hb = stepHostedMultiBlink(hostedBlink, { tMs: s.tMs, left: eyes.left, right: eyes.right, usable }, DOUBLE_BLINK_PARAMS);
        hostedBlink = hb.state;
        if (hb.fired === 'triple' && sm.screen === 'Voice Studio' && (sm.availability === 'live' || sm.availability === 'Rest')) {
          eyeState = { ...eyeState, closure: null };
          dispatch({ type: 'completion-hold', source: 'eye', onsetMs: null, tMs: s.tMs });
          if (settingsOpen) screens.settings.close();
          else { screens.settings.open(); noteEyes('✓ Triple blink → opened Settings', 3000); }
          return;
        }
        if (hb.fired === 'double' && sm.screen === 'Voice Studio' && sm.availability === 'live' && !settingsOpen) {
          eyeState = { ...eyeState, closure: null };
          dispatch({ type: 'completion-hold', source: 'eye', onsetMs: null, tMs: s.tMs });
          const latched = positionAt(cursorHistory, (s.tMs - CONSTANTS.fusion.LATCH_LEAD_MS) as MonoMs) ?? cursor;
          toggleEyeLock(latched, s.tMs, 'double-blink');
          return;
        }
      } else {
        const db = stepDoubleBlink(doubleBlink, { tMs: s.tMs, left: eyes.left, right: eyes.right, usable }, DOUBLE_BLINK_PARAMS);
        doubleBlink = db.state;
        if (db.fired && sm.screen === 'Voice Studio' && (sm.availability === 'live' || sm.availability === 'Rest')) {
          if (settingsOpen) screens.settings.close();
          else { screens.settings.open(); noteEyes('✓ Double blink → opened Settings', 3000); }
          return;
        }
      }
    }
    const wasClosed = eyeState.closure !== null;
    const r = stepEyes(eyeState, eyes === undefined ? s : { ...s, eyes }, lockEyeParams(), neutralPose);
    eyeState = r.state;
    if (eyeState.closure !== null) pipeline.setDriftSuppressed?.(true); // click onset: ease drift out now
    const inModal = settingsOpen || teachOpen;
    if (inModal) {
      const g = r.gesture;
      const m = session.state();
      if (g === null || g.kind !== 'wink' || m.screen !== 'Voice Studio' || (m.availability !== 'live' && m.availability !== 'Rest')) return;
      const role = eyeRole(g.side, activeEye().profile);
      if (role === null) return;
      if (role === 'click') {
        holdDone = { side: g.side, untilMs: now() + 400, action: 'click' };
        if (settingsOpen) screens.settings.activateFocused();
        else if (teachOpen) screens.teach?.activateFocused();
      } else {
        holdDone = { side: g.side, untilMs: now() + 400, action: 'back' };
        if (settingsOpen) screens.settings.close();
        else if (teachOpen) {
          if (teachCmd !== null) cancelTeachRecording();
          else if (teachGuideOpen) dismissTeachGuide();
          else { teachOpen = false; cancelTeachRecording(); }
        }
      }
      return;
    }
    // The layout a hold began on (review 7162930 #1): if the panel opened/closed meanwhile, the latched point means
    // something else now, so that click is dropped.
    if (!wasClosed && eyeState.closure !== null) holdLayoutRev = session.state().layout.revision;
    const wink = winkProgress(eyeState, EYE_PARAMS);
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
      noteEyes('Screen changed — hold eye closed again.');
      return;
    }
    const latched = positionAt(cursorHistory, onsetMs - CONSTANTS.fusion.LATCH_LEAD_MS);
    if (g.kind === 'wink') {
      const role = eyeRole(g.side, activeEye().profile);
      if (role === null) return;
      if (role === 'back') {
        if (m.availability === 'Rest') return;
        if (hosted && hostedChrome !== null && hostedChrome.modalTargets.length > 0) {
          holdDone = { side: g.side, untilMs: now() + 400, action: 'back' };
          noteEyes('✓ Left eye hold → close Share dialog');
          host?.hostClick(HOST_MODAL_CLOSE);
          return;
        }
        holdDone = { side: g.side, untilMs: now() + 400, action: 'back' };
        const what = m.overlay.kind === 'Shapes' ? 'close shapes panel'
          : m.draw.phase.kind !== 'Move' ? 'cancel draft' : 'undo';
        noteEyes(`✓ Left eye hold → ${what}`);
        const intentKind = m.draw.phase.kind !== 'Move' || m.overlay.kind !== 'None' ? 'cancel' as const : 'undo' as const;
        const text = '(left eye hold)';
        heardList = [{ text, parse: { ok: true as const, intent: { kind: intentKind }, text } }, ...heardList].slice(0, 5);
        dispatch({ type: 'native-action', action: { kind: 'back', onsetMs }, tMs: mono() });
        return;
      }
      holdDone = { side: g.side, untilMs: now() + 400, action: 'click' };
      const side = g.side === 'left' ? 'left' : 'right';
      actAt(latched, onsetMs, `(${side} eye hold)`, `✓ ${side === 'left' ? 'Left' : 'Right'} eye hold`);
      return;
    }
    if (hosted) return;
    toggleEyeLock(latched, onsetMs, 'long-close');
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
      ? 'canvas'
      : hosted
        ? hostedStickyHit(latched, m.layout, prev, HOSTED_MAGNET.HOVER_EXIT_PX)
        : stickyHit(latched, m.layout, prev, HOVER_EXIT_PX);
    // A wink must never stop the camera: Stop needs a deliberate click or voice.
    if (target === CONTROL.stop) { noteEyes('“Stop” is mouse-only.'); return; }
    if (m.availability === 'Rest' && target !== CONTROL.pause && target !== CONTROL.help && target !== HOSTED_CONTROL.settings) return;
    if (target === CONTROL.help) { toggleGuide(); countGuideClick(); return; }
    if (target === HOSTED_CONTROL.settings) {
      if (settingsOpen) screens.settings.close(); else screens.settings.open();
      countGuideClick();
      return;
    }
    if (hosted && target !== null && isHostClickTarget(target)) {
      noteEyes(`${note} → ${controlName(target)}`);
      host?.hostClick(target);
      countGuideClick();
      return;
    }
    if (hosted && target === null) return;
    if (latched !== null && target !== null && target !== 'canvas') {
      noteEyes(`${note} → ${controlName(target)}`);
      // Act at the latched point when the session resolves the same target there (Lock keeps that exact point),
      // otherwise at the target's centre so the session's own hit test resolves the highlighted target.
      const r = m.layout.targets.find((x) => x.id === target);
      const resolved = hosted ? hostedHitTest(latched, m.layout) : hitTest(latched, m.layout);
      const position = r === undefined || resolved === target ? latched : centreOf(r.rect);
      const beforeCentre = centre;
      dispatch({ type: 'native-action', action: { kind: 'place', position, onsetMs }, tMs: mono() });
      countSuccessfulClick(m, beforeCentre !== centre);
      return;
    }
    noteEyes(`${note} → click`);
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
    if (id === HOSTED_CONTROL.settings) return 'Settings';
    if (id === HOSTED_CONTROL.share) return 'Share (Excalidraw)';
    if (id.startsWith(HOST_MODAL_PREFIX)) {
      return hostedChrome?.modalTargets.find((t) => t.id === id)?.label ?? 'Share dialog';
    }
    const dock = parseDockTarget(id);
    if (dock !== null) return 'colour' in dock ? `color ${COLOUR_LABEL[dock.colour] ?? dock.colour}` : `width ${dock.widthPx} px`;
    return controlFaces(session.state(), true, guideOn, voiceLang).get(id)?.label ?? id;
  };

  // ---- dwell selection (debate v5): for users whose eye check shows no wink, or ?dwell=1 ----
  // Hold the cursor on a target: 1000 ms on a button (1500 ms on Undo/Cancel, Export, Pause, Lock), 1200 ms within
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
    if (settingsOpen || teachOpen) {
      dwell = null;
      releaseDwell();
      if (!dwellOn() || eyeCheck.running || m.screen !== 'Voice Studio' || (m.availability !== 'live' && m.availability !== 'Rest')) {
        modalDwell = null;
        return null;
      }
      const target = settingsOpen ? screens.settings.focusedTarget() : { item: null, center: screens.teach?.focusedCenter() ?? null, isThreshold: false };
      if (target.center === null) { modalDwell = null; return null; }
      const key = settingsOpen ? (target.item ?? 'none') : `${Math.round(target.center.x)},${Math.round(target.center.y)}`;
      if (modalDwell === null || modalDwell.key !== key) modalDwell = { key, startMs: t, fired: false };
      if (modalDwell.fired) return null;
      const elapsed = t - modalDwell.startMs;
      if (elapsed >= DWELL_MS) {
        modalDwell.fired = true;
        if (settingsOpen) screens.settings.activateFocused();
        else if (teachOpen) screens.teach?.activateFocused();
        return null;
      }
      if (elapsed < DWELL_GRACE_MS) return null;
      return { point: target.center, progress: (elapsed - DWELL_GRACE_MS) / (DWELL_MS - DWELL_GRACE_MS) };
    }
    modalDwell = null;
    if (!dwellOn() || m.screen !== 'Voice Studio' || m.penDown != null) { dwell = null; releaseDwell(); return null; }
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
    // long closure, "hold"/"release", F9 or the mouse.
    if (target === CONTROL.lock || m.pointer.kind === 'Held') target = null;
    if (target === null) { dwell = null; releaseDwell(); return null; }
    const moved = target === 'canvas' && dwell !== null && Math.hypot(cursor.x - dwell.anchor.x, cursor.y - dwell.anchor.y) > DWELL_CANVAS_PX;
    // Rest → Resume is the same target: the cursor must leave and come back, or the pause would end by itself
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
      actAt(at, onset as MonoMs, '(dwell click)', '✓ Dwell click', target);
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
    lastHeadSample = f.sample;
    if (f.sample.faceFound) lastFaceFoundMs = f.sample.tMs;
    pipeline.pushFace(f);
    controller.pushFace(f);
    onFaceForCentre(f.sample);
    onEyes(f.sample);
    modalHeadNavTick(f.sample);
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
  // v11 C: key D toggles a one-line angle readout (yaw/pitch, normalised offset, face, drift) to learn where the face is lost.
  let debugOn = false;
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'd' && e.key !== 'D') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    debugOn = !debugOn;
  });
  let lastHeadSample: HeadSample | null = null;
  const debugLine = (): string | null => {
    if (!debugOn) return null;
    const s = lastHeadSample;
    const d = pipeline.driftView?.();
    const f = (n: number): string => (Number.isFinite(n) ? n.toFixed(1) : '–');
    const rel = s === null ? null : { yaw: s.yawDeg - neutralPose.yawDeg, pitch: s.pitchDeg - neutralPose.pitchDeg };
    const state = d === undefined ? 'n/a' : d.active ? `drift ${d.dirX > 0 ? '→' : d.dirX < 0 ? '←' : ''}${d.dirY > 0 ? '↓' : d.dirY < 0 ? '↑' : ''} ${(d.level * 100).toFixed(0)}%` : 'idle';
    return `yaw ${rel === null ? '–' : f(rel.yaw)}° pitch ${rel === null ? '–' : f(rel.pitch)}° · offset ${d === undefined ? '–' : `${d.offsetX.toFixed(2)}, ${d.offsetY.toFixed(2)}`} · face ${s?.faceFound === true ? 'found' : 'LOST'} (${face}) · ${state}`;
  };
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
    if (!voiceEnabled || !wordsWanted || spoken !== null || spokenLoading) return;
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
      const modelRel = voskModelUrl(targetLang).replace(/^\//, '');
      const modelUrl = hosted ? new URL(modelRel, doc.baseURI).toString() : voskModelUrl(targetLang);
      const voskOpts = hosted
        ? { scriptUrl: new URL('vendor/vosk/vosk.js', doc.baseURI).toString(), lang: targetLang }
        : undefined;
      const engine = await createVoskEngine(doc, voiceGrammarFor(targetLang), 16000, modelUrl, voskOpts);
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
          listening = null;
          if (value.gated !== undefined) {
            if (teachOpen) return;
            heardList = [{ text: value.text, parse: value.parse, gated: value.gated }, ...heardList].slice(0, 5);
            asrLog.push({ atMs: Math.round(now()), onsetMs: Math.round(value.onsetMs), heard: value.text, gated: value.gated });
            if (value.gated === 'not-enough-voice') say('Not enough voice to recognize — speak more clearly', 'warn');
            return;
          }
          // Owner 2026-12-04: a key word ("settings", "click", "okay") in what was heard decides, read for what fits now.
          {
            const rescued = rescueCommand(value.parse, targetLang, { settingsOpen });
            if (rescued !== null) value = { ...value, parse: rescued };
          }
          // v10 B.4: show what the recogniser heard for ~1.5 s, in drawing mode and inside Teach alike.
          if (value.text.trim() !== '' && value.text !== '[unk]') {
            noteHeard(value.matchedBy === 'dtw' ? `Heard: ${value.text} (your voice)` : `Heard: ${value.text}`);
          }
          if (teachOpen) {
            if (teachCmd !== null || !value.parse.ok) return;
            const kind = value.parse.intent.kind;
            if (kind === 'teach-start') startTeachAll();
            else if (kind === 'place' || kind === 'modal-select') screens.teach?.activateFocused();
            else if (kind === 'cancel') {
              if (teachGuideOpen) dismissTeachGuide();
              else { teachOpen = false; cancelTeachRecording(); }
            } else if (kind === 'settings-close') {
              teachOpen = false;
              teachGuideOpen = false;
              cancelTeachRecording();
            } else if (kind === 'threshold-up' || kind === 'threshold-down') {
              stepSpeakerMargin(kind === 'threshold-up' ? 0.05 : -0.05);
            } else if (kind === 'set-speaker') toggleSpeakerOnly();
            else if (kind === 'set-delete') deleteAllVoiceTeach();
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
            heardList[0] = { ...heardList[0]!, outcome: { text: on ? 'guide enabled' : 'guide hidden', tone: 'ok' } };
            setGuide(on);
            return;
          }
          if (value.parse.ok && (value.parse.intent.kind === 'symmetry-on' || value.parse.intent.kind === 'symmetry-off')) {
            const on = value.parse.intent.kind === 'symmetry-on';
            heardList[0] = { ...heardList[0]!, outcome: { text: on ? 'symmetry enabled' : 'symmetry disabled', tone: 'ok' } };
            setSymmetry(on);
            return;
          }
          if (value.parse.ok && value.parse.intent.kind === 'eye-check' && session.state().availability !== 'Rest') {
            heardList[0] = { ...heardList[0]!, outcome: { text: 'starting eye check', tone: 'ok' } };
            startEyeCheck();
            return;
          }
          if (value.parse.ok && value.parse.intent.kind === 'send-telegram') {
            // Voice send (owner 2026-12-04): a fetch needs no click. Result shows in the project status line.
            const m = session.state();
            const ok = telegramReady && !telegramBusy && m.screen === 'Voice Studio' && m.availability !== 'Rest' && m.draw.phase.kind === 'Move'
              && m.draw.ink.operations.length > 0;
            const why = !telegramReady ? 'Telegram not set up (Settings → Send drawing…)'
              : m.draw.ink.operations.length === 0 ? 'nothing drawn yet'
                : m.draw.phase.kind !== 'Move' ? 'finish or cancel the shape first' : 'sending to Telegram…';
            heardList[0] = { ...heardList[0]!, outcome: { text: ok ? 'sending to Telegram…' : why, tone: ok ? 'ok' : 'info' } };
            if (ok) void sendToTelegram();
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
      spoken.setEnabled(session.state().inputMode === 'Voice' && teachCmd === null);
      if (wordsMode) { try { prefs?.setItem(WORDS_KEY, '1'); } catch { /* storage unavailable: this page only */ } }
      say(
        targetLang === 'en'
          ? 'Voice commands on: say “square four centimeters”, “color red”, “undo”…'
          : 'Vietnamese voice commands on: say “hình vuông bốn phân”, “màu đỏ”, “hoàn tác”…',
        'ok',
      );
    } catch {
      if (loadSeq === spokenLoadSeq) {
        // Keep a working Vietnamese Words-mode preference when an English model load fails.
        if (targetLang === 'vi') {
          try { prefs?.removeItem(WORDS_KEY); } catch { /* storage unavailable */ }
          say('Could not load the Vietnamese speech model. Reload to retry, or open with ?words=0 for sound commands.', 'warn');
        } else {
          say('Could not load the English speech model. Reload to retry, or run scripts/fetch-vosk.sh.', 'warn');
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
    let micOk = voiceEnabled;
    let camOk = true;
    micSuspended = false;
    resumeSuspendedMic = null;
    const micStarted = !voiceEnabled ? Promise.resolve() : mic.start(
      (b) => {
        pipeline.pushAudio(b);
        controller.pushAudio(b);
        if (teachOpen && teachCmd !== null) {
          teachSegmenter.push(b.pcm, now());
        }
        if (spoken !== null) {
          // ASR runs while drawing live in Voice mode or navigating Teach voice (paused only while recording a phrase).
          const m = session.state();
          // A face flicker ('locked', ~120 ms) keeps the recogniser running so a sentence is not cut (agy v4 flows #8).
          // In Rest it keeps listening for "resume" only (the session ignores everything else then, debate v5).
          const wantOn = teachCmd === null && m.inputMode === 'Voice' && m.screen === 'Voice Studio'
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
      {
        generation: tag.generation,
        onClock: (p) => pipeline.observeClock(p),
        ...(hosted ? {
          resumeTimeoutMs: 1200,
          onAudioSuspended: (resume: () => Promise<boolean>) => {
            micSuspended = true;
            resumeSuspendedMic = resume;
            micOk = false;
            micLive = false;
            say('Voice paused: AudioContext suspended without a click — click the overlay to enable mic (camera & eyes live).', 'warn');
          },
        } : {}),
      },
    );
    const camStarted = camera.start(onFace, (err) => {
      if (err.reason === 'stalled') return;
      camOk = false; cameraLive = false;
      errors.push(`${DEVICE_NAME.camera}: ${REASON_TEXT[err.reason]}`);
    }, { generation: tag.generation, demoEyes: (eyes) => {
      const eye = activeEye();
      return normaliseEyes(eyes, eyeCheck.running ? null : eye.profile, eye.swap);
    } });
    if (hosted) {
      // In hosted mode, camera/eyes must never wait on mic/AudioContext autoplay resolution.
      await camStarted;
      cameraLive = camOk;
      if (camOk) {
        dispatch({ type: 'media-result', tag, result: { ok: true, value: 'started' }, tMs: mono() });
        void micStarted.then(() => {
          if (tag.generation !== session.state().generation || session.state().availability === 'stopped') return;
          micLive = micOk && !micSuspended;
          if (micLive && (wordsMode || initial === null)) void ensureSpoken();
          if (errors.length > 0 && !micSuspended) say(`${errors.join('. ')}. Camera & eyes stay live.`, 'warn');
          deviceError = errors.length > 0 ? errors.join('. ') : null;
        });
        return;
      }
      await micStarted;
      micLive = micOk && !micSuspended;
      if (micLive && (wordsMode || initial === null)) void ensureSpoken();
      if (errors.length > 0) say(`${errors.join('. ')}. The controls stay usable.`, 'bad');
      deviceError = errors.length > 0 ? errors.join('. ') : null;
      if (!micOk && !camOk) {
        dispatch({ type: 'media-result', tag, result: { ok: false, error: { device: 'microphone', reason: 'failed' } }, tMs: mono() });
        return;
      }
      dispatch({ type: 'media-result', tag, result: { ok: true, value: 'started' }, tMs: mono() });
      return;
    }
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
  /** Committed ink on a white background as a PNG (shared by Export PNG and Send drawing). */
  async function renderInkPng(operations: readonly DrawOperation[], bounds: { readonly width: number; readonly height: number }, scale: number): Promise<Blob> {
    const { width, height } = bounds;
    const layer = doc.createElement('canvas');
    layer.width = Math.max(1, Math.round(width * scale));
    layer.height = Math.max(1, Math.round(height * scale));
    const g = layer.getContext('2d');
    const out = doc.createElement('canvas');
    out.width = layer.width;
    out.height = layer.height;
    const o = out.getContext('2d');
    if (g === null || o === null) throw new Error('no-2d');
    renderOperations(g, { operations }, width, height, scale);
    o.fillStyle = '#FFFFFF';
    o.fillRect(0, 0, out.width, out.height);
    o.drawImage(layer, 0, 0);
    return exportCanvasPng(out);
  }

  async function exportInk(e: Extract<AppEffect, { type: 'export-ink' }>): Promise<void> {
    try {
      const blob = await renderInkPng(e.operations, e.bounds, e.scale);
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = pngFileName(new Date());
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
        say('Look straight at the center of the screen for 1 s…', 'info');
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
          say('Could not fill region right now.', 'bad');
        }
        break;
      }
      case 'voice-feedback':
        say(fx.text, fx.tone);
        if (fx.text.startsWith('Auto-corrected to ')) correctionNotice = { text: fx.text, tone: fx.tone, untilMs: now() + GUIDES.correctionNoticeMs };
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
    if (id === HOSTED_CONTROL.settings) {
      if (settingsOpen) screens.settings.close(); else screens.settings.open();
      return;
    }
    const dock = parseDockTarget(id);
    if (dock !== null) {
      action = 'colour' in dock ? { kind: 'select-colour', colour: dock.colour } : { kind: 'select-width', widthPx: dock.widthPx };
      dispatch({ type: 'native-action', action, tMs: mono() });
      return;
    }
    const ph = m.draw.phase;
    // A click on a tool while its own draft is open turns it off (back to Move), like the old Line toggle.
    const toolAction = (tool: 'Line' | 'Circle' | 'Rect' | 'Free' | 'Fill' | 'EraseShape' | 'ErasePen' | 'Edit'): UiAction =>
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
      case CONTROL.edit: action = toolAction('Edit'); break;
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
  const syncHostedLayout = (vp: { width: number; height: number }, chrome: HostChromeState | null): void => {
    const m = session.state();
    const next = hostedCoverLayout(vp, PALETTE, chrome, m.layout.revision + 1, m.layout.previewSnap);
    hostedPanels = next.panels;
    if (!sameGeometry(next.layout, m.layout)) dispatch({ type: 'layout-changed', layout: next.layout, tMs: mono() });
  };
  if (hosted) {
    onHostChromeUpdated = (chrome) => syncHostedLayout(chrome.viewport, chrome);
    onHostControlClick = (id) => onControl(id, true);
  }
  const onResize = (): void => {
    const m = session.state();
    if (hosted) {
      const vp = hostedChrome?.viewport ?? screens.stage();
      syncHostedLayout(vp, hostedChrome);
      return;
    }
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
  const clickEyeName = (): string => (eyeProfile !== null && eyeProfile.winkLeft && !eyeProfile.winkRight ? 'LEFT eye' : 'RIGHT eye');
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
        label: 'TURN HEAD RIGHT',
      };
    if (listening !== null && t - listening.atMs > LISTEN_SHOW_MS) listening = null;
    const cursorTag: ScreenView['cursorTag'] = m.availability === 'stopped' || m.availability === 'starting' ? null
      : m.faceGraceUntilMs != null ? { text: 'Face lost — turn back to continue', tone: 'warn' }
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
    const backHint = hasEyeBack() ? 'hold LEFT eye or Cancel button' : 'Cancel button';
    const blocked = deviceError !== null ? `Device error: ${deviceError}. Check camera/mic permissions in the address bar.`
      : m.availability === 'stopped' ? 'Click “Start camera and mic” in the middle of the screen.'
      : face === 'waiting' ? 'Face not visible — look toward the camera.'
        : face === 'locked' ? 'Commands paused — turn back toward the screen.'
          : m.availability === 'Rest' && m.restKind === 'manual'
            ? `Resting — aim at “Resume” and hold ${clickEye} (or say “resume”).`
            : face === 'rest' || m.availability === 'Rest' ? 'Resting — look back at the screen to continue.' : null;
    const ph = m.draw.phase;
    const check = eyeCheck.status(t);
    const pending = check !== null
      ? `Eye check ${check.step}/4: ${check.instruction} — ${Math.ceil(check.remainingMs / 1000)} s left`
      : centre?.phase === 'right' ? 'Turn head RIGHT (~1.5 s) to check horizontal direction.'
      : m.pointer.kind === 'Held' ? (hosted
        ? 'Cursor LOCKED — head moves freely. Blink both eyes twice (or say “release”) to unlock.'
        : 'Cursor LOCKED — head moves freely. Close both eyes 1 s (or say “release”) to unlock.')
        : m.pointer.kind === 'Reanchor' ? 'Unlocking — hold head still for a moment to resume from lock point.'
          : m.overlay.kind === 'Shapes' ? `Shapes: point at a tile and hold ${clickEye} (or dwell); say “cancel” to close.`
          : m.penDown != null ? `${m.penDown.tool === 'ErasePen' ? 'Eraser' : m.penDown.tool === 'Curve' ? 'Curve start' : 'Pen'} down in 1 s — aim where to start (${backHint} or leave canvas to cancel).`
          : ph.kind !== 'Preview' ? null
      : ph.tool === 'Free' ? `Pencil drawing: move head to draw. Hold ${clickEye} (or say “done”) to lift; ${backHint} to cancel.`
        : ph.tool === 'ErasePen' ? `Eraser active: move head to erase. Hold ${clickEye} (or say “done”) to lift; ${backHint} to cancel.`
        : ph.tool === 'Edit' ? `Move head to reshape, hold ${clickEye} (or say “click”) to drop the point. ${backHint} to cancel.`
        : ph.tool === 'Curve' && ph.b !== undefined ? `Move head to bend curve, hold ${clickEye} (or say “click”) to finish.`
        : ph.tool === 'Curve' ? `Point at end point and hold ${clickEye} (or say “click”); then choose bend point.`
        : `Move head to second point and hold ${clickEye} (or say “click”). ${backHint} to cancel.`;
    const armedHint = m.penDown != null ? null : ph.kind === 'Armed'
      ? (ph.tool === 'Free' ? `Pencil: point at canvas and hold ${clickEye} to start (1 s pen-down delay).`
        : ph.tool === 'ErasePen' ? `Eraser pen: point at canvas and hold ${clickEye} to start (1 s delay).`
          : ph.tool === 'Edit' ? `Edit: aim near a shape and hold ${clickEye} to grab its nearest point.`
          : ph.tool === 'EraseShape' ? `Erase shape: aim at a shape or a colored area (red outline) and hold ${clickEye}.`
            : ph.tool === 'Fill' ? `Fill: aim inside a closed region and hold ${clickEye} to fill.`
            : `Point to first point on canvas and hold ${clickEye}.`)
      : null;
    const context: GuideContext = {
      hovered, phase: ph, pointer: m.pointer.kind, rest: m.availability === 'Rest',
      shapesOpen: m.overlay.kind === 'Shapes', dwelling: dwellOn(),
    };
    const focused = selectGuideRows(context).focusedRowId;
    // Only semantic changes extend the 20 s request. Eye bars, partial speech, countdowns and transient notes do not.
    const relevantKey = JSON.stringify([hovered, focused, ph.kind, ph.kind === 'Move' ? null : ph.tool,
      ph.kind === 'Preview' && ph.b !== undefined, m.penDown != null, m.pointer.kind, m.availability, m.overlay.kind,
      face, voiceLang, check?.step, centre?.phase, [...done], heardList[0]?.text, heardList[0]?.gated, heardList[0]?.outcome]);
    if (relevantKey !== guideRelevantKey) { guideRelevantKey = relevantKey; guideChangedAt = t; }
    if (fullGuideOpen && t - guideChangedAt >= 20_000) fullGuideOpen = false;
    const presentation = !onboardingComplete() && guideOn ? 'onboarding' as const
      : fullGuideOpen && guideOn ? 'guide' as const : 'status' as const;
    const step = check !== null ? `Eye check ${check.step}/4: ${check.instruction}`
      : centre !== null ? centre.phase === 'right' ? 'Turn head RIGHT for 1.5 s.' : 'Look straight ahead for 1 s to recenter.'
        : blocked !== null ? m.availability === 'Rest' ? 'Select Resume to continue drawing.'
          : deviceError !== null ? 'Check camera and microphone permissions.' : face === 'waiting' || face === 'locked' ? 'Look back at the camera.' : 'Start camera and mic.'
          : m.pointer.kind === 'Held' ? (hosted ? 'Blink both eyes twice to unlock.' : 'Close both eyes 1 s to unlock.')
            : m.pointer.kind === 'Reanchor' ? 'Hold head still to unlock cursor.'
              : m.overlay.kind === 'Shapes' ? 'Pick a shape then click.'
                : m.penDown != null ? 'Aim where to start (1 s pen-down countdown).'
                : ph.kind === 'Armed' ? ph.tool === 'EraseShape' ? 'Aim at a shape to delete and click.' : ph.tool === 'Fill' ? 'Aim inside a region and click to fill.' : 'Click inside canvas to start.'
                  : ph.kind === 'Preview' ? ph.tool === 'Curve' && ph.b === undefined ? 'Click end point; next: bend point.'
                    : ph.tool === 'Free' || ph.tool === 'ErasePen' ? 'Move head to draw / erase; click to lift.' : 'Move head then click to finish.'
                    : 'Point at a tool and click to choose.';
    const wordsCard = wordsHints() ? {
      context, presentation, step, clickEye, eyeBack: hasEyeBack(),
      face: { off: 'Camera off', waiting: 'No face yet', ok: 'Face found', locked: 'Face lost', rest: 'Resting' }[face],
      done, centreProgress: centre?.phase === 'centre' && centreView ? centreView.progress : null, blocked, pending: pending ?? armedHint,
      eyes: eyesWanted && eyeLive !== null ? { ...eyeLive, on: EYE_PARAMS.closedAbove } : null,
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
    const cancelTip = eyeBack ? 'Cancel: hold LEFT eye or Cancel button.' : 'Cancel: Cancel button.';
    const c = dwelling ? 'hold cursor still ~1 s' : `hold ${clickEye} closed until bar fills`;
    const say = wordsHints() && spoken !== null;
    if (centre !== null) {
      return centre.phase === 'centre'
        ? { text: 'Recenter (1/2): look straight at the center of the screen for 1 s…' }
        : { text: 'Recenter (2/2): turn your head RIGHT for ~1.5 s to verify direction.' };
    }
    const check = eyeCheck.status(t);
    if (check !== null) return { text: `Eye check (${check.step}/4): ${check.instruction}`, sub: `${Math.ceil(check.remainingMs / 1000)} s remaining` };
    if (face === 'waiting' || face === 'off') return { text: 'Face not visible — sit in front of the camera and look at the screen.', tone: 'warn' };
    if (m.availability === 'Rest') {
      return m.restKind === 'manual'
        ? { text: `Resting. Aim at “Resume” (top right) and ${c}.`, sub: say ? 'Or say “resume”.' : undefined }
        : { text: 'Resting — look back at the screen to continue.' };
    }
    if (m.pointer.kind === 'Held') {
      return { text: 'Cursor LOCKED — head moves freely while cursor stays put.', sub: `Unlock: ${hosted ? 'blink both eyes twice' : 'close both eyes ~1 s'}${say ? ' or say “release”' : ''}.`, tone: 'warn' };
    }
    if (m.pointer.kind === 'Reanchor') return { text: 'Unlocking — hold head still for a moment to resume from the lock point.' };
    const ph = m.draw.phase;
    const id = hovered;
    if (m.overlay.kind === 'Shapes') {
      const cell = parseOverlayTarget(id);
      const name = cell?.overlay === 'Shapes' && cell.cell === 'tool'
        ? stampOf(cell.tool)?.name ?? 'Curve' : null;
      return { text: name ? `${name}: ${c} to select.` : `Shapes: point at a tile and ${c}.`,
        sub: `Close: select “Close”${eyeBack ? ', hold LEFT eye' : ''} or say “cancel”.` };
    }
    if (id !== null && id !== 'canvas') {
      const dock = parseDockTarget(id);
      const helpText = hosted && id === CONTROL.lock
        ? 'Lock cursor: keep the cursor parked while moving your head freely; blink both eyes twice or say “release”'
        : hosted && id === HOSTED_CONTROL.settings
          ? 'Settings: blink both eyes three times, select button, or say “open settings”'
          : (CONTROL_HELP[id] ?? controlName(id));
      const what = dock !== null
        ? ('colour' in dock ? `Color ${COLOUR_LABEL[dock.colour] ?? dock.colour} for next stroke` : `Stroke width ${dock.widthPx} px for next stroke`)
        : helpText.replaceAll('{c}', dwelling ? 'hold cursor still' : 'click');
      return { text: what, sub: id === CONTROL.stop ? undefined : `${dwelling ? 'Hold cursor still on button ~1 s' : `Hold ${clickEye} until bar fills`} to select.` };
    }
    if (m.penDown != null) {
      return { text: `${m.penDown.tool === 'ErasePen' ? 'Eraser' : m.penDown.tool === 'Curve' ? 'Curve start' : 'Pen'} down in 1 s — aim where to start.`, sub: cancelTip };
    }
    if (ph.kind === 'Armed') {
      if (ph.tool === 'Free') return { text: `Point at the canvas and ${c} to start the 1 s pen-down countdown.`, sub: cancelTip };
      if (ph.tool === 'ErasePen') return { text: `Point at the canvas and ${c} to start the 1 s eraser-down countdown.`, sub: cancelTip };
      if (ph.tool === 'Edit') return { text: `Aim near a shape and ${c} to grab its nearest point.`, sub: `Curves: grab the bend point to reshape. ${cancelTip}` };
      if (ph.tool === 'EraseShape') return { text: `Aim at a shape or a colored area to delete and ${c}.`, sub: `What will be removed highlights in red. ${cancelTip}` };
      if (ph.tool === 'Fill') return { text: `Aim inside a closed region and ${c} to fill.`, sub: `Change color on the bottom row anytime. ${cancelTip}` };
      return { text: `Aim at ${stampOf(ph.tool) ? 'shape center' : 'first point'} on the canvas and ${c}.`, sub: cancelTip };
    }
    if (ph.kind === 'Preview') {
      if (ph.tool === 'Curve') return ph.b === undefined
        ? { text: `Point at the end point and ${c}.`, sub: `Next: choose bend point. ${cancelTip}` }
        : { text: `Move head to bend the curve and ${c} to finish.`, sub: `Cursor sets the bend control point. ${cancelTip}` };
      if (ph.tool === 'Free') return { text: `Drawing — move head to draw, ${c} to lift pen.`, sub: `Cursor stays inside canvas until lifted. ${cancelTip}` };
      if (ph.tool === 'ErasePen') return { text: `Erasing — move head to erase, ${c} to lift eraser.`, sub: `Cursor stays inside canvas until lifted. ${cancelTip}` };
      return { text: `Move head to the second point and ${c} to finish.`, sub: cancelTip };
    }
    return {
      text: `Point at a button and ${c} to choose.`,
      sub: `Top row: tools · Left: colors, widths · ${eyeBack ? 'Cancel / Undo: hold LEFT eye · ' : ''}${hosted ? 'Lock: blink both eyes twice · Settings: 3 blinks' : 'Lock cursor: close both eyes 1 s'}${say ? ' · Or say “circle”, “color red”…' : ''}`,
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
      statusText: teachStatusText(),
      liveText: teachLive().text,
      liveTone: teachLive().tone,
    };
    return {
      open: teachOpen,
      guideOpen: teachGuideOpen,
      language: voiceLang,
      micLive,
      taughtCommands: new Set(taughtList.map((t) => t.command)),
      recording,
      speakerOnly: effectiveSpeakerOnly(),
      hasSpeakerProfile: voiceTeach.speakerProfile !== null,
      baseThreshold: voiceTeach.speakerProfile?.threshold ?? null,
      speakerMargin: voiceTeach.speakerMargin,
      lastSpeakerScore,
      heard: heardNotice !== null && now() < heardNotice.untilMs ? heardNotice.text : null,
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
    if (hosted && autoCentre && hostRoomReady && face === 'ok' && hostedFaceOkSinceMs !== null
      && t - hostedFaceOkSinceMs >= 800
      && session.state().screen === 'Voice Studio' && session.state().availability !== 'starting') {
      autoCentre = false;
      dispatch({ type: 'native-action', action: { kind: 'recentre' }, tMs: mono() });
    }
    if (eyeCheck.running && eyeCheck.status(t) === null) finishEyeCheck();
    // Offer the eye check once, the first time a live face is tracked in Words mode without an eye profile.
    // A profile stored before debate v5 has no long-closure result: offer the check once more.
    // In hosted mode skip the automatic 15 s check (eyeProfile stays null -> default swap, right eye = click).
    if (eyesWanted && !hosted && !eyeCheckOffered && (eyeProfile === null || eyeProfile.longClose === undefined) && face === 'ok'
      && (centred || session.state().profile !== null) && wordsHints()
      && session.state().availability === 'live') { eyeCheckOffered = true; startEyeCheck(); }
    if (hosted && eyesWanted && !eyeCheck.running && !teachOpen) {
      const flushed = flushHostedMultiBlink(hostedBlink, t, DOUBLE_BLINK_PARAMS);
      hostedBlink = flushed.state;
      const smFlush = session.state();
      if (flushed.fired === 'double' && smFlush.screen === 'Voice Studio' && smFlush.availability === 'live' && !settingsOpen) {
        const latched = positionAt(cursorHistory, (t - CONSTANTS.fusion.LATCH_LEAD_MS) as MonoMs) ?? cursor;
        toggleEyeLock(latched, t as MonoMs, 'double-blink');
      }
    }
    if (session.state().availability !== 'stopped') pipeline.tick(t as MonoMs);
    const m = session.state();
    host?.interactive(m.availability === 'stopped' || deviceError !== null || micSuspended || settingsOpen || teachOpen);
    const ph = m.draw.phase;
    observeProject();
    // v11 A: no drift in Settings / Teach or during the pen-down countdown.
    // Drift stops (150 ms ease) for anything that is, or is about to be, a click: eye closure, hold bar, dwell, a recent
    // voice command; also outside a live face and during Settings / Teach / the pen-down countdown.
    pipeline.setDriftSuppressed?.(settingsOpen || teachOpen || m.penDown != null || m.availability !== 'live'
      || eyeState.closure !== null || dwell !== null || holdBar(t) !== null || t < driftHushUntilMs);
    const toolKey = `${m.screen}|${m.draw.phase.kind}|${'tool' in m.draw.phase ? String(m.draw.phase.tool) : ''}`;
    if (toolKey !== lastDriftTool) { lastDriftTool = toolKey; pipeline.resetDrift?.(); }
    const driftRead = pipeline.driftView?.();
    const drift = driftRead !== undefined && driftRead.active && m.screen === 'Voice Studio' && !settingsOpen && !teachOpen
      ? { dirX: driftRead.dirX, dirY: driftRead.dirY, level: driftRead.level } : null;
    let editHover: ScreenView['editHover'] = null;
    if (m.screen === 'Voice Studio' && m.overlay.kind === 'None' && ph.kind !== 'Move' && ph.tool === 'Edit'
      && cursor !== null) {
      const local = { x: cursor.x - m.layout.canvas.x, y: cursor.y - m.layout.canvas.y };
      if (ph.kind === 'Preview' && ph.edit !== undefined) {
        const live = moveHandle(ph.edit.original, ph.edit.handle, local);
        editHover = { op: live, handles: handlesOf(live).map((x) => x.point), grab: local, holding: true };
      } else if (hitTest(cursor, m.layout) === 'canvas') {
        const pick = pickEdit(m.draw.ink.operations, local);
        if (pick !== null) {
          const op = m.draw.ink.operations[pick.index]!;
          editHover = { op, handles: handlesOf(op).map((x) => x.point), grab: pick.handle.point, holding: false };
        }
      }
    }
    let eraseHover: ScreenView['eraseHover'] = null;
    if (m.screen === 'Voice Studio' && m.overlay.kind === 'None' && ph.kind === 'Armed' && ph.tool === 'EraseShape'
      && cursor !== null && hitTest(cursor, m.layout) === 'canvas') {
      const local = { x: cursor.x - m.layout.canvas.x, y: cursor.y - m.layout.canvas.y };
      const idx = eraseTargetAt(m.draw.ink.operations, local, ERASE_HIT_TOLERANCE_PX);
      if (idx !== null) eraseHover = { index: idx, op: m.draw.ink.operations[idx]! };
    }
    const pd = m.penDown;
    const penDown = pd != null && m.screen === 'Voice Studio' && !settingsOpen && !teachOpen
      ? { progress: Math.max(0, Math.min(1, (t - pd.startedMs) / Math.max(1, pd.dueMs - pd.startedMs))) }
      : null;
    const taughtCount = voiceTeach.templates[voiceLang].length;
    const baseControls = controlFaces(m, wordsHints(), guideOn, voiceLang);
    const controls = (() => {
      if (!hosted) return baseControls;
      const map = new Map(baseControls);
      const lockFace = map.get(CONTROL.lock);
      if (lockFace !== undefined) map.set(CONTROL.lock, { ...lockFace, hint: guideOn ? '2 blinks' : '' });
      map.set(HOSTED_CONTROL.settings, {
        label: 'Settings',
        hint: guideOn ? '3 blinks' : '',
        icon: 'menu',
        pressed: settingsOpen,
      });
      return map;
    })();
    screens.render({
      mode: m, cursor, hovered, operationBounds, micLive, cameraLive, face, calibration,
      calibrationRunning: controller.running(), notice: heardNotice && t < heardNotice.untilMs && !teachOpen ? { text: heardNotice.text, tone: 'info' as const }
        : correctionNotice && t < correctionNotice.untilMs ? correctionNotice : notice, labels: [draftLabels[0], draftLabels[1], draftLabels[2]],
      controls, words: wordsHints(),
      ...overlayFeedback(t), guide: guideLine(t), hold: holdBar(t), penDown, drift, debugLine: debugLine(), eraseHover, editHover, invertX, eyeSwapFlip,
      shapeAssist: m.draw.ink.shapeAssist !== false,
      suggestions: m.draw.ink.suggestions !== false, dotGrid: m.draw.ink.dotGrid !== false,
      symmetry: m.draw.ink.symmetry === true,
      drawSensitivityLabel: drawGainPreset(drawGainId).label,
      language: voiceLang,
      projectStatus: [projectStatus, projectAutosave].filter(Boolean).join(' · '), projectBusy, projectUnreadable, telegramReady, telegramBusy,
      speakerOnly: effectiveSpeakerOnly(),
      hasSpeakerProfile: voiceTeach.speakerProfile !== null,
      speakerMargin: voiceTeach.speakerMargin,
      baseThreshold: voiceTeach.speakerProfile?.threshold ?? null,
      taughtCount,
      teach: teachView(),
    });
    if (hosted) {
      const lockBasic = [...doc.querySelectorAll('#gb-words .gb-wbasics span')].find((el) => el.textContent?.startsWith('Lock:'));
      if (lockBasic && lockBasic.textContent !== 'Lock: blink both eyes twice') {
        lockBasic.textContent = 'Lock: blink both eyes twice';
      }
      const holdDd = doc.querySelector('#gb-how-hold + dd');
      const holdText = 'Blink both eyes twice (waits 1.2 s inter-blink window) to lock cursor; repeat (or say “release”) to unlock. Blink three times for Settings.';
      if (holdDd && holdDd.textContent !== holdText) holdDd.textContent = holdText;
      if (hostedPanels !== null) {
        const uiControls = m.layout.targets
          .filter((tgt) => tgt.id !== 'canvas' && !isHostClickTarget(tgt.id))
          .map((tgt) => ({ id: tgt.id, rect: tgt.rect }));
        host?.uiPanels([hostedPanels.topPanel, hostedPanels.leftPanel, hostedPanels.statusBand], uiControls);
      }
      // Highlight Excalidraw's exposed Share button or ShareDialog button when hovered by head cursor.
      if (!settingsOpen && !teachOpen && hovered !== null && isHostClickTarget(hovered)) {
        const tgt = m.layout.targets.find((x) => x.id === hovered);
        const ovEl = doc.querySelector('#gb-ov');
        if (tgt !== undefined && ovEl instanceof HTMLCanvasElement) {
          const ctx = ovEl.getContext('2d');
          if (ctx !== null) {
            const dpr = win?.devicePixelRatio ?? 1;
            const r = tgt.rect;
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.strokeStyle = '#2563EB';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(r.x - 3, r.y - 3, r.width + 6, r.height + 6, 10);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }
    raf = win?.requestAnimationFrame(frame) ?? 0;
  };
  const onHostedGesture = (): void => {
    if (!hosted || !micSuspended || resumeSuspendedMic === null) return;
    void resumeSuspendedMic().then((running) => {
      if (!running) return;
      micSuspended = false;
      resumeSuspendedMic = null;
      micLive = true;
      if (wordsMode || initial === null) void ensureSpoken();
      say('Microphone enabled — loading voice commands…', 'info');
    });
  };
  if (hosted) doc.addEventListener('pointerdown', onHostedGesture, true);
  frame();
  if (hosted) {
    // Prior permission is granted by the helper; daily host entry needs no click.
    dispatch({ type: 'native-action', action: { kind: 'start' }, tMs: mono() });
  }

  return {
    session: () => session,
    destroy() {
      if (hosted) doc.removeEventListener('pointerdown', onHostedGesture, true);
      host?.destroy();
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
