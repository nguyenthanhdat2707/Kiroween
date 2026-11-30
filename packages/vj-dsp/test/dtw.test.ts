// Sub-task 21.4 [test] - DTW over MFCC c1..c12 (docs/spec-debate/DESIGN-sound-enrollment.md, "Mechanism" step 3).
// Validates: sound-enrollment design - length-normalised DTW, Sakoe-Chiba band 20 %, per-take cepstral mean normalisation.
// Property E1: DTW identity and non-negativity.   Property E2: DTW symmetry.
// Property E3: band limits the warp.              Property E4: order sensitivity and tempo tolerance.
// Property E5: cepstral mean normalisation removes a constant channel offset.
// Interface (packages/vj-dsp/src/dtw.ts): normalizeCepstralMean(take) -> MfccSequence | null (null for an empty take);
//   dtwDistance(a, b) -> number on already-normalised takes; Infinity when either is empty. The band is DTW_BAND (0.2) of
//   the shorter sequence length and is not a parameter. Word-like inputs come from test/fixtures/words.ts.

import { describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, dtwDistance, normalizeCepstralMean } from '../src/index.ts';
import type { Mfcc12 } from '../src/index.ts';
import { CHON, KHOA, LIM, mulberry32, takesOf, withChannelOffset, wordMfccs } from './fixtures/words.ts';
import { normalized } from './fixtures/templates.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
// Word synthesis (about 50 ms per take) dominates run time; allow for a loaded machine.
vi.setConfig({ testTimeout: 60000 });
const WORDS = [CHON, KHOA, LIM] as const;
// Small seed domain: each (word, seed) take is synthesised once and cached (synthesis dominates run time).
const SEED = fc.integer({ min: 1, max: 12 });

const wordTake = (wordIndex: number, seed: number) => normalized(wordMfccs(WORDS[wordIndex], seed));

/** Sequence of n frames, all zero except a Gaussian pulse (one coefficient) centred at `centre`. */
function pulse(n: number, centre: number, width = 2): readonly Mfcc12[] {
  return Array.from({ length: n }, (_, i) => {
    const f = new Array<number>(12).fill(0);
    f[0] = 10 * Math.exp(-0.5 * ((i - centre) / width) ** 2);
    f[1] = -5 * Math.exp(-0.5 * ((i - centre) / width) ** 2);
    return f as unknown as Mfcc12;
  });
}

describe('Property E1: identity and non-negativity (Validates: design "Mechanism" 3)', () => {
  // Feature: sound-enrollment, Property E1: DTW identity
  it('property: d(x, x) = 0 and d(x, y) >= 0 and finite for non-empty takes', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), SEED, fc.integer({ min: 0, max: 2 }), SEED, (w1, s1, w2, s2) => {
        const x = wordTake(w1, s1);
        const y = wordTake(w2, s2);
        expect(dtwDistance(x, x)).toBe(0);
        const d = dtwDistance(x, y);
        expect(Number.isFinite(d)).toBe(true);
        expect(d).toBeGreaterThanOrEqual(0);
        return true;
      }),
      RUN,
    );
  });

  it('negative control: two different words are not at distance zero', () => {
    expect(dtwDistance(wordTake(0, 1), wordTake(1, 1))).toBeGreaterThan(1);
  });

  it('an empty take has no distance (Infinity), never NaN or 0', () => {
    expect(dtwDistance([], wordTake(0, 1))).toBe(Infinity);
    expect(dtwDistance(wordTake(0, 1), [])).toBe(Infinity);
    expect(dtwDistance([], [])).toBe(Infinity);
  });
});

describe('Property E2: symmetry (Validates: design "Mechanism" 3)', () => {
  // Feature: sound-enrollment, Property E2: DTW symmetry
  it('property: d(a, b) = d(b, a) within 1e-9, including takes of different lengths', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), SEED, fc.integer({ min: 0, max: 2 }), SEED, (w1, s1, w2, s2) => {
        const a = wordTake(w1, s1);
        const b = wordTake(w2, s2);
        expect(Math.abs(dtwDistance(a, b) - dtwDistance(b, a))).toBeLessThan(1e-9);
        return true;
      }),
      RUN,
    );
  });

  it('property: symmetry also holds for arbitrary random sequences of unequal length', () => {
    const frame = fc.array(fc.double({ min: -20, max: 20, noNaN: true }).map((v) => v + 0), { minLength: 12, maxLength: 12 }).map((f) => f as unknown as Mfcc12);
    const seq = fc.array(frame, { minLength: 3, maxLength: 40 });
    fc.assert(
      fc.property(seq, seq, (a, b) => {
        const na = normalizeCepstralMean(a);
        const nb = normalizeCepstralMean(b);
        expect(na).not.toBeNull();
        expect(nb).not.toBeNull();
        if (na === null || nb === null) return true;
        expect(Math.abs(dtwDistance(na, nb) - dtwDistance(nb, na))).toBeLessThan(1e-9);
        return true;
      }),
      RUN,
    );
  });
});

describe('Property E3: Sakoe-Chiba band (Validates: design "Mechanism" 3, DTW_BAND 0.2)', () => {
  // Feature: sound-enrollment, Property E3: band limits the warp
  const N = 50;

  it('the band constant is the owner-approved 20 %', () => {
    expect(CONSTANTS.enroll.DTW_BAND).toBe(0.2);
  });

  it('a shift inside the band (4 % of the length) is absorbed by the warp: distance stays near zero', () => {
    const d = dtwDistance(pulse(N, 20), pulse(N, 22));
    expect(d).toBeLessThan(0.5);
  });

  it('a shift far outside the band (80 % of the length) cannot be warped away: distance is large', () => {
    const inside = dtwDistance(pulse(N, 5), pulse(N, 7));
    const outside = dtwDistance(pulse(N, 5), pulse(N, 45));
    expect(outside).toBeGreaterThan(5 * Math.max(inside, 0.05));
    expect(outside).toBeGreaterThan(1);
  });

  it('property: distance grows (weakly) once the shift leaves the band', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 }), (extra) => {
        const bandFrames = Math.floor(CONSTANTS.enroll.DTW_BAND * (N - 1));
        const small = dtwDistance(pulse(N, 10), pulse(N, 10 + 1));
        const large = dtwDistance(pulse(N, 10), pulse(N, 10 + bandFrames * 2 + 8 + extra));
        expect(large).toBeGreaterThanOrEqual(small - 1e-9);
        return true;
      }),
      RUN,
    );
  });
});

describe('Property E4: order sensitivity and tempo tolerance (Validates: design "Why a new matcher")', () => {
  // Feature: sound-enrollment, Property E4: order matters, tempo does not
  it('property: a time-reversed take of the same word is far from the word (the order of sounds is kept)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), SEED, SEED, (w, s1, s2) => {
        const reference = wordTake(w, s1);
        const same = dtwDistance(reference, wordTake(w, s2 + 100));
        const reversed = dtwDistance(reference, normalized([...wordMfccs(WORDS[w], s2 + 100)].reverse()));
        expect(reversed).toBeGreaterThan(1.5 * same);
        return true;
      }),
      RUN,
    );
  });

  it('property: the same word spoken 20 % slower or faster is closer than any other word', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), SEED, fc.constantFrom(0.8, 1.2), (w, seed, rate) => {
        const reference = wordTake(w, seed);
        const base = wordMfccs(WORDS[w], seed + 200);
        const stretched = Array.from({ length: Math.round(base.length * rate) }, (_, i) => base[Math.min(base.length - 1, Math.floor(i / rate))]);
        const sameWord = dtwDistance(reference, normalized(stretched));
        for (let o = 0; o < WORDS.length; o++) {
          if (o === w) continue;
          expect(sameWord).toBeLessThan(dtwDistance(reference, wordTake(o, seed + 200)));
        }
        return true;
      }),
      RUN,
    );
  });
});

describe('Property E5: per-take cepstral mean normalisation (Validates: design "Mechanism" 3)', () => {
  // Feature: sound-enrollment, Property E5: CMN
  it('returns null for an empty take', () => {
    expect(normalizeCepstralMean([])).toBeNull();
  });

  it('property: each coefficient has zero mean over the take, and the input is not mutated', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), SEED, (w, seed) => {
        const raw = wordMfccs(WORDS[w], seed);
        const snapshot = JSON.stringify(raw);
        const n = normalizeCepstralMean(raw);
        expect(n).not.toBeNull();
        if (n === null) return true;
        expect(n.length).toBe(raw.length);
        for (let c = 0; c < 12; c++) {
          const mean = n.reduce((s, f) => s + f[c], 0) / n.length;
          expect(Math.abs(mean)).toBeLessThan(1e-9);
        }
        expect(JSON.stringify(raw)).toBe(snapshot);
        return true;
      }),
      RUN,
    );
  });

  it('property: a constant per-coefficient offset (another microphone or room) changes nothing after normalisation', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), SEED, fc.double({ min: -8, max: 8, noNaN: true }), (w, seed, offset) => {
        const raw = wordMfccs(WORDS[w], seed);
        const a = normalizeCepstralMean(raw);
        const b = normalizeCepstralMean(withChannelOffset(raw, offset));
        expect(a).not.toBeNull();
        expect(b).not.toBeNull();
        if (a === null || b === null) return true;
        expect(dtwDistance(a, b)).toBeLessThan(1e-6);
        return true;
      }),
      RUN,
    );
  });

  it('negative control: without normalisation the same offset does move the distance', () => {
    const raw = takesOf(CHON, 1, 7)[0];
    expect(dtwDistance(raw, withChannelOffset(raw, 5))).toBeGreaterThan(1);
  });

  it('is deterministic: the same inputs give the same distance on repeated calls', () => {
    const rand = mulberry32(20261129);
    const a = wordTake(0, 1 + Math.floor(rand() * 100));
    const b = wordTake(1, 1 + Math.floor(rand() * 100));
    expect(dtwDistance(a, b)).toBe(dtwDistance(a, b));
  });
});
