// v4-T7 / v5-T1 [test] - eye check (summarise, createEyeCheck).
// Validates: debate v4 (docs/spec-debate/v4/TOM-TAT.md verdict 4; eyeCheck.ts header weaknesses #1, #2, #8) and
//            debate v5 (docs/spec-debate/v5/DECISION.md item 5): the ~15 s guided check measures each eye's range,
//            which winks the user can make, whether a long both-eye closure (>= LONG_CLOSE_CHECK_MS = 600 ms in the
//            'both' step, timed by the sample tMs) works (profile.longClose, replaces the v4 `triple`), and whether
//            MediaPipe's left/right naming is mirrored; an unusable camera reading reports "camera" and enables
//            nothing; a user with no wink is advised to dwell.
//            v5-T7 (frozen interaction, docs/INTERACTION-FROZEN.md; commit 7162930): the 'right' / 'left' steps ask to HOLD one
//            eye ~1 s; a hold counts at >= WINK_CHECK_MS = 400 ms (12 frames without tMs), with no upper limit
//            (WINK_CHECK_MAX_MS = Infinity: the detector fires during the hold); summary "Hold right eye ... left eye ..." (English since v9 D).
//            Review v5 fixes (d9b1e86; docs/build/v5/out-agy.md #3): holds must last >= WINK_CHECK_MS with mine >= 0.65
//            and other <= 0.35; longClose needs one closure of
//            LONG_CLOSE_CHECK_MS..LONG_CLOSE_CHECK_MAX_MS = 600..1500 ms (resting the eyes longer does not count).
//            Codex verify N3 (docs/build/v5/out-verify.md): a wink and longClose need BOTH eyes readable; glare on one eye
//            gives the camera message and dwell.
//            v6 (docs/INTERACTION-FROZEN.md "Eye sides", owner 2026-12-01: left and right were reversed): profile.swapMeasured is
//            true only when a side step shows an unambiguous one-eye closure; otherwise swap = DEFAULT_EYE_SWAP (true, MediaPipe's
//            "left" channel is the user's right eye on an unmirrored webcam).
// Interface source: apps/web/src/calibration/eyeCheck.ts. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  createEyeCheck, EYE_CHECK_STEPS, LONG_CLOSE_CHECK_MAX_MS, LONG_CLOSE_CHECK_MS, summarise, WINK_CHECK_MAX_MS, WINK_CHECK_MS,
  type EyeCheckPhase,
} from '../../src/calibration/eyeCheck.ts';
import { DEFAULT_EYE_SWAP } from '@vj/vision';

const FC = { numRuns: 100, seed: 42 } as const;
const LO = 0.1;
const HI = 0.9;

type Sample = Readonly<{ phase: EyeCheckPhase; l: number; r: number; tMs?: number }>;
const FRAME_MS = 33;
/** Stamps every sample with tMs = index * frameMs (the real check stamps samples with the camera clock). */
const timed = (samples: readonly Sample[], frameMs = FRAME_MS): Sample[] =>
  samples.map((x, i) => ({ ...x, tMs: i * frameMs }));
const rep = (n: number, s: Sample): Sample[] => Array.from({ length: n }, () => s);
const s = (phase: EyeCheckPhase, l: number, r: number): Sample => ({ phase, l, r });

/**
 * Two closures of one channel (a one-eye hold attempt) of `len` samples each. `ch` = the MediaPipe channel that closes.
 * The default 14 samples last 13 * 33 = 429 ms from the first to the last closed sample, over WINK_CHECK_MS (400 ms);
 * 13 samples would last 396 ms and do not count.
 */
const HOLD_LEN = 14;
function winkPhase(phase: EyeCheckPhase, ch: 'l' | 'r' | 'both' | 'none', len = HOLD_LEN): Sample[] {
  const closed = ch === 'l' ? s(phase, HI, LO) : ch === 'r' ? s(phase, LO, HI) : ch === 'both' ? s(phase, HI, HI) : s(phase, LO, LO);
  const rest = s(phase, LO, LO);
  return [...rep(4, rest), ...rep(len, closed), ...rep(4, rest), ...rep(len, closed), ...rep(4, rest)];
}

/**
 * Both-eye phase with `n` closures of `len` closed samples each, 3 open samples between. At 33 ms per sample a
 * closure lasts len * 33 ms (first closed sample to the first open one): 18 -> 594 ms, 19 -> 627 ms.
 */
function bothPhase(n: number, len = 20): Sample[] {
  const out: Sample[] = rep(3, s('both', LO, LO));
  for (let i = 0; i < n; i++) out.push(...rep(len, s('both', HI, HI)), ...rep(3, s('both', LO, LO)));
  return out;
}
/** Natural-blink-length closures (4 samples = 132 ms) twice. */
const BLINKS = (): Sample[] => bothPhase(2, 4);

const OPEN_PHASE = rep(10, s('open', LO, LO));

/** Both-eye phase: 3 open samples, then one closure of each given length (in samples), each followed by 3 open samples. */
function bothClosures(...lens: number[]): Sample[] {
  const out: Sample[] = rep(3, s('both', LO, LO));
  for (const len of lens) out.push(...rep(len, s('both', HI, HI)), ...rep(3, s('both', LO, LO)));
  return out;
}

describe('summarise (eyeCheck.ts)', () => {
  // Validates: weakness #8: mirrored left/right naming is detected and swapped
  it('debate v5: mirrored right-only winker: swap, winkRight, no winkLeft, longClose, ranges follow the swap', () => {
    // The user winks her RIGHT eye; MediaPipe reports it on the "left" channel (l). The left attempt just squints both eyes.
    const r = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'l'), ...winkPhase('left', 'both'), ...bothPhase(2)]));
    expect(r).not.toBeNull();
    const p = r!.profile;
    expect(p.swap).toBe(true);
    expect(p.swapMeasured).toBe(true);
    expect(p.winkRight).toBe(true);
    expect(p.winkLeft).toBe(false);
    expect(p.longClose).toBe(true);
    expect(p.left.open).toBeCloseTo(LO, 12);
    expect(p.left.closed).toBeCloseTo(HI, 12);
    expect(r!.text).toContain('Hold right eye ✓');
    expect(r!.text).toContain('left eye ✗');
    expect(r!.text).toContain('close both eyes 1 s to lock ✓');
  });

  it('debate v5: non-mirrored full winker: no swap, both winks, longClose, and no `triple` field any more', () => {
    const r = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(2)]));
    const p = r!.profile;
    expect(p.swap).toBe(false);
    expect(p.swapMeasured).toBe(true); // measured "straight" beats the default swap
    expect([p.winkLeft, p.winkRight, p.longClose]).toEqual([true, true, true]);
    expect('triple' in p).toBe(false);
  });

  // Validates: debate v5 item 5 + eyeCheck.ts LONG_CLOSE_CHECK_MS: the closure is timed by the sample tMs, not counted
  it('debate v5: longClose needs a both-eye closure of at least LONG_CLOSE_CHECK_MS (600 ms) timed by tMs', () => {
    expect(LONG_CLOSE_CHECK_MS).toBe(600);
    const run = (len: number, frameMs = FRAME_MS) => summarise(timed(
      [...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(2, len)], frameMs))!.profile.longClose;
    expect(run(18)).toBe(false); // 594 ms
    expect(run(19)).toBe(true); // 627 ms
    expect(run(20, 10)).toBe(false); // same 20 samples at 10 ms spacing = 200 ms: time, not sample count, decides
    expect(run(60, 10)).toBe(true); // 600 ms at 10 ms spacing
    expect(run(4)).toBe(false); // natural blinks
  });

  it('debate v5: samples without tMs cannot show a long closure (longClose false); the wink flags are unaffected', () => {
    const p = summarise([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(2)])!.profile;
    expect(p.longClose).toBe(false);
    expect([p.winkLeft, p.winkRight]).toEqual([true, true]);
  });

  it('P-eye-check-flags: for every combination of ability and mirroring the profile matches what the user did', () => {
    fc.assert(fc.property(
      fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(),
      (mirrored, canRight, canLeft, canLong) => {
        const rightCh = mirrored ? 'l' : 'r';
        const leftCh = mirrored ? 'r' : 'l';
        const samples = timed([
          ...OPEN_PHASE,
          ...winkPhase('right', canRight ? rightCh : 'both'),
          ...winkPhase('left', canLeft ? leftCh : 'both'),
          ...(canLong ? bothPhase(2) : BLINKS()),
        ]);
        const p = summarise(samples)!.profile;
        expect(p.winkRight).toBe(canRight);
        expect(p.winkLeft).toBe(canLeft);
        expect(p.longClose).toBe(canLong);
        // The channel mapping can only be measured when at least one wink was made; otherwise the default swap applies.
        const measured = canRight || canLeft;
        expect(p.swapMeasured).toBe(measured);
        expect(p.swap).toBe(measured ? mirrored : DEFAULT_EYE_SWAP);
      },
    ), FC);
  });

  // Validates: INTERACTION-FROZEN.md "Eye sides": swap is measured only when a side step is unambiguous, else DEFAULT_EYE_SWAP.
  it('DEFAULT_EYE_SWAP is true (MediaPipe "left" is the user\'s right eye on an unmirrored webcam)', () => {
    expect(DEFAULT_EYE_SWAP).toBe(true);
  });

  it('v6: no side measured (neither eye held): swapMeasured false and swap = DEFAULT_EYE_SWAP (true)', () => {
    const p = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'both'), ...winkPhase('left', 'both'), ...bothPhase(2)]))!.profile;
    expect(p.swapMeasured).toBe(false);
    expect(p.swap).toBe(DEFAULT_EYE_SWAP);
    expect(p.swap).toBe(true);
  });

  it('v6: contradictory side steps (right held on channel l, left held on channel l too) are not measured: default swap', () => {
    const p = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'l'), ...winkPhase('left', 'l'), ...bothPhase(2)]))!.profile;
    expect(p.swapMeasured).toBe(false);
    expect(p.swap).toBe(true);
  });

  it('v6: one unambiguous side step is enough: left held on channel l measures "straight" (swap false) despite the default', () => {
    const p = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'both'), ...winkPhase('left', 'l'), ...bothPhase(2)]))!.profile;
    expect(p.swapMeasured).toBe(true);
    expect(p.swap).toBe(false);
  });

  it('frozen interaction: a user who cannot hold either eye is advised to dwell ("keep the cursor still on a button for ~1 s")', () => {
    const r = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'both'), ...winkPhase('left', 'both'), ...bothPhase(2)]))!;
    expect([r.profile.winkLeft, r.profile.winkRight]).toEqual([false, false]);
    expect(r.text).toContain('one-eye hold not detected');
    expect(r.text).toContain('keep the cursor still on a button for ~1 s');
  });

  it('the summary text names the held eyes, not winks ("Hold right eye … left eye …"), and a user who can hold gets no dwell advice', () => {
    const r = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(2)]))!;
    expect(r.text.startsWith('Hold right eye ✓ · left eye ✓')).toBe(true);
    expect(r.text).not.toMatch(/[Nn]háy/);
    expect(r.text).not.toContain('keep the cursor still');
  });

  it('P-eye-check-unusable: a closed-minus-open range below 0.15 reports the camera and enables nothing', () => {
    fc.assert(fc.property(fc.double({ min: 0.3, max: 0.5, noNaN: true }), fc.double({ min: 0, max: 0.14, noNaN: true }), (base, range) => {
      const lo = base;
      const hi = base + range;
      const flat = (phase: EyeCheckPhase, n: number, v: number) => rep(n, s(phase, v, v));
      const samples = timed([
        ...flat('open', 10, lo), ...flat('right', 10, lo), ...flat('right', 10, hi), ...flat('left', 10, hi),
        ...flat('both', 10, lo), ...flat('both', 30, hi),
      ]);
      const r = summarise(samples)!;
      expect(r).not.toBeNull();
      expect([r.profile.winkLeft, r.profile.winkRight, r.profile.longClose]).toEqual([false, false, false]);
      expect(r.text).toContain('Camera');
    }), FC);
  });

  it('too few samples (open < 5 or both < 5) gives null', () => {
    expect(summarise([])).toBeNull();
    expect(summarise([...rep(4, s('open', LO, LO)), ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(3)])).toBeNull();
    expect(summarise([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...rep(4, s('both', HI, HI))])).toBeNull();
    fc.assert(fc.property(fc.integer({ min: 0, max: 4 }), (n) => {
      expect(summarise([...rep(n, s('open', LO, LO)), ...rep(20, s('both', HI, HI))])).toBeNull();
      expect(summarise([...rep(20, s('open', LO, LO)), ...rep(n, s('both', HI, HI))])).toBeNull();
    }), FC);
  });
});

describe('summarise: review v5 fixes (both-eye usability, held winks, long-closure window)', () => {
  // Validates: Codex verify N3 (both eyes readable for a wink), agy v5 #3 (docs/build/v5/out-agy.md): a wink was one
  // frame, and a closure of any length counted as longClose.
  const FULL = (len = 5): Sample[] => [
    ...OPEN_PHASE, ...winkPhase('right', 'r', len), ...winkPhase('left', 'l', len), ...bothPhase(2),
  ];
  /** Glare on one channel: its range collapses to 0.5..0.6 (span 0.1 < 0.15) whatever the eye does. */
  const glare = (ch: 'l' | 'r') => (x: Sample): Sample =>
    ({ ...x, [ch]: x[ch] >= 0.5 ? 0.6 : 0.5 });

  it('WINK_CHECK_MS is 400 ms with no upper limit, and the long-closure window is 600..1500 ms', () => {
    expect(WINK_CHECK_MS).toBe(400);
    expect(WINK_CHECK_MAX_MS).toBe(Number.POSITIVE_INFINITY);
    expect(LONG_CLOSE_CHECK_MS).toBe(600);
    expect(LONG_CLOSE_CHECK_MAX_MS).toBe(1500);
  });

  // Validates: Codex verify N3 (docs/build/v5/out-verify.md): one unreadable eye disables every wink and longClose, so
  // that user gets the camera message and dwell.
  it('P-eye-check-glare: glare on one eye (span < 0.15) gives no winks, longClose false and the camera message (property)', () => {
    fc.assert(fc.property(fc.constantFrom<'l' | 'r'>('l', 'r'), (glared) => {
      const r = summarise(timed(FULL().map(glare(glared))))!;
      expect(r).not.toBeNull();
      const p = r.profile;
      expect([p.winkLeft, p.winkRight, p.longClose]).toEqual([false, false, false]);
      expect([p.swapMeasured, p.swap]).toEqual([false, DEFAULT_EYE_SWAP]); // nothing measured: the default applies
      expect(r.text).toContain('Camera');
    }), FC);
  });

  it('glare on one eye of a mirrored user disables the winks too, so the swap is not measured (default applies) and the user gets the camera message', () => {
    // The user winks RIGHT on channel l (mirrored); channel r has glare.
    const samples = timed([...OPEN_PHASE, ...winkPhase('right', 'l'), ...winkPhase('left', 'r'), ...bothPhase(2)].map(glare('r')));
    const r = summarise(samples)!;
    expect([r.profile.swapMeasured, r.profile.swap]).toEqual([false, DEFAULT_EYE_SWAP]);
    expect([r.profile.winkLeft, r.profile.winkRight, r.profile.longClose]).toEqual([false, false, false]);
    expect(r.text).toContain('Camera');
  });

  it('glare on both eyes still reports the camera and enables nothing', () => {
    const r = summarise(timed(FULL().map(glare('l')).map(glare('r'))))!;
    expect([r.profile.winkLeft, r.profile.winkRight, r.profile.longClose]).toEqual([false, false, false]);
    expect(r.text).toContain('Camera');
  });

  // Validates: agy v5 #3 (a brief asymmetric blink must not count) with the frozen 400 ms hold
  it('a hold needs WINK_CHECK_MS: closures of 1-13 samples (0-396 ms at 33 ms) do not count, 14 samples (429 ms) do (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: HOLD_LEN - 1 }), (len) => {
      const p = summarise(timed(FULL(len)))!.profile;
      expect([p.winkLeft, p.winkRight]).toEqual([false, false]);
      expect(p.longClose).toBe(true); // the both-eye step is unaffected
    }), FC);
    const ok = summarise(timed(FULL(HOLD_LEN)))!.profile;
    expect([ok.winkLeft, ok.winkRight]).toEqual([true, true]);
  });

  it('P-eye-check-no-upper-limit: a hold of any length >= 400 ms counts (WINK_CHECK_MAX_MS = Infinity), even 4 s', () => {
    fc.assert(fc.property(fc.integer({ min: HOLD_LEN, max: 130 }), (len) => {
      const p = summarise(timed(FULL(len)))!.profile;
      expect([p.winkLeft, p.winkRight]).toEqual([true, true]);
    }), FC);
  });

  it('a hold is timed by tMs, not by sample count: 14 samples 10 ms apart (130 ms) fail, 11 samples 40 ms apart (400 ms) pass', () => {
    const slow = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r', 11), ...winkPhase('left', 'l', 11), ...bothPhase(2)], 40))!.profile;
    expect([slow.winkLeft, slow.winkRight]).toEqual([true, true]); // 10 * 40 = 400 ms
    const justShort = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r', 10), ...winkPhase('left', 'l', 10), ...bothPhase(2)], 40))!.profile;
    expect([justShort.winkLeft, justShort.winkRight]).toEqual([false, false]); // 9 * 40 = 360 ms
    const fast = summarise(timed(FULL(HOLD_LEN), 10))!.profile;
    expect([fast.winkLeft, fast.winkRight]).toEqual([false, false]);
  });

  it('without tMs a hold needs twelve consecutive frames: 11 do not count, 12 do', () => {
    const run = (len: number) => summarise([...OPEN_PHASE, ...winkPhase('right', 'r', len), ...winkPhase('left', 'l', len), ...bothPhase(2)])!.profile;
    expect([run(11).winkLeft, run(11).winkRight]).toEqual([false, false]);
    expect([run(12).winkLeft, run(12).winkRight]).toEqual([true, true]);
  });

  it('a single closed frame in a stream of other frames never counts as a wink, but the one-frame blinks do not reset a later real wink', () => {
    const lone = [...rep(4, s('right', LO, LO)), s('right', LO, HI), ...rep(4, s('right', LO, LO)), s('right', LO, HI), ...rep(4, s('right', LO, LO))];
    const p = summarise(timed([...OPEN_PHASE, ...lone, ...winkPhase('left', 'l'), ...bothPhase(2)]))!.profile;
    expect(p.winkRight).toBe(false);
    expect(p.winkLeft).toBe(true);
    const mixed = summarise(timed([...OPEN_PHASE, ...lone, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(2)]))!.profile;
    expect(mixed.winkRight).toBe(true);
  });

  // Validates: agy v5 #3 margins: mine >= 0.65 and other <= 0.35 (normalised to the user's own range 0.1..0.9)
  it('the margins are mine >= 0.65 and other <= 0.35 after normalising', () => {
    const raw = (n: number): number => LO + (HI - LO) * n;
    const leftPhase = (mine: number, other: number): Sample[] => {
      const closed = s('left', raw(mine), raw(other));
      const rest = s('left', LO, LO);
      return [...rep(4, rest), ...rep(HOLD_LEN, closed), ...rep(4, rest), ...rep(HOLD_LEN, closed), ...rep(4, rest)];
    };
    const winkLeft = (mine: number, other: number): boolean =>
      summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r'), ...leftPhase(mine, other), ...bothPhase(2)]))!.profile.winkLeft;
    expect(winkLeft(0.7, 0.3)).toBe(true);
    expect(winkLeft(0.6, 0.3)).toBe(false); // mine too low
    expect(winkLeft(0.7, 0.4)).toBe(false); // other too high
    expect(winkLeft(0.9, 0.1)).toBe(true);
  });

  // Validates: agy v5 #3 (a closure longer than the detector's 1500 ms is resting, not the lock gesture)
  it('a 2000 ms rest closure alone gives longClose false; adding a 700 ms closure gives true', () => {
    const profile = (...lens: number[]) =>
      summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothClosures(...lens)]))!.profile;
    expect(profile(61).longClose).toBe(false); // 61 * 33 = 2013 ms
    expect(profile(61, 21).longClose).toBe(true); // + 693 ms
    expect(profile(21, 61).longClose).toBe(true); // order does not matter
  });

  it('the long-closure window ends at LONG_CLOSE_CHECK_MAX_MS: 1485 ms counts, 1518 ms does not (boundary)', () => {
    const profile = (len: number) =>
      summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothClosures(len)]))!.profile;
    expect(45 * FRAME_MS).toBeLessThanOrEqual(LONG_CLOSE_CHECK_MAX_MS);
    expect(46 * FRAME_MS).toBeGreaterThan(LONG_CLOSE_CHECK_MAX_MS);
    expect(profile(45).longClose).toBe(true);
    expect(profile(46).longClose).toBe(false);
  });

  it('P-eye-check-window: a lone closure counts as longClose iff 500 ms <= its length <= 1700 ms (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 2, max: 80 }), (len) => {
      const p = summarise(timed([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothClosures(len)]))!.profile;
      const ms = len * FRAME_MS;
      expect(p.longClose).toBe(ms >= LONG_CLOSE_CHECK_MS && ms <= LONG_CLOSE_CHECK_MAX_MS);
    }), FC);
  });
});

describe('createEyeCheck', () => {
  const TOTAL = EYE_CHECK_STEPS.reduce((a, st) => a + st[1], 0);
  const BOUNDS = EYE_CHECK_STEPS.reduce<number[]>((acc, st) => [...acc, (acc[acc.length - 1] ?? 0) + st[1]], []);

  it('frozen interaction: the right / left steps ask to hold one eye ~1 s (other eye open), not to blink', () => {
    expect(EYE_CHECK_STEPS[1]![2]).toBe('Hold your RIGHT eye closed for ~1 s (keep left eye open)');
    expect(EYE_CHECK_STEPS[2]![2]).toBe('Hold your LEFT eye closed for ~1 s (keep right eye open)');
    for (const st of EYE_CHECK_STEPS) expect(st[2]).not.toMatch(/[Nn]háy/);
  });

  it('debate v5: the guided steps run open, right, left, both; "both" lasts 5000 ms and the total is 15 s', () => {
    expect(EYE_CHECK_STEPS.map((st) => st[0])).toEqual(['open', 'right', 'left', 'both']);
    expect(EYE_CHECK_STEPS.map((st) => st[1])).toEqual([2000, 4000, 4000, 5000]);
    expect(TOTAL).toBe(15_000);
    expect(EYE_CHECK_STEPS[3]![2]).toContain('Close BOTH eyes for ~1 s');
  });

  it('status is null before start and after the last step; running follows start and finish', () => {
    const c = createEyeCheck();
    expect(c.running).toBe(false);
    expect(c.status(0)).toBeNull();
    c.start(5000);
    expect(c.running).toBe(true);
    expect(c.status(5000 + TOTAL)).toBeNull();
    expect(c.status(5000 + TOTAL + 1000)).toBeNull();
    c.finish();
    expect(c.running).toBe(false);
    expect(c.status(5000)).toBeNull();
  });

  it('steps 1..4 at the documented boundaries with the remaining time', () => {
    const c = createEyeCheck();
    c.start(10_000);
    const at = (dt: number) => c.status(10_000 + dt)!;
    expect(at(0)).toMatchObject({ phase: 'open', step: 1, remainingMs: 2000 });
    expect(at(1999)).toMatchObject({ phase: 'open', step: 1, remainingMs: 1 });
    expect(at(2000)).toMatchObject({ phase: 'right', step: 2, remainingMs: 4000 });
    expect(at(5999)).toMatchObject({ phase: 'right', step: 2 });
    expect(at(6000)).toMatchObject({ phase: 'left', step: 3, remainingMs: 4000 });
    expect(at(10_000)).toMatchObject({ phase: 'both', step: 4, remainingMs: 5000 });
    expect(at(14_999)).toMatchObject({ phase: 'both', step: 4, remainingMs: 1 });
    expect(c.status(10_000 + 15_000)).toBeNull();
    expect(at(0).instruction).toBe(EYE_CHECK_STEPS[0]![2]);
  });

  it('P-eye-check-status: for any time in the run the step and remaining time match the cumulative boundaries', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: TOTAL - 1 }), (dt) => {
      const c = createEyeCheck();
      c.start(123);
      const st = c.status(123 + dt)!;
      const i = BOUNDS.findIndex((b) => dt < b);
      expect(st.step).toBe(i + 1);
      expect(st.phase).toBe(EYE_CHECK_STEPS[i]![0]);
      expect(st.remainingMs).toBe(BOUNDS[i]! - dt);
    }), FC);
  });

  it('debate v5: a full scripted run (right-eye holder, correct naming, two 700 ms closures) yields the expected profile and resets', () => {
    const c = createEyeCheck();
    c.start(0);
    const eyesAt = (phase: EyeCheckPhase, tIn: number): { left: number; right: number } => {
      const cycle = tIn % 2000; // one hold of the right eye every 2 s, 1000 ms long ("hold one eye ~1 s")
      const closed = cycle < 1000;
      if (phase === 'right') return { left: LO, right: closed ? HI : LO };
      // two long both-eye closures of 700 ms ("close both eyes for about 1 second, twice"), at 500 and 3000 ms
      const longClosed = (tIn >= 500 && tIn < 1200) || (tIn >= 3000 && tIn < 3700);
      if (phase === 'both') return { left: longClosed ? HI : LO, right: longClosed ? HI : LO };
      return { left: LO, right: LO };
    };
    for (let t = 0; t < TOTAL; t += 33) {
      const st = c.status(t)!;
      const tIn = t - (BOUNDS[st.step - 2] ?? 0);
      c.push(t, eyesAt(st.phase, tIn));
    }
    const r = c.finish();
    expect(r).not.toBeNull();
    expect(r!.profile.swap).toBe(false);
    expect(r!.profile.swapMeasured).toBe(true);
    expect(r!.profile.winkRight).toBe(true);
    expect(r!.profile.winkLeft).toBe(false);
    expect(r!.profile.longClose).toBe(true);
    expect(c.running).toBe(false);
    expect(c.finish()).toBeNull(); // nothing left
  });

  it('push ignores missing eyes, samples before start and samples after the last step', () => {
    const c = createEyeCheck();
    c.push(10, { left: HI, right: HI }); // before start
    c.start(1000);
    for (let t = 1000; t < 1000 + TOTAL; t += 33) c.push(t, undefined);
    c.push(1000 + TOTAL + 5, { left: HI, right: HI }); // after the last step
    expect(c.finish()).toBeNull(); // no face data at all
  });

  it('start discards samples of an earlier run', () => {
    const c = createEyeCheck();
    c.start(0);
    for (let t = 0; t < 2000; t += 33) c.push(t, { left: LO, right: LO });
    for (let t = 10_000; t < TOTAL; t += 33) c.push(t, { left: HI, right: HI });
    c.start(100_000);
    expect(c.finish()).toBeNull();
  });
});
