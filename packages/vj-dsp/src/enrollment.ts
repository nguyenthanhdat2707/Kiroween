import { CONSTANTS } from './constants.ts';
import { dtwDistance, normalizeCepstralMean, type MfccSequence } from './dtw.ts';
import { percentileNearestRank } from './noiseFloor.ts';
import type { Command } from './types.ts';

const {
  CONSIST_ABS, CONSIST_FACTOR, DISTINCT_FACTOR, D_REJECT_FACTOR, D_REJECT_PERCENTILE,
  ENROLL_MAX_RETRIES, ENROLL_MIN_CONSISTENT, ENROLL_TAKES,
} = CONSTANTS.enroll;

export interface CommandTemplate {
  readonly command: Command;
  /** Each sequence has already been cepstral-mean normalized. */
  readonly takes: readonly MfccSequence[];
  readonly intraDistance: number;
  readonly rejectThreshold: number;
}

export type EnrollmentStatus = 'collecting' | 'complete' | 'choose-different-word';

export interface AddTakeResult {
  readonly kind: 'accepted' | 'inconsistent-take';
  readonly distance: number;
  readonly accepted: number;
  readonly retriesRemaining: number;
  readonly status: EnrollmentStatus;
}

export interface Enrollment {
  /** Submit one segmented burst. After reaching a terminal status, returns the final result. */
  addTake(take: MfccSequence): AddTakeResult;
  /** Available once the minimum number of consistent takes has been collected. */
  buildTemplate(): CommandTemplate | null;
}

function median(distances: readonly number[]): number {
  if (distances.length === 0) return 0;
  const sorted = distances.slice().sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}

export function createEnrollment(command: Command): Enrollment {
  const takes: MfccSequence[] = [];
  const pairDistances: number[][] = [];
  let provisionalSecond: MfccSequence | null = null;
  let lastResult: AddTakeResult | null = null;
  let retriesUsed = 0;

  function intraDistance(): number {
    return median(pairDistances.flatMap((row, index) => row.slice(0, index)));
  }

  function record(take: MfccSequence, distances: readonly number[]): void {
    for (const [index, distance] of distances.entries()) pairDistances[index].push(distance);
    pairDistances.push([...distances, Infinity]); // Exclude self-matches in leave-one-out scoring.
    takes.push(take);
  }

  function scoreTake(take: MfccSequence, distances: readonly number[]): number {
    if (distances.some((distance) => !Number.isFinite(distance))) return Infinity;
    const distance = median(distances);
    if (provisionalSecond) {
      const fromSecond = dtwDistance(take, provisionalSecond);
      const closest = Math.min(distance, fromSecond);
      if (closest > CONSIST_ABS) return closest;
      if (fromSecond < distance) takes[0] = provisionalSecond;
      provisionalSecond = null;
      record(take, [closest]);
      return closest;
    }

    if (distance <= Math.max(CONSIST_ABS, CONSIST_FACTOR * intraDistance())) {
      record(take, distances);
    } else if (takes.length === 1) {
      // The next take can identify which member of the disagreeing first pair to retain.
      provisionalSecond = take;
    }
    return distance;
  }

  return {
    addTake(input) {
      if (lastResult && lastResult.status !== 'collecting') return lastResult;
      if (lastResult?.kind === 'inconsistent-take') retriesUsed++;
      const previousCount = takes.length;
      const take = normalizeCepstralMean(input);
      const distance = take ? scoreTake(take, takes.map((other) => dtwDistance(take, other))) : Infinity;
      const kind = takes.length > previousCount ? 'accepted' : 'inconsistent-take';
      const exhausted = kind === 'inconsistent-take' && retriesUsed === ENROLL_MAX_RETRIES;
      let status: EnrollmentStatus = 'collecting';
      if (takes.length === ENROLL_TAKES || exhausted) {
        status = takes.length >= ENROLL_MIN_CONSISTENT ? 'complete' : 'choose-different-word';
      }
      lastResult = Object.freeze({
        kind, distance, accepted: takes.length, retriesRemaining: ENROLL_MAX_RETRIES - retriesUsed, status,
      });
      return lastResult;
    },
    buildTemplate() {
      if (takes.length < ENROLL_MIN_CONSISTENT) return null;
      const nearest = pairDistances.map((row) => Math.min(...row));
      return Object.freeze({
        command,
        takes: Object.freeze(takes.slice()),
        intraDistance: intraDistance(),
        rejectThreshold: percentileNearestRank(nearest, D_REJECT_PERCENTILE) * D_REJECT_FACTOR,
      });
    },
  };
}

export interface DistinctnessConflict {
  readonly commands: readonly [Command, Command];
  readonly crossDistance: number;
  readonly minimumDistance: number;
}

/** Check every supplied command pair. The enrollment flow supplies the completed templates. */
export function checkDistinctness(templates: readonly CommandTemplate[]): {
  readonly distinct: boolean;
  readonly conflicts: readonly DistinctnessConflict[];
} {
  const conflicts: DistinctnessConflict[] = [];
  for (const [index, a] of templates.entries()) {
    for (const b of templates.slice(index + 1)) {
      if (a.command === b.command) continue;
      const crossDistance = median(a.takes.flatMap((take) => b.takes.map((other) => dtwDistance(take, other))));
      const minimumDistance = DISTINCT_FACTOR * Math.max(a.intraDistance, b.intraDistance);
      // Two identical sets can have both sides of the ratio at zero and still be indistinguishable.
      if (crossDistance === 0 || !Number.isFinite(crossDistance) || crossDistance < minimumDistance) {
        conflicts.push({ commands: [a.command, b.command], crossDistance, minimumDistance });
      }
    }
  }
  return { distinct: conflicts.length === 0, conflicts };
}
