import type {
  AudioProfile, BurstParams, CaptureTracker, ClassIndex, DraftProfile, GateParams, LabelTrack, Mfcc12,
} from './types.ts';
import { checkBurstShape, createGateSegmenter } from './command.ts';
import { CONSTANTS } from './constants.ts';
import { frameWholeSignal } from './framer.ts';
import { mahalanobisD2, trainGaussianModel } from './gaussian.ts';
import { stepNoiseFloor, stepVoiceGate } from './gates.ts';
import { AUDIO_COMMANDS } from './profile.ts';
import { pairwiseSeparability, separabilityWarnings } from './separability.ts';

const { HOP_LENGTH, SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const { TEACH_BURSTS, TEACH_MIN_USABLE_HOPS, TEACH_MIN_HOPS_PER_CLASS, SILENCE_MS, CAPTURE_TIMEOUT_MS, REST_MS } =
  CONSTANTS.calibration;
const sampleMs = 1000 / SAMPLE_RATE_HZ;
const hopMs = HOP_LENGTH * sampleMs;
const classIndices = [0, 1, 2] as const;

function percentileNearestRank(values: readonly number[], p: number): number {
  const sorted = values.slice().sort((a, b) => a - b);
  const i = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1));
  return sorted[i] ?? NaN;
}

export function createCaptureTracker(gate: GateParams, burst: BurstParams, floorDb: number): CaptureTracker {
  const segmenter = createGateSegmenter(burst);
  const collected: Mfcc12[] = [];
  let accepted = 0;
  // A capture window follows the wizard's rest/countdown.
  let quietMs = burst.preSilenceMs;
  let firstStart: number | null = null;
  let previousStart: number | null = null;
  let gateWasOpen = false;
  let timedOut = false;

  return {
    push(frame) {
      if (accepted === TEACH_BURSTS) return { state: 'accepted', accepted };
      firstStart ??= frame.startSample;
      timedOut ||= (frame.startSample - firstStart) * sampleMs >= CAPTURE_TIMEOUT_MS;
      if (timedOut) return { state: 'too-short', accepted };
      if (previousStart !== null && frame.startSample !== previousStart + HOP_LENGTH) {
        quietMs = 0;
        gateWasOpen = false;
      }
      previousStart = frame.startSample;
      const openVoicing = frame.voicing ?? 0;
      const voicing = gateWasOpen ? frame.voicingHold ?? openVoicing : openVoicing;
      const gateOpen = frame.floorDb === null
        ? stepVoiceGate(gateWasOpen, frame.energyDb, voicing, floorDb, gate)
        : frame.gateOpen;
      const segment = segmenter.push({ ...frame, gateOpen }, quietMs);
      gateWasOpen = gateOpen;
      quietMs = gateOpen ? 0 : quietMs + hopMs;
      if (!segment) return { state: 'open', accepted };
      if (checkBurstShape(segment, gate, burst) || segment.voicedHops < TEACH_MIN_USABLE_HOPS) {
        return { state: 'too-short', accepted };
      }
      collected.push(...segment.voiced.map((voiced) => voiced.mfcc));
      accepted++;
      return { state: 'accepted', accepted };
    },
    voicedMfccs: () => collected.slice(),
  };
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
  const silenceLevels = frames.filter((frame) =>
    frame.startSample * sampleMs >= silence.startMs && frame.endSampleExclusive * sampleMs <= silenceEnd,
  ).map((frame) => frame.energyDb);
  const silenceLevelDb = percentileNearestRank(silenceLevels, CONSTANTS.gate.FLOOR_SEED_PERCENTILE);
  if (!Number.isFinite(silenceLevelDb)) return { ok: false, classIndex: 0, label: labels[0], accepted: 0 };

  const segmenter = createGateSegmenter(burst);
  const grouped: [Mfcc12[], Mfcc12[], Mfcc12[]] = [[], [], []];
  const counts: [number, number, number] = [0, 0, 0];
  let floorDb = silenceLevelDb;
  let gateOpen = false;
  let quietMs = silenceEnd - silence.startMs;
  for (const frame of frames) {
    if (frame.endSampleExclusive * sampleMs <= silenceEnd) continue;
    const openVoicing = frame.voicing ?? 0;
    const voicing = gateOpen ? frame.voicingHold ?? openVoicing : openVoicing;
    gateOpen = stepVoiceGate(gateOpen, frame.energyDb, voicing, floorDb, gate);
    const segment = segmenter.push({ ...frame, gateOpen, floorDb, classification: null }, quietMs);
    floorDb = stepNoiseFloor(floorDb, frame.energyDb, openVoicing, gateOpen, hopMs, gate);
    quietMs = gateOpen ? 0 : quietMs + hopMs;
    if (!segment || checkBurstShape(segment, gate, burst) || segment.voicedHops < TEACH_MIN_USABLE_HOPS) continue;
    const midpoint = (segment.onsetSample + segment.endSample) * sampleMs / 2;
    const labelled = track.segments.find(({ startMs, endMs }) => startMs <= midpoint && midpoint < endMs);
    const index = classIndices.find((i) => AUDIO_COMMANDS[i] === labelled?.label);
    if (index === undefined || counts[index] === TEACH_BURSTS) continue;
    grouped[index].push(...segment.voiced.map((voiced) => voiced.mfcc));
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
