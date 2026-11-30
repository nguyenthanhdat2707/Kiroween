import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { FaceLostConfig, FaceState, HeadPointerParams, HeadPointerState, HeadSample, HeadStep } from './types.ts';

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

function project(pose: Pose, bounds: Bounds, params: HeadPointerParams): Point {
  return {
    x: bounds.width * (0.5 + pose.yawDeg / (2 * params.yawRangeDeg)),
    y: bounds.height * ((params.pitchUpDeg - pose.pitchDeg) / (params.pitchUpDeg + params.pitchDownDeg)),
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
  const raw = project(relative, bounds, params);
  const inside = inWorkZone(
    head, neutral, params.yawRangeDeg + defaults.YAW_LOCK_MARGIN_DEG, defaults.TURN_LOCK_DEG,
  );
  const outsideZoneSinceMs = inside ? null : state.outsideZoneSinceMs ?? head.tMs;
  const filtered = filterPose(state, head, params);
  const target = clampToStage(project(relativePose(filtered.filteredPose, neutral), bounds, params), bounds);
  const aim = leash(previousAim, target, params.leashPx);
  return {
    state: {
      ...filtered,
      previousPose: { yawDeg: head.yawDeg, pitchDeg: head.pitchDeg },
      lastValidMs: head.tMs,
      outsideZoneSinceMs,
      aim,
    },
    raw,
    aim,
    eligible: inside,
    faceState: workZoneState(outsideZoneSinceMs, head.tMs),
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
