import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type {
  FaceLostConfig, FaceState, HeadPointerParams, HeadPointerState, HeadSample, HeadStep, SettleParams, SettleState,
} from './types.ts';

const { head: defaults } = CONSTANTS;

export const INITIAL_HEAD_POINTER_STATE: HeadPointerState = Object.freeze({
  filteredPose: null,
  filteredVelocity: null,
  lastValidMs: null,
  outsideZoneSinceMs: null,
  aim: null,
});

function relativePose(pose: Pose, neutral: Pose): Pose {
  return { yawDeg: pose.yawDeg - neutral.yawDeg, pitchDeg: pose.pitchDeg - neutral.pitchDeg };
}

function project(
  pose: Pose,
  bounds: Bounds,
  params: Pick<HeadPointerParams, 'yawRangeDeg' | 'pitchUpDeg' | 'pitchDownDeg' | 'invertX'>,
): Point {
  const yaw = params.invertX ? -pose.yawDeg : pose.yawDeg;
  return {
    x: bounds.width * (0.5 + yaw / (2 * params.yawRangeDeg)),
    y: bounds.height * ((params.pitchUpDeg - pose.pitchDeg) / (params.pitchUpDeg + params.pitchDownDeg)),
  };
}

/** Unclamped projection of `pose` relative to `neutral` into stage coordinates. */
export function projectPose(
  pose: Pose,
  neutral: Pose,
  bounds: Bounds,
  params: Pick<HeadPointerParams, 'yawRangeDeg' | 'pitchUpDeg' | 'pitchDownDeg' | 'invertX'>,
): Point {
  return project(relativePose(pose, neutral), bounds, params);
}

/** Scale a normal-mode point by `factor` relative to `anchorNormal`, anchored at `anchorCursor` (no jump on entry). */
export function applyDrawGain(
  normalPoint: Point,
  anchorNormal: Point,
  anchorCursor: Point,
  factor: number,
): Point {
  return {
    x: anchorCursor.x + factor * (normalPoint.x - anchorNormal.x),
    y: anchorCursor.y + factor * (normalPoint.y - anchorNormal.y),
  };
}

/** Shift `neutral` so `pose` projects (at normal 1.0× gain) to `target` without clamping. */
export function neutralForPoint(
  pose: Pose,
  target: Point,
  neutral: Pose,
  bounds: Bounds,
  params: Pick<HeadPointerParams, 'yawRangeDeg' | 'pitchUpDeg' | 'pitchDownDeg' | 'invertX'>,
): Pose {
  const sign = params.invertX ? -1 : 1;
  return {
    yawDeg: bounds.width > 0
      ? pose.yawDeg - sign * params.yawRangeDeg * ((2 * target.x) / bounds.width - 1)
      : neutral.yawDeg,
    pitchDeg: bounds.height > 0
      ? pose.pitchDeg - (params.pitchUpDeg - (target.y / bounds.height) * (params.pitchUpDeg + params.pitchDownDeg))
      : neutral.pitchDeg,
  };
}

function clampToStage(point: Point, bounds: Bounds): Point {
  return {
    x: Math.max(0, Math.min(bounds.width, point.x)),
    y: Math.max(0, Math.min(bounds.height, point.y)),
  };
}

// One Euro filter, Casiez, Roussel and Vogel, CHI 2012.
function filterAngle(
  raw: number,
  previousRaw: number,
  filtered: number,
  velocity: number,
  dt: number,
  params: HeadPointerParams,
): { value: number; velocity: number } {
  const alpha = (cutoffHz: number) => {
    const rate = 2 * Math.PI * cutoffHz * dt;
    return rate / (1 + rate);
  };
  const derivative = (raw - previousRaw) / dt;
  const nextVelocity = velocity + alpha(params.dCutoffHz) * (derivative - velocity);
  const cutoff = params.minCutoffHz + params.beta * Math.abs(nextVelocity);
  return { value: filtered + alpha(cutoff) * (raw - filtered), velocity: nextVelocity };
}

function filterPose(
  state: HeadPointerState,
  head: HeadSample,
  params: HeadPointerParams,
): { filteredPose: Pose; filteredVelocity: Pose } {
  const previous = state.previousPose ?? state.filteredPose;
  const filtered = state.filteredPose;
  const velocity = state.filteredVelocity;
  if (state.lastValidMs === null || !filtered || !velocity || !previous) {
    return {
      filteredPose: { yawDeg: head.yawDeg, pitchDeg: head.pitchDeg },
      filteredVelocity: { yawDeg: 0, pitchDeg: 0 },
    };
  }

  const dt = (head.tMs - state.lastValidMs) / 1000;
  if (dt <= 0) return { filteredPose: filtered, filteredVelocity: velocity };

  const yaw = filterAngle(head.yawDeg, previous.yawDeg, filtered.yawDeg, velocity.yawDeg, dt, params);
  const pitch = filterAngle(head.pitchDeg, previous.pitchDeg, filtered.pitchDeg, velocity.pitchDeg, dt, params);
  return {
    filteredPose: { yawDeg: yaw.value, pitchDeg: pitch.value },
    filteredVelocity: { yawDeg: yaw.velocity, pitchDeg: pitch.velocity },
  };
}

export const DEFAULT_SETTLE_PARAMS: SettleParams = Object.freeze({
  speedInDps: defaults.SETTLE_SPEED_IN_DPS,
  speedOutDps: defaults.SETTLE_SPEED_OUT_DPS,
  settleMs: defaults.SETTLE_MS,
  radiusMinDeg: defaults.SETTLE_RADIUS_MIN_DEG,
  sigmaK: defaults.SETTLE_SIGMA_K,
  jitterAlpha: defaults.SETTLE_JITTER_ALPHA,
  jitterInitDeg: defaults.SETTLE_JITTER_INIT_DEG,
  glideMs: defaults.SETTLE_GLIDE_MS,
});

/**
 * Adaptive settle with hysteresis (interaction v3 §1 B). Enters Settled after the filtered speed stays below
 * speedIn for settleMs and freezes the pose; leaves when the filtered pose moves more than
 * max(radiusMin, sigmaK·σ) from the frozen pose or the speed exceeds speedOut. σ is the tracker jitter learned
 * online from the raw − filtered residual while slow, so the exit radius adapts to camera, light and distance.
 */
export function stepSettle(
  previous: SettleState | undefined,
  raw: Pose,
  filtered: Pose,
  velocity: Pose,
  tMs: MonoMs,
  params: SettleParams,
): { state: SettleState; pose: Pose; settled: boolean; exited: boolean } {
  const s: SettleState = previous ?? {
    jitterVar: params.jitterInitDeg ** 2, slowSinceMs: null, heldPose: null, glideUntilMs: null,
  };
  const speed = Math.hypot(velocity.yawDeg, velocity.pitchDeg);
  const slow = speed < params.speedInDps;
  const residual = ((raw.yawDeg - filtered.yawDeg) ** 2 + (raw.pitchDeg - filtered.pitchDeg) ** 2) / 2;
  const jitterVar = slow ? s.jitterVar + params.jitterAlpha * (residual - s.jitterVar) : s.jitterVar;
  const BIAS_ALPHA = 0.2;
  const biasYawDeg = (s.biasYawDeg ?? 0) + BIAS_ALPHA * ((raw.yawDeg - filtered.yawDeg) - (s.biasYawDeg ?? 0));
  const biasPitchDeg = (s.biasPitchDeg ?? 0) + BIAS_ALPHA * ((raw.pitchDeg - filtered.pitchDeg) - (s.biasPitchDeg ?? 0));
  // The filter has caught up when the signed residual is small next to the jitter (or tiny in absolute terms).
  const converged = Math.hypot(biasYawDeg, biasPitchDeg) <= Math.max(0.03, 0.5 * Math.sqrt(jitterVar));
  const slowSinceMs = slow ? s.slowSinceMs ?? tMs : null;
  const radius = Math.max(params.radiusMinDeg, params.sigmaK * Math.sqrt(jitterVar));
  let heldPose = s.heldPose;
  let exited = false;
  if (heldPose !== null) {
    const drift = Math.hypot(filtered.yawDeg - heldPose.yawDeg, filtered.pitchDeg - heldPose.pitchDeg);
    if (drift > radius || speed > params.speedOutDps) { heldPose = null; exited = true; }
  } else if (slowSinceMs !== null && tMs - slowSinceMs >= params.settleMs && converged) {
    // Freeze only once the filter has caught up with the head: freezing during the One Euro lag after a large
    // move would stop the pointer short of where the user looks (v3-T3 property 3 counterexample).
    heldPose = { yawDeg: filtered.yawDeg, pitchDeg: filtered.pitchDeg };
  }
  const glideUntilMs = exited ? (tMs + params.glideMs) as MonoMs : s.glideUntilMs !== null && tMs < s.glideUntilMs ? s.glideUntilMs : null;
  return {
    state: { jitterVar, biasYawDeg, biasPitchDeg, slowSinceMs: exited ? null : slowSinceMs, heldPose, glideUntilMs },
    pose: heldPose ?? filtered,
    settled: heldPose !== null,
    exited,
  };
}

function glide(previous: Point | null, target: Point, dtMs: number, untilMs: number | null, tMs: number): Point {
  if (previous === null || untilMs === null || tMs >= untilMs) return target;
  const k = Math.min(1, dtMs / Math.max(dtMs, untilMs - tMs + dtMs));
  return { x: previous.x + (target.x - previous.x) * k, y: previous.y + (target.y - previous.y) * k };
}

function leash(previous: Point | null, target: Point, radius: number): Point {
  if (previous === null) return target;
  const dx = target.x - previous.x;
  const dy = target.y - previous.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= radius) return previous;
  const remaining = radius / distance;
  return { x: target.x - dx * remaining, y: target.y - dy * remaining };
}

function faceStateAt(lastValidMs: MonoMs | null, now: MonoMs, config: FaceLostConfig): FaceState {
  if (lastValidMs === null) return 'waiting';
  const age = now - lastValidMs;
  if (age >= config.restMs) return 'rest';
  return age >= config.lockMs ? 'locked' : 'ok';
}

function workZoneState(outsideSince: MonoMs | null, now: MonoMs): FaceState {
  if (outsideSince === null) return 'ok';
  return now - outsideSince >= defaults.WORK_ZONE_REST_MS ? 'rest' : 'locked';
}

// credit: Tracky Mouse (MIT) headTiltYawRange and dead-band, re-implemented, credited
export function stepHeadPointer(
  state: HeadPointerState,
  head: HeadSample,
  neutral: Pose,
  bounds: Bounds,
  params: HeadPointerParams,
): HeadStep {
  const previousAim = state.aim === null ? null : clampToStage(state.aim, bounds);
  const faceState = faceStateAt(state.lastValidMs, head.tMs, {
    lockMs: defaults.FACE_LOCK_MS,
    restMs: defaults.FACE_REST_MS,
  });
  if (!head.faceFound || !Number.isFinite(head.yawDeg) || !Number.isFinite(head.pitchDeg)) {
    return {
      state: {
        ...state,
        aim: previousAim,
        outsideZoneSinceMs: faceState === 'ok' ? state.outsideZoneSinceMs : null,
      },
      raw: null,
      aim: previousAim,
      eligible: false,
      faceState: faceState === 'ok' ? workZoneState(state.outsideZoneSinceMs, head.tMs) : faceState,
    };
  }

  const relative = relativePose(head, neutral);
  const rawNormal = project(relative, bounds, params);
  const raw = params.gain === undefined
    ? rawNormal
    : applyDrawGain(rawNormal, params.gain.anchorNormal, params.gain.anchorCursor, params.gain.factor);
  const inside = inWorkZone(
    head, neutral, params.yawRangeDeg + defaults.YAW_LOCK_MARGIN_DEG, defaults.TURN_LOCK_DEG,
  );
  const outsideZoneSinceMs = inside ? null : state.outsideZoneSinceMs ?? head.tMs;
  const filtered = filterPose(state, head, params);
  const settle = params.settle === undefined || state.lastValidMs === null
    ? null
    : stepSettle(state.settle, head, filtered.filteredPose, filtered.filteredVelocity, head.tMs, params.settle);
  const pose = settle?.pose ?? filtered.filteredPose;
  const normalTarget = project(relativePose(pose, neutral), bounds, params);
  const scaledTarget = params.gain === undefined
    ? normalTarget
    : applyDrawGain(normalTarget, params.gain.anchorNormal, params.gain.anchorCursor, params.gain.factor);
  const target = clampToStage(scaledTarget, bounds);
  const dtMs = state.lastValidMs === null ? 0 : head.tMs - state.lastValidMs;
  const glided = settle === null ? target : glide(previousAim, target, dtMs, settle.state.glideUntilMs, head.tMs);
  const aim = settle?.settled && previousAim !== null ? previousAim : leash(previousAim, glided, params.leashPx);
  return {
    state: {
      ...filtered,
      previousPose: { yawDeg: head.yawDeg, pitchDeg: head.pitchDeg },
      lastValidMs: head.tMs,
      outsideZoneSinceMs,
      aim,
      ...(settle === null ? {} : { settle: settle.state }),
    },
    raw,
    aim,
    eligible: inside,
    faceState: workZoneState(outsideZoneSinceMs, head.tMs),
    ...(settle === null ? {} : { settled: settle.settled }),
  };
}

export function headPointerPosition(
  history: readonly HeadSample[],
  neutral: Pose,
  bounds: Bounds,
  params: HeadPointerParams,
): Point {
  let state = INITIAL_HEAD_POINTER_STATE;
  for (const head of history) state = stepHeadPointer(state, head, neutral, bounds, params).state;
  return state.aim ?? project({ yawDeg: 0, pitchDeg: 0 }, bounds, params);
}

export function faceLostState(history: readonly HeadSample[], now: MonoMs, config: FaceLostConfig): FaceState {
  let latest: MonoMs | null = null;
  for (const head of history) {
    if (head.faceFound && head.tMs <= now && (latest === null || head.tMs > latest)) latest = head.tMs;
  }
  return faceStateAt(latest, now, config);
}

export function inWorkZone(
  head: HeadSample,
  neutral: Pose,
  turnLockDeg: number,
  pitchDownLockDeg = turnLockDeg,
): boolean {
  const { yawDeg, pitchDeg } = relativePose(head, neutral);
  return head.faceFound
    && Number.isFinite(pitchDeg)
    && Math.abs(yawDeg) <= turnLockDeg
    && pitchDeg >= -pitchDownLockDeg;
}
