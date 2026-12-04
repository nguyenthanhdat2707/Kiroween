// v11 A — hold-to-drift. Pure, no DOM. When the head is held turned (offset beyond DRIFT_START_FRACTION of the usable
// range) and still for DRIFT_HOLD_MS, the cursor keeps moving in that direction like a joystick: smooth ramp, mild
// boost with offset, quick stop. Time comes from the sample clock (dtMs), so it is frame-rate independent.
import { smoothstep01 } from './gain.ts';

/** Head offset (fraction of the usable range on that axis, 0..1) beyond which drift may start. */
export const DRIFT_START_FRACTION = 0.70;
/** Drift ends when the offset falls below START - HYSTERESIS. */
export const DRIFT_HYSTERESIS = 0.05;
/** Head angular speed (deg/s, filtered) below which the head counts as still. Above settle exit (5), below a deliberate move. */
export const DRIFT_STILL_SPEED = 6;
/** The head must be past the start fraction AND still this long before drift starts. */
export const DRIFT_HOLD_MS = 400;
/** Smoothstep ramp from 0 to full drift speed. */
export const DRIFT_RAMP_MS = 600;
/** Full drift speed, canvas widths per second (owner 2026-12-04: much slower than the former 0.25). */
export const DRIFT_MAX_SPEED = 0.08;
/** Speed multiplier reached when the offset is at the end of its range. */
export const DRIFT_MAX_BOOST = 1.2;
/** Owner 2026-12-04: drift only left and right; the vertical axis never drifts. */
export const DRIFT_VERTICAL = false;
/** Time to ease to 0 when drift ends. */
export const DRIFT_STOP_MS = 150;
/** Larger gaps between samples are clamped so a stalled tracker never produces a jump. */
export const DRIFT_MAX_DT_MS = 100;

export interface DriftAxisState {
  /** Time the head has been past the start fraction and still. */
  readonly stillMs: number;
  readonly active: boolean;
  /** Time since drift became active (drives the ramp). */
  readonly rampMs: number;
  /** Current speed level 0..1 (before the offset boost); eased to 0 on stop. */
  readonly level: number;
  /** Last drift direction, -1 or 1 (0 until first start). */
  readonly dir: -1 | 0 | 1;
  /** Last boost factor 1..DRIFT_MAX_BOOST. */
  readonly boost: number;
}

export interface DriftState { readonly x: DriftAxisState; readonly y: DriftAxisState }

const IDLE_AXIS: DriftAxisState = Object.freeze({ stillMs: 0, active: false, rampMs: 0, level: 0, dir: 0, boost: 1 });
export const INITIAL_DRIFT_STATE: DriftState = Object.freeze({ x: IDLE_AXIS, y: IDLE_AXIS });

export interface DriftEdgeBlock { readonly x?: boolean; readonly y?: boolean }

/** Integral of smoothstep over x in [0, x] (x in ramp units); beyond 1 the level is 1. */
function smoothstepIntegral(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return x - 0.5;
  return x * x * x - (x * x * x * x) / 2;
}

/**
 * One axis. Time is integrated exactly over the step: only the part of the step after the hold threshold counts
 * toward the ramp, the ramp's smoothstep is integrated in closed form, and an ease-out integrates the linear
 * decay, so the covered distance does not depend on the frame rate.
 */
function axisStep(
  s: DriftAxisState, offset: number, still: boolean, dtMs: number, blocked: boolean,
): { move: number; state: DriftAxisState } {
  const mag = Number.isFinite(offset) ? Math.abs(offset) : 0;
  const sign = offset < 0 ? -1 : 1;
  const over = mag > (s.active ? DRIFT_START_FRACTION - DRIFT_HYSTERESIS : DRIFT_START_FRACTION);
  const sameSide = s.dir === 0 || s.dir === sign;
  let { stillMs, rampMs, level, dir, boost } = s;
  let active = s.active;
  let move = 0; // canvas fractions per second integrated over the step, in speed units (x * DRIFT_MAX_SPEED later)
  let activeDt = 0;
  if (!over || !still || (s.active && !sameSide) || blocked) {
    // Stop (or never start). Blocked at the canvas edge also needs a fresh hold afterwards.
    stillMs = 0;
    active = false;
  } else {
    const before = stillMs;
    stillMs += dtMs;
    if (!active && stillMs >= DRIFT_HOLD_MS) {
      active = true; rampMs = 0; dir = sign; level = 0;
      activeDt = stillMs - Math.max(before, DRIFT_HOLD_MS); // only the time after the threshold is drift time
    } else if (active) {
      activeDt = dtMs;
    }
  }
  if (active) {
    boost = 1 + (DRIFT_MAX_BOOST - 1) * Math.min(1, Math.max(0, (mag - DRIFT_START_FRACTION) / (1 - DRIFT_START_FRACTION)));
    const r0 = rampMs;
    rampMs += activeDt;
    level = smoothstep01(rampMs / DRIFT_RAMP_MS);
    move = (DRIFT_RAMP_MS * (smoothstepIntegral(rampMs / DRIFT_RAMP_MS) - smoothstepIntegral(r0 / DRIFT_RAMP_MS))) / 1000;
  } else if (level > 0) {
    const level1 = Math.max(0, level - dtMs / DRIFT_STOP_MS);
    const covered = level1 === 0 ? (level * level * DRIFT_STOP_MS) / 2 : ((level + level1) / 2) * dtMs;
    move = covered / 1000;
    level = level1;
    if (level === 0) rampMs = 0;
  } else {
    rampMs = 0;
    if (!over || !still) dir = 0;
  }
  return { move: dir * boost * DRIFT_MAX_SPEED * move, state: { stillMs, active, rampMs, level, dir, boost } };
}

/**
 * One drift step. `headOffset` is the head offset per axis as a signed fraction of the usable range in screen
 * direction (+x right, +y down; |1| = end of range). `headSpeed` is the filtered angular speed in deg/s. Returns the
 * cursor displacement in canvas fractions (x of width, y of height). `blocked` (cursor at the canvas edge in the drift
 * direction) stops that axis.
 */
export function driftStep(
  state: DriftState,
  headOffset: Readonly<{ x: number; y: number }>,
  headSpeed: number,
  dtMs: number,
  blocked: DriftEdgeBlock = {},
): { delta: { x: number; y: number }; state: DriftState } {
  const dt = Number.isFinite(dtMs) ? Math.min(DRIFT_MAX_DT_MS, Math.max(0, dtMs)) : 0;
  const still = Number.isFinite(headSpeed) && headSpeed < DRIFT_STILL_SPEED;
  const x = axisStep(state.x, headOffset.x, still, dt, blocked.x === true);
  const y = DRIFT_VERTICAL ? axisStep(state.y, headOffset.y, still, dt, blocked.y === true)
    : { move: 0, state: IDLE_AXIS };
  return { delta: { x: x.move, y: y.move }, state: { x: x.state, y: y.state } };
}

export const driftActive = (s: DriftState): boolean => s.x.level > 0 || s.y.level > 0;
