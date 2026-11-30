// Task 14.2 [test] - @vj/vision pointer clutch machine (stepClutch): Held, Reanchor, no-jump release, face loss.
// Validates: R13.3 (absolute mapping plus a re-anchor offset), R13.6 / R13.7 (face loss and Work_Zone exit while
//            Tracking), R13.8 (Reanchor waits for a stable pose, timeout), R13.9 (re-centre uses a stable window),
//            R?-clutch (Held freezes the point, no-jump resume, face loss while Held keeps the point).
// Properties: P?-clutch-nojump (first displayed point after release equals the held point), P30 (purity of the
//             Head_Pointer inputs and outputs, extended to the clutch), P33 (face-lost and Work_Zone timing, extended:
//             Held and Reanchor are never replaced by Rest, Tracking is).
// Interface source: packages/vj-vision/src/{clutch,types}.ts (Pointer, ClutchInput, ClutchParams), tasks.md 10.1,
//   cd findings (Pointer reducer, "Con trỏ và bộ giảm trạng thái"), kc findings 3.1 (offset = held - map(head now)).
//
// Assumptions stated for the implementer (the types do not pin these down; change the test via spec-debate if wrong):
//  A1  `toggle` in Tracking gives Held at the Tracking position; `toggle` in Held gives Reanchor at the held point
//      with startedMs = the toggle time and no samples; `toggle` in Reanchor, SafetyHold, Rest, Inactive changes
//      nothing (cd command table: those cells are "-").
//  A2  Reanchor measures stability on the HeadSample pose (yawDeg, pitchDeg) of consecutive valid samples (faceFound,
//      head.eligible, head.faceState 'ok'). It becomes Tracking at the first sample where the trailing valid run has
//      at least REANCHOR_MIN_SAMPLES samples, spans at least REANCHOR_STABLE_MS and has a yaw and pitch range within
//      REANCHOR_SWING_DEG. An invalid sample clears the window. The tests use swings of <= 2 deg (stable) and
//      >= 7 deg (unstable), so range-versus-deviation conventions do not matter.
//  A3  The new Tracking offset is held - head.aim of the seeding sample, so position = head.aim + offset afterwards
//      (kc 3.1 "offset = Lpos - map(headAngleNow)"). The tests keep head.aim constant inside a stable run.
//  A4  A `timeout` input at startedMs + timeoutMs returns Held (Reanchor entered from Held), earlier ones are ignored.
//      The Pointer type carries no origin for Reanchor, so the "back to Rest" branch cannot be addressed from here.
//  A5  Tracking + a sample whose head.faceState is 'locked' gives SafetyHold at the last position, 'rest' gives Rest at
//      the last position; Held and Reanchor ignore face state for the position and never enter SafetyHold or Rest.
//  A6  `stop` gives Inactive from every state.
//  Not testable against the current interface (reported to the coordinator, not asserted): the neck-margin warning
//  (NECK_WARN_DEG) and the Rest auto-return window (REST_RETURN_STABLE_MS) have no field in ClutchParams.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MonoMs, Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { stepClutch } from '../src/clutch.ts';
import type {
  ClutchInput, ClutchParams, FaceState, HeadPointerState, HeadSample, HeadStep, Pointer,
} from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const H = CONSTANTS.head;
const ms = (n: number): MonoMs => n as MonoMs;

const PARAMS: ClutchParams = {
  stableMs: H.REANCHOR_STABLE_MS,
  swingDeg: H.REANCHOR_SWING_DEG,
  minSamples: H.REANCHOR_MIN_SAMPLES,
  timeoutMs: H.REANCHOR_TIMEOUT_MS,
};
const FRAME_MS = 33;
const BOUNDS = { width: 1366, height: 768 } as const;
const EMPTY_HEAD_STATE: HeadPointerState = {
  filteredPose: null,
  filteredVelocity: null,
  lastValidMs: null,
  outsideZoneSinceMs: null,
  aim: null,
};

interface SampleOptions {
  readonly faceState?: FaceState;
  readonly eligible?: boolean;
  readonly faceFound?: boolean;
  readonly aim?: Point | null;
}

function headSample(tMs: number, yawDeg: number, pitchDeg: number, faceFound = true): HeadSample {
  return { tMs: ms(tMs), yawDeg, pitchDeg, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound };
}
function sampleInput(tMs: number, yawDeg: number, pitchDeg: number, aim: Point, o: SampleOptions = {}): ClutchInput {
  const faceFound = o.faceFound ?? true;
  const faceState = o.faceState ?? (faceFound ? 'ok' : 'locked');
  const head: HeadStep = {
    state: EMPTY_HEAD_STATE,
    raw: faceFound ? aim : null,
    aim: o.aim === undefined ? aim : o.aim,
    eligible: o.eligible ?? (faceFound && faceState === 'ok'),
    faceState,
  };
  return { kind: 'sample', sample: headSample(tMs, yawDeg, pitchDeg, faceFound), head };
}
const toggle = (tMs: number): ClutchInput => ({ kind: 'toggle', tMs: ms(tMs) });
const timeout = (tMs: number): ClutchInput => ({ kind: 'timeout', tMs: ms(tMs) });
const stop = (tMs: number): ClutchInput => ({ kind: 'stop', tMs: ms(tMs) });

const tracking = (position: Point, offset: Point = { x: 0, y: 0 }): Pointer => ({ kind: 'Tracking', position, offset });
const held = (position: Point): Pointer => ({ kind: 'Held', position });

function fold(state: Pointer, inputs: readonly ClutchInput[], params: ClutchParams = PARAMS): Pointer[] {
  const states: Pointer[] = [];
  let current = state;
  for (const input of inputs) {
    current = stepClutch(current, input, params);
    states.push(current);
  }
  return states;
}
function last(states: readonly Pointer[]): Pointer {
  const state = states.at(-1);
  if (state === undefined) throw new Error('expected at least one state');
  return state;
}
function positionOf(p: Pointer): Point {
  if (p.kind === 'Inactive' || p.position === null) throw new Error(`state ${p.kind} has no position`);
  return p.position;
}
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
};

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

const pointArb = fc.record({
  x: fc.integer({ min: 100, max: BOUNDS.width - 100 }),
  y: fc.integer({ min: 100, max: BOUNDS.height - 100 }),
});
const stagePointArb = fc.record({
  x: fc.integer({ min: 0, max: BOUNDS.width }),
  y: fc.integer({ min: 0, max: BOUNDS.height }),
});
const poseArb = fc.record({
  yaw: fc.integer({ min: -150, max: 150 }).map((n) => n / 10),
  pitch: fc.integer({ min: -80, max: 80 }).map((n) => n / 10),
});

/** `count` valid samples every FRAME_MS from `startMs`, each within +-1 deg of the base pose, with a constant aim. */
function stableRun(startMs: number, count: number, base: { yaw: number; pitch: number }, aim: Point, jitter: readonly number[] = []): ClutchInput[] {
  return Array.from({ length: count }, (_, i) => {
    const j = jitter[i % Math.max(1, jitter.length)] ?? 0;
    return sampleInput(startMs + i * FRAME_MS, base.yaw + j, base.pitch - j, aim);
  });
}
const REANCHOR_AT = 10_000;
const HELD = { x: 683, y: 320 } as const;
const reanchorState = (position: Point = HELD): Pointer => stepClutch(held(position), toggle(REANCHOR_AT), PARAMS);

describe('stepClutch: Tracking <-> Held (Validates: R?-clutch, R13.3; Property ?-clutch)', () => {
  it('toggle in Tracking freezes the point: Held at exactly the Tracking position', () => {
    // Feature: vocal-joystick, Property ?-clutch: Held freezes the point
    fc.assert(
      fc.property(pointArb, pointArb, (position, offset) => {
        const next = stepClutch(tracking(position, offset), toggle(5000), PARAMS);
        return next.kind === 'Held' && next.position.x === position.x && next.position.y === position.y;
      }),
      FC,
    );
  });

  it('Held ignores every head sample, face loss and timeout: same kind, same point, no automatic release', () => {
    // Feature: vocal-joystick, Property ?-clutch: Held never releases by itself
    const inputArb = fc.oneof(
      fc.record({ t: fc.integer({ min: 0, max: 60_000 }), yaw: fc.integer({ min: -40, max: 40 }), pitch: fc.integer({ min: -30, max: 30 }), aim: stagePointArb, state: fc.constantFrom<FaceState>('ok', 'locked', 'rest', 'waiting') })
        .map((r) => sampleInput(r.t, r.yaw, r.pitch, r.aim, { faceState: r.state, faceFound: r.state === 'ok' })),
      fc.integer({ min: 0, max: 60_000 }).map(timeout),
    );
    fc.assert(
      fc.property(pointArb, fc.array(inputArb, { minLength: 1, maxLength: 40 }), (point, inputs) =>
        fold(held(point), inputs).every((s) => s.kind === 'Held' && s.position.x === point.x && s.position.y === point.y)),
      FC,
    );
  });

  it('Tracking follows head.aim + offset (the re-anchor offset of R13.3)', () => {
    fc.assert(
      fc.property(pointArb, pointArb, stagePointArb, (position, offset, aim) => {
        const next = stepClutch(tracking(position, offset), sampleInput(2000, 1, 1, aim), PARAMS);
        return next.kind === 'Tracking' && dist(next.position, { x: aim.x + offset.x, y: aim.y + offset.y }) <= 1e-6;
      }),
      FC,
    );
  });

  it('toggle in SafetyHold, Rest, Reanchor and Inactive changes nothing (command table cells are "-")', () => {
    const states: Pointer[] = [
      { kind: 'SafetyHold', position: { x: 10, y: 20 } },
      { kind: 'Rest', position: { x: 30, y: 40 } },
      { kind: 'Inactive' },
      reanchorState(),
    ];
    for (const state of states) expect(stepClutch(state, toggle(20_000), PARAMS)).toEqual(state);
  });

  it('stop gives Inactive from every state', () => {
    const states: Pointer[] = [
      tracking({ x: 1, y: 2 }),
      held({ x: 3, y: 4 }),
      reanchorState(),
      { kind: 'SafetyHold', position: null },
      { kind: 'Rest', position: { x: 5, y: 6 } },
      { kind: 'Inactive' },
    ];
    for (const state of states) expect(stepClutch(state, stop(30_000), PARAMS).kind).toBe('Inactive');
  });
});

describe('stepClutch: Reanchor starts at the held point and waits for a stable pose (Validates: R13.8, R13.9, R?-clutch)', () => {
  it('toggle in Held gives Reanchor at the held point, started at the toggle time, with no samples yet', () => {
    fc.assert(
      fc.property(pointArb, fc.integer({ min: 0, max: 100_000 }), (point, t) => {
        const next = stepClutch(held(point), toggle(t), PARAMS);
        return next.kind === 'Reanchor' && next.position.x === point.x && next.position.y === point.y
          && next.startedMs === t && next.samples.length === 0;
      }),
      FC,
    );
  });

  it('stays Reanchor at the held point while the pose is unstable (swing >= 7 deg between consecutive samples)', () => {
    // Feature: vocal-joystick, Property ?-clutch-nojump: nothing moves the point before release
    fc.assert(
      fc.property(poseArb, stagePointArb, fc.integer({ min: 8, max: 40 }), (base, aim, count) => {
        const inputs = Array.from({ length: count }, (_, i) =>
          sampleInput(REANCHOR_AT + 100 + i * FRAME_MS, base.yaw + (i % 2 === 0 ? 0 : 7), base.pitch, aim));
        return fold(reanchorState(), inputs).every((s) => s.kind === 'Reanchor' && dist(s.position, HELD) <= 1);
      }),
      FC,
    );
  });

  it('becomes Tracking after a stable run: >= REANCHOR_MIN_SAMPLES samples over >= REANCHOR_STABLE_MS', () => {
    const run = stableRun(REANCHOR_AT + 100, 12, { yaw: 3, pitch: -1 }, { x: 400, y: 200 }, [0, 1, -1, 0.5]);
    const states = fold(reanchorState(), run);
    expect(last(states).kind).toBe('Tracking');
  });

  it('does not release before REANCHOR_STABLE_MS has elapsed (span 200 ms, 6 samples) and does at 250 ms (6 samples)', () => {
    const aim = { x: 400, y: 200 };
    const times = (span: number): number[] => Array.from({ length: 6 }, (_, i) => REANCHOR_AT + 100 + (i * span) / 5);
    const run = (span: number) => times(span).map((t) => sampleInput(t, 3, -1, aim));
    expect(fold(reanchorState(), run(200)).every((s) => s.kind === 'Reanchor')).toBe(true);
    expect(last(fold(reanchorState(), run(PARAMS.stableMs))).kind).toBe('Tracking');
  });

  it('does not release with fewer than REANCHOR_MIN_SAMPLES samples even over a long span (4 samples over 300 ms)', () => {
    const aim = { x: 400, y: 200 };
    const four = [0, 100, 200, 300].map((dt) => sampleInput(REANCHOR_AT + 100 + dt, 3, -1, aim));
    const five = [0, 75, 150, 225, 300].map((dt) => sampleInput(REANCHOR_AT + 100 + dt, 3, -1, aim));
    expect(fold(reanchorState(), four).every((s) => s.kind === 'Reanchor')).toBe(true);
    expect(last(fold(reanchorState(), five)).kind).toBe('Tracking');
  });

  it('a swing of >= 7 deg inside the window defeats the stable test; a window that slides past it succeeds', () => {
    const aim = { x: 400, y: 200 };
    const unstable = stableRun(REANCHOR_AT + 100, 12, { yaw: 3, pitch: -1 }, aim);
    unstable[6] = sampleInput(REANCHOR_AT + 100 + 6 * FRAME_MS, 10, -1, aim);
    // The spike sits at 6; samples 0..5 are too short for 250 ms, so no release up to and including the sample after it.
    expect(fold(reanchorState(), unstable.slice(0, 8)).every((s) => s.kind === 'Reanchor')).toBe(true);
    // After enough quiet samples at the new pose the trailing window is stable again.
    const recovery = stableRun(REANCHOR_AT + 100 + 7 * FRAME_MS, 14, { yaw: 10, pitch: -1 }, aim);
    expect(last(fold(reanchorState(), [...unstable.slice(0, 7), ...recovery])).kind).toBe('Tracking');
  });

  it('a lost face, an ineligible sample or a locked face state clears the stable window', () => {
    const aim = { x: 400, y: 200 };
    for (const bad of [
      (t: number) => sampleInput(t, 3, -1, aim, { faceFound: false }),
      (t: number) => sampleInput(t, 3, -1, aim, { eligible: false, faceState: 'ok' }),
      (t: number) => sampleInput(t, 3, -1, aim, { faceState: 'locked', eligible: false }),
    ]) {
      // 4 good samples (99 ms), one bad sample, 4 good samples (99 ms): 9 samples and 264 ms in total, but never 250 ms contiguous.
      const before = stableRun(REANCHOR_AT + 100, 4, { yaw: 3, pitch: -1 }, aim);
      const gap = bad(REANCHOR_AT + 100 + 4 * FRAME_MS);
      const after = stableRun(REANCHOR_AT + 100 + 5 * FRAME_MS, 4, { yaw: 3, pitch: -1 }, aim);
      const states = fold(reanchorState(), [...before, gap, ...after]);
      expect(states.every((s) => s.kind === 'Reanchor')).toBe(true);
    }
  });

  it('face loss and Work_Zone exit during Reanchor never enter Rest or SafetyHold; the held point stays', () => {
    const aim = { x: 400, y: 200 };
    const lost = Array.from({ length: 40 }, (_, i) =>
      sampleInput(REANCHOR_AT + 50 + i * FRAME_MS, 0, 0, aim, { faceFound: false, faceState: i < 10 ? 'locked' : 'rest', eligible: false }));
    for (const s of fold(reanchorState(), lost)) {
      expect(s.kind).toBe('Reanchor');
      expect(dist(positionOf(s), HELD)).toBeLessThanOrEqual(1);
    }
  });
});

describe('stepClutch: no-jump release (Validates: R?-clutch, R13.3; Property ?-clutch-nojump)', () => {
  /** Held point, a stable pose (any), an aim at that pose (any), and a count of stable samples. */
  const releaseArb = fc.record({
    heldPoint: pointArb,
    base: poseArb,
    aim: stagePointArb,
    count: fc.integer({ min: 9, max: 24 }),
    jitter: fc.array(fc.integer({ min: -10, max: 10 }).map((n) => n / 10), { minLength: 1, maxLength: 5 }),
  });

  function release(r: { heldPoint: Point; base: { yaw: number; pitch: number }; aim: Point; count: number; jitter: readonly number[] }): { states: Pointer[]; first: Pointer | undefined } {
    const states = fold(reanchorState(r.heldPoint), stableRun(REANCHOR_AT + 100, r.count, r.base, r.aim, r.jitter));
    return { states, first: states.find((s) => s.kind === 'Tracking') };
  }

  it('the first displayed point after release equals the held point within 1 CSS px, wherever the head is now', () => {
    // Feature: vocal-joystick, Property ?-clutch-nojump: first displayed point after release equals the held point
    fc.assert(
      fc.property(releaseArb, (r) => {
        const { first } = release(r);
        return first !== undefined && dist(positionOf(first), r.heldPoint) <= 1;
      }),
      FC,
    );
  });

  it('every state before the release stays at the held point (the cursor does not drift while waiting)', () => {
    // Feature: vocal-joystick, Property ?-clutch-nojump
    fc.assert(
      fc.property(releaseArb, (r) => {
        const { states } = release(r);
        const firstTracking = states.findIndex((s) => s.kind === 'Tracking');
        return firstTracking > 0 && states.slice(0, firstTracking).every((s) => dist(positionOf(s), r.heldPoint) <= 1);
      }),
      FC,
    );
  });

  it('after release the displayed point moves with the head (relative to the held point), not with the absolute aim', () => {
    // Feature: vocal-joystick, Property ?-clutch-nojump: continuation uses the new offset
    fc.assert(
      fc.property(
        releaseArb,
        fc.record({ dx: fc.integer({ min: -80, max: 80 }), dy: fc.integer({ min: -80, max: 80 }) }),
        (r, move) => {
          const { states, first } = release(r);
          if (first === undefined) return false;
          const aimNow = { x: r.aim.x + move.dx, y: r.aim.y + move.dy };
          const next = stepClutch(last(states), sampleInput(REANCHOR_AT + 100 + r.count * FRAME_MS, r.base.yaw, r.base.pitch, aimNow), PARAMS);
          return next.kind === 'Tracking' && dist(next.position, { x: r.heldPoint.x + move.dx, y: r.heldPoint.y + move.dy }) <= 1;
        },
      ),
      FC,
    );
  });

  it('negative control: a naive release that adopts head.aim is falsified by the same generator', () => {
    expect(isFalsified(releaseArb, (r) => dist(r.aim, r.heldPoint) <= 1)).toBe(true);
  });

  it('SafetyHold resumes at the point it held, not at the head position', () => {
    fc.assert(
      fc.property(pointArb, stagePointArb, (point, aim) => {
        const next = stepClutch({ kind: 'SafetyHold', position: point }, sampleInput(3000, 0, 0, aim), PARAMS);
        return next.kind === 'Tracking' && dist(next.position, point) <= 1;
      }),
      FC,
    );
  });

  it('full cycle: Tracking, toggle, head turns away, toggle, head returns to a new pose: point continues from the held one', () => {
    const start = tracking({ x: 900, y: 300 }, { x: 0, y: 0 });
    const afterHold = stepClutch(start, toggle(1000), PARAMS);
    expect(afterHold).toEqual(held({ x: 900, y: 300 }));
    // The head turns far away while Held: nothing moves.
    const away = fold(afterHold, [sampleInput(1100, 20, 0, { x: 1366, y: 300 }), sampleInput(1200, -20, 5, { x: 0, y: 200 })]);
    expect(last(away)).toEqual(held({ x: 900, y: 300 }));
    const released = fold(stepClutch(last(away), toggle(2000), PARAMS), stableRun(2100, 10, { yaw: 2, pitch: 1 }, { x: 560, y: 410 }));
    const tracked = released.find((s) => s.kind === 'Tracking');
    expect(tracked).toBeDefined();
    expect(dist(positionOf(tracked as Pointer), { x: 900, y: 300 })).toBeLessThanOrEqual(1);
  });
});

describe('stepClutch: Reanchor timeout (Validates: R13.8, R?-clutch; Property ?-clutch)', () => {
  it('REANCHOR_TIMEOUT_MS is 7000 ms', () => {
    expect(H.REANCHOR_TIMEOUT_MS).toBe(7000);
  });

  it('a timeout input 7000 ms after the start returns Held at the held point; 6999 ms does not', () => {
    const start = reanchorState();
    expect(stepClutch(start, timeout(REANCHOR_AT + 6999), PARAMS).kind).toBe('Reanchor');
    const back = stepClutch(start, timeout(REANCHOR_AT + 7000), PARAMS);
    expect(back).toEqual(held(HELD));
  });

  it('a timeout after some unstable samples still returns Held at the held point, and the user can try again', () => {
    const aim = { x: 100, y: 100 };
    const swinging = Array.from({ length: 20 }, (_, i) => sampleInput(REANCHOR_AT + 100 + i * FRAME_MS, i % 2 === 0 ? 0 : 9, 0, aim));
    const mid = last(fold(reanchorState(), swinging));
    expect(mid.kind).toBe('Reanchor');
    const back = stepClutch(mid, timeout(REANCHOR_AT + 7000), PARAMS);
    expect(back).toEqual(held(HELD));
    expect(stepClutch(back, toggle(REANCHOR_AT + 7500), PARAMS).kind).toBe('Reanchor');
  });

  it('the timeout honours ClutchParams.timeoutMs (a 1000 ms parameter times out at 1000 ms, not 7000)', () => {
    const short: ClutchParams = { ...PARAMS, timeoutMs: 1000 };
    const start = stepClutch(held(HELD), toggle(0), short);
    expect(stepClutch(start, timeout(999), short).kind).toBe('Reanchor');
    expect(stepClutch(start, timeout(1000), short).kind).toBe('Held');
  });

  it('a timeout in Held, Tracking, Rest or SafetyHold changes nothing', () => {
    const states: Pointer[] = [held(HELD), tracking(HELD), { kind: 'Rest', position: HELD }, { kind: 'SafetyHold', position: HELD }];
    for (const state of states) expect(stepClutch(state, timeout(99_000), PARAMS)).toEqual(state);
  });
});

describe('stepClutch: face loss and Work_Zone exit (Validates: R13.6, R13.7, R?-clutch; Properties 33, ?-clutch)', () => {
  const AIM = { x: 500, y: 250 };

  it('face loss while Held keeps the held point (and so the placed point A): still Held, never Rest', () => {
    // Feature: vocal-joystick, Property 33: face-lost timing extended to the clutch (Held keeps A)
    for (const faceState of ['locked', 'rest'] as const) {
      const lost = Array.from({ length: 30 }, (_, i) => sampleInput(5000 + i * FRAME_MS, 0, 0, AIM, { faceFound: false, faceState, eligible: false }));
      for (const s of fold(held(HELD), lost)) expect(s).toEqual(held(HELD));
    }
  });

  it('Tracking with a locked face (FACE_LOCK_MS) holds the last position in SafetyHold; a rest face gives Rest at that position', () => {
    // Feature: vocal-joystick, Property 33: face-lost and Work_Zone timing
    const point = { x: 640, y: 360 };
    const locked = stepClutch(tracking(point), sampleInput(6000, 0, 0, AIM, { faceFound: false, faceState: 'locked', eligible: false }), PARAMS);
    expect(locked).toEqual({ kind: 'SafetyHold', position: point });
    const rest = stepClutch(tracking(point), sampleInput(6600, 0, 0, AIM, { faceFound: false, faceState: 'rest', eligible: false }), PARAMS);
    expect(rest).toEqual({ kind: 'Rest', position: point });
  });

  it('Tracking with a face outside the Work_Zone (head.eligible false, state locked) also holds in SafetyHold', () => {
    const point = { x: 640, y: 360 };
    const next = stepClutch(tracking(point), sampleInput(6000, 40, 0, AIM, { faceState: 'locked', eligible: false }), PARAMS);
    expect(next).toEqual({ kind: 'SafetyHold', position: point });
  });

  it('a single valid sample does not take Rest back to Tracking (the return needs a stable 1 s window)', () => {
    const rest: Pointer = { kind: 'Rest', position: { x: 10, y: 10 } };
    expect(stepClutch(rest, sampleInput(7000, 0, 0, AIM), PARAMS)).toEqual(rest);
  });

  it('face loss does not change what Held does with a later release: the held point survives and Reanchor starts from it', () => {
    const lost = sampleInput(5000, 0, 0, AIM, { faceFound: false, faceState: 'rest', eligible: false });
    const start = stepClutch(stepClutch(held(HELD), lost, PARAMS), toggle(5100), PARAMS);
    expect(start).toMatchObject({ kind: 'Reanchor', position: HELD, startedMs: 5100 });
  });
});

describe('stepClutch: purity and stability of the contract (Validates: R13.10; Property 30)', () => {
  const inputArb = fc.oneof(
    fc.integer({ min: 0, max: 30_000 }).map(toggle),
    fc.integer({ min: 0, max: 30_000 }).map(timeout),
    fc.record({ t: fc.integer({ min: 0, max: 30_000 }), yaw: fc.integer({ min: -30, max: 30 }), pitch: fc.integer({ min: -20, max: 20 }), aim: stagePointArb, ok: fc.boolean() })
      .map((r) => sampleInput(r.t, r.yaw, r.pitch, r.aim, { faceFound: r.ok, faceState: r.ok ? 'ok' : 'locked' })),
  );
  const startArb = fc.oneof(
    pointArb.map((p) => tracking(p, { x: 3, y: -4 })),
    pointArb.map(held),
    fc.constant<Pointer>({ kind: 'Inactive' }),
    fc.constant<Pointer>({ kind: 'SafetyHold', position: null }),
  );

  it('the same state and input give an equal result, and frozen inputs are never mutated', () => {
    // Feature: vocal-joystick, Property 30: Head_Pointer purity (clutch)
    fc.assert(
      fc.property(startArb, fc.array(inputArb, { minLength: 1, maxLength: 25 }), (start, inputs) => {
        const frozenStart = deepFreeze(clone(start));
        const frozenInputs = deepFreeze(clone(inputs));
        const a = fold(frozenStart, frozenInputs);
        const b = fold(clone(start), clone(inputs));
        return JSON.stringify(a) === JSON.stringify(b);
      }),
      FC,
    );
  });

  it('every result is a closed Pointer kind with finite coordinates', () => {
    const KINDS = new Set(['Tracking', 'Held', 'Reanchor', 'SafetyHold', 'Rest', 'Inactive']);
    fc.assert(
      fc.property(startArb, fc.array(inputArb, { minLength: 1, maxLength: 25 }), (start, inputs) =>
        fold(start, inputs).every((s) => KINDS.has(s.kind) && (s.kind === 'Inactive' || s.position === null || (Number.isFinite(s.position.x) && Number.isFinite(s.position.y))))),
      FC,
    );
  });

  it('once Inactive, nothing but a new session (outside this machine) leaves it', () => {
    fc.assert(
      fc.property(fc.array(inputArb, { minLength: 1, maxLength: 25 }), (inputs) =>
        fold({ kind: 'Inactive' }, inputs).every((s) => s.kind === 'Inactive')),
      FC,
    );
  });
});
