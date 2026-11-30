// Task 5.3 [test] - @vj/vision Head_Pointer: mapping, filter, leash, face-lost and Work_Zone timing.
// Validates: R13.3, R13.4 (mapping, anchor, purity, monotonicity), R13.6 / R13.14 (face gaps, start-up grace),
//            R13.7 (Work_Zone lock and rest), R13.12 (leash), R13.10 (pure function of the HeadSample history).
// Properties: P30 (purity, anchor, monotonicity), P31 (leash), P33 (face-lost, Work_Zone, start-up timing).
// Interface source: packages/vj-vision/src/{head,types}.ts, design.md "Head pointer (R13)", ARCHITECTURE-v2 section 3.
//
// Filter and leash are tested apart: the leash is checked against a leash-0 run of the same history (leash 0 means
// "displayed = filtered target"), so the One Euro filter is not re-implemented in the test.
// Assumptions stated for the implementer: a gap of exactly FACE_LOCK_MS locks and exactly FACE_REST_MS rests
// (R13.6 "for 120 ms"); the gap is measured from the last faceFound sample; Work_Zone rest starts at exactly
// WORK_ZONE_REST_MS after the first outside sample.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { faceLostState, headPointerPosition, inWorkZone, stepHeadPointer } from '../src/head.ts';
import type { FaceLostConfig, FaceState, HeadPointerParams, HeadPointerState, HeadSample, HeadStep } from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const H = CONSTANTS.head;
const ms = (n: number): MonoMs => n as MonoMs;

const PARAMS: HeadPointerParams = {
  yawRangeDeg: H.YAW_RANGE_DEG,
  pitchUpDeg: H.PITCH_UP_DEG,
  pitchDownDeg: H.PITCH_DOWN_DEG,
  minCutoffHz: H.ONE_EURO_MIN_CUTOFF_HZ,
  beta: H.ONE_EURO_BETA,
  dCutoffHz: H.ONE_EURO_DCUTOFF_HZ,
  leashPx: H.LEASH_PX,
};
const NO_LEASH: HeadPointerParams = { ...PARAMS, leashPx: 0 };
const BOUNDS: Bounds = { width: 1366, height: 768 };
const NEUTRAL: Pose = { yawDeg: 4, pitchDeg: -2 };
const FACE_CFG: FaceLostConfig = { lockMs: H.FACE_LOCK_MS, restMs: H.FACE_REST_MS };
const INITIAL: HeadPointerState = {
  filteredPose: null,
  filteredVelocity: null,
  lastValidMs: null,
  outsideZoneSinceMs: null,
  aim: null,
};

function sample(tMs: number, yawRel: number, pitchRel: number, faceFound = true): HeadSample {
  return {
    tMs: ms(tMs),
    yawDeg: NEUTRAL.yawDeg + yawRel,
    pitchDeg: NEUTRAL.pitchDeg + pitchRel,
    jawOpen: 0,
    mouthStretch: 0,
    mouthPucker: 0,
    faceFound,
  };
}
function constantHistory(n: number, yawRel: number, pitchRel: number, dtMs = 33, startMs = 1000): HeadSample[] {
  return Array.from({ length: n }, (_, i) => sample(startMs + i * dtMs, yawRel, pitchRel));
}
function fold(history: readonly HeadSample[], params: HeadPointerParams = PARAMS, neutral: Pose = NEUTRAL): HeadStep[] {
  let state = INITIAL;
  const steps: HeadStep[] = [];
  for (const head of history) {
    const step = stepHeadPointer(state, head, neutral, BOUNDS, params);
    steps.push(step);
    state = step.state;
  }
  return steps;
}
function aimOf(step: HeadStep | undefined): Point {
  if (step === undefined || step.aim === null) throw new Error('expected a non-null aim');
  return step.aim;
}
const targetX = (yawRel: number): number => (BOUNDS.width * (yawRel + PARAMS.yawRangeDeg)) / (2 * PARAMS.yawRangeDeg);
const targetY = (pitchRel: number): number =>
  (BOUNDS.height * (PARAMS.pitchUpDeg - pitchRel)) / (PARAMS.pitchUpDeg + PARAMS.pitchDownDeg);
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const close = (a: Point, b: Point, tol = 1e-6): boolean => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;
const freeze = (history: readonly HeadSample[]): readonly HeadSample[] => Object.freeze(history.map((s) => Object.freeze({ ...s })));

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

// In-zone random histories: yaw within +-20 deg and pitch within [-20, +8] of the neutral pose, increasing time.
const inZoneHistory = fc
  .array(
    fc.record({
      dt: fc.constantFrom(16, 33, 50),
      yawTenths: fc.integer({ min: -200, max: 200 }),
      pitchTenths: fc.integer({ min: -200, max: 80 }),
    }),
    { minLength: 1, maxLength: 40 },
  )
  .map((rows) => {
    let t = 1000;
    return rows.map((r) => {
      t += r.dt;
      return sample(t, r.yawTenths / 10, r.pitchTenths / 10);
    });
  });

describe('headPointerPosition: anchor, range, purity, monotonicity (Validates: R13.3, R13.4, R13.10; Property 30)', () => {
  it('maps a constant Neutral_Pose history to x = W/2 and y = 10/24 of the height', () => {
    // Feature: vocal-joystick, Property 30: Head_Pointer purity, anchor, monotonicity
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 30 }),
        fc.integer({ min: -400, max: 400 }),
        fc.integer({ min: -300, max: 300 }),
        (n, yawTenths, pitchTenths) => {
          const neutral: Pose = { yawDeg: yawTenths / 10, pitchDeg: pitchTenths / 10 };
          const history = Array.from({ length: n }, (_, i) => ({
            ...sample(1000 + i * 33, 0, 0),
            yawDeg: neutral.yawDeg,
            pitchDeg: neutral.pitchDeg,
          }));
          const p = headPointerPosition(history, neutral, BOUNDS, PARAMS);
          return Math.abs(p.x - BOUNDS.width / 2) < 1e-6 && Math.abs(p.y - (10 / 24) * BOUNDS.height) < 1e-6;
        },
      ),
      FC,
    );
  });

  it('anchor is 41.7% of the height from the top, 8.3 points above the centre (R13.3 numbers)', () => {
    const p = headPointerPosition(constantHistory(5, 0, 0), NEUTRAL, BOUNDS, PARAMS);
    expect(p.y / BOUNDS.height).toBeCloseTo(0.4167, 4);
    expect(0.5 - p.y / BOUNDS.height).toBeCloseTo(0.0833, 4);
  });

  it('maps the range edges to the stage edges and clamps beyond them', () => {
    const at = (yawRel: number, pitchRel: number): Point => headPointerPosition(constantHistory(6, yawRel, pitchRel), NEUTRAL, BOUNDS, PARAMS);
    expect(at(22, 0).x).toBeCloseTo(BOUNDS.width, 6);
    expect(at(-22, 0).x).toBeCloseTo(0, 6);
    expect(at(0, 10).y).toBeCloseTo(0, 6);
    expect(at(0, -14).y).toBeCloseTo(BOUNDS.height, 6);
    expect(at(27, 0).x).toBeCloseTo(BOUNDS.width, 6);
    expect(at(-27, 0).x).toBeCloseTo(0, 6);
    expect(at(0, 20).y).toBeCloseTo(0, 6);
    expect(at(0, -27).y).toBeCloseTo(BOUNDS.height, 6);
  });

  it('maps interior angles linearly (yaw +11 deg is 75% across, pitch -2 deg is half the height)', () => {
    const p = headPointerPosition(constantHistory(6, 11, -2), NEUTRAL, BOUNDS, PARAMS);
    expect(p.x).toBeCloseTo(0.75 * BOUNDS.width, 6);
    expect(p.y).toBeCloseTo(0.5 * BOUNDS.height, 6);
  });

  it('is pure: equal input gives equal output and the history is not mutated', () => {
    fc.assert(
      fc.property(inZoneHistory, (history) => {
        const frozen = freeze(history);
        const a = headPointerPosition(frozen, NEUTRAL, BOUNDS, PARAMS);
        const b = headPointerPosition(frozen, NEUTRAL, BOUNDS, PARAMS);
        return a.x === b.x && a.y === b.y;
      }),
      FC,
    );
  });

  it('keeps the position inside the stage for any in-zone pose, including beyond the mapping range', () => {
    const wide = fc.array(
      fc.record({ yaw: fc.integer({ min: -270, max: 270 }), pitch: fc.integer({ min: -270, max: 270 }) }),
      { minLength: 1, maxLength: 30 },
    );
    fc.assert(
      fc.property(wide, (rows) => {
        const history = rows.map((r, i) => sample(1000 + i * 33, r.yaw / 10, r.pitch / 10));
        const p = headPointerPosition(history, NEUTRAL, BOUNDS, PARAMS);
        return p.x >= -1e-9 && p.x <= BOUNDS.width + 1e-9 && p.y >= -1e-9 && p.y <= BOUNDS.height + 1e-9;
      }),
      FC,
    );
  });

  it('x does not decrease as yaw increases, y does not increase as pitch increases (monotonicity)', () => {
    const arb = fc.record({
      a: fc.integer({ min: -270, max: 270 }),
      b: fc.integer({ min: -270, max: 270 }),
      other: fc.integer({ min: -200, max: 80 }),
    });
    fc.assert(
      fc.property(arb, ({ a, b, other }) => {
        const lo = Math.min(a, b) / 10;
        const hi = Math.max(a, b) / 10;
        const xLo = headPointerPosition(constantHistory(8, lo, other / 10), NEUTRAL, BOUNDS, PARAMS).x;
        const xHi = headPointerPosition(constantHistory(8, hi, other / 10), NEUTRAL, BOUNDS, PARAMS).x;
        const yLo = headPointerPosition(constantHistory(8, other / 10, lo), NEUTRAL, BOUNDS, PARAMS).y;
        const yHi = headPointerPosition(constantHistory(8, other / 10, hi), NEUTRAL, BOUNDS, PARAMS).y;
        return xHi >= xLo - 1e-9 && yHi <= yLo + 1e-9;
      }),
      FC,
    );
  });

  it('negative control: a mapping that reverses yaw is caught by the monotonicity predicate', () => {
    const arb = fc.record({ a: fc.integer({ min: -200, max: 200 }), b: fc.integer({ min: -200, max: 200 }) });
    const reversed = (yawRel: number): number => targetX(-yawRel);
    expect(isFalsified(arb, ({ a, b }) => reversed(Math.max(a, b) / 10) >= reversed(Math.min(a, b) / 10) - 1e-9)).toBe(true);
  });

  it('equals the last aim of the stepHeadPointer fold (headPointerPosition is a fold of stepHeadPointer)', () => {
    fc.assert(
      fc.property(inZoneHistory, (history) => {
        const folded = aimOf(fold(history).at(-1));
        const direct = headPointerPosition(history, NEUTRAL, BOUNDS, PARAMS);
        return close(folded, direct, 1e-9);
      }),
      FC,
    );
  });
});

describe('One Euro filter, tested apart with the leash off (Validates: R13.3)', () => {
  const xsOf = (history: readonly HeadSample[]): number[] => fold(history, NO_LEASH).map((s) => aimOf(s).x);

  it('lags a step without overshoot: strictly between old and new target, non-decreasing, and over halfway after 2 s', () => {
    const history = [...constantHistory(6, 0, 0), ...constantHistory(60, 10, 0, 33, 1000 + 6 * 33)];
    const xs = xsOf(history);
    const before = targetX(0);
    const target = targetX(10);
    expect(xs[5]).toBeCloseTo(before, 6);
    expect(xs[6]).toBeGreaterThan(before);
    expect(xs[6]).toBeLessThan(target);
    for (let i = 7; i < xs.length; i += 1) {
      expect(xs[i]).toBeGreaterThanOrEqual(xs[i - 1] - 1e-9);
      expect(xs[i]).toBeLessThanOrEqual(target + 1e-9);
    }
    expect(xs.at(-1)).toBeGreaterThan(before + 0.5 * (target - before));
  });

  it('attenuates jitter: alternating +-amp noise moves the output far less than the raw mapping', () => {
    fc.assert(
      fc.property(fc.constantFrom(0.2, 0.3, 0.5), (amp) => {
        const history = Array.from({ length: 80 }, (_, i) => sample(1000 + i * 33, i % 2 === 0 ? amp : -amp, 0));
        const tail = xsOf(history).slice(-20);
        const range = Math.max(...tail) - Math.min(...tail);
        const rawRange = targetX(amp) - targetX(-amp);
        return range < 0.5 * rawRange;
      }),
      FC,
    );
  });

  it('negative control: an unfiltered mapper fails the jitter predicate', () => {
    const unfilteredRange = (amp: number): number => targetX(amp) - targetX(-amp);
    expect(isFalsified(fc.constantFrom(0.2, 0.3, 0.5), (amp) => unfilteredRange(amp) < 0.5 * (targetX(amp) - targetX(-amp)))).toBe(true);
  });

  it('accumulates no displacement: after an excursion and a return the position equals the constant-pose one', () => {
    const excursion = [
      ...constantHistory(10, 0, 0, 33, 1000),
      ...constantHistory(30, 15, -6, 33, 1000 + 10 * 33),
      ...constantHistory(200, 0, 0, 33, 1000 + 40 * 33),
    ];
    const reference = constantHistory(240, 0, 0, 33, 1000);
    const a = aimOf(fold(excursion, NO_LEASH).at(-1));
    const b = aimOf(fold(reference, NO_LEASH).at(-1));
    expect(Math.abs(a.x - b.x)).toBeLessThan(0.5);
    expect(Math.abs(a.y - b.y)).toBeLessThan(0.5);
  });
});

describe('stepHeadPointer: raw, aim, leash (Validates: R13.3, R13.12; Property 31)', () => {
  it('raw is the unclamped projection and aim is clamped to the stage', () => {
    const step = fold([sample(1000, 24, 0)])[0];
    expect(step).toBeDefined();
    expect(step?.raw?.x).toBeCloseTo((BOUNDS.width * (24 + PARAMS.yawRangeDeg)) / (2 * PARAMS.yawRangeDeg), 6);
    expect(step?.raw?.x).toBeGreaterThan(BOUNDS.width);
    expect(aimOf(step).x).toBeCloseTo(BOUNDS.width, 6);
  });

  it('starts at the first filtered target (the leash does not delay the first point)', () => {
    const withLeash = aimOf(fold([sample(1000, 7, -3)])[0]);
    expect(withLeash.x).toBeCloseTo(targetX(7), 6);
    expect(withLeash.y).toBeCloseTo(targetY(-3), 6);
  });

  // Walk generator: small and large steps so some updates stay inside the leash and some leave it.
  const walk = fc
    .array(fc.integer({ min: -30, max: 30 }), { minLength: 2, maxLength: 40 })
    .map((deltas) => {
      let yawTenths = 0;
      return deltas.map((d, i) => {
        yawTenths = Math.max(-200, Math.min(200, yawTenths + d));
        return sample(1000 + i * 33, yawTenths / 10, yawTenths / 40);
      });
    });

  /** The R13.12 contract checked against targets = the same history run with leash 0. */
  function leashHolds(leashPx: number, aims: readonly Point[], targets: readonly Point[]): boolean {
    for (let k = 0; k < aims.length; k += 1) {
      const aim = aims[k];
      const target = targets[k];
      if (aim === undefined || target === undefined) return false;
      if (dist(aim, target) > leashPx + 1e-6) return false;
      if (k === 0) {
        if (!close(aim, target)) return false;
        continue;
      }
      const prev = aims[k - 1];
      if (prev === undefined) return false;
      const d = dist(prev, target);
      if (d <= leashPx) {
        if (!close(aim, prev)) return false;
      } else {
        const f = leashPx / d;
        const expected: Point = { x: target.x + (prev.x - target.x) * f, y: target.y + (prev.y - target.y) * f };
        if (!close(aim, expected)) return false;
      }
    }
    return true;
  }
  const leashArb = fc.record({ history: walk, leash: fc.constantFrom(0, 1, 4, 10) });
  const aimsFor = (history: readonly HeadSample[], leash: number): Point[] =>
    fold(history, { ...PARAMS, leashPx: leash }).map((s) => aimOf(s));

  it('Property 31: displayed point stays within leash of the target, holds inside it, moves along the line to it', () => {
    // Feature: vocal-joystick, Property 31: Leash and face validity
    fc.assert(
      fc.property(leashArb, ({ history, leash }) => leashHolds(leash, aimsFor(history, leash), aimsFor(history, 0))),
      FC,
    );
  });

  it('negative control: an always-follow mutant (no leash) is caught', () => {
    expect(isFalsified(leashArb, ({ history, leash }) => leashHolds(leash, aimsFor(history, 0), aimsFor(history, 0)))).toBe(true);
  });

  it('negative control: a never-move mutant (aim frozen at the first point) is caught', () => {
    const frozen = (history: readonly HeadSample[]): Point[] => {
      const first = aimsFor(history, 0)[0];
      if (first === undefined) return [];
      return history.map(() => first);
    };
    expect(isFalsified(leashArb, ({ history, leash }) => leashHolds(leash, frozen(history), aimsFor(history, 0)))).toBe(true);
  });
});

describe('faceLostState (Validates: R13.6, R13.14; Property 33)', () => {
  const found = (t: number): HeadSample => sample(t, 0, 0, true);
  const lost = (t: number): HeadSample => sample(t, 0, 0, false);
  const expectedState = (gap: number): FaceState => (gap >= FACE_CFG.restMs ? 'rest' : gap >= FACE_CFG.lockMs ? 'locked' : 'ok');

  it('locks at 120 ms and rests at 500 ms after the last faceFound sample (119/120, 499/500)', () => {
    // Feature: vocal-joystick, Property 33: Face-lost, Work_Zone and start-up timing
    const history = [found(1000), found(1033)];
    const at = (gap: number): FaceState => faceLostState(history, ms(1033 + gap), FACE_CFG);
    expect(at(0)).toBe('ok');
    expect(at(119)).toBe('ok');
    expect(at(120)).toBe('locked');
    expect(at(499)).toBe('locked');
    expect(at(500)).toBe('rest');
    expect(at(5000)).toBe('rest');
  });

  it('is waiting with no faceFound sample at all, however long the history and however late now is', () => {
    expect(faceLostState([], ms(5000), FACE_CFG)).toBe('waiting');
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 40 }), fc.integer({ min: 0, max: 20000 }), (n, extra) => {
        const history = Array.from({ length: n }, (_, i) => lost(1000 + i * 100));
        return faceLostState(history, ms(1000 + n * 100 + extra), FACE_CFG) === 'waiting';
      }),
      FC,
    );
  });

  it('counts only from the first faceFound sample: a long invalid prefix does not lock or rest', () => {
    const history = [lost(0), lost(900), lost(1800), found(2000)];
    expect(faceLostState(history, ms(2050), FACE_CFG)).toBe('ok');
    expect(faceLostState(history, ms(2119), FACE_CFG)).toBe('ok');
    expect(faceLostState(history, ms(2120), FACE_CFG)).toBe('locked');
  });

  it('measures the gap from the last faceFound sample, not from later invalid samples', () => {
    const history = [found(1000), lost(1100)];
    expect(faceLostState(history, ms(1119), FACE_CFG)).toBe('ok');
    expect(faceLostState(history, ms(1130), FACE_CFG)).toBe('locked');
    expect(faceLostState(history, ms(1500), FACE_CFG)).toBe('rest');
  });

  it('a new faceFound sample clears lock and rest', () => {
    const history = [found(1000), found(1700), lost(1750)];
    expect(faceLostState(history, ms(1760), FACE_CFG)).toBe('ok');
  });

  it('state is the threshold function of the gap for any gap, and never improves as time passes', () => {
    const gapArb = fc.oneof(fc.constantFrom(0, 1, 119, 120, 121, 499, 500, 501), fc.integer({ min: 0, max: 3000 }));
    fc.assert(
      fc.property(gapArb, (gap) => faceLostState([found(1000)], ms(1000 + gap), FACE_CFG) === expectedState(gap)),
      FC,
    );
    const rank: Record<FaceState, number> = { waiting: -1, ok: 0, locked: 1, rest: 2 };
    fc.assert(
      fc.property(gapArb, gapArb, (g1, g2) => {
        const a = faceLostState([found(1000)], ms(1000 + Math.min(g1, g2)), FACE_CFG);
        const b = faceLostState([found(1000)], ms(1000 + Math.max(g1, g2)), FACE_CFG);
        return rank[a] <= rank[b];
      }),
      FC,
    );
  });

  it('negative control: a strict-greater-than mutant fails at the 120 and 500 ms boundaries', () => {
    const mutant = (gap: number): FaceState => (gap > FACE_CFG.restMs ? 'rest' : gap > FACE_CFG.lockMs ? 'locked' : 'ok');
    const gapArb = fc.oneof(fc.constantFrom(119, 120, 499, 500), fc.integer({ min: 0, max: 3000 }));
    expect(isFalsified(gapArb, (gap) => mutant(gap) === expectedState(gap))).toBe(true);
  });
});

describe('stepHeadPointer face-lost and start-up (Validates: R13.6, R13.14; Property 33)', () => {
  it('start-up grace: invalid samples before the first faceFound stay waiting, ineligible, with no aim', () => {
    const history = Array.from({ length: 12 }, (_, i) => sample(1000 + i * 500, 0, 0, false));
    for (const step of fold(history)) {
      expect(step.faceState).toBe('waiting');
      expect(step.eligible).toBe(false);
      expect(step.aim).toBeNull();
    }
  });

  it('the first faceFound sample is ok and eligible, sets the aim and lastValidMs', () => {
    const steps = fold([sample(1000, 0, 0, false), sample(1033, 0, 0, true)]);
    const first = steps[1];
    expect(first?.faceState).toBe('ok');
    expect(first?.eligible).toBe(true);
    expect(first?.aim).not.toBeNull();
    expect(first?.state.lastValidMs).toBe(1033);
  });

  it.each([
    [119, 'ok'],
    [120, 'locked'],
    [499, 'locked'],
    [500, 'rest'],
  ] as const)('after %i ms without a faceFound sample the state is %s, ineligible when locked or rest, aim held', (gap, expected) => {
    const steps = fold([sample(1000, 3, 1), sample(1033, 3, 1), sample(1033 + gap, 3, 1, false)]);
    const last = steps[2];
    expect(last?.faceState).toBe(expected);
    if (expected !== 'ok') expect(last?.eligible).toBe(false);
    expect(close(aimOf(last), aimOf(steps[1]))).toBe(true);
  });

  it('agrees with faceLostState on the same history (in-zone histories, boundary gaps)', () => {
    const rows = fc.array(
      fc.record({
        dt: fc.constantFrom(16, 33, 100, 119, 120, 121, 300, 499, 500, 501),
        found: fc.boolean(),
      }),
      { minLength: 1, maxLength: 20 },
    );
    fc.assert(
      fc.property(rows, (r) => {
        let t = 1000;
        const history = r.map((row) => {
          t += row.dt;
          return sample(t, 0, 0, row.found);
        });
        const last = history.at(-1);
        if (last === undefined) return true;
        const stepState = fold(history).at(-1)?.faceState;
        return stepState === faceLostState(history, last.tMs, FACE_CFG);
      }),
      FC,
    );
  });
});

describe('Work_Zone (Validates: R13.7; Property 33)', () => {
  const lock = H.TURN_LOCK_DEG;

  it('inWorkZone: inside within +-TURN_LOCK_DEG yaw and not more than TURN_LOCK_DEG below, outside beyond', () => {
    const at = (yawRel: number, pitchRel: number): boolean => inWorkZone(sample(1000, yawRel, pitchRel), NEUTRAL, lock);
    expect(at(0, 0)).toBe(true);
    expect(at(lock - 0.01, 0)).toBe(true);
    expect(at(-(lock - 0.01), 0)).toBe(true);
    expect(at(0, -(lock - 0.01))).toBe(true);
    expect(at(0, 10)).toBe(true);
    expect(at(lock + 0.01, 0)).toBe(false);
    expect(at(-(lock + 0.01), 0)).toBe(false);
    expect(at(0, -(lock + 0.01))).toBe(false);
  });

  it('inWorkZone is decided on angles relative to the Neutral_Pose, for any neutral pose', () => {
    const arb = fc.record({
      yaw: fc.integer({ min: -400, max: 400 }),
      pitch: fc.integer({ min: -300, max: 300 }),
      inYaw: fc.integer({ min: -279, max: 279 }),
      outYaw: fc.integer({ min: 281, max: 600 }),
      sign: fc.constantFrom(-1, 1),
    });
    fc.assert(
      fc.property(arb, ({ yaw, pitch, inYaw, outYaw, sign }) => {
        const neutral: Pose = { yawDeg: yaw / 10, pitchDeg: pitch / 10 };
        const inside: HeadSample = { ...sample(1000, 0, 0), yawDeg: neutral.yawDeg + inYaw / 10, pitchDeg: neutral.pitchDeg };
        const outside: HeadSample = { ...sample(1000, 0, 0), yawDeg: neutral.yawDeg + (sign * outYaw) / 10, pitchDeg: neutral.pitchDeg };
        return inWorkZone(inside, neutral, lock) && !inWorkZone(outside, neutral, lock);
      }),
      FC,
    );
  });

  it('leaving the zone locks at once and enters rest exactly WORK_ZONE_REST_MS after the first outside sample', () => {
    // Feature: vocal-joystick, Property 33: Face-lost, Work_Zone and start-up timing
    const out = lock + 2;
    const history = [
      sample(1000, 0, 0),
      sample(1033, 0, 0),
      sample(1066, out, 0),
      sample(1566, out, 0),
      sample(1066 + 999, out, 0),
      sample(1066 + 1000, out, 0),
    ];
    const steps = fold(history);
    expect(steps[1]?.eligible).toBe(true);
    expect(steps[2]?.eligible).toBe(false);
    expect(steps[2]?.state.outsideZoneSinceMs).toBe(1066);
    expect(steps[3]?.state.outsideZoneSinceMs).toBe(1066);
    expect(steps[3]?.eligible).toBe(false);
    expect(steps[3]?.faceState).not.toBe('rest');
    expect(steps[4]?.faceState).not.toBe('rest');
    expect(steps[5]?.faceState).toBe('rest');
    expect(steps[5]?.eligible).toBe(false);
  });

  it('returning inside before the deadline clears the timer and restores eligibility', () => {
    const out = lock + 2;
    const steps = fold([sample(1000, 0, 0), sample(1033, out, 0), sample(1500, out, 0), sample(1800, 0, 0)]);
    expect(steps[1]?.state.outsideZoneSinceMs).toBe(1033);
    expect(steps[3]?.state.outsideZoneSinceMs).toBeNull();
    expect(steps[3]?.eligible).toBe(true);
    expect(steps[3]?.faceState).toBe('ok');
  });

  it('pitch below the zone also locks and rests on the same timer', () => {
    const below = lock + 2;
    const steps = fold([sample(1000, 0, 0), sample(1033, 0, -below), sample(1033 + 1000, 0, -below)]);
    expect(steps[1]?.eligible).toBe(false);
    expect(steps[2]?.faceState).toBe('rest');
  });
});
