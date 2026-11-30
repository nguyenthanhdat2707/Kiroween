// Task 5.1 [test] - Frame energy, YIN voicing, spectral flatness (inputs of the voice gate and burst screen).
// Validates: R4.1 (one Frame_Energy on raw PCM, RMS in dBFS, before pre-emphasis), R3.2/R3.3 signal path,
//            Voicing_Score (1 - CMND, lags 40-200, 0 when no local minimum), Spectral_Flatness (geometric/arithmetic
//            mean of power over 250-3500 Hz = FFT bins 8..112 at 16 kHz / 512).
// Interface: frameEnergyDb(raw), yinVoicing(window640), spectralFlatness(power512) (src/energy.ts, src/voicing.ts).
// Assumption (documented): spectralFlatness takes the one-sided power spectrum (257 bins, DC..Nyquist) and uses bins
// 8..112 inclusive, as in design.md ("FFT bins 8-112"); the spike's fftPow also returns 257 bins.

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { frameEnergyDb, spectralFlatness, yinVoicing } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const SR = 16000;

function sine(n: number, hz: number, amp: number, phase = 0): Float32Array {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = amp * Math.sin((2 * Math.PI * hz * i) / SR + phase);
  return x;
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

function noise(n: number, amp: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = amp * (rand() * 2 - 1);
  return x;
}

describe('Frame_Energy (Validates: R4.1)', () => {
  it('a full-scale +/-1 square wave is 0 dBFS', () => {
    const x = new Float32Array(400);
    for (let i = 0; i < x.length; i++) x[i] = i % 2 === 0 ? 1 : -1;
    expect(frameEnergyDb(x)).toBeCloseTo(0, 9);
  });

  it('a constant 0.5 is -6.0206 dBFS: the level is read before pre-emphasis (pre-emphasis would remove the DC)', () => {
    const x = new Float32Array(400).fill(0.5);
    expect(frameEnergyDb(x)).toBeCloseTo(20 * Math.log10(0.5), 6);
  });

  it('property: a whole-cycle sine of amplitude A is 20*log10(A/sqrt(2)) dBFS', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.001, max: 1, noNaN: true }), fc.constantFrom(160, 200, 400, 800), (amp, hz) => {
        // 400 samples at 160/200/400/800 Hz hold 4/5/10/20 whole cycles.
        const got = frameEnergyDb(sine(400, hz, amp));
        expect(Math.abs(got - 20 * Math.log10(amp / Math.SQRT2))).toBeLessThan(1e-3);
        return true;
      }),
      RUN,
    );
  });

  it('property: doubling the amplitude adds 6.0206 dB', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.001, max: 0.5, noNaN: true }), (amp) => {
        const lo = frameEnergyDb(sine(400, 200, amp));
        const hi = frameEnergyDb(sine(400, 200, 2 * amp));
        expect(Math.abs(hi - lo - 20 * Math.log10(2))).toBeLessThan(1e-3);
        return true;
      }),
      RUN,
    );
  });

  it('negative control: the expected level of a 0.1 sine differs from that of a 0.2 sine by more than the tolerance', () => {
    expect(Math.abs(20 * Math.log10(0.1 / Math.SQRT2) - 20 * Math.log10(0.2 / Math.SQRT2))).toBeGreaterThan(1e-3);
  });
});

describe('yinVoicing (Validates: Voicing_Score definition, R4.3)', () => {
  it('property: a periodic tone with a period inside lags 40-200 scores above Yin_Open_Score 0.82', () => {
    fc.assert(
      fc.property(fc.double({ min: 100, max: 350, noNaN: true }), fc.double({ min: 0.05, max: 0.9, noNaN: true }), (f0, amp) => {
        const w = sine(640, f0, amp);
        // add a second harmonic so the window is voiced-like, not a pure tone
        for (let i = 0; i < w.length; i++) w[i] += 0.3 * amp * Math.sin((2 * Math.PI * 2 * f0 * i) / SR);
        expect(yinVoicing(w)).toBeGreaterThan(0.82);
        return true;
      }),
      RUN,
    );
  });

  it('white noise scores below Yin_Hold_Score 0.72 for 50 seeds', () => {
    for (let seed = 1; seed <= 50; seed++) {
      expect(yinVoicing(noise(640, 0.3, seed))).toBeLessThan(0.72);
    }
  });

  it('property: the score is finite and lies in [0, 1] for any window, including a silent one', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), fc.double({ min: 0, max: 1, noNaN: true }), (seed, amp) => {
        const s = yinVoicing(noise(640, amp, seed));
        expect(Number.isFinite(s)).toBe(true);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(1);
        return true;
      }),
      RUN,
    );
    const silent = yinVoicing(new Float32Array(640));
    expect(Number.isFinite(silent)).toBe(true);
    expect(silent).toBeGreaterThanOrEqual(0);
    expect(silent).toBeLessThanOrEqual(1);
  });

  it('is deterministic: the same window gives the same score', () => {
    const w = noise(640, 0.2, 99);
    expect(yinVoicing(w)).toBe(yinVoicing(w));
  });

  it('negative control: tone and noise are separated by the gate thresholds, so a stuck-at-constant scorer would fail one of them', () => {
    const tone = yinVoicing(sine(640, 150, 0.4));
    const hiss = yinVoicing(noise(640, 0.3, 4));
    expect(tone).toBeGreaterThan(0.82);
    expect(hiss).toBeLessThan(0.72);
  });
});

describe('spectralFlatness (Validates: Spectral_Flatness definition, R4.5)', () => {
  const BINS = 257;
  const LO = 8;
  const HI = 112; // inclusive: 250-3500 Hz at 31.25 Hz per bin

  function oracle(p: Float32Array): number {
    let logSum = 0;
    let sum = 0;
    let n = 0;
    for (let k = LO; k <= HI; k++) {
      logSum += Math.log(p[k]);
      sum += p[k];
      n += 1;
    }
    return Math.exp(logSum / n) / (sum / n);
  }

  function flat(value: number): Float32Array {
    return new Float32Array(BINS).fill(value);
  }

  it('a flat spectrum has flatness 1', () => {
    expect(spectralFlatness(flat(3.5))).toBeCloseTo(1, 6);
  });

  it('only bins 8..112 count: wild values outside the band do not change a flat band', () => {
    const p = flat(2);
    for (let k = 0; k < LO; k++) p[k] = 1e6;
    for (let k = HI + 1; k < BINS; k++) p[k] = 1e-6;
    expect(spectralFlatness(p)).toBeCloseTo(1, 6);
  });

  it('a single dominant peak gives a tonal (low) flatness', () => {
    const p = flat(1e-3);
    p[40] = 1e3;
    expect(spectralFlatness(p)).toBeLessThan(0.1);
  });

  it('property: equals geometric/arithmetic mean over bins 8..112 within 1e-5, lies in (0,1], is scale invariant', () => {
    const powerArb = fc.array(fc.double({ min: 0.01, max: 1000, noNaN: true }), { minLength: BINS, maxLength: BINS });
    fc.assert(
      fc.property(powerArb, fc.double({ min: 0.1, max: 10, noNaN: true }), (values, scale) => {
        const p = Float32Array.from(values);
        const got = spectralFlatness(p);
        const want = oracle(p);
        expect(Math.abs(got - want)).toBeLessThan(1e-5);
        expect(got).toBeGreaterThan(0);
        expect(got).toBeLessThanOrEqual(1 + 1e-9);
        const scaled = spectralFlatness(Float32Array.from(values.map((v) => v * scale)));
        expect(Math.abs(scaled - got)).toBeLessThan(1e-4);
        return true;
      }),
      RUN,
    );
  });

  it('negative control: the oracle separates a flat band from a peaked band', () => {
    const peaked = flat(1e-3);
    peaked[40] = 1e3;
    expect(oracle(flat(2))).toBeCloseTo(1, 9);
    expect(oracle(peaked)).toBeLessThan(0.1);
  });
});
