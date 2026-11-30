import { CONSTANTS } from './constants.ts';
import type { Mfcc12 } from './types.ts';

export type MfccSequence = readonly Mfcc12[];

const { CEPSTRUM_COUNT } = CONSTANTS.dsp;
const { DTW_BAND } = CONSTANTS.enroll;

/** Center c1–c12 independently within a take, leaving the input untouched. */
export function normalizeCepstralMean(take: MfccSequence): MfccSequence | null {
  const first = take[0];
  if (!first) return null;
  const means = new Float64Array(CEPSTRUM_COUNT);
  for (const frame of take) {
    if (frame.length !== CEPSTRUM_COUNT) return null;
    for (let c = 0; c < CEPSTRUM_COUNT; c++) {
      // Accumulate relative to the first frame so a constant coefficient centers to exact zero.
      means[c] += (frame[c] - first[c]) / take.length;
    }
  }
  if (!means.every(Number.isFinite)) return null;
  const centered: Mfcc12[] = [];
  for (const frame of take) {
    const values = frame.map((value, c) => (value - first[c]) - means[c]);
    if (!values.every(Number.isFinite)) return null;
    centered.push(Object.freeze(values) as unknown as Mfcc12);
  }
  return Object.freeze(centered);
}

function frameDistance(a: Mfcc12, b: Mfcc12): number {
  let squared = 0;
  for (let c = 0; c < CEPSTRUM_COUNT; c++) squared += (a[c] - b[c]) ** 2;
  return Math.sqrt(squared);
}

/** Mean Euclidean distance along the minimum-cost DTW path between two centered takes. */
export function dtwDistance(a: MfccSequence, b: MfccSequence): number {
  if (a.length === 0 || b.length === 0) return Infinity;
  const [rows, columns] = a.length >= b.length ? [a, b] : [b, a];
  const width = columns.length + 1;
  let previousCost = new Float64Array(width).fill(Infinity);
  let currentCost = new Float64Array(width);
  let previousSteps = new Uint32Array(width);
  let currentSteps = new Uint32Array(width);
  previousCost[0] = 0;

  // Center the Sakoe–Chiba band on the endpoint-to-endpoint diagonal for unequal durations.
  // Rounding the center to a column keeps the band connected at subframe radii.
  const radius = Math.floor((columns.length - 1) * DTW_BAND);
  const slope = (columns.length - 1) / Math.max(1, rows.length - 1);
  for (let i = 1; i <= rows.length; i++) {
    const center = Math.round((i - 1) * slope) + 1;
    const start = Math.max(1, center - radius);
    const end = Math.min(columns.length, center + radius);
    currentCost.fill(Infinity);
    for (let j = start; j <= end; j++) {
      let cost = previousCost[j - 1];
      let steps = previousSteps[j - 1];
      if (previousCost[j] < cost || (previousCost[j] === cost && previousSteps[j] < steps)) {
        cost = previousCost[j];
        steps = previousSteps[j];
      }
      if (currentCost[j - 1] < cost || (currentCost[j - 1] === cost && currentSteps[j - 1] < steps)) {
        cost = currentCost[j - 1];
        steps = currentSteps[j - 1];
      }
      currentCost[j] = cost + frameDistance(rows[i - 1], columns[j - 1]);
      currentSteps[j] = steps + 1;
    }
    [previousCost, currentCost] = [currentCost, previousCost];
    [previousSteps, currentSteps] = [currentSteps, previousSteps];
  }
  return previousCost[columns.length] / previousSteps[columns.length];
}
