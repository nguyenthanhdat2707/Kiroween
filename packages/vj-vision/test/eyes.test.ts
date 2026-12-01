// v4-T7 [test] - @vj/vision eye gestures (stepEyes, normaliseEyes).
// Validates: debate v4 (docs/spec-debate/v4/TOM-TAT.md, verdict 4) a ONE-eye wink = confirm, and debate v5
//            (docs/spec-debate/v5/DECISION.md item 5, owner 2026-12-01) a LONG both-eye closure 600-1500 ms = lock
//            toggle (replaces the triple blink; > 1500 ms = resting, nothing); natural blinks never fire,
//            expression / head-pose / head-speed guards, 600 ms refractory,
//            per-user range normalisation with channel swap.
// Interface source: packages/vj-vision/src/eyes.ts (DEFAULT_EYE_PARAMS, stepEyes, normaliseEyes, INITIAL_EYE_STATE).
// Seeds: fast-check seed 42 everywhere.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import {
  CLOSE_STAGGER_MS, DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, normaliseEyes, stepEyes,
  type EyeGesture, type EyeProfile,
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

describe('wink (one eye closed, other eye clearly more open)', () => {
  // Validates: debate v4 owner decision: a one-eye wink = "chot" (confirm)
  it('P-eye-wink: a clean wink of 130-790 ms fires once with the closed side, onset and end times', () => {
    fc.assert(fc.property(
      fc.constantFrom('left' as const, 'right' as const),
      fc.integer({ min: 4, max: 24 }),
      fc.double({ min: 0, max: 0.25, noNaN: true }),
      fc.double({ min: 0.8, max: 1, noNaN: true }),
      (side, n, other, peak) => {
        const lead = 6;
        const frames = [...open(lead), ...wink(side, n, other, peak), ...open(8)];
        const g = run(samplesOf(frames));
        expect(g).toHaveLength(1);
        const w = g[0]!;
        expect(w.kind).toBe('wink');
        if (w.kind !== 'wink') return;
        expect(w.side).toBe(side);
        expect(w.onsetMs).toBe(timeAt(lead));
        expect(w.tMs).toBe(timeAt(lead + n)); // first open sample after the closure
      },
    ), FC);
  });

  it('P-eye-wink-squint: a ramped wink with the other eye up to 0.25 (co-squint) still fires once', () => {
    fc.assert(fc.property(
      fc.constantFrom('left' as const, 'right' as const),
      fc.integer({ min: 3, max: 20 }),
      fc.double({ min: 0, max: 0.25, noNaN: true }),
      (side, n, other) => {
        const frames = [...open(6), ...wink(side, n, other, 0.95, true), ...rep(1, [0.3, 0.3] as Frame), ...open(8)];
        const g = run(samplesOf(frames));
        expect(g).toHaveLength(1);
        expect(g[0]!.kind === 'wink' && g[0]!.side === side).toBe(true);
      },
    ), FC);
  });

  it('a wink whose other eye stays at 0.5 (margin 0.4 >= 0.3) fires; at 0.7 the other eye is closed too and nothing fires', () => {
    expect(run(samplesOf([...open(6), ...wink('left', 8, 0.5), ...open(8)]))).toHaveLength(1);
    expect(run(samplesOf([...open(6), ...wink('left', 8, 0.7), ...open(8)]))).toEqual([]);
  });

  it('a wink shorter than 120 ms (3 frames = 99 ms) does not fire; 4 frames (132 ms) does', () => {
    expect(run(samplesOf([...open(6), ...wink('right', 3), ...open(8)]))).toEqual([]);
    expect(run(samplesOf([...open(6), ...wink('right', 4), ...open(8)]))).toHaveLength(1);
  });

  it('a one-eye closure longer than 800 ms fires nothing (792 ms fires, 891 ms does not)', () => {
    expect(run(samplesOf([...open(6), ...wink('left', 24), ...open(8)]))).toHaveLength(1);
    expect(run(samplesOf([...open(6), ...wink('left', 27), ...open(8)]))).toEqual([]);
    expect(run(samplesOf([...open(6), ...wink('left', 60), ...open(8)]))).toEqual([]);
  });

  it('a wink that turns into a both-eye closure is not a wink', () => {
    const frames = [...open(6), ...wink('left', 3), ...rep(4, [0.9, 0.9] as Frame), ...open(8)];
    expect(run(samplesOf(frames)).filter((g) => g.kind === 'wink')).toEqual([]);
  });

  it('samples without eyes or without a face never fire and do not throw', () => {
    const base = samplesOf([...open(6), ...wink('left', 8), ...open(8)]);
    expect(run(base.map((s) => ({ ...s, eyes: undefined })))).toEqual([]);
    expect(run(base.map((s) => ({ ...s, faceFound: false })))).toEqual([]);
  });
});

describe('long close (debate v5: both eyes closed 600-1500 ms = lock toggle; replaces the triple blink)', () => {
  // Validates: debate v5 DECISION.md item 5: long both-eye closure 600-1500 ms, latched at closure onset;
  //            closures > 1500 ms do nothing (resting the eyes); a natural blink never fires.
  // Frame arithmetic: a closure of n frames lasts 33 * n ms (the first open sample ends it): 18 -> 594, 19 -> 627,
  // 45 -> 1485, 46 -> 1518.
  const MIN_N = 19;
  const MAX_N = 45;
  /** A both-eye closure of exactly n frames (blink(n, true) has n + 1 frames: one lead frame and one lag frame). */
  const closure = (n: number, lag = false): Frame[] => (lag ? blink(n - 1, true) : blink(n));

  it('debate v5: the thresholds are 600 ms and 1500 ms with a 600 ms refractory', () => {
    expect(DEFAULT_EYE_PARAMS.longCloseMinMs).toBe(600);
    expect(DEFAULT_EYE_PARAMS.longCloseMaxMs).toBe(1500);
    expect(DEFAULT_EYE_PARAMS.refractoryMs).toBe(600);
  });

  it('P-eye-long-close: a both-eye closure of 627-1485 ms fires exactly one long-close with onsetMs = closure start', () => {
    fc.assert(fc.property(
      fc.integer({ min: MIN_N, max: MAX_N }),
      fc.boolean(),
      fc.integer({ min: 4, max: 12 }),
      (n, lag, lead) => {
        const frames = [...open(lead), ...closure(n, lag), ...open(8)];
        const g = run(samplesOf(frames));
        expect(g).toHaveLength(1);
        const t = g[0]!;
        expect(t.kind).toBe('long-close');
        expect(t.onsetMs).toBe(timeAt(lead)); // latched at the closure start, not at its end
        expect(t.tMs).toBe(timeAt(lead + n)); // first open sample after the closure
      },
    ), FC);
  });

  it('P-eye-long-close-short: closures under 600 ms (natural blinks, 66-594 ms) fire nothing', () => {
    fc.assert(fc.property(
      fc.integer({ min: 2, max: MIN_N - 1 }),
      fc.boolean(),
      (n, lag) => {
        expect(run(samplesOf([...open(8), ...closure(n, lag), ...open(8)]))).toEqual([]);
      },
    ), FC);
  });

  it('P-eye-long-close-rest: closures over 1500 ms (resting the eyes, 1518 ms and more) fire nothing', () => {
    fc.assert(fc.property(
      fc.integer({ min: MAX_N + 1, max: 120 }),
      fc.boolean(),
      (n, lag) => {
        expect(run(samplesOf([...open(8), ...closure(n, lag), ...open(8)]))).toEqual([]);
      },
    ), FC);
  });

  it('boundaries: 594 ms fires nothing, 627 ms fires; 1485 ms fires, 1518 ms fires nothing', () => {
    const count = (n: number): number => run(samplesOf([...open(8), ...blink(n), ...open(8)])).length;
    expect(count(MIN_N - 1)).toBe(0);
    expect(count(MIN_N)).toBe(1);
    expect(count(MAX_N)).toBe(1);
    expect(count(MAX_N + 1)).toBe(0);
  });

  it('three quick blinks (the old triple-blink pattern) fire nothing', () => {
    const frames = [...open(8), ...blink(4), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(8)];
    expect(run(samplesOf(frames))).toEqual([]);
  });

  it('a long closure is not a wink: its kind is long-close, never wink', () => {
    const g = run(samplesOf([...open(8), ...blink(25), ...open(8)]));
    expect(g.map((e) => e.kind)).toEqual(['long-close']);
  });

  it('a one-eye closure of 627-1485 ms is not a long-close (and is too long for a wink)', () => {
    expect(run(samplesOf([...open(8), ...wink('left', 30), ...open(8)]))).toEqual([]);
  });

  it('a wink that turns into a both-eye closure of 600-1500 ms counts as a long-close from the first closed frame', () => {
    const frames: Frame[] = [...open(8), ...rep(3, [0.9, OPEN] as Frame), ...rep(20, [0.9, 0.9] as Frame), ...open(8)];
    const g = run(samplesOf(frames));
    expect(g).toHaveLength(1);
    expect(g[0]!.kind).toBe('long-close');
    expect(g[0]!.onsetMs).toBe(timeAt(8));
  });

  it('refractory: a wink ending less than 600 ms after a long-close is swallowed; later it fires', () => {
    const mk = (gap: number) => run(samplesOf([...open(8), ...blink(22), ...open(gap), ...wink('left', 5), ...open(8)]));
    expect(mk(3).map((e) => e.kind)).toEqual(['long-close']); // wink ends 264 ms after the long-close
    expect(mk(25).map((e) => e.kind)).toEqual(['long-close', 'wink']);
  });

  it('refractory: a wink does not swallow a following long-close (it ends 33 * (1 + 19) = 660 ms later, >= 600)', () => {
    const frames = [...open(8), ...wink('left', 5), ...open(1), ...blink(MIN_N), ...open(8)];
    expect(run(samplesOf(frames)).map((e) => e.kind)).toEqual(['wink', 'long-close']);
  });
});

describe('long close: timing from both eyes closed, stagger, and closures cut by tracking loss (review v5)', () => {
  // Validates: debate v5 §5 (lock = both eyes closed 600-1500 ms) as fixed by review v5 Codex #9 (the duration counted
  //            one-eye time) and Codex #10 (a closure cut by tracking loss restarted as a fresh closure).
  // Frame arithmetic: n frames of closure = 33 * n ms; one-eye frames and both-eye frames are counted separately.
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

  it('P-eye-long-close-one-eye-lead: one-eye time beyond the stagger never counts toward the 600 ms (property)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 4, max: 20 }), // one-eye lead 132-660 ms: beyond the stagger
      fc.integer({ min: 1, max: 17 }), // both-eye time 33-561 ms (under 600)
      (lead, bothN) => {
        // total closure stays under the 1500 ms max, so only the both-eye time can decide
        expect(run(samplesOf([...open(8), ...rep(lead, L), ...rep(bothN, BOTH), ...open(8)]))).toEqual([]);
      },
    ), FC);
  });

  it('a one-eye lead beyond the stagger still fires once both eyes were closed for 600 ms, latched at the first eye', () => {
    const g = run(samplesOf([...open(8), ...rep(6, L), ...rep(19, BOTH), ...open(8)])); // both: 627 ms, total 825 ms
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ kind: 'long-close', onsetMs: ms(timeAt(8)) });
  });

  it('P-eye-long-close-stagger: the second eye closing up to 100 ms late still fires, onset at the first eye (property)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 3 }), // 33-99 ms stagger, within CLOSE_STAGGER_MS
      fc.integer({ min: 19, max: 40 }),
      fc.boolean(), // which eye leads
      (stagger, bothN, leftLeads) => {
        const lead: Frame = leftLeads ? L : [OPEN, 0.9];
        const g = run(samplesOf([...open(8), ...rep(stagger, lead), ...rep(bothN, BOTH), ...open(8)]));
        expect(g).toHaveLength(1);
        expect(g[0]!.kind).toBe('long-close');
        expect(g[0]!.onsetMs).toBe(timeAt(8)); // the first closing eye
      },
    ), FC);
  });

  it('boundary: a 99 ms stagger counts from the first eye (693 ms fires); a 132 ms stagger counts from the second (561 ms does not)', () => {
    // stagger 3 frames (99 ms <= 100) + 18 both = 21 frames = 693 ms from the first eye -> fires
    expect(run(samplesOf([...open(8), ...rep(3, L), ...rep(18, BOTH), ...open(8)])).map((e) => e.kind)).toEqual(['long-close']);
    // stagger 4 frames (132 ms > 100) + 17 both = 561 ms from the second eye -> nothing, although 21 frames in total
    expect(run(samplesOf([...open(8), ...rep(4, L), ...rep(17, BOTH), ...open(8)]))).toEqual([]);
  });

  it('a one-eye closure that stays one-eye is still not a long-close however long (wink window over)', () => {
    expect(run(samplesOf([...open(8), ...rep(25, L), ...open(8)]))).toEqual([]);
  });

  // Validates: review v5 Codex #10 (needOpen)
  it('Codex #10 repro: both eyes closed 2500 ms, cut by an invalid frame mid-way, fires nothing (the tail is not a lock)', () => {
    // 45 closed frames (1485 ms), one lost frame, 30 closed frames (990 ms): the tail alone would be a valid long closure
    const frames = [...open(8), ...rep(45, BOTH), ...rep(1, BOTH), ...rep(30, BOTH), ...open(8)];
    expect(runCut(frames, [8 + 45])).toEqual([]);
    // control: without the cut the same 76 closed frames (2508 ms) are resting and fire nothing, and the tail alone fires
    expect(run(samplesOf(frames))).toEqual([]);
    expect(run(samplesOf([...open(8), ...rep(30, BOTH), ...open(8)])).map((e) => e.kind)).toEqual(['long-close']);
  });

  it('P-eye-needopen: any cut position inside a long closure fires nothing for the rest of that closure (property)', () => {
    fc.assert(fc.property(
      fc.integer({ min: 3, max: 30 }), // closed frames before the cut
      fc.integer({ min: 19, max: 45 }), // closed frames after the cut (each alone would be a valid closure)
      (before, after) => {
        const frames = [...open(8), ...rep(before, BOTH), ...rep(1 + after, BOTH), ...open(8)];
        expect(runCut(frames, [8 + before])).toEqual([]);
      },
    ), FC);
  });

  it('after a cut, a new closure fires only once both eyes were seen open', () => {
    const cut = 8 + 10;
    // closure, cut, tail still closed, both eyes open, then a fresh valid closure
    const frames = [...open(8), ...rep(10, BOTH), ...rep(1 + 5, BOTH), ...open(3), ...rep(25, BOTH), ...open(8)];
    const g = runCut(frames, [cut]);
    expect(g).toHaveLength(1);
    expect(g[0]!.kind).toBe('long-close');
    expect(g[0]!.onsetMs).toBe(timeAt(8 + 10 + 6 + 3)); // the fresh closure, not the cut one
  });

  it('after a cut, half-open eyes (between the thresholds) do not count as seen open', () => {
    const MID: Frame = [0.45, 0.45];
    const frames = [...open(8), ...rep(10, BOTH), ...rep(1 + 3, BOTH), ...rep(3, MID), ...rep(25, BOTH), ...open(8)];
    expect(runCut(frames, [8 + 10])).toEqual([]);
  });

  it('after a cut, one eye still closed does not count as seen open', () => {
    const frames = [...open(8), ...rep(10, BOTH), ...rep(1, BOTH), ...rep(3, L), ...rep(25, BOTH), ...open(8)];
    expect(runCut(frames, [8 + 10])).toEqual([]);
  });

  it('a lost frame while the eyes are open does not block the next closure', () => {
    const frames = [...open(12), ...rep(25, BOTH), ...open(8)];
    const g = runCut(frames, [8]);
    expect(g.map((e) => e.kind)).toEqual(['long-close']);
    expect(g[0]!.onsetMs).toBe(timeAt(12));
  });

  it('a cut inside a wink also needs the eyes open again before the next gesture', () => {
    const frames = [...open(8), ...rep(6, L), ...rep(25, BOTH), ...open(8)];
    expect(runCut(frames, [11])).toEqual([]);
  });
});

describe('guards (head pose, expression, head speed)', () => {
  // Validates: DEFAULT_EYE_PARAMS maxYawDeg 25, maxPitchDeg 25, maxSmile 0.6, maxJawOpen 0.35, maxHeadSpeedDps 40
  const winkFrames: Frame[] = [...open(6), ...wink('left', 8), ...open(8)];
  const longCloseFrames: Frame[] = [...open(8), ...blink(25), ...open(8)];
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
  // Validates: DEFAULT_EYE_PARAMS.refractoryMs = 600
  it('P-eye-refractory: a second wink fires iff its end is at least 600 ms after the first gesture', () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 30 }),
      fc.constantFrom('left' as const, 'right' as const),
      fc.constantFrom('left' as const, 'right' as const),
      (gap, a, b) => {
        const lead = 6;
        const n = 5;
        const frames = [...open(lead), ...wink(a, n), ...open(gap), ...wink(b, n), ...open(8)];
        const g = run(samplesOf(frames));
        const end1 = timeAt(lead + n);
        const end2 = timeAt(lead + n + gap + n);
        expect(g.length).toBe(end2 >= end1 + DEFAULT_EYE_PARAMS.refractoryMs ? 2 : 1);
        expect(g[0]!.tMs).toBe(end1);
        if (g.length === 2) expect(g[1]!.tMs).toBe(end2);
      },
    ), FC);
  });

  it('unit: gap of 3 frames is swallowed (264 ms), gap of 25 frames fires twice', () => {
    const mk = (gap: number) => run(samplesOf([...open(6), ...wink('left', 5), ...open(gap), ...wink('right', 5), ...open(8)]));
    expect(mk(3)).toHaveLength(1);
    expect(mk(25)).toHaveLength(2);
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
