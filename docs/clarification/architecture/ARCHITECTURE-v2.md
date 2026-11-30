# Vocal Joystick Web architecture v2

**Status** · Proposed · 2026-11-30

A static Vite/strict TypeScript app with Calibrate & Check and Voice Studio. Head pose drives the cursor. Taught `ah/ee/oo` map to PLACE, MENU and CANCEL with mouth evidence. Voice-Rest supports silent PLACE with a local speech veto. Draw Line or Circle by two points, Undo, and export PNG. Owner trials decide the default input mode. [Revision 2 requirements][requirements] · [Interaction decision §2–3][r3]

This extends the [audio-only stack](STACK.md). Kiro needs the [spec edits](#spec-change-list) before Task 1. H4 supplies initial values; combined timing remains unmeasured. [Revision 2 design][spec-design] · [H4 v2 prompt][h4-prompt]

## 1. Boundaries and patterns

```mermaid
flowchart LR
    A[Mic worklet] --> D[DSP framing, gate and burst]
    V[Camera and MediaPipe] --> H[Vision pose and pointer]
    D --> P[Web pipeline and capture clock]
    H --> P
    L[Layout snapshot] --> P
    P --> F[Fusion and latch]
    F --> S[Session reducer]
    N[Native actions] --> S
    S --> E[Browser effect runner]
    E --> O[DOM, Canvas 2D and local files]
```

- **Ports and adapters.** Live and array sources call the same typed sinks. One FIFO queue serializes session events and reentrant effects. The shell binds browser I/O.
- **Dependencies.** Vision imports DSP constants and shared types only. Fusion consumes public DSP and vision types plus DSP constants. Use type-only `@vj/contracts` for shared coordinates, context and commands because it has zero runtime or reverse dependencies.
- **State and commands.** Pure steps, deterministic framer/detector closures and the session reducer make replay repeatable. Two concrete confirmation detectors share a small interface and one resolver. Head mapping is a direct pure function. Immutable draw commands capture geometry/style; Undo pops one.
- **Config.** Freeze `CONSTANTS`, `TUNABLES` and `TUNING_STEP` in DSP. Slider input updates the draft readout. On pointer release or keyboard commit, apply changed values as one batch on the next relevant sample and log `{tMs, name, old, new}` per value. Preserve One Euro angular state and reproject/reclamp the leash after geometry edits; advance context once. Recognition edits discard candidate evidence, preserve the floor and require fresh closure. Reset/reload restores defaults. Freeze held-out settings. [R4.10/R18][requirements]

### Web import rules

Same-folder imports are allowed, except the pure camera mapper cannot import the camera adapter.

| Importer | Allowed web imports | Allowed package imports |
|---|---|---|
| `model/` (shared web types), `theme/` | None | Types from contracts, DSP, vision and fusion for model only |
| `layout/`, `draw/model/`, `hud/`, `log/`, `tuning/`, `robustness/` | `model/` | Contracts; DSP constants where needed |
| `core/` | `model/`, `layout/`, `draw/model/` | Contracts, DSP constants |
| `pipeline/` | `model/`, `layout/` | DSP, vision, fusion, contracts |
| `camera/sample.ts` (pure mapper) | `model/` | Vision, contracts, DSP constants |
| `audio/`, other `camera/`, `storage/`, `calibration/`, `draw/render/`, `ui/` | `model/`; render may use `draw/model/`, UI may use `theme/` | Contracts and the relevant public DSP/vision APIs |
| `app.ts`, `main.ts` | All, with `main.ts` calling the shell | Public package APIs |

Use ES-only `tsc --noEmit` with `types: []` for pure packages and a second web config for pure folders plus the camera mapper. Task 2.1 resolves imports with TypeScript (including aliases, re-exports and literal dynamic imports), checks the table and public package entry points, and tests illegal web and package edges. Reject explicit `any`. Clock/random/network scans, including direct `globalThis` access, are best-effort. Adapters acquire browser globals during start or effect calls. [Tasks 1–2][tasks]

## 2. Stream contracts and timing

Use read-only handoffs. The pipeline adds app time and context to sample-indexed DSP data.

```ts
// @vj/contracts — type exports only
declare const monoTime: unique symbol;
type MonoMs = number & { readonly [monoTime]: 'monotonic-ms' };
type ContextId = number; // session-local, increasing
type Point = Readonly<{ x: number; y: number }>; // stage CSS px
type Bounds = Readonly<{ width: number; height: number }>; // stage CSS px
type Pose = Readonly<{ yawDeg: number; pitchDeg: number }>;
type Mouth = Readonly<{ jawOpen: number; mouthStretch: number; mouthPucker: number }>; // each [0,1]
type TargetId = 'canvas' | `control:${string}`;
type Command = 'PLACE' | 'MENU' | 'CANCEL';
type RejectionReason =
  | 'low-energy' | 'mode-changed' | 'locked-out' | 'pre-silence' | 'too-long'
  | 'too-short' | 'unvoiced' | 'flat-spectrum' | 'not-calibrated-sound'
  | 'low-confidence' | 'unknown-d2' | 'face-invalid' | 'no-mouth';
type Rejection =
  | Readonly<{ reason: 'locked-out'; detail?: 'speech-veto' }>
  | Readonly<{ reason: 'face-invalid'; detail?: 'missing-latch' | 'face-stale' }>
  | Readonly<{ reason: Exclude<RejectionReason, 'locked-out' | 'face-invalid'>; detail?: never }>;
type CandidateId = number; // unique within one session generation
interface CommandEvent {
  readonly id: CandidateId;
  readonly context: ContextId;
  readonly layoutRevision: number;
  readonly tMs: MonoMs; // actual resolution/commit time
  readonly onsetMs: MonoMs;
  readonly command: Command;
  readonly source: 'voice' | 'mouth';
  readonly rawPosition: Point; // unfiltered projection at commit
  readonly latchedPosition: Point; // post-snap position retained in the latch
  readonly targetId: TargetId | null;
}

// @vj/dsp — only PCM indices and durations here
type Mfcc12 = readonly [number, number, number, number, number, number,
                        number, number, number, number, number, number];
interface RawFrame {
  readonly index: number; // zero-based frame number
  readonly startSample: number; // origin + index * HOP_LENGTH
  readonly endSampleExclusive: number;
  readonly energyDb: number; // raw RMS in dBFS
  readonly mfcc: Mfcc12;
  readonly voicing: number | null; // YIN score [0,1], null before a full raw window
  readonly flatness: number | null; // power ratio [0,1], null if no spectral energy
  readonly queueMs: number; // optional push metadata defaults to zero in Node
}
interface BurstFrame extends RawFrame {
  readonly gateOpen: boolean;
  readonly floorDb: number | null;
  readonly classification: ClassificationResult | null;
}
type CommandCandidate = Readonly<{ onsetSample: number; endSample: number }> & (
  | Readonly<{ ok: true; command: Command }>
  | Readonly<{ ok: false; rejection: Rejection }>
);

// @vj/vision — preserve flat HeadSample JSON
type HeadSample = Readonly<Pose & Mouth & { tMs: MonoMs; faceFound: boolean }>;
interface HeadStep {
  readonly state: HeadPointerState;
  readonly raw: Point | null; // unclamped projection, available on valid pose
  readonly aim: Point | null; // clamped and leashed, before snapping, held on face loss
  readonly eligible: boolean;
  readonly faceState: 'waiting' | 'ok' | 'locked' | 'rest';
}

// @vj/fusion — evidence passed in from the pipeline
interface PointerSample {
  readonly context: ContextId;
  readonly layoutRevision: number;
  readonly tMs: MonoMs;
  readonly raw: Point | null;
  readonly aim: Point | null;
  readonly position: Point | null; // post-snap, CSS px
  readonly targetId: TargetId | null;
  readonly eligible: boolean;
}
type Latch = Readonly<{
  context: ContextId; layoutRevision: number; sampleMs: MonoMs;
  aim: Point; position: Point; targetId: TargetId | null;
}>;
interface GateObservation {
  readonly context: ContextId;
  readonly centerMs: MonoMs;
  readonly throughMs: MonoMs; // latest classified hop centre in a contiguous run
  readonly gateOpen: boolean;
}
interface FaceObservation {
  readonly context: ContextId;
  readonly head: HeadSample;
  readonly pointer: PointerSample;
}
type DetectorEvidence = Readonly<{ context: ContextId }> & (
  | Readonly<{ kind: 'voice-onset'; onsetMs: MonoMs }>
  | Readonly<{ kind: 'voice-end'; candidate: CommandCandidate; onsetMs: MonoMs; endMs: MonoMs }>
  | Readonly<{ kind: 'face'; value: FaceObservation }>
  | Readonly<{ kind: 'gate'; value: GateObservation }>
);
type DetectedCandidate = Readonly<{ onsetMs: MonoMs; endMs: MonoMs; source: 'voice' | 'mouth' }> &
  (Readonly<{ ok: true; command: Command }> | Readonly<{ ok: false; rejection: Rejection }>);
interface JawStep {
  readonly phase: 'idle' | 'arming' | 'closing' | 'rejected';
  readonly onsetMs: MonoMs | null;
  readonly progress: number; // [0,1]
  readonly completed: DetectedCandidate | null;
}
interface DetectorStep {
  readonly onsetMs: MonoMs | null;
  readonly completed: DetectedCandidate | null;
  readonly jawProgress: number | null;
}
interface ConfirmationDetector {
  update(evidence: DetectorEvidence): DetectorStep;
  reset(): void;
}
type Decision =
  | Readonly<{ kind: 'command'; event: CommandEvent }>
  | Readonly<{ kind: 'rejected'; id: CandidateId; context: ContextId; tMs: MonoMs;
               onsetMs: MonoMs; rejection: Rejection }>;
interface FusionStep {
  readonly decision: Decision | null;
  readonly marker: Latch | null;
  readonly jawProgress: number | null;
}

// Web model — port envelopes, not fixture schemas
interface AudioBlock {
  readonly generation: number;
  readonly firstSample: number; // AudioWorklet currentFrame of first sample
  readonly pcm: Float32Array; // owned mono block at 16 kHz, read-only by convention
  readonly receivedMs: MonoMs;
}
interface FaceFrame {
  readonly generation: number;
  readonly sample: HeadSample;
  readonly receivedMs: MonoMs;
  readonly timeSource: 'capture' | 'frame-proxy';
}
interface LayoutSnapshot {
  readonly revision: number;
  readonly bounds: Bounds;
  readonly targets: readonly TargetRect[];
  readonly blockers: readonly Rect[];
  readonly canvas: Rect;
  readonly previewSnap: Point | null;
}
```

Validate units, ranges and time at the boundary. Flat `HeadSample` JSON retains zero placeholders on invalid faces, which are excluded from calibration and recognition. Mouth amplitudes are normalized differences from the baseline. Pipeline builds `PointerSample` from `HeadStep`, timestamp, context and `LayoutSnapshot` via `layout/` hit-test and snap. PLACE uses the saved target and snapped `latchedPosition`; log the pre-snap aim for T3. [R8/R9/R13/R14/R17][requirements]

| Current spec | Task 1 mapping |
|---|---|
| Command, CommandEvent, RejectionReason | Preserve names and move to Contracts. Extend the event with ID and layout context and wrap the reason in Rejection. |
| HeadSample | Keep flat JSON (R5.8/R17.3). FaceFrame is a web transport envelope; log its provenance separately. |
| RawFrame, BurstFrame, CommandCandidate, framer and burst tracker | Preserve names and closure APIs, including `.push(pcm, queueMs?)`. Add framer stream origin; use PCM indices for payload timing. Map to monotonic time in pipeline. |
| Profile, MouthAmplitude, StageBounds, NeutralPose | Preserve serialized keys. Web composes DSP's AudioProfile with shared Mouth, Bounds and Pose types and Voice-Rest readiness. Web storage validates the whole profile. |

### One event clock

**Audio.** Require 16 kHz after Start with AEC/NS/AGC disabled. Mute the graph and wait until vision is initialized and the audio context advances with contiguous worklet blocks. Around each `AudioContext.currentTime` read take `a` and `b` from `performance.now()`. In the stable window below choose the smallest valid bracket (newest on ties). Map worklet index `k` as `(a+b)/2 − currentTime*1000 + 1000*k/SAMPLE_RATE_HZ`. Drop pre-arm PCM and stamp MFCC at the midpoint. End YIN's window at the same sample as the MFCC window. Use opening and first sustained closing hop centers for onset/offset. Arrival time measures queueing only.

Keep the offset fixed within an epoch. Re-estimate periodically; excessive delta, a gap or suspension disarms, clears evidence and opens a fresh epoch after a stable anchor. Reject regressing samples. Log signed anchor delta and resets. **Hypothesis**: this mapping is accurate enough despite render quantum and hardware latency. Verify startup, backlog and drift in T1 and the signed audio-minus-video offset with a visible/audible cue in T3. [R3/R17][requirements] · [Interaction T1/T3][r3]

**Video.** Use compatible monotonic `captureTime` or stamp before inference with the presented frame callback time (`frame-proxy`). Preserve provenance, measured proxy offset or unavailable status, inference duration and result age. Drop old/regressing frames and keep MediaPipe input timestamps increasing.

**Join.** After camera coverage reaches `t − LATCH_LEAD_MS`, copy the latest sample at or before it, requiring freshness, eligibility, context and layout match. A newer invalid sample at or before lookup defeats the latch. Voice waits for completed burst and video through `onset + MOUTH_WINDOW_MS`; require fresh valid face at onset and commit. Voice-Rest waits for contiguous classified audio through closing hold and folds veto into the candidate before ring eviction. Deadline yields a terminal rejection when evidence is missing. Keep the marker through resolution, then for at most `LATCH_HOLD_MS`.

**Order.** Allocate ID on onset (or for a completed low-energy diagnostic) and consume it before publishing one terminal result. A context change clears candidate/marker and stores a cutoff. Reject old generations and evidence crossing the cutoff. Invalidate same-time queued context changes before settlement. Log dispatch order for replay and schedule deadlines even when streams stop delivering. [R3.8/R10/R14/R17][requirements]

### Scheduling constants

Add the proposed entries below to `CONSTANTS`, with Task 2.1 coverage. Existing spec defaults retain their cited values. These additional budgets are engineering starting points, subject to T1/T3.

| Constant | Value or definition and rationale |
|---|---|
| `POSITION_HISTORY_MS`, `LATCH_LEAD_MS`, `LATCH_HOLD_MS`, `MOUTH_WINDOW_MS` | Reuse the spec's 1,000/100/100/200 ms. |
| `POINTER_FRESH_MS`, `FACE_LOOKAHEAD_GRACE_MS` | Reuse `FACE_LOCK_MS` (120 ms) for causal lookup age and late video allowance. At window end plus grace, reject unresolved Voice evidence. Voice-Rest uses the same face watchdog during the gesture. |
| `FACE_RING_CAPACITY`, `POINTER_RING_CAPACITY`, `GATE_RING_CAPACITY` | Ceiling of history length in seconds times `CAMERA_FPS` for face/pointer, or times `SAMPLE_RATE_HZ / HOP_LENGTH` for gate, plus one endpoint. Time-evict first and treat a missing needed span as unavailable. |
| `FACE_LOCK_MS`, `FACE_REST_MS`, `WORK_ZONE_REST_MS`, `STALL_TIMEOUT_MS` | Reuse 120/500/1,000/500 ms. Face timers start with first valid sample; audio stall measures from last current-generation block (before first block remain waiting). Voice-Rest wait for audio coverage is bounded by `STALL_TIMEOUT_MS` from the close-hold boundary. |
| `AUDIO_BACKLOG_MAX_MS`, `SAMPLE_GAP_TOLERANCE`, `WORKLET_BATCH_SAMPLES` | Proposed 100 ms starting from the R3.5 budget, zero samples because worklet indices are integers, and `HOP_LENGTH` worth of samples per transfer. |
| `AUDIO_ANCHOR_OBSERVATIONS`, `AUDIO_ANCHOR_BRACKET_MAX_MS`, `AUDIO_ANCHOR_REFRESH_MS`, `AUDIO_ANCHOR_MAX_DELTA_MS` | Proposed 3 advancing observations with brackets at most 2 ms, refresh every 1,000 ms, and reanchor if drift exceeds one `HOP_LENGTH` duration (10 ms). |
| `YAW_LOCK_MARGIN_DEG` | Proposed 6° from the spec's 28° lock minus 22° range. Keep the pitch lock independent. |
| `RECENTRE_HOLD_MS`, `RECENTRE_TIMEOUT_MS`, `CENTRE_TOLERANCE_PX`, `REST_STABLE_RANGE_DEG` | Use spec's 1,000 ms hold. Proposed 7,000 ms manual deadline (reuse `CAPTURE_TIMEOUT_MS`), stage-centre aim tolerance equal to `MAGNET_PX` default, and the H4 bench's 3° swing limit per axis for optional stable rest return. |

## 3. Recognition and interaction

### Audio, head pointer and fusion

1. DSP shares the parity-tested 25 ms MFCC FFT with power flatness; raw PCM supplies RMS and aligned 40 ms YIN. Seed the floor from calibration-silence p70. It falls immediately and rises with its configured time constant only while closed and below the open voicing score. Open and hold using the spec's energy + YIN hysteresis. Force-close a stuck burst, reject it once and quarantine until true closure. [R3/R4/R6][requirements] · [H4 v2][h4-prompt]
2. DSP requires pre-silence, burst duration and end-silence, then screens voiced fraction, SFM, confidence, votes and d² using `CONSTANTS`. Audio calibration trains the pooled Gaussian and class d² p95. No valid composite profile means both command sources are locked. [R1–R4/R14][requirements]
3. Camera requests one face at 640×480/30 fps; the mapper converts matrix and named blendshapes and rejects malformed results or IOD below `MIN_IOD_PX` in reference pixels. Use yaw-right, pitch-up. Vision takes the calibrated origin, checks work zone on raw relative angles, filters angles with One Euro, maps, clamps and leashes. Default yaw ±22°, pitch +10° to −14° gives y=10H/24 at neutral. Hit-test unsnapped aim and snap within its existing target or valid preview point; free canvas stays continuous. [R7/R13][requirements] · [KH][kh]
4. Voice detector reports onset and DSP result. Fusion checks same-context mouth evidence near onset, requiring jawOpen for PLACE or any channel for MENU/CANCEL, at ≥25% of taught amplitude above baseline. Voice-Rest's concrete detector reports the arm crossing, hold and closing progress using its dedicated calibration and `JawStep` (50% arm, 250–600 ms hold, below 25% for 100 ms). It rejects overlong openings until real closure. Fusion vets gate history from onset minus `VETO_LEAD_MS` through closing hold. Face loss or leaving work zone cancels the gesture. [R10/R14][requirements]
5. One detector per input mode shares the arbiter and terminal `REJECTION_ORDER` from §2. Any accepted command locks both sources for `COMMAND_LOCKOUT_MS` and requires fresh gate closure, including after a mode switch. Stop, pause, recentre or context change cancels pending evidence. Audio stall locks even Voice-Rest. Commands lock outside work zone, before first valid face, and on face timeout. Enter Rest at the spec's face or work-zone deadline. Preserve `locked-out` with typed `speech-veto` for failed silent gestures. [R3.8/R10/R13/R14][requirements]

### Session reducer and effects

`AppMode` holds screen, input mode, availability, Menu state, `DrawState`, current layout/context and outstanding effect tokens. Availability is stopped, starting, waiting, live, locked or Rest. `DrawState` contains the spec's `VoiceDrawState` and its phase. Core imports pure `draw/model/` operations. Pipeline maintains high-rate readings and sends discrete events through the same app dispatch queue as native intents and effect results.

```ts
type DrawTool = 'Line' | 'Circle';
type DrawPhase = Readonly<{ kind: 'Move' }>
  | Readonly<{ kind: 'Armed'; tool: DrawTool }>
  | Readonly<{ kind: 'Preview'; tool: DrawTool; a: Point }>;
type DrawOperation = Readonly<{ tool: DrawTool; a: Point; b: Point; colour: string; widthPx: number }>;
type DrawState = Readonly<{ ink: VoiceDrawState; phase: DrawPhase }>;
type Tag = Readonly<{ generation: number; context: ContextId; request: number }>;
type TaskResult<T, E> = Readonly<{ ok: true; value: T }> | Readonly<{ ok: false; error: E }>;
type TimerKind = 'face-lock' | 'face-rest' | 'audio-stall' | 'work-zone'
  | 'fusion-deadline' | 'latch-clear' | 'centre-deadline' | 'png-status';

type AppEvent = Readonly<{ tMs: MonoMs }> & (
  | { type: 'command'; value: CommandEvent }
  | { type: 'native-action'; action: UiAction }
  | { type: 'availability'; state: Availability; tag: Tag }
  | { type: 'layout-changed'; layout: LayoutSnapshot }
  | { type: 'profile-result'; tag: Tag; profile: Profile | null; persisted: boolean }
  | { type: 'timer'; timer: TimerKind; tag: Tag }
  | { type: 'timer-request'; timer: TimerKind; tag: Tag; dueMs: MonoMs }
  | { type: 'media-result'; tag: Tag; result: TaskResult<'started' | 'stopped', DeviceError> }
  | { type: 'centre-result'; tag: Tag; result: TaskResult<Pose, 'face-invalid' | 'timeout' | 'cancelled'> }
  | { type: 'export-result'; tag: Tag; result: TaskResult<'saved', 'encode' | 'download'> }
);
type AppEffect =
  | { type: 'start-media' | 'stop-media'; tag: Tag }
  | { type: 'sync-context'; context: ContextId; cutoff: MonoMs; layout: LayoutSnapshot }
  | { type: 'schedule-timer'; timer: TimerKind; dueMs: MonoMs; tag: Tag }
  | { type: 'cancel-timers'; context: ContextId }
  | { type: 'pipeline-timer'; timer: TimerKind; tag: Tag; tMs: MonoMs }
  | { type: 'set-neutral'; pose: Pose; tag: Tag }
  | { type: 'measure-centre'; tag: Tag; policy: 'screen-centre' | 'stable-return' }
  | { type: 'export-ink'; tag: Tag; operations: readonly DrawOperation[]; bounds: Bounds; scale: number };
interface Transition { readonly mode: AppMode; readonly effects: readonly AppEffect[]; }
```

| Input | Transition and effect |
|---|---|
| Start/Stop | Start on activation. Stop advances generation before disposing tracks, context, worklet and landmarker. Free late opens; match media result by generation/request. On partial denial report the device, release startup resources and keep native controls available. |
| Layout/resize | Equal geometry is a no-op. Changed targets, snap points or stage size advance layout revision/context and sync before more evidence. DPR-only change redraws the ink bitmap. |
| Profile | Apply the current calibration or deletion result and advance context. Surface storage failure. |
| PLACE | Route the latched target in the same context/layout. Canvas Armed stores A; valid B at `SHAPE_MIN_PX` or farther commits Line or Circle and returns to Move. Missing target, Move or invalid B preserves ink and any A. |
| MENU/tool/style | Clamp Menu at latched/native aim and freeze preview. Style keeps Menu and A. Tool closes Menu and clears A. |
| CANCEL/Undo | CANCEL closes Menu, then later cancels preview, then later undoes one operation. Native Undo uses the same idle operation. |
| Timer/Recentre | Schedule one-shot monotonic deadlines and ignore stale tags. Forward pipeline timer events back through a typed effect. Recentre measures valid centred aim for `RECENTRE_HOLD_MS`; optional Rest-return measures stable pose. Invalid samples restart the hold. Cancellation/timeout returns failure. A matched success applies pose and new context and logs delta. Rest drops preview and preserves ink. Draft ink and style stay in DrawState. |
| Export | Snapshot operations and scale/bounds. Encode the corresponding ink bitmap, using the same renderer on a detached canvas if the live bitmap has since changed. Report tagged status and revoke the URL. |

Score recognized events before routing, including valid commands with no action. Keep latest meter state per hop and paint at most once per animation frame. Announce only gate, Tool, Phase, calibration step and device transitions. [R4.11/R7–R12/R14][requirements]

## 4. Module map and public seams

```text
packages/
  vj-contracts/src/  index.ts                           shared type exports
  vj-dsp/src/       index, constants, types, credits     audio public API and config
                    framer, mfcc, energy, voicing, gaussian, gates, command
                    calibration, profile, separability, wav, labelTrack, evaluation, verdict, sweep
  vj-vision/src/    index, types, geometry, head          pose, mouth, pointer
  vj-fusion/src/    index, types, history, fusion, jaw    joins and candidate resolution
apps/web/src/
  model/, layout/, core/                               events, geometry, session reducer
  draw/model/, draw/render/                             drawing transitions and Canvas/PNG
  audio/, camera/, pipeline/                            capture, sample mapping and orchestration
  calibration/, storage/                               wizard controller and schema-v2 persistence
  hud/, log/, tuning/, robustness/                      diagnostics and local tuning math
  ui/, theme/, app.ts, main.ts                          browser views and shell
```

| Responsibility | Public API | Requirements |
|---|---|---|
| Contracts | §2 type exports. | R3/R8/R13/R14 |
| DSP | `createStreamingFramer(onFrame, options?)`, `frameWholeSignal(pcm)`, `stepNoiseFloor(...)`, `stepVoiceGate(...)`, `classify(model, mfcc)`, `createBurstTracker(audioProfile, gate, burst)`. Tracker exposes `push(frame, silenceBeforeMs): CommandCandidate \| null` and `reset()`. `createCaptureTracker(...)`, `trainGaussianModel(frames)`, `pairwiseSeparability(model)`, `evaluateFixture(...)` for WAV-only scoring. | R1–R6/R14.1–2 |
| Vision | `matrixToYawPitch(matrix): Pose`, `blendshapesToMouth(scores): Mouth`, `stepHeadPointer(state, head, neutral, bounds, params): HeadStep`, `faceLostState(history, now, config): FaceState`. | R7/R13 |
| Fusion | `latchAt(history, onset, context, layoutRevision, config): Latch \| null`, `fuseCandidate(candidate, evidence, config): Decision`, `createFusion(mode, config)` with `update(evidence, now): FusionStep`, timer and reset. | R5.8/R10/R14/R17 |
| Capture | `createMicFrameSource(deps)`, `createCameraSource(deps)` plus array sources. Each has `start(onSample, onError): Promise<void>` and idempotent `stop()`. Pure `resultToFaceFrame(result, meta): FaceFrame` uses structural input. | R3/R12/R13/R16 |
| Pipeline and shell | `createRuntimePipeline(clock, sinks)` accepts audio/face pushes, profile, layout/context, timer and tuning inputs. `runEffect(effect, ports)` binds browser I/O. | R3/R12/R14/R18 |
| Layout and drawing | `layoutTargets(screen, bounds, mode): LayoutSnapshot`, `hitTest(point, layout): TargetId \| null`, `magnetSnap(point, targetId, layout, config): Point`, `placeOnCanvas(state, point, params): DrawState`, `undo(state): DrawState`, `renderOperations(canvas, operations, bounds, scale)`, `exportCanvasPng(ink): Promise<Blob>`. Session uses `transition(mode, event): Transition`. | R7–R12 |
| Profile, UI and diagnostics | `createCalibrationController(sources, clock)`, `parseProfile(json): ProfileResult`, `serializeProfile(profile)`, store load/save/delete, `mountScreen(root, dispatch)`. `computeHud(intervals, commands, now, window)` (120 active seconds; warn above 10 commands/min or 10% open), `createOwnerLog()`, `applyTuning(values, name, value, tMs)`, `scoreRobustnessStep(step, observations)`. | R1/R2/R4.11/R10/R12/R15/R17–R19 |

## 5. Test and gate strategy

| Path | Evidence |
|---|---|
| Node Vitest and seeded fast-check | Test MFCC parity against the spike (≤`1e-5`), chunk invariance, voicing/floor/segment boundaries, rejection precedence and profile validation. Test head mapping/leash, stale/invalid causal latch, delayed veto and exact-once fusion across resets. Exercise resize, tagged timers, late start and centre/export results, style retention and undo. Run `apps/web/e2e/unit` with `environment: 'node'`. |
| Adapter mapping and Node replay | Test pure `resultToFaceFrame` with recorded landmarker result JSON: matrix layout/direction, IOD 33/263 scaled into reference pixels, blendshape names and ranges, malformed/missing face, capture/proxy provenance. Run aligned WAV and flat HeadSample fixtures through the same production reducers and pipeline under an injected clock. Keep calibration, tuning and held-out takes separate. Score the 0/100/150 ms latch sweep on one trace, then confirm the selected lead on a fresh take. Keep test fixtures out of the shipping build. |
| Task 8.5 Day 1 slice | Start with Node array sources and a valid test Profile, then pair A/B/Undo assertions with the browser PNG fixture and a live smoke test. In the PNG fixture, decode the exported image and compare the ink pixels, including after Undo. Missing code or required fixture fails the task check. |
| Playwright with a real-face camera fixture | Use Chromium fake device/UI flags, `--use-file-for-fake-video-capture=<cleared-face.y4m>` and the paired fake audio WAV. Run the production camera adapter and `detectForVideo` through mapper → head pointer → fused `ah` PLACE. Use a trimmed locally cleared clip with long neutral/aim sections and repeatable, matched jaw and voice cues, and validate fixture alignment before assertions. Install a valid test Profile in the browser context before Start. Assert faceFound, cursor displacement, PLACE phase at the saved target, and a closed-jaw negative case. No browser probe or shipping replay hook. The standard faceless fake camera separately verifies startup lock. |
| Playwright plus owner release checks | Check latency, capture lifecycle and zero egress on production output as in §7. Test native/keyboard actions, layout and PNG pixels. T1–T6 supply real-device evidence, separate from proxy regression. [R3/R5/R6/R7/R13–R17][requirements] |

`vj-test-builder` owns unit/property, harness and browser tests. Implementers own the implementation paths. The coordinator owns gate and deployment config. [Structure][ownership]

### Gate contract · Coordinator Day 1 step 0

1. Run `scripts/gate.sh <task-id> [--base <git-ref>]` against current task metadata. Expand aggregate tasks to their listed subtasks.
2. Include changed and untracked task files, enforce `Owns:`, reject `any` in owned source and run scoped typecheck/import checks.
3. Verify each required `Paired:` test exists and passed against the same implementation. Run scoped unit/property tests and only associated Playwright specs.
4. Run configured review on the task diff. Full browser/egress and submission evidence run at their dedicated checkpoints.
5. Emit READY only when required checks pass, otherwise BLOCKED, to `docs/evidence/gates/<task-id>-<timestamp>.json`; include scopes, evidence paths, exit status and reasons. Exit zero only for READY.
6. Missing code/tests/tools block the task. PENDING is reserved for absent owner evidence, reported separately from task status.
7. Until the scoped rewrite works, targeted checks may record a provisional slice smoke result. Keep task status open. [Existing gate][gate-script] · [R6/R16][requirements]

## 6. Performance and thread placement

Start with the capture-only worklet, main-thread DSP and CPU-delegate `detectForVideo`. Take one newest video frame per callback and drop superseded frames. Batch `WORKLET_BATCH_SAMPLES` (~100 messages/s at 16 kHz) into transferable buffers, carrying the first sample index across quantum boundaries. Use bounded staging and reset framer, gate and joins after a stale backlog or gap. Reuse scratch and FFT, cache layout, and coalesce paint. [R3/R13][requirements]

- **T1 budget.** At 30 fps a 25 ms inference leaves about 8 ms of a frame interval for other work. This is a planning estimate. Measure p95 inference ≤25 ms, ≥24 camera and ≥98 audio frames/s and ≤3 stalls longer than 50 ms over 60 s on the target laptop. Log delegate, backlog and drops. [R13.11][requirements]
- **Frame decision latency.** Sum sample buffering (25 ms), audio-clock queue time to receipt and receipt-to-decision time for each frame, then compute P95 (target ≤100 ms). Log invalid intervals and coverage. Command latency and A/V alignment are separate. [R3.4–R3.6][requirements]
- **Escalate on measured misses.** Profile both devices with diagnostics idle. If vision dominates, try lower resolution or GPU and rerun pose, T1 and egress checks. If audio queue dominates, try parity-tested DSP in the worklet only if worst render-block compute meets its deadline. Otherwise test one worker with bounded transfers and continuity checks. Preserve event time across thread changes. [ADR-002](adr/ADR-002-audio-thread-and-dsp.md) · [T1 fallback][r3]

## 7. Privacy and local diagnostics

- **Pinned, checked-in runtime.** Build from `apps/web/public/vendor/mediapipe/` with the patched JS module, its required matching WASM loaders and binaries, and the float16/1 Face Landmarker model. Pin H4's `@mediapipe/tasks-vision@1.2.3` as the sole third-party runtime. Record license, upstream integrity and patch from [H4 provenance][vendor-proof]. Disable logger schedule, queue and outbound flush in the vendored JS and keep the source patch outside `public/`. Serve only the patched runtime. No install hook or mutation of installed packages participates in the build. Vendor only used variants; strip non-runtime URL comments if needed before hashing.
- **Build and hosting.** `npm run build` verifies the pinned input manifest, runs Vite, then checks emitted vendor hashes against the frozen manifest and runs Task 13.2's static egress checker on emitted code/assets. Reject unexpected asset hashes or off-origin endpoints. Use this same command in the Vercel build. Coordinator owns the infra/header task and the effective `apps/web/vercel.json`, at the configured Vercel project root. Set `connect-src 'self' blob:` and `script-src 'self' 'wasm-unsafe-eval'` there and in production preview. Serve the worklet same-origin and keep hosting analytics or script injection disabled. [Hosting root][infra] · [R16.1–R16.3][requirements]
- **Release proof.** Run the Task 13.1 browser suite against the exact built `dist` served with the production headers. Verify the served CSP and output hashes in `vite preview` and on the corresponding owner-authorized Vercel preview. Compare the deployed asset manifest to the tested output if hosting rebuilds. Observe cold load, at least 60 s steady with both devices, Stop and page close. Require zero off-origin requests and zero derived payloads, including to same-origin paths. Only static asset requests are allowed. Report failed requests and CSP violations separately and block release on unexpected attempted egress. Record the CPU delegate in the evidence. [R16.2–R16.6][requirements]
- **Local state.** PCM, video frames, landmarks and features stay in transient memory. Validate schema-v2 profile and interface settings before storage. Invalid or schema-v1 profile requires recalibration. Report a failed save and continue with the validated in-memory profile. Store no tuning or ink. The owner log is finite and local: record ordered events with candidate decisions, timing, context/layout and HeadSample metadata to enable replay; surface truncation and gaps. Export JSON and PNG only on user action. [R1/R12/R17/R18][requirements]

## 8. Bench migration

- Reimplement spike MFCC/Gaussian, raw RMS, aligned YIN, asymmetric floor, d² and segment timing in DSP against test-builder fixtures. Use the existing FFT power for SFM. Credit Tokk, Meyda and Tracky Mouse ideas per R6.7. [H4 voicing][h4-voicing] · [CX][cx] · [AG][ag]
- Rebuild `OneEuro`, `latchAt`, `mouthCheck` and `jawStep` as vision/fusion units. Bench nearest-neighbor history can sample from the future, and fallback time follows inference. Use the causal latch and pre-inference clock. [H4 app][h4-app] · [KH][kh]
- The ≈70 KB bench interleaves capture, DSP, pose, drawing and rendering in shared mutable `S/P/D/C` and `window.__h4`, which guided tests mutate. Replace that coupling with fixtures and typed reducers. The rainy-run results lack aligned PCM, and a resource counter cannot prove shutdown privacy. [H4 tests][h4-tests] · [H4 README][h4-readme]

## 9. Three-day build order

| Checkpoint | Implementation and proof |
|---|---|
| **Day 1, step 0** | Coordinator scopes the gate per §5 before Task 1. Kiro `vj-spec` folds in the change list below and publishes staged ownership, dependencies and test pairs. `vj-test-builder` prepares scaffold checks and the 8.5 fixtures against the agreed stubs. |
| **Day 1, slice** | Scaffold the minimum public APIs. Start with array inputs and a valid synthetic profile in test composition. Build pure drawing (7.2) before routing (7.1), wire the shell and PNG, then swap in live sources (6.1–6.3). Use the pinned camera, head mapping, causal latch and audio clock. Run the paired hash/static scanner in the Day 1 build. Reimplement the spike's MFCC/pooled Gaussian for the three classes, with raw energy, YIN voicing, voiced burst timing and jaw gating for `ah`. Give the live path a minimal local calibration flow using actual silence/head/mouth capture and taught `ah/ee/oo` plus a validated profile. Stub HUD/tuning UI. |
| **End of Day 1** | On the demo laptop, Start → calibrate → camera/head aim → voiced `ah` at A and B → one Line → Undo → create a Line again and export PNG. Use fixed Line arm, Undo and Export controls. Pair this with 8.5 deterministic replay and pixel checks. Synthetic profiles stay in test composition. Broader tasks may still be open. Run the combined hardware timing/privacy smoke as soon as both sensors are live. |
| **Day 2** | Finish Menu/tool/colour/size, Circle, `ee`/qualified `oo`, Voice-Rest calibration and delayed veto. Polish calibration and separability, complete d²/SFM, and add tuning commits, HUD and the P1 robustness tab in that order. Run recorded-face regression, full browser egress and owner T1/T3. Freeze settings before held-out scoring. |
| **Day 3** | Finish UI/contrast, regression, T1–T6 (including delayed T6), release evidence, owner PNG and video. Use the owner cut order. Report unmeasured acceptance. [Tasks][tasks] · [Owner gates][requirements] · [Cut order][r3] |

## Spec change list

**Kiro `vj-spec` · Day 1, step 0, before Task 1.** Consolidated spec-debate proposal for requirements, design, tasks and stubs. [Revision 2][requirements] · [Review findings][review-v2]

| Spec location | Exact change requested |
|---|---|
| Requirements Glossary and **R14.8** | Define **Vision_Library** as pure `packages/vj-vision` for geometry and Head_Pointer. Add **Fusion_Library** as pure `packages/vj-fusion` for Fusion and Jaw_Gesture, and **Contracts** as type-only `packages/vj-contracts`. R14.8 should place Command_Detector in DSP_Library and Fusion/Jaw_Gesture in Fusion_Library, deterministic from supplied inputs. Define Command as the existing three-value union, Command_Event as the §2 record, and Rejection as reason plus optional typed detail. R11.6's theme isolation also covers Fusion/Contracts. |
| Design overview, package graph, interfaces and properties | Add both workspaces and the dependency table. Move Fusion/Jaw_Gesture APIs and their property ownership from Vision to Fusion. Put shared types and command envelopes in Contracts; keep audio and head types in their respective packages. Use §2 signatures and flat HeadSample JSON. Document LayoutSnapshot, closed reducer/effect protocol, web import checks, AudioProfile and the composite Profile, with optional validated Voice-Rest readiness, and owner log schema with dispatch order, profile/config revisions, mode/layout and clock provenance. Label audio-only scores; use synchronized fused events for owner command acceptance. |
| Tasks 1/2/4/5 `Owns:` + scaffold | **1.1** add `packages/{vj-fusion,vj-contracts}/{package.json,tsconfig.json}`, Fusion's Vitest config and web pure tsconfig. **1.2** add `packages/vj-contracts/src/index.ts`. **1.3** add `packages/vj-dsp/src/voicing.ts` to typed stubs. **1.4** own explicit Vision stub files and `packages/vj-fusion/src/{index,types,history,fusion,jaw}.ts` as stubs. **2.1** add `packages/vj-fusion/test/scaffold*.test.ts`, check Contracts is type-only, and cover §1 import edges and §2 constants. **3.1** add `packages/vj-dsp/src/voicing.ts`. **4.1** remains Vision geometry/head. **4.2** replace `packages/vj-vision/src/fusion.ts` with `packages/vj-fusion/src/{history,fusion,jaw}.ts`. **5.5** use `packages/vj-vision/test/{head,geometry}*.test.ts` plus `packages/vj-fusion/test/{fusion,jaw}*.test.ts`; pair the Vision subset with 4.1 and Fusion subset with 4.2. |
| Tasks 3/6/7/8/11/13 `Owns:` + graph | **3.4** keeps DSP `profile.ts` for audio parameters. **6.3** owns pipeline; **6.4** owns composite profile validation/storage and calibration. **7.1** add `apps/web/src/{model,layout}/**`; stage types as part of **1.5**, then pure **7.2** drawing precedes **7.1** runtime routing. **7.2** owns both `draw/model/**` and `draw/render/**`. **8.1** add mapper JSON cases, paired clock/join tests and recorded-face e2e fixtures/spec (pair with 6.1/6.3). **8.5** becomes Day 1 slice test. **11.3** move the DOM panel to `apps/web/src/ui/tuningPanel.ts`, after 7.3. Stage work and pair scopes per §9. |
| Design clocks/constants and R18.3/R4.11 | Replace the first-block clock rule with §2. Add all named scheduling thresholds and their test mappings. R18.3 should specify that a committed control change applies on the next relevant sample, with one log record per changed value. R4.11 should display the latest per-frame reading at most once per animation frame and retain the existing announcement restrictions. |
| R16 and tasks 6.2/13.1/13.2 | Replace postinstall wording and `Owns:` paths in 6.2 with `apps/web/public/vendor/**`, `tools/vision-patch/**`, build integration and preview CSP. Schedule Task 13.2’s checker and emitted-hash tests before the first Day 1 production build. Task 13.1 asserts CSP on production output, then checks the same release on Vercel preview. Give a separate Coordinator infrastructure task `Owns: apps/web/vercel.json`, paired with 13.1. Preserve exact pin, privacy indicator copy and release blocks. |
| R1.4–R1.6/R13.4/R14.10/R18.2 and Task 2.2 | Put each countdown inside the preceding quiet/rest period to make 2 s + 3 × (7 s + 2 s) = 29 s, and document retries separately. Teaching uses model-free duration, gate quality and mouth evidence before classifier/d² exists. State monotonicity for the static horizontal mapping and test stateful filtering/leash separately. Keep the ordered reason union and use `locked-out` plus `detail: 'speech-veto'`. Tie tunable yaw lock to selected range plus the existing 6° margin, preserving 28° default, and leave the pitch lock tied to its configured baseline. Task 2.2 and design harness use generated PCM with frozen spike-oracle output until redistribution rights for `m01_cal.wav` are established. |
| R14.1–R14.2 burst accounting and spec size | Spell out voiced duration, internal gaps, denominator and abstentions before freezing the contracts. Proposed: count voiced hops for duration; use all hops before the final closing run for voiced fraction; divide votes by all voiced hops (low confidence abstains); average posterior/d² to the winner over voiced hops. Kiro trims the 115,497-byte spec toward the 90 KB brief target and records the count. [Historical review][review] |

**Coordinator · Day 1, step 0.** Update the steering package list, ownership and gate documentation to match the four workspace boundaries (three logic packages and the contracts package), then implement §5 in the gate. Coordinate test-builder pairing and the hosting task with Kiro. [Structure][ownership]

## Proposed ADRs

- [ADR-008 · Multimodal domain and adapter boundaries](adr/ADR-008-multimodal-domain-boundaries.md)
- [ADR-009 · Shared capture time and bounded scheduling](adr/ADR-009-capture-time-and-scheduling.md)
- [ADR-010 · Target routing, drawing operations and PNG](adr/ADR-010-target-routing-and-drawing.md)
- [ADR-011 · Confirmation detectors and session state](adr/ADR-011-confirmation-and-session-state.md)
- [ADR-012 · Multimodal replay and acceptance evidence](adr/ADR-012-multimodal-replay-and-acceptance.md)
- [ADR-013 · Patched self-hosted vision runtime](adr/ADR-013-self-hosted-vision.md)
- [ADR-014 · Local profile, tuning and owner evidence](adr/ADR-014-local-profile-and-evidence.md)

[requirements]: ../../../.kiro/specs/vocal-joystick/requirements.md
[spec-design]: ../../../.kiro/specs/vocal-joystick/design.md
[tasks]: ../../../.kiro/specs/vocal-joystick/tasks.md
[ownership]: ../../../.kiro/steering/structure.md
[gate-script]: ../../../scripts/gate.sh
[review]: ../../spec-debate/review-mm.json
[review-v2]: review-v2.json
[infra]: ../../../infra/README.md
[r3]: ../../../kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md
[cx]: ../../../kiroween-research/runs/2026-11-30-filter-tuning/cx/findings.md
[ag]: ../../../kiroween-research/runs/2026-11-30-filter-tuning/ag/findings.md
[kh]: ../../../kiroween-research/runs/2026-11-30-filter-tuning/kh/findings.md
[h4-prompt]: ../../experiments/h4/PROMPT-v2.md
[h4-readme]: ../../experiments/h4/README.md
[h4-app]: ../../experiments/h4/app.js
[h4-tests]: ../../experiments/h4/tests.js
[h4-voicing]: ../../experiments/h4/voicing.js
[vendor-proof]: ../../experiments/h4/vendor/mediapipe/PROVENANCE.md
