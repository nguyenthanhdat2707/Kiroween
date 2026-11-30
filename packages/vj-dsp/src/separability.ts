import type { GaussianModel, Mfcc12, PairDistance } from './types.ts';
import { CONSTANTS } from './constants.ts';

export function bhattacharyyaDistance(mA: Mfcc12, vA: Mfcc12, mB: Mfcc12, vB: Mfcc12): number {
  let distance = 0;
  for (let i = 0; i < CONSTANTS.dsp.CEPSTRUM_COUNT; i++) {
    const smaller = Math.min(vA[i], vB[i]);
    const larger = Math.max(vA[i], vB[i]);
    const average = smaller + (larger - smaller) / 2;
    const meanTerm = (mA[i] - mB[i]) ** 2 / average / 8;
    const varianceTerm = vA[i] === vB[i] ? 0 : Math.max(0,
      (Math.log(average) - (Math.log(vA[i]) + Math.log(vB[i])) / 2) / 2,
    );
    distance += meanTerm + varianceTerm;
  }
  return distance;
}

export function pairwiseSeparability(model: GaussianModel): readonly PairDistance[] {
  const { means, variance } = model;
  return ([[0, 1], [0, 2], [1, 2]] as const).map(([a, b]) => ({
    a, b, distance: bhattacharyyaDistance(means[a], variance, means[b], variance),
  }));
}

export function separabilityWarnings(pairs: readonly PairDistance[], threshold: number): readonly PairDistance[] {
  return pairs.filter(({ distance }) => distance < threshold);
}
