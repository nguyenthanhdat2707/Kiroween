// v6-T5 [test] - eye sides: DEFAULT_EYE_SWAP, resolveEyeProfile, normaliseEyes(swapWithoutProfile).
// Validates: docs/INTERACTION-FROZEN.md "Eye sides" row (owner 2026-12-01: left and right were reversed): MediaPipe's
//            "left" eye is the user's right on an unmirrored webcam, so channels are swapped by default unless the eye
//            check MEASURED the side (profile.swapMeasured); the band button "Đổi mắt T/P" flips the result manually
//            (`flip`), and ranges and wink flags follow the user's own eyes when the runtime swap differs from the stored one.
// Interface source: packages/vj-vision/src/eyes.ts (DEFAULT_EYE_SWAP, resolveEyeProfile, normaliseEyes, EyeProfile).
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { DEFAULT_EYE_SWAP, normaliseEyes, resolveEyeProfile, type EyeProfile } from '../src/eyes.ts';

const FC = { numRuns: 100, seed: 42 } as const;

const L = { open: 0.1, closed: 0.9 } as const;
const R = { open: 0.2, closed: 0.6 } as const;
const base: EyeProfile = { left: L, right: R, winkLeft: true, winkRight: false, longClose: true };

describe('DEFAULT_EYE_SWAP', () => {
  // Validates: Eye sides row: swapped by default.
  it('is true: MediaPipe eyeBlinkLeft is the user\'s right eye without a measurement', () => {
    expect(DEFAULT_EYE_SWAP).toBe(true);
  });
});

describe('resolveEyeProfile', () => {
  // Validates: Eye sides row: measured swap wins over the default; the manual flip is XOR-ed on top.
  it('without a profile: the runtime swap is the default, flipped by the manual setting', () => {
    expect(resolveEyeProfile(null, false)).toEqual({ profile: null, swap: true });
    expect(resolveEyeProfile(null, true)).toEqual({ profile: null, swap: false });
  });

  it('measured straight (swap false, swapMeasured): used as measured, flip toggles it', () => {
    const p: EyeProfile = { ...base, swap: false, swapMeasured: true };
    const a = resolveEyeProfile(p, false);
    expect(a.swap).toBe(false);
    expect(a.profile).toEqual(p); // same ranges and winks, swap stays false
    const b = resolveEyeProfile(p, true);
    expect(b.swap).toBe(true);
    expect(b.profile).toEqual({ ...p, swap: true, left: R, right: L, winkLeft: false, winkRight: true });
  });

  it('measured swapped (swap true, swapMeasured): used as measured, flip toggles it back', () => {
    const p: EyeProfile = { ...base, swap: true, swapMeasured: true };
    const a = resolveEyeProfile(p, false);
    expect(a.swap).toBe(true);
    expect(a.profile).toEqual(p);
    const b = resolveEyeProfile(p, true);
    expect(b.swap).toBe(false);
    expect(b.profile).toEqual({ ...p, swap: false, left: R, right: L, winkLeft: false, winkRight: true });
  });

  it('not measured: the stored swap is ignored and the default applies (old profiles, undetermined checks)', () => {
    // old profile: no swapMeasured, stored swap false -> the default (true) applies, so ranges and winks are swapped
    const old: EyeProfile = { ...base, swap: false };
    const a = resolveEyeProfile(old, false);
    expect(a.swap).toBe(true);
    expect(a.profile).toEqual({ ...old, swap: true, left: R, right: L, winkLeft: false, winkRight: true });
    // swapMeasured false is the same as missing
    expect(resolveEyeProfile({ ...base, swap: false, swapMeasured: false }, false).swap).toBe(true);
    // no swap field at all (profile from before the swap field existed)
    expect(resolveEyeProfile(base, false).swap).toBe(true);
    // summarise() stores swap = DEFAULT_EYE_SWAP when undetermined: already consistent, nothing is swapped again
    const undetermined: EyeProfile = { ...base, swap: true, swapMeasured: false };
    expect(resolveEyeProfile(undetermined, false)).toEqual({ profile: undetermined, swap: true });
    // manual flip on top of the default
    const flipped = resolveEyeProfile(undetermined, true);
    expect(flipped.swap).toBe(false);
    expect(flipped.profile).toEqual({ ...undetermined, swap: false, left: R, right: L, winkLeft: false, winkRight: true });
  });

  it('P-eye-resolve-swap: swap = (measured ? stored : DEFAULT_EYE_SWAP) XOR flip, and the profile carries that swap', () => {
    fc.assert(fc.property(
      fc.option(fc.boolean(), { nil: undefined }), fc.option(fc.boolean(), { nil: undefined }), fc.boolean(),
      (storedSwap, measured, flip) => {
        const p: EyeProfile = { ...base, swap: storedSwap, swapMeasured: measured };
        const r = resolveEyeProfile(p, flip);
        const expected = (measured === true ? storedSwap === true : DEFAULT_EYE_SWAP) !== flip;
        expect(r.swap).toBe(expected);
        expect(r.profile!.swap).toBe(expected);
      },
    ), FC);
  });

  it('P-eye-resolve-follows-eyes: ranges and wink flags swap exactly when the runtime swap differs from the stored swap', () => {
    fc.assert(fc.property(
      fc.option(fc.boolean(), { nil: undefined }), fc.option(fc.boolean(), { nil: undefined }), fc.boolean(),
      fc.boolean(), fc.boolean(), fc.option(fc.boolean(), { nil: undefined }),
      (storedSwap, measured, flip, winkLeft, winkRight, longClose) => {
        const p: EyeProfile = { left: L, right: R, winkLeft, winkRight, longClose, swap: storedSwap, swapMeasured: measured };
        const r = resolveEyeProfile(p, flip);
        const changed = r.swap !== (storedSwap === true);
        const out = r.profile!;
        expect(out.left).toEqual(changed ? R : L);
        expect(out.right).toEqual(changed ? L : R);
        expect(out.winkLeft).toBe(changed ? winkRight : winkLeft);
        expect(out.winkRight).toBe(changed ? winkLeft : winkRight);
        // everything else is carried over untouched
        expect(out.longClose).toBe(longClose);
        expect(out.swapMeasured).toBe(measured);
      },
    ), FC);
  });

  it('does not mutate its input (the stored profile keeps its own swap, ranges and winks)', () => {
    const p: EyeProfile = Object.freeze({ ...base, swap: false, swapMeasured: true });
    const copy = structuredClone(p);
    const r = resolveEyeProfile(p, true);
    expect(p).toEqual(copy);
    expect(r.profile).not.toBe(p);
  });

  it('P-eye-resolve-flip-involution: for a measured profile, flipping the resolved profile again equals resolving with the opposite flip', () => {
    fc.assert(fc.property(fc.boolean(), fc.boolean(), fc.boolean(), (storedSwap, flip, winkRight) => {
      const p: EyeProfile = { ...base, winkRight, swap: storedSwap, swapMeasured: true };
      const once = resolveEyeProfile(p, flip).profile!;
      // the resolved profile is itself a measured one for the same physical eyes: flipping it once more is the opposite flip
      const again = resolveEyeProfile({ ...once, swapMeasured: true }, true);
      const opposite = resolveEyeProfile(p, !flip);
      expect(again.swap).toBe(opposite.swap);
      expect(again.profile).toEqual({ ...opposite.profile!, swapMeasured: true });
    }), FC);
  });

  // Validates: the physical meaning: each raw channel keeps its own range whatever swap is resolved.
  it('P-eye-resolve-channels: each raw channel is normalised with the range of the eye that produced it, for every flip', () => {
    fc.assert(fc.property(
      fc.boolean(), fc.option(fc.boolean(), { nil: undefined }), fc.boolean(),
      fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      (measured, storedSwap, flip, rawA, rawB) => {
        // The user's eyes: eye X lives on channel A, eye Y on channel B. The stored profile was built with the stored swap:
        // swap false -> channel A is the user's left; swap true -> channel A is the user's right.
        const rangeA = L; const rangeB = R;
        const stored = storedSwap === true;
        const p: EyeProfile = stored
          ? { left: rangeB, right: rangeA, winkLeft: false, winkRight: true, swap: true, swapMeasured: measured }
          : { left: rangeA, right: rangeB, winkLeft: true, winkRight: false, swap: false, swapMeasured: measured };
        const r = resolveEyeProfile(p, flip);
        const n = normaliseEyes({ left: rawA, right: rawB }, r.profile);
        const nA = Math.min(1, Math.max(0, (rawA - rangeA.open) / (rangeA.closed - rangeA.open)));
        const nB = Math.min(1, Math.max(0, (rawB - rangeB.open) / (rangeB.closed - rangeB.open)));
        // Channel A (raw left) goes to the user's left when the runtime swap is false, to the user's right when true.
        if (r.swap) {
          expect(n.right).toBeCloseTo(nA, 12);
          expect(n.left).toBeCloseTo(nB, 12);
        } else {
          expect(n.left).toBeCloseTo(nA, 12);
          expect(n.right).toBeCloseTo(nB, 12);
        }
      },
    ), FC);
  });
});

describe('normaliseEyes swapWithoutProfile', () => {
  // Validates: Eye sides row: before an eye check exists the default swap still applies to the raw channels.
  const eyes = { left: 0.3, right: 0.7, smile: 0.2 };

  it('swaps the channels without a profile when asked, and keeps smile', () => {
    expect(normaliseEyes(eyes, null, true)).toEqual({ left: 0.7, right: 0.3, smile: 0.2 });
  });

  it('a missing smile stays missing', () => {
    const n = normaliseEyes({ left: 0.1, right: 0.9 }, null, true);
    expect(n).toEqual({ left: 0.9, right: 0.1 });
    expect('smile' in n).toBe(false);
  });

  it('is the identity (same object) without a profile when not asked (default argument and explicit false)', () => {
    expect(normaliseEyes(eyes, null)).toBe(eyes);
    expect(normaliseEyes(eyes, null, false)).toBe(eyes);
  });

  it('P-eye-swap-involution: swapping twice returns the original channels; no raw value is changed or clamped', () => {
    fc.assert(fc.property(
      fc.double({ min: -2, max: 2, noNaN: true }), fc.double({ min: -2, max: 2, noNaN: true }),
      fc.option(fc.double({ min: 0, max: 1, noNaN: true }), { nil: undefined }),
      (left, right, smile) => {
        const e = smile === undefined ? { left, right } : { left, right, smile };
        const once = normaliseEyes(e, null, true);
        expect(once.left).toBe(right);
        expect(once.right).toBe(left);
        expect(once.smile).toBe(smile);
        const twice = normaliseEyes(once, null, true);
        expect(twice.left).toBe(left);
        expect(twice.right).toBe(right);
      },
    ), FC);
  });

  it('does not mutate its input', () => {
    const frozen = Object.freeze({ left: 0.3, right: 0.7 });
    expect(normaliseEyes(frozen, null, true)).toEqual({ left: 0.7, right: 0.3 });
    expect(frozen).toEqual({ left: 0.3, right: 0.7 });
  });

  it('with a profile the argument is ignored: profile.swap decides, ranges still apply', () => {
    fc.assert(fc.property(
      fc.boolean(), fc.boolean(),
      fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      (swap, arg, a, b) => {
        const p: EyeProfile = { ...base, swap };
        expect(normaliseEyes({ left: a, right: b }, p, arg)).toEqual(normaliseEyes({ left: a, right: b }, p));
      },
    ), FC);
    // concrete: stored swap false + argument true must NOT swap again; the channels are normalised by the ranges only
    const n = normaliseEyes({ left: 0.9, right: 0.2 }, { ...base, swap: false }, true);
    expect(n.left).toBeCloseTo(1, 12);
    expect(n.right).toBeCloseTo(0, 12);
  });

  it('resolveEyeProfile without a profile feeds normaliseEyes: the default swaps, a manual flip does not', () => {
    const raw = { left: 0.8, right: 0.1 };
    const def = resolveEyeProfile(null, false);
    expect(normaliseEyes(raw, def.profile, def.swap)).toEqual({ left: 0.1, right: 0.8 });
    const flipped = resolveEyeProfile(null, true);
    expect(normaliseEyes(raw, flipped.profile, flipped.swap)).toBe(raw);
  });
});
