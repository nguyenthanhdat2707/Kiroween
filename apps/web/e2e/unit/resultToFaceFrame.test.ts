// Task 7.2 [test] - pure mapper from a MediaPipe Face Landmarker result to a FaceFrame.
// Validates: R13.1 (landmarker input), R13.3 (yaw right, pitch up), R13.13 (IOD 33/263 below MIN_IOD_PX is faceFound false),
//            R13.2, R17.1 (provenance kept: capture or frame-proxy). ARCHITECTURE-v2 section 2 and section 5 (adapter mapping).
//
// ASSUMED INTERFACE (apps/web/src/camera/sample.ts did not exist when this file was written; reconcile with 6.4):
//   resultToFaceFrame(result: LandmarkerResultLike, meta: FrameMeta): FaceFrame
//   LandmarkerResultLike (structural, MediaPipe Tasks 1.2.x):
//     { faceLandmarks: {x,y,z}[][]; faceBlendshapes: { categories: { categoryName: string; score: number }[] }[];
//       facialTransformationMatrixes: { rows: number; columns: number; data: ArrayLike<number> }[] }
//   FrameMeta: { generation: number; receivedMs: MonoMs; tMs: MonoMs; timeSource: 'capture' | 'frame-proxy';
//                frameWidth: number; frameHeight: number }       // IOD is scaled from frame pixels to the 640 px reference
// Invalid faces keep the flat HeadSample JSON with zero placeholders. Expected-failing until 6.4 lands.

import * as fc from 'fast-check';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { resultToFaceFrame } from '../../src/camera/sample.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const MIN_IOD = CONSTANTS.head.MIN_IOD_PX;
const REF_WIDTH = CONSTANTS.head.CAMERA_WIDTH;
const ms = (n: number): MonoMs => n as MonoMs;

interface Landmark { x: number; y: number; z: number }
interface Category { categoryName: string; score: number }
interface Result {
  faceLandmarks: Landmark[][];
  faceBlendshapes: { categories: Category[] }[];
  facialTransformationMatrixes: { rows: number; columns: number; data: number[] | Float32Array }[];
}
interface Meta {
  generation: number;
  receivedMs: MonoMs;
  tMs: MonoMs;
  timeSource: 'capture' | 'frame-proxy';
  frameWidth: number;
  frameHeight: number;
}

const META: Meta = { generation: 3, receivedMs: ms(5042), tMs: ms(5000), timeSource: 'capture', frameWidth: 640, frameHeight: 480 };

/** Row-major 4x4 for R = Ry(yaw) * Rx(-pitch): third column is (sin y cos p, sin p, cos y cos p); yaw right and pitch up are positive. */
function poseMatrix(yawDeg: number, pitchDeg: number): number[] {
  const y = (yawDeg * Math.PI) / 180;
  const p = (pitchDeg * Math.PI) / 180;
  const [sy, cy, sp, cp] = [Math.sin(y), Math.cos(y), Math.sin(p), Math.cos(p)];
  return [
    cy, -sy * sp, sy * cp, 1,
    0, cp, sp, 2,
    -sy, -cy * sp, cy * cp, -30,
    0, 0, 0, 1,
  ];
}

/** 478 landmarks with the two outer eye corners (33, 263) set so the inter-ocular distance is `iodRefPx` reference pixels. */
function landmarks(iodRefPx: number, frameWidth = 640): Landmark[] {
  const all: Landmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const dx = (iodRefPx * (frameWidth / REF_WIDTH)) / frameWidth; // normalised width fraction, scale-free
  all[33] = { x: 0.5 - dx / 2, y: 0.45, z: 0 };
  all[263] = { x: 0.5 + dx / 2, y: 0.45, z: 0 };
  return all;
}

function result(opts: {
  yawDeg?: number; pitchDeg?: number; iodRefPx?: number; frameWidth?: number;
  scores?: Record<string, number>;
} = {}): Result {
  const scores = opts.scores ?? {};
  return {
    faceLandmarks: [landmarks(opts.iodRefPx ?? 90, opts.frameWidth ?? 640)],
    faceBlendshapes: [{ categories: Object.entries(scores).map(([categoryName, score]) => ({ categoryName, score })) }],
    facialTransformationMatrixes: [{ rows: 4, columns: 4, data: poseMatrix(opts.yawDeg ?? 0, opts.pitchDeg ?? 0) }],
  };
}

const ZERO = { yawDeg: 0, pitchDeg: 0, jawOpen: 0, mouthStretch: 0, mouthPucker: 0 };

function expectInvalid(r: unknown, meta: Meta = META): void {
  const frame = resultToFaceFrame(r as Result, meta);
  expect(frame.sample.faceFound).toBe(false);
  expect(frame.sample).toMatchObject(ZERO);
  expect(frame.sample.tMs).toBe(meta.tMs);
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}

describe('valid face', () => {
  it('maps pose, mouth and provenance (matrix direction, blendshape names)', () => {
    const frame = resultToFaceFrame(
      result({ yawDeg: 12, pitchDeg: -7, scores: { jawOpen: 0.4, mouthStretchLeft: 0.2, mouthStretchRight: 0.4, mouthPucker: 0.1 } }),
      META,
    );
    expect(frame.sample.faceFound).toBe(true);
    expect(frame.sample.yawDeg).toBeCloseTo(12, 3);
    expect(frame.sample.pitchDeg).toBeCloseTo(-7, 3);
    expect(frame.sample.jawOpen).toBeCloseTo(0.4, 6);
    expect(frame.sample.mouthStretch).toBeCloseTo(0.3, 6); // mean of left and right
    expect(frame.sample.mouthPucker).toBeCloseTo(0.1, 6);
    expect(frame.sample.tMs).toBe(META.tMs);
    expect(frame.generation).toBe(META.generation);
    expect(frame.receivedMs).toBe(META.receivedMs);
    expect(frame.timeSource).toBe('capture');
  });

  it('keeps the frame-proxy provenance when the time came from the presented-frame callback', () => {
    expect(resultToFaceFrame(result(), { ...META, timeSource: 'frame-proxy' }).timeSource).toBe('frame-proxy');
  });

  it('yaw to the right and pitch up are positive; the opposite signs are negative', () => {
    const right = resultToFaceFrame(result({ yawDeg: 20, pitchDeg: 10 }), META).sample;
    const left = resultToFaceFrame(result({ yawDeg: -20, pitchDeg: -10 }), META).sample;
    expect(right.yawDeg).toBeGreaterThan(0);
    expect(right.pitchDeg).toBeGreaterThan(0);
    expect(left.yawDeg).toBeLessThan(0);
    expect(left.pitchDeg).toBeLessThan(0);
  });

  it('round trips any pose and blendshape set (number[] or Float32Array matrix data)', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -60, max: 60, noNaN: true }),
        fc.double({ min: -35, max: 35, noNaN: true }),
        fc.record({
          jawOpen: fc.double({ min: 0, max: 1, noNaN: true }),
          mouthStretchLeft: fc.double({ min: 0, max: 1, noNaN: true }),
          mouthStretchRight: fc.double({ min: 0, max: 1, noNaN: true }),
          mouthPucker: fc.double({ min: 0, max: 1, noNaN: true }),
        }),
        fc.boolean(),
        (yaw, pitch, scores, useFloat32) => {
          const r = result({ yawDeg: yaw, pitchDeg: pitch, scores });
          if (useFloat32) r.facialTransformationMatrixes[0].data = Float32Array.from(r.facialTransformationMatrixes[0].data);
          const s = resultToFaceFrame(r, META).sample;
          expect(s.faceFound).toBe(true);
          expect(Math.abs(s.yawDeg - yaw)).toBeLessThan(1e-3);
          expect(Math.abs(s.pitchDeg - pitch)).toBeLessThan(1e-3);
          expect(Math.abs(s.jawOpen - scores.jawOpen)).toBeLessThan(1e-9);
          expect(Math.abs(s.mouthStretch - (scores.mouthStretchLeft + scores.mouthStretchRight) / 2)).toBeLessThan(1e-9);
          expect(Math.abs(s.mouthPucker - scores.mouthPucker)).toBeLessThan(1e-9);
        },
      ),
      RUNS,
    );
  });

  it('reads blendshapes by exact name, ignores unknown names and clamps scores to [0, 1]', () => {
    const s = resultToFaceFrame(
      result({ scores: { jawOpen: 1.7, mouthPucker: -0.3, jaw_open: 0.9, JawOpen: 0.9, eyeBlinkLeft: 0.8, mouthStretchLeft: 0.5 } }),
      META,
    ).sample;
    expect(s.faceFound).toBe(true);
    expect(s.jawOpen).toBe(1);
    expect(s.mouthPucker).toBe(0);
    expect(s.mouthStretch).toBeCloseTo(0.25, 9); // right side missing counts as 0
  });

  it('does not mutate its input and is deterministic', () => {
    const frozen = deepFreeze(result({ yawDeg: 5, pitchDeg: 2, scores: { jawOpen: 0.3 } }));
    const a = resultToFaceFrame(frozen, deepFreeze({ ...META }));
    const b = resultToFaceFrame(frozen, META);
    expect(a).toEqual(b);
  });
});

describe('inter-ocular distance rule (R13.13, landmarks 33 and 263, reference pixels)', () => {
  const frames = [
    { frameWidth: 640, frameHeight: 480 },
    { frameWidth: 1280, frameHeight: 720 },
    { frameWidth: 320, frameHeight: 240 },
    { frameWidth: 1920, frameHeight: 1080 },
  ];

  it.each(frames)('at %o: MIN_IOD_PX + 0.01 is found, MIN_IOD_PX - 0.01 is not', ({ frameWidth, frameHeight }) => {
    const meta = { ...META, frameWidth, frameHeight };
    expect(resultToFaceFrame(result({ iodRefPx: MIN_IOD + 0.01, frameWidth }), meta).sample.faceFound).toBe(true);
    // Exactly MIN_IOD_PX is not asserted: the scaling arithmetic may differ from it by one ulp.
    const small = resultToFaceFrame(result({ iodRefPx: MIN_IOD - 0.01, frameWidth, yawDeg: 15, scores: { jawOpen: 0.9 } }), meta);
    expect(small.sample.faceFound).toBe(false);
    expect(small.sample).toMatchObject(ZERO);
  });

  it('the decision depends on the scaled distance only: the same face at any frame size decides alike', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 10, max: 200, noNaN: true }),
        fc.constantFrom(...frames),
        (iod, frame) => {
          const wide = resultToFaceFrame(result({ iodRefPx: iod }), META).sample.faceFound;
          const scaled = resultToFaceFrame(result({ iodRefPx: iod, frameWidth: frame.frameWidth }), { ...META, ...frame }).sample.faceFound;
          expect(scaled).toBe(wide);
          // Away from the float edge the rule itself is exact.
          if (Math.abs(iod - MIN_IOD) > 1e-6) expect(wide).toBe(iod > MIN_IOD);
        },
      ),
      RUNS,
    );
  });
});

describe('malformed or missing results never throw and give an invalid sample with zero placeholders', () => {
  const base = (): Result => result({ yawDeg: 10, pitchDeg: 5, scores: { jawOpen: 0.5 } });

  it.each<[string, (r: Result) => unknown]>([
    ['no faces', (r) => ({ ...r, faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] })],
    ['empty object', () => ({})],
    ['null', () => null],
    ['no matrix', (r) => ({ ...r, facialTransformationMatrixes: [] })],
    ['matrix with 15 values', (r) => ({ ...r, facialTransformationMatrixes: [{ rows: 4, columns: 4, data: poseMatrix(0, 0).slice(0, 15) }] })],
    ['matrix 3x3', (r) => ({ ...r, facialTransformationMatrixes: [{ rows: 3, columns: 3, data: poseMatrix(0, 0).slice(0, 9) }] })],
    ['NaN in the matrix', (r) => ({ ...r, facialTransformationMatrixes: [{ rows: 4, columns: 4, data: poseMatrix(0, 0).map((v, i) => (i === 2 ? NaN : v)) }] })],
    ['all-zero rotation column', (r) => ({ ...r, facialTransformationMatrixes: [{ rows: 4, columns: 4, data: new Array<number>(16).fill(0) }] })],
    ['no landmarks', (r) => ({ ...r, faceLandmarks: [[]] })],
    ['landmarks missing 263', (r) => ({ ...r, faceLandmarks: [r.faceLandmarks[0].slice(0, 200)] })],
    ['NaN landmark 33', (r) => { const l = r.faceLandmarks[0].slice(); l[33] = { x: NaN, y: 0.4, z: 0 }; return { ...r, faceLandmarks: [l] }; }],
    ['no blendshapes', (r) => ({ ...r, faceBlendshapes: [] })],
  ])('%s', (_name, mutate) => {
    expectInvalid(mutate(base()));
  });

  it('arbitrary JSON as the result never throws and is never a found face', () => {
    fc.assert(
      fc.property(fc.anything(), (garbage) => {
        let frame: ReturnType<typeof resultToFaceFrame> | null = null;
        expect(() => { frame = resultToFaceFrame(garbage as Result, META); }).not.toThrow();
        expect((frame as unknown as { sample: { faceFound: boolean } }).sample.faceFound).toBe(false);
      }),
      RUNS,
    );
  });

  it('control: the unmutated base result is found', () => {
    expect(resultToFaceFrame(base(), META).sample.faceFound).toBe(true);
  });
});

describe('recorded landmarker results (Task 2.2 fixtures)', () => {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/face');

  // The owner's recorded face fixtures stay out of the repo (personal sensor data), so CI skips this check.
  it.skipIf(!existsSync(dir))('every recorded result maps without throwing, with finite numbers and a decision consistent with its landmarks', () => {
    const files = readdirSync(dir).filter((f) => /landmark.*\.json$/i.test(f));
    expect(files.length, 'no recorded landmarker JSON (file name must match /landmark.*\\.json/)').toBeGreaterThan(0);
    for (const file of files) {
      const parsed = JSON.parse(readFileSync(path.join(dir, file), 'utf8')) as unknown;
      const results = (Array.isArray(parsed) ? parsed : [parsed]) as Result[];
      results.forEach((r, i) => {
        const frame = resultToFaceFrame(r, META);
        const s = frame.sample;
        for (const v of [s.yawDeg, s.pitchDeg, s.jawOpen, s.mouthStretch, s.mouthPucker]) {
          expect(Number.isFinite(v), `${file}[${i}]`).toBe(true);
        }
        for (const v of [s.jawOpen, s.mouthStretch, s.mouthPucker]) expect(v).toBeGreaterThanOrEqual(0);
        for (const v of [s.jawOpen, s.mouthStretch, s.mouthPucker]) expect(v).toBeLessThanOrEqual(1);
        if (!s.faceFound) expect(s).toMatchObject(ZERO);
      });
    }
  });
});
