// v4-T7 [test] - @vj/vision eye gestures (stepEyes, normaliseEyes).
// Validates: docs/INTERACTION-FROZEN.md (owner 2026-12-01, supersedes the v4 quick wink): ONE eye held closed for
//            winkHoldMs = 500 ms = click ("chot"), fired WHILE the eye is still closed, once per closure, with a
//            progress bar (winkProgress); the other eye counts as open below otherOpenBelow = 0.5; quick one-eye
//            closures (< 500 ms) fire nothing; and (owner 2026-12-01, after real use: "Lock" row) BOTH eyes held
//            closed longCloseHoldMs = 1500 ms = lock toggle, fired ONCE WHILE STILL CLOSED (holding longer or reopening
//            fires nothing more; blinks < 1.5 s fire nothing; owner 2026-12-01: 0.8 s locked by accident), with lockProgress 0..1 for the bar; natural blinks never fire,
//            expression / head-pose / head-speed guards, 600 ms refractory,
//            per-user range normalisation with channel swap.
// Interface source: packages/vj-vision/src/eyes.ts (DEFAULT_EYE_PARAMS, stepEyes, winkProgress, lockProgress, normaliseEyes, INITIAL_EYE_STATE).
// Seeds: fast-check seed 42 everywhere.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import {
  CLOSE_STAGGER_MS, DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, lockProgress, normaliseEyes, stepEyes, winkProgress,
  type EyeGesture, type EyeGestureState, type EyeProfile,
} from '../src/eyes.ts';
import type { HeadSample } from '../src/types.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STEP = 33; // ms per camera frame
const T0 = 1000;
const OPEN = 0.05;
const ms = (n: number): MonoMs => n as MonoMs;

interface Extra { yaw?: number; pitch?: number; jaw?: number; smile?: number }
type Frame = readonly [left: number, right: number];

/** One HeadSample per frame, tMs = T0 + STEP * index. */
function samplesOf(frames: readonly Frame[], extra: Extra | ((i: number) => Extra) = {}): HeadSample[] {
  return frames.map(([left, right], i) => {
    const e = typeof extra === 'function' ? extra(i) : extra;
    return {
      tMs: ms(T0 + STEP * i), faceFound: true,
      yawDeg: e.yaw ?? 0, pitchDeg: e.pitch ?? 0,
      jawOpen: e.jaw ?? 0, mouthStretch: 0, mouthPucker: 0,
      eyes: { left, right, ...(e.smile === undefined ? {} : { smile: e.smile }) },
    };
  });
}

const rep = (n: number, f: Frame): Frame[] => Array.from({ length: n }, () => f);
const open = (n: number): Frame[] => rep(n, [OPEN, OPEN]);
const timeAt = (frameIndex: number): number => T0 + STEP * frameIndex;

/** A one-eye wink: the closed eye is `peak`, the other stays at `other`. Ramped closes pass through 0.6 and 0.3. */
function wink(side: 'left' | 'right', n: number, other = OPEN, peak = 0.9, ramped = false): Frame[] {
  const f = (v: number): Frame => (side === 'left' ? [v, other] : [other, v]);
  return ramped ? [f(0.6), ...rep(n, f(peak)), f(0.6)] : rep(n, f(peak));
}

/** A both-eye closure of n frames; `lag` makes the right eye follow the left by one frame (natural asymmetry). */
function blink(n: number, lag = false): Frame[] {
  if (!lag) return rep(n, [0.9, 0.9]);
  return [[0.9, OPEN], ...rep(n - 1, [0.9, 0.9] as Frame), [OPEN, 0.9]];
}

function run(
  samples: readonly HeadSample[],
  neutral?: Readonly<{ yawDeg: number; pitchDeg: number }>,
): EyeGesture[] {
  let state = INITIAL_EYE_STATE;
  const out: EyeGesture[] = [];
  for (const s of samples) {
    const r = stepEyes(state, s, DEFAULT_EYE_PARAMS, neutral);
    state = r.state;
    if (r.gesture !== null) out.push(r.gesture);
  }
  return out;
}

/** Gestures with the index of the sample that produced them. */
function runAt(samples: readonly HeadSample[]): { i: number; g: EyeGesture }[] {
  let state = INITIAL_EYE_STATE;
  const out: { i: number; g: EyeGesture }[] = [];
  samples.forEach((s, i) => {
    const r = stepEyes(state, s, DEFAULT_EYE_PARAMS);
    state = r.state;
    if (r.gesture !== null) out.push({ i, g: r.gesture });
  });
  return out;
}

/** The detector state after each sample (for winkProgress). */
function statesOf(samples: readonly HeadSample[]): EyeGestureState[] {
  let state = INITIAL_EYE_STATE;
  return samples.map((s) => {
    state = stepEyes(state, s, DEFAULT_EYE_PARAMS).state;
    return state;
  });
}

/**
 * Frame arithmetic for the hold click (33 ms per frame, winkHoldMs 500): the closure starts at the first closed frame
 * (index 0); the first frame with t - start >= 500 is index 16 (528 ms), so 16 closed frames (495 ms) fire nothing
 * and 17 fire at index 16.
 */
const HOLD_FIRE_IDX = 16;
const HOLD_N = HOLD_FIRE_IDX + 1;
/**
 * Frame arithmetic for the lock hold (longCloseHoldMs 1500): the first frame with t - from >= 1500 is index 46 (1518 ms;
 * index 45 is 1485 ms), so 46 closed frames (1485 ms at the last one) fire nothing and 47 fire at index 46, while still closed.
 */
const LOCK_FIRE_IDX = 46;
const LOCK_N = LOCK_FIRE_IDX + 1;

describe('natural blinks (debate v4 verdict 4: never fire by accident)', () => {
  // Validates: debate v4 verdict 4 / eyes.ts header "natural blinks come every ~3-4 s"
  it('P-eye-natural: both-eye blinks of 80-300 ms every 2-5 s fire nothing, with or without right-eye lag', () => {
    fc.assert(fc.property(
      fc.array(fc.record({
        gapMs: fc.integer({ min: 2000, max: 5000 }),
        durMs: fc.integer({ min: 80, max: 300 }),
        lag: fc.boolean(),
        ramp: fc.boolean(),
      }), { minLength: 1, maxLength: 8 }),
      (blinks) => {
        const frames: Frame[] = open(10);
        for (const b of blinks) {
          const n = Math.max(2, Math.round(b.durMs / STEP));
          if (b.ramp) frames.push([0.5, 0.5]);
          frames.push(...blink(n, b.lag));
          if (b.ramp) frames.push([0.5, 0.5]);
          frames.push(...open(Math.round(b.gapMs / STEP)));
        }
        expect(run(samplesOf(frames))).toEqual([]);
      },
    ), FC);
  });
});

describe('wink hold (frozen interaction: one eye held closed 500 ms = click, fired while still closed)', () => {
  it('winkHoldMs replaces winkMinMs / winkMaxMs and is 500 ms', () => {
    expect(DEFAULT_EYE_PARAMS.winkHoldMs).toBe(500);
    expect('winkMinMs' in DEFAULT_EYE_PARAMS).toBe(false);
    expect('winkMaxMs' in DEFAULT_EYE_PARAMS).toBe(false);
  });

  // Validates: INTERACTION-FROZEN.md "Click": hold ONE eye closed 0.5 s; fires while held, onsetMs = closure start
  it('P-eye-wink-hold: a one-eye hold of >= 500 ms fires once WHILE closed, with side, onset and the 500 ms frame', () => {
    fc.assert(fc.property(
      fc.constantFrom('left' as const, 'right' as const),
      fc.integer({ min: HOLD_N, max: 80 }),
      fc.double({ min: 0, max: 0.49, noNaN: true }), // otherOpenBelow = 0.5
      fc.double({ min: 0.8, max: 1, noNaN: true }),
      (side, n, other, peak) => {
        const lead = 6;
        const hits = runAt(samplesOf([...open(lead), ...wink(side, n, other, peak), ...open(8)]));
        expect(hits).toHaveLength(1); // one click per closure, and the opening fires nothing more
        const { i, g: w } = hits[0]!;
        expect(w.kind).toBe('wink');
        if (w.kind !== 'wink') return;
        expect(w.side).toBe(side);
        expect(w.onsetMs).toBe(timeAt(lead));
        expect(w.tMs).toBe(timeAt(lead + HOLD_FIRE_IDX)); // first frame with t - start >= 500 ms
        expect(i).toBe(lead + HOLD_FIRE_IDX);
        expect(i).toBeLessThan(lead + n); // fired before the eye opened
        expect(w.tMs - w.onsetMs).toBeGreaterThanOrEqual(DEFAULT_EYE_PARAMS.winkHoldMs);
      },
    ), FC);
  });

  it('unit: a hold fires at 500 ms while closed: 495 ms (16 frames) fires nothing, 528 ms (17 frames) fires', () => {
    expect(run(samplesOf([...open(6), ...wink('left', HOLD_N - 1), ...open(8)]))).toEqual([]);
    const hits = runAt(samplesOf([...open(6), ...wink('left', HOLD_N), ...open(8)]));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.i).toBe(6 + HOLD_N - 1); // the last closed frame, before any opening frame
  });

  it('unit: a 300 ms one-eye closure (10 frames) fires nothing', () => {
    for (const side of ['left', 'right'] as const) {
      expect(run(samplesOf([...open(6), ...wink(side, 10), ...open(8)]))).toEqual([]);
    }
  });

  // Validates: frozen interaction "Quick winks no longer click"
  it('P-eye-quick-wink: any clean one-eye closure under 500 ms (1-16 frames) fires nothing, whatever the side or depth', () => {
    fc.assert(fc.property(
      fc.constantFrom('left' as const, 'right' as const),
      fc.integer({ min: 1, max: HOLD_N - 1 }),
      fc.double({ min: 0, max: 0.34, noNaN: true }),
      fc.double({ min: 0.8, max: 1, noNaN: true }),
      fc.boolean(),
      (side, n, other, peak, ramped) => {
        // a ramped closure adds two 0.6 frames to the closed span, so keep the whole span under 500 ms
        const len = ramped ? Math.min(n, HOLD_N - 3) : n;
        expect(run(samplesOf([...open(6), ...wink(side, len, other, peak, ramped), ...open(8)]))).toEqual([]);
      },
    ), FC);
  });

  it('P-eye-wink-once: a hold of any length gives exactly one click, and the closure ending fires nothing (not a long-close)', () => {
    fc.assert(fc.property(fc.integer({ min: HOLD_N, max: 120 }), (n) => {
      const g = run(samplesOf([...open(6), ...wink('right', n), ...open(8)]));
      expect(g.map((e) => e.kind)).toEqual(['wink']);
    }), FC);
  });

  it('after the click fired, the other eye closing too and then opening fires nothing more (no long-close)', () => {
    const frames = [...open(6), ...wink('left', HOLD_N), ...rep(25, [0.9, 0.9] as Frame), ...open(8)];
    expect(run(samplesOf(frames)).map((e) => e.kind)).toEqual(['wink']);
  });

  it('P-eye-wink-squint: a ramped hold with the other eye up to 0.25 (co-squint) still fires once, while closed', () => {
    fc.assert(fc.property(
      fc.constantFrom('left' as const, 'right' as const),
      fc.integer({ min: HOLD_N, max: 40 }),
      fc.double({ min: 0, max: 0.25, noNaN: true }),
      (side, n, other) => {
        const frames = [...open(6), ...wink(side, n, other, 0.95, true), ...rep(1, [0.3, 0.3] as Frame), ...open(8)];
        const hits = runAt(samplesOf(frames));
        expect(hits).toHaveLength(1);
        const w = hits[0]!.g;
        expect(w.kind === 'wink' && w.side === side).toBe(true);
        expect(hits[0]!.i).toBeLessThan(6 + n + 2); // before the eye reopened
      },
    ), FC);
  });

  it('otherOpenBelow is 0.5 (owner 2026-12-01: the other eye often squints a little)', () => {
    expect(DEFAULT_EYE_PARAMS.otherOpenBelow).toBe(0.5);
  });

  it('"clean" hold: the other eye must read open (< 0.5): 0.34 and 0.49 fire, 0.5 (squinting) and 0.7 (closed) do not', () => {
    expect(run(samplesOf([...open(6), ...wink('left', 20, 0.34), ...open(8)]))).toHaveLength(1);
    expect(run(samplesOf([...open(6), ...wink('left', 20, 0.40), ...open(8)]))).toHaveLength(1); // was blocked at 0.35
    expect(run(samplesOf([...open(6), ...wink('left', 20, 0.49), ...open(8)]))).toHaveLength(1);
    expect(run(samplesOf([...open(6), ...wink('left', 20, 0.5), ...open(8)]))).toEqual([]);
    // other eye closed too: it is a both-eye closure (held 660 ms: under the 1.5 s lock hold), never a click
    expect(run(samplesOf([...open(6), ...wink('left', 20, 0.7), ...open(8)]))).toEqual([]);
  });

  it('margin: the closed eye must exceed the other by 0.3 (0.65 vs 0.34 fires; 0.6 vs 0.34 does not)', () => {
    expect(run(samplesOf([...open(6), ...wink('right', 20, 0.34, 0.65), ...open(8)]))).toHaveLength(1);
    expect(run(samplesOf([...open(6), ...wink('right', 20, 0.34, 0.6), ...open(8)]))).toEqual([]);
  });

  // Validates: "a hold that turns into both eyes before 500 ms fires no click"
  it('P-eye-hold-turns-both: a hold that becomes both eyes before 500 ms fires no click, however long both stay closed', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: HOLD_N - 1 }), // one-eye frames (33-528 ms from closure start)
      fc.integer({ min: 1, max: 80 }),
      fc.constantFrom('left' as const, 'right' as const),
      (oneN, bothN, side) => {
        // the second eye closes at frame oneN (< 500 ms after the first eye): the hold is no longer clean
        const g = run(samplesOf([...open(6), ...wink(side, oneN), ...rep(bothN, [0.9, 0.9] as Frame), ...open(8)]));
        expect(g.filter((e) => e.kind === 'wink')).toEqual([]);
      },
    ), FC);
  });

  it('a wink that turns into a both-eye closure is not a wink (3 one-eye frames, 4 both-eye frames)', () => {
    const frames = [...open(6), ...wink('left', 3), ...rep(4, [0.9, 0.9] as Frame), ...open(8)];
    expect(run(samplesOf(frames))).toEqual([]);
  });

  it('a hold interrupted by an unusable frame (face lost) before 500 ms fires no click for the rest of that closure', () => {
    const samples = samplesOf([...open(6), ...wink('left', 40), ...open(8)]).map((x, i) => (i === 6 + 8 ? { ...x, faceFound: false } : x));
    expect(run(samples)).toEqual([]);
  });

  it('samples without eyes or without a face never fire and do not throw', () => {
    const base = samplesOf([...open(6), ...wink('left', 24), ...open(8)]);
    expect(run(base.map((s) => ({ ...s, eyes: undefined })))).toEqual([]);
    expect(run(base.map((s) => ({ ...s, faceFound: false })))).toEqual([]);
  });
});

describe('winkProgress (bar beside the cursor)', () => {
  // Validates: eyes.ts winkProgress: {side, progress 0..1} during a clean one-eye hold, null otherwise or after firing.
  it('is null before any closure, with eyes open, and for the initial state', () => {
    expect(winkProgress(INITIAL_EYE_STATE)).toBeNull();
    expect(statesOf(samplesOf(open(10))).map((st) => winkProgress(st))).toEqual(Array(10).fill(null));
  });

  it('P-eye-wink-progress: during a hold, progress = (t - start) / 500 on the closed side, never outside [0, 1]', () => {
    fc.assert(fc.property(
      fc.constantFrom('left' as const, 'right' as const),
      fc.integer({ min: 1, max: HOLD_N - 1 }),
      (side, n) => {
        const lead = 5;
        const states = statesOf(samplesOf([...open(lead), ...wink(side, n), ...open(4)]));
        states.slice(0, lead).forEach((st) => expect(winkProgress(st)).toBeNull());
        for (let j = 0; j < n; j++) {
          const p = winkProgress(states[lead + j]!);
          expect(p).not.toBeNull();
          expect(p!.side).toBe(side);
          expect(p!.progress).toBeCloseTo((STEP * j) / DEFAULT_EYE_PARAMS.winkHoldMs, 12);
          expect(p!.progress).toBeGreaterThanOrEqual(0);
          expect(p!.progress).toBeLessThanOrEqual(1);
        }
        // the closure ended without a click: nothing to show
        expect(winkProgress(states[lead + n]!)).toBeNull();
      },
    ), FC);
  });

  it('progress is monotonic non-decreasing during a hold and reaches the last value below 1 just before the click', () => {
    const states = statesOf(samplesOf([...open(5), ...wink('left', 30), ...open(4)]));
    const vals = states.slice(5, 5 + HOLD_FIRE_IDX).map((st) => winkProgress(st)!.progress);
    for (let k = 1; k < vals.length; k++) expect(vals[k]!).toBeGreaterThan(vals[k - 1]!);
    expect(vals[0]).toBe(0);
    expect(vals[vals.length - 1]!).toBeCloseTo((STEP * (HOLD_FIRE_IDX - 1)) / 500, 12); // 495 ms -> 0.99
    expect(vals[vals.length - 1]!).toBeLessThan(1);
  });

  it('is null from the frame that fires the click until the eye opens (a fired closure shows no bar), and after it', () => {
    const lead = 5;
    const n = 30;
    const states = statesOf(samplesOf([...open(lead), ...wink('right', n), ...open(4)]));
    for (let j = HOLD_FIRE_IDX; j <= n + 3; j++) expect(winkProgress(states[lead + j]!)).toBeNull();
  });

  it('is null when both eyes are closed (also when the hold turns into both eyes)', () => {
    const lead = 5;
    const states = statesOf(samplesOf([...open(lead), ...wink('left', 6), ...rep(10, [0.9, 0.9] as Frame), ...open(4)]));
    for (let j = 0; j < 6; j++) expect(winkProgress(states[lead + j]!)).not.toBeNull();
    for (let j = 6; j < 16; j++) expect(winkProgress(states[lead + j]!)).toBeNull();
    const bothFirst = statesOf(samplesOf([...open(lead), ...rep(8, [0.9, 0.9] as Frame), ...open(4)]));
    bothFirst.forEach((st) => expect(winkProgress(st)).toBeNull());
  });

  it('is null once the eye opens, and when an unusable frame drops the closure', () => {
    const lead = 5;
    const samples = samplesOf([...open(lead), ...wink('left', 12), ...open(4)]).map((x, i) => (i === lead + 6 ? { ...x, faceFound: false } : x));
    const states = statesOf(samples);
    expect(winkProgress(states[lead + 5]!)).not.toBeNull();
    for (let j = 6; j < 16; j++) expect(winkProgress(states[lead + j]!)).toBeNull();
  });

  it('honours custom params: with winkHoldMs 330 the bar is full at 10 frames of a hold', () => {
    const p = { ...DEFAULT_EYE_PARAMS, winkHoldMs: 330 };
    const states = statesOf(samplesOf([...open(3), ...wink('left', 6), ...open(3)]));
    expect(winkProgress(states[3 + 5]!, p)!.progress).toBeCloseTo(Math.min(1, (STEP * 5) / 330), 12);
    expect(winkProgress(states[3 + 5]!, p)!.progress).toBe(0.5);
  });
});

describe('long close (owner 2026-12-01 after use: both eyes held closed 1.5 s = lock toggle, fired while still closed)', () => {
  // Validates: INTERACTION-FROZEN.md "Lock / unlock the cursor": close BOTH eyes; at 1.5 s it toggles while the eyes are
  //            still closed (0.8 s locked by accident). Fires once per closure; holding longer or reopening fires nothing more; blinks (< 1.5 s)
  //            fire nothing; onsetMs = first closing eye. longCloseMinMs / longCloseMaxMs no longer decide anything.
  // Frame arithmetic: the closure starts at its first closed frame (index 0); the first frame with t - start >= 1500 is
  // index 46 (1518 ms), so 46 closed frames (last at 1485 ms) fire nothing and 47 fire at index 46.
  /** A both-eye closure of exactly n frames (blink(n, true) has n + 1 frames: one lead frame and one lag frame). */
  const closure = (n: number, lag = false): Frame[] => (lag ? blink(n - 1, true) : blink(n));

  it('longCloseHoldMs is 1500 ms (owner: 0.8 s locked by accident) and the refractory period stays 600 ms', () => {
    expect(DEFAULT_EYE_PARAMS.longCloseHoldMs).toBe(1500);
    expect(DEFAULT_EYE_PARAMS.refractoryMs).toBe(600);
  });

  it('P-eye-long-close: a both-eye hold of >= 1500 ms fires exactly one long-close WHILE closed, onsetMs = closure start', () => {
    // v7 lock fix (docs/build/v7/TASK-lock-fix.md, required behaviour 1): the lock timer runs only while BOTH eyes are
    // continuously closed. The old fixture's lagged form ends with a one-eye frame ([OPEN, 0.9]); at n = LOCK_N that
    // frame was the 1518 ms frame, so the old code fired the lock with the left eye already open (counterexample
    // [47, true, 4]). Now a lagged closure needs one more frame so the firing frame is still both-eyes-closed.
    fc.assert(fc.property(
      fc.integer({ min: LOCK_N, max: 120 }), // from 1551 ms to 3.9 s: holding longer never fires a second one
      fc.boolean(),
      fc.integer({ min: 4, max: 12 }),
      (n0, lag, lead) => {
        const n = lag ? Math.max(n0, LOCK_N + 1) : n0;
        const frames = [...open(lead), ...closure(n, lag), ...open(8)];
        const hits = runAt(samplesOf(frames));
        expect(hits).toHaveLength(1);
        const { i, g } = hits[0]!;
        expect(g.kind).toBe('long-close');
        expect(g.onsetMs).toBe(timeAt(lead)); // latched at the closure start
        expect(g.tMs).toBe(timeAt(lead + LOCK_FIRE_IDX)); // first frame with t - start >= 1500 ms
        expect(i).toBe(lead + LOCK_FIRE_IDX);
        expect(i).toBeLessThan(lead + n - (lag ? 1 : 0)); // fired before either eye reopened
        expect(g.tMs - g.onsetMs).toBeGreaterThanOrEqual(DEFAULT_EYE_PARAMS.longCloseHoldMs);
      },
    ), FC);
  });

  it('P-eye-long-close-short: closures under 1.5 s (blinks, squeezes, 66-1518 ms minus one frame) fire nothing', () => {
    fc.assert(fc.property(
      fc.integer({ min: 2, max: LOCK_N - 1 }),
      fc.boolean(),
      (n, lag) => {
        expect(run(samplesOf([...open(8), ...closure(n, lag), ...open(8)]))).toEqual([]);
      },
    ), FC);
  });

  it('rest 3 s locks once at 1.5 s: 3 s of closed eyes fires exactly one long-close, 1518 ms in, and nothing at the reopening', () => {
    const n = Math.round(3000 / STEP); // 91 frames
    for (const lag of [false, true]) {
      const hits = runAt(samplesOf([...open(6), ...closure(n, lag), ...open(8)]));
      expect(hits).toHaveLength(1);
      expect(hits[0]!.g.kind).toBe('long-close');
      expect(hits[0]!.g.onsetMs).toBe(timeAt(6));
      expect(hits[0]!.g.tMs).toBe(timeAt(6 + LOCK_FIRE_IDX));
      expect(hits[0]!.i).toBe(6 + LOCK_FIRE_IDX); // while still closed; the other 44 closed frames and the opening fire nothing
    }
  });

  it('boundaries: 46 closed frames (1485 ms) fire nothing, 47 (1518 ms) fire; a very long closure still fires only once', () => {
    const count = (n: number): number => run(samplesOf([...open(8), ...blink(n), ...open(8)])).length;
    expect(count(LOCK_N - 1)).toBe(0);
    expect(count(LOCK_N)).toBe(1);
    expect(count(LOCK_N + 1)).toBe(1);
    expect(count(200)).toBe(1);
  });

  it('reopening fires nothing: the gesture of a 1.8 s closure is emitted before the first open frame', () => {
    const frames = [...open(8), ...blink(55), ...open(8)];
    const hits = runAt(samplesOf(frames));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.i).toBeLessThan(8 + 55);
  });

  it('two separate 1.8 s holds toggle twice (lock, then unlock): one long-close per closure', () => {
    const frames = [...open(8), ...blink(55), ...open(10), ...blink(55), ...open(8)];
    const hits = runAt(samplesOf(frames));
    expect(hits.map((h) => h.g.kind)).toEqual(['long-close', 'long-close']);
    expect(hits[0]!.g.onsetMs).toBe(timeAt(8));
    expect(hits[1]!.g.onsetMs).toBe(timeAt(8 + 55 + 10));
    expect(hits[1]!.i).toBe(8 + 55 + 10 + LOCK_FIRE_IDX);
  });

  it('longCloseMinMs / longCloseMaxMs no longer fire anything: a 627 ms closure (old minimum) is silent', () => {
    expect(run(samplesOf([...open(8), ...blink(19), ...open(8)]))).toEqual([]);
    expect(run(samplesOf([...open(8), ...blink(22), ...open(8)]))).toEqual([]); // 726 ms
    expect(run(samplesOf([...open(8), ...blink(26), ...open(8)]))).toEqual([]); // 825 ms: where the old 0.8 s hold fired
  });

  it('honours custom params: with longCloseHoldMs 330 a 10-frame closure fires at its 10th frame', () => {
    const p = { ...DEFAULT_EYE_PARAMS, longCloseHoldMs: 330 };
    let state = INITIAL_EYE_STATE;
    const hits: number[] = [];
    samplesOf([...open(3), ...blink(14), ...open(3)]).forEach((smp, i) => {
      const r = stepEyes(state, smp, p);
      state = r.state;
      if (r.gesture !== null) hits.push(i);
    });
    expect(hits).toEqual([3 + 10]); // t - start = 330 at the 11th closed frame (index 10 of the closure)
  });

  it('three quick blinks (the old triple-blink pattern) fire nothing', () => {
    const frames = [...open(8), ...blink(4), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(8)];
    expect(run(samplesOf(frames))).toEqual([]);
  });

  it('a long closure is not a wink: its kind is long-close, never wink', () => {
    const g = run(samplesOf([...open(8), ...blink(LOCK_N + 4), ...open(8)]));
    expect(g.map((e) => e.kind)).toEqual(['long-close']);
  });

  it('a one-eye closure of 627-1485 ms is not a long-close: it is one hold click, nothing more', () => {
    expect(run(samplesOf([...open(8), ...wink('left', 30), ...open(8)])).map((e) => e.kind)).toEqual(['wink']);
  });

  it('a wink that turns into a both-eye closure counts the 1.5 s from the first closed frame (99 ms stagger)', () => {
    // 3 one-eye frames (99 ms, within the stagger) + 44 both-eye frames = 47 frames: fires at index 46 from the first eye
    const frames: Frame[] = [...open(8), ...rep(3, [0.9, OPEN] as Frame), ...rep(LOCK_N - 3, [0.9, 0.9] as Frame), ...open(8)];
    const hits = runAt(samplesOf(frames));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.g.kind).toBe('long-close');
    expect(hits[0]!.g.onsetMs).toBe(timeAt(8));
    expect(hits[0]!.i).toBe(8 + LOCK_FIRE_IDX);
  });

  it('refractory: a clean hold right after a lock fires at its own 500 ms (the refractory period does not block it)', () => {
    // The lock fires at index 54 (8 + 46) while closed; its closure ends at index 55 (open) and the hold starts at
    // index 56. The click fires at index 72, 594 ms after the lock: inside the 600 ms refractory period, and not blocked.
    const base = [...open(8), ...blink(LOCK_N), ...open(1)];
    const hits = runAt(samplesOf([...base, ...wink('left', HOLD_N), ...open(8)]));
    expect(hits.map((h) => h.g.kind)).toEqual(['long-close', 'wink']);
    expect(hits[0]!.i).toBe(8 + LOCK_FIRE_IDX);
    expect(hits[1]!.i).toBe(8 + LOCK_N + 1 + HOLD_FIRE_IDX);
    expect(hits[1]!.g.onsetMs).toBe(timeAt(8 + LOCK_N + 1));
    expect(hits[1]!.g.tMs - hits[0]!.g.tMs).toBeLessThan(DEFAULT_EYE_PARAMS.refractoryMs);
    // A hold 3 frames longer fires at the same 500 ms frame, not at the end of the refractory period.
    const longer = runAt(samplesOf([...base, ...wink('left', HOLD_N + 3), ...open(8)]));
    expect(longer.map((h) => h.g.kind)).toEqual(['long-close', 'wink']);
    expect(longer[1]!.i).toBe(8 + LOCK_N + 1 + HOLD_FIRE_IDX);
  });

  it('refractory: a hold click does not swallow a following lock (the click fires 528 ms into the hold)', () => {
    const frames = [...open(8), ...wink('left', HOLD_N), ...open(1), ...blink(LOCK_N), ...open(8)];
    const hits = runAt(samplesOf(frames));
    expect(hits.map((h) => h.g.kind)).toEqual(['wink', 'long-close']);
    expect(hits[1]!.i).toBe(8 + HOLD_N + 1 + LOCK_FIRE_IDX);
  });

  it('after a click fired, the other eye closing too and holding 1 s does not also lock (one gesture per closure)', () => {
    const frames = [...open(6), ...wink('left', HOLD_N), ...rep(40, [0.9, 0.9] as Frame), ...open(8)];
    expect(run(samplesOf(frames)).map((e) => e.kind)).toEqual(['wink']);
  });
});

describe('lockProgress (bar for the both-eye hold)', () => {
  // Validates: eyes.ts lockProgress: 0..1 during a both-eye hold toward the lock toggle, null otherwise or after firing.
  const BOTH: Frame = [0.9, 0.9];
  const L: Frame = [0.9, OPEN];

  it('is null for the initial state, with eyes open, and during a clean one-eye hold', () => {
    expect(lockProgress(INITIAL_EYE_STATE)).toBeNull();
    expect(statesOf(samplesOf(open(10))).map((st) => lockProgress(st))).toEqual(Array(10).fill(null));
    statesOf(samplesOf([...open(5), ...wink('left', 14), ...open(4)])).forEach((st) => expect(lockProgress(st)).toBeNull());
  });

  it('P-eye-lock-progress: during a both-eye hold, progress = (t - start) / 1500, within [0, 1], rising until the toggle', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: LOCK_N - 1 }), // closed frames, none of them fires
      fc.boolean(),
      (n, lag) => {
        const lead = 5;
        const frames = [...open(lead), ...(lag ? blink(Math.max(2, n - 1), true) : blink(n)), ...open(4)];
        const states = statesOf(samplesOf(frames));
        states.slice(0, lead).forEach((st) => expect(lockProgress(st)).toBeNull());
        // the lag form starts with one one-eye frame (within the stagger): its progress is null until the second eye
        // closes; from then on it counts from the first eye
        const first = lag ? 1 : 0;
        const closedN = lag ? Math.max(2, n - 1) + 1 : n;
        let prev = -1;
        // v7 lock fix (docs/build/v7/TASK-lock-fix.md, required behaviour 3): lockProgress follows the continuous
        // both-eyes-closed timer, so the bar resets the moment either eye opens. The lag form's LAST frame is
        // [OPEN, 0.9] (left already open); the old fixture expected non-null progress there (counterexample [1, true]).
        const bothEnd = lag ? closedN - 1 : closedN;
        for (let j = first; j < bothEnd; j++) {
          const p = lockProgress(states[lead + j]!);
          expect(p).not.toBeNull();
          expect(p!).toBeCloseTo((STEP * j) / DEFAULT_EYE_PARAMS.longCloseHoldMs, 12);
          expect(p!).toBeGreaterThanOrEqual(0);
          expect(p!).toBeLessThanOrEqual(1);
          expect(p!).toBeGreaterThan(prev);
          prev = p!;
        }
        // an eye already open (the lag form's last closed frame) and the closure ended with no toggle: nothing to show
        if (lag) expect(lockProgress(states[lead + closedN - 1]!)).toBeNull();
        expect(lockProgress(states[lead + closedN]!)).toBeNull();
      },
    ), FC);
  });

  it('reaches 0.99 on the last frame before the toggle (1485 ms) and is null from the toggling frame on, until and after reopening', () => {
    const lead = 5;
    const n = 60;
    const states = statesOf(samplesOf([...open(lead), ...blink(n), ...open(4)]));
    expect(lockProgress(states[lead]!)).toBe(0);
    expect(lockProgress(states[lead + LOCK_FIRE_IDX - 1]!)!).toBeCloseTo((STEP * (LOCK_FIRE_IDX - 1)) / 1500, 12);
    expect(lockProgress(states[lead + LOCK_FIRE_IDX - 1]!)!).toBeLessThan(1);
    for (let j = LOCK_FIRE_IDX; j <= n + 3; j++) expect(lockProgress(states[lead + j]!)).toBeNull();
  });

  it('a 99 ms stagger counts from the first eye; a 165 ms stagger counts from the second eye', () => {
    const lead = 5;
    // 3 one-eye frames (99 ms): null while only one eye is closed, then 99/1500 on the first both-eye frame
    const near = statesOf(samplesOf([...open(lead), ...rep(3, L), ...rep(5, BOTH), ...open(4)]));
    for (let j = 0; j < 3; j++) expect(lockProgress(near[lead + j]!)).toBeNull();
    expect(lockProgress(near[lead + 3]!)!).toBeCloseTo(99 / 1500, 12);
    expect(lockProgress(near[lead + 4]!)!).toBeCloseTo(132 / 1500, 12);
    // 5 one-eye frames (165 ms > 100): the hold counts from the second eye, so the first both-eye frame reads 0
    const far = statesOf(samplesOf([...open(lead), ...rep(5, L), ...rep(5, BOTH), ...open(4)]));
    for (let j = 0; j < 5; j++) expect(lockProgress(far[lead + j]!)).toBeNull();
    expect(lockProgress(far[lead + 5]!)).toBe(0);
    expect(lockProgress(far[lead + 6]!)!).toBeCloseTo(33 / 1500, 12);
  });

  it('is null when an unusable frame drops the closure, and for the rest of that closure', () => {
    const lead = 5;
    const samples = samplesOf([...open(lead), ...rep(30, BOTH), ...open(4)]).map((x, i) => (i === lead + 8 ? { ...x, faceFound: false } : x));
    const states = statesOf(samples);
    expect(lockProgress(states[lead + 7]!)).not.toBeNull();
    for (let j = 8; j < 30; j++) expect(lockProgress(states[lead + j]!)).toBeNull();
  });

  it('honours custom params: with longCloseHoldMs 330 the bar is 0.5 at 5 frames (165 ms)', () => {
    const p = { ...DEFAULT_EYE_PARAMS, longCloseHoldMs: 330 };
    const states = statesOf(samplesOf([...open(3), ...rep(8, BOTH), ...open(3)]));
    expect(lockProgress(states[3 + 5]!, p)).toBe(0.5);
  });
});

describe('winkProgress: the other eye must read open', () => {
  // Validates: eyes.ts winkProgress returns null while closure.otherOpen === false (other eye not below otherOpenBelow 0.5).
  it('winkProgress is null while the other eye reads 0.5 or more, and a bar shows once it reads below 0.5', () => {
    for (const other of [0.5, 0.52]) {
      const states = statesOf(samplesOf([...open(3), ...wink('left', 10, other)]));
      states.slice(3).forEach((st) => expect(winkProgress(st)).toBeNull());
    }
    for (const other of [0.40, 0.49, OPEN]) {
      const clear = statesOf(samplesOf([...open(3), ...wink('left', 10, other)]));
      expect(winkProgress(clear[3 + 5]!)).not.toBeNull();
    }
  });

  it('the bar appears and disappears with the other eye: 0.49 shows, a later 0.5 reading hides it', () => {
    const frames: Frame[] = [...open(3), ...rep(4, [0.9, 0.49] as Frame), ...rep(4, [0.9, 0.5] as Frame)];
    const states = statesOf(samplesOf(frames));
    for (let j = 0; j < 4; j++) expect(winkProgress(states[3 + j]!)).not.toBeNull();
    for (let j = 4; j < 8; j++) expect(winkProgress(states[3 + j]!)).toBeNull();
  });
});

describe('long close: timing from both eyes closed, stagger, and closures cut by tracking loss (review v5)', () => {
  // Validates: the lock hold (both eyes closed 1500 ms, owner 2026-12-01) is timed from when BOTH eyes were closed (review v5
  //            Codex #9: one-eye time does not count beyond the stagger) and a closure cut by tracking loss never
  //            fires for the rest of that closure (Codex #10).
  // Frame arithmetic: one-eye frames and both-eye frames are counted separately; the toggle fires at the first frame
  // with t - from >= 1500 ms (47th closed frame counted from `from`).
  const L: Frame = [0.9, OPEN];
  const BOTH: Frame = [0.9, 0.9];
  /** A sample marked as unusable (face lost): stepEyes drops any closure in progress. */
  const lost = (s: HeadSample): HeadSample => ({ ...s, faceFound: false });
  const runCut = (frames: readonly Frame[], cutAt: readonly number[]): EyeGesture[] =>
    run(samplesOf(frames).map((s, i) => (cutAt.includes(i) ? lost(s) : s)));

  it('the stagger allowance is 100 ms', () => {
    expect(CLOSE_STAGGER_MS).toBe(100);
  });

  it('Codex #9 repro: one eye closed 500 ms, then both only 100 ms, fires nothing', () => {
    // 15 frames = 495 ms one-eye, then 3 frames = 99 ms both-eye, then open.
    expect(run(samplesOf([...open(8), ...rep(15, L), ...rep(3, BOTH), ...open(8)]))).toEqual([]);
  });

  it('P-eye-long-close-one-eye-lead: one-eye time beyond the stagger never counts toward the 1500 ms (property)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 4, max: 20 }), // one-eye lead 132-660 ms: beyond the stagger
      fc.integer({ min: 1, max: LOCK_N - 2 }), // both-eye time 33-1485 ms: 45 frames at most, the last at 1452 ms (under 1500)
      (lead, bothN) => {
        // only the both-eye time can decide: never a long-close. A lead of 17+ frames (>= 500 ms) is a hold click
        // while still one-eye; shorter leads fire nothing.
        const kinds = run(samplesOf([...open(8), ...rep(lead, L), ...rep(bothN, BOTH), ...open(8)])).map((e) => e.kind);
        expect(kinds).toEqual(lead >= HOLD_N ? ['wink'] : []);
      },
    ), FC);
  });

  it('a one-eye lead beyond the stagger still fires once both eyes were closed for 1500 ms, latched at the first eye', () => {
    // lead 6 frames (198 ms) then both eyes: from = the second eye, so the toggle comes 46 frames after the first both-eye frame
    const hits = runAt(samplesOf([...open(8), ...rep(6, L), ...rep(LOCK_N, BOTH), ...open(8)]));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.g).toMatchObject({ kind: 'long-close', onsetMs: ms(timeAt(8)), tMs: ms(timeAt(8 + 6 + LOCK_FIRE_IDX)) });
    // one both-eye frame fewer: nothing, although 52 frames are closed in total
    expect(run(samplesOf([...open(8), ...rep(6, L), ...rep(LOCK_N - 1, BOTH), ...open(8)]))).toEqual([]);
  });

  it('P-eye-long-close-stagger: the second eye closing up to 100 ms late still fires, onset at the first eye (property)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 3 }), // 33-99 ms stagger, within CLOSE_STAGGER_MS
      fc.integer({ min: LOCK_N, max: 80 }), // both-eye frames: stagger + bothN >= 48 frames from the first eye
      fc.boolean(), // which eye leads
      (stagger, bothN, leftLeads) => {
        const lead: Frame = leftLeads ? L : [OPEN, 0.9];
        const hits = runAt(samplesOf([...open(8), ...rep(stagger, lead), ...rep(bothN, BOTH), ...open(8)]));
        expect(hits).toHaveLength(1);
        expect(hits[0]!.g.kind).toBe('long-close');
        expect(hits[0]!.g.onsetMs).toBe(timeAt(8)); // the first closing eye
        expect(hits[0]!.i).toBe(8 + LOCK_FIRE_IDX); // counted from the first eye
      },
    ), FC);
  });

  it('boundary: a 99 ms stagger counts from the first eye (47 frames in total fire); a 132 ms stagger counts from the second', () => {
    // stagger 3 frames (99 ms <= 100) + 44 both = 47 frames from the first eye -> fires at index 46
    const near = runAt(samplesOf([...open(8), ...rep(3, L), ...rep(LOCK_N - 3, BOTH), ...open(8)]));
    expect(near.map((h) => h.g.kind)).toEqual(['long-close']);
    expect(near[0]!.i).toBe(8 + LOCK_FIRE_IDX);
    // stagger 3 + 43 both = 46 frames from the first eye -> nothing
    expect(run(samplesOf([...open(8), ...rep(3, L), ...rep(LOCK_N - 4, BOTH), ...open(8)]))).toEqual([]);
    // stagger 4 frames (132 ms > 100) + 46 both = 1485 ms from the second eye -> nothing, although 50 frames in total
    expect(run(samplesOf([...open(8), ...rep(4, L), ...rep(LOCK_N - 1, BOTH), ...open(8)]))).toEqual([]);
    // stagger 4 + 47 both = 1518 ms from the second eye -> fires, onset still the first eye
    const far = runAt(samplesOf([...open(8), ...rep(4, L), ...rep(LOCK_N, BOTH), ...open(8)]));
    expect(far).toHaveLength(1);
    expect(far[0]!.g.onsetMs).toBe(timeAt(8));
    expect(far[0]!.i).toBe(8 + 4 + LOCK_FIRE_IDX);
  });

  it('a one-eye closure that stays one-eye is still not a long-close however long (it is one hold click)', () => {
    expect(run(samplesOf([...open(8), ...rep(50, L), ...open(8)])).map((e) => e.kind)).toEqual(['wink']);
    expect(run(samplesOf([...open(8), ...rep(60, L), ...open(8)])).map((e) => e.kind)).toEqual(['wink']);
    expect(run(samplesOf([...open(8), ...rep(10, L), ...open(8)]))).toEqual([]); // 330 ms: neither
  });

  // Validates: review v5 Codex #10 (needOpen)
  it('Codex #10 repro: both eyes closed 2 s, cut by an invalid frame mid-way, fires nothing (the tail is not a lock)', () => {
    // 15 closed frames (495 ms), one lost frame, 47 closed frames (1518 ms): the tail alone is a valid 1.5 s hold
    const frames = [...open(8), ...rep(15, BOTH), ...rep(1, BOTH), ...rep(LOCK_N, BOTH), ...open(8)];
    expect(runCut(frames, [8 + 15])).toEqual([]);
    // controls: without the cut the same 63 closed frames lock once (at 1518 ms); the tail alone locks once as well
    expect(run(samplesOf(frames)).map((e) => e.kind)).toEqual(['long-close']);
    expect(run(samplesOf([...open(8), ...rep(LOCK_N, BOTH), ...open(8)])).map((e) => e.kind)).toEqual(['long-close']);
  });

  it('a cut after the toggle already fired adds nothing: the tail of the same closure is not a second lock', () => {
    const frames = [...open(8), ...rep(LOCK_N + 4, BOTH), ...rep(1, BOTH), ...rep(LOCK_N + 4, BOTH), ...open(8)];
    const hits = runAt(samplesOf(frames).map((s, i) => (i === 8 + LOCK_N + 4 ? lost(s) : s)));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.i).toBe(8 + LOCK_FIRE_IDX);
  });

  it('P-eye-needopen: a cut before the toggle fires nothing for the rest of that closure; a cut after it adds nothing (property)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 3, max: LOCK_FIRE_IDX - 1 }), // closed frames before the cut: the cut frame is before the toggling frame
      fc.integer({ min: LOCK_N, max: 80 }), // closed frames after the cut (each tail alone would be a valid hold)
      (before, after) => {
        const frames = [...open(8), ...rep(before, BOTH), ...rep(1 + after, BOTH), ...open(8)];
        expect(runCut(frames, [8 + before])).toEqual([]);
      },
    ), FC);
    fc.assert(fc.property(
      fc.integer({ min: LOCK_N, max: 80 }), // the cut frame is after the toggling frame
      fc.integer({ min: LOCK_N, max: 80 }),
      (before, after) => {
        const frames = [...open(8), ...rep(before, BOTH), ...rep(1 + after, BOTH), ...open(8)];
        expect(runCut(frames, [8 + before]).map((e) => e.kind)).toEqual(['long-close']);
      },
    ), FC);
  });

  it('after a cut, a new closure fires only once both eyes were seen open', () => {
    const cut = 8 + 10;
    // closure, cut, tail still closed, both eyes open, then a fresh valid closure
    const frames = [...open(8), ...rep(10, BOTH), ...rep(1 + 5, BOTH), ...open(3), ...rep(LOCK_N, BOTH), ...open(8)];
    const g = runCut(frames, [cut]);
    expect(g).toHaveLength(1);
    expect(g[0]!.kind).toBe('long-close');
    expect(g[0]!.onsetMs).toBe(timeAt(8 + 10 + 6 + 3)); // the fresh closure, not the cut one
  });

  it('after a cut, half-open eyes (between the thresholds) do not count as seen open', () => {
    const MID: Frame = [0.45, 0.45];
    const frames = [...open(8), ...rep(10, BOTH), ...rep(1 + 3, BOTH), ...rep(3, MID), ...rep(LOCK_N + 4, BOTH), ...open(8)];
    expect(runCut(frames, [8 + 10])).toEqual([]);
  });

  it('after a cut, one eye still closed does not count as seen open', () => {
    const frames = [...open(8), ...rep(10, BOTH), ...rep(1, BOTH), ...rep(3, L), ...rep(LOCK_N + 4, BOTH), ...open(8)];
    expect(runCut(frames, [8 + 10])).toEqual([]);
  });

  it('a lost frame while the eyes are open does not block the next closure', () => {
    const frames = [...open(12), ...rep(LOCK_N, BOTH), ...open(8)];
    const g = runCut(frames, [8]);
    expect(g.map((e) => e.kind)).toEqual(['long-close']);
    expect(g[0]!.onsetMs).toBe(timeAt(12));
  });

  it('a cut inside a wink also needs the eyes open again before the next gesture', () => {
    const frames = [...open(8), ...rep(6, L), ...rep(LOCK_N + 4, BOTH), ...open(8)];
    expect(runCut(frames, [11])).toEqual([]);
  });
});

describe('guards (head pose, expression, head speed)', () => {
  // Validates: DEFAULT_EYE_PARAMS maxYawDeg 25, maxPitchDeg 25, maxSmile 0.6, maxJawOpen 0.35, maxHeadSpeedDps 40
  const winkFrames: Frame[] = [...open(6), ...wink('left', 24), ...open(8)];
  const longCloseFrames: Frame[] = [...open(8), ...blink(LOCK_N + 4), ...open(8)];
  const patterns = [['wink', winkFrames], ['long-close', longCloseFrames]] as const;

  it('controls: both patterns fire when undisturbed', () => {
    expect(run(samplesOf(winkFrames))).toHaveLength(1);
    expect(run(samplesOf(longCloseFrames))).toHaveLength(1);
  });

  for (const [name, frames] of patterns) {
    it(`P-eye-guard (${name}): |yaw| > 25, |pitch| > 25, smile > 0.6, jawOpen > 0.35 or head speed > 40 deg/s fire nothing`, () => {
      fc.assert(fc.property(
        fc.oneof(
          fc.double({ min: 25.01, max: 60, noNaN: true }).chain((v) => fc.boolean().map((neg): Extra => ({ yaw: neg ? -v : v }))),
          fc.double({ min: 25.01, max: 60, noNaN: true }).chain((v) => fc.boolean().map((neg): Extra => ({ pitch: neg ? -v : v }))),
          fc.double({ min: 0.61, max: 1, noNaN: true }).map((smile): Extra => ({ smile })),
          fc.double({ min: 0.36, max: 1, noNaN: true }).map((jaw): Extra => ({ jaw })),
        ),
        (extra) => {
          expect(run(samplesOf(frames, extra))).toEqual([]);
        },
      ), FC);
    });

    it(`P-eye-guard-speed (${name}): head oscillating faster than 40 deg/s fires nothing`, () => {
      fc.assert(fc.property(fc.double({ min: 1.5, max: 8, noNaN: true }), (amp) => {
        // yaw alternates 0, amp, 0, amp: |dyaw| / 0.033 s = amp * 30.3 deg/s >= 45
        expect(run(samplesOf(frames, (i) => ({ yaw: i % 2 === 0 ? 0 : amp })))).toEqual([]);
      }), FC);
    });
  }

  it('values exactly at the limit still pass (smile 0.6, jawOpen 0.35, yaw 25)', () => {
    expect(run(samplesOf(winkFrames, { smile: 0.6 }))).toHaveLength(1);
    expect(run(samplesOf(winkFrames, { jaw: 0.35 }))).toHaveLength(1);
    expect(run(samplesOf(winkFrames, { yaw: 25 }))).toHaveLength(1);
  });

  it('slow head motion (1 deg/s) does not block a wink', () => {
    expect(run(samplesOf(winkFrames, (i) => ({ yaw: i * 0.033 })))).toHaveLength(1);
  });

  it('the frontal check is relative to the neutral pose', () => {
    expect(run(samplesOf(winkFrames, { yaw: 30 }), { yawDeg: 30, pitchDeg: 0 })).toHaveLength(1);
    expect(run(samplesOf(winkFrames, { yaw: 0 }), { yawDeg: 30, pitchDeg: 0 })).toEqual([]);
  });

  it('a single disturbed frame in the middle of the open phase does not create a gesture', () => {
    const s = samplesOf([...open(20)], (i) => (i === 10 ? { jaw: 0.9 } : {}));
    expect(run(s)).toEqual([]);
  });
});

describe('refractory period (600 ms after a gesture)', () => {
  // Validates: DEFAULT_EYE_PARAMS.refractoryMs = 600 applies to the long-close only. A clean one-eye hold fires at its own
  //            winkHoldMs (500 ms) of a closed eye while the other eye is clearly open, even right after a click (no
  //            refractory check; a hold already needs its eye to reopen first, review 7162930 #2).
  it('P-eye-refractory: a second clean hold fires iff its eye is still closed at its own 500 ms, regardless of the first click', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 30 }),
      fc.integer({ min: 1, max: 40 }),
      fc.constantFrom('left' as const, 'right' as const),
      fc.constantFrom('left' as const, 'right' as const),
      (gap, n2, a, b) => {
        const lead = 6;
        const n1 = HOLD_N;
        const frames = [...open(lead), ...wink(a, n1), ...open(gap), ...wink(b, n2), ...open(8)];
        const hits = runAt(samplesOf(frames));
        const click1 = timeAt(lead + HOLD_FIRE_IDX);
        const start2 = timeAt(lead + n1 + gap);
        const lastClosed2 = timeAt(lead + n1 + gap + n2 - 1);
        const earliest2 = start2 + DEFAULT_EYE_PARAMS.winkHoldMs;
        expect(hits[0]!.g.tMs).toBe(click1);
        expect(hits.length).toBe(lastClosed2 >= earliest2 ? 2 : 1);
        if (hits.length === 2) {
          const second = hits[1]!.g;
          expect(second.kind).toBe('wink');
          expect(second.onsetMs).toBe(start2);
          expect(second.tMs).toBeGreaterThanOrEqual(earliest2);
          expect(second.tMs).toBeLessThan(earliest2 + STEP); // the first frame at or after its 500 ms
        }
      },
    ), FC);
  });

  it('unit: a second clean hold fires at its own 500 ms right after a click (1 open frame between); 15 closed frames (495 ms) fire nothing', () => {
    // first click at frame 22 (528 ms into hold 1); the eye reopens 1 frame later; hold 2 starts at frame 24.
    const mk = (n2: number) => runAt(samplesOf([...open(6), ...wink('left', HOLD_N), ...open(1), ...wink('right', n2), ...open(8)]));
    const full = mk(HOLD_N);
    expect(full.map((h) => h.g.kind)).toEqual(['wink', 'wink']);
    expect(full[1]!.g.onsetMs).toBe(timeAt(24));
    expect(full[1]!.g.tMs).toBe(timeAt(24 + HOLD_FIRE_IDX));
    expect(mk(HOLD_N - 1).map((h) => h.g.kind)).toEqual(['wink']);
  });
});

describe('normaliseEyes (per-user range)', () => {
  // Validates: EyeProfile contract: open -> 0, closed -> 1 per eye; swap exchanges the MediaPipe channels.
  const profile: EyeProfile = {
    left: { open: 0.1, closed: 0.9 }, right: { open: 0.2, closed: 0.6 },
    winkLeft: true, winkRight: true, longClose: true,
  };

  it('identity (same object) without a profile', () => {
    const e = { left: 0.3, right: 0.7, smile: 0.2 };
    expect(normaliseEyes(e, null)).toBe(e);
  });

  it('maps open to 0 and closed to 1 for each eye and keeps smile', () => {
    const open01 = normaliseEyes({ left: 0.1, right: 0.2, smile: 0.4 }, profile);
    expect(open01.left).toBeCloseTo(0, 12);
    expect(open01.right).toBeCloseTo(0, 12);
    expect(open01.smile).toBe(0.4);
    const closed = normaliseEyes({ left: 0.9, right: 0.6 }, profile);
    expect(closed.left).toBeCloseTo(1, 12);
    expect(closed.right).toBeCloseTo(1, 12);
    const mid = normaliseEyes({ left: 0.5, right: 0.4 }, profile);
    expect(mid.left).toBeCloseTo(0.5, 12);
    expect(mid.right).toBeCloseTo(0.5, 12);
  });

  it('P-eye-normalise: output is clamped to [0, 1] and monotonic for any raw score', () => {
    fc.assert(fc.property(
      fc.double({ min: -0.5, max: 1.5, noNaN: true }), fc.double({ min: -0.5, max: 1.5, noNaN: true }),
      (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        const x = normaliseEyes({ left: lo, right: lo }, profile);
        const y = normaliseEyes({ left: hi, right: hi }, profile);
        for (const v of [x.left, x.right, y.left, y.right]) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
        expect(y.left).toBeGreaterThanOrEqual(x.left);
        expect(y.right).toBeGreaterThanOrEqual(x.right);
      },
    ), FC);
  });

  it('swap exchanges the channels before applying the per-eye ranges', () => {
    const swapped: EyeProfile = { ...profile, swap: true };
    // raw right channel 0.9 becomes the user's left eye (range 0.1..0.9 -> 1); raw left 0.2 becomes the right eye (0.2..0.6 -> 0)
    const n = normaliseEyes({ left: 0.2, right: 0.9 }, swapped);
    expect(n.left).toBeCloseTo(1, 12);
    expect(n.right).toBeCloseTo(0, 12);
  });

  it('a degenerate range (span <= 0.05) passes the raw value through', () => {
    const flat: EyeProfile = { ...profile, left: { open: 0.3, closed: 0.33 }, right: { open: 0.3, closed: 0.33 } };
    const n = normaliseEyes({ left: 0.31, right: 0.8 }, flat);
    expect(n.left).toBe(0.31);
    expect(n.right).toBe(0.8);
  });
});
