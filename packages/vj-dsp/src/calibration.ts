import type {
  AudioProfile, BurstParams, CaptureTracker, ClassIndex, DraftProfile, GateParams, LabelTrack, Mfcc12, Rejection,
} from './types.ts';
import type { BurstDiagnostics } from './command.ts';
import type { NoiseHop } from './noiseFloor.ts';
import { checkBurstQuality, createGateSegmenter } from './command.ts';
import { CONSTANTS } from './constants.ts';
import { frameWholeSignal } from './framer.ts';
import { mahalanobisD2, trainGaussianModel } from './gaussian.ts';
import { AUDIO_COMMANDS } from './profile.ts';
import { pairwiseSeparability, separabilityWarnings } from './separability.ts';
import { percentileNearestRank, seedRoomFloor } from './noiseFloor.ts';

const { SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { TEACH_BURSTS, TEACH_MIN_USABLE_HOPS, TEACH_MIN_HOPS_PER_CLASS, SILENCE_MS, CAPTURE_TIMEOUT_MS, REST_MS } =
  CONSTANTS.calibration;
const sampleMs = 1000 / SAMPLE_RATE_HZ;
const classIndices = [0, 1, 2] as const;

type CaptureProgress = ReturnType<CaptureTracker['push']> & Readonly<{ rejection?: Rejection }>;
interface TeachingTracker extends CaptureTracker {
  push(frame: Parameters<CaptureTracker['push']>[0]): CaptureProgress;
}

export function createCaptureTracker(
  gate: GateParams,
  burst: BurstParams,
  floorDb: number,
  seedFrames: readonly NoiseHop[] = [],
  diagnostics?: BurstDiagnostics,
): TeachingTracker {
  const segmenter = createGateSegmenter(gate, burst, floorDb, seedFrames);
  const collected: Mfcc12[] = [];
  let accepted = 0;
  let firstStart: number | null = null;
  let timedOut = false;

  return {
    push(frame) {
      if (accepted === TEACH_BURSTS) return { state: 'accepted', accepted };
      firstStart ??= frame.startSample;
      timedOut ||= (frame.startSample - firstStart) * sampleMs >= CAPTURE_TIMEOUT_MS;
      if (timedOut) return { state: 'too-short', accepted, rejection: { reason: 'too-short' } };
      // A capture window starts after the wizard's rest/countdown.
      const result = segmenter.push(frame, burst.preSilenceMs);
      if (!result) return { state: 'open', accepted };
      if (result.kind === 'rejected') return { state: 'too-short', accepted, rejection: result.rejection };
      const rejection = checkBurstQuality(result.segment, gate, burst, diagnostics);
      if (rejection) return { state: 'too-short', accepted, rejection };
      const usable = result.segment.voiced.map(({ mfcc }) => mfcc).filter(finiteMfcc);
      if (usable.length < TEACH_MIN_USABLE_HOPS) {
        return { state: 'too-short', accepted, rejection: { reason: 'unvoiced' } };
      }
      collected.push(...usable);
      accepted++;
      return { state: 'accepted', accepted };
    },
    voicedMfccs: () => collected.slice(),
  };
}

function finiteMfcc(mfcc: Mfcc12): boolean {
  return mfcc.every(Number.isFinite);
}

export function calibrateFromSignal(
  pcm: Float32Array,
  track: LabelTrack,
  labels: readonly [string, string, string],
  gate: GateParams,
  burst: BurstParams,
  sepThreshold: number,
): { ok: true; draft: DraftProfile } | { ok: false; classIndex: ClassIndex; label: string; accepted: number } {
  const frames = frameWholeSignal(pcm, { yinThresholds: () => gate });
  const silence = track.segments.find((segment) => segment.label === 'silence');
  if (!silence) return { ok: false, classIndex: 0, label: labels[0], accepted: 0 };
  const silenceEnd = Math.min(silence.endMs, silence.startMs + SILENCE_MS);
  const silenceFrames = frames.filter((frame) =>
    frame.startSample * sampleMs >= silence.startMs && frame.endSampleExclusive * sampleMs <= silenceEnd,
  );
  const silenceLevelDb = seedRoomFloor(silenceFrames, gate);
  if (!Number.isFinite(silenceLevelDb)) return { ok: false, classIndex: 0, label: labels[0], accepted: 0 };

  const segmenter = createGateSegmenter(gate, burst, silenceLevelDb, silenceFrames);
  const grouped: [Mfcc12[], Mfcc12[], Mfcc12[]] = [[], [], []];
  const counts: [number, number, number] = [0, 0, 0];
  for (const frame of frames) {
    if (frame.endSampleExclusive * sampleMs <= silenceEnd) continue;
    const result = segmenter.push(
      { ...frame, gateOpen: false, floorDb: null, classification: null }, silenceEnd - silence.startMs,
    );
    if (result?.kind !== 'closed') continue;
    const { segment } = result;
    if (checkBurstQuality(segment, gate, burst)) continue;
    const usable = segment.voiced.map(({ mfcc }) => mfcc).filter(finiteMfcc);
    if (usable.length < TEACH_MIN_USABLE_HOPS) continue;
    const midpoint = (segment.onsetSample + segment.endSample) * sampleMs / 2;
    const labelled = track.segments.find(({ startMs, endMs }) => startMs <= midpoint && midpoint < endMs);
    const index = classIndices.find((i) => AUDIO_COMMANDS[i] === labelled?.label);
    if (index === undefined || counts[index] === TEACH_BURSTS) continue;
    grouped[index].push(...usable);
    counts[index]++;
  }

  for (const index of classIndices) {
    if (labels[index].trim().length === 0 || counts[index] < TEACH_BURSTS ||
        grouped[index].length < TEACH_MIN_HOPS_PER_CLASS) {
      return { ok: false, classIndex: index, label: labels[index], accepted: counts[index] };
    }
  }

  const training = classIndices.flatMap((classIndex) => grouped[classIndex].map((mfcc) => ({ classIndex, mfcc })));
  const model = trainGaussianModel(training);
  const distanceP95 = (index: ClassIndex) => percentileNearestRank(
    grouped[index].map((mfcc) => mahalanobisD2(model, index, mfcc)), CONSTANTS.burst.D2_PERCENTILE,
  );
  const profile: AudioProfile = {
    schemaVersion: 2,
    classes: classIndices.map((i) => ({ command: AUDIO_COMMANDS[i], label: labels[i] })),
    model,
    d2P95: [distanceP95(0), distanceP95(1), distanceP95(2)],
    trainingBurstCounts: counts,
    silenceLevelDb,
    lowSeparabilityFlag: false,
  };
  return { ok: true, draft: { profile, warnings: separabilityWarnings(pairwiseSeparability(model), sepThreshold) } };
}

export function finalizeProfile(draft: DraftProfile, continueDespiteWarning: boolean): AudioProfile {
  const hasWarning = draft.warnings.length > 0;
  if (hasWarning && !continueDespiteWarning) throw new Error('Re-record a sound before saving this profile');
  return { ...draft.profile, lowSeparabilityFlag: hasWarning };
}

export function calibrationMaxDurationMs(): number {
  return SILENCE_MS + AUDIO_COMMANDS.length * (CAPTURE_TIMEOUT_MS + REST_MS);
}
