// Task 6.3 — runtime pipeline port types (ARCHITECTURE-v2 §2 "One event clock", §4 "Pipeline and shell").
// Pure: no DOM or browser globals. Adapters (audio/, camera/) produce structurally identical values.
import type { MonoMs, Point, Pose, TargetId } from '@vj/contracts';
import type { ClassificationResult, TuningValues } from '@vj/dsp';
import type { Decision, Latch, PointerSample } from '@vj/fusion';
import type { FaceState } from '@vj/vision';
import type { AudioBlock, FaceFrame, LayoutSnapshot, Profile, TimerKind } from '../model/index.ts';

/** One bracketed read of `AudioContext.currentTime`: monotonic ms before (a) and after (b). */
export interface ClockObservation {
  readonly aMs: number;
  readonly bMs: number;
  readonly currentTimeS: number;
}

export type ClockLogEntry = Readonly<{ kind: string; epoch: number; cause?: string; deltaMs?: number; offsetMs?: number }>;

/**
 * Monotonic clock plus the audio sample → monotonic-time mapping. The shell builds it from `audio/clock.ts`
 * (which the pipeline may not import); replays supply a fixed mapping. Optional members drive anchoring:
 * with `acceptBlock` a rejected block is dropped, and an epoch change discards audio evidence.
 */
export interface PipelineClock {
  now(): MonoMs;
  timeOfSample(index: number): MonoMs | null;
  observe?(probe: ClockObservation): void;
  acceptBlock?(block: AudioBlock): Readonly<{ accepted: boolean; reason: string }>;
  state?(): Readonly<{ armed: boolean; epoch: number }>;
  reset?(cause: 'stall' | 'stop'): void;
  log?(): readonly ClockLogEntry[];
}

/** Hit-test plus magnet snap (R7, R8, R13.5). */
export type PointerProjector = (
  aim: Point,
  layout: LayoutSnapshot,
) => Readonly<{ position: Point; targetId: TargetId | null }>;

/** Per-hop readings for the R4.11 text panel and the HUD; never carries samples. */
export interface HopReading {
  readonly frameIndex: number;
  readonly context: number;
  readonly centerMs: MonoMs;
  readonly energyDb: number;
  readonly floorDb: number;
  readonly voicing: number | null;
  readonly flatness: number | null;
  readonly classification: ClassificationResult | null;
  readonly gateOpen: boolean;
  readonly queueMs: number;
}

/** Owner-log entries produced by the pipeline (R3.6, R17.1): numbers only, no audio or frames. */
export type PipelineLogEntry =
  | Readonly<{ kind: 'audio-clock'; tMs: number; entry: ClockLogEntry }>
  | Readonly<{ kind: 'audio-rejected'; tMs: number; reason: string; samples: number }>
  | Readonly<{ kind: 'audio-dropped'; tMs: number; reason: 'stale-generation'; samples: number }>
  | Readonly<{ kind: 'face-dropped'; tMs: number; reason: 'stale-generation' | 'regressing' }>
  | Readonly<{ kind: 'face-provenance'; tMs: number; timeSource: 'capture' | 'frame-proxy'; resultAgeMs: number }>
  | Readonly<{ kind: 'decision'; tMs: number; decision: Decision }>;

export interface PipelineSinks {
  /** Exactly one terminal decision per candidate (R14.5). */
  readonly decision?: (decision: Decision) => void;
  readonly pointer?: (sample: PointerSample) => void;
  readonly reading?: (reading: HopReading) => void;
  /** Latched marker shown from onset until resolution plus `LATCH_HOLD_MS`; `null` clears it. */
  readonly marker?: (latch: Latch | null) => void;
  readonly faceState?: (state: FaceState, tMs: MonoMs) => void;
  /** One-shot monotonic deadline; the shell answers with `timer(kind, tMs)`. */
  readonly requestTimer?: (timer: TimerKind, dueMs: MonoMs) => void;
  readonly log?: (entry: PipelineLogEntry) => void;
  /** Reanchor finished (head still → tracking resumes from the held point) or timed out (back to held). */
  /** `neutral` is the shifted head neutral after a reanchor, so other pose consumers (eye gestures) follow it. */
  readonly lock?: (event: 'reanchored' | 'reanchor-timeout', position: Point, tMs: MonoMs, neutral?: Pose) => void;
  /** Emitted when leaving fine drawing mode shifts `neutral`, so eye gestures stay aligned. */
  readonly neutral?: (pose: Pose) => void;
}

export interface PipelineOptions {
  readonly layout?: LayoutSnapshot;
  readonly context?: number;
  /** Session generation; when omitted the first block or frame's generation is adopted. */
  readonly generation?: number;
  /** Defaults to `layout/` hitTest on the unsnapped aim plus magnetSnap. */
  readonly project?: PointerProjector;
  readonly tuning?: TuningValues;
  /** Invert horizontal head-to-cursor direction. */
  readonly invertX?: boolean;
  /** Cursor gain while fine drawing (confined on canvas); defaults to DRAW_GAIN (0.5). */
  readonly drawGain?: number;
}

export interface RuntimePipeline {
  pushAudio(block: AudioBlock): void;
  observeClock(observation: ClockObservation): void;
  pushFace(frame: FaceFrame): void;
  setProfile(profile: Profile | null): void;
  setNeutral(pose: Pose): void;
  /**
   * Auto-centring (owner 2026-12-02): move the head's neutral so the cursor, which stays where the head is, ends
   * `fraction` of the way to `target`. No-op while locked or before the first cursor. Returns whether it moved.
   */
  pullCursorToward(target: Point, fraction: number): boolean;
  setContext(context: number, cutoffMs: MonoMs, layout: LayoutSnapshot): void;
  /** Alias of setContext for the `sync-context` effect. */
  syncContext(context: number, cutoffMs: MonoMs, layout: LayoutSnapshot): void;
  setGeneration(generation: number): void;
  setTuning(values: TuningValues): void;
  /** Flip horizontal head-to-cursor mapping. */
  setInvertX?(invert: boolean): void;
  /** Set cursor gain used while fine drawing (canvas-confined). */
  setDrawGain?(gain: number): void;
  /** v11 A: stop hold-to-drift (Settings / Teach / pen-down countdown); it eases out. */
  setDriftSuppressed?(suppressed: boolean): void;
  /** v11 A: drop all drift state (tool change); a new drift needs a fresh hold. */
  resetDrift?(): void;
  /** v11 A: live drift readout for the overlay and diagnostics. */
  driftView?(): import('./pipeline.ts').DriftView;
  /** Enter or exit fine drawing mode (no jump on entry or exit). */
  setFineMode?(active: boolean, cursor?: Point): void;
  /** Advance time from the shell's tick; resolves due deadlines even when streams stop. */
  tick(nowMs: MonoMs): void;
  timer(kind: TimerKind, tMs: MonoMs): void;
  /** Stream time: newest mapped audio hop, face sample, tick or timer seen. */
  streamNow(): MonoMs | null;
  /**
   * Cursor lock (debate v4): 'held' freezes the displayed position at `position` while the head moves freely;
   * 'reanchor' keeps it frozen until the head is still, then resumes from the same point with an offset;
   * 'tracking' resumes immediately (offset kept). Recentre (setNeutral) clears the offset.
   */
  setLock(lock: Readonly<{ kind: 'tracking' }> | Readonly<{ kind: 'held' | 'reanchor'; position: Point }>): void;
}
