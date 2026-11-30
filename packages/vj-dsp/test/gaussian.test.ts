// Task 5.1 [test] - Trainer and classifier.
// Property 3: Posteriors form a distribution.   Validates: R3.3
// Property 4: Trainer.                           Validates: R1.8
// Interface: trainGaussianModel, classify, mahalanobisD2, d2Rejected (packages/vj-dsp/src/gaussian.ts).
// Trainer oracle = the spike's VJ.fitGauss: per-class mean; per-class population variance; pooled variance =
// (sum over classes of within-class variance) / 3 + VARIANCE_FLOOR_EPSILON (1e-3).
// d2P95 (nearest-rank 95th percentile of own d2) is computed by calibration, not by the trainer; it is covered with
// the calibration tests (task 5.2), not here.

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, classify, d2Rejected, mahalanobisD2, trainGaussianModel } from '../src/index.ts';
import type { ClassIndex, GaussianModel, Mfcc12 } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const EPS = CONSTANTS.dsp.VARIANCE_FLOOR_EPSILON;

function asMfcc(a: readonly number[]): Mfcc12 {
  return a as unknown as Mfcc12;
}

const coefArb = (lo: number, hi: number) => fc.double({ min: lo, max: hi, noNaN: true }).map((v) => v + 0);
const mfccArb = fc.array(coefArb(-30, 30), { minLength: 12, maxLength: 12 }).map(asMfcc);
const wideMfccArb = fc.array(coefArb(-100, 100), { minLength: 12, maxLength: 12 }).map(asMfcc);
const varianceArb = fc.array(coefArb(0.01, 50), { minLength: 12, maxLength: 12 }).map(asMfcc);

type Sample = { classIndex: ClassIndex; mfcc: Mfcc12 };

const classFramesArb = fc.array(mfccArb, { minLength: 2, maxLength: 8 });
const trainingSetArb = fc.tuple(classFramesArb, classFramesArb, classFramesArb, fc.integer({ min: 1, max: 1_000_000 }));

function flatten(sets: readonly [readonly Mfcc12[], readonly Mfcc12[], readonly Mfcc12[]]): Sample[] {
  const out: Sample[] = [];
  sets.forEach((frames, k) => frames.forEach((mfcc) => out.push({ classIndex: k as ClassIndex, mfcc })));
  return out;
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function close(a: number, b: number, tol = 1e-7): boolean {
  return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
}

function oracle(sets: readonly (readonly Mfcc12[])[]): { means: number[][]; variance: number[] } {
  const means = sets.map((frames) => Array.from({ length: 12 }, (_, d) => frames.reduce((s, f) => s + f[d], 0) / frames.length));
  const variance = Array.from({ length: 12 }, (_, d) => {
    let pooled = 0;
    sets.forEach((frames, k) => {
      pooled += frames.reduce((s, f) => s + (f[d] - means[k][d]) ** 2, 0) / frames.length;
    });
    return pooled / sets.length + EPS;
  });
  return { means, variance };
}

function d2Inline(model: GaussianModel, k: number, x: Mfcc12): number {
  let d = 0;
  for (let j = 0; j < 12; j++) d += (x[j] - model.means[k][j]) ** 2 / model.variance[j];
  return d;
}

describe('Property 4: trainer (Validates: R1.8)', () => {
  // Feature: vocal-joystick, Property 4: Trainer
  it('property: means are arithmetic means, pooled variance is the class-average within-class variance + 1e-3 > 0, order is irrelevant', () => {
    fc.assert(
      fc.property(trainingSetArb, ([a, b, c, seed]) => {
        const sets = [a, b, c] as const;
        const model = trainGaussianModel(shuffled(flatten(sets), seed));
        const want = oracle(sets);
        expect(model.means).toHaveLength(3);
        for (let k = 0; k < 3; k++) {
          expect(model.means[k]).toHaveLength(12);
          for (let d = 0; d < 12; d++) expect(close(model.means[k][d], want.means[k][d])).toBe(true);
        }
        expect(model.variance).toHaveLength(12);
        for (let d = 0; d < 12; d++) {
          expect(model.variance[d]).toBeGreaterThan(0);
          expect(model.variance[d]).toBeGreaterThanOrEqual(EPS);
          expect(close(model.variance[d], want.variance[d])).toBe(true);
        }
        const inOrder = trainGaussianModel(flatten(sets));
        for (let k = 0; k < 3; k++) for (let d = 0; d < 12; d++) expect(close(inOrder.means[k][d], model.means[k][d], 1e-9)).toBe(true);
        for (let d = 0; d < 12; d++) expect(close(inOrder.variance[d], model.variance[d], 1e-9)).toBe(true);
        return true;
      }),
      RUN,
    );
  });

  it('constant frames per class: variance is exactly the floor 1e-3 (every variance floored above zero)', () => {
    const v = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    const model = trainGaussianModel([
      { classIndex: 0, mfcc: v(1) }, { classIndex: 0, mfcc: v(1) },
      { classIndex: 1, mfcc: v(5) }, { classIndex: 1, mfcc: v(5) },
      { classIndex: 2, mfcc: v(-3) }, { classIndex: 2, mfcc: v(-3) },
    ]);
    for (let d = 0; d < 12; d++) expect(Math.abs(model.variance[d] - 1e-3)).toBeLessThan(1e-12);
    expect(model.means.map((m) => m[0])).toEqual([1, 5, -3]);
  });

  it('worked example: two frames per class give the hand-computed mean and variance', () => {
    const f = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    // class 0: {0, 2} mean 1 var 1; class 1: {10, 14} mean 12 var 4; class 2: {-1, -1} mean -1 var 0 -> pooled (1+4+0)/3 + 1e-3
    const model = trainGaussianModel([
      { classIndex: 0, mfcc: f(0) }, { classIndex: 0, mfcc: f(2) },
      { classIndex: 1, mfcc: f(10) }, { classIndex: 1, mfcc: f(14) },
      { classIndex: 2, mfcc: f(-1) }, { classIndex: 2, mfcc: f(-1) },
    ]);
    expect(model.means[0][5]).toBeCloseTo(1, 12);
    expect(model.means[1][5]).toBeCloseTo(12, 12);
    expect(model.means[2][5]).toBeCloseTo(-1, 12);
    expect(model.variance[5]).toBeCloseTo(5 / 3 + 1e-3, 12);
  });

  // Negative control: a trainer that forgets the floor, or averages by frame count, disagrees with the oracle.
  it('negative control: the oracle rejects an unfloored variance and a mean of the wrong class', () => {
    const f = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    const want = oracle([[f(2), f(2)], [f(2), f(2)], [f(2), f(2)]]);
    expect(close(0, want.variance[0])).toBe(false); // unfloored 0 differs from 1e-3
    const w2 = oracle([[f(0), f(2)], [f(10), f(14)], [f(-1), f(-1)]]);
    expect(close(w2.means[0][0], w2.means[1][0])).toBe(false);
  });
});

describe('Property 3: posteriors form a distribution (Validates: R3.3)', () => {
  const modelArb = fc
    .tuple(mfccArb, mfccArb, mfccArb, varianceArb)
    .map(([a, b, c, variance]): GaussianModel => ({ means: [a, b, c], variance }));

  // Feature: vocal-joystick, Property 3: Posteriors form a distribution
  it('property: posteriors in [0,1], sum to 1 within 1e-9, confidence is the maximum, argmax is the lowest-index maximum', () => {
    fc.assert(
      fc.property(modelArb, wideMfccArb, (model, x) => {
        const r = classify(model, x);
        let sum = 0;
        for (const p of r.posteriors) {
          expect(Number.isFinite(p)).toBe(true);
          expect(p).toBeGreaterThanOrEqual(0);
          expect(p).toBeLessThanOrEqual(1);
          sum += p;
        }
        expect(Math.abs(sum - 1)).toBeLessThanOrEqual(1e-9);
        const max = Math.max(...r.posteriors);
        expect(r.confidence).toBe(max);
        expect(r.posteriors[r.argmaxClass]).toBe(max);
        expect(r.posteriors.findIndex((p) => p === max)).toBe(r.argmaxClass);
        return true;
      }),
      RUN,
    );
  });

  it('property: argmax is the nearest class by Mahalanobis d2 when the nearest is clearly closer', () => {
    fc.assert(
      fc.property(modelArb, mfccArb, (model, x) => {
        const d = [0, 1, 2].map((k) => d2Inline(model, k, x));
        const order = [0, 1, 2].sort((a, b) => d[a] - d[b]);
        fc.pre(d[order[1]] - d[order[0]] > 1e-6 * Math.max(1, d[order[1]]));
        expect(classify(model, x).argmaxClass).toBe(order[0]);
        return true;
      }),
      RUN,
    );
  });

  it('a point at a class mean far from the others gets posterior ~1 for that class', () => {
    const v = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    const model: GaussianModel = { means: [v(0), v(20), v(-20)], variance: v(1) };
    const r = classify(model, v(20));
    expect(r.argmaxClass).toBe(1);
    expect(r.posteriors[1]).toBeGreaterThan(0.999);
  });

  it('exact tie goes to the lowest class index', () => {
    const v = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    const model: GaussianModel = { means: [v(3), v(3), v(30)], variance: v(1) };
    const r = classify(model, v(3));
    expect(r.posteriors[0]).toBe(r.posteriors[1]);
    expect(r.argmaxClass).toBe(0);
    expect(r.confidence).toBe(r.posteriors[0]);
  });

  it('very distant input does not underflow into NaN (posteriors stay a distribution)', () => {
    const v = (x: number): Mfcc12 => asMfcc(Array.from({ length: 12 }, () => x));
    const model: GaussianModel = { means: [v(0), v(1), v(2)], variance: v(0.01) };
    const r = classify(model, v(100));
    expect(r.posteriors.every((p) => Number.isFinite(p) && p >= 0 && p <= 1)).toBe(true);
    expect(Math.abs(r.posteriors.reduce((a, b) => a + b, 0) - 1)).toBeLessThanOrEqual(1e-9);
    expect(r.argmaxClass).toBe(2); // mean 2 is the nearest to 100
  });
});

describe('Mahalanobis d2 and rejection (Validates: R14.2 unknown-d2)', () => {
  const modelArb = fc
    .tuple(mfccArb, mfccArb, mfccArb, varianceArb)
    .map(([a, b, c, variance]): GaussianModel => ({ means: [a, b, c], variance }));

  it('property: mahalanobisD2 is the variance-weighted squared distance, >= 0, and 0 at the class mean', () => {
    fc.assert(
      fc.property(modelArb, mfccArb, fc.constantFrom<ClassIndex>(0, 1, 2), (model, x, k) => {
        const got = mahalanobisD2(model, k, x);
        expect(got).toBeGreaterThanOrEqual(0);
        expect(close(got, d2Inline(model, k, x), 1e-9)).toBe(true);
        expect(mahalanobisD2(model, k, model.means[k])).toBeCloseTo(0, 12);
        return true;
      }),
      RUN,
    );
  });

  it('d2Rejected: strictly above factor x p95 is rejected, equal is accepted', () => {
    expect(d2Rejected(6, 4, 1.5)).toBe(false);
    expect(d2Rejected(6.0001, 4, 1.5)).toBe(true);
    expect(d2Rejected(5.9999, 4, 1.5)).toBe(false);
    expect(d2Rejected(0, 4, 1.5)).toBe(false);
  });

  it('property: d2Rejected(mean, p95, factor) is mean > factor * p95', () => {
    fc.assert(
      fc.property(coefArb(0, 500), coefArb(0.01, 100), coefArb(1, 3), (mean, p95, factor) => {
        fc.pre(Math.abs(mean - factor * p95) > 1e-9);
        expect(d2Rejected(mean, p95, factor)).toBe(mean > factor * p95);
        return true;
      }),
      RUN,
    );
  });
});
