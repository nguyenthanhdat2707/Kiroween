// Shared nearest-rank percentile. Task 12.1 adds the room-relative floor/SFM baseline here;
// the percentile is needed on Day 1 by calibration (floor seed, d² p95) and the pipeline join.
export function percentileNearestRank(values: readonly number[], p: number): number {
  const sorted = values.slice().sort((a, b) => a - b);
  const i = Math.max(0, Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1));
  return sorted[i] ?? NaN;
}
