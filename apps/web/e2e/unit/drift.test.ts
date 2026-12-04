// v11-T4 [test] - hold-to-drift: pure driftStep (pipeline/drift.ts). Validates: docs/spec-debate/v11/PROPOSAL-hold-drift-face-grace.md A.1-A.4, A.6.
// Trigger needs offset > 0.70 AND head speed < 6 deg/s for 400 ms; smoothstep ramp over 600 ms to DRIFT_MAX_SPEED (boost up to
// DRIFT_MAX_BOOST); hysteresis 0.05; stop within 150 ms with no jump; blocked axis stops and needs a fresh hold; frame-rate independent.
// Owner 2026-12-04: slower drift (0.08 widths/s, boost 1.2) and horizontal only (DRIFT_VERTICAL=false). Speed and distance
// expectations are derived from the exported constants, not from hard-coded numbers.
// No randomness except the seeded fast-check properties (seed 42).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DRIFT_HOLD_MS, DRIFT_HYSTERESIS, DRIFT_MAX_BOOST, DRIFT_MAX_DT_MS, DRIFT_MAX_SPEED, DRIFT_RAMP_MS, DRIFT_START_FRACTION,
  DRIFT_STILL_SPEED, DRIFT_STOP_MS, DRIFT_VERTICAL, INITIAL_DRIFT_STATE, driftActive, driftStep, type DriftEdgeBlock, type DriftState,
} from '../../src/pipeline/drift.ts';

const FC = { numRuns: 100, seed: 42 } as const;

interface Run { readonly state: DriftState; readonly x: number; readonly y: number; readonly deltas: readonly number[] }

/** Feeds a constant input for `totalMs` in steps of `stepMs` (the last step is shortened so the total is exact). */
function run(
  from: DriftState, offset: { x: number; y: number }, speed: number, totalMs: number, stepMs: number, blocked: DriftEdgeBlock = {},
): Run {
  let state = from;
  let x = 0;
  let y = 0;
  const deltas: number[] = [];
  for (let t = 0; t < totalMs - 1e-9; t += stepMs) {
    const dt = Math.min(stepMs, totalMs - t);
    const r = driftStep(state, offset, speed, dt, blocked);
    state = r.state;
    x += r.delta.x;
    y += r.delta.y;
    deltas.push(r.delta.x);
  }
  return { state, x, y, deltas };
}
const X = (x: number): { x: number; y: number } => ({ x, y: 0 });
/** Boost applied at a given offset (mirrors the documented rule: 1 at the start fraction, DRIFT_MAX_BOOST at the end of range). */
const boostAt = (off: number): number =>
  1 + (DRIFT_MAX_BOOST - 1) * Math.min(1, Math.max(0, (off - DRIFT_START_FRACTION) / (1 - DRIFT_START_FRACTION)));
/** Distance after hold + ramp for a total time of HOLD + RAMP: the smoothstep integrates to 1/2 over the ramp. */
const rampDistance = (off: number): number => DRIFT_MAX_SPEED * boostAt(off) * (DRIFT_RAMP_MS / 1000) * 0.5;

describe('drift constants', () => {
  it('match the owner values of 2026-12-04', () => {
    expect(DRIFT_START_FRACTION).toBe(0.70);
    expect(DRIFT_HYSTERESIS).toBe(0.05);
    expect(DRIFT_STILL_SPEED).toBe(6);
    expect(DRIFT_HOLD_MS).toBe(400);
    expect(DRIFT_RAMP_MS).toBe(600);
    expect(DRIFT_MAX_SPEED).toBe(0.08);
    expect(DRIFT_MAX_BOOST).toBe(1.2);
    expect(DRIFT_VERTICAL).toBe(false);
    expect(DRIFT_STOP_MS).toBe(150);
  });
});

describe('driftStep trigger: offset AND stillness for 400 ms', () => {
  it('no drift below the start fraction however long the head is still', () => {
    const r = run(INITIAL_DRIFT_STATE, X(0.69), 0, 5000, 16);
    expect(r.x).toBe(0);
    expect(driftActive(r.state)).toBe(false);
  });

  it('no drift when the head is moving (speed >= 6 deg/s) even far past the start fraction', () => {
    const r = run(INITIAL_DRIFT_STATE, X(0.95), DRIFT_STILL_SPEED, 5000, 16);
    expect(r.x).toBe(0);
    expect(run(INITIAL_DRIFT_STATE, X(0.95), 30, 5000, 16).x).toBe(0);
  });

  it('no movement before 400 ms of stillness, movement right after', () => {
    const before = run(INITIAL_DRIFT_STATE, X(0.8), 0, DRIFT_HOLD_MS - 1, 1);
    expect(before.x).toBe(0);
    expect(before.state.x.active).toBe(false);
    const after = run(before.state, X(0.8), 0, 100, 10);
    expect(after.x).toBeGreaterThan(0);
    expect(after.state.x.active).toBe(true);
  });

  it('a moving blip resets the hold: 300 ms still, one fast frame, 300 ms still gives no drift', () => {
    const a = run(INITIAL_DRIFT_STATE, X(0.8), 0, 300, 10);
    const blip = run(a.state, X(0.8), 20, 10, 10);
    expect(blip.state.x.stillMs).toBe(0);
    const b = run(blip.state, X(0.8), 0, 300, 10);
    expect(b.x).toBe(0);
  });

  it('a dip below the start fraction resets the hold', () => {
    const a = run(INITIAL_DRIFT_STATE, X(0.8), 0, 390, 10);
    const dip = run(a.state, X(0.5), 0, 10, 10);
    const b = run(dip.state, X(0.8), 0, 300, 10);
    expect(b.x).toBe(0);
  });

  it('x drifts with the sign of the offset (negative = left)', () => {
    expect(run(INITIAL_DRIFT_STATE, X(-0.9), 0, 1500, 16).x).toBeLessThan(0);
    expect(run(INITIAL_DRIFT_STATE, X(0.9), 0, 1500, 16).x).toBeGreaterThan(0);
  });

  it('y never drifts: a held y offset past the fraction gives delta.y === 0 and an idle y state (DRIFT_VERTICAL=false)', () => {
    for (const oy of [0.85, -0.9, 1, -1, 5]) {
      const r = run(INITIAL_DRIFT_STATE, { x: 0, y: oy }, 0, 3000, 16);
      expect(r.y).toBe(0);
      expect(r.x).toBe(0);
      expect(r.state.y).toEqual(INITIAL_DRIFT_STATE.y);
      expect(r.state.y.active).toBe(false);
      expect(driftActive(r.state)).toBe(false);
    }
  });

  it('y stays idle while x drifts at the same time, and x is unaffected by y (property)', () => {
    const both = run(INITIAL_DRIFT_STATE, { x: -0.9, y: 0.85 }, 0, 1500, 16);
    expect(both.x).toBeLessThan(0);
    expect(both.y).toBe(0);
    expect(both.state.y).toEqual(INITIAL_DRIFT_STATE.y);
    fc.assert(fc.property(fc.double({ min: -5, max: 5, noNaN: true }), fc.double({ min: -5, max: 5, noNaN: true }), (ox, oy) => {
      const a = run(INITIAL_DRIFT_STATE, { x: ox, y: oy }, 0, 1500, 50);
      const b = run(INITIAL_DRIFT_STATE, { x: ox, y: 0 }, 0, 1500, 50);
      expect(a.y).toBe(0);
      expect(a.state.y).toEqual(INITIAL_DRIFT_STATE.y);
      expect(a.x).toBe(b.x);
    }), FC);
  });
});

describe('driftStep ramp and speed', () => {
  it('starts from 0 with no jump and the per-step movement never decreases while ramping', () => {
    const r = run(INITIAL_DRIFT_STATE, X(0.8), 0, DRIFT_HOLD_MS + DRIFT_RAMP_MS, 10);
    const moving = r.deltas.filter((d) => d > 0);
    expect(moving.length).toBeGreaterThan(50);
    const fullStep = DRIFT_MAX_SPEED * boostAt(0.8) * 0.01;
    expect(moving[0]!).toBeLessThan(fullStep * 0.01); // first step after the threshold is almost 0
    for (let i = 1; i < moving.length; i++) expect(moving[i]!).toBeGreaterThanOrEqual(moving[i - 1]! - 1e-12);
  });

  it('smoothstep: halfway through the ramp the level is 0.5', () => {
    const r = run(INITIAL_DRIFT_STATE, X(0.8), 0, DRIFT_HOLD_MS + DRIFT_RAMP_MS / 2, 10);
    expect(r.state.x.level).toBeCloseTo(0.5, 2);
  });

  it('steady speed is DRIFT_MAX_SPEED widths/s at the start fraction and DRIFT_MAX_SPEED x DRIFT_MAX_BOOST at the end of the range', () => {
    const settle = run(INITIAL_DRIFT_STATE, X(0.7001), 0, DRIFT_HOLD_MS + DRIFT_RAMP_MS + 100, 10);
    const lo = run(settle.state, X(0.7001), 0, 1000, 10).x;
    expect(lo).toBeCloseTo(DRIFT_MAX_SPEED, 4);
    const settleHi = run(INITIAL_DRIFT_STATE, X(1), 0, DRIFT_HOLD_MS + DRIFT_RAMP_MS + 100, 10);
    const hi = run(settleHi.state, X(1), 0, 1000, 10).x;
    expect(hi).toBeCloseTo(DRIFT_MAX_SPEED * DRIFT_MAX_BOOST, 4);
  });

  it('boost rises with the offset and never exceeds DRIFT_MAX_BOOST (property)', () => {
    fc.assert(fc.property(fc.double({ min: 0.71, max: 5, noNaN: true }), (off) => {
      const s = run(INITIAL_DRIFT_STATE, X(off), 0, 3000, 50);
      expect(s.state.x.boost).toBeGreaterThanOrEqual(1);
      expect(s.state.x.boost).toBeLessThanOrEqual(DRIFT_MAX_BOOST + 1e-12);
      const per = run(s.state, X(off), 0, 1000, 50).x;
      expect(per).toBeLessThanOrEqual(DRIFT_MAX_SPEED * DRIFT_MAX_BOOST + 1e-9);
      expect(per).toBeGreaterThanOrEqual(DRIFT_MAX_SPEED - 1e-9);
    }), FC);
  });

  it('covers MAX_SPEED x boost x RAMP/2 canvas widths in HOLD + RAMP ms at offset 0.8 (smoothstep integrates to 1/2)', () => {
    const r = run(INITIAL_DRIFT_STATE, X(0.8), 0, DRIFT_HOLD_MS + DRIFT_RAMP_MS, 16);
    expect(r.x).toBeCloseTo(rampDistance(0.8), 6);
  });

  it('a gap larger than DRIFT_MAX_DT_MS is clamped (a stalled tracker never produces a jump)', () => {
    const warm = run(INITIAL_DRIFT_STATE, X(0.9), 0, 2000, 16);
    const normal = driftStep(warm.state, X(0.9), 0, DRIFT_MAX_DT_MS).delta.x;
    const stalled = driftStep(warm.state, X(0.9), 0, 60_000).delta.x;
    expect(stalled).toBeCloseTo(normal, 9);
    expect(driftStep(warm.state, X(0.9), 0, -50).delta.x).toBe(0);
  });

  it('non-finite inputs never produce NaN or movement', () => {
    for (const [off, sp, dt] of [[NaN, 0, 16], [0.9, NaN, 16], [0.9, 0, NaN], [Infinity, 0, 16]] as const) {
      const r = driftStep(INITIAL_DRIFT_STATE, X(off), sp, dt);
      expect(Number.isFinite(r.delta.x)).toBe(true);
      expect(Number.isFinite(r.delta.y)).toBe(true);
      expect(r.delta.x).toBe(0);
    }
  });
});

describe('driftStep hysteresis', () => {
  const driftingAt = (): DriftState => run(INITIAL_DRIFT_STATE, X(0.8), 0, 2000, 16).state;

  it('does not start between START - HYSTERESIS and START', () => {
    expect(run(INITIAL_DRIFT_STATE, X(0.67), 0, 3000, 16).x).toBe(0);
  });

  it('keeps drifting while the offset is above START - HYSTERESIS (0.65)', () => {
    const r = run(driftingAt(), X(0.67), 0, 1000, 16);
    expect(r.x).toBeCloseTo(DRIFT_MAX_SPEED * boostAt(0.67), 6); // steady speed for 1 s: below the start fraction the boost is 1
    expect(r.state.x.active).toBe(true);
  });

  it('stops once the offset falls below 0.65', () => {
    const r = run(driftingAt(), X(0.64), 0, 300, 16);
    expect(r.state.x.active).toBe(false);
    expect(r.state.x.level).toBe(0);
  });

  it('a flicker around 0.70 does not chatter: once active it stays active for offsets in [0.65, 0.70]', () => {
    let st = driftingAt();
    for (let i = 0; i < 100; i++) {
      st = driftStep(st, X(i % 2 === 0 ? 0.66 : 0.71), 0, 16).state;
      expect(st.x.active).toBe(true);
    }
  });
});

describe('driftStep stop', () => {
  const driftingAt = (): DriftState => run(INITIAL_DRIFT_STATE, X(0.8), 0, 2000, 10).state;

  it('eases to 0 within DRIFT_STOP_MS when the head moves quickly, with no jump', () => {
    const st = driftingAt();
    const steady = driftStep(st, X(0.8), 0, 10).delta.x;
    const r = run(st, X(0.8), 20, DRIFT_STOP_MS, 10);
    expect(r.state.x.level).toBeLessThan(1e-9); // float residue of the linear ease-out
    expect(r.deltas[0]!).toBeLessThanOrEqual(steady + 1e-12); // never faster than steady state
    for (let i = 1; i < r.deltas.length; i++) expect(r.deltas[i]!).toBeLessThanOrEqual(r.deltas[i - 1]! + 1e-12);
    expect(run(r.state, X(0.8), 20, 500, 10).x).toBeLessThan(1e-9); // and nothing afterwards
  });

  it('the total movement after the stop is at most half a DRIFT_STOP_MS of full speed', () => {
    const st = driftingAt();
    const max = DRIFT_MAX_SPEED * DRIFT_MAX_BOOST;
    const r = run(st, X(0), 0, 1000, 10);
    expect(r.x).toBeLessThanOrEqual((max * DRIFT_STOP_MS) / 2 / 1000 + 1e-9);
    expect(r.x).toBeGreaterThan(0);
  });

  it('after a stop a fresh 400 ms hold is needed before it restarts', () => {
    const stopped = run(driftingAt(), X(0.8), 20, 300, 10).state;
    const r = run(stopped, X(0.8), 0, DRIFT_HOLD_MS - 10, 10);
    expect(r.x).toBe(0);
    expect(run(r.state, X(0.8), 0, 200, 10).x).toBeGreaterThan(0);
  });

  it('the offset crossing to the other side stops the drift', () => {
    const r = run(driftingAt(), X(-0.9), 0, 300, 10);
    expect(r.state.x.active).toBe(false);
    expect(r.x).toBeGreaterThanOrEqual(0); // only the eased tail in the old direction
  });

  it('the cursor reaching the canvas edge (blocked axis) stops that axis; leaving the edge needs a fresh hold', () => {
    const st = driftingAt();
    const r = run(st, X(0.8), 0, 300, 10, { x: true });
    expect(r.state.x.active).toBe(false);
    expect(r.state.x.level).toBe(0);
    expect(r.state.x.stillMs).toBe(0);
    const again = run(r.state, X(0.8), 0, DRIFT_HOLD_MS - 10, 10);
    expect(again.x).toBe(0);
  });

  it('y never drifts, with or without a blocked flag on either axis', () => {
    const st = run(INITIAL_DRIFT_STATE, { x: 0.8, y: 0.8 }, 0, 2000, 10).state;
    for (const blocked of [{}, { x: true }, { y: true }, { x: true, y: true }] as const) {
      const r = run(st, { x: 0.8, y: 0.8 }, 0, 500, 10, blocked);
      expect(r.y).toBe(0);
      expect(r.state.y.active).toBe(false);
      expect(r.state.y.level).toBe(0);
    }
    // a blocked x stops x only; the (idle) y state is untouched
    const bx = run(st, { x: 0.8, y: 0.8 }, 0, 500, 10, { x: true });
    expect(bx.state.x.active).toBe(false);
  });
});

describe('driftStep frame-rate independence', () => {
  it('10, 16, 33 and 100 ms steps cover the same distance within 3% for 1000 ms at offset 0.8', () => {
    const d = [10, 16, 33, 100].map((step) => run(INITIAL_DRIFT_STATE, X(0.8), 0, 1000, step).x);
    const ref = d[0]!;
    expect(ref).toBeCloseTo(rampDistance(0.8), 6);
    for (const v of d) expect(Math.abs(v - ref) / ref).toBeLessThan(0.03);
  });

  it('also holds for 3000 ms and for the stop tail (property over the step size)', () => {
    fc.assert(fc.property(fc.integer({ min: 5, max: 100 }), fc.double({ min: 0.72, max: 1, noNaN: true }), (step, off) => {
      const total = (s: number): number => {
        const a = run(INITIAL_DRIFT_STATE, X(off), 0, 3000, s);
        return a.x + run(a.state, X(0), 0, 400, s).x;
      };
      const ref = total(10);
      expect(Math.abs(total(step) - ref) / ref).toBeLessThan(0.03);
    }), FC);
  });
});
