// Task 7.2 [test] - runtime pipeline: no Profile means no events, one reading per hop, silence gives nothing, no egress.
// Validates: R1.14 (no valid Profile: no command source, no decision), R3.4/R3.6 (every hop is read once, in order, whatever the
//            block partition), R4.9 (digital silence and room ambient give zero events), R4.11 (readings flow independent of
//            acceptance), R14.5, and the privacy rule (no fetch/XHR/WebSocket/beacon from the pipeline). Properties 24 (lock part),
//            28 (design.md). Property 36 is covered in frameSource/cameraSource tests.
//
// ASSUMED INTERFACE: see join.test.ts (createRuntimePipeline(clock, sinks) with setProfile, setContext, pushAudio, pushFace,
// tick; sinks decision/pointer/reading). Expected-failing until 6.3 lands.

import * as fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS, expectedFrameCount } from '@vj/dsp';
import type { Decision } from '@vj/fusion';
import type { AudioBlock, FaceFrame, LayoutSnapshot, Profile } from '../../src/model/index.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const SR = CONSTANTS.dsp.SAMPLE_RATE_HZ;
const ms = (n: number): MonoMs => n as MonoMs;

const LAYOUT: LayoutSnapshot = {
  revision: 1,
  bounds: { width: 1366, height: 768 },
  targets: [{ id: 'canvas', rect: { x: 0, y: 0, width: 1366, height: 768 } }],
  blockers: [],
  canvas: { x: 0, y: 0, width: 1366, height: 768 },
  previewSnap: null,
};

/** A structurally valid Profile; zero events must not depend on how good the model is. */
const PROFILE: Profile = {
  schemaVersion: 2,
  classes: [{ command: 'PLACE', label: 'ah' }, { command: 'CLUTCH', label: 'ee' }, { command: 'CANCEL', label: 'oo' }],
  model: {
    means: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]],
    variance: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  d2P95: [10, 10, 10],
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: -79,
  lowSeparabilityFlag: false,
  neutralPose: { yawDeg: 0, pitchDeg: 0 },
  mouthBaseline: { jawOpen: 0, mouthStretch: 0, mouthPucker: 0 },
  comfortableAmplitude: { jawOpen: 0.5, mouthStretch: 0.5, mouthPucker: 0.5 },
};

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function noise(n: number, amplitude: number, seed: number): Float32Array {
  const next = lcg(seed);
  return Float32Array.from({ length: n }, () => Math.fround((next() - 0.5) * 2 * amplitude));
}

/** Voiced-looking bursts: a 140 Hz harmonic stack at -20 dBFS peak. */
function withVoicedBursts(pcm: Float32Array, bursts: readonly { startMs: number; durMs: number }[]): Float32Array {
  const out = Float32Array.from(pcm);
  for (const b of bursts) {
    const at = Math.round((b.startMs * SR) / 1000);
    const n = Math.round((b.durMs * SR) / 1000);
    for (let i = 0; i < n && at + i < out.length; i += 1) {
      let v = 0;
      for (let h = 1; h <= 12; h += 1) v += Math.sin((2 * Math.PI * 140 * h * i) / SR) / h;
      out[at + i] += Math.fround(0.05 * v);
    }
  }
  return out;
}

interface Capture { readonly decisions: Decision[]; readonly readings: { frameIndex: number }[] }

function feed(pcm: Float32Array, partition: readonly number[], options: { profile: Profile | null; jawBursts?: number[] }): Capture {
  const decisions: Decision[] = [];
  const readings: { frameIndex: number }[] = [];
  let nowMs = 0;
  const pipeline = createRuntimePipeline(
    { now: () => ms(nowMs), timeOfSample: (k: number) => ms((1000 * k) / SR) },
    { decision: (d: Decision) => decisions.push(d), pointer: () => undefined, reading: (r: { frameIndex: number }) => readings.push(r) },
  );
  pipeline.setProfile(options.profile);
  pipeline.setContext(1, ms(0), LAYOUT);
  let first = 0;
  let nextFace = 0;
  for (let p = 0; first < pcm.length; p += 1) {
    const size = Math.min(partition[p % partition.length], pcm.length - first);
    const end = ((first + size) * 1000) / SR;
    nowMs = end + 5;
    const block: AudioBlock = { generation: 1, firstSample: first, pcm: pcm.slice(first, first + size), receivedMs: ms(nowMs) };
    pipeline.pushAudio(block);
    for (; nextFace <= end; nextFace += 33) {
      const near = (options.jawBursts ?? []).some((t) => nextFace >= t - 30 && nextFace <= t + 250);
      const frame: FaceFrame = {
        generation: 1,
        sample: { tMs: ms(nextFace), yawDeg: 0, pitchDeg: 0, jawOpen: near ? 0.5 : 0, mouthStretch: 0, mouthPucker: 0, faceFound: true },
        receivedMs: ms(nextFace + 5),
        timeSource: 'capture',
      };
      pipeline.pushFace(frame);
    }
    pipeline.tick(ms(nowMs));
    first += size;
  }
  return { decisions, readings };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('no valid Profile (R1.14, Property 24 lock)', () => {
  // Feature: vocal-joystick, Property 24: Input_Mode exclusivity and calibration lock
  it('voiced bursts with matching jaw motion produce zero decisions, while hop readings still flow', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ gapMs: fc.integer({ min: 400, max: 900 }), durMs: fc.integer({ min: 100, max: 500 }) }), { minLength: 1, maxLength: 3 }),
        (specs) => {
          let at = 600;
          const bursts = specs.map((s) => { const b = { startMs: at, durMs: s.durMs }; at += s.durMs + s.gapMs; return b; });
          const pcm = withVoicedBursts(noise(Math.round(((at + 400) * SR) / 1000), 2e-4, 5), bursts);
          const { decisions, readings } = feed(pcm, [160], { profile: null, jawBursts: bursts.map((b) => b.startMs) });
          expect(decisions).toHaveLength(0);
          expect(readings.length).toBe(expectedFrameCount(pcm.length)); // control: the pipeline was running
        },
      ),
      RUNS,
    );
  });

  it('control: the same scene with a Profile is not silent about hops (readings equal), so the zero above is the lock', () => {
    const pcm = withVoicedBursts(noise(SR * 2, 2e-4, 5), [{ startMs: 600, durMs: 250 }]);
    const withProfile = feed(pcm, [160], { profile: PROFILE, jawBursts: [600] });
    const without = feed(pcm, [160], { profile: null, jawBursts: [600] });
    expect(withProfile.readings.length).toBe(without.readings.length);
  });
});

describe('one reading per hop, in order, for any block partition (R3.2, R4.11)', () => {
  it('readings count equals expectedFrameCount(N) with indices 0..n-1', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.constantFrom(0, 1, 399, 400, 401, 559, 560, 561), fc.integer({ min: 0, max: 4000 })),
        fc.array(fc.integer({ min: 1, max: 700 }), { minLength: 1, maxLength: 6 }),
        (length, partition) => {
          const pcm = noise(length, 1e-3, 3);
          const { readings } = feed(pcm, partition, { profile: PROFILE });
          expect(readings.map((r) => r.frameIndex)).toEqual(Array.from({ length: expectedFrameCount(length) }, (_, i) => i));
        },
      ),
      RUNS,
    );
  });
});

describe('silence and ambient give zero events (R4.9)', () => {
  it('digital silence', () => {
    const { decisions } = feed(new Float32Array(SR * 3), [160], { profile: PROFILE, jawBursts: [1000, 2000] });
    expect(decisions).toHaveLength(0);
  });

  it('broadband room noise up to -40 dBFS peak, with the jaw moving', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 0.01, noNaN: true }), fc.integer({ min: 1, max: 1000 }), (amplitude, seed) => {
        const { decisions } = feed(noise(SR * 3, amplitude, seed), [160], { profile: PROFILE, jawBursts: [800, 1600, 2400] });
        expect(decisions).toHaveLength(0);
      }),
      RUNS,
    );
  });

  it('negative control: a voiced burst in the same setup is not silent', () => {
    const pcm = withVoicedBursts(noise(SR * 3, 2e-4, 9), [{ startMs: 1000, durMs: 250 }]);
    const { decisions } = feed(pcm, [160], { profile: PROFILE, jawBursts: [1000] });
    expect(decisions.length).toBeGreaterThanOrEqual(1);
  });
});

describe('privacy: the pipeline makes no network call (R16, privacy.md)', () => {
  it('fetch, XMLHttpRequest, WebSocket and sendBeacon are never used while processing audio and video', () => {
    const fetchSpy = vi.fn();
    const xhr = vi.fn();
    const ws = vi.fn();
    const beacon = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('XMLHttpRequest', xhr);
    vi.stubGlobal('WebSocket', ws);
    vi.stubGlobal('navigator', { sendBeacon: beacon });
    const pcm = withVoicedBursts(noise(SR * 2, 2e-4, 5), [{ startMs: 600, durMs: 250 }]);
    feed(pcm, [160], { profile: PROFILE, jawBursts: [600] });
    for (const spy of [fetchSpy, xhr, ws, beacon]) expect(spy).not.toHaveBeenCalled();
  });
});
