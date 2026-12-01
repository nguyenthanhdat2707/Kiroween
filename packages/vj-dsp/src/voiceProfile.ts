import { CONSTANTS } from './constants.ts';
import { dtwDistance, normalizeCepstralMean, type MfccSequence } from './dtw.ts';
import { percentileNearestRank } from './noiseFloor.ts';
import type { Mfcc12 } from './types.ts';

const { CEPSTRUM_COUNT, VARIANCE_FLOOR_EPSILON } = CONSTANTS.dsp;
const { D_REJECT_FACTOR, D_REJECT_PERCENTILE, MARGIN_FACTOR } = CONSTANTS.enroll;

/** Floor for DTW word template threshold when 3 takes are near-identical. */
const MIN_WORD_REJECT_THRESHOLD = 2.0;
/** Extra margin required when DTW overrides a disagreeing ASR command or recovers unclear speech. */
const OVERRIDE_THRESHOLD_FRACTION = 0.8;
const SINGLE_COMMAND_THRESHOLD_FRACTION = 0.6;
const OVERRIDE_MARGIN_FACTOR = 1.3;
const MIN_DURATION_RATIO = 0.5;
const MAX_DURATION_RATIO = 1.8;
/** Minimum variance floor per MFCC coefficient for speaker gating (prevents 1-dim spike). */
const SPEAKER_VARIANCE_FLOOR = Math.max(VARIANCE_FLOOR_EPSILON, 0.25);
/** Minimum derived threshold on per-coefficient diagonal Mahalanobis distance. */
const MIN_SPEAKER_THRESHOLD = 1.5;
const SPEAKER_SPREAD_MARGIN = 1.5;

export interface TaughtWordTemplate<K extends string = string> {
  readonly command: K;
  /** Each take is already cepstral-mean normalized (c1..c12). */
  readonly takes: readonly MfccSequence[];
  readonly intraDistance: number;
  readonly rejectThreshold: number;
}

export type WordTemplateMatch<K extends string = string> = Readonly<{
  distance: number;
  secondBestDistance: number;
  rejectThreshold: number;
}> & (
  | Readonly<{ ok: true; command: K; confidentOverride: boolean }>
  | Readonly<{ ok: false; reason: 'empty' | 'unknown-word' | 'ambiguous'; closestCommand: K | null }>
);

export interface SpeakerProfile {
  readonly mean: Mfcc12;
  readonly variance: Mfcc12;
  /** Threshold derived from the teaching takes' own spread (p95 * margin). */
  readonly threshold: number;
  readonly takeCount: number;
  readonly frameCount: number;
}

export interface SpeakerScore {
  readonly distance: number;
  readonly threshold: number;
  readonly accepted: boolean;
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Build a taught-word template from 2 or more (typically 3) raw MFCC takes of a core command.
 * Each take is cepstral-mean normalized; the rejection threshold comes from the takes' own
 * leave-one-out nearest-neighbour spread with D_REJECT_FACTOR margin.
 */
export function buildTaughtWordTemplate<K extends string>(
  command: K,
  rawTakes: readonly MfccSequence[],
): TaughtWordTemplate<K> | null {
  const takes = rawTakes
    .map((take) => normalizeCepstralMean(take))
    .filter((take): take is MfccSequence => take !== null && take.length > 0);
  if (takes.length < 2) return null;

  const pairDistances: number[] = [];
  const nearest: number[] = [];
  for (let i = 0; i < takes.length; i++) {
    let best = Infinity;
    for (let j = 0; j < takes.length; j++) {
      if (i === j) continue;
      const d = dtwDistance(takes[i]!, takes[j]!);
      if (Number.isFinite(d)) {
        if (i < j) pairDistances.push(d);
        if (d < best) best = d;
      }
    }
    if (Number.isFinite(best)) nearest.push(best);
  }
  if (nearest.length === 0) return null;
  const intraDistance = median(pairDistances);
  const p95 = percentileNearestRank(nearest, D_REJECT_PERCENTILE);
  const rejectThreshold = Math.max(MIN_WORD_REJECT_THRESHOLD, p95 * D_REJECT_FACTOR);
  return Object.freeze({
    command,
    takes: Object.freeze(takes),
    intraDistance,
    rejectThreshold,
  });
}

/** Match one active-speech MFCC sequence against taught-word templates using banded DTW. */
export function matchTaughtWords<K extends string>(
  input: MfccSequence,
  templates: readonly TaughtWordTemplate<K>[],
): WordTemplateMatch<K> {
  if (templates.length === 0) {
    return {
      ok: false, reason: 'empty', closestCommand: null,
      distance: Infinity, secondBestDistance: Infinity, rejectThreshold: Infinity,
    };
  }
  const take = normalizeCepstralMean(input);
  if (!take || take.length === 0) {
    return {
      ok: false, reason: 'empty', closestCommand: null,
      distance: Infinity, secondBestDistance: Infinity, rejectThreshold: Infinity,
    };
  }
  const ranked = templates.map((t) => ({
    template: t,
    command: t.command,
    rejectThreshold: t.rejectThreshold,
    distance: Math.min(...t.takes.map((other) => dtwDistance(take, other))),
  })).filter((r) => Number.isFinite(r.distance)).sort((a, b) => a.distance - b.distance);

  const nearest = ranked[0];
  if (!nearest) {
    return {
      ok: false, reason: 'unknown-word', closestCommand: null,
      distance: Infinity, secondBestDistance: Infinity, rejectThreshold: Infinity,
    };
  }
  const distance = nearest.distance;
  const secondBestDistance = ranked.find((r) => r.command !== nearest.command)?.distance ?? Infinity;
  if (distance > nearest.rejectThreshold) {
    return {
      ok: false, reason: 'unknown-word', closestCommand: nearest.command,
      distance, secondBestDistance, rejectThreshold: nearest.rejectThreshold,
    };
  }
  if (distance === secondBestDistance || secondBestDistance < MARGIN_FACTOR * distance) {
    return {
      ok: false, reason: 'ambiguous', closestCommand: nearest.command,
      distance, secondBestDistance, rejectThreshold: nearest.rejectThreshold,
    };
  }
  const taughtCommandCount = new Set(templates.map((t) => t.command)).size;
  const medianTakeFrames = median(nearest.template.takes.map((t) => t.length));
  const durationOk = medianTakeFrames > 0
    && take.length >= MIN_DURATION_RATIO * medianTakeFrames
    && take.length <= MAX_DURATION_RATIO * medianTakeFrames;
  const marginOk = taughtCommandCount >= 2
    ? secondBestDistance >= OVERRIDE_MARGIN_FACTOR * distance
    : distance <= SINGLE_COMMAND_THRESHOLD_FRACTION * nearest.rejectThreshold;
  const confidentOverride = durationOk
    && distance <= OVERRIDE_THRESHOLD_FRACTION * nearest.rejectThreshold
    && marginOk;
  return {
    ok: true, command: nearest.command, confidentOverride,
    distance, secondBestDistance, rejectThreshold: nearest.rejectThreshold,
  };
}

/**
 * Mean per-coefficient diagonal Mahalanobis squared distance across c1..c12.
 * Expected value on the speaker's own pooled frames is ~1.0.
 */
export function speakerFrameDistance(mean: Mfcc12, variance: Mfcc12, frame: Mfcc12): number {
  let sum = 0;
  for (let c = 0; c < CEPSTRUM_COUNT; c++) {
    const diff = frame[c]! - mean[c]!;
    sum += (diff * diff) / variance[c]!;
  }
  return sum / CEPSTRUM_COUNT;
}

/** Mean speaker distance over a take's voiced MFCC frames (non-CMN raw c1..c12). */
export function meanSpeakerDistance(mean: Mfcc12, variance: Mfcc12, voicedFrames: MfccSequence): number {
  if (voicedFrames.length === 0) return Infinity;
  let total = 0;
  for (const frame of voicedFrames) total += speakerFrameDistance(mean, variance, frame);
  return total / voicedFrames.length;
}

/**
 * Build a diagonal-Gaussian speaker profile from per-take voiced MFCC sequences.
 * The threshold is derived from the teaching takes' own spread (95th percentile * margin).
 */
export function buildSpeakerProfile(takeVoicedSequences: readonly MfccSequence[]): SpeakerProfile | null {
  const validTakes = takeVoicedSequences.filter((seq) => seq.length > 0);
  if (validTakes.length === 0) return null;
  let frameCount = 0;
  const sum = new Float64Array(CEPSTRUM_COUNT);
  for (const seq of validTakes) {
    for (const frame of seq) {
      frameCount += 1;
      for (let c = 0; c < CEPSTRUM_COUNT; c++) sum[c]! += frame[c]!;
    }
  }
  if (frameCount < 2) return null;
  const meanArr = Array<number>(CEPSTRUM_COUNT);
  for (let c = 0; c < CEPSTRUM_COUNT; c++) meanArr[c] = sum[c]! / frameCount;
  const mean = Object.freeze(meanArr) as unknown as Mfcc12;

  const sq = new Float64Array(CEPSTRUM_COUNT);
  for (const seq of validTakes) {
    for (const frame of seq) {
      for (let c = 0; c < CEPSTRUM_COUNT; c++) {
        const d = frame[c]! - mean[c]!;
        sq[c]! += d * d;
      }
    }
  }
  const varArr = Array<number>(CEPSTRUM_COUNT);
  for (let c = 0; c < CEPSTRUM_COUNT; c++) varArr[c] = sq[c]! / frameCount + SPEAKER_VARIANCE_FLOOR;
  const variance = Object.freeze(varArr) as unknown as Mfcc12;

  const takeScores = validTakes
    .map((seq) => meanSpeakerDistance(mean, variance, seq))
    .filter(Number.isFinite);
  const p95 = takeScores.length > 0 ? percentileNearestRank(takeScores, D_REJECT_PERCENTILE) : 1;
  const threshold = Math.max(MIN_SPEAKER_THRESHOLD, p95 * SPEAKER_SPREAD_MARGIN);
  return Object.freeze({
    mean,
    variance,
    threshold,
    takeCount: validTakes.length,
    frameCount,
  });
}

/** Score an utterance's voiced frames against a saved speaker profile with a user-adjustable margin multiplier. */
export function scoreSpeaker(
  profile: SpeakerProfile,
  voicedFrames: MfccSequence,
  marginMultiplier = 1,
): SpeakerScore {
  const safeMult = Number.isFinite(marginMultiplier) && marginMultiplier > 0 ? marginMultiplier : 1;
  const threshold = profile.threshold * safeMult;
  const distance = meanSpeakerDistance(profile.mean, profile.variance, voicedFrames);
  return {
    distance,
    threshold,
    accepted: Number.isFinite(distance) && distance <= threshold,
  };
}
