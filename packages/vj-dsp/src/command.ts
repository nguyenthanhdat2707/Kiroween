import type {
  AudioProfile, BurstFrame, BurstParams, BurstTracker, ClassIndex, CommandCandidate, GateParams, Rejection,
} from './types.ts';
import { CONSTANTS } from './constants.ts';
import { d2Rejected, mahalanobisD2 } from './gaussian.ts';

const { HOP_LENGTH, SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const hopMs = HOP_LENGTH * 1000 / SAMPLE_RATE_HZ;
const classes = [0, 1, 2] as const;

interface SegmentedBurst {
  onsetSample: number;
  endSample: number;
  preSilenceMs: number;
  voiced: BurstFrame[];
  flatness: (number | null)[];
  voicedHops: number;
  totalHops: number;
}

/** Day-1 segmentation over the caller's hysteretic gate, shared with teaching. */
export function createGateSegmenter(params: BurstParams) {
  let active: SegmentedBurst | null = null;
  let lastStart: number | null = null;
  let closedHops = 0;

  function reset() {
    active = null;
    lastStart = null;
    closedHops = 0;
  }

  return {
    push(frame: BurstFrame, preSilenceMs: number): SegmentedBurst | null {
      if (lastStart !== null && frame.startSample !== lastStart + HOP_LENGTH) reset();
      lastStart = frame.startSample;
      if (frame.gateOpen) {
        active ??= {
          onsetSample: frame.startSample,
          endSample: frame.endSampleExclusive,
          preSilenceMs,
          voiced: [],
          flatness: [],
          voicedHops: 0,
          totalHops: 0,
        };
        closedHops = 0;
        active.endSample = frame.endSampleExclusive;
        active.voicedHops++;
        active.totalHops = (frame.startSample - active.onsetSample) / HOP_LENGTH + 1;
        // Keep enough evidence for valid bursts, even when the stream never closes.
        if (active.voicedHops * hopMs <= params.maxBurstMs) {
          active.voiced.push(frame);
          active.flatness.push(frame.flatness);
        }
        return null;
      }
      if (!active) return null;
      if (++closedHops * hopMs < params.endSilenceMs) {
        if (active.voicedHops * hopMs <= params.maxBurstMs) active.flatness.push(frame.flatness);
        return null;
      }
      const ended = active;
      active = null;
      closedHops = 0;
      return ended;
    },
    reset,
  };
}

export function checkBurstShape(segment: SegmentedBurst, gate: GateParams, params: BurstParams): Rejection | null {
  const durationMs = segment.voicedHops * hopMs;
  if (segment.preSilenceMs < params.preSilenceMs) return { reason: 'pre-silence' };
  if (durationMs > params.maxBurstMs) return { reason: 'too-long' };
  if (durationMs < params.minBurstMs) return { reason: 'too-short' };
  if (segment.voicedHops / segment.totalHops < gate.voicedFracMin) return { reason: 'unvoiced' };
  return null;
}

export function createBurstTracker(audioProfile: AudioProfile, gate: GateParams, burst: BurstParams): BurstTracker {
  const segmenter = createGateSegmenter(burst);

  return {
    push(frame, silenceBeforeMs): CommandCandidate | null {
      const segment = segmenter.push(frame, silenceBeforeMs);
      if (!segment) return null;
      const { onsetSample, endSample, voiced, voicedHops } = segment;
      const bounds = { onsetSample, endSample };
      const failedShape = checkBurstShape(segment, gate, burst);
      if (failedShape) return { ...bounds, ok: false, rejection: failedShape };

      // The closing confirmation hops fall outside the burst's recorded bounds.
      const flatness = segment.flatness.slice(0, segment.totalHops)
        .filter((value): value is number => value !== null)
        .sort((a, b) => a - b);
      if (flatness.length > 0) {
        const lowerMiddle = flatness[Math.floor((flatness.length - 1) / 2)];
        const upperMiddle = flatness[Math.floor(flatness.length / 2)];
        if ((lowerMiddle + upperMiddle) / 2 > CONSTANTS.gate.SFM_VETO) {
          return { ...bounds, ok: false, rejection: { reason: 'flat-spectrum' } };
        }
      }

      const votes = [0, 0, 0];
      for (const { classification } of voiced) {
        if (classification && classification.confidence >= burst.confidenceThreshold) {
          votes[classification.argmaxClass]++;
        }
      }
      const winner = classes.reduce<ClassIndex>(
        (best, index) => votes[index] > votes[best] ? index : best, classes[0],
      );
      const sound = audioProfile.classes[winner];
      if (!sound || votes[winner] === 0 || votes[winner] / voicedHops < burst.voteFraction) {
        return { ...bounds, ok: false, rejection: { reason: 'not-calibrated-sound' } };
      }
      const posterior = voiced.reduce((sum, { classification }) =>
        sum + (classification?.posteriors[winner] ?? 0), 0);
      if (posterior / voicedHops < burst.meanPosteriorMin) {
        return { ...bounds, ok: false, rejection: { reason: 'low-confidence' } };
      }
      const distance = voiced.reduce((sum, { mfcc }) =>
        sum + mahalanobisD2(audioProfile.model, winner, mfcc), 0);
      if (d2Rejected(distance / voicedHops, audioProfile.d2P95[winner], gate.d2Factor)) {
        return { ...bounds, ok: false, rejection: { reason: 'unknown-d2' } };
      }
      return { ...bounds, ok: true, command: sound.command };
    },
    reset: segmenter.reset,
  };
}
