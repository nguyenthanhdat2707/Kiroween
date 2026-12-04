import { CONSTANTS, createStreamingFramer, percentileNearestRank, type Mfcc12, type RawFrame } from '@vj/dsp';
import { TEACH_LOUD_FRAME_DB, type TakeStats } from '../model/voiceTeach.ts';

const { HOP_LENGTH, SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { FLOOR_SEED_PERCENTILE, YIN_HOLD } = CONSTANTS.gate;

const HOP_MS = (HOP_LENGTH / SAMPLE_RATE_HZ) * 1000;
const FLOOR_START_DB = -60;
const SPEECH_ABOVE_FLOOR_DB = 8;
const TRIM_ABOVE_FLOOR_DB = 5;
const VOICED_ABOVE_FLOOR_DB = 6;
const SFM_FLAT_MAX = 0.55;
const PRE_ROLL_FRAMES = 5;
const ONSET_CONSECUTIVE_FRAMES = 2;
/** Per-hop pull of the idle noise floor toward the current level when the room was measured first (about 1 s time constant). */
const FLOOR_FOLLOW_ALPHA = 0.01;

export interface SegmentedUtterance {
  readonly id?: number;
  readonly activeMfccs: readonly Mfcc12[];
  readonly voicedMfccs: readonly Mfcc12[];
  readonly onsetMs: number;
  readonly endMs: number;
  readonly frameCount: number;
  readonly timedOut?: boolean;
  /** Frame statistics for the Teach quality check. */
  readonly stats?: TakeStats;
}

export interface VoiceSegmenterOptions {
  readonly endSilenceMs?: number;
  readonly maxDurationMs?: number;
  readonly minActiveFrames?: number;
  /** Measure room noise floor for this many ms after start/reset before speech onset is allowed (default 0). */
  readonly roomMeasureMs?: number;
  /** Onset level above noise floor in dB (default 8). */
  readonly speechAboveFloorDb?: number;
  /** Minimum consecutive voiced frames above onset level to start a segment (default 0). */
  readonly onsetMinVoicedFrames?: number;
  /**
   * After a segment hits `maxDurationMs`, ignore sound until end silence is actually observed, so the tail of one long
   * sound is not reported as a new segment (default false).
   */
  readonly drainAfterTimeout?: boolean;
  readonly onSegment?: (seg: SegmentedUtterance) => void;
  readonly onSegmentSuppressed?: (id: number) => void;
  readonly onState?: (info: { speaking: boolean; measuring: boolean; levelDb: number; floorDb: number }) => void;
}

export interface VoiceSegmenter {
  push(pcm: Float32Array, streamNowMs: number): void;
  /** Snapshot of the currently open utterance (or null if idle), for fast-path speaker/DTW checks. */
  snapshotOpen(): SegmentedUtterance | null;
  openSegmentId(): number | null;
  reset(): void;
}

function isVoicedFrame(f: RawFrame, floorDb: number): boolean {
  const v = f.voicingHold ?? f.voicing;
  return f.energyDb > floorDb + VOICED_ABOVE_FLOOR_DB
    && v !== null && v >= YIN_HOLD
    && (f.flatness === null || f.flatness < SFM_FLAT_MAX);
}

export function extractVoicedMfccs(frames: readonly RawFrame[], floorDb: number): readonly Mfcc12[] {
  const out: Mfcc12[] = [];
  for (const f of frames) {
    if (isVoicedFrame(f, floorDb)) out.push(f.mfcc);
  }
  return out;
}

function buildSegment(
  frames: readonly RawFrame[],
  floorDb: number,
  onsetMs: number,
  endMs: number,
  timedOut = false,
): SegmentedUtterance | null {
  if (frames.length === 0) return null;
  const trimDb = floorDb + TRIM_ABOVE_FLOOR_DB;
  let first = -1;
  let last = -1;
  for (let i = 0; i < frames.length; i++) {
    if (frames[i]!.energyDb > trimDb) {
      if (first === -1) first = i;
      last = i;
    }
  }
  if (first === -1 || last < first) return null;
  const startIdx = Math.max(0, first - 2);
  const endIdx = Math.min(frames.length - 1, last + 2);
  const sliced = frames.slice(startIdx, endIdx + 1);
  const levels = sliced.map((f) => f.energyDb).sort((a, b) => a - b);
  const flats = sliced.map((f) => f.flatness).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const peak = levels[levels.length - 1]!;
  const voicedMfccs = extractVoicedMfccs(sliced, floorDb);
  const stats: TakeStats = {
    frames: sliced.length,
    voicedFrames: voicedMfccs.length,
    loudFrames: sliced.filter((f) => f.energyDb > floorDb + TEACH_LOUD_FRAME_DB).length,
    peakAboveFloorDb: peak - floorDb,
    peakAboveMedianDb: peak - levels[Math.floor(levels.length / 2)]!,
    flatnessMedian: flats.length === 0 ? null : flats[Math.floor(flats.length / 2)]!,
  };
  return {
    stats,
    activeMfccs: sliced.map((f) => f.mfcc),
    voicedMfccs,
    onsetMs,
    endMs,
    frameCount: sliced.length,
    timedOut,
  };
}

export function createVoiceSegmenter(options: VoiceSegmenterOptions = {}): VoiceSegmenter {
  const endSilenceMs = options.endSilenceMs ?? 320;
  const maxDurationMs = options.maxDurationMs ?? 2000;
  const minActiveFrames = options.minActiveFrames ?? 8;
  const roomMeasureMs = options.roomMeasureMs ?? 0;
  const speechAboveFloorDb = options.speechAboveFloorDb ?? SPEECH_ABOVE_FLOOR_DB;
  const onsetMinVoicedFrames = options.onsetMinVoicedFrames ?? 0;
  const preRollMax = Math.max(PRE_ROLL_FRAMES, onsetMinVoicedFrames + 3);
  const onsetNeeded = Math.max(ONSET_CONSECUTIVE_FRAMES, onsetMinVoicedFrames);

  let floorDb = FLOOR_START_DB;
  let totalFrames = 0;
  let measuring = roomMeasureMs > 0;
  let measureDbs: number[] = [];
  let preRoll: RawFrame[] = [];
  let loudStreak = 0;
  let speaking = false;
  let nextSegmentId = 1;
  let openSegmentId: number | null = null;
  let activeFrames: RawFrame[] = [];
  let quietMs = 0;
  let segmentOnsetMs = 0;
  let currentStreamMs = 0;
  let segmentFloorDb = FLOOR_START_DB;
  let draining = false;

  const closeSegment = (timedOut: boolean): void => {
    if (!speaking) return;
    speaking = false;
    const segId = openSegmentId;
    openSegmentId = null;
    const seg = buildSegment(activeFrames, segmentFloorDb, segmentOnsetMs, currentStreamMs, timedOut);
    activeFrames = [];
    quietMs = 0;
    loudStreak = 0;
    draining = timedOut && options.drainAfterTimeout === true;
    if (seg !== null && (seg.frameCount >= minActiveFrames || timedOut)) {
      options.onSegment?.(segId !== null ? { ...seg, id: segId } : seg);
    } else if (segId !== null) {
      options.onSegmentSuppressed?.(segId);
    }
  };

  const onFrame = (frame: RawFrame): void => {
    totalFrames += 1;
    const db = frame.energyDb;

    if (measuring) {
      measureDbs.push(db);
      floorDb = percentileNearestRank(measureDbs, FLOOR_SEED_PERCENTILE);
      if (measureDbs.length * HOP_MS >= roomMeasureMs) {
        measuring = false;
      }
      options.onState?.({ speaking: false, measuring, levelDb: db, floorDb });
      return;
    }

    if (draining) {
      // Wait for real end silence before listening again; the floor is not updated by the tail of a long sound.
      quietMs = db > floorDb + SPEECH_ABOVE_FLOOR_DB ? 0 : quietMs + HOP_MS;
      if (quietMs >= endSilenceMs) { draining = false; quietMs = 0; loudStreak = 0; preRoll = []; }
      options.onState?.({ speaking: false, measuring: false, levelDb: db, floorDb });
      return;
    }
    const warm = totalFrames * HOP_MS < 1500;
    if (!speaking) {
      if (roomMeasureMs > 0) {
        // v10 B.3: after the room measurement the floor follows the room slowly in BOTH directions. The old rule
        // (only ever fall to the lowest frame seen) pushed the floor below ordinary room noise during a long wait, so the
        // tail of a word never counted as quiet and every take ran into the time limit.
        floorDb += FLOOR_FOLLOW_ALPHA * (db - floorDb);
      } else if (db < floorDb) floorDb = db;
      else floorDb += (warm ? 0.05 : 0.002) * (db - floorDb);
    }
    const onsetLoud = db > floorDb + speechAboveFloorDb;
    // A lower onset level (Teach) also lowers the level that keeps the sound open, or it would end right after it began.
    const sustainLoud = db > floorDb + Math.min(SPEECH_ABOVE_FLOOR_DB, speechAboveFloorDb);

    if (!speaking) {
      preRoll.push(frame);
      if (preRoll.length > preRollMax) preRoll.shift();
      const onsetOk = onsetLoud && (onsetMinVoicedFrames <= 0 || isVoicedFrame(frame, floorDb));
      loudStreak = onsetOk ? loudStreak + 1 : 0;
      if (loudStreak >= onsetNeeded) {
        speaking = true;
        openSegmentId = nextSegmentId++;
        activeFrames = preRoll.slice();
        preRoll = [];
        quietMs = 0;
        segmentFloorDb = floorDb;
        segmentOnsetMs = Math.max(0, currentStreamMs - activeFrames.length * HOP_MS);
      }
      options.onState?.({ speaking, measuring: false, levelDb: db, floorDb });
      return;
    }

    activeFrames.push(frame);
    quietMs = sustainLoud ? 0 : quietMs + HOP_MS;
    options.onState?.({ speaking, measuring: false, levelDb: db, floorDb: segmentFloorDb });
    const durationMs = activeFrames.length * HOP_MS;
    if (quietMs >= endSilenceMs) {
      closeSegment(false);
    } else if (durationMs >= maxDurationMs) {
      closeSegment(true);
    }
  };

  let framer = createStreamingFramer(onFrame);

  return {
    push(pcm, streamNowMs) {
      currentStreamMs = streamNowMs;
      framer.push(pcm);
    },
    snapshotOpen() {
      if (!speaking || activeFrames.length === 0) return null;
      const seg = buildSegment(activeFrames, segmentFloorDb, segmentOnsetMs, currentStreamMs);
      return seg === null ? null : (openSegmentId !== null ? { ...seg, id: openSegmentId } : seg);
    },
    openSegmentId() {
      return openSegmentId;
    },
    reset() {
      floorDb = FLOOR_START_DB;
      totalFrames = 0;
      measuring = roomMeasureMs > 0;
      measureDbs = [];
      preRoll = [];
      loudStreak = 0;
      speaking = false;
      draining = false;
      openSegmentId = null;
      activeFrames = [];
      quietMs = 0;
      segmentOnsetMs = 0;
      currentStreamMs = 0;
      segmentFloorDb = FLOOR_START_DB;
      framer = createStreamingFramer(onFrame);
    },
  };
}
