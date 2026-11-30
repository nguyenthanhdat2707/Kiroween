import type {
  AudioProfile, BurstFrame, BurstParams, BurstTracker, ClassIndex, CommandCandidate, GateParams, Rejection,
} from './types.ts';
import type { NoiseHop, RelativeSfmResult, SfmBaseline } from './noiseFloor.ts';
import { CONSTANTS } from './constants.ts';
import { createSpeechVeto, stepVoiceGate } from './gates.ts';
import { d2Rejected, mahalanobisD2 } from './gaussian.ts';
import { checkRelativeSfm, createRoomNoiseFloor } from './noiseFloor.ts';

const { FRAME_LENGTH, HOP_LENGTH, SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { ONSET_HOPS, END_CONFIRM_HOPS } = CONSTANTS.gate;
const hopMs = HOP_LENGTH * 1000 / SAMPLE_RATE_HZ;
const classes = [0, 1, 2] as const;

interface BurstBounds {
  onsetSample: number;
  endSample: number;
}

interface SegmentedBurst extends BurstBounds {
  preSilenceMs: number;
  floorDb: number;
  sfmBaseline: SfmBaseline;
  voiced: BurstFrame[];
  totalHops: number;
}

type SegmentResult = Readonly<{ kind: 'closed'; segment: SegmentedBurst }> |
  Readonly<{ kind: 'rejected'; bounds: BurstBounds; rejection: Rejection }>;

export interface BurstDiagnostics {
  readonly onSfm?: (result: RelativeSfmResult, bounds: Readonly<BurstBounds>) => void;
}

/** Two strong hops start a run. Short gaps extend its span; only held hops carry features. */
export function createGateSegmenter(
  gate: GateParams,
  params: BurstParams,
  floorDb: number,
  seedFrames: readonly NoiseHop[] = [],
) {
  const noise = createRoomNoiseFloor(floorDb, gate);
  const veto = createSpeechVeto();
  const endHops = Math.ceil(params.endSilenceMs / hopMs);
  let active: SegmentedBurst | null = null;
  let pending: SegmentedBurst | null = null;
  let lastStart: number | null = null;
  let quietHops = 0;
  let silenceMs: number | null = null;
  let attackSilenceMs: number | null = null;
  let previousHeld = false;
  let quarantineFloor: number | null = null;
  let held = false;
  let strong = false;

  function reset(keepFloor = false): void {
    active = null;
    pending = null;
    lastStart = null;
    quietHops = 0;
    silenceMs = keepFloor ? 0 : null;
    attackSilenceMs = null;
    previousHeld = false;
    quarantineFloor = null;
    held = false;
    strong = false;
    veto.reset();
    noise.reset(keepFloor ? noise.floorDb : floorDb);
    if (!keepFloor) {
      for (const frame of seedFrames) noise.update(frame, true);
    }
  }

  function reject(bounds: BurstBounds, rejection: Rejection, floor: number): SegmentResult {
    active = null;
    pending = null;
    quarantineFloor = floor;
    quietHops = 0;
    return { kind: 'rejected', bounds, rejection };
  }

  function advance(frame: BurstFrame, floor: number, strong: boolean, preSilenceMs: number): SegmentResult | null {
    if (quarantineFloor !== null) {
      if (quietHops >= endHops) quarantineFloor = null;
      return null;
    }

    if (active !== null) {
      if (held) {
        const totalHops = (frame.startSample - active.onsetSample) / HOP_LENGTH + 1;
        if (totalHops * hopMs > params.maxBurstMs) {
          return reject(
            { onsetSample: active.onsetSample, endSample: frame.endSampleExclusive }, { reason: 'too-long' }, floor,
          );
        }
        active.totalHops = totalHops;
        active.endSample = frame.endSampleExclusive;
        active.voiced.push(frame);
      } else if (quietHops >= endHops) {
        const segment = active;
        active = null;
        return { kind: 'closed', segment };
      }
      return null;
    }

    if (!strong) {
      pending = null;
      return null;
    }
    pending ??= {
      onsetSample: frame.startSample,
      endSample: frame.endSampleExclusive,
      preSilenceMs,
      floorDb: floor,
      sfmBaseline: noise.sfmBaseline(frame.startSample),
      voiced: [],
      totalHops: 0,
    };
    pending.totalHops++;
    pending.endSample = frame.endSampleExclusive;
    if (held) pending.voiced.push(frame);
    if (pending.totalHops < ONSET_HOPS) return null;
    if (pending.preSilenceMs < params.preSilenceMs) {
      return reject(
        { onsetSample: pending.onsetSample, endSample: pending.endSample }, { reason: 'pre-silence' }, floor,
      );
    }
    active = pending;
    pending = null;
    return null;
  }

  reset();
  return {
    /** `callerSilenceMs` is the caller's closed time before the run; the stricter of it and the own clock applies. */
    push(frame: BurstFrame, callerSilenceMs?: number): SegmentResult | null {
      if (lastStart !== null && frame.startSample !== lastStart + HOP_LENGTH) reset(true);
      const holdScore = frame.voicingHold ?? frame.voicing;
      if (holdScore === null) {
        // An incomplete YIN window breaks a run or an onset streak.
        if (lastStart !== null) reset(true);
        return null;
      }
      lastStart = frame.startSample;
      veto.push(frame, noise.floorDb);
      const floor = active?.floorDb ?? pending?.floorDb ?? quarantineFloor ?? noise.floorDb;
      strong = stepVoiceGate(false, frame.energyDb, frame.voicing ?? 0, floor, gate);
      held = stepVoiceGate(true, frame.energyDb, holdScore, floor, gate);

      const preSilenceMs = silenceMs ?? callerSilenceMs ?? 0;
      // An isolated hold-only hop can be the attack of the same uninterrupted onset.
      const onsetSilenceMs = Math.min(
        strong ? attackSilenceMs ?? preSilenceMs : preSilenceMs,
        callerSilenceMs ?? Number.POSITIVE_INFINITY,
      );
      attackSilenceMs = held && !strong && !previousHeld ? preSilenceMs : null;
      previousHeld = held;
      quietHops = held ? 0 : Math.min(Math.max(endHops, END_CONFIRM_HOPS), quietHops + 1);
      silenceMs = held || strong ? 0 : Math.min(params.preSilenceMs, preSilenceMs + hopMs);
      const result = advance(frame, floor, strong, onsetSilenceMs);
      noise.update(frame, active === null && pending === null && quarantineFloor === null
        && !held && quietHops >= END_CONFIRM_HOPS);
      return result;
    },
    get floorDb() { return noise.floorDb; },
    get strong() { return strong; },
    get held() { return held; },
    get quarantined() { return quarantineFloor !== null; },
    get onsetSample() { return active?.onsetSample ?? null; },
    get latestVetoSample() { return veto.latestVetoSample; },
    reset,
  };
}

export function checkBurstShape(segment: SegmentedBurst, gate: GateParams, params: BurstParams): Rejection | null {
  const durationMs = segment.totalHops * hopMs;
  if (segment.preSilenceMs < params.preSilenceMs) return { reason: 'pre-silence' };
  if (durationMs > params.maxBurstMs) return { reason: 'too-long' };
  if (durationMs < params.minBurstMs) return { reason: 'too-short' };
  if (segment.voiced.length / segment.totalHops < gate.voicedFracMin) return { reason: 'unvoiced' };
  return null;
}

/** Model-free screens shared by command detection and teaching. */
export function checkBurstQuality(
  segment: SegmentedBurst, gate: GateParams, params: BurstParams, diagnostics?: BurstDiagnostics,
): Rejection | null {
  const shape = checkBurstShape(segment, gate, params);
  if (shape) return shape;
  const sfm = checkRelativeSfm(segment.voiced.map(({ flatness }) => flatness), segment.sfmBaseline, gate.sfmRelMargin);
  diagnostics?.onSfm?.(sfm, { onsetSample: segment.onsetSample, endSample: segment.endSample });
  return sfm.state === 'flat-spectrum-relative' ? { reason: 'flat-spectrum' } : null;
}

export interface VoicedBurstTracker extends BurstTracker {
  readonly floorDb: number;
  readonly held: boolean;
  readonly onsetSample: number | null;
  readonly latestVetoSample: number | null;
}

export function createBurstTracker(
  audioProfile: AudioProfile, gate: GateParams, burst: BurstParams, diagnostics?: BurstDiagnostics,
): VoicedBurstTracker {
  const segmenter = createGateSegmenter(gate, burst, audioProfile.silenceLevelDb);
  const lockoutSamples = burst.commandLockoutMs * SAMPLE_RATE_HZ / 1000;
  let lockedUntil = Number.NEGATIVE_INFINITY;
  let quiet: (BurstBounds & { hops: number }) | null = null;

  function trackQuiet(frame: BurstFrame): CommandCandidate | null {
    if (segmenter.strong || segmenter.onsetSample !== null || segmenter.quarantined) {
      quiet = null;
      return null;
    }
    if (quiet !== null && frame.startSample !== quiet.endSample - FRAME_LENGTH + HOP_LENGTH) quiet = null;
    if ((frame.voicing ?? 0) >= gate.yinOpen && frame.energyDb < segmenter.floorDb + gate.energyOpenDb) {
      quiet ??= { onsetSample: frame.startSample, endSample: frame.endSampleExclusive, hops: 0 };
      quiet.endSample = frame.endSampleExclusive;
      quiet.hops++;
      return null;
    }
    const run = quiet;
    quiet = null;
    if (run === null || run.hops * hopMs < burst.minBurstMs) return null;
    const { onsetSample, endSample } = run;
    return { onsetSample, endSample, ok: false, rejection: { reason: 'low-energy' } };
  }

  function classify(segment: SegmentedBurst): CommandCandidate {
    const { onsetSample, endSample, voiced } = segment;
    const bounds = { onsetSample, endSample };
    if (onsetSample < lockedUntil) return { ...bounds, ok: false, rejection: { reason: 'locked-out' } };
    const failedQuality = checkBurstQuality(segment, gate, burst, diagnostics);
    if (failedQuality) return { ...bounds, ok: false, rejection: failedQuality };

    const votes = [0, 0, 0];
    for (const { classification, mfcc } of voiced) {
      if (classification && classification.confidence >= burst.confidenceThreshold && mfcc.every(Number.isFinite)) {
        votes[classification.argmaxClass]++;
      }
    }
    const winner = classes.reduce<ClassIndex>(
      (best, index) => votes[index] > votes[best] ? index : best, classes[0],
    );
    const sound = audioProfile.classes[winner];
    if (!sound || votes[winner] === 0 || votes[winner] / voiced.length < burst.voteFraction) {
      return { ...bounds, ok: false, rejection: { reason: 'not-calibrated-sound' } };
    }
    const posterior = voiced.reduce((sum, { classification }) =>
      sum + (classification?.posteriors[winner] ?? 0), 0);
    if (posterior / voiced.length < burst.meanPosteriorMin) {
      return { ...bounds, ok: false, rejection: { reason: 'low-confidence' } };
    }
    const distance = voiced.reduce((sum, { mfcc }) =>
      sum + mahalanobisD2(audioProfile.model, winner, mfcc), 0);
    if (!Number.isFinite(distance) || d2Rejected(distance / voiced.length, audioProfile.d2P95[winner], gate.d2Factor)) {
      return { ...bounds, ok: false, rejection: { reason: 'unknown-d2' } };
    }
    return { ...bounds, ok: true, command: sound.command };
  }

  return {
    push(frame, silenceBeforeMs): CommandCandidate | null {
      const result = segmenter.push(frame, silenceBeforeMs);
      const lowEnergy = trackQuiet(frame);
      if (result === null) return lowEnergy;
      if (result.kind === 'rejected') {
        const rejection = result.bounds.onsetSample < lockedUntil ? { reason: 'locked-out' as const } : result.rejection;
        return { ...result.bounds, ok: false, rejection };
      }
      const candidate = classify(result.segment);
      if (candidate.ok) lockedUntil = frame.startSample + lockoutSamples;
      return candidate;
    },
    get floorDb() { return segmenter.floorDb; },
    get held() { return segmenter.held; },
    get onsetSample() { return segmenter.onsetSample; },
    get latestVetoSample() { return segmenter.latestVetoSample; },
    reset() {
      segmenter.reset();
      lockedUntil = Number.NEGATIVE_INFINITY;
      quiet = null;
    },
  };
}
