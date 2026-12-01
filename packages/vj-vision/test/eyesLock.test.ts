// v7-T-lock [test] - regression tests for "closing the LEFT eye often locks the cursor" (owner report 2026-12-01).
// Validates: docs/build/v7/TASK-lock-fix.md required behaviours 1-3, docs/INTERACTION-FROZEN.md rows Click / Back / Lock
//            (gesture table unchanged):
//   (1) the lock fires only after BOTH eyes have been continuously closed for longCloseHoldMs; either eye reopening
//       (score < openBelow) resets the both-eye timer; the CLOSE_STAGGER_MS start rule is kept;
//   (2) a both-closed blip <= WINK_BLIP_MAX_MS during a one-eye hold does not cancel that hold (its 0.5 s click can
//       still fire once the other eye is clearly open); a longer co-squint disqualifies the wink for that closure;
//   (3) lockProgress follows the continuous both-eye timer.
// Sequences numbered 1-11 follow docs/build/v7/REPORT-lock-fix.md "Synthetic sequences for Kiro" (12 is covered by the
// untouched eyes.test.ts / eyeSides.test.ts suites).
// Interface source: packages/vj-vision/src/eyes.ts (stepEyes, lockProgress, winkProgress, WINK_BLIP_MAX_MS, CLOSE_STAGGER_MS).
// Time base: one camera sample per millisecond, so every threshold below is hit exactly. Times in the tests are
// relative to the start of the timeline (the first sample is time 0).
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import {
  CLOSE_STAGGER_MS, DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, WINK_BLIP_MAX_MS, lockProgress, stepEyes, winkProgress,
  type EyeGesture, type EyeGestureState,
} from '../src/eyes.ts';
import type { HeadSample } from '../src/types.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const BASE = 5000;
const OPEN = 0.05;
const CLOSED = 0.9;
const HOLD = DEFAULT_EYE_PARAMS.winkHoldMs;
const LOCK = DEFAULT_EYE_PARAMS.longCloseHoldMs;

/** A change of the (left, right) scores that applies from `at` ms until the next change. */
type Change = readonly [at: number, left: number, right: number];
interface Extra { readonly lostAt?: readonly number[]; readonly jawAt?: readonly number[] }
interface Hit { readonly at: number; readonly g: EyeGesture }
interface Trace { readonly hits: readonly Hit[]; readonly states: readonly EyeGestureState[] }

/** Runs a 1 ms timeline [0, endMs] (inclusive). Both eyes are open until the first change. */
function trace(changes: readonly Change[], endMs: number, extra: Extra = {}): Trace {
  let state = INITIAL_EYE_STATE;
  let ci = -1;
  const hits: Hit[] = [];
  const states: EyeGestureState[] = [];
  for (let t = 0; t <= endMs; t++) {
    while (ci + 1 < changes.length && changes[ci + 1]![0] <= t) ci++;
    const [, left, right] = ci < 0 ? [0, OPEN, OPEN] as const : changes[ci]!;
    const sample: HeadSample = {
      tMs: (BASE + t) as MonoMs,
      faceFound: !(extra.lostAt?.includes(t) ?? false),
      yawDeg: 0, pitchDeg: 0,
      jawOpen: extra.jawAt?.includes(t) ?? false ? 0.8 : 0,
      mouthStretch: 0, mouthPucker: 0,
      eyes: { left, right },
    };
    const r = stepEyes(state, sample, DEFAULT_EYE_PARAMS);
    state = r.state;
    states.push(state);
    if (r.gesture !== null) hits.push({ at: t, g: r.gesture });
  }
  return { hits, states };
}

const mirror = (changes: readonly Change[]): Change[] => changes.map(([at, l, r]) => [at, r, l] as const);
const kinds = (h: readonly Hit[]): string[] => h.map((x) => x.g.kind);
/** lockProgress at relative time t (null when no both-eye hold is counting). */
const lockAt = (tr: Trace, t: number): number | null => lockProgress(tr.states[t]!);

describe('v7 lock fix: sequence 1-2, left hold + right-eye blip keeps the Back click and never locks', () => {
  // Validates: TASK-lock-fix.md required behaviours 1 and 2; REPORT-lock-fix.md sequences 1 and 2.
  // Left closes at 0, right squints 200-300, left stays closed to 2000: exactly one left wink at 500, no lock.
  const seq1: Change[] = [[0, CLOSED, OPEN], [200, CLOSED, CLOSED], [300, CLOSED, OPEN]];

  it('seq 1: one left wink at 500 ms, no lock through 2000 ms, lock bar null from the right eye reopening (and mirrored)', () => {
    for (const [changes, side] of [[seq1, 'left'], [mirror(seq1), 'right']] as const) {
      const tr = trace(changes, 2000);
      expect(tr.hits).toHaveLength(1);
      expect(tr.hits[0]!.at).toBe(500);
      expect(tr.hits[0]!.g).toMatchObject({ kind: 'wink', side, onsetMs: BASE, tMs: BASE + 500 });
      for (let t = 300; t <= 2000; t++) expect(lockAt(tr, t)).toBeNull();
    }
  });

  it('seq 1: during the squint the bar counts from the squint start (not from the first eye), and resets when the eye opens', () => {
    const tr = trace(seq1, 400);
    expect(lockAt(tr, 199)).toBeNull(); // only one eye closed
    expect(lockAt(tr, 200)).toBe(0); // 200 ms after the first eye is beyond the 100 ms stagger: counts from the second eye
    expect(lockAt(tr, 299)).toBeCloseTo(99 / LOCK, 12);
    expect(lockAt(tr, 300)).toBeNull();
  });

  it('seq 2: a right-eye blip of exactly WINK_BLIP_MAX_MS (150) keeps the click; 151 ms disqualifies the wink for that closure', () => {
    expect(WINK_BLIP_MAX_MS).toBe(150);
    const blip = (len: number): Change[] => [[0, CLOSED, OPEN], [200, CLOSED, CLOSED], [200 + len, CLOSED, OPEN]];
    expect(kinds(trace(blip(150), 1800).hits)).toEqual(['wink']);
    expect(kinds(trace(blip(151), 1800).hits)).toEqual([]);
    expect(kinds(trace(mirror(blip(150)), 1800).hits)).toEqual(['wink']);
    expect(kinds(trace(mirror(blip(151)), 1800).hits)).toEqual([]);
  });

  it('seq 2: a blip that is still pending at the 500 ms deadline fires the click only when the other eye clearly reopens', () => {
    // right closes at 400 and reopens at 540 (140 ms): no click at 500 (other eye closed), click at 540
    const tr = trace([[0, CLOSED, OPEN], [400, CLOSED, CLOSED], [540, CLOSED, OPEN]], 1200);
    expect(tr.hits.map((h) => h.at)).toEqual([540]);
    expect(tr.hits[0]!.g).toMatchObject({ kind: 'wink', side: 'left', onsetMs: BASE });
    // the blip ends 151 ms after it started: never a click for this closure
    expect(trace([[0, CLOSED, OPEN], [400, CLOSED, CLOSED], [551, CLOSED, OPEN]], 1500).hits).toEqual([]);
  });

  it('seq 2: no click is possible while the squint is pending (a wink bar is not shown for a closed other eye)', () => {
    const tr = trace([[0, CLOSED, OPEN], [400, CLOSED, CLOSED], [540, CLOSED, OPEN]], 600);
    for (let t = 400; t < 540; t++) expect(winkProgress(tr.states[t]!)).toBeNull();
    expect(tr.hits.some((h) => h.at < 540)).toBe(false);
  });
});

describe('v7 lock fix: sequences 3-6, the lock timer runs only while BOTH eyes are continuously closed', () => {
  // Validates: TASK-lock-fix.md required behaviours 1 and 3; REPORT-lock-fix.md sequences 3, 4, 5, 6.

  it('seq 3: both eyes closed from 0 and held: nothing before 1500 ms, exactly one lock at 1500, nothing while held or on reopening', () => {
    const tr = trace([[0, CLOSED, CLOSED], [3000, OPEN, OPEN]], 3500);
    expect(tr.hits).toHaveLength(1);
    expect(tr.hits[0]!.at).toBe(LOCK);
    expect(tr.hits[0]!.g).toMatchObject({ kind: 'long-close', onsetMs: BASE, tMs: BASE + LOCK });
    expect(lockAt(tr, 750)).toBe(0.5);
    expect(lockAt(tr, LOCK - 1)).toBeLessThan(1);
    expect(lockAt(tr, LOCK)).toBeNull(); // a fired closure shows no bar
  });

  it('seq 4: both closed, then ONE eye opens at 1000 and the other stays closed for 3000 ms: no lock, no wink, bar null from the reopening', () => {
    for (const changes of [
      [[0, CLOSED, CLOSED], [1000, CLOSED, OPEN]],
      [[0, CLOSED, CLOSED], [1000, OPEN, CLOSED]],
    ] as const) {
      const tr = trace(changes, 3500);
      expect(tr.hits).toEqual([]);
      expect(lockAt(tr, 999)).toBeCloseTo(999 / LOCK, 12);
      for (let t = 1000; t <= 3500; t++) {
        expect(lockAt(tr, t)).toBeNull();
        expect(winkProgress(tr.states[t]!)).toBeNull(); // a both-eye closure never turns into a wink
      }
    }
  });

  it('seq 5: right opens at 1000 and closes again at 1100: the bar restarts at 0 and the lock fires at 2600, not 1500', () => {
    const tr = trace([[0, CLOSED, CLOSED], [1000, CLOSED, OPEN], [1100, CLOSED, CLOSED]], 3000);
    expect(tr.hits).toHaveLength(1);
    expect(tr.hits[0]!.at).toBe(1100 + LOCK);
    expect(tr.hits[0]!.g.kind).toBe('long-close');
    expect(lockAt(tr, 1099)).toBeNull();
    expect(lockAt(tr, 1100)).toBe(0);
    expect(lockAt(tr, 1100 + 750)).toBe(0.5);
    expect(trace([[0, CLOSED, CLOSED], [1000, CLOSED, OPEN], [1100, CLOSED, CLOSED]], 2599).hits).toEqual([]);
  });

  it('seq 6: the first eye leads by 99 / 100 ms: timer counts from the first eye (1500); 101 / 132 ms: from the second eye', () => {
    expect(CLOSE_STAGGER_MS).toBe(100);
    for (const lead of [99, 100, 101, 132]) {
      const expected = lead <= CLOSE_STAGGER_MS ? LOCK : lead + LOCK;
      for (const changes of [
        [[0, CLOSED, OPEN], [lead, CLOSED, CLOSED]],
        mirror([[0, CLOSED, OPEN], [lead, CLOSED, CLOSED]]),
      ] as const) {
        const tr = trace(changes, expected + 200);
        expect(kinds(tr.hits), `lead ${lead}`).toEqual(['long-close']);
        expect(tr.hits[0]!.at, `lead ${lead}`).toBe(expected);
        expect(tr.hits[0]!.g.onsetMs).toBe(BASE); // onset stays the first closing eye
      }
    }
  });

  it('seq 6: an interrupted both-eye timer restarted inside the first 100 ms does not reuse the stagger allowance', () => {
    // left 0; right closes at 50 (inside the stagger) and opens at 60; right closes again at 90: restart counts from 90
    const tr = trace([[0, CLOSED, OPEN], [50, CLOSED, CLOSED], [60, CLOSED, OPEN], [90, CLOSED, CLOSED]], 2200);
    expect(kinds(tr.hits)).toEqual(['long-close']);
    expect(tr.hits[0]!.at).toBe(90 + LOCK);
    expect(tr.hits[0]!.g.onsetMs).toBe(BASE);
  });
});

describe('v7 lock fix: sequence 7, hysteresis band and threshold equality', () => {
  // Validates: TASK-lock-fix.md required behaviours 1 and 2 with closedAbove = 0.55, openBelow = 0.35 (eyes.ts params);
  //            REPORT-lock-fix.md sequence 7.
  const { closedAbove, openBelow } = DEFAULT_EYE_PARAMS;

  it('a running both-eye timer survives scores in the hysteresis band and resets below openBelow (equality at 0.35 does not reset)', () => {
    // score exactly openBelow is NOT below it: the timer survives, the lock fires at 1500
    for (const r of [0.4, openBelow]) {
      const tr = trace([[0, CLOSED, CLOSED], [500, CLOSED, r]], 1700);
      expect(tr.hits.map((h) => h.at), `right ${r}`).toEqual([LOCK]);
    }
    // just below openBelow: the eye is open, the timer is cleared, no lock
    expect(trace([[0, CLOSED, CLOSED], [500, CLOSED, openBelow - 0.001]], 3000).hits).toEqual([]);
    expect(lockAt(trace([[0, CLOSED, CLOSED], [500, CLOSED, openBelow - 0.001]], 600), 500)).toBeNull();
  });

  it('starting a both-eye timer needs BOTH scores above closedAbove: exactly 0.55 does not start it, 0.551 does', () => {
    expect(kinds(trace([[0, CLOSED, closedAbove]], 2000).hits)).not.toContain('long-close');
    const tr = trace([[0, CLOSED, closedAbove + 0.001]], 2000);
    expect(kinds(tr.hits)).toEqual(['long-close']);
    expect(tr.hits[0]!.at).toBe(LOCK);
  });

  it('a co-squint that stays in the hysteresis band cannot fire the click while pending, and must reopen below 0.35 within 150 ms', () => {
    // right: 0.9 at 100, then 0.4 (in the band) from 110
    const pending = (reopenAt: number): Change[] => [[0, CLOSED, OPEN], [100, CLOSED, CLOSED], [110, CLOSED, 0.4], [reopenAt, CLOSED, OPEN]];
    // reopening at 250 = 100 + 150: still a blip, the click fires at 500
    const ok = trace(pending(250), 1000);
    expect(ok.hits.map((h) => h.at)).toEqual([HOLD]);
    for (let t = 110; t < 250; t++) expect(winkProgress(ok.states[t]!)).toBeNull();
    // reopening at 251 = 151 ms after the squint started: no click
    expect(trace(pending(251), 1500).hits).toEqual([]);
    // never reopening below 0.35 (stays in the band): the click stays blocked for the whole closure. (The lock timer
    // started by the single >0.55 sample is kept alive by hysteresis and fires at 1500 ms: see REPORT-lock-tests.md,
    // concern C1. That is the documented design of TASK-lock-fix.md behaviour 1, so it is not asserted here.)
    expect(kinds(trace([[0, CLOSED, OPEN], [100, CLOSED, CLOSED], [110, CLOSED, 0.4]], 3000).hits)).not.toContain('wink');
  });
});

describe('v7 lock fix: sequences 8-9, repeated squints and a swapped closed eye', () => {
  // Validates: TASK-lock-fix.md required behaviours 1 and 2; REPORT-lock-fix.md sequences 8 and 9.

  it('seq 8: several short co-squints during a left hold never add up to a lock; the click still fires once', () => {
    const squint = (start: number): Change[] => [[start, CLOSED, CLOSED], [start + 100, CLOSED, OPEN]];
    const changes: Change[] = [[0, CLOSED, OPEN], ...squint(150), ...squint(300), ...squint(1000), ...squint(1200), ...squint(1500)];
    for (const c of [changes, mirror(changes)]) {
      const tr = trace(c, 3500);
      expect(kinds(tr.hits)).toEqual(['wink']);
      expect(tr.hits[0]!.at).toBe(HOLD);
    }
  });

  it('seq 8: a single long co-squint (400 ms) never becomes a wink afterwards, and the lock timer is cleared when the eye reopens', () => {
    const tr = trace([[0, CLOSED, OPEN], [200, CLOSED, CLOSED], [600, CLOSED, OPEN]], 3500);
    expect(tr.hits).toEqual([]);
    for (let t = 600; t <= 3500; t++) expect(lockAt(tr, t)).toBeNull();
  });

  it('seq 9: the original eye opens during the blip while the other eye stays closed: no wink, no lock (either side)', () => {
    const changes: Change[] = [[0, CLOSED, OPEN], [200, CLOSED, CLOSED], [300, OPEN, CLOSED]];
    for (const c of [changes, mirror(changes)]) {
      const tr = trace(c, 3500);
      expect(tr.hits).toEqual([]);
      for (let t = 300; t <= 3500; t++) {
        expect(lockAt(tr, t)).toBeNull();
        expect(winkProgress(tr.states[t]!)).toBeNull();
      }
    }
  });
});

describe('v7 lock fix: sequence 10, one gesture per closure', () => {
  // Validates: TASK-lock-fix.md required behaviour 1 plus the existing "one gesture per closure" rule; REPORT sequence 10.
  it('click already fired, then both eyes held for over 1500 ms: no lock from that closure; after reopening a new hold locks once', () => {
    const tr = trace([
      [0, CLOSED, OPEN], // left hold: click at 500
      [600, CLOSED, CLOSED], // right joins and everything stays closed for 2.4 s
      [3000, OPEN, OPEN],
      [3200, CLOSED, CLOSED], // a new both-eye hold
      [5000, OPEN, OPEN],
    ], 5400);
    expect(tr.hits.map((h) => [h.g.kind, h.at])).toEqual([['wink', HOLD], ['long-close', 3200 + LOCK]]);
    for (let t = 600; t < 3000; t++) expect(lockAt(tr, t)).toBeNull();
  });
});

describe('v7 lock fix: sequence 11, guards still drop the closure (no tail gesture after recovery)', () => {
  // Validates: existing needOpen guard (Codex v5 #10) is preserved by the lock fix; REPORT-lock-fix.md sequence 11.
  it('tracking lost during a blip: the left hold that continues afterwards fires nothing (no click, no lock)', () => {
    const tr = trace([[0, CLOSED, OPEN], [200, CLOSED, CLOSED], [300, CLOSED, OPEN]], 3000, { lostAt: [350] });
    expect(tr.hits).toEqual([]);
  });

  it('tracking lost during a both-eye hold: no lock from the tail after recovery; a fresh hold after reopening locks', () => {
    const cut = trace([[0, CLOSED, CLOSED]], 3500, { lostAt: [800] });
    expect(cut.hits).toEqual([]);
    const fresh = trace([[0, CLOSED, CLOSED], [900, OPEN, OPEN], [1000, CLOSED, CLOSED]], 3000, { lostAt: [800] });
    expect(fresh.hits.map((h) => h.at)).toEqual([1000 + LOCK]);
  });

  it('jaw opening during a blip drops the closure: nothing fires from its tail', () => {
    const tr = trace([[0, CLOSED, OPEN], [200, CLOSED, CLOSED], [300, CLOSED, OPEN]], 3000, { jawAt: [350] });
    expect(tr.hits).toEqual([]);
  });
});

describe('v7 lock fix: properties', () => {
  // Validates: TASK-lock-fix.md required behaviours 1 and 2.
  const peak = fc.double({ min: 0.56, max: 1, noNaN: true });

  it('P-eye-lock-fix-no-lock: a one-eye hold with a right-eye blip <= WINK_BLIP_MAX_MS never produces long-close (either side)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 3000 }), // blip start relative to the hold start
      fc.integer({ min: 1, max: WINK_BLIP_MAX_MS }),
      fc.integer({ min: 500, max: 3500 }), // hold length
      peak,
      fc.boolean(),
      (start, len, holdMs, blipLevel, flip) => {
        const base: Change[] = [[0, CLOSED, OPEN], [start, CLOSED, blipLevel], [start + len, CLOSED, OPEN], [Math.max(holdMs, start + len + 1), OPEN, OPEN]];
        const sorted = [...base].sort((a, b) => a[0] - b[0]);
        // drop duplicate timestamps (a blip starting at 0 replaces the first change)
        const changes = sorted.filter((c, i) => i === sorted.length - 1 || sorted[i + 1]![0] !== c[0]);
        const tr = trace(flip ? mirror(changes) : changes, Math.max(holdMs, start + len + 1) + 50);
        expect(kinds(tr.hits)).not.toContain('long-close');
      },
    ), FC);
  });

  it('P-eye-lock-fix-click-survives: a blip <= 150 ms that starts after the first eye still gives exactly one click, at max(500, blip end) (500 if the blip starts after 500)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 1500 }),
      fc.integer({ min: 1, max: WINK_BLIP_MAX_MS }),
      peak,
      fc.boolean(),
      (start, len, blipLevel, flip) => {
        const end = start + len;
        // a squint starting after 500 ms finds the click already fired; a squint pending at 500 ms delays it to its end
        const fireAt = start > HOLD ? HOLD : Math.max(HOLD, end);
        const changes: Change[] = [[0, CLOSED, OPEN], [start, CLOSED, blipLevel], [end, CLOSED, OPEN]];
        const tr = trace(flip ? mirror(changes) : changes, fireAt + 300);
        expect(tr.hits.map((h) => [h.g.kind, h.at])).toEqual([['wink', fireAt]]);
      },
    ), FC);
  });

  it('P-eye-lock-fix-long-blip: a co-squint longer than 150 ms (up to 600 ms) during a left hold fires nothing at all (no click, no lock)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: HOLD }), // starts before the click can fire (a squint after the click does not matter)
      fc.integer({ min: WINK_BLIP_MAX_MS + 1, max: 600 }),
      peak,
      fc.boolean(),
      (start, len, blipLevel, flip) => {
        const changes: Change[] = [[0, CLOSED, OPEN], [start, CLOSED, blipLevel], [start + len, CLOSED, OPEN]];
        const tr = trace(flip ? mirror(changes) : changes, start + len + 2500);
        expect(tr.hits).toEqual([]);
      },
    ), FC);
  });

  it('P-eye-lock-fix-timer: the lock fires exactly when both eyes have been continuously closed for 1500 ms after the last reopening', () => {
    fc.assert(fc.property(
      fc.integer({ min: 200, max: 1400 }), // first both-eye run, shorter than 1500 ms
      fc.integer({ min: 1, max: 400 }), // one eye reopened for this long
      fc.boolean(),
      (firstRun, gap, rightOpens) => {
        const restart = firstRun + gap;
        const mid: Change = rightOpens ? [firstRun, CLOSED, OPEN] : [firstRun, OPEN, CLOSED];
        const tr = trace([[0, CLOSED, CLOSED], mid, [restart, CLOSED, CLOSED]], restart + LOCK + 300);
        expect(tr.hits.map((h) => [h.g.kind, h.at])).toEqual([['long-close', restart + LOCK]]);
      },
    ), FC);
  });
});

describe('v7 lock fix: C1 regression, a one-eye hold followed by a half squint of the other eye never locks (strictBoth)', () => {
  // Validates: docs/build/v7/REPORT-lock-tests.md concern C1 (fixed by the coordinator in eyes.ts `strictBoth`);
  //            docs/INTERACTION-FROZEN.md row "Lock": BOTH eyes closed. Owner 2026-12-01: left-eye hold locked by accident.
  // A closure that BEGAN as a one-eye hold needs both scores above closedAbove for the whole lock timer. A closure that
  // BEGAN with both eyes closed keeps the hysteresis band (0.35 .. 0.55).
  const { closedAbove, openBelow } = DEFAULT_EYE_PARAMS;

  it('left held 0.9 from 0; right 0.9 at 100 then 0.4 from 110 to 3000 ms: no long-close (and mirrored)', () => {
    const changes: Change[] = [[0, CLOSED, OPEN], [100, CLOSED, CLOSED], [110, CLOSED, 0.4]];
    for (const c of [changes, mirror(changes)]) {
      const tr = trace(c, 3000);
      expect(kinds(tr.hits)).not.toContain('long-close');
      // the lock bar is not counting while the right eye rests in the band
      for (let t = 111; t <= 3000; t++) expect(lockAt(tr, t), `t=${t}`).toBeNull();
    }
  });

  it('the same trace with the right eye resting exactly at closedAbove or just under it never locks either', () => {
    for (const rest of [closedAbove, closedAbove - 0.001, openBelow, openBelow + 0.001]) {
      for (const flip of [false, true]) {
        const changes: Change[] = [[0, CLOSED, OPEN], [100, CLOSED, CLOSED], [110, CLOSED, rest]];
        const tr = trace(flip ? mirror(changes) : changes, 3000);
        expect(kinds(tr.hits), `rest ${rest} flip ${flip}`).not.toContain('long-close');
      }
    }
  });

  it('a one-eye hold that stays in the band from the first spike on a later squint also never locks', () => {
    // right opens fully, then a spike above 0.55 at 800 ms, then rests at 0.45 to the end
    const tr = trace([[0, CLOSED, OPEN], [800, CLOSED, CLOSED], [805, CLOSED, 0.45]], 4000);
    expect(kinds(tr.hits)).not.toContain('long-close');
  });

  it('a closure that STARTS with both eyes closed keeps hysteresis: right dropping to 0.4 still locks at 1500 ms (and mirrored)', () => {
    const changes: Change[] = [[0, CLOSED, CLOSED], [500, CLOSED, 0.4]];
    for (const c of [changes, mirror(changes)]) {
      const tr = trace(c, 1700);
      expect(tr.hits.map((h) => [h.g.kind, h.at])).toEqual([['long-close', LOCK]]);
    }
  });

  it('P-eye-lock-fix-strict-both: left hold, right spike of 1..30 ms then any rest score in [0.35, 0.55], either side: never long-close', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 1200 }), // spike start
      fc.integer({ min: 1, max: 30 }), // spike length
      fc.integer({ min: 350, max: 550 }).map((n) => n / 1000), // rest score
      fc.boolean(),
      (start, len, rest, flip) => {
        const changes: Change[] = [[0, CLOSED, OPEN], [start, CLOSED, CLOSED], [start + len, CLOSED, rest]];
        const tr = trace(flip ? mirror(changes) : changes, start + len + LOCK + 500);
        expect(kinds(tr.hits)).not.toContain('long-close');
      },
    ), FC);
  });
});
