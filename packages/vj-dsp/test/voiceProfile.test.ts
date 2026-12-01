// Test task v6-T2 [test] - Voice teaching DSP (packages/vj-dsp/src/voiceProfile.ts), synthetic MFCC sequences only.
// Validates: docs/build/v5/out-agyvoice.md "Voice Teaching (3 takes)" and "Only My Voice" design notes;
//   docs/INTERACTION-FROZEN.md (voice column: the taught words are the 9 core commands, optional);
//   tech.md (pure TS, no DOM; privacy: only numeric templates/profiles are kept).
// Properties:
//   VP1 template threshold: rejectThreshold = max(2.0, 1.5 x p95 of the takes' leave-one-out nearest distance);
//       with 3 takes p95 (nearest rank) is the largest of the three.
//   VP2 match: a fresh take of a taught word picks that word; a far input is rejected ("unknown-word").
//   VP3 margin: when the runner-up is closer than MARGIN_FACTOR (1.2) x best, the match is "ambiguous".
//   VP4 override: confidentOverride <=> distance <= 0.8 x threshold and runner-up >= 1.3 x distance.
//   VP5 speaker: own takes pass, a voice with a shifted spectrum fails, fewer than 2 frames build no profile.
// Interface (design source: out-agyvoice.md; code: packages/vj-dsp/src/voiceProfile.ts):
//   buildTaughtWordTemplate(command, rawTakes) -> TaughtWordTemplate | null
//   matchTaughtWords(input, templates) -> WordTemplateMatch
//   buildSpeakerProfile(voicedTakes) -> SpeakerProfile | null ; scoreSpeaker(profile, voicedFrames, margin = 1)
// Seeds: fast-check seed 42.

import * as fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import {
  CONSTANTS, buildSpeakerProfile, buildTaughtWordTemplate, dtwDistance, matchTaughtWords, meanSpeakerDistance,
  normalizeCepstralMean, percentileNearestRank, scoreSpeaker,
} from '../src/index.ts';
import type { Mfcc12, SpeakerProfile, TaughtWordTemplate } from '../src/index.ts';
import { mulberry32 } from './fixtures/words.ts';

vi.setConfig({ testTimeout: 60_000 });

const FC = { numRuns: 60, seed: 42 } as const;
const { MARGIN_FACTOR, D_REJECT_FACTOR, D_REJECT_PERCENTILE } = CONSTANTS.enroll;

type Seq = readonly Mfcc12[];
const frame = (v: readonly number[]): Mfcc12 => v as unknown as Mfcc12;

/** Deterministic standard-normal draws (Box-Muller) from a mulberry32 stream. */
function gaussian(rand: () => number): () => number {
  return () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rand()))) * Math.cos(2 * Math.PI * rand());
}

const WORD_COUNT = 4;
/** A word-like MFCC trajectory: each word has its own per-coefficient frequency and phase (amplitude 3). */
function wordBase(word: number, frames = 30): Seq {
  return Array.from({ length: frames }, (_, i) => frame(Array.from({ length: 12 }, (_, c) =>
    3 * Math.sin(2 * Math.PI * (i / frames) * (0.6 + ((c * (word + 2) + word) % 7) * 0.45) + c * 0.9 * (word + 1)))));
}

/** One take of `base`: per-frame noise of amplitude `amp` (uniform) plus a constant channel offset. */
function take(base: Seq, seed: number, amp = 0.15, offset = 0): Seq {
  const rand = mulberry32(seed);
  return base.map((f) => frame(f.map((v) => v + offset + amp * (2 * rand() - 1))));
}

const takesOf = (base: Seq, seeds: readonly number[], amp = 0.15): Seq[] => seeds.map((s) => take(base, s, amp));
const template = (command: string, base: Seq, seeds: readonly number[] = [1, 2, 3], amp = 0.15): TaughtWordTemplate => {
  const t = buildTaughtWordTemplate(command, takesOf(base, seeds, amp));
  if (t === null) throw new Error('template build failed');
  return t;
};

describe('buildTaughtWordTemplate (VP1)', () => {
  // Validates: out-agyvoice.md "reject thresholds are derived per command from the 3 takes (max(2.0, p95 * 1.5))".
  it('returns null for fewer than 2 usable takes', () => {
    expect(buildTaughtWordTemplate('place', [])).toBeNull();
    expect(buildTaughtWordTemplate('place', takesOf(wordBase(0), [1]))).toBeNull();
    expect(buildTaughtWordTemplate('place', [take(wordBase(0), 1), []])).toBeNull();
  });

  it('stores every take cepstral-mean normalised and keeps the command', () => {
    const t = template('place', wordBase(0));
    expect(t.command).toBe('place');
    expect(t.takes).toHaveLength(3);
    for (const tk of t.takes) {
      for (let c = 0; c < 12; c++) {
        const mean = tk.reduce((s, f) => s + f[c]!, 0) / tk.length;
        expect(Math.abs(mean)).toBeLessThan(1e-9);
      }
    }
  });

  it('threshold from 3 takes = max(2.0, 1.5 x largest leave-one-out nearest distance); intraDistance = median pair distance', () => {
    // Wide per-frame jitter (amp 2.5) so the data-driven branch of the max() is exercised, not the 2.0 floor.
    const raw = takesOf(wordBase(1), [11, 12, 13], 2.5);
    const t = buildTaughtWordTemplate('hold', raw)!;
    const n = raw.map((r) => normalizeCepstralMean(r)!);
    const d = (i: number, j: number) => dtwDistance(n[i]!, n[j]!);
    const nearest = [Math.min(d(0, 1), d(0, 2)), Math.min(d(1, 0), d(1, 2)), Math.min(d(2, 0), d(2, 1))];
    const p95 = percentileNearestRank(nearest, D_REJECT_PERCENTILE);
    expect(p95).toBe(Math.max(...nearest)); // nearest rank of 3 values at 0.95 is the maximum
    expect(t.rejectThreshold).toBeCloseTo(Math.max(2.0, p95 * D_REJECT_FACTOR), 9);
    expect(t.rejectThreshold).toBeGreaterThan(2.0);
    const pairs = [d(0, 1), d(0, 2), d(1, 2)].sort((a, b) => a - b);
    expect(t.intraDistance).toBeCloseTo(pairs[1]!, 9);
  });

  it('near-identical takes still get the 2.0 floor (never a near-zero threshold)', () => {
    const t = buildTaughtWordTemplate('release', takesOf(wordBase(2), [1, 2, 3], 0.001))!;
    expect(t.rejectThreshold).toBe(2.0);
    expect(t.intraDistance).toBeLessThan(0.05);
  });

  it('works with 2 takes and with 5 takes', () => {
    expect(buildTaughtWordTemplate('undo', takesOf(wordBase(0), [1, 2]))).not.toBeNull();
    const five = buildTaughtWordTemplate('undo', takesOf(wordBase(0), [1, 2, 3, 4, 5]))!;
    expect(five.takes).toHaveLength(5);
  });

  it('property: threshold >= 2.0, is finite, and no take is farther from its nearest sibling than threshold/1.5', () => {
    // Validates: VP1 over random takes (seeded).
    fc.assert(fc.property(
      fc.integer({ min: 0, max: WORD_COUNT - 1 }), fc.integer({ min: 1, max: 10_000 }), fc.double({ min: 0.01, max: 3, noNaN: true }),
      (word, seed, amp) => {
        const raw = takesOf(wordBase(word), [seed, seed + 1, seed + 2], amp);
        const t = buildTaughtWordTemplate('place', raw)!;
        expect(Number.isFinite(t.rejectThreshold)).toBe(true);
        expect(t.rejectThreshold).toBeGreaterThanOrEqual(2.0);
        const n = t.takes;
        for (let i = 0; i < n.length; i++) {
          const nearest = Math.min(...n.map((o, j) => (j === i ? Infinity : dtwDistance(n[i]!, o))));
          expect(nearest * D_REJECT_FACTOR).toBeLessThanOrEqual(t.rejectThreshold + 1e-9);
        }
      },
    ), FC);
  });
});

describe('matchTaughtWords (VP2, VP3, VP4)', () => {
  const words = [0, 1, 2].map((w) => wordBase(w));
  const names = ['place', 'hold', 'release'] as const;
  const templates = words.map((b, i) => template(names[i]!, b));

  it('picks the right taught word for a fresh take (channel offset must not matter)', () => {
    // Validates: VP2 and cepstral mean normalisation of the input (a constant offset is removed).
    for (let w = 0; w < 3; w++) {
      const r = matchTaughtWords(take(words[w]!, 500 + w, 0.15, 4.2), templates);
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.command).toBe(names[w]);
        expect(r.distance).toBeLessThanOrEqual(r.rejectThreshold);
        expect(r.secondBestDistance).toBeGreaterThanOrEqual(MARGIN_FACTOR * r.distance);
      }
    }
  });

  it('property: fresh takes of each taught word are matched to that word (seeded)', () => {
    // Validates: VP2.
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 }), fc.integer({ min: 100, max: 100_000 }), (w, seed) => {
      const r = matchTaughtWords(take(words[w]!, seed, 0.15), templates);
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.command).toBe(names[w]);
    }), FC);
  });

  it('rejects a word that was not taught (unknown-word, with the closest command named)', () => {
    // Validates: VP2 (far input is rejected rather than forced onto the nearest word).
    const r = matchTaughtWords(take(wordBase(3), 77, 0.15), templates);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('unknown-word');
      expect(r.closestCommand).not.toBeNull();
      expect(r.distance).toBeGreaterThan(r.rejectThreshold);
    }
  });

  it('rejects noise-like input far from every template', () => {
    const rand = mulberry32(5);
    const noise: Seq = Array.from({ length: 30 }, () => frame(Array.from({ length: 12 }, () => 12 * (rand() - 0.5))));
    const r = matchTaughtWords(noise, templates);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('unknown-word');
  });

  it('property: every result is self-consistent (ok => within threshold and margin; override => 0.8 / 1.3 rule)', () => {
    // Validates: VP3 and VP4 over random inputs, including garbage (seeded).
    fc.assert(fc.property(
      fc.integer({ min: 0, max: WORD_COUNT - 1 }), fc.integer({ min: 1, max: 100_000 }), fc.double({ min: 0, max: 6, noNaN: true }),
      (w, seed, amp) => {
        const r = matchTaughtWords(take(wordBase(w), seed, amp), templates);
        if (r.ok) {
          expect(r.distance).toBeLessThanOrEqual(r.rejectThreshold);
          expect(r.secondBestDistance).toBeGreaterThanOrEqual(MARGIN_FACTOR * r.distance);
          expect(r.confidentOverride).toBe(r.distance <= 0.8 * r.rejectThreshold && r.secondBestDistance >= 1.3 * r.distance);
        } else {
          if (r.reason === 'unknown-word') expect(r.distance).toBeGreaterThan(r.rejectThreshold);
          if (r.reason === 'ambiguous') {
            expect(r.distance).toBeLessThanOrEqual(r.rejectThreshold);
            expect(r.secondBestDistance).toBeLessThan(MARGIN_FACTOR * r.distance + 1e-12);
          }
        }
      },
    ), FC);
  });

  it('margin rule: two taught commands that sound alike make the match ambiguous, not a coin flip', () => {
    // Validates: VP3. "hold" and "release" are taught from the same sound (different takes), so the runner-up is
    // about as close as the best.
    const twins = [template('hold', words[0]!, [1, 2, 3]), template('release', words[0]!, [4, 5, 6])];
    const r = matchTaughtWords(take(words[0]!, 900), twins);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('ambiguous');
      expect(r.closestCommand === 'hold' || r.closestCommand === 'release').toBe(true);
      expect(r.secondBestDistance).toBeLessThan(MARGIN_FACTOR * r.distance);
    }
  });

  it('margin rule: identical templates (distance === runner-up) are ambiguous', () => {
    const a = template('hold', words[0]!);
    const b: TaughtWordTemplate = { ...a, command: 'release' };
    const r = matchTaughtWords(take(words[0]!, 901), [a, b]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('ambiguous');
  });

  it('a single template has no runner-up (Infinity) and is confident when well inside its threshold', () => {
    const only = [templates[0]!];
    const r = matchTaughtWords(take(words[0]!, 902), only);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.secondBestDistance).toBe(Infinity);
      expect(r.confidentOverride).toBe(true);
    }
  });

  it('VP4: between 0.8 x and 1.0 x of the threshold the match is ok but NOT a confident override', () => {
    // Validates: VP4 (ASR is overridden only above the margin). A stretched input is scanned until its distance lands in
    // (0.85, 0.98] of the threshold; the scan uses only the public matcher.
    const only = [template('hold', words[1]!, [1, 2, 3], 0.001)]; // threshold = 2.0 floor
    let found: ReturnType<typeof matchTaughtWords> | null = null;
    for (let delta = 0.05; delta <= 6 && found === null; delta += 0.05) {
      // Alternating +-delta on c1 keeps the mean at zero, so normalisation cannot remove it.
      const shifted: Seq = words[1]!.map((f, i) => frame(f.map((v, c) => (c === 0 ? v + (i % 2 === 0 ? delta : -delta) : v))));
      const r = matchTaughtWords(shifted, only);
      if (r.ok && r.distance >= 0.85 * r.rejectThreshold && r.distance <= 0.98 * r.rejectThreshold) found = r;
    }
    expect(found).not.toBeNull();
    if (found?.ok) expect(found.confidentOverride).toBe(false);
  });

  it('VP4: a runner-up between 1.2 x and 1.3 x the best distance is ok but not a confident override', () => {
    // Build the runner-up as the best template shifted by a constant-amplitude alternating pattern, scanned to land
    // in the [1.2, 1.3) band relative to the input's best distance.
    const best = template('hold', words[1]!, [1, 2, 3], 0.05);
    let band: ReturnType<typeof matchTaughtWords> | null = null;
    for (let delta = 0.02; delta <= 4 && band === null; delta += 0.02) {
      const alt = template('release', words[1]!.map((f, i) => frame(f.map((v, c) => (c === 0 ? v + (i % 2 === 0 ? delta : -delta) : v)))), [1, 2, 3], 0.05);
      const r = matchTaughtWords(take(words[1]!, 903, 0.05), [best, alt]);
      if (r.ok && r.secondBestDistance >= MARGIN_FACTOR * r.distance && r.secondBestDistance < 1.3 * r.distance) band = r;
    }
    expect(band).not.toBeNull();
    if (band?.ok) expect(band.confidentOverride).toBe(false);
  });

  it('empty templates or an empty input is "empty", never ok', () => {
    const none = matchTaughtWords(take(words[0]!, 1), []);
    expect(none).toMatchObject({ ok: false, reason: 'empty', closestCommand: null });
    const nothing = matchTaughtWords([], templates);
    expect(nothing).toMatchObject({ ok: false, reason: 'empty', closestCommand: null });
  });
});

// ---- speaker profile ----------------------------------------------------------------------------------

const SPEAKER_MEAN = [-8, 5, -3, 2.5, -1.5, 1, -0.5, 0.8, -0.6, 0.4, -0.3, 0.2];
const SPEAKER_SD = 1.2;

/** `frames` voiced MFCC frames of a speaker whose coefficient means are SPEAKER_MEAN + shift x SD. */
function voiced(seed: number, frames: number, shiftSd = 0): Seq {
  const g = gaussian(mulberry32(seed));
  return Array.from({ length: frames }, () => frame(SPEAKER_MEAN.map((m) => m + shiftSd * SPEAKER_SD + SPEAKER_SD * g())));
}
const teachingTakes = (seed = 1): Seq[] => [voiced(seed, 30), voiced(seed + 1, 30), voiced(seed + 2, 30)];
const profileOf = (takes: readonly Seq[]): SpeakerProfile => {
  const p = buildSpeakerProfile(takes);
  if (p === null) throw new Error('profile build failed');
  return p;
};

describe('buildSpeakerProfile (VP5)', () => {
  // Validates: out-agyvoice.md "diagonal-Gaussian profile (mean/variance of uncentered MFCC c1..c12 over voiced frames)".
  it('pools all frames: mean = pooled mean, variance >= pooled variance, counts recorded', () => {
    const takes = teachingTakes();
    const p = profileOf(takes);
    const all = takes.flat();
    expect(p.takeCount).toBe(3);
    expect(p.frameCount).toBe(90);
    for (let c = 0; c < 12; c++) {
      const mean = all.reduce((s, f) => s + f[c]!, 0) / all.length;
      const v = all.reduce((s, f) => s + (f[c]! - mean) ** 2, 0) / all.length;
      expect(p.mean[c]).toBeCloseTo(mean, 9);
      expect(p.variance[c]!).toBeGreaterThanOrEqual(v);
      expect(p.variance[c]!).toBeGreaterThan(0);
    }
    expect(p.threshold).toBeGreaterThanOrEqual(1.5);
  });

  it('builds nothing from fewer than 2 voiced frames in total (and ignores empty takes)', () => {
    expect(buildSpeakerProfile([])).toBeNull();
    expect(buildSpeakerProfile([[]])).toBeNull();
    expect(buildSpeakerProfile([voiced(1, 1)])).toBeNull();
    expect(buildSpeakerProfile([voiced(1, 1), []])).toBeNull();
    const two = buildSpeakerProfile([voiced(1, 1), voiced(2, 1)]);
    expect(two).not.toBeNull();
    expect(two!.takeCount).toBe(2);
  });

  it('a constant-frame teaching set does not give a zero variance (no divide by zero later)', () => {
    const flat: Seq = Array.from({ length: 20 }, () => frame(SPEAKER_MEAN));
    const p = profileOf([flat, flat]);
    expect(p.variance.every((v) => v > 0)).toBe(true);
    expect(scoreSpeaker(p, flat).accepted).toBe(true);
  });
});

describe('scoreSpeaker (VP5)', () => {
  // Validates: out-agyvoice.md "Only My Voice" - own takes pass; a different spectrum is gated.
  it('the teaching takes themselves pass', () => {
    const takes = teachingTakes();
    const p = profileOf(takes);
    for (const t of takes) expect(scoreSpeaker(p, t).accepted).toBe(true);
  });

  it('property: fresh takes from the same voice pass; a voice shifted by 3..6 SD per coefficient fails (seeded)', () => {
    // Validates: VP5. Distance of the shifted voice is about 1 + shift^2 (>= 10), the threshold is a small multiple of 1.
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 50_000 }), fc.integer({ min: 12, max: 60 }), fc.double({ min: 3, max: 6, noNaN: true }),
      (seed, frames, shift) => {
        const p = profileOf(teachingTakes(seed));
        const own = scoreSpeaker(p, voiced(seed + 1000, frames));
        expect(own.accepted).toBe(true);
        for (const sign of [1, -1]) {
          const other = scoreSpeaker(p, voiced(seed + 2000, frames, sign * shift));
          expect(other.accepted).toBe(false);
          expect(other.distance).toBeGreaterThan(own.distance);
        }
      },
    ), FC);
  });

  it('a spectral tilt (coefficients shifted in a slope, not a constant) also fails', () => {
    const p = profileOf(teachingTakes());
    const g = gaussian(mulberry32(31));
    const tilted: Seq = Array.from({ length: 30 }, () => frame(SPEAKER_MEAN.map((m, c) => m + (c % 2 === 0 ? 1 : -1) * 4 * SPEAKER_SD + SPEAKER_SD * g())));
    expect(scoreSpeaker(p, tilted).accepted).toBe(false);
  });

  it('threshold is profile.threshold x margin; a bad margin (0, negative, NaN, Infinity?) falls back to 1', () => {
    const p = profileOf(teachingTakes());
    const t = voiced(7, 30);
    expect(scoreSpeaker(p, t, 1.8).threshold).toBeCloseTo(p.threshold * 1.8, 12);
    expect(scoreSpeaker(p, t, 0.6).threshold).toBeCloseTo(p.threshold * 0.6, 12);
    for (const bad of [0, -1, Number.NaN]) expect(scoreSpeaker(p, t, bad).threshold).toBe(p.threshold);
    expect(scoreSpeaker(p, t, 1).distance).toBe(scoreSpeaker(p, t, 1.8).distance);
  });

  it('property: acceptance is monotone in the margin (a larger margin never rejects what a smaller one accepted)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 50_000 }), fc.double({ min: 0, max: 4, noNaN: true }),
      fc.double({ min: 0.6, max: 1.8, noNaN: true }), fc.double({ min: 0.6, max: 1.8, noNaN: true }),
      (seed, shift, m1, m2) => {
        const p = profileOf(teachingTakes());
        const t = voiced(seed, 25, shift);
        const [lo, hi] = m1 <= m2 ? [m1, m2] : [m2, m1];
        if (scoreSpeaker(p, t, lo).accepted) expect(scoreSpeaker(p, t, hi).accepted).toBe(true);
      },
    ), FC);
  });

  it('a mild shift is rejected at the default margin but accepted at 1.8 x (the slider does something)', () => {
    const p = profileOf(teachingTakes());
    let found = false;
    for (let shift = 0.2; shift <= 4 && !found; shift += 0.05) {
      const t = voiced(55, 60, shift);
      const d = meanSpeakerDistance(p.mean, p.variance, t);
      if (d > p.threshold * 1.05 && d < p.threshold * 1.75) {
        found = true;
        expect(scoreSpeaker(p, t, 1).accepted).toBe(false);
        expect(scoreSpeaker(p, t, 1.8).accepted).toBe(true);
        expect(scoreSpeaker(p, t, 0.6).accepted).toBe(false);
      }
    }
    expect(found).toBe(true);
  });

  it('no voiced frames: distance is Infinity and not accepted at this layer (the caller must skip the check, see spokenGate)', () => {
    const p = profileOf(teachingTakes());
    const r = scoreSpeaker(p, []);
    expect(r.distance).toBe(Infinity);
    expect(r.accepted).toBe(false);
  });
});
