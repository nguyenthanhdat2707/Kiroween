import type {
  Bounds, CommandEvent, ContextId, MonoMs, Mouth, Point, Pose, TargetId,
} from '@vj/contracts';
import type { AudioProfile } from '@vj/dsp';
import type { InputMode } from '@vj/fusion';
import type { ParseResult } from './voiceIntent.ts';
import type { HeadSample, MouthClassifier, Pointer } from '@vj/vision';

export type { InputMode } from '@vj/fusion';
export type { Pointer } from '@vj/vision';

export interface AudioBlock {
  readonly generation: number;
  readonly firstSample: number;
  readonly pcm: Float32Array;
  readonly receivedMs: MonoMs;
}

export interface FaceFrame {
  readonly generation: number;
  readonly sample: HeadSample;
  readonly receivedMs: MonoMs;
  readonly timeSource: 'capture' | 'frame-proxy';
}

export type Rect = Readonly<Point & Bounds>;
/** `hit` (optional) is the area that counts for pointing when it is larger than the drawn `rect` (debate v5: row
 * targets reach the stage edge so tremor cannot overshoot them). */
export type TargetRect = Readonly<{ id: TargetId; rect: Rect; hit?: Rect }>;

export interface LayoutSnapshot {
  readonly revision: number;
  readonly bounds: Bounds;
  readonly targets: readonly TargetRect[];
  readonly blockers: readonly Rect[];
  readonly canvas: Rect;
  readonly previewSnap: Point | null;
}

export interface Profile extends AudioProfile {
  readonly neutralPose: Pose;
  readonly mouthBaseline: Mouth;
  readonly comfortableAmplitude: Mouth;
  readonly voiceRest?: Readonly<{ comfortableJawOpen: number; model: MouthClassifier }>;
}

/** Rect (a and b are opposite corners) is created only by spoken sized commands (interaction v3). */
/** Square: A is the centre, B any point; half side = max(|dx|, |dy|) (spoken "hình vuông" without size). */
/** Free: a freehand stroke (spoken "vẽ tự do"); its path is `points`, A/B are the first/last points. */
/** Stable stamp ids; geometry and Vietnamese names live in draw/model/stamps.ts. */
export const STAMP_TOOLS = [
  'Triangle', 'Ellipse', 'Star', 'Heart', 'Diamond', 'Hexagon', 'Arrow', 'Crescent',
  'Cloud', 'Pumpkin', 'Ghost', 'Apple', 'Orange', 'Halloween',
] as const;
export type StampTool = (typeof STAMP_TOOLS)[number];
export const SHAPE_TOOLS = [...STAMP_TOOLS, 'Curve'] as const;
export type ShapeTool = (typeof SHAPE_TOOLS)[number];
export type DrawTool = 'Line' | 'Circle' | 'Rect' | 'Square' | 'Free' | 'EraseShape' | 'ErasePen' | 'Fill' | 'Edit' | ShapeTool;
export interface StrokeCandidate {
  readonly family: 'line' | 'circle' | 'ellipse' | 'rectangle';
  readonly operation: DrawOperation;
  readonly error: number;
  readonly size: number;
  readonly snap?: Readonly<{ from: Point; to: Point }>;
}
export interface CandidateState {
  readonly displayed: StrokeCandidate | null;
  readonly pending: StrokeCandidate | null;
  readonly sinceMs: number;
}
export interface CandidateSnapshot {
  readonly tMs: number;
  readonly candidate: StrokeCandidate | null;
}
export interface SnapAnchor {
  readonly owner: DrawOperation;
  readonly index: number;
  readonly point: Point;
}
export interface SnapState {
  readonly from: Point;
  readonly target: Readonly<{ kind: 'anchor'; anchor: SnapAnchor; point: Point } | { kind: 'grid'; point: Point }> | null;
}

export interface CompletionHold {
  readonly source: 'eye' | 'dwell';
  readonly onsetMs: number;
  readonly candidate: StrokeCandidate | null;
}

export type DrawPhase =
  | Readonly<{ kind: 'Move' }>
  | Readonly<{ kind: 'Armed'; tool: DrawTool; snap?: SnapState; snapHistory?: readonly Readonly<{ tMs: number; snap: SnapState }>[] }>
  | Readonly<{
    kind: 'Preview'; tool: DrawTool; a: Point;
    snap?: SnapState;
    snapHistory?: readonly Readonly<{ tMs: number; snap: SnapState }>[];
    /** Curve endpoint after the second click; the next click sets the control point. */
    b?: Point; points?: readonly Point[];
    /** Time of each freehand point (same index as `points`), to cut the tail recorded while a command was spoken. */
    pointTimes?: readonly number[];
    completion?: CandidateState;
    candidateHistory?: readonly CandidateSnapshot[];
    completionHold?: CompletionHold;
    completionHolds?: Readonly<Partial<Record<'eye' | 'dwell', CompletionHold>>>;
    evidenceStart?: number;
    boundaryTimes?: readonly number[];
    /** Undefined: legacy pen-up recognition. Null: explicitly preserve raw. Otherwise accept exact snapshot. */
    finishCandidate?: DrawOperation | null;
    /** Tool Edit only: the shape being reshaped, the grabbed handle and the shape as it was before the grab. */
    edit?: Readonly<{ index: number; handle: string; original: DrawOperation }>;
  }>;

export type DrawOperation = Readonly<{
  tool: DrawTool;
  a: Point;
  b: Point;
  /** Quadratic control point, for Curve. */
  control?: Point;
  /** Freehand path (canvas-local), only for tool Free. */
  points?: readonly Point[];
  /** Clean polygon vertices (including closure) for recognized rectangles and triangles. */
  vertices?: readonly Point[];
  /** Flat RLE spans [y, x0, x1] (x1 inclusive) and canvas dimensions, only for tool Fill. */
  spans?: readonly number[];
  canvasSize?: Readonly<{ width: number; height: number }>;
  /** Original pencil operation, consumed by the first undo of an assisted shape. */
  rawStroke?: DrawOperation;
  /** Set on a reshaped copy (Edit tool): the original, its history id and z-order index, restored by the first undo. */
  editFrom?: Readonly<{ index: number; id: number; op: DrawOperation }>;
  assistName?: string;
  /** Horizontally flipped unit-box outline (used by mirrored asymmetric stamps). */
  flipX?: boolean;
  /** Symmetry group id linking an operation and its mirrored twin for paired undo/redo. */
  pairId?: number;
  colour: string;
  widthPx: number;
}>;

export interface VoiceDrawState {
  /** Owner decision A/B: enabled unless explicitly disabled; persisted by the shell. */
  readonly shapeAssist?: boolean;
  readonly suggestions?: boolean;
  readonly dotGrid?: boolean;
  /** Vertical mirror symmetry across the canvas centre; default false, persisted by the shell. */
  readonly symmetry?: boolean;
  readonly operations: readonly DrawOperation[];
  readonly colour: string;
  readonly widthPx: number;
}

export type DrawState = Readonly<{ ink: VoiceDrawState; phase: DrawPhase }>;

export type Overlay =
  | Readonly<{ kind: 'None' }>
  | Readonly<{ kind: 'Menu'; anchor: Point }>
  | Readonly<{ kind: 'Shapes' }>
  | Readonly<{ kind: 'History'; selectedIndex: number | null }>;

export type Screen = 'Calibrate & Check' | 'Voice Studio';
export type Availability = 'stopped' | 'starting' | 'waiting' | 'live' | 'locked' | 'Rest';

export type UiAction =
  | Readonly<{ kind: 'load-project'; draw: DrawState }>
  | Readonly<{ kind: 'set-shape-assist' | 'set-suggestions' | 'set-dot-grid'; enabled: boolean }>
  | Readonly<{ kind: 'set-symmetry'; enabled: boolean }>
  | Readonly<{
      kind: 'start' | 'stop' | 'pause' | 'resume' | 'recentre' | 'clutch'
        | 'undo' | 'redo' | 'history' | 'export' | 'cancel' | 'shapes'
        /** Interaction v3: go to Voice Studio in Words mode without the vowel calibration (head centre only). */
        | 'words-only'
        /** Debate v5: lift the freehand pen where it is and keep the stroke (cursor left the canvas). */
        | 'lift-pen';
    }>
  | Readonly<{ kind: 'menu'; position: Point }>
  /** `onsetMs` (eye click or dwell, debate v5): orders it against slower spoken results like a spoken command. */
  | Readonly<{ kind: 'place'; position: Point; onsetMs?: MonoMs }>
  /** Left-eye Back: drops a draft if open (or closes Shapes), else undoes one shape; ordered by `onsetMs`. */
  | Readonly<{ kind: 'back'; onsetMs?: MonoMs }>
  | Readonly<{ kind: 'select-tool'; tool: DrawTool | 'Move' }>
  | Readonly<{ kind: 'select-colour'; colour: string }>
  | Readonly<{ kind: 'select-width'; widthPx: number }>
  | Readonly<{ kind: 'set-input-mode'; mode: InputMode }>
  | Readonly<{ kind: 'back-to-mark'; index: number }>;

export type DeviceError = Readonly<{
  device: 'camera' | 'microphone';
  reason: 'denied' | 'unavailable' | 'failed' | 'stalled';
}>;

export type Tag = Readonly<{ generation: number; context: ContextId; request: number }>;

export type TaskResult<T, E> =
  | Readonly<{ ok: true; value: T }>
  | Readonly<{ ok: false; error: E }>;

export type TimerKind =
  | 'face-lock' | 'face-rest' | 'audio-stall' | 'work-zone'
  | 'fusion-deadline' | 'latch-clear' | 'centre-deadline' | 'png-status' | 'pen-down' | 'face-grace';

export interface PenDownState {
  /** Curve: the countdown places the start point only (owner 2026-12-04). */
  readonly tool: 'Free' | 'ErasePen' | 'Curve';
  readonly startedMs: MonoMs;
  readonly dueMs: MonoMs;
  /** Latest canvas-local cursor position while counting down. */
  readonly cursor: Point;
}

export type FillRegionSignature = Readonly<{
  area: number;
  bounds: Rect;
  hash: number;
}>;

export interface AppMode {
  readonly screen: Screen;
  readonly inputMode: InputMode;
  readonly availability: Availability;
  readonly pointer: Pointer;
  readonly overlay: Overlay;
  readonly draw: DrawState;
  readonly profile: Profile | null;
  readonly layout: LayoutSnapshot;
  readonly context: ContextId;
  readonly generation: number;
  readonly pending: Readonly<Partial<Record<'media' | 'profile' | 'centre' | 'export' | 'fill' | 'penDown', Tag>>>;
  /** Pending pen-down countdown for Pencil / Eraser pen (v9 section A). */
  readonly penDown?: PenDownState | null;
  /** Pending large-fill confirmation (point, timestamp, history state, canvas bounds, and optional region signature). */
  readonly fillConfirm?: Readonly<{
    point: Point;
    atMs: MonoMs;
    historyLength: number;
    historyRevision: number;
    canvas: Bounds;
    region?: FillRegionSignature;
  }> | null;
  /** Onset of the last spoken/eye command that acted; an older command arriving later is stale (Codex v4 #4). */
  readonly lastCommandOnsetMs?: MonoMs;
  /**
   * Why the studio is in Rest (debate v5): 'manual' (Pause) ends only by Resume or by turning away and back;
   * 'face' (face lost or out of the work zone) ends when the face is back.
   */
  readonly restKind?: 'manual' | 'face';
  /** v11 B: while set, a lost face keeps the open stroke and armed tool until this time; then the usual face Rest applies. */
  readonly faceGraceUntilMs?: MonoMs | null;
  /**
   * When a draft ended without the user asking (pen lifted off the canvas, face Rest): an eye click on the Undo/Hủy
   * control that started before this only dropped the draft, so it must not undo a finished shape (Codex v5 #2).
   */
  readonly draftEndedMs?: MonoMs;
}

/** One finalised utterance in Words mode (interaction v3 §2): parsed text + the position latched at speech onset. */
export type SpokenCommand = Readonly<{
  text: string;
  parse: ParseResult;
  latchedPosition: Point | null;
  onsetMs: MonoMs;
  /** Words the recogniser dropped for low confidence (shown as "nghe không rõ", logged for tuning). */
  unclear?: boolean;
  /** Per-word confidences of the final result (local log only). */
  words?: readonly Readonly<{ word: string; conf: number }>[];
  /** Gated by "Chỉ nghe giọng tôi" speaker check. */
  gated?: 'other-speaker' | 'not-enough-voice';
  /** Matched by taught DTW template rather than ASR text. */
  matchedBy?: 'asr' | 'dtw';
}>;

export type AppEvent = Readonly<{ tMs: MonoMs }> & (
  | Readonly<{ type: 'command'; value: CommandEvent }>
  | Readonly<{ type: 'spoken'; value: SpokenCommand }>
  /** Head pointer position while a freehand stroke is drawn (stage coordinates). */
  | Readonly<{ type: 'stroke-point'; point: Point; boundaryContact?: boolean }>
  /** The pipeline finished (or abandoned) a reanchor after "thả" (debate v4 cursor lock). */
  | Readonly<{ type: 'completion-hold'; source: 'eye' | 'dwell'; onsetMs: number | null; progress?: number }>
  | Readonly<{ type: 'clear-completion' }>
  | Readonly<{ type: 'lock-event'; event: 'reanchored' | 'reanchor-timeout'; position: Point }>
  | Readonly<{ type: 'native-action'; action: UiAction }>
  /** `lastFaceMs`: time of the last valid face sample; the v11 face grace counts from it. */
  | Readonly<{ type: 'availability'; state: Availability; tag: Tag; lastFaceMs?: number }>
  | Readonly<{ type: 'layout-changed'; layout: LayoutSnapshot }>
  | Readonly<{ type: 'profile-result'; tag: Tag; profile: Profile | null; persisted: boolean }>
  | Readonly<{ type: 'timer'; timer: TimerKind; tag: Tag }>
  | Readonly<{ type: 'timer-request'; timer: TimerKind; tag: Tag; dueMs: MonoMs }>
  | Readonly<{ type: 'media-result'; tag: Tag; result: TaskResult<'started' | 'stopped', DeviceError> }>
  | Readonly<{ type: 'centre-result'; tag: Tag; result: TaskResult<Pose, 'face-invalid' | 'timeout' | 'cancelled'> }>
  | Readonly<{ type: 'export-result'; tag: Tag; result: TaskResult<'saved', 'encode' | 'download'> }>
  | Readonly<{
    type: 'fill-result';
    tag: Tag;
    point: Point;
    bounds: Bounds;
    colour: string;
    widthPx: number;
    region?: FillRegionSignature;
    result:
      | Readonly<{ ok: true; spans: readonly number[]; area: number }>
      | Readonly<{ ok: false; reason: 'on-line' | 'leak' | 'out-of-bounds' }>;
  }>
);

export type AppEffect =
  | Readonly<{ type: 'start-media' | 'stop-media'; tag: Tag }>
  | Readonly<{ type: 'sync-context'; context: ContextId; cutoff: MonoMs; layout: LayoutSnapshot }>
  | Readonly<{ type: 'schedule-timer'; timer: TimerKind; dueMs: MonoMs; tag: Tag }>
  | Readonly<{ type: 'cancel-timers'; context: ContextId }>
  | Readonly<{ type: 'pipeline-timer'; timer: TimerKind; tag: Tag; tMs: MonoMs }>
  | Readonly<{ type: 'set-neutral'; pose: Pose; tag: Tag }>
  | Readonly<{ type: 'measure-centre'; tag: Tag; policy: 'screen-centre' | 'stable-return' }>
  | Readonly<{ type: 'export-ink'; tag: Tag; operations: readonly DrawOperation[]; bounds: Bounds; scale: number }>
  | Readonly<{
    type: 'fill-region';
    tag: Tag;
    point: Point;
    operations: readonly DrawOperation[];
    bounds: Bounds;
    colour: string;
    widthPx: number;
    allowLarge: boolean;
    confirmRegion?: FillRegionSignature;
  }>
  /** Text feedback for a spoken command (what was heard and what happened or why not). */
  | Readonly<{ type: 'voice-feedback'; text: string; tone: 'ok' | 'info' | 'bad' }>;

export interface Transition {
  readonly mode: AppMode;
  readonly effects: readonly AppEffect[];
}
