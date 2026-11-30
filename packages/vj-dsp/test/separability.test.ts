// Task 5.2 [test] - Separability metric, pair list, warnings, low-separability flag.
// Property 7: Separability.   Validates: R2.1, R2.2, R2.4
// Interface: bhattacharyyaDistance(mA, vA, mB, vB), pairwiseSeparability(model), separabilityWarnings(pairs, threshold)
// (packages/vj-dsp/src/separability.ts), finalizeProfile(draft, continueDespiteWarning) (src/calibration.ts).
// Metric for equal variances (R2.1): (1/8) * sum_k (mu_ik - mu_jk)^2 / sigma_k^2. For unequal variances the standard
// Bhattacharyya distance is used for the non-negativity, symmetry and zero-at-identity checks only.

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  CONSTANTS,
  bhattacharyyaDistance,
  finalizeProfile,
  pairwiseSeparability,
  separabilityWarnings,
} from '../src/index.ts';
import type { AudioProfile, ClassIndex, DraftProfile, GaussianModel, Mfcc12, PairDistance } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;

const asMfcc = (a: readonly number[]): Mfcc12 => a as unknown as Mfcc12;
const num = (lo: number, hi: number) => fc.double({ min: lo, max: hi, noNaN: true }).map((v) => v + 0);
const meanArb = fc.array(num(-20, 20), { minLength: 12, maxLength: 12 }).map(asMfcc);
const varArb = fc.array(num(0.01, 25), { minLength: 12, maxLength: 12 }).map(asMfcc);
const modelArb = fc.tuple(meanArb, meanArb, meanArb, varArb).map(([a, b, c, variance]): GaussianModel => ({ means: [a, b, c], variance }));

function formula(mA: Mfcc12, mB: Mfcc12, v: Mfcc12): number {
  let s = 0;
  for (let k = 0; k < 12; k++) s += (mA[k] - mB[k]) ** 2 / v[k];
  return s / 8;
}

const near = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

describe('Property 7: separability metric (Validates: R2.1, R2.2)', () => {
  // Feature: vocal-joystick, Property 7: Separability
  it('property: non-negative, symmetric, zero for identical parameters (any two diagonal Gaussians)', () => {
    fc.assert(
      fc.property(meanArb, varArb, meanArb, varArb, (mA, vA, mB, vB) => {
        const d = bhattacharyyaDistance(mA, vA, mB, vB);
        expect(Number.isFinite(d)).toBe(true);
        expect(d).toBeGreaterThanOrEqual(-1e-12);
        expect(near(d, bhattacharyyaDistance(mB, vB, mA, vA))).toBe(true);
        expect(Math.abs(bhattacharyyaDistance(mA, vA, mA, vA))).toBeLessThan(1e-12);
        return true;
      }),
      RUN,
    );
  });

  it('property: with equal variances the metric is (1/8) sum (mu_i - mu_j)^2 / sigma^2', () => {
    fc.assert(
      fc.property(meanArb, meanArb, varArb, (mA, mB, v) => {
        expect(near(bhattacharyyaDistance(mA, v, mB, v), formula(mA, mB, v), 1e-9)).toBe(true);
        return true;
      }),
      RUN,
    );
  });

  it('worked example: unit variance, means differing by 2 in every coordinate give 12 * 4 / 8 = 6', () => {
    const z = asMfcc(Array.from({ length: 12 }, () => 0));
    const t = asMfcc(Array.from({ length: 12 }, () => 2));
    const one = asMfcc(Array.from({ length: 12 }, () => 1));
    expect(bhattacharyyaDistance(z, one, t, one)).toBeCloseTo(6, 12);
  });

  it('property: with equal variances the metric does not decrease as the distance between the means grows (monotonicity)', () => {
    fc.assert(
      fc.property(meanArb, meanArb, varArb, num(0, 5), num(0, 5), (mA, dir, v, t1, t2) => {
        const lo = Math.min(t1, t2);
        const hi = Math.max(t1, t2);
        const at = (t: number): Mfcc12 => asMfcc(Array.from(mA, (m, k) => m + t * dir[k]));
        const dLo = bhattacharyyaDistance(mA, v, at(lo), v);
        const dHi = bhattacharyyaDistance(mA, v, at(hi), v);
        expect(dHi).toBeGreaterThanOrEqual(dLo - 1e-9 * Math.max(1, dHi));
        return true;
      }),
      RUN,
    );
  });

  // Negative control: a metric that ignores the variance is not scale-aware, so it would fail the formula check.
  it('negative control: dividing by a different variance changes the value (the formula check can fail)', () => {
    const z = asMfcc(Array.from({ length: 12 }, () => 0));
    const t = asMfcc(Array.from({ length: 12 }, () => 1));
    const v1 = asMfcc(Array.from({ length: 12 }, () => 1));
    const v4 = asMfcc(Array.from({ length: 12 }, () => 4));
    expect(near(formula(z, t, v1), formula(z, t, v4))).toBe(false);
  });
});

describe('pairwiseSeparability and warnings (Validates: R2.1, R2.4)', () => {
  const key = (p: PairDistance): string => `${Math.min(p.a, p.b)}-${Math.max(p.a, p.b)}`;

  // Feature: vocal-joystick, Property 7: Separability
  it('property: a 3-class model gives exactly the pairs 0-1, 0-2, 1-2 with the shared-variance metric', () => {
    fc.assert(
      fc.property(modelArb, (model) => {
        const pairs = pairwiseSeparability(model);
        expect(pairs).toHaveLength(3);
        expect(pairs.map(key).sort()).toEqual(['0-1', '0-2', '1-2']);
        for (const p of pairs) {
          expect(p.a).not.toBe(p.b);
          expect(near(p.distance, formula(model.means[p.a], model.means[p.b], model.variance), 1e-9)).toBe(true);
        }
        return true;
      }),
      RUN,
    );
  });

  it('property: warnings are exactly the pairs below the threshold', () => {
    const pairArb = fc.record({
      a: fc.constantFrom<ClassIndex>(0, 1, 2),
      b: fc.constantFrom<ClassIndex>(0, 1, 2),
      distance: num(0, 2),
    });
    fc.assert(
      fc.property(fc.array(pairArb, { minLength: 3, maxLength: 3 }), num(0, 2), (pairs, threshold) => {
        const got = separabilityWarnings(pairs, threshold);
        expect(got).toEqual(pairs.filter((p) => p.distance < threshold));
        return true;
      }),
      RUN,
    );
  });

  it('threshold boundary: a pair exactly at 0.3 is not a warning, 0.2999 is', () => {
    const t = CONSTANTS.calibration.SEPARABILITY_THRESHOLD;
    expect(t).toBe(0.3);
    const at: PairDistance = { a: 0, b: 1, distance: t };
    const under: PairDistance = { a: 0, b: 2, distance: t - 1e-4 };
    expect(separabilityWarnings([at, under], t)).toEqual([under]);
  });

  it('two identical class means give a near-zero pair that warns and names both classes', () => {
    const m = asMfcc(Array.from({ length: 12 }, () => 3));
    const far = asMfcc(Array.from({ length: 12 }, () => 30));
    const model: GaussianModel = { means: [m, m, far], variance: asMfcc(Array.from({ length: 12 }, () => 1)) };
    const warnings = separabilityWarnings(pairwiseSeparability(model), CONSTANTS.calibration.SEPARABILITY_THRESHOLD);
    expect(warnings).toHaveLength(1);
    expect(key(warnings[0])).toBe('0-1');
    expect(warnings[0].distance).toBeLessThan(1e-12);
  });

  it('well separated classes give no warning', () => {
    const v = asMfcc(Array.from({ length: 12 }, () => 1));
    const mk = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    const model: GaussianModel = { means: [mk(0), mk(5), mk(-5)], variance: v };
    expect(separabilityWarnings(pairwiseSeparability(model), 0.3)).toEqual([]);
  });
});

describe('continuing despite a warning sets lowSeparabilityFlag (Validates: R2.4)', () => {
  const v = asMfcc(Array.from({ length: 12 }, () => 1));
  const profile = (flag: boolean): AudioProfile => ({
    schemaVersion: 2,
    classes: [
      { command: 'PLACE', label: 'ah' },
      { command: 'CLUTCH', label: 'ee' },
      { command: 'CANCEL', label: 'oo' },
    ],
    model: { means: [v, v, v], variance: v },
    d2P95: [1, 1, 1],
    trainingBurstCounts: [5, 5, 5],
    silenceLevelDb: -60,
    lowSeparabilityFlag: flag,
  });
  const warning: PairDistance = { a: 0, b: 1, distance: 0.01 };

  it('continue with a warning sets the flag and changes nothing else', () => {
    const draft: DraftProfile = { profile: profile(false), warnings: [warning] };
    const out = finalizeProfile(draft, true);
    expect(out.lowSeparabilityFlag).toBe(true);
    expect({ ...out, lowSeparabilityFlag: false }).toEqual(profile(false));
  });

  it('continue without any warning leaves the flag false', () => {
    const draft: DraftProfile = { profile: profile(false), warnings: [] };
    expect(finalizeProfile(draft, true).lowSeparabilityFlag).toBe(false);
  });

  // Feature: vocal-joystick, Property 7: Separability
  it('property: the flag is true iff the user continued and at least one warning existed', () => {
    fc.assert(
      fc.property(fc.array(num(0, 0.29), { maxLength: 3 }), (distances) => {
        const warnings: PairDistance[] = distances.map((distance, i) => ({ a: 0, b: ((i % 2) + 1) as ClassIndex, distance }));
        const out = finalizeProfile({ profile: profile(false), warnings }, true);
        expect(out.lowSeparabilityFlag).toBe(warnings.length > 0);
        return true;
      }),
      RUN,
    );
  });
});
