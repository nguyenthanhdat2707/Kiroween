# Design Document

## Overview

Vocal Joystick Web v1 is multimodal (owner-approved 2026-11-30, `kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md`; its "Phạm vi ngoài v1" lists what v1 excludes). The head is an absolute pointer. Three self-taught short sounds, default "ah", "ee", "oo", give PLACE, MENU and CANCEL. A sound becomes a Command only after the layered audio gate, a class match and a fused mouth movement with a valid head aim. The cursor position is latched from just before the sound began, so speaking does not drag the point. Voice-Rest replaces "ah" with a silent mouth open-and-close (R10). Camera and microphone data stay in memory, and the self-hosted vision model never calls its vendor (R16).

- `packages/vj-dsp` (pure TS): framing, MFCC, level, YIN voicing, spectral flatness, floor, gate, classifier, Command_Detector, calibration, separability, fixtures, evaluation, verdict, sweeps, and the constants module.
- `packages/vj-vision` (pure TS): Head_Pointer, geometry, Fusion, Jaw_Gesture.
- `apps/web`: device adapters, pipeline, session, calibration controller, stores, VoiceDraw, HUD, owner log, Tuning_Panel, Robustness_Test, theme, screens.

The MFCC reference is `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js` (R6.1). Gate and pointer values come from `docs/experiments/h4/PROMPT-v2.md` (owner-approved); its evidence is `kiroween-research/runs/2026-11-30-filter-tuning/{cx,ag,kh}/findings.md` (cx voicing gate and floor, ag corrections, kh pointer smoothing). All values are **initial** and unmeasured on the combined build. Task 1 commits typed stubs of every signature below, with paired tests; an interface change is made here first.

### Reused ideas: re-implemented, credited

No file is copied. Each function carries `// credit: <repo> (<licence>) <path>, re-implemented, credited`; `tools/harness/check-credits.mjs` fails when a function in `CREDITED_FUNCTIONS` lacks it (R6.7).

| Function | Idea from | Licence |
|---|---|---|
| `yinVoicing` | Tokk `core/continuous/pitch.ts` (YIN, 40 ms, 1 − CMND) | MIT |
| `stepNoiseFloor` | Tokk `core/segment.ts` (floor falls at once, rises with a time constant) | MIT |
| `mahalanobisD2`, `d2Rejected` | Tokk `core/classify/knn.ts` (per-label p95 distance × 1.5) | MIT |
| `spectralFlatness` | Meyda `spectralFlatness` | MIT |
| `stepHeadPointer` | Tracky Mouse `headTiltYawRange` and dead-band | MIT |

## Architecture

```mermaid
graph TB
  K[constants] --> F[framer, mfcc, level, yin, flatness]
  F --> G[floor + voice gate] --> B[Command_Detector]
  F --> M[gaussian, calibration, separability] --> P[profile]
  H[Head_Pointer] --> U[Fusion, Jaw_Gesture]
  F --> A[web: adapters] --> PL[pipeline] --> S[session] --> D[VoiceDraw, HUD, log, UI]
  B --> PL
  U --> PL
  TP[Tuning_Panel] --> PL
```

`theme/` imports nothing from the pipeline, `@vj/dsp` or `@vj/vision` (R11.6). `apps/web` uses the libraries only through those package names; `@vj/vision` imports `@vj/dsp` for types and constants only.

Per frame: the mic yields Frames (energy, voicing, flatness, MFCC); every camera result is a Head_Sample that drives the cursor; at Burst end the Command_Detector yields a candidate or a Rejection_Reason; Fusion joins the candidate with Position_History and mouth channels into one Command_Event (raw and latched position) or a Rejection_Reason; the session routes it (R8), steps VoiceDraw (R9), HUD (R15) and the log (R17).

### Design decisions

**Position and command meet only in Fusion.** Sounds never move the cursor (R14).

**Layered audio gate (R4).** Per 10 ms hop: (1) `Frame_Energy` on raw PCM before pre-emphasis; (2) Noise_Floor seeded with the p70 of the 2 s silence, updated only while the gate is closed and voicing is below `YIN_OPEN_SCORE`, falling at once and rising with time constant `FLOOR_RISE_MS`; (3) open at energy ≥ floor + `ENERGY_OPEN_DB` and voicing ≥ `YIN_OPEN_SCORE`, hold at energy ≥ floor + `ENERGY_OPEN_DB` − `ENERGY_HYST_DB` and voicing ≥ `YIN_HOLD_SCORE`; (4) at Burst end: voiced fraction ≥ `VOICED_FRAC_MIN`, median flatness over 250–3500 Hz (FFT bins 8–112) ≤ `SFM_VETO`, mean d² ≤ `D2_FACTOR` × the class p95; (5) a gate open for `BURST_STUCK_MS` closes, the Burst is rejected, the floor resumes. Voicing is YIN on the latest 640 raw samples over lags 40–200 (80–400 Hz): the score is 1 − CMND at the first dip below the applicable threshold (`YIN_OPEN_SCORE` while the gate is closed, `YIN_HOLD_SCORE` while it is open), walked down to its local minimum, and 0 if CMND never dips below it. The first-local-minimum rule is not used: it rejects harmonic vowels (the first minimum at a sub-period lag scores 0.45 while the true period scores 0.99), whereas the dip rule passed 40/40 synthetic vowels and 0/40 noise (BUILD-ROOM 13:12; `docs/spec-debate/DECISION-dsp-day1.md` item 1). The Framer does not know the gate state, so each RawFrame carries both scores and the gate and tracker read the one for the current state. The floor does not learn from a neutral face (ag challenge #4).

**Head pointer (R13).** With `rel` = angle minus Neutral_Pose, yaw increasing toward the stage right: `x = W·(yawRel + YAW_RANGE_DEG)/(2·YAW_RANGE_DEG)`, `y = H·(PITCH_UP_DEG − pitchRel)/(PITCH_UP_DEG + PITCH_DOWN_DEG)`, angles filtered by One Euro in degrees. **Anchor:** the Neutral_Pose maps to y = 10/24 = 41.7% of the stage height from the top, 8.3 percentage points above the vertical centre; there is no separate anchor constant. The Leash moves the displayed point only when the filtered target is more than `LEASH_PX` away. A face with inter-ocular distance (landmarks 33–263) below `MIN_IOD_PX` is faceFound false. Face-lost timers start at the first faceFound sample after the streams start (start-up grace).

**Calibration cannot be skipped (R1.14).** Without a valid Profile the session disables voice and mouth sources, shows the banner and offers quick calibration. A high Silence_Level only warns.

**Owner acceptance versus gate.** `scripts/gate.sh <task-id>` returns READY or BLOCKED per task, scoped to its `Owns:` paths, with paired tests required. `Owner_Acceptance_Verdict` (`docs/evidence/gates/owner-acceptance.json`) is PENDING, PASS or FAIL from `owner` reports only (R5.3–R5.5); `proxy` reports never change it. The submission gate (R6.6) also needs a Voice_Studio PNG in `docs/evidence/demo/` and R16. PENDING means data that does not exist yet (owner Fixtures, demo PNG); a missing test or failing code is BLOCKED, never PENDING.

**Self-hosted vision (R16).** `@mediapipe/tasks-vision` is the one runtime dependency: it provides in-browser face landmarks, the facial transformation matrix and blendshapes, and `tech.md` forbids a server alternative (no other engine was compared). Task 6.2 pins one exact version, copies wasm and the `.task` model to `apps/web/public/vision/`, and applies `tools/vision-patch/remove-usage-logger.patch` on `postinstall`. `check-vision-egress.mjs` fails the build when `odml.pa.googleapis.com` or another non-same-origin URL is in the Vision_Runtime output. CSP: `connect-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'`. The pinned version's behaviour is verified by the R16.4 test, not assumed from upstream issue #6407 (a user report on v1.2.2).

**Clocks (R3.6).** `audio/clock.ts` maps a worklet sample index to the monotonic clock as `t0 + index/16000`, with `t0` = `performance.now()` at the first block minus the block duration. Camera results use the capture time if the browser provides it, else the frame time plus the logged proxy offset.

## Constants module

`packages/vj-dsp/src/constants.ts` exports `CONSTANTS` (groups `dsp`, `gate`, `burst`, `head`, `fusion`, `voiceRest`, `hud`, `ui`), `TUNABLES` (name → `{initial, min, max}`) and `TUNING_STEP`. No other file declares a numeric threshold. Values are **initial** (PROMPT-v2 or final-design §2) unless marked *fixed* or *proposed* (no source; reason given). Tuning steps: T1 performance and egress, T2 command accuracy, T3 pointer and click offset, T4 spurious commands, T5 task time and voice load, T6 fatigue; RT1–RT6 are the Robustness_Test steps of R19.

| Group | Constants (initial) | Step |
|---|---|---|
| dsp, *fixed* | `SAMPLE_RATE_HZ`=16000, `FRAME_LENGTH`=400, `HOP_LENGTH`=160, `PRE_EMPHASIS`=0.97, `FFT_SIZE`=512, `MEL_FILTER_COUNT`=26, `CEPSTRUM_COUNT`=12, `VARIANCE_FLOOR_EPSILON`=1e-3 | none (R6.1, R6.3) |
| voicing | `VOICING_WINDOW_SAMPLES`=640, `YIN_LAG_MIN`=40, `YIN_LAG_MAX`=200, `SFM_MIN_HZ`=250, `SFM_MAX_HZ`=3500 | RT1, RT4 |
| gate | `ENERGY_OPEN_DB`=8 (4–14), `ENERGY_HYST_DB`=3 (1–6) | RT1–RT3, T4 |
| gate | `YIN_OPEN_SCORE`=0.82 (0.78–0.90), `YIN_HOLD_SCORE`=0.72 (0.65–0.77, at least 0.05 below open) | RT1–RT4 |
| gate | `FLOOR_RISE_MS`=1000, `FLOOR_SEED_PERCENTILE`=0.70, `SILENCE_MS`=2000, `NOISE_WARN_DBFS`=−50 | RT1 |
| gate | `VOICED_FRAC_MIN`=0.6 (0.3–0.9), `D2_FACTOR`=1.5 (1.0–3.0), `D2_PERCENTILE`=0.95, `BURST_STUCK_MS`=1500 | RT1–RT4 |
| gate | `SFM_VETO`=0.5 (toggle; absolute median spectral flatness over 250–3500 Hz; used by the Day-1 tracker, R4.5 and Property 11). Task 12.2 replaces it with the room-relative check and removes this constant | RT1, RT2 |
| gate, *proposed* | `CONFIDENCE_THRESHOLD`=0.5 (a per-Frame vote floor; 0.5 excludes a two-class tie) | T2 |
| gate, *proposed* | `STALL_TIMEOUT_MS`=500 (five times the 100 ms latency target of R3.5) | T1 |
| burst | `END_SILENCE_MS`=60, `PRE_SILENCE_MS`=300, `MIN_BURST_MS`=120, `MAX_BURST_MS`=400, `VOTE_FRACTION`=0.6, `MEAN_POSTERIOR_MIN`=0.75, `COMMAND_LOCKOUT_MS`=400 | T2, T4 |
| calibration | `TEACH_BURSTS`=5, `COUNTDOWN_MS`=1000, `REST_MS`=2000, `FACE_FOUND_MIN`=0.8 | T2 |
| calibration, *proposed* | `CAPTURE_TIMEOUT_MS`=7000 (fits 5 bursts at 1.5 s spacing; total 2000 + 3 × 9000 = 29 s, R1.6), `SEPARABILITY_THRESHOLD`=0.3 (replaced by the value derived on Tuning_Takes, R2.3) | T2 |
| head | `YAW_RANGE_DEG`=22 (15–35), `PITCH_UP_DEG`=10, `PITCH_DOWN_DEG`=14, `TURN_LOCK_DEG`=28 | T3, RT6 |
| head | `ONE_EURO_MIN_CUTOFF_HZ`=0.5 (0.1–2), `ONE_EURO_BETA`=0.05 (0–0.2), `ONE_EURO_DCUTOFF_HZ`=1, `LEASH_PX`=4 (0–10), `MAGNET_PX`=24 (0–24), `MIN_IOD_PX`=36 | T3, RT5 |
| head | `CAMERA_WIDTH`=640, `CAMERA_HEIGHT`=480, `CAMERA_FPS`=30, `FACE_LOCK_MS`=120, `FACE_REST_MS`=500, `WORK_ZONE_REST_MS`=1000, `RECENTRE_HOLD_MS`=1000 | T1, T3 |
| fusion | `LATCH_LEAD_MS`=100 (swept 0/100/150), `POSITION_HISTORY_MS`=1000, `LATCH_HOLD_MS`=100, `MOUTH_WINDOW_MS`=200, `CHANNEL_MOTION_FRACTION`=0.25 | T3 |
| voiceRest | `ARM_FRACTION`=0.5, `RESET_FRACTION`=0.25, `JAW_MIN_MS`=250, `JAW_MAX_MS`=600, `JAW_RESET_HOLD_MS`=100, `VETO_LEAD_MS`=300 | T3–T5 |
| hud | `HUD_WINDOW_MS`=120000, `HUD_COMMANDS_PER_MIN`=10, `HUD_OPEN_FRACTION`=0.10 | T5, T6 |
| ui, *proposed* | `MIN_TARGET_PX`=70 (large enough for a head pointer with 4 px leash and 24 px magnet; fits a 4 × 3 Menu grid at 1366 × 768), `SHAPE_MIN_PX`=40 (no zero-length shape), `STAGE_MIN`=1366×768, `PNG_SAVED_MS`=3000 | T5 |

Removed because neither source has them: `Release_Headroom_dB`, `Gate_Margin_dB`, `Pitch_Anchor_Deg`, Work_Zone yaw ±20°. `Entry_Level` = floor + `ENERGY_OPEN_DB`; `Release_Level` = Entry_Level − `ENERGY_HYST_DB`; both move with the floor.

**Rejection order (R14.10), first failing check wins:** `low-energy` (a voiced run ≥ `MIN_BURST_MS` that never reached Entry_Level), `mode-changed`, `locked-out`, `pre-silence`, `too-long`, `too-short`, `unvoiced`, `flat-spectrum`, `not-calibrated-sound` (winning class under `VOTE_FRACTION` of votes), `low-confidence` (mean posterior under `MEAN_POSTERIOR_MIN`), `unknown-d2`, `face-invalid` (includes no valid history sample), `no-mouth`.

## Components and Interfaces

Task 1 stubs every signature (bodies throw `NotImplemented`). Types not listed (`Point`, `StageBounds`, `NeutralPose`, `AppMode`, `Tool`, `Phase`, `TargetId`) are the obvious records.

### `packages/vj-dsp`

```typescript
export type Command = 'PLACE' | 'MENU' | 'CANCEL';
export type RejectionReason = 'low-energy'|'unvoiced'|'flat-spectrum'|'unknown-d2'|'too-short'|'too-long'|'pre-silence'
  |'low-confidence'|'no-mouth'|'face-invalid'|'locked-out'|'mode-changed'|'not-calibrated-sound';
export const REJECTION_ORDER: readonly RejectionReason[];            // as documented above
export type Mfcc12 = readonly [number,number,number,number,number,number,number,number,number,number,number,number];
export interface RawFrame { index: number; energyDb: number; voicing: number /* at YIN_OPEN_SCORE */; voicingHold: number /* at YIN_HOLD_SCORE */; flatness: number; mfcc: Mfcc12; queueMs: number; }
export interface GateParams { energyOpenDb: number; energyHystDb: number; yinOpenScore: number; yinHoldScore: number; floorRiseMs: number;
  voicedFracMin: number; sfmVeto: number | null; d2Factor: number; burstStuckMs: number; }
export interface BurstParams { minBurstMs: number; maxBurstMs: number; endSilenceMs: number; preSilenceMs: number; voteFraction: number;
  meanPosteriorMin: number; confidenceThreshold: number; commandLockoutMs: number; }
export const DEFAULT_GATE_PARAMS: GateParams; export const DEFAULT_BURST_PARAMS: BurstParams;   // from CONSTANTS

export function createStreamingFramer(onFrame: (f: RawFrame) => void): { push(s: Float32Array, queueMs?: number): void };
export function frameWholeSignal(s: Float32Array): readonly RawFrame[];
export function expectedFrameCount(n: number): number;               // floor((n-400)/160)+1, else 0
export function frameEnergyDb(raw: Float32Array): number;            // the one Frame_Energy (R4.1)
export function yinVoicing(window640: Float32Array, threshold: number): number;   // credited; first dip below `threshold`, walked to its local minimum, 0 if none
export function spectralFlatness(power512: Float32Array): number;    // bins 8..112, credited
export function percentileNearestRank(v: readonly number[], p: number): number;
export function stepNoiseFloor(floorDb: number, energyDb: number, voicing: number, gateOpen: boolean, dtMs: number, p: GateParams): number;
export function stepVoiceGate(prevOpen: boolean, energyDb: number, voicing: number, floorDb: number, p: GateParams): boolean;

export interface GaussianModel { means: readonly Mfcc12[]; variance: Mfcc12; }                 // 3 classes, pooled diagonal
export interface ClassificationResult { argmaxClass: 0|1|2; posteriors: readonly [number,number,number]; confidence: number; }
export function trainGaussianModel(s: readonly { classIndex: 0|1|2; mfcc: Mfcc12 }[]): GaussianModel;
export function classify(m: GaussianModel, x: Mfcc12): ClassificationResult;
export function mahalanobisD2(m: GaussianModel, classIndex: 0|1|2, x: Mfcc12): number;         // credited

export interface BurstFrame { centerMs: number; gateOpen: boolean; energyDb: number; voicing: number; flatness: number; mfcc: Mfcc12; }
export type CommandCandidate = { ok: true; onsetMs: number; endMs: number; command: Command } | { ok: false; onsetMs: number; endMs: number; reason: RejectionReason };
export interface BurstTracker { push(f: BurstFrame, silenceBeforeMs: number): CommandCandidate | null; reset(): void; }
export function createBurstTracker(p: Profile, g: GateParams, b: BurstParams): BurstTracker;    // the Command_Detector; applies REJECTION_ORDER

export interface PairDistance { a: 0|1|2; b: 0|1|2; distance: number; }
export function createCaptureTracker(g: GateParams, b: BurstParams, floorDb: number): { push(f: BurstFrame): { state: 'open'|'accepted'|'too-short'; accepted: number }; voicedMfccs(): readonly Mfcc12[] };
export function calibrateFromSignal(s: Float32Array, t: LabelTrack, labels: readonly [string,string,string], g: GateParams, b: BurstParams, sepThreshold: number): { ok: true; draft: DraftProfile } | { ok: false; classIndex: 0|1|2; label: string; accepted: number };
export function finalizeProfile(d: DraftProfile, continueDespiteWarning: boolean): Profile;
export function calibrationMaxDurationMs(): number;                  // 29000
export function bhattacharyyaDistance(mA: Mfcc12, vA: Mfcc12, mB: Mfcc12, vB: Mfcc12): number;   // (1/8) sum (mi-mj)^2 / var
export function pairwiseSeparability(m: GaussianModel): readonly PairDistance[];                   // exactly 3
export function separabilityWarnings(p: readonly PairDistance[], threshold: number): readonly PairDistance[];

export interface MouthAmplitude { jawOpen: number; mouthStretch: number; mouthPucker: number; }
export interface Profile { schemaVersion: 2; classes: readonly { command: Command; label: string }[]; model: GaussianModel;
  d2P95: readonly [number,number,number]; trainingBurstCounts: readonly [number,number,number]; silenceLevelDb: number;
  neutralPose: { yawDeg: number; pitchDeg: number }; mouthBaseline: MouthAmplitude; comfortableAmplitude: MouthAmplitude; lowSeparabilityFlag: boolean; }
export function serializeProfile(p: Profile): string;
export function parseProfile(json: string): { ok: true; profile: Profile } | { ok: false; error: string };     // never throws

export interface LabelTrack { meta: { fixtureId: string; source: 'owner'|'proxy'; takeSet: string; takeId: string };
  segments: readonly { startMs: number; endMs: number; label: 'PLACE'|'MENU'|'CANCEL'|'silence'|'speech-negative' }[]; }
export function parseLabelTrack(json: string): { ok: true; track: LabelTrack } | { ok: false; error: string; segmentIndex: number | null };
export function serializeLabelTrack(t: LabelTrack): string;
export function evaluateFixture(samples: Float32Array, t: LabelTrack, p: Profile, g: GateParams, b: BurstParams): EvaluationReport;   // FAIL if no labelled burst
export function silenceCheck(samples: Float32Array, p: Profile, g: GateParams, b: BurstParams): { events: number };
export function validateTakeSeparation(sets: readonly { takeId: string; takeSet: string }[]): { ok: boolean; errors: readonly string[] };
export function ownerAcceptanceVerdict(heldOut: readonly EvaluationReport[], speech: EvaluationReport | null, rec: ThresholdsRecord | null): { verdict: 'PENDING'|'PASS'|'FAIL'; reasons: readonly string[] };
export function sweepGateParams(/* Tuning_Takes, silence Fixtures, base */): ThresholdsRecord['entries'];     // R4.10, Node only
export function sweepBurstParams(/* Tuning_Takes, Speech_Negative_Fixture, base */): ThresholdsRecord['entries'];
export function deriveSeparabilityThreshold(obs: readonly { distance: number; confusion: number }[], budget: number, fallback: number): number;
```

`EvaluationReport` is `{status:'FAIL', reason}` or `{status:'OK', fixtureSource, commandAccuracy, perClass, spuriousPerMinute, cancelCount, rejections, p50LatencyMs, baselines}`.

### `packages/vj-vision`

```typescript
export interface HeadSample { tMs: number; yawDeg: number; pitchDeg: number; jawOpen: number; mouthStretch: number; mouthPucker: number; faceFound: boolean; }
export interface HeadPointerParams { yawRangeDeg: number; pitchUpDeg: number; pitchDownDeg: number; minCutoffHz: number; beta: number; dCutoffHz: number; leashPx: number; }
export function matrixToYawPitch(m: Float32Array | readonly number[]): { yawDeg: number; pitchDeg: number };
export function blendshapesToMouth(b: ReadonlyMap<string, number>): MouthAmplitude;
export function faceFoundFromIod(iodPx: number, minIodPx: number): boolean;                    // R13.13
export function stepHeadPointer(s: HeadPointerState, x: HeadSample, n: NeutralPose, st: StageBounds, p: HeadPointerParams): HeadPointerState;   // credited
export function headPointerPosition(history: readonly HeadSample[], n: NeutralPose, st: StageBounds, p: HeadPointerParams): Point;   // fold of stepHeadPointer
export type FaceState = 'waiting' | 'ok' | 'locked' | 'rest';                                    // waiting: no faceFound sample since start
export function faceLostState(history: readonly HeadSample[], nowMs: number, lockMs: number, restMs: number): FaceState;
export function inWorkZone(x: HeadSample, n: NeutralPose, turnLockDeg: number): boolean;
export interface CommandEvent { tMs: number; onsetMs: number; command: Command; source: 'voice'|'mouth'; rawPosition: Point; latchedPosition: Point; }
export function fuseCandidate(history: readonly HeadSample[], onsetMs: number, commitMs: number, latchLeadMs: number,
  required: readonly (keyof MouthAmplitude)[], comfortable: MouthAmplitude, motionFraction: number):
  { ok: true; event: Omit<CommandEvent,'command'|'source'> } | { ok: false; reason: 'face-invalid'|'no-mouth' };
export function createJawGestureDetector(comfortableJawOpen: number, p: { armFraction: number; resetFraction: number; vetoLeadMs: number }):
  { push(x: HeadSample, voicedAtMs: number | null, inZone: boolean): { state: 'idle'|'arming'|'rejected'|'committed'; progress?: number; reason?: RejectionReason; onsetMs?: number }; reset(): void };
```

### `apps/web/src`

```typescript
export interface FrameSource { start(): Promise<void>; stop(): void; onFrame(l: (f: RawFrame) => void): () => void; onStall(l: () => void): () => void; }
export function createMicFrameSource(deps?: MicDeps): FrameSource;       // AEC/NS/AGC false, AudioContext({sampleRate:16000}); MicError(cause)
export function createArrayFrameSource(samples: Float32Array, block: number): FrameSource;
export function isStalled(lastBlockMs: number | null, nowMs: number, timeoutMs: number): boolean;
export interface CameraSource { start(): Promise<void>; stop(): void; onSample(l: (s: HeadSample) => void): () => void; onStall(l: () => void): () => void; }
export function createCameraSource(deps?: CameraDeps): CameraSource;     // 640x480@30, VIDEO mode, newest frame wins, IOD rule
export function createArrayCameraSource(samples: readonly HeadSample[]): CameraSource;

export type PipelineEvent = { kind: 'command'; event: CommandEvent } | { kind: 'rejected'; reason: RejectionReason; tMs: number } | { kind: 'cursor'; point: Point }
  | { kind: 'frame'; energyDb: number; floorDb: number; voicing: number; flatness: number; cls: ClassificationResult; gateOpen: boolean } | { kind: 'face'; state: FaceState };
export interface RuntimePipeline { start(): Promise<void>; stop(): void; onEvent(l: (e: PipelineEvent) => void): () => void; setTuning(name: TunableName, v: number): void; }
export function createRuntimePipeline(audio: FrameSource, camera: CameraSource, profile: Profile | null, now: () => number): RuntimePipeline;   // null profile: no command source (R1.14)

export interface Session { dispatch(e: PipelineEvent | UiEvent): void; state(): SessionState; effects(l: (e: AppEffect) => void): () => void; }   // DOM-free
export function createSession(stage: StageBounds, hasProfile: boolean): Session;
export function transition(m: AppMode, e: AppEvent): { mode: AppMode; effects: readonly AppEffect[] };
export function layoutTargets(screen: Screen, stage: StageBounds, minTargetPx: number): readonly TargetRect[];
export function magnetSnap(p: Point, t: readonly TargetRect[], preview: Point | null, magnetPx: number): Point;

export function placeOnCanvas(s: VoiceDrawState, phase: Phase, p: Point, shapeMinPx: number, tool: Tool): { state: VoiceDrawState; nextPhase: Phase };
export function previewGeometry(s: VoiceDrawState, cursor: Point, tool: Tool): Omit<Operation,'colour'|'width'> | null;
export function selectStyle(s: VoiceDrawState, colour?: string, width?: number): VoiceDrawState;
export function undo(s: VoiceDrawState): VoiceDrawState;
export function renderOperations(g: Canvas2DLike, s: VoiceDrawState, w: number, h: number): void;   // drawing layer only
export function exportCanvasPng(layer: HTMLCanvasElement | OffscreenCanvas): Promise<Blob>;

export interface CalibrationController { start(labels: readonly [string,string,string]): Promise<{ ok: true; draft: DraftProfile } | { ok: false; reason: string }>;
  recordVoiceRestBaseline(): Promise<MouthAmplitude>; onProgress(l: (p: CalibrationProgress) => void): () => void; cancel(): void; }
export interface ProfileStore { save(p: Profile): void; load(): Profile | null; delete(): void; }       // load never throws
export function computeHud(s: readonly { tMs: number; gateOpen: boolean; commandFired: boolean }[], nowMs: number, windowMs: number): { secondsOpenPerMin: number; commandsPerMin: number; warn: boolean };
export interface OwnerLog { append(e: OwnerLogEntry): void; exportJson(): string; }                    // no samples or frames
export function applyTuning(v: TuningValues, name: TunableName, x: number, tMs: number): { values: TuningValues; log: { tMs: number; name: string; old: number; new: number } };   // clamps to range
export function resetTuning(): TuningValues;                                                           // nothing persisted
export function scoreRobustnessStep(step: 'RT1'|'RT2'|'RT3'|'RT4'|'RT5'|'RT6', obs: RobustnessObservation): { pass: boolean; topReasons: readonly RejectionReason[] };   // P1
export function contrastRatio(a: string, b: string): number;                                           // theme/tokens.ts, with CONTRAST_PAIRS
```

The Tuning_Panel (collapsed by default) binds the R18.2 sliders to `applyTuning`, logs each change to the owner log, and shows the One Euro two-step text. The Robustness_Test screen (P1) runs RT1–RT6.

### `tools/harness` (owned by `vj-test-builder`)

Fixture_Recorder; `make-proxy.mjs`; `make-parity-fixture.mjs` (`VJ.featuresOf` on `m01_cal.wav`); `headReplay.mjs` (R5.8: a `HeadSample[]` JSON through `stepHeadPointer` and `fuseCandidate` under Node, and commit positions recomputed from an owner log at `LATCH_LEAD_MS` 0, 100, 150); `check-vision-egress.mjs`; `check-credits.mjs`; `check-theme-imports.mjs`; `owner-verdict.mjs`; `tune.mjs`. **There is no browser probe and no `window.__vjProbe`.** Browser tests read the on-screen text of R4.11 and R8.7.

## Data Models

**Profile** (schema 2, the only derived data stored, R1.9, R12.7): `{ schemaVersion: 2, classes: [{command:"PLACE",label:"ah"}, {command:"MENU",label:"ee"}, {command:"CANCEL",label:"oo"}], model: {means: [3 × 12], variance: [12]}, d2P95: [n,n,n], trainingBurstCounts: [5,5,5], silenceLevelDb, neutralPose: {yawDeg, pitchDeg}, mouthBaseline, comfortableAmplitude, lowSeparabilityFlag }`. Settings hold `reducedMotion` only; tuning values are never stored. **Label_Track:** `{ meta: {fixtureId, source, takeSet, takeId}, segments: [{startMs, endMs, label}] }`, half-open. **ThresholdsRecord:** `docs/evidence/tuning/thresholds.json`. **GateVerdict:** `docs/evidence/gates/<task-id>-<timestamp>.json`, written only by `scripts/gate.sh`. **Owner log:** in memory until `exportJson()`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

PBT applies to the pure logic in `vj-dsp`, `vj-vision` and `apps/web/src/{core,draw,hud,storage,tuning,theme/tokens}`.

### Property 1: Frame stream model and partition invariance
For any stream of N samples and any partition into blocks, the Framer emits `floor((N−400)/160)+1` Frames for N ≥ 400 and none otherwise, identical across partitions.
**Validates: Requirements 3.2**

### Property 2: Streaming equals whole-signal
For any stream, the streaming MFCC_Vectors equal `frameWholeSignal`'s.
**Validates: Requirements 6.2**

### Property 3: Posteriors form a distribution
For any trained model and `Mfcc12`, posteriors lie in [0,1], sum to 1 within 1e-9, `confidence` is their maximum, ties go to the lowest class.
**Validates: Requirements 3.3**

### Property 4: Trainer
For any labelled set with all 3 classes, means are the arithmetic means, the pooled variance is the class-average within-class variance plus 1e-3 and positive, `d2P95` is each class's nearest-rank 95th percentile of its own d², and order does not matter.
**Validates: Requirements 1.8**

### Property 5: Capture tracker closes on bursts
For any Frame sequence, the tracker closes at the burst that reaches `TEACH_BURSTS` or at `CAPTURE_TIMEOUT_MS`; later frames never change `voicedMfccs()`.
**Validates: Requirements 1.5, 1.7**

### Property 6: Profile round trip, parse errors, storage guard
For any valid Profile, parse(serialize(p)) equals p; for any string or wrong shape or schema version, `parseProfile` returns `ok:false` without throwing and `ProfileStore.load` returns `null`; `put` writes only values matching its key's shape.
**Validates: Requirements 1.10, 1.11, 12.7**

### Property 7: Separability
For any two diagonal Gaussians the metric is non-negative, symmetric, 0 for identical parameters and non-decreasing in mean distance under equal variances; any 3-class model gives 3 pairs, warnings are exactly the pairs below the threshold, and continuing despite a warning sets `lowSeparabilityFlag`.
**Validates: Requirements 2.1, 2.2, 2.4**

### Property 8: Stall detection
For any times, `isStalled` is true iff `now − last > timeout`, false before the first block.
**Validates: Requirements 3.8**

### Property 9: Noise floor
For any energy sequence the floor starts at the seed, is frozen while the gate is open or voicing ≥ `YIN_OPEN_SCORE`, falls to a lower energy in one step, and otherwise rises toward a higher energy without overshoot.
**Validates: Requirements 4.2**

### Property 10: Voice gate
For any (energy, voicing) sequence and floor, the gate starts closed, opens iff energy ≥ Entry_Level and voicing ≥ `YIN_OPEN_SCORE`, stays open while energy ≥ Release_Level and voicing ≥ `YIN_HOLD_SCORE`, keeps its state between those levels, and a sequence that never opens it yields no accepted candidate; a voiced run that never reaches Entry_Level may yield exactly one diagnostic `low-energy` rejection (R14.10 precedence). `face-invalid`, `no-mouth`, `mode-changed` and lockout rejections are tested with Fusion (Properties 27–29), not here.
**Validates: Requirements 4.3, 4.4, 4.7**

### Property 11: Burst screening
For any Burst: voiced fraction below `VOICED_FRAC_MIN` gives `unvoiced`; median flatness above `SFM_VETO` (the Day-1 absolute threshold, veto on) gives `flat-spectrum`; a gate open `BURST_STUCK_MS` closes and rejects; Frames below `CONFIDENCE_THRESHOLD` cast no vote.
**Validates: Requirements 4.5, 4.6, 4.8**

### Property 12: Label track round trip and validation
For any valid track parse(serialize(t)) equals t; `endMs ≤ startMs`, a negative time, an unknown label or an overlap gives `ok:false` naming the segment.
**Validates: Requirements 5.1**

### Property 13: Evaluator determinism
For any WAV, track and Profile two runs give identical reports, metrics come only from labelled bursts, no labelled burst gives FAIL.
**Validates: Requirements 5.2**

### Property 14: Take separation
For any assignments, an error is reported iff a `takeId` is in two take sets.
**Validates: Requirements 5.7**

### Property 15: Verdict independence from proxy evidence
For any reports and record, the verdict is PENDING with no `owner` report, else PASS iff every owner report meets R5.3–R5.5; `proxy` reports never change it.
**Validates: Requirements 5.9**

### Property 16: Parity with the Spike_Reference
For every Frame of the Parity_Fixture each c1..c12 is within 1e-5 of the reference; a larger error fails naming Frame, coefficient and both values.
**Validates: Requirements 6.1**

### Property 17: Cursor clamp and magnet
For any history the cursor is the Head_Pointer output clamped to the stage and unchanged while the pose is unchanged; `magnetSnap` returns a target or preview centre iff within `magnetPx` (never above 24), else its input.
**Validates: Requirements 7.2, 13.5**

### Property 18: Layout and hover
For any screen and stage of at least 1366×768 every target is at least `MIN_TARGET_PX` and inside the stage, `stop-camera-mic` is one `MIN_TARGET_PX` from every other target, and a target is hovered iff the position lies in it.
**Validates: Requirements 7.3, 8.5, 8.8**

### Property 19: Command routing
For any mode PLACE applies only the target containing `latchedPosition`, MENU opens the Menu next to the cursor when closed, PLACE on a cell keeps the Menu open except after Tool, Export or Recentre, and CANCEL does exactly one of close Menu, discard preview, one Undo, in that priority.
**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 20: Place, preview, commit
For any Armed Tool PLACE on the canvas sets A and Phase Preview; `previewGeometry` is a pure function of A and cursor; a Preview PLACE at distance d from A commits one Operation and returns to Tool Move iff d ≥ `SHAPE_MIN_PX`, else changes nothing; Tool Move draws nothing.
**Validates: Requirements 9.1, 9.3, 9.4, 9.5**

### Property 21: Point A retention
For any Preview state a colour or width selection keeps A, a Tool selection clears it, and a cursor outside the canvas never yields B and keeps A.
**Validates: Requirements 9.6, 9.7**

### Property 22: Undo
For any n Operations followed by n Undos the state is blank; Undo on none is a no-op; Undo removes exactly the latest.
**Validates: Requirements 9.8**

### Property 23: Style timing and PNG round trip
For any commits interleaved with style selections each Operation keeps its commit-time style; the decoded PNG equals the drawing layer, without cursor, preview, Menu, HUD or Tuning_Panel.
**Validates: Requirements 9.9, 9.10**

### Property 24: Input_Mode exclusivity and calibration lock
For any Input_Mode a voice candidate is never accepted in Voice_Rest and a Jaw_Gesture never in Voice; with no valid Profile (or no Voice_Rest baseline for mouth) no Command_Event is emitted.
**Validates: Requirements 1.14, 10.2, 10.3**

### Property 25: Jaw_Gesture state machine
For any amplitude series the detector commits exactly when the opening stays at or above `ARM_FRACTION` for 250–600 ms and then below `RESET_FRACTION` for at least 100 ms, onset at the arm crossing; a voiced sound from `VETO_LEAD_MS` before onset to closing, a lost face or a Work_Zone exit rejects it; an opening past 600 ms stays rejected until the next closing.
**Validates: Requirements 10.4, 10.5**

### Property 26: Burst window and labelling
For any Burst: evaluated only after `PRE_SILENCE_MS` of closed gate; rejected outside `[MIN_BURST_MS, MAX_BURST_MS]`; labelled by the majority argmax of its voiced Frames, accepted with at least `VOTE_FRACTION` votes and mean posterior at least `MEAN_POSTERIOR_MIN`; `unknown-d2` when mean d² exceeds `D2_FACTOR` × the class p95.
**Validates: Requirements 14.1, 14.2**

### Property 27: Fusion rejection
For any candidate, `face-invalid` when the face is invalid at onset or commit or no history sample is valid; `no-mouth` when no required channel (jawOpen for "ah", any of three for "ee"/"oo") moved by `CHANNEL_MOTION_FRACTION` of its Comfortable_Amplitude within onset ± `MOUTH_WINDOW_MS`.
**Validates: Requirements 14.3, 14.4**

### Property 28: One event per candidate, one reason per rejection
For any candidates, one Command_Event per accepted and none per rejected; every rejection has exactly one reason from the closed set, the first failing in `REJECTION_ORDER`.
**Validates: Requirements 14.5, 14.10**

### Property 29: Latch, context change, lockout
For any onset and history the Latched_Position is the sample at `onset − LATCH_LEAD_MS`, both positions recorded; a change of Screen, Input_Mode or stream rejects `mode-changed`; after an event at t nothing is evaluated before `t + COMMAND_LOCKOUT_MS` or before the gate closes.
**Validates: Requirements 14.6, 14.7**

### Property 30: Head_Pointer purity, anchor, monotonicity
For any history `headPointerPosition` is pure and equals the fold of `stepHeadPointer`; a constant Neutral_Pose maps to x = W/2 and y = 10/24·H (41.7% from the top, 8.3 points above centre); the output is inside the stage; x does not decrease as yaw increases.
**Validates: Requirements 13.3, 13.4**

### Property 31: Leash and face validity
For any history the distance between displayed position and filtered target never exceeds `LEASH_PX` after an update, and the displayed point moves only along the line to the target when that distance would exceed it; an inter-ocular distance below `MIN_IOD_PX` gives faceFound false.
**Validates: Requirements 13.12, 13.13**

### Property 32: Newest frame wins
For any backlog of camera results only the newest is emitted.
**Validates: Requirements 13.2**

### Property 33: Face-lost, Work_Zone and start-up timing
For any sample gaps Command sources lock at 120 ms and Rest_State starts at 500 ms, counted only after the first faceFound sample (state `waiting` before it); outside the Work_Zone commands lock at once and Rest_State, discarding the preview, starts at 1000 ms.
**Validates: Requirements 13.6, 13.7, 13.14**

### Property 34: Contrast ratio
For any two colours `contrastRatio` is symmetric, in [1,21], 1 for equal and 21 for black on white; every declared pair meets its minimum.
**Validates: Requirements 11.2**

### Property 35: Voice-load HUD
For any samples `computeHud` covers exactly the trailing window of Active_Time and `warn` is true iff commands/min > 10 or open fraction > 0.10.
**Validates: Requirements 15.1, 15.2**

### Property 36: Gesture-gated capture and single ownership
For any event sequence no `getUserMedia` call precedes the start gesture, one per device follows, one mic stream, one camera stream and one audio context exist across navigation, and Stop or page close stops every track and closes the context and Vision_Runtime.
**Validates: Requirements 12.2, 12.4, 12.5**

### Property 37: Owner log excludes raw media
For any entry sequence no entry can hold a sample array or a video frame.
**Validates: Requirements 17.1**

### Property 38: Tuning
For any tunable and value `applyTuning` clamps to the documented range and returns a log entry with old and new values; `resetTuning` restores every initial value.
**Validates: Requirements 18.3, 18.4**

## Error Handling

| Condition | Behaviour | Req |
|---|---|---|
| Permission denied, no device | Error names the cause; no capture for it; Fixed_Controls stay operable | R12.6 |
| Context rate ≠ 16000 | `MicError('unsupported-sample-rate')`, nothing starts | R3.1 |
| No audio block for 500 ms | No Command_Event; "audio input has stalled" | R3.8 |
| No Profile, corrupt or old schema | Profile cleared, message, banner, command sources disabled | R1.11, R1.14 |
| Face in under 80% of silence segment | Cause stated, no Neutral_Pose, retry | R1.3 |
| Capture short of `TEACH_BURSTS` | Names the sound, one retry, then stop with no Profile | R1.7 |
| Silence_Level above −50 dBFS | Warning (rain, fans), continue | R1.15 |
| Separability below threshold | Warns naming both sounds; continuing sets the flag | R2.1, R2.4 |
| No faceFound 120 / 500 ms; out of Work_Zone | Lock and hold; Rest_State; preview discarded | R13.6, R13.7 |
| Candidate rejected | One Rejection_Reason shown and logged | R8.7, R14.10 |
| Label track defect or no labelled burst | Fixture rejected; report FAIL | R5.1, R5.2 |
| Only proxy Fixtures or no thresholds record | Verdict PENDING | R5.9 |
| Parity above 1e-5 | Test fails with Frame, coefficient, both values | R6.1 |
| Command invalid in this Phase | Drawing unchanged, reason shown | R9.11 |
| PNG export fails | "export failed, try again" | R9.10 |
| Non-same-origin request, URL in bundle, CSP missing | Test or build fails; submission gate not READY | R16.2–R16.5 |

## Testing Strategy

Test files are written by `vj-test-builder` only. Property tests use Vitest + fast-check, `fc.assert(..., { numRuns: 100, seed: 20261129 })`, one test per property, tagged `// Feature: vocal-joystick, Property N: <title>`. Properties 1–16, 26–27, 30–31, 33 run in `packages/*/test/`; 17–25, 28–29, 32, 34–38 in `apps/web/e2e/unit/`. Generators bias to boundaries: stream lengths 0/399/400; burst 119/120/400/401 ms; gaps 59/60 and 299/300 ms; energy at Entry_Level and Release_Level ± 0.01 dB; voicing at 0.72/0.82; jaw 249/250/600/601 ms; face gaps 119/120 and 499/500 ms; A–B distance at `SHAPE_MIN_PX ± 1`.

**Day-2 slice without a browser hook.** `apps/web/e2e/unit/slice.test.ts` runs under Node: `createArrayFrameSource` (seeded synthetic "ah" bursts) and `createArrayCameraSource` (scripted Head_Samples with jaw motion) feed the real `createRuntimePipeline` and `createSession`. It asserts: Line armed, "ah" places A, a second "ah" commits one Operation, CANCEL when idle undoes it, a second shape is committed. A missing component fails the test. `apps/web/e2e/png.spec.ts` (Playwright on the Vite dev server, page `e2e/fixtures/png-bench.html` importing `renderOperations` and `exportCanvasPng`) checks Property 23's pixel equality. The fake camera has no face, so no browser test injects Head_Samples.

**Browser regression** (Playwright, Chromium with the `tech.md` fake-device flags, production build under `vite preview`): the R16.4 session of at least 60 s with Stop Camera and Mic and page close (zero non-same-origin requests, CSP asserted, `getUserMedia` only after the gesture, indicators present then removed); p95 Processing_Latency (R3.5); digital-silence and room-ambient WAVs give zero Command_Events (R4.9; only a missing room-ambient file is PENDING); both Screens fit 1366 × 768 (R7.1). Command accuracy is gated in Node on Fixtures only.

**Example and smoke tests:** the R1 wizard flow, R3.1, R6.3, R6.7, R8.6–8.7, R11.1/11.3/11.6, R12.1/12.3/12.8, R13.1/13.9–13.11, R15.3, R16.1–16.3/16.6, R17.2–17.3, R18.1–18.2/18.5, and R19 (P1) through `scoreRobustnessStep`. Owner integration (n = 1): R5.3–R5.5, R13.11, R14.9 through T1–T6.

**Gate.** `scripts/gate.sh <task-id>` runs the paired tests scoped to the task's `Owns:` paths and the Kiro diff review; READY only when they exist and pass.

## Decision log

| Change | Source | Where |
|---|---|---|
| Head absolute pointer, burst commands, Fusion, Voice-Rest, HUD, owner log | final-design §0, §2.1–2.5, §3 | Overview, vj-vision, Properties 24–33, 35, 37 |
| Block fix: no `window.__vjProbe`; day-2 slice is a Node test over array sources; PNG via a Vite test page | review-mm block; R5.8 | `tools/harness`, Testing Strategy |
| Head and audio values as initial constants; layered gate, d² rejection, burst-stuck, start-up grace, IOD, leash, Tuning_Panel, Robustness_Test | PROMPT-v2 A–D; filter-tuning cx/ag/kh | Architecture decisions, Constants, Properties 9–11, 31, 38 |
| Reused ideas credited, re-implemented | PROMPT-v2 header; R6.7 | Reused ideas |
| One constants module; unsourced values labelled *proposed* with a reason; four values removed | review-mm concerns | Constants module |
| Pitch anchor corrected to 10/24 = 41.7% from the top | review-mm concern | Head pointer, Property 30 |
| Rejection taxonomy and order | PROMPT-v2 B8; R14.10 | Constants module |
| Vision dependency justified by function and `tech.md`; "only maintained" claim removed | review-mm concern | Self-hosted vision |
| Properties renumbered 1–38 (tasks.md must be re-aligned); PENDING only for data that does not exist | review-mm block | Properties, Owner acceptance |
| Out-of-v1 items dropped; scope by reference to final-design | MULTIMODAL-REVISE2 item 6 | Overview |

**File sizes (approximate; shell measurement was denied, estimated from reads):** requirements.md ≈ 36 KB, design.md ≈ 36 KB, tasks.md ≈ 34 KB before its revision (total ≈ 106 KB). To reach 90 KB, the revised tasks.md must be at most ≈ 18 KB, or design.md must lose a further ≈ 10 KB.
