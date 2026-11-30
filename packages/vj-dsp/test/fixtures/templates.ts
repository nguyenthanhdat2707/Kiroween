// Test-side template builder: reproduces the DESIGN-sound-enrollment.md leave-one-out reject threshold
// (p95 nearest-rank of each take's nearest other take, times D_REJECT_FACTOR) from dtwDistance only, so the matcher and
// distinctness tests do not depend on the enrollment state machine being correct.

import { CONSTANTS, dtwDistance, normalizeCepstralMean, percentileNearestRank } from '../../src/index.ts';
import type { Command, CommandTemplate, Mfcc12 } from '../../src/index.ts';

export type Take = readonly Mfcc12[];

export function normalized(take: Take): Take {
  const n = normalizeCepstralMean(take);
  if (n === null) throw new Error('empty take');
  return n;
}

function median(values: readonly number[]): number {
  const s = values.slice().sort((a, b) => a - b);
  return s.length === 0 ? 0 : (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
}

export function nearestOtherDistances(takes: readonly Take[]): readonly number[] {
  return takes.map((t, i) => Math.min(...takes.filter((_, j) => j !== i).map((o) => dtwDistance(t, o))));
}

export function templateFrom(command: Command, rawTakes: readonly Take[]): CommandTemplate {
  const takes = rawTakes.map(normalized);
  const pairs: number[] = [];
  for (let i = 0; i < takes.length; i++) for (let j = 0; j < i; j++) pairs.push(dtwDistance(takes[i], takes[j]));
  return {
    command,
    takes,
    intraDistance: median(pairs),
    rejectThreshold: percentileNearestRank(nearestOtherDistances(takes), CONSTANTS.enroll.D_REJECT_PERCENTILE) * CONSTANTS.enroll.D_REJECT_FACTOR,
  };
}

/** A deterministic, tiny per-frame perturbation (|delta| <= amp) so takes are consistent under any CONSIST_ABS. */
export function jittered(take: Take, seed: number, amp = 0.05): Take {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  const next = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return take.map((f) => f.map((v) => v + amp * (2 * next() - 1)) as unknown as Mfcc12);
}
