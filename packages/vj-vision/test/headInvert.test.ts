// v6-T1 [test] - @vj/vision Head_Pointer: the horizontal direction setting `invertX` (owner 2026-12-01, docs/INTERACTION-FROZEN.md
// "Head direction": turning right moves the cursor right; a "Đảo chiều" setting flips it).
// Validates: commit 151f8f9, packages/vj-vision/src/head.ts project(): yaw sign flips when params.invertX is true.
// `project` is private, so the mapping is observed through the public pure function stepHeadPointer (`raw` = the unclamped
// projection of the unfiltered pose) and headPointerPosition (clamped, filtered aim). Seed: fast-check seed 20261201.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { headPointerPosition, stepHeadPointer } from '../src/head.ts';
import type { HeadPointerParams, HeadPointerState, HeadSample, HeadStep } from '../src/types.ts';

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
  leashPx: 0, // displayed = filtered target, so the mirror is exact
};
const INVERTED: HeadPointerParams = { ...PARAMS, invertX: true };
const BOUNDS: Bounds = { width: 1366, height: 768 };
const NEUTRAL: Pose = { yawDeg: 4, pitchDeg: -2 };
const INITIAL: HeadPointerState = {
  filteredPose: null, filteredVelocity: null, lastValidMs: null, outsideZoneSinceMs: null, aim: null,
};

function sample(tMs: number, yawRel: number, pitchRel: number): HeadSample {
  return {
    tMs: ms(tMs), yawDeg: NEUTRAL.yawDeg + yawRel, pitchDeg: NEUTRAL.pitchDeg + pitchRel,
    jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound: true,
  };
}
const first = (yawRel: number, pitchRel: number, params: HeadPointerParams): HeadStep =>
  stepHeadPointer(INITIAL, sample(1000, yawRel, pitchRel), NEUTRAL, BOUNDS, params);
const constant = (n: number, yawRel: number, pitchRel: number): HeadSample[] =>
  Array.from({ length: n }, (_, i) => sample(1000 + i * 33, yawRel, pitchRel));
const rawOf = (s: HeadStep): Point => {
  if (s.raw === null) throw new Error('expected a raw point');
  return s.raw;
};

const yawArb = fc.double({ min: -60, max: 60, noNaN: true });
const pitchArb = fc.double({ min: -30, max: 30, noNaN: true });

describe('invertX: horizontal mirror of the head mapping', () => {
  // Validates: invertX mirrors x around the stage centre; y is untouched
  it('raw x of the inverted mapping is the stage width minus the plain raw x; y is identical (property)', () => {
    fc.assert(fc.property(yawArb, pitchArb, (yaw, pitch) => {
      const plain = rawOf(first(yaw, pitch, PARAMS));
      const flipped = rawOf(first(yaw, pitch, INVERTED));
      expect(flipped.x).toBeCloseTo(BOUNDS.width - plain.x, 6);
      expect(flipped.y).toBe(plain.y);
    }), FC);
  });

  it('the neutral pose sits at the stage centre with or without the inversion', () => {
    for (const params of [PARAMS, INVERTED]) {
      expect(rawOf(first(0, 0, params)).x).toBeCloseTo(BOUNDS.width / 2, 9);
    }
  });

  it('turning right (positive relative yaw) moves the cursor right by default and left when inverted', () => {
    const centre = BOUNDS.width / 2;
    expect(rawOf(first(10, 0, PARAMS)).x).toBeGreaterThan(centre);
    expect(rawOf(first(10, 0, INVERTED)).x).toBeLessThan(centre);
    expect(rawOf(first(-10, 0, PARAMS)).x).toBeLessThan(centre);
    expect(rawOf(first(-10, 0, INVERTED)).x).toBeGreaterThan(centre);
  });

  it('invertX = false and an absent flag give the same mapping (property)', () => {
    fc.assert(fc.property(yawArb, pitchArb, (yaw, pitch) => {
      expect(rawOf(first(yaw, pitch, { ...PARAMS, invertX: false }))).toEqual(rawOf(first(yaw, pitch, PARAMS)));
    }), FC);
  });

  it('inverting twice is the identity: the x of the inverted mapping at -yaw equals the plain x at +yaw (property)', () => {
    fc.assert(fc.property(yawArb, pitchArb, (yaw, pitch) => {
      expect(rawOf(first(-yaw, pitch, INVERTED)).x).toBeCloseTo(rawOf(first(yaw, pitch, PARAMS)).x, 6);
    }), FC);
  });

  it('the inverted x decreases as yaw increases (monotonic, property)', () => {
    fc.assert(fc.property(yawArb, fc.double({ min: 0.5, max: 20, noNaN: true }), (yaw, delta) => {
      expect(rawOf(first(yaw + delta, 0, INVERTED)).x).toBeLessThan(rawOf(first(yaw, 0, INVERTED)).x);
    }), FC);
  });

  // Validates: the clamped, filtered displayed aim mirrors too (constant history: the One Euro filter settles on the pose)
  it('the displayed aim mirrors around the centre for a constant pose, clamped to the stage (property)', () => {
    fc.assert(fc.property(yawArb, pitchArb, (yaw, pitch) => {
      const history = constant(30, yaw, pitch);
      const plain = headPointerPosition(history, NEUTRAL, BOUNDS, PARAMS);
      const flipped = headPointerPosition(history, NEUTRAL, BOUNDS, INVERTED);
      expect(flipped.x).toBeCloseTo(BOUNDS.width - plain.x, 6);
      expect(flipped.y).toBeCloseTo(plain.y, 9);
      expect(flipped.x).toBeGreaterThanOrEqual(0);
      expect(flipped.x).toBeLessThanOrEqual(BOUNDS.width);
    }), FC);
  });

  it('the work-zone verdict and face state do not depend on the direction (property)', () => {
    fc.assert(fc.property(yawArb, pitchArb, (yaw, pitch) => {
      const a = first(yaw, pitch, PARAMS);
      const b = first(yaw, pitch, INVERTED);
      expect(b.eligible).toBe(a.eligible);
      expect(b.faceState).toBe(a.faceState);
    }), FC);
  });
});
