import { CONSTANTS, createStreamingFramer, type Mfcc12, type RawFrame } from '@vj/dsp';

const { HOP_LENGTH, SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { YIN_HOLD } = CONSTANTS.gate;

const HOP_MS = (HOP_LENGTH / SAMPLE_RATE_HZ) * 1000;
const FLOOR_START_DB = -60;
const SPEECH_ABOVE_FLOOR_DB = 8;
const TRIM_ABOVE_FLOOR_DB = 5;
const VOICED_ABOVE_FLOOR_DB = 6;
const SFM_FLAT_MAX = 0.55;
const PRE_ROLL_FRAMES = 5;
const ONSET_CONSECUTIVE_FRAMES = 2;

export interface SegmentedUtterance {
  readonly activeMfccs: readonly Mfcc12[];
  readonly voicedMfccs: readonly Mfcc12[];
  readonly onsetMs: number;
  readonly endMs: number;
  readonly frameCount: number;
}

export interface VoiceSegmenterOptions {
  readonly endSilenceMs?: number;
  readonly maxDurationMs?: number;
  readonly minActiveFrames?: number;
  readonly onSegment?: (seg: SegmentedUtterance) => void;
  readonly onState?: (info: { speaking: boolean; levelDb: number; floorDb: number }) => void;
}

export interface VoiceSegmenter {
  push(pcm: Float32Array, streamNowMs: number): void;
  /** Snapshot of the currently open utterance (or null if idle), for fast-path speaker/DTW checks. */
  snapshotOpen(): SegmentedUtterance | null;
  reset(): void;
}

export function extractVoicedMfccs(frames: readonly RawFrame[], floorDb: number): readonly Mfcc12[] {
  const out: Mfcc12[] = [];
  const minDb = floorDb + VOICED_ABOVE_FLOOR_DB;
  for (const f of frames) {
    if (f.energyDb > minDb && f.voicing !== null && f.voicing >= YIN_HOLD && (f.flatness === null || f.flatness < SFM_FLAT_MAX)) {
      out.push(f.mfcc);
    }
  }
  return out;
}

function buildSegment(
  frames: readonly RawFrame[],
  floorDb: number,
  onsetMs: number,
  endMs: number,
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
  return {
    activeMfccs: sliced.map((f) => f.mfcc),
    voicedMfccs: extractVoicedMfccs(sliced, floorDb),
    onsetMs,
    endMs,
    frameCount: sliced.length,
  };
}

export function createVoiceSegmenter(options: VoiceSegmenterOptions = {}): VoiceSegmenter {
  const endSilenceMs = options.endSilenceMs ?? 320;
  const maxDurationMs = options.maxDurationMs ?? 2000;
  const minActiveFrames = options.minActiveFrames ?? 8;

  let floorDb = FLOOR_START_DB;
  let totalFrames = 0;
  let preRoll: RawFrame[] = [];
  let loudStreak = 0;
  let speaking = false;
  let activeFrames: RawFrame[] = [];
  let quietMs = 0;
  let segmentOnsetMs = 0;
  let currentStreamMs = 0;
  let segmentFloorDb = FLOOR_START_DB;

  const closeSegment = (): void => {
    if (!speaking) return;
    speaking = false;
    const seg = buildSegment(activeFrames, segmentFloorDb, segmentOnsetMs, currentStreamMs);
    activeFrames = [];
    quietMs = 0;
    loudStreak = 0;
    if (seg !== null && seg.frameCount >= minActiveFrames) {
      options.onSegment?.(seg);
    }
  };

  const onFrame = (frame: RawFrame): void => {
    totalFrames += 1;
    const db = frame.energyDb;
    const warm = totalFrames * HOP_MS < 1500;
    if (!speaking) {
      floorDb = db < floorDb ? db : floorDb + (warm ? 0.05 : 0.002) * (db - floorDb);
    }
    const loud = db > floorDb + SPEECH_ABOVE_FLOOR_DB;

    if (!speaking) {
      preRoll.push(frame);
      if (preRoll.length > PRE_ROLL_FRAMES) preRoll.shift();
      loudStreak = loud ? loudStreak + 1 : 0;
      if (loudStreak >= ONSET_CONSECUTIVE_FRAMES) {
        speaking = true;
        activeFrames = preRoll.slice();
        preRoll = [];
        quietMs = 0;
        segmentFloorDb = floorDb;
        segmentOnsetMs = Math.max(0, currentStreamMs - activeFrames.length * HOP_MS);
      }
      options.onState?.({ speaking, levelDb: db, floorDb });
      return;
    }

    activeFrames.push(frame);
    quietMs = loud ? 0 : quietMs + HOP_MS;
    options.onState?.({ speaking, levelDb: db, floorDb: segmentFloorDb });
    const durationMs = activeFrames.length * HOP_MS;
    if (quietMs >= endSilenceMs || durationMs >= maxDurationMs) {
      closeSegment();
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
      return buildSegment(activeFrames, segmentFloorDb, segmentOnsetMs, currentStreamMs);
    },
    reset() {
      floorDb = FLOOR_START_DB;
      totalFrames = 0;
      preRoll = [];
      loudStreak = 0;
      speaking = false;
      activeFrames = [];
      quietMs = 0;
      segmentOnsetMs = 0;
      currentStreamMs = 0;
      segmentFloorDb = FLOOR_START_DB;
      framer = createStreamingFramer(onFrame);
    },
  };
}
