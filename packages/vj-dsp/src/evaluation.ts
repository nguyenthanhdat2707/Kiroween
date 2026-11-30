import type { AudioProfile, BurstParams, EvaluationReport, GateParams, LabelTrack } from './types.ts';
import { NotImplementedError } from './types.ts';

export function evaluateFixture(
  samples: Float32Array,
  track: LabelTrack,
  profile: AudioProfile,
  gate: GateParams,
  burst: BurstParams,
): EvaluationReport {
  throw new NotImplementedError('evaluateFixture');
}

export function silenceCheck(samples: Float32Array, profile: AudioProfile, gate: GateParams, burst: BurstParams): { events: number } {
  throw new NotImplementedError('silenceCheck');
}

export function validateTakeSeparation(sets: readonly { takeId: string; takeSet: string }[]): { ok: boolean; errors: readonly string[] } {
  throw new NotImplementedError('validateTakeSeparation');
}
