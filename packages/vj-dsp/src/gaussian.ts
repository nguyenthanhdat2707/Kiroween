import type { ClassIndex, ClassificationResult, GaussianModel, Mfcc12 } from './types.ts';
import { CONSTANTS } from './constants.ts';

const { CEPSTRUM_COUNT, VARIANCE_FLOOR_EPSILON } = CONSTANTS.dsp;
const classes = [0, 1, 2] as const;

export function trainGaussianModel(frames: readonly { classIndex: ClassIndex; mfcc: Mfcc12 }[]): GaussianModel {
  const groups = classes.map((classIndex) => frames.filter((frame) => frame.classIndex === classIndex));
  if (groups.some((group) => group.length === 0)) throw new RangeError('Training requires all three classes');
  const means = groups.map((group) => {
    const sum = Array<number>(CEPSTRUM_COUNT).fill(0);
    for (const frame of group) {
      for (let i = 0; i < CEPSTRUM_COUNT; i++) sum[i] += frame.mfcc[i];
    }
    return sum.map((value) => value / group.length) as unknown as Mfcc12;
  });
  const pooled = Array<number>(CEPSTRUM_COUNT).fill(0);
  // As in the spike, pool the within-class population variances with equal class weights.
  for (const classIndex of classes) {
    const group = groups[classIndex];
    const mean = means[classIndex];
    const residuals = Array<number>(CEPSTRUM_COUNT).fill(0);
    for (const frame of group) {
      for (let i = 0; i < CEPSTRUM_COUNT; i++) residuals[i] += (frame.mfcc[i] - mean[i]) ** 2;
    }
    for (let i = 0; i < CEPSTRUM_COUNT; i++) pooled[i] += residuals[i] / group.length;
  }
  const variance = pooled.map((value) =>
    value / classes.length + VARIANCE_FLOOR_EPSILON,
  ) as unknown as Mfcc12;
  return { means, variance };
}

export function classify(model: GaussianModel, mfcc: Mfcc12): ClassificationResult {
  const distances = classes.map((index) => mahalanobisD2(model, index, mfcc));
  const best = Math.min(...distances);
  const argmaxClass = classes.find((index) => distances[index] === best) ?? classes[0];
  // The pooled variance gives all classes the same normalizing factor. Subtract
  // the best distance before exponentiation to keep distant inputs classifiable.
  const [a, b, c] = distances.map((distance) => Math.exp((best - distance) / 2));
  const total = a + b + c;
  const posteriors = Number.isFinite(best) ? [a / total, b / total, c / total] as const
    : [1 / 3, 1 / 3, 1 / 3] as const;
  return { argmaxClass, posteriors, confidence: posteriors[argmaxClass] };
}

// credit: Tokk (MIT) core/classify/knn.ts, re-implemented, credited
export function mahalanobisD2(model: GaussianModel, classIndex: ClassIndex, mfcc: Mfcc12): number {
  const mean = model.means[classIndex];
  let distance = 0;
  for (let i = 0; i < CEPSTRUM_COUNT; i++) distance += (mfcc[i] - mean[i]) ** 2 / model.variance[i];
  return distance;
}

// credit: Tokk (MIT) core/classify/knn.ts, re-implemented, credited
export function d2Rejected(meanD2: number, classD2P95: number, factor: number): boolean {
  return meanD2 > classD2P95 * factor;
}
