// v8-K1 [test] - @vj/vision deliberate double blink (stepDoubleBlink).
// Validates: doubleBlink.ts header (owner 2026-12-02): two firm BOTH-eye closures in a row fire once (opens the settings
//            window). Each closure lasts minMs = 250 ms .. maxMs = 1000 ms measured while BOTH eyes are closed; natural blinks
//            (~120 ms) never count; the second closure must START within gapMs = 1200 ms of the first one's end, and may itself
//            last longer than that; a closure longer than maxMs resets everything (a 1.6 s hold, which is the lock gesture,
//            never fires); refractoryMs = 1500 ms of silence after firing; usable=false drops all state.
//            docs/spec-debate/v8/review-codex.md finding 5 (one-eye time must not count as a both-eye closure) and finding 8
//            (the gap is measured to the START of the second closure, which may then run on).
// Interface source: packages/vj-vision/src/doubleBlink.ts (stepDoubleBlink, DEFAULT_DOUBLE_BLINK_PARAMS,
//            INITIAL_DOUBLE_BLINK_STATE). Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DOUBLE_BLINK_PARAMS, INITIAL_DOUBLE_BLINK_STATE, stepDoubleBlink, type DoubleBlinkState,
} from '../src/doubleBlink.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STEP = 10; // ms per sample, so every duration below is exact
const CLOSED = 0.9;
const OPEN = 0.05;

/** A stretch of `ms` milliseconds with fixed eye scores. */
interface Seg { readonly ms: number; readonly l: number; readonly r: number; readonly usable?: boolean }
const open = (ms: number): Seg => ({ ms, l: OPEN, r: OPEN });
const both = (ms: number): Seg => ({ ms, l: CLOSED, r: CLOSED });

interface Run { readonly firedAt: readonly number[]; readonly state: DoubleBlinkState; readonly endMs: number }

/** Feeds the segments in order at STEP ms spacing starting at t = 0 and returns when the detector fired. */
function play(segs: readonly Seg[], from: DoubleBlinkState = INITIAL_DOUBLE_BLINK_STATE, t0 = 0): Run {
  let state = from;
  let t = t0;
  const firedAt: number[] = [];
  for (const seg of segs) {
    for (let k = 0; k < seg.ms; k += STEP) {
      const out = stepDoubleBlink(state, { tMs: t, left: seg.l, right: seg.r, usable: seg.usable ?? true });
      state = out.state;
      if (out.fired) firedAt.push(t);
      t += STEP;
    }
  }
  return { firedAt, state, endMs: t };
}

describe('proper double blink (doubleBlink.ts header)', () => {
  // Validates: two 300 ms both-eye closures 400 ms apart fire once, when the second closure ends
  it('300 ms closure, 400 ms gap, 300 ms closure fires exactly once, at the moment the second closure ends', () => {
    const run = play([open(500), both(300), open(400), both(300), open(500)]);
    expect(run.firedAt).toEqual([500 + 300 + 400 + 300]);
  });

  // Validates: minMs..maxMs and gapMs bounds as a property (inclusive ends)
  it('property: closures of 250..1000 ms separated by a gap of 10..1200 ms always fire exactly once', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 100 }), fc.integer({ min: 25, max: 100 }), fc.integer({ min: 1, max: 120 }),
        (c1, c2, g) => {
          const run = play([open(300), both(c1 * 10), open(g * 10), both(c2 * 10), open(300)]);
          expect(run.firedAt).toHaveLength(1);
        },
      ),
      FC,
    );
  });

  // Validates: the second closure must START within gapMs of the first end
  it('a gap longer than 1200 ms between the closures does not fire', () => {
    const run = play([open(300), both(300), open(1210), both(300), open(300)]);
    expect(run.firedAt).toEqual([]);
  });
});

describe('natural blinks (doubleBlink.ts header: minMs = 250 ms)', () => {
  // Validates: 120 ms blinks do not count
  it('two natural 120 ms blinks do not fire', () => {
    const run = play([open(300), both(120), open(200), both(120), open(300)]);
    expect(run.firedAt).toEqual([]);
  });

  // Validates: any closures shorter than minMs never fire, whatever the gaps
  it('property: closures shorter than 250 ms never fire, however many there are', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.integer({ min: 2, max: 24 }), fc.integer({ min: 1, max: 80 })), { minLength: 2, maxLength: 8 }),
        (blinks) => {
          const segs: Seg[] = [open(300)];
          for (const [d, g] of blinks) segs.push(both(d * 10), open(g * 10));
          expect(play(segs).firedAt).toEqual([]);
        },
      ),
      FC,
    );
  });

  // Validates: a natural blink between two valid closures does not break nor create a double blink on its own
  it('one valid closure followed by a natural blink does not fire', () => {
    const run = play([open(300), both(300), open(300), both(120), open(500)]);
    expect(run.firedAt).toEqual([]);
  });
});

describe('one-eye overlap (review-codex finding 5)', () => {
  // Validates: both closed at 0, right opens at ~33 ms, left at 300 ms, twice -> only ~30 ms of BOTH-eye time each
  it('both eyes close together but only one stays shut for 270 ms, twice: does NOT fire', () => {
    const wink = (): Seg[] => [both(30), { ms: 270, l: CLOSED, r: OPEN }, open(200)];
    const run = play([open(300), ...wink(), ...wink(), open(500)]);
    expect(run.firedAt).toEqual([]);
  });

  // Validates: same with the other eye staying shut
  it('the other eye staying shut instead does not turn it into a both-eye closure', () => {
    const rightStays: Seg[] = [both(30), { ms: 270, l: OPEN, r: CLOSED }, open(200)];
    expect(play([open(300), ...rightStays, ...rightStays, open(500)]).firedAt).toEqual([]);
  });

  // Validates: a real both-eye closure after such an overlap still counts
  it('a one-eye overlap before a real double blink does not stop it from firing', () => {
    const wink: Seg[] = [both(30), { ms: 270, l: CLOSED, r: OPEN }, open(200)];
    const run = play([open(300), ...wink, both(300), open(300), both(300), open(300)]);
    expect(run.firedAt).toHaveLength(1);
  });
});

describe('second closure may be long (review-codex finding 8)', () => {
  // Validates: gap measured to the START of the second closure; the closure may then last up to maxMs
  it('second closure of 1000 ms that starts 1000 ms after the first ended fires', () => {
    const run = play([open(300), both(300), open(1000), both(1000), open(300)]);
    expect(run.firedAt).toHaveLength(1);
  });

  // Validates: the exact case from the review: closure 0..300, closure 1300..1700 (gap 1000 < 1200)
  it('closure 0-300 ms then closure 1300-1700 ms fires', () => {
    const run = play([both(300), open(1000), both(400), open(300)]);
    expect(run.firedAt).toHaveLength(1);
  });

  // Validates: starting exactly at the gap limit still counts, starting after it does not
  it('a second closure that starts 1200 ms after the first end fires; 1210 ms does not', () => {
    expect(play([open(300), both(300), open(1200), both(300), open(300)]).firedAt).toHaveLength(1);
    expect(play([open(300), both(300), open(1210), both(300), open(300)]).firedAt).toEqual([]);
  });
});

describe('closures longer than maxMs reset (doubleBlink.ts header)', () => {
  // Validates: a 1.6 s hold (the cursor-lock gesture) never fires
  it('a 1.6 s both-eye hold alone never fires', () => {
    expect(play([open(500), both(1600), open(500)]).firedAt).toEqual([]);
  });

  // Validates: a closure over maxMs resets the pending first blink
  it('valid blink, then a 1.2 s closure, then one valid blink: does not fire; one more valid blink then fires', () => {
    const first = play([open(300), both(300), open(200), both(1200), open(200), both(300), open(300)]);
    expect(first.firedAt).toEqual([]);
    const second = play([both(300), open(400)], first.state, first.endMs);
    expect(second.firedAt).toHaveLength(1);
  });

  // Validates: any hold over 1000 ms never fires, with or without a valid blink before it
  it('property: a closure longer than 1000 ms never fires, with or without a valid first blink before it', () => {
    fc.assert(
      fc.property(fc.integer({ min: 101, max: 500 }), fc.boolean(), fc.integer({ min: 1, max: 100 }), (hold, withFirst, g) => {
        const segs: Seg[] = [open(300)];
        if (withFirst) segs.push(both(300), open(g * 10));
        segs.push(both(hold * 10), open(500));
        expect(play(segs).firedAt).toEqual([]);
      }),
      FC,
    );
  });
});

describe('refractory 1500 ms after firing (doubleBlink.ts header)', () => {
  const double = (): Seg[] => [both(300), open(300), both(300), open(300)];

  // Validates: a second double blink inside the refractory window is ignored
  it('a second double blink whose closures start less than 1500 ms after firing does not fire', () => {
    // First double blink fires at t = 1200; the second one's closures start at 1600 and 2200 (both < 1200 + 1500).
    const run = play([open(300), ...double(), open(100), ...double(), open(300)]);
    expect(run.firedAt).toEqual([1200]);
  });

  // Validates: after the refractory time the detector works again
  it('after the refractory time a new double blink fires again', () => {
    const run = play([open(300), ...double(), open(100), ...double(), open(2000), ...double(), open(300)]);
    expect(run.firedAt).toHaveLength(2);
    const [a, b] = run.firedAt as [number, number];
    expect(b - a).toBeGreaterThanOrEqual(DEFAULT_DOUBLE_BLINK_PARAMS.refractoryMs);
  });

  // Validates: the quiet period is exactly refractoryMs from the firing sample
  it('the firing sample sets a quiet period of refractoryMs', () => {
    const first = play([open(300), both(300), open(300), both(300), open(10)]);
    expect(first.firedAt).toHaveLength(1);
    expect(first.state.quietUntilMs).toBe(first.firedAt[0]! + DEFAULT_DOUBLE_BLINK_PARAMS.refractoryMs);
  });
});

describe('usable=false resets (doubleBlink.ts header)', () => {
  const unusable = (ms: number): Seg => ({ ms, l: CLOSED, r: CLOSED, usable: false });

  // Validates: face lost / turned away / head moving drops the state
  it('an unusable sample clears a pending first blink', () => {
    const run = play([open(300), both(300), open(200), unusable(30), open(100), both(300), open(300)]);
    expect(run.firedAt).toEqual([]);
  });

  // Validates: an unusable sample in the middle of the second closure drops it
  it('an unusable stretch in the middle of the second closure prevents the fire', () => {
    const run = play([open(300), both(300), open(300), both(150), unusable(20), both(150), open(300)]);
    expect(run.firedAt).toEqual([]);
  });

  // Validates: state after an unusable sample is the initial one
  it('state after an unusable sample has no closure and no pending blink', () => {
    const mid = play([open(100), both(100)]);
    expect(mid.state.closedSinceMs).not.toBeNull();
    const out = stepDoubleBlink(mid.state, { tMs: mid.endMs, left: OPEN, right: OPEN, usable: false });
    expect(out.fired).toBe(false);
    expect(out.state.closedSinceMs).toBeNull();
    expect(out.state.firstEndMs).toBeNull();
  });

  // Validates: a double blink right after the face comes back works
  it('after an unusable stretch a fresh double blink fires', () => {
    const run = play([open(100), unusable(100), open(200), both(300), open(300), both(300), open(300)]);
    expect(run.firedAt).toHaveLength(1);
  });
});
