// Task 5.1 [test] - MFCC parity with the spike reference.
// Property 16: Parity with the Spike_Reference.
// Validates: R6.1 (max abs error per coefficient c1..c12 <= 1e-5; a failure names frame, coefficient, both values),
//            R6.2 (streaming path gives the same vectors as the whole-signal path), R3.3 (c1..c12, c0 dropped).
// Interface: frameWholeSignal / createStreamingFramer (packages/vj-dsp/src/framer.ts), RawFrame.mfcc = c1..c12.
// Oracle: packages/vj-dsp/test/fixtures/parity-fixture.json, frozen output of VJ.featuresOf from the spike vj-core.js
//         (task 2.2, tools/harness/make-parity-fixture.mjs). frames[i].mfcc is c0..c12; the DSP returns c1..c12.
// A missing fixture fails these tests on purpose: parity cannot be claimed without the oracle output.

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { createStreamingFramer, frameWholeSignal } from '../src/index.ts';
import type { RawFrame } from '../src/index.ts';

const TOLERANCE = 1e-5;
const FIXTURE_PATH = fileURLToPath(new URL('./fixtures/parity-fixture.json', import.meta.url));

interface ParityFixture {
  readonly schema: number;
  readonly kind: string;
  readonly sampleRateHz: number;
  readonly frameLength: number;
  readonly hopLength: number;
  readonly pcm: { readonly encoding: string; readonly sampleCount: number; readonly data: string };
  readonly frameCount: number;
  readonly frames: readonly { readonly index: number; readonly mfcc: readonly number[] }[];
}

interface Violation {
  readonly frame: number;
  readonly coefficient: number; // 1..12
  readonly actual: number;
  readonly expected: number;
  readonly error: number;
}

function loadFixture(): ParityFixture {
  if (!existsSync(FIXTURE_PATH)) {
    throw new Error(
      'packages/vj-dsp/test/fixtures/parity-fixture.json is missing. Generate it once with ' +
        '`node tools/harness/make-parity-fixture.mjs` (task 2.2), review it, and keep it frozen.',
    );
  }
  return JSON.parse(readFileSync(FIXTURE_PATH, 'utf8')) as ParityFixture;
}

function decodePcm(f: ParityFixture): Float32Array {
  const bytes = Buffer.from(f.pcm.data, 'base64');
  const out = new Float32Array(bytes.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = bytes.readInt16LE(i * 2) / 32768;
  return out;
}

/** First coefficient whose absolute error exceeds `tol`, scanning frame-major, or null. */
function firstViolation(
  actual: readonly (readonly number[])[],
  expectedC0to12: readonly (readonly number[])[],
  tol: number,
): Violation | null {
  const frames = Math.min(actual.length, expectedC0to12.length);
  for (let i = 0; i < frames; i++) {
    for (let k = 0; k < 12; k++) {
      const a = actual[i][k];
      const e = expectedC0to12[i][k + 1];
      const error = Math.abs(a - e);
      if (!(error <= tol)) return { frame: i, coefficient: k + 1, actual: a, expected: e, error };
    }
  }
  return null;
}

function describeViolation(v: Violation): string {
  return `parity violation: frame ${v.frame}, c${v.coefficient}: actual=${v.actual} expected=${v.expected} |error|=${v.error}`;
}

function mfccs(frames: readonly RawFrame[]): number[][] {
  return frames.map((f) => Array.from(f.mfcc));
}

describe('Property 16: parity with the Spike_Reference (Validates: R6.1)', () => {
  // Loaded lazily inside each test so a missing fixture fails the parity tests, not the whole file.
  function setup(): { fixture: ParityFixture; pcm: Float32Array; expected: readonly (readonly number[])[] } {
    const fixture = loadFixture();
    return { fixture, pcm: decodePcm(fixture), expected: fixture.frames.map((f) => f.mfcc) };
  }

  it('fixture is the frozen schema-1 mfcc-parity artefact for 16 kHz, 400/160 (Validates: R6.1, R6.3)', () => {
    const { fixture, pcm } = setup();
    expect(fixture.schema).toBe(1);
    expect(fixture.kind).toBe('mfcc-parity');
    expect(fixture.sampleRateHz).toBe(16000);
    expect(fixture.frameLength).toBe(400);
    expect(fixture.hopLength).toBe(160);
    expect(pcm.length).toBe(fixture.pcm.sampleCount);
    expect(fixture.frameCount).toBe(Math.floor((pcm.length - 400) / 160) + 1);
    expect(fixture.frames).toHaveLength(fixture.frameCount);
    for (const f of fixture.frames) expect(f.mfcc).toHaveLength(13);
  });

  it('whole-signal path: every frame, c1..c12 within 1e-5 of the reference (Validates: R6.1)', () => {
    const { fixture, pcm, expected } = setup();
    const frames = frameWholeSignal(pcm);
    expect(frames).toHaveLength(fixture.frameCount);
    const v = firstViolation(mfccs(frames), expected, TOLERANCE);
    if (v) throw new Error(describeViolation(v));
    expect(v).toBeNull();
  });

  it('streaming path in 128-sample blocks: every frame within 1e-5 of the reference (Validates: R6.1, R6.2)', () => {
    const { fixture, pcm, expected } = setup();
    const out: RawFrame[] = [];
    const framer = createStreamingFramer((f) => out.push(f));
    for (let pos = 0; pos < pcm.length; pos += 128) framer.push(pcm.slice(pos, Math.min(pcm.length, pos + 128)));
    expect(out).toHaveLength(fixture.frameCount);
    const v = firstViolation(mfccs(out), expected, TOLERANCE);
    if (v) throw new Error(describeViolation(v));
    expect(v).toBeNull();
  });

  // Feature: vocal-joystick, Property 16: Parity with the Spike_Reference
  it('property: any sampled frame index matches the reference within 1e-5 (Validates: R6.1)', () => {
    const { fixture, pcm, expected } = setup();
    const frames = frameWholeSignal(pcm);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: fixture.frameCount - 1 }), (i) => {
        const v = firstViolation([Array.from(frames[i].mfcc)], [expected[i]], TOLERANCE);
        if (v) throw new Error(describeViolation({ ...v, frame: i }));
        return true;
      }),
      { numRuns: 100, seed: 20261129 },
    );
  });
});

describe('parity comparator negative controls (Validates: R6.1 failure report)', () => {
  const reference = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    [0, -1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12],
  ];
  const clean = reference.map((r) => r.slice(1));

  it('accepts an exact match', () => {
    expect(firstViolation(clean, reference, TOLERANCE)).toBeNull();
  });

  it('accepts an error of 0.9e-5 and the exact tolerance boundary', () => {
    const near = clean.map((r) => r.slice());
    near[1][4] += 0.9e-5;
    expect(firstViolation(near, reference, TOLERANCE)).toBeNull();
    expect(firstViolation(clean, reference, 0)).toBeNull();
  });

  it('rejects an error of 2e-5 and names frame, coefficient and both values', () => {
    const bad = clean.map((r) => r.slice());
    bad[1][4] += 2e-5; // frame 1, c5
    const v = firstViolation(bad, reference, TOLERANCE);
    expect(v).not.toBeNull();
    expect(v?.frame).toBe(1);
    expect(v?.coefficient).toBe(5);
    expect(v?.actual).toBe(bad[1][4]);
    expect(v?.expected).toBe(reference[1][5]);
    const message = describeViolation(v as Violation);
    expect(message).toContain('frame 1');
    expect(message).toContain('c5');
    expect(message).toContain(String(bad[1][4]));
    expect(message).toContain(String(reference[1][5]));
  });

  it('rejects NaN (a NaN error never passes)', () => {
    const bad = clean.map((r) => r.slice());
    bad[0][0] = Number.NaN;
    expect(firstViolation(bad, reference, TOLERANCE)).not.toBeNull();
  });

  it('compares c1..c12, not c0: a wrong c0 alone is not a violation', () => {
    const shifted = reference.map((r) => [r[0] + 100, ...r.slice(1)]);
    expect(firstViolation(clean, shifted, TOLERANCE)).toBeNull();
  });
});
