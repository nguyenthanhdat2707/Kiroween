// Task 5.3 [test] - @vj/vision geometry: IOD face-found rule, matrix -> yaw/pitch, blendshapes -> mouth.
// Validates: R13.13 (IOD below MIN_IOD_PX gives faceFound false), R13.1 / R13.3 (pose and mouth mapping).
// Property: P31 (second half, "an inter-ocular distance below MIN_IOD_PX gives faceFound false").
// Interface source: packages/vj-vision/src/geometry.ts, ARCHITECTURE-v2 section 3 item 3.
// Matrix direction against recorded landmarker JSON is task 7.2; here only direction-free facts are asserted
// (identity, magnitude of single-axis rotations, sign antisymmetry, translation independence).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@vj/dsp';
import { blendshapesToMouth, faceFoundFromIod, matrixToYawPitch } from '../src/geometry.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const MIN_IOD = CONSTANTS.head.MIN_IOD_PX;

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

// Column-major 4x4 rotation about Y (yaw) and X (pitch), optional translation in the last column.
function rotationY(deg: number, translate: readonly [number, number, number] = [0, 0, 0]): number[] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, translate[0], translate[1], translate[2], 1];
}
function rotationX(deg: number): number[] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
}
const IDENTITY = rotationY(0);

describe('faceFoundFromIod (Validates: R13.13)', () => {
  it('is false below MIN_IOD_PX and true at or above it, at the boundary values', () => {
    expect(faceFoundFromIod(MIN_IOD - 0.001, MIN_IOD)).toBe(false);
    expect(faceFoundFromIod(MIN_IOD - 1, MIN_IOD)).toBe(false);
    expect(faceFoundFromIod(MIN_IOD, MIN_IOD)).toBe(true);
    expect(faceFoundFromIod(MIN_IOD + 0.001, MIN_IOD)).toBe(true);
    expect(faceFoundFromIod(0, MIN_IOD)).toBe(false);
  });

  // The boundary value (iod equal to the threshold) is drawn on purpose, so a >/>= mutant is caught.
  const iodArb = fc.constantFrom(MIN_IOD, 20, 60).chain((min) =>
    fc.record({
      min: fc.constant(min),
      iod: fc.oneof(fc.constant(min), fc.constant(min - 0.001), fc.constant(min + 0.001), fc.double({ min: 0, max: 400, noNaN: true })),
    }),
  );

  it('Property 31: faceFound is exactly (iod >= minIodPx) for any distance and threshold', () => {
    // Feature: vocal-joystick, Property 31: Leash and face validity
    fc.assert(fc.property(iodArb, ({ iod, min }) => faceFoundFromIod(iod, min) === iod >= min), FC);
  });

  it('negative control: a strict-greater-than mutant is caught by the same generator', () => {
    const mutant = (iod: number, min: number): boolean => iod > min;
    expect(isFalsified(iodArb, ({ iod, min }) => mutant(iod, min) === iod >= min)).toBe(true);
  });
});

describe('matrixToYawPitch (Validates: R13.1, R13.3)', () => {
  it('maps the identity matrix to zero yaw and zero pitch', () => {
    const pose = matrixToYawPitch(IDENTITY);
    expect(pose.yawDeg).toBeCloseTo(0, 6);
    expect(pose.pitchDeg).toBeCloseTo(0, 6);
  });

  it('accepts Float32Array and plain arrays with the same result', () => {
    const plain = rotationY(20);
    const typed = Float32Array.from(plain);
    const a = matrixToYawPitch(plain);
    const b = matrixToYawPitch(typed);
    expect(b.yawDeg).toBeCloseTo(a.yawDeg, 3);
    expect(b.pitchDeg).toBeCloseTo(a.pitchDeg, 3);
  });

  it('a pure rotation about Y gives |yaw| equal to the angle, pitch 0, antisymmetric in the angle, translation-free', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 45 }), (deg) => {
        const plus = matrixToYawPitch(rotationY(deg));
        const minus = matrixToYawPitch(rotationY(-deg));
        const moved = matrixToYawPitch(rotationY(deg, [12, -7, -45]));
        return (
          Math.abs(Math.abs(plus.yawDeg) - deg) < 0.01 &&
          Math.abs(plus.pitchDeg) < 0.01 &&
          Math.abs(plus.yawDeg + minus.yawDeg) < 0.01 &&
          Math.abs(moved.yawDeg - plus.yawDeg) < 0.01
        );
      }),
      FC,
    );
  });

  it('a pure rotation about X gives |pitch| equal to the angle, yaw 0 and antisymmetric in the angle', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 45 }), (deg) => {
        const plus = matrixToYawPitch(rotationX(deg));
        const minus = matrixToYawPitch(rotationX(-deg));
        return (
          Math.abs(Math.abs(plus.pitchDeg) - deg) < 0.01 &&
          Math.abs(plus.yawDeg) < 0.01 &&
          Math.abs(plus.pitchDeg + minus.pitchDeg) < 0.01
        );
      }),
      FC,
    );
  });

  it('yaw magnitude grows with the rotation angle (monotone in |angle|)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 44 }), fc.integer({ min: 1, max: 20 }), (a, d) => {
        const small = Math.abs(matrixToYawPitch(rotationY(a)).yawDeg);
        const large = Math.abs(matrixToYawPitch(rotationY(a + d)).yawDeg);
        return large > small;
      }),
      FC,
    );
  });

  it('negative control: an identity mapper that ignores the matrix is caught', () => {
    const ignoring = (_m: readonly number[]): number => 0;
    expect(isFalsified(fc.integer({ min: 1, max: 45 }), (deg) => Math.abs(Math.abs(ignoring(rotationY(deg))) - deg) < 0.01)).toBe(true);
  });
});

describe('blendshapesToMouth (Validates: R13.1, R14.4)', () => {
  const scoreArb = fc.integer({ min: 0, max: 1000 }).map((n) => n / 1000);

  it('passes jawOpen and mouthPucker through and combines left/right stretch equal values to that value', () => {
    fc.assert(
      fc.property(scoreArb, (v) => {
        const mouth = blendshapesToMouth(
          new Map<string, number>([
            ['jawOpen', v],
            ['mouthPucker', v],
            ['mouthStretchLeft', v],
            ['mouthStretchRight', v],
          ]),
        );
        return (
          Math.abs(mouth.jawOpen - v) < 1e-9 && Math.abs(mouth.mouthPucker - v) < 1e-9 && Math.abs(mouth.mouthStretch - v) < 1e-9
        );
      }),
      FC,
    );
  });

  it('keeps every channel finite and inside [0,1] for any scores in [0,1], including missing names', () => {
    const names = ['jawOpen', 'mouthPucker', 'mouthStretchLeft', 'mouthStretchRight', 'eyeBlinkLeft', 'mouthSmileLeft'] as const;
    const arb = fc.array(fc.tuple(fc.constantFrom(...names), scoreArb), { maxLength: 8 });
    fc.assert(
      fc.property(arb, (entries) => {
        const mouth = blendshapesToMouth(new Map<string, number>(entries));
        return [mouth.jawOpen, mouth.mouthStretch, mouth.mouthPucker].every((x) => Number.isFinite(x) && x >= 0 && x <= 1);
      }),
      FC,
    );
  });

  it('jawOpen is non-decreasing in the jawOpen score', () => {
    fc.assert(
      fc.property(scoreArb, scoreArb, (a, b) => {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const mLo = blendshapesToMouth(new Map<string, number>([['jawOpen', lo]]));
        const mHi = blendshapesToMouth(new Map<string, number>([['jawOpen', hi]]));
        return mHi.jawOpen >= mLo.jawOpen;
      }),
      FC,
    );
  });
});
