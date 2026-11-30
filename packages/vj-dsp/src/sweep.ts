import type { BurstParams, Fixture, GateParams, ThresholdsRecord } from './types.ts';
import { NotImplementedError } from './types.ts';

export function sweepGateParams(
  tuningTakes: readonly Fixture[],
  silenceFixtures: readonly Fixture[],
  base: GateParams,
): ThresholdsRecord['entries'] {
  throw new NotImplementedError('sweepGateParams');
}

export function sweepBurstParams(
  tuningTakes: readonly Fixture[],
  speechNegativeFixture: Fixture,
  base: BurstParams,
): ThresholdsRecord['entries'] {
  throw new NotImplementedError('sweepBurstParams');
}

export function deriveSeparabilityThreshold(
  observations: readonly { distance: number; confusion: number }[],
  budget: number,
  fallback: number,
): number {
  throw new NotImplementedError('deriveSeparabilityThreshold');
}
