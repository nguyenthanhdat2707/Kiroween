// v4-T7 [test] - @vj/vision eye gestures (stepEyes, normaliseEyes).
// Validates: debate v4 (docs/spec-debate/v4/TOM-TAT.md, verdict 4 and the owner decision of 2026-12-01 recorded in
//            packages/vj-vision/src/eyes.ts): a ONE-eye wink = confirm, THREE both-eye closures within 2 s = lock toggle,
//            natural blinks never fire, expression / head-pose / head-speed guards, 600 ms refractory,
//            per-user range normalisation with channel swap.
// Interface source: packages/vj-vision/src/eyes.ts (DEFAULT_EYE_PARAMS, stepEyes, normaliseEyes, INITIAL_EYE_STATE).
// Seeds: fast-check seed 42 everywhere.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import {
  DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, normaliseEyes, stepEyes,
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

describe('triple blink (three both-eye closures within 2 s = lock toggle)', () => {
  // Validates: debate v4 owner decision: THREE both-eye closures within EYE_TRIPLE_WINDOW_MS (2000 ms)
  it('P-eye-triple: three closures of 66-297 ms with 99-396 ms gaps fire exactly one triple-blink', () => {
    fc.assert(fc.property(
      fc.array(fc.record({ n: fc.integer({ min: 2, max: 9 }), gap: fc.integer({ min: 3, max: 12 }), lag: fc.boolean() }),
        { minLength: 3, maxLength: 3 }),
      (bs) => {
        const lead = 8;
        const frames: Frame[] = open(lead);
        const starts: number[] = [];
        let end = 0;
        for (const b of bs) {
          starts.push(frames.length);
          const f = blink(b.n, b.lag);
          frames.push(...f);
          end = frames.length;
          frames.push(...open(b.gap));
        }
        frames.push(...open(8));
        const g = run(samplesOf(frames));
        expect(g).toHaveLength(1);
        const t = g[0]!;
        expect(t.kind).toBe('triple-blink');
        expect(t.onsetMs).toBe(timeAt(starts[0]!));
        expect(t.tMs).toBe(timeAt(end)); // first open sample after the third closure
      },
    ), FC);
  });

  it('P-eye-triple-two: two closures (any spacing inside the window) fire nothing', () => {
    fc.assert(fc.property(
      fc.array(fc.record({ n: fc.integer({ min: 2, max: 9 }), gap: fc.integer({ min: 3, max: 12 }) }),
        { minLength: 2, maxLength: 2 }),
      (bs) => {
        const frames: Frame[] = open(8);
        for (const b of bs) frames.push(...blink(b.n), ...open(b.gap));
        frames.push(...open(30));
        expect(run(samplesOf(frames))).toEqual([]);
      },
    ), FC);
  });

  it('three closures spread over more than 2 s fire nothing (1 s gaps)', () => {
    const frames = [...open(8), ...blink(4), ...open(30), ...blink(4), ...open(30), ...blink(4), ...open(10)];
    expect(run(samplesOf(frames))).toEqual([]);
  });

  it('a both-eye closure longer than 800 ms fires nothing and breaks a triple in progress', () => {
    const long = [...open(8), ...blink(40), ...open(8)];
    expect(run(samplesOf(long))).toEqual([]);
    // control: blink, blink, blink fires; blink, LONG, blink, blink does not (the long closure resets the count)
    const three = [...open(8), ...blink(4), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(8)];
    expect(run(samplesOf(three))).toHaveLength(1);
    const broken = [...open(8), ...blink(4), ...open(5), ...blink(30), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(8)];
    expect(run(samplesOf(broken))).toEqual([]);
  });

  it('a fourth quick closure right after a triple is swallowed by the refractory period', () => {
    const frames = [...open(8), ...blink(4), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(8)];
    const g = run(samplesOf(frames));
    expect(g).toHaveLength(1);
    expect(g[0]!.kind).toBe('triple-blink');
  });
});

describe('guards (head pose, expression, head speed)', () => {
  // Validates: DEFAULT_EYE_PARAMS maxYawDeg 25, maxPitchDeg 25, maxSmile 0.6, maxJawOpen 0.35, maxHeadSpeedDps 40
  const winkFrames: Frame[] = [...open(6), ...wink('left', 8), ...open(8)];
  const tripleFrames: Frame[] = [...open(8), ...blink(4), ...open(5), ...blink(4), ...open(5), ...blink(4), ...open(8)];
  const patterns = [['wink', winkFrames], ['triple', tripleFrames]] as const;

  it('controls: both patterns fire when undisturbed', () => {
    expect(run(samplesOf(winkFrames))).toHaveLength(1);
    expect(run(samplesOf(tripleFrames))).toHaveLength(1);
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
    winkLeft: true, winkRight: true, triple: true,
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
