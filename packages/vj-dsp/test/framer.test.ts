// Task 5.1 [test] - Framer: frame count model, partition invariance, streaming equals whole-signal.
// Property 1: Frame stream model and partition invariance.   Validates: R3.2
// Property 2: Streaming equals whole-signal.                  Validates: R6.2
// Interface: createStreamingFramer(onFrame, {originSample?}).push(pcm, queueMs?), frameWholeSignal(pcm),
//            expectedFrameCount(n) (packages/vj-dsp/src/framer.ts); RawFrame fields in src/types.ts.
// Boundary lengths 0/399/400 are generated explicitly (design.md Testing Strategy).

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { createStreamingFramer, expectedFrameCount, frameWholeSignal } from '../src/index.ts';
import type { RawFrame } from '../src/index.ts';

const FRAME_LENGTH = 400;
const HOP_LENGTH = 160;
const RUN = { numRuns: 100, seed: 20261129 } as const;

function modelCount(n: number): number {
  return n < FRAME_LENGTH ? 0 : Math.floor((n - FRAME_LENGTH) / HOP_LENGTH) + 1;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Voiced-like deterministic test signal: a 180 Hz tone plus seeded noise, never silent. */
function signal(n: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = 0.3 * Math.sin((2 * Math.PI * 180 * i) / 16000) + 0.1 * (rand() * 2 - 1);
  }
  return x;
}

function streamFrames(x: Float32Array, blocks: readonly number[], origin?: number): RawFrame[] {
  const out: RawFrame[] = [];
  const framer = createStreamingFramer((f) => out.push(f), origin === undefined ? undefined : { originSample: origin });
  let pos = 0;
  let b = 0;
  while (pos < x.length) {
    const size = blocks[b % blocks.length];
    b += 1;
    const end = Math.min(x.length, pos + size);
    framer.push(x.slice(pos, end));
    pos = end;
  }
  return out;
}

/** Largest absolute MFCC difference over aligned frames (Infinity when the frame counts differ). */
function maxMfccDiff(a: readonly RawFrame[], b: readonly RawFrame[]): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY;
  let max = 0;
  for (let i = 0; i < a.length; i++) {
    for (let k = 0; k < 12; k++) max = Math.max(max, Math.abs(a[i].mfcc[k] - b[i].mfcc[k]));
  }
  return max;
}

const lengthArb = fc.oneof(
  fc.constantFrom(0, 1, 399, 400, 401, 559, 560, 561, 719, 720, 721),
  fc.integer({ min: 0, max: 2500 }),
);
const blocksArb = fc.array(fc.integer({ min: 1, max: 700 }), { minLength: 1, maxLength: 12 });
const seedArb = fc.integer({ min: 1, max: 1_000_000 });

describe('Property 1: frame stream model and partition invariance (Validates: R3.2)', () => {
  // Feature: vocal-joystick, Property 1: Frame stream model and partition invariance
  it('property: floor((N-400)/160)+1 frames for N >= 400, none below, identical for every partition', () => {
    fc.assert(
      fc.property(lengthArb, blocksArb, seedArb, (n, blocks, seed) => {
        const x = signal(n, seed);
        const reference = streamFrames(x, [Math.max(n, 1)]);
        const partitioned = streamFrames(x, blocks);
        const oneByOne = n <= 900 ? streamFrames(x, [1]) : partitioned;
        expect(partitioned).toHaveLength(modelCount(n));
        expect(reference).toHaveLength(modelCount(n));
        partitioned.forEach((f, i) => {
          expect(f.index).toBe(i);
          expect(f.startSample).toBe(i * HOP_LENGTH);
          expect(f.endSampleExclusive).toBe(i * HOP_LENGTH + FRAME_LENGTH);
        });
        expect(partitioned).toEqual(reference);
        expect(oneByOne).toEqual(reference);
        return true;
      }),
      RUN,
    );
  });

  it.each([
    [0, 0],
    [1, 0],
    [399, 0],
    [400, 1],
    [559, 1],
    [560, 2],
    [720, 3],
  ])('boundary: %i samples give %i frames in 128-sample blocks and in one block', (n, frames) => {
    const x = signal(n, 7);
    expect(streamFrames(x, [128])).toHaveLength(frames);
    expect(streamFrames(x, [Math.max(n, 1)])).toHaveLength(frames);
    expect(frameWholeSignal(x)).toHaveLength(frames);
    expect(expectedFrameCount(n)).toBe(frames);
  });

  it('property: expectedFrameCount(n) is the documented model for every n', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 5_000_000 }), (n) => {
        expect(expectedFrameCount(n)).toBe(modelCount(n));
        return true;
      }),
      RUN,
    );
  });

  it('originSample shifts startSample/endSampleExclusive by the origin (RawFrame contract)', () => {
    const x = signal(1000, 3);
    const frames = streamFrames(x, [128], 48000);
    expect(frames).toHaveLength(modelCount(1000));
    frames.forEach((f, i) => {
      expect(f.index).toBe(i);
      expect(f.startSample).toBe(48000 + i * HOP_LENGTH);
      expect(f.endSampleExclusive).toBe(48000 + i * HOP_LENGTH + FRAME_LENGTH);
    });
  });

  it('queueMs defaults to 0 when push() gets no metadata', () => {
    const frames = streamFrames(signal(800, 5), [128]);
    expect(frames.length).toBeGreaterThan(0);
    for (const f of frames) expect(f.queueMs).toBe(0);
  });

  it('empty stream: frameWholeSignal returns no frames', () => {
    expect(frameWholeSignal(new Float32Array(0))).toEqual([]);
  });

  // Negative control: a framer that frames each block on its own is NOT partition-invariant. If this naive model
  // agreed with the spec, the property above could not detect a framer that drops samples at block edges.
  it('negative control: per-block framing disagrees with the stream model, so the property can fail', () => {
    const perBlock = (blocks: readonly number[]): number => blocks.reduce((sum, b) => sum + modelCount(b), 0);
    const blocks = [300, 500]; // N = 800 -> model 3 frames; per block 0 + 1
    expect(perBlock(blocks)).toBe(1);
    expect(modelCount(blocks.reduce((a, b) => a + b, 0))).toBe(3);
    expect(perBlock(blocks)).not.toBe(modelCount(800));
  });
});

describe('Property 2: streaming equals whole-signal (Validates: R6.2)', () => {
  // Feature: vocal-joystick, Property 2: Streaming equals whole-signal
  it('property: for any stream and partition the streaming MFCC_Vectors equal frameWholeSignal (<= 1e-9)', () => {
    fc.assert(
      fc.property(lengthArb, blocksArb, seedArb, (n, blocks, seed) => {
        const x = signal(n, seed);
        const streamed = streamFrames(x, blocks);
        const whole = frameWholeSignal(x);
        expect(streamed).toHaveLength(whole.length);
        expect(maxMfccDiff(streamed, whole)).toBeLessThanOrEqual(1e-9);
        for (let i = 0; i < whole.length; i++) {
          expect(streamed[i].index).toBe(whole[i].index);
          expect(Math.abs(streamed[i].energyDb - whole[i].energyDb)).toBeLessThanOrEqual(1e-9);
        }
        return true;
      }),
      RUN,
    );
  });

  it('whole-signal frames carry 12 finite coefficients (c1..c12, c0 dropped)', () => {
    const frames = frameWholeSignal(signal(2000, 11));
    expect(frames.length).toBe(modelCount(2000));
    for (const f of frames) {
      expect(f.mfcc).toHaveLength(12);
      for (const c of f.mfcc) expect(Number.isFinite(c)).toBe(true);
    }
  });

  // Negative control: the comparator used above must see a one-coefficient difference of 1e-6.
  it('negative control: maxMfccDiff detects a 1e-6 change in one coefficient', () => {
    const frames = frameWholeSignal(signal(800, 2));
    expect(frames.length).toBeGreaterThan(0);
    const same = frames.map((f) => ({ ...f }));
    expect(maxMfccDiff(frames, same)).toBe(0);
    const bent = frames.map((f, i) => (i === 0 ? { ...f, mfcc: f.mfcc.map((c, k) => (k === 3 ? c + 1e-6 : c)) as unknown as RawFrame['mfcc'] } : { ...f }));
    expect(maxMfccDiff(frames, bent)).toBeGreaterThan(1e-9);
  });
});
