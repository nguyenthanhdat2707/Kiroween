// v4-T7 [test] - eye check (summarise, createEyeCheck).
// Validates: debate v4 (docs/spec-debate/v4/TOM-TAT.md verdict 4; eyeCheck.ts header weaknesses #1, #2, #8): the
//            ~13.5 s guided check measures each eye's range, which winks the user can make, whether three quick
//            closures work, and whether MediaPipe's left/right naming is mirrored; an unusable camera reading
//            reports "camera" and enables nothing.
// Interface source: apps/web/src/calibration/eyeCheck.ts. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createEyeCheck, EYE_CHECK_STEPS, summarise, type EyeCheckPhase } from '../../src/calibration/eyeCheck.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const LO = 0.1;
const HI = 0.9;

type Sample = Readonly<{ phase: EyeCheckPhase; l: number; r: number }>;
const rep = (n: number, s: Sample): Sample[] => Array.from({ length: n }, () => s);
const s = (phase: EyeCheckPhase, l: number, r: number): Sample => ({ phase, l, r });

/** 20 samples with two 4-sample closures of one channel (a wink attempt). `ch` = the MediaPipe channel that closes. */
function winkPhase(phase: EyeCheckPhase, ch: 'l' | 'r' | 'both' | 'none'): Sample[] {
  const closed = ch === 'l' ? s(phase, HI, LO) : ch === 'r' ? s(phase, LO, HI) : ch === 'both' ? s(phase, HI, HI) : s(phase, LO, LO);
  const rest = s(phase, LO, LO);
  return [...rep(4, rest), ...rep(4, closed), ...rep(4, rest), ...rep(4, closed), ...rep(4, rest)];
}

/** Both-eye phase with `n` closures (4 closed samples each, 3 open between). */
function bothPhase(n: number): Sample[] {
  const out: Sample[] = rep(3, s('both', LO, LO));
  for (let i = 0; i < n; i++) out.push(...rep(4, s('both', HI, HI)), ...rep(3, s('both', LO, LO)));
  return out;
}

const OPEN_PHASE = rep(10, s('open', LO, LO));

describe('summarise (eyeCheck.ts)', () => {
  // Validates: weakness #8: mirrored left/right naming is detected and swapped
  it('mirrored right-only winker: swap, winkRight, no winkLeft, triple, ranges follow the swap', () => {
    // The user winks her RIGHT eye; MediaPipe reports it on the "left" channel (l). The left attempt just squints both eyes.
    const r = summarise([...OPEN_PHASE, ...winkPhase('right', 'l'), ...winkPhase('left', 'both'), ...bothPhase(3)]);
    expect(r).not.toBeNull();
    const p = r!.profile;
    expect(p.swap).toBe(true);
    expect(p.winkRight).toBe(true);
    expect(p.winkLeft).toBe(false);
    expect(p.triple).toBe(true);
    expect(p.left.open).toBeCloseTo(LO, 12);
    expect(p.left.closed).toBeCloseTo(HI, 12);
    expect(r!.text).toContain('háy mắt phải ✓');
    expect(r!.text).toContain('nháy mắt trái ✗');
    expect(r!.text).toContain('nhắm 3 lần ✓');
  });

  it('non-mirrored full winker: no swap, both winks, triple', () => {
    const r = summarise([...OPEN_PHASE, ...winkPhase('right', 'r'), ...winkPhase('left', 'l'), ...bothPhase(3)]);
    const p = r!.profile;
    expect(p.swap).toBe(false);
    expect([p.winkLeft, p.winkRight, p.triple]).toEqual([true, true, true]);
  });

  it('P-eye-check-flags: for every combination of ability and mirroring the profile matches what the user did', () => {
    fc.assert(fc.property(
      fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(),
      (mirrored, canRight, canLeft, canTriple) => {
        const rightCh = mirrored ? 'l' : 'r';
        const leftCh = mirrored ? 'r' : 'l';
        const samples = [
          ...OPEN_PHASE,
          ...winkPhase('right', canRight ? rightCh : 'both'),
          ...winkPhase('left', canLeft ? leftCh : 'both'),
          ...bothPhase(canTriple ? 3 : 2),
        ];
        const p = summarise(samples)!.profile;
        expect(p.winkRight).toBe(canRight);
        expect(p.winkLeft).toBe(canLeft);
        expect(p.triple).toBe(canTriple);
        // The channel mapping can only be inferred when at least one wink was made.
        expect(p.swap).toBe(mirrored && (canRight || canLeft));
      },
    ), FC);
  });

  it('a user who cannot wink either eye gets the "chốt" hint', () => {
    const r = summarise([...OPEN_PHASE, ...winkPhase('right', 'both'), ...winkPhase('left', 'both'), ...bothPhase(3)])!;
    expect([r.profile.winkLeft, r.profile.winkRight]).toEqual([false, false]);
    expect(r.text).toContain('chốt');
  });

  it('P-eye-check-unusable: a closed-minus-open range below 0.15 reports the camera and enables nothing', () => {
    fc.assert(fc.property(fc.double({ min: 0.3, max: 0.5, noNaN: true }), fc.double({ min: 0, max: 0.14, noNaN: true }), (base, range) => {
      const lo = base;
      const hi = base + range;
      const flat = (phase: EyeCheckPhase, n: number, v: number) => rep(n, s(phase, v, v));
      const samples = [
        ...flat('open', 10, lo), ...flat('right', 10, lo), ...flat('right', 10, hi), ...flat('left', 10, hi),
        ...flat('both', 10, lo), ...flat('both', 10, hi),
      ];
      const r = summarise(samples)!;
      expect(r).not.toBeNull();
      expect([r.profile.winkLeft, r.profile.winkRight, r.profile.triple]).toEqual([false, false, false]);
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

describe('createEyeCheck', () => {
  const TOTAL = EYE_CHECK_STEPS.reduce((a, st) => a + st[1], 0);
  const BOUNDS = EYE_CHECK_STEPS.reduce<number[]>((acc, st) => [...acc, (acc[acc.length - 1] ?? 0) + st[1]], []);

  it('the guided steps run open, right, left, both and total 13.5 s', () => {
    expect(EYE_CHECK_STEPS.map((st) => st[0])).toEqual(['open', 'right', 'left', 'both']);
    expect(TOTAL).toBe(13500);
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
    expect(at(10_000)).toMatchObject({ phase: 'both', step: 4, remainingMs: 3500 });
    expect(at(13_499)).toMatchObject({ phase: 'both', step: 4, remainingMs: 1 });
    expect(c.status(10_000 + 13_500)).toBeNull();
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

  it('a full scripted run (right-only winker, correct naming, 3 closures) yields the expected profile and resets', () => {
    const c = createEyeCheck();
    c.start(0);
    const eyesAt = (phase: EyeCheckPhase, tIn: number): { left: number; right: number } => {
      const cycle = tIn % 1000; // one closure per second, 400 ms long
      const closed = cycle < 400;
      if (phase === 'right') return { left: LO, right: closed ? HI : LO };
      if (phase === 'both') return { left: closed ? HI : LO, right: closed ? HI : LO };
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
    expect(r!.profile.winkRight).toBe(true);
    expect(r!.profile.winkLeft).toBe(false);
    expect(r!.profile.triple).toBe(true);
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
