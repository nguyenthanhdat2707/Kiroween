// v7 [test] - @vj/vision Head_Pointer draw-sensitivity ("fine drawing") primitives: applyDrawGain, projectPose,
// neutralForPoint and the optional `HeadPointerParams.gain` anchor consumed by stepHeadPointer.
// Validates: docs/build/v7/TASK-draw-sensitivity.md "Required behaviour" 1, 2, 5, 6 (zero jump on entry, cursor motion =
//            gain x normal motion, exit re-maps without a jump, filters/leash keep their numbers, pure mapping).
// Source of the cases: docs/build/v7/REPORT-draw-sensitivity.md section 6 item 1.
// Interface source: packages/vj-vision/src/{head,types}.ts. Mapping oracle: head.ts project() as written in
//            TASK-draw-sensitivity.md "Facts": x = width*(0.5 + yaw/(2*yawRange)), y = height*(up - pitch)/(up + down).
// Properties: DG1 anchor identity, DG2 linearity, DG3 projectPose/neutralForPoint inverse, DG4 neutralForPoint ignores the
//            old neutral, DG5 stepHeadPointer gain formula, DG6 clamp after gain (no premature clip), DG7 factor 1 on an
//            identity anchor equals no gain, DG8 filter/settle/work-zone state unaffected by gain, DG9 leash in post-gain
//            pixels, DG10 monotonicity.
// Fixed seed 20261201; no property depends on the clock.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { applyDrawGain, DEFAULT_SETTLE_PARAMS, neutralForPoint, projectPose, stepHeadPointer } from '../src/head.ts';
import type { DrawGainAnchor, HeadPointerParams, HeadPointerState, HeadSample, HeadStep } from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261201 } as const;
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
const INITIAL: HeadPointerState = {
  filteredPose: null,
  filteredVelocity: null,
  lastValidMs: null,
  outsideZoneSinceMs: null,
  aim: null,
};
const PRESET_GAINS = [0.35, 0.5, 1.0] as const;

const point = fc.record({
  x: fc.double({ min: -3000, max: 3000, noNaN: true }),
  y: fc.double({ min: -3000, max: 3000, noNaN: true }),
});
const stagePoint = fc.record({
  x: fc.double({ min: 0, max: BOUNDS.width, noNaN: true }),
  y: fc.double({ min: 0, max: BOUNDS.height, noNaN: true }),
});
const pose = fc.record({
  yawDeg: fc.double({ min: -40, max: 40, noNaN: true }),
  pitchDeg: fc.double({ min: -30, max: 30, noNaN: true }),
});
const gainFactor = fc.constantFrom(...PRESET_GAINS);
const invertFlag = fc.boolean();

const withInvert = (params: HeadPointerParams, invertX: boolean): HeadPointerParams => (invertX ? { ...params, invertX: true } : params);
const withGain = (params: HeadPointerParams, gain: DrawGainAnchor): HeadPointerParams => ({ ...params, gain });
const close = (a: Point, b: Point, tol = 1e-6): boolean => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;

function sample(tMs: number, p: Pose, faceFound = true): HeadSample {
  return { tMs: ms(tMs), yawDeg: p.yawDeg, pitchDeg: p.pitchDeg, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound };
}
function fold(poses: readonly Pose[], params: HeadPointerParams, neutral: Pose = NEUTRAL, dtMs = 33): HeadStep[] {
  let state = INITIAL;
  const steps: HeadStep[] = [];
  poses.forEach((p, i) => {
    const step = stepHeadPointer(state, sample(1000 + i * dtMs, p), neutral, BOUNDS, params);
    steps.push(step);
    state = step.state;
  });
  return steps;
}
function firstStep(p: Pose, params: HeadPointerParams, neutral: Pose = NEUTRAL): HeadStep {
  return fold([p], params, neutral)[0]!;
}
function aimOf(step: HeadStep | undefined): Point {
  if (step === undefined || step.aim === null) throw new Error('expected a non-null aim');
  return step.aim;
}
function rawOf(step: HeadStep | undefined): Point {
  if (step === undefined || step.raw === null) throw new Error('expected a non-null raw');
  return step.raw;
}
/** Independent oracle of the head mapping (the formula quoted in the task), for the pose relative to the neutral. */
function normalPoint(p: Pose, neutral: Pose, invertX = false): Point {
  const yaw = (invertX ? -1 : 1) * (p.yawDeg - neutral.yawDeg);
  const pitch = p.pitchDeg - neutral.pitchDeg;
  return {
    x: BOUNDS.width * (0.5 + yaw / (2 * PARAMS.yawRangeDeg)),
    y: (BOUNDS.height * (PARAMS.pitchUpDeg - pitch)) / (PARAMS.pitchUpDeg + PARAMS.pitchDownDeg),
  };
}
const clampStage = (p: Point): Point => ({
  x: Math.max(0, Math.min(BOUNDS.width, p.x)),
  y: Math.max(0, Math.min(BOUNDS.height, p.y)),
});

describe('applyDrawGain: pure scale around an anchor', () => {
  // Validates: TASK required behaviour 1 ("no jump on entry"); REPORT section 6 item 1 bullets 1 and 2.
  it('DG1: at the anchor point the result is the anchor cursor for every finite factor (zero jump on entry)', () => {
    fc.assert(fc.property(point, point, fc.double({ min: -5, max: 5, noNaN: true }), (anchorNormal, anchorCursor, factor) => {
      expect(applyDrawGain(anchorNormal, anchorNormal, anchorCursor, factor)).toEqual(anchorCursor);
    }), FC);
  });

  it('DG2: result - anchorCursor equals factor x (point - anchorNormal) for the preset factors', () => {
    fc.assert(fc.property(point, point, point, gainFactor, (p, anchorNormal, anchorCursor, f) => {
      const out = applyDrawGain(p, anchorNormal, anchorCursor, f);
      expect(out.x - anchorCursor.x).toBeCloseTo(f * (p.x - anchorNormal.x), 6);
      expect(out.y - anchorCursor.y).toBeCloseTo(f * (p.y - anchorNormal.y), 6);
    }), FC);
  });

  it('DG2b: factor 1 with anchorCursor = anchorNormal is the identity (the "Như thường" preset)', () => {
    fc.assert(fc.property(point, point, (p, anchor) => {
      expect(close(applyDrawGain(p, anchor, anchor, 1), p)).toBe(true);
    }), FC);
  });

  it('DG2c: two moves compose additively (displacement of a sum is the sum of displacements)', () => {
    fc.assert(fc.property(point, point, point, point, gainFactor, (a, b, anchorNormal, anchorCursor, f) => {
      const da = applyDrawGain(a, anchorNormal, anchorCursor, f);
      const db = applyDrawGain(b, anchorNormal, anchorCursor, f);
      const ab = applyDrawGain({ x: a.x + b.x - anchorNormal.x, y: a.y + b.y - anchorNormal.y }, anchorNormal, anchorCursor, f);
      expect(ab.x - anchorCursor.x).toBeCloseTo(da.x - anchorCursor.x + (db.x - anchorCursor.x), 5);
      expect(ab.y - anchorCursor.y).toBeCloseTo(da.y - anchorCursor.y + (db.y - anchorCursor.y), 5);
    }), FC);
  });

  it('does not mutate frozen inputs', () => {
    const p = Object.freeze({ x: 10, y: 20 });
    const a = Object.freeze({ x: 1, y: 2 });
    const c = Object.freeze({ x: 3, y: 4 });
    expect(applyDrawGain(p, a, c, 0.5)).toEqual({ x: 3 + 0.5 * 9, y: 4 + 0.5 * 18 });
  });
});

describe('projectPose and neutralForPoint: exact inverses at 1.0x gain', () => {
  // Validates: TASK required behaviour 2 ("shift the neutral pose so the current head pose maps to the current cursor");
  //            REPORT section 6 item 1 bullet 3.
  it('DG0: projectPose equals the head mapping formula, and invertX mirrors x around the stage centre', () => {
    fc.assert(fc.property(pose, pose, (p, neutral) => {
      const plain = projectPose(p, neutral, BOUNDS, PARAMS);
      expect(close(plain, normalPoint(p, neutral))).toBe(true);
      const mirrored = projectPose(p, neutral, BOUNDS, { ...PARAMS, invertX: true });
      expect(mirrored.x).toBeCloseTo(BOUNDS.width - plain.x, 6);
      expect(mirrored.y).toBeCloseTo(plain.y, 9);
    }), FC);
  });

  it('DG0b: projectPose is unclamped (a pose far outside the work zone lands outside the stage)', () => {
    const far = projectPose({ yawDeg: 40, pitchDeg: -20 }, { yawDeg: 0, pitchDeg: 0 }, BOUNDS, PARAMS);
    expect(far.x).toBeGreaterThan(BOUNDS.width);
    expect(far.y).toBeGreaterThan(BOUNDS.height);
    const farOther = projectPose({ yawDeg: -40, pitchDeg: 20 }, { yawDeg: 0, pitchDeg: 0 }, BOUNDS, PARAMS);
    expect(farOther.x).toBeLessThan(0);
    expect(farOther.y).toBeLessThan(0);
  });

  it('DG3: projectPose(pose, neutralForPoint(pose, target, ...)) = target for any target, invertX false and true', () => {
    fc.assert(fc.property(pose, point, pose, invertFlag, (p, target, oldNeutral, invertX) => {
      const params = withInvert(PARAMS, invertX);
      const shifted = neutralForPoint(p, target, oldNeutral, BOUNDS, params);
      expect(close(projectPose(p, shifted, BOUNDS, params), target)).toBe(true);
    }), FC);
  });

  it('DG3b: the shifted neutral agrees with stepHeadPointer.raw (independent re-projection of the same head pose)', () => {
    fc.assert(fc.property(pose, stagePoint, pose, invertFlag, (p, target, oldNeutral, invertX) => {
      const params = withInvert(NO_LEASH, invertX);
      const shifted = neutralForPoint(p, target, oldNeutral, BOUNDS, params);
      expect(close(rawOf(firstStep(p, params, shifted)), target)).toBe(true);
      expect(close(aimOf(firstStep(p, params, shifted)), target)).toBe(true);
    }), FC);
  });

  it('DG4: the result does not depend on the previous neutral when the bounds are non-degenerate', () => {
    fc.assert(fc.property(pose, point, pose, pose, invertFlag, (p, target, n1, n2, invertX) => {
      const params = withInvert(PARAMS, invertX);
      expect(neutralForPoint(p, target, n1, BOUNDS, params)).toEqual(neutralForPoint(p, target, n2, BOUNDS, params));
    }), FC);
  });

  it('DG4b: the shift is a pure translation of the neutral: neutral(target + d) - neutral(target) depends only on d', () => {
    fc.assert(fc.property(pose, point, point, pose, (p, target, delta, oldNeutral) => {
      const a = neutralForPoint(p, target, oldNeutral, BOUNDS, PARAMS);
      const b = neutralForPoint(p, { x: target.x + delta.x, y: target.y + delta.y }, oldNeutral, BOUNDS, PARAMS);
      // 1 stage-px = 2*yawRange/width degrees of yaw; moving the target right moves the neutral yaw left.
      expect(a.yawDeg - b.yawDeg).toBeCloseTo((delta.x * 2 * PARAMS.yawRangeDeg) / BOUNDS.width, 6);
      expect(a.pitchDeg - b.pitchDeg).toBeCloseTo(-(delta.y * (PARAMS.pitchUpDeg + PARAMS.pitchDownDeg)) / BOUNDS.height, 6);
    }), FC);
  });

  it('DG4c: zero-size bounds do not produce NaN (the axis keeps the previous neutral)', () => {
    const old: Pose = { yawDeg: 3, pitchDeg: -1 };
    const zero = neutralForPoint({ yawDeg: 5, pitchDeg: 2 }, { x: 10, y: 10 }, old, { width: 0, height: 0 }, PARAMS);
    expect(zero).toEqual(old);
  });

  it('exit scenario: cursor in fine mode = anchorCursor + f*(normal - anchorNormal); after the neutral shift the 1.0x mapping gives that cursor', () => {
    // Validates: TASK required behaviour 2 (leaving the mode does not jump the cursor).
    fc.assert(fc.property(pose, pose, stagePoint, gainFactor, invertFlag, (entryPose, exitPose, entryCursor, f, invertX) => {
      const params = withInvert(PARAMS, invertX);
      const anchorNormal = projectPose(entryPose, NEUTRAL, BOUNDS, params);
      const cursor = applyDrawGain(projectPose(exitPose, NEUTRAL, BOUNDS, params), anchorNormal, entryCursor, f);
      const shifted = neutralForPoint(exitPose, cursor, NEUTRAL, BOUNDS, params);
      expect(close(projectPose(exitPose, shifted, BOUNDS, params), cursor)).toBe(true);
    }), FC);
  });

  it('exit drift: entering with the cursor on the normal projection, the neutral moves by (1 - f) x the head displacement', () => {
    // Validates: REPORT section 3 ("shifts neutral by (1 - gain) x (pose - pose_entry)").
    fc.assert(fc.property(pose, pose, gainFactor, invertFlag, (entryPose, exitPose, f, invertX) => {
      const params = withInvert(PARAMS, invertX);
      const anchorNormal = projectPose(entryPose, NEUTRAL, BOUNDS, params);
      const cursor = applyDrawGain(projectPose(exitPose, NEUTRAL, BOUNDS, params), anchorNormal, anchorNormal, f);
      const shifted = neutralForPoint(exitPose, cursor, NEUTRAL, BOUNDS, params);
      expect(shifted.yawDeg - NEUTRAL.yawDeg).toBeCloseTo((1 - f) * (exitPose.yawDeg - entryPose.yawDeg), 6);
      expect(shifted.pitchDeg - NEUTRAL.pitchDeg).toBeCloseTo((1 - f) * (exitPose.pitchDeg - entryPose.pitchDeg), 6);
    }), FC);
  });

  it('exit scenario at factor 1.0: the neutral does not move at all when the entry cursor equals the normal projection', () => {
    // Validates: REPORT section 1 "'Như thường' preserves pre-v7 behavior with zero drift" at the primitive level.
    fc.assert(fc.property(pose, pose, invertFlag, (entryPose, exitPose, invertX) => {
      const params = withInvert(PARAMS, invertX);
      const anchorNormal = projectPose(entryPose, NEUTRAL, BOUNDS, params);
      const cursor = applyDrawGain(projectPose(exitPose, NEUTRAL, BOUNDS, params), anchorNormal, anchorNormal, 1);
      const shifted = neutralForPoint(exitPose, cursor, NEUTRAL, BOUNDS, params);
      expect(shifted.yawDeg).toBeCloseTo(NEUTRAL.yawDeg, 6);
      expect(shifted.pitchDeg).toBeCloseTo(NEUTRAL.pitchDeg, 6);
    }), FC);
  });
});

describe('stepHeadPointer with params.gain', () => {
  // Validates: TASK required behaviour 1 and 5; REPORT section 1 item 1 and section 6 item 1 bullets 1, 2, 4.
  it('DG5: first sample - raw and aim follow anchorCursor + f*(normal - anchorNormal); aim is that point clamped to the stage', () => {
    fc.assert(fc.property(pose, stagePoint, stagePoint, gainFactor, invertFlag, (p, anchorNormal, anchorCursor, factor, invertX) => {
      const params = withInvert(withGain(NO_LEASH, { factor, anchorNormal, anchorCursor }), invertX);
      const step = firstStep(p, params);
      const expected = applyDrawGain(normalPoint(p, NEUTRAL, invertX), anchorNormal, anchorCursor, factor);
      expect(close(rawOf(step), expected, 1e-6)).toBe(true);
      expect(close(aimOf(step), clampStage(expected), 1e-6)).toBe(true);
    }), FC);
  });

  it('DG5b: entering with the pose that defines the anchor leaves the cursor at anchorCursor (zero jump), also through the filter', () => {
    fc.assert(fc.property(pose, stagePoint, gainFactor, fc.integer({ min: 1, max: 40 }), (p, anchorCursor, factor, frames) => {
      const anchorNormal = normalPoint(p, NEUTRAL);
      const params = withGain(NO_LEASH, { factor, anchorNormal, anchorCursor });
      const steps = fold(Array.from({ length: frames }, () => p), params);
      for (const s of steps) expect(close(aimOf(s), clampStage(anchorCursor), 1e-6)).toBe(true);
    }), FC);
  });

  it('DG6: the stage clamp is applied after the gain, not before (no premature clip near the stage edge)', () => {
    // Anchor the cursor mid-stage while the head's normal projection is beyond the right edge; the scaled point is inside.
    const anchorNormal: Point = { x: 1300, y: 400 };
    const anchorCursor: Point = { x: 600, y: 400 };
    const factor = 0.5;
    const normalX = 1500; // beyond width 1366: a clamp-before-gain would give 600 + 0.5*(1366-1300) = 633
    const yawRel = (normalX / BOUNDS.width - 0.5) * 2 * PARAMS.yawRangeDeg;
    const pitchRel = PARAMS.pitchUpDeg - (400 * (PARAMS.pitchUpDeg + PARAMS.pitchDownDeg)) / BOUNDS.height;
    const p: Pose = { yawDeg: NEUTRAL.yawDeg + yawRel, pitchDeg: NEUTRAL.pitchDeg + pitchRel };
    const step = firstStep(p, withGain(NO_LEASH, { factor, anchorNormal, anchorCursor }));
    expect(normalPoint(p, NEUTRAL).x).toBeGreaterThan(BOUNDS.width);
    expect(rawOf(step).x).toBeCloseTo(600 + 0.5 * (1500 - 1300), 6); // 700
    expect(aimOf(step).x).toBeCloseTo(700, 6);
    expect(aimOf(step).y).toBeCloseTo(400, 6);
  });

  it('DG6b: the aim always stays inside the stage whatever the gain anchor and pose', () => {
    fc.assert(fc.property(pose, point, point, gainFactor, (p, anchorNormal, anchorCursor, factor) => {
      const step = firstStep(p, withGain(PARAMS, { factor, anchorNormal, anchorCursor }));
      const aim = aimOf(step);
      expect(aim.x).toBeGreaterThanOrEqual(0);
      expect(aim.x).toBeLessThanOrEqual(BOUNDS.width);
      expect(aim.y).toBeGreaterThanOrEqual(0);
      expect(aim.y).toBeLessThanOrEqual(BOUNDS.height);
    }), FC);
  });

  it('DG7: factor 1 on an identity anchor gives the same raw and aim as no gain over a whole history', () => {
    fc.assert(fc.property(
      fc.array(pose, { minLength: 1, maxLength: 30 }),
      point,
      (poses, anchor) => {
        const plain = fold(poses, PARAMS);
        const gained = fold(poses, withGain(PARAMS, { factor: 1, anchorNormal: anchor, anchorCursor: anchor }));
        expect(gained).toHaveLength(plain.length);
        gained.forEach((g, i) => {
          expect(close(rawOf(g), rawOf(plain[i]), 1e-6)).toBe(true);
          // The unclamped identity anchor can differ from the plain target only by float rounding.
          expect(close(aimOf(g), aimOf(plain[i]), 1e-6)).toBe(true);
        });
      },
    ), FC);
  });

  it('DG8: filter state, settle state, work-zone eligibility and face state are the same with and without gain (degrees, not pixels)', () => {
    const settleParams: HeadPointerParams = { ...PARAMS, settle: DEFAULT_SETTLE_PARAMS };
    fc.assert(fc.property(
      fc.array(pose, { minLength: 1, maxLength: 40 }),
      stagePoint,
      stagePoint,
      gainFactor,
      (poses, anchorNormal, anchorCursor, factor) => {
        const plain = fold(poses, settleParams);
        const gained = fold(poses, withGain(settleParams, { factor, anchorNormal, anchorCursor }));
        gained.forEach((g, i) => {
          const q = plain[i]!;
          expect(g.state.filteredPose).toEqual(q.state.filteredPose);
          expect(g.state.filteredVelocity).toEqual(q.state.filteredVelocity);
          expect(g.state.settle).toEqual(q.state.settle);
          expect(g.settled).toBe(q.settled);
          expect(g.eligible).toBe(q.eligible);
          expect(g.faceState).toBe(q.faceState);
          expect(g.state.outsideZoneSinceMs).toBe(q.state.outsideZoneSinceMs);
        });
      },
    ), FC);
  });

  it('DG9: the leash is measured in post-gain pixels: the leashed aim is always within leashPx of the same-gain unleashed target', () => {
    // Validates: TASK required behaviour 5 / REPORT section 4 "Leash (LEASH_PX = 4) is applied in post-gain stage pixels".
    // The filter does not depend on the aim, so the leash-0 run with the same gain gives the target of each step.
    fc.assert(fc.property(
      fc.array(pose, { minLength: 2, maxLength: 40 }),
      stagePoint,
      stagePoint,
      gainFactor,
      (poses, anchorNormal, anchorCursor, factor) => {
        const gain: DrawGainAnchor = { factor, anchorNormal, anchorCursor };
        const targets = fold(poses, withGain(NO_LEASH, gain));
        const leashed = fold(poses, withGain(PARAMS, gain));
        leashed.forEach((s, i) => {
          const a = aimOf(s);
          const t = aimOf(targets[i]);
          expect(Math.hypot(a.x - t.x, a.y - t.y)).toBeLessThanOrEqual(PARAMS.leashPx + 1e-6);
        });
      },
    ), FC);
  });

  it('DG9b: at factor 0.5 the unleashed target moves half as far as without gain for the same head step', () => {
    const p0: Pose = { yawDeg: NEUTRAL.yawDeg, pitchDeg: NEUTRAL.pitchDeg };
    const p1: Pose = { yawDeg: NEUTRAL.yawDeg + 1, pitchDeg: NEUTRAL.pitchDeg };
    const anchorNormal = normalPoint(p0, NEUTRAL);
    const gain: DrawGainAnchor = { factor: 0.5, anchorNormal, anchorCursor: anchorNormal };
    const plainTargets = fold([p0, p1], NO_LEASH);
    const gainTargets = fold([p0, p1], withGain(NO_LEASH, gain));
    const plainMove = Math.abs(aimOf(plainTargets[1]).x - aimOf(plainTargets[0]).x);
    const gainMove = Math.abs(aimOf(gainTargets[1]).x - aimOf(gainTargets[0]).x);
    expect(gainMove).toBeCloseTo(plainMove / 2, 6);
    // Control: the head step does move the plain target.
    expect(plainMove).toBeGreaterThan(0);
  });

  it('DG10: monotonicity - a larger yaw never gives a smaller aim.x (and a larger pitch never a larger aim.y) for factor > 0', () => {
    fc.assert(fc.property(
      fc.double({ min: -30, max: 30, noNaN: true }),
      fc.double({ min: -30, max: 30, noNaN: true }),
      fc.double({ min: -15, max: 15, noNaN: true }),
      stagePoint,
      stagePoint,
      gainFactor,
      invertFlag,
      (yawA, yawB, pitch, anchorNormal, anchorCursor, factor, invertX) => {
        const params = withInvert(withGain(NO_LEASH, { factor, anchorNormal, anchorCursor }), invertX);
        const lo = Math.min(yawA, yawB);
        const hi = Math.max(yawA, yawB);
        const a = aimOf(firstStep({ yawDeg: lo, pitchDeg: pitch }, params));
        const b = aimOf(firstStep({ yawDeg: hi, pitchDeg: pitch }, params));
        if (invertX) expect(b.x).toBeLessThanOrEqual(a.x + 1e-9);
        else expect(b.x).toBeGreaterThanOrEqual(a.x - 1e-9);
        const c = aimOf(firstStep({ yawDeg: 0, pitchDeg: pitch }, params));
        const d = aimOf(firstStep({ yawDeg: 0, pitchDeg: pitch + 3 }, params));
        expect(d.y).toBeLessThanOrEqual(c.y + 1e-9);
      },
    ), FC);
  });

  it('face lost with a gain anchor keeps the previous aim (the gain does not move a pointer without a face)', () => {
    const gain: DrawGainAnchor = { factor: 0.5, anchorNormal: { x: 500, y: 300 }, anchorCursor: { x: 200, y: 100 } };
    const params = withGain(PARAMS, gain);
    const seen = stepHeadPointer(INITIAL, sample(1000, { yawDeg: 4, pitchDeg: -2 }), NEUTRAL, BOUNDS, params);
    const lost = stepHeadPointer(seen.state, sample(1033, { yawDeg: 4, pitchDeg: -2 }, false), NEUTRAL, BOUNDS, params);
    expect(lost.aim).toEqual(seen.aim);
    expect(lost.raw).toBeNull();
  });

  it('absent gain is the pre-v7 mapping (regression guard for existing callers)', () => {
    fc.assert(fc.property(pose, (p) => {
      expect(close(rawOf(firstStep(p, PARAMS)), normalPoint(p, NEUTRAL), 1e-6)).toBe(true);
    }), FC);
  });
});
