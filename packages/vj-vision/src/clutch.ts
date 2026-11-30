import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { INITIAL_HEAD_POINTER_STATE, stepHeadPointer } from './head.ts';
import type { ClutchInput, ClutchParams, HeadPointerParams, HeadPointerState, HeadSample, Pointer } from './types.ts';

const { head: limits, fusion } = CONSTANTS;
const ZERO_OFFSET: Point = Object.freeze({ x: 0, y: 0 });

export interface ClutchMapping {
  readonly neutral: Pose;
  readonly bounds: Bounds;
  readonly params: HeadPointerParams;
}

export interface PointerClutchParams extends ClutchParams {
  /** Supplies the absolute projection and lets clutch reset and own the post-release filter. */
  readonly mapping?: ClutchMapping;
}

export const DEFAULT_CLUTCH_PARAMS: PointerClutchParams = Object.freeze({
  stableMs: limits.REANCHOR_STABLE_MS,
  swingDeg: limits.REANCHOR_SWING_DEG,
  minSamples: limits.REANCHOR_MIN_SAMPLES,
  timeoutMs: limits.REANCHOR_TIMEOUT_MS,
});

export type PointerClutchInput =
  | (Extract<ClutchInput, { kind: 'sample' }> & { readonly quiet?: boolean })
  | (Extract<ClutchInput, { kind: 'toggle' }> & { readonly position?: Point })
  | Extract<ClutchInput, { kind: 'stop' | 'timeout' }>
  | Readonly<{ kind: 'start' | 'pause' | 'cancel'; tMs: MonoMs }>;

export type ClutchPointer =
  | (Extract<Pointer, { kind: 'Tracking' }> & Readonly<{
    anchorPending?: boolean;
    skipMagnet?: boolean;
    filter?: HeadPointerState;
  }>)
  | (Extract<Pointer, { kind: 'Held' }> & Readonly<{ neckWarning?: boolean }>)
  | (Extract<Pointer, { kind: 'Reanchor' }> & Readonly<{
    from?: 'Held' | 'Rest';
    neckWarning?: boolean;
  }>)
  | (Extract<Pointer, { kind: 'Rest' }> & Readonly<{
    manual?: boolean;
    samples?: readonly HeadSample[];
  }>)
  | Extract<Pointer, { kind: 'SafetyHold' | 'Inactive' }>;

function offsetFrom(anchor: Point, projected: Point): Point {
  return { x: anchor.x - projected.x, y: anchor.y - projected.y };
}

function projectUnclamped(pose: Pose, mapping: ClutchMapping): Point {
  const { bounds, neutral, params } = mapping;
  return {
    x: bounds.width * (0.5 + (pose.yawDeg - neutral.yawDeg) / (2 * params.yawRangeDeg)),
    y: bounds.height * ((params.pitchUpDeg - (pose.pitchDeg - neutral.pitchDeg))
      / (params.pitchUpDeg + params.pitchDownDeg)),
  };
}

function offsetDegrees(offset: Point, mapping: ClutchMapping): Pose {
  const { bounds, params } = mapping;
  return {
    yawDeg: bounds.width > 0 ? (offset.x / bounds.width) * (2 * params.yawRangeDeg) : 0,
    pitchDeg: bounds.height > 0 ? -(offset.y / bounds.height) * (params.pitchUpDeg + params.pitchDownDeg) : 0,
  };
}

function neckWarning(anchor: Point, head: HeadSample, mapping?: ClutchMapping): boolean {
  if (mapping === undefined) return false;
  const { yawDeg, pitchDeg } = offsetDegrees(offsetFrom(anchor, projectUnclamped(head, mapping)), mapping);
  return Math.max(Math.abs(yawDeg), Math.abs(pitchDeg)) >= limits.NECK_WARN_DEG;
}

function stableWindow(
  previous: readonly HeadSample[], sample: HeadSample, duration: number, params: ClutchParams,
): readonly HeadSample[] {
  const last = previous.at(-1);
  if (last === undefined || sample.tMs - last.tMs > fusion.POINTER_FRESH_MS) return [sample];
  if (sample.tMs <= last.tMs) return previous;

  // Keep the newest contiguous suffix that can satisfy both the duration and sample count.
  let minYaw = sample.yawDeg;
  let maxYaw = sample.yawDeg;
  let minPitch = sample.pitchDeg;
  let maxPitch = sample.pitchDeg;
  let first = previous.length;
  while (first > 0) {
    const older = previous[first - 1];
    minYaw = Math.min(minYaw, older.yawDeg);
    maxYaw = Math.max(maxYaw, older.yawDeg);
    minPitch = Math.min(minPitch, older.pitchDeg);
    maxPitch = Math.max(maxPitch, older.pitchDeg);
    if (maxYaw - minYaw > params.swingDeg || maxPitch - minPitch > params.swingDeg) break;
    first--;
    if (sample.tMs - older.tMs >= duration && previous.length - first + 1 >= params.minSamples) break;
  }
  return [...previous.slice(first), sample];
}

function stable(samples: readonly HeadSample[], duration: number, params: ClutchParams): boolean {
  const last = samples.at(-1);
  return last !== undefined && samples.length >= params.minSamples && last.tMs - samples[0].tMs >= duration;
}

function backFromReanchor(state: Extract<ClutchPointer, { kind: 'Reanchor' }>): ClutchPointer {
  return state.from === 'Rest'
    ? { kind: 'Rest', position: state.position, manual: true }
    : { kind: 'Held', position: state.position };
}

function waitForFirstPose(position: Point): Tracking {
  return { kind: 'Tracking', position, offset: ZERO_OFFSET, anchorPending: true, skipMagnet: true };
}

type Tracking = Extract<ClutchPointer, { kind: 'Tracking' }>;

function atPreviousPosition(state: Tracking, point: Point): boolean {
  return point.x === state.position.x && point.y === state.position.y;
}

// credit: Tracky Mouse (MIT) and Project Gameface (Apache-2.0) pause/re-anchor ideas.
// Use the first reset filter output as the absolute projection origin (H4 review-v4).
function track(state: Tracking, sample: HeadSample, aim: Point, mapping?: ClutchMapping): Tracking {
  if (state.anchorPending) {
    const reset = mapping && stepHeadPointer(INITIAL_HEAD_POINTER_STATE, sample, mapping.neutral, mapping.bounds, mapping.params);
    const pose = reset?.state.filteredPose;
    const projected = mapping && pose ? projectUnclamped(pose, mapping) : aim;
    return {
      kind: 'Tracking',
      position: state.position,
      offset: offsetFrom(state.position, projected),
      skipMagnet: true,
      filter: reset && { ...reset.state, aim: state.position },
    };
  }

  if (mapping && state.filter) {
    const correction = offsetDegrees(state.offset, mapping);
    const origin = {
      yawDeg: mapping.neutral.yawDeg - correction.yawDeg,
      pitchDeg: mapping.neutral.pitchDeg - correction.pitchDeg,
    };
    const next = stepHeadPointer(state.filter, sample, origin, mapping.bounds, mapping.params);
    const position = next.aim ?? state.position;
    return { ...state, position, filter: next.state, skipMagnet: state.skipMagnet && atPreviousPosition(state, position) };
  }

  const projected = { x: aim.x + state.offset.x, y: aim.y + state.offset.y };
  const position = mapping
    ? {
      x: Math.min(mapping.bounds.width, Math.max(0, projected.x)),
      y: Math.min(mapping.bounds.height, Math.max(0, projected.y)),
    }
    : projected;
  return state.skipMagnet
    ? { ...state, position, skipMagnet: atPreviousPosition(state, position) }
    : { kind: 'Tracking', position, offset: state.offset };
}

/** Pure pointer transition. Snap only when Tracking permits it. */
export function stepClutch(
  state: ClutchPointer, input: PointerClutchInput, params: PointerClutchParams = DEFAULT_CLUTCH_PARAMS,
): ClutchPointer {
  if (input.kind === 'stop') return { kind: 'Inactive' };
  if (input.kind === 'start') return state.kind === 'Inactive' ? { kind: 'SafetyHold', position: null } : state;
  if (state.kind === 'Inactive') return state;

  if (input.kind === 'pause') return { kind: 'Rest', position: state.position, manual: true };
  if (input.kind === 'cancel') return state.kind === 'Reanchor' ? backFromReanchor(state) : state;
  if (input.kind === 'toggle') {
    if (state.kind === 'Tracking' && !state.anchorPending) {
      return { kind: 'Held', position: input.position ?? state.position };
    }
    if (state.kind === 'Held' || (state.kind === 'Rest' && state.manual)) {
      return state.position === null
        ? { kind: 'SafetyHold', position: null }
        : {
          kind: 'Reanchor', position: state.position, from: state.kind,
          startedMs: input.tMs, samples: [],
        };
    }
    return state;
  }

  const now = input.kind === 'sample' ? input.sample.tMs : input.tMs;
  if (state.kind === 'Reanchor' && now - state.startedMs >= params.timeoutMs) return backFromReanchor(state);
  if (input.kind !== 'sample' || !Number.isFinite(now)) return state;

  const { sample, head } = input;
  const aim = sample.faceFound && head.eligible && head.faceState === 'ok'
    && Number.isFinite(sample.yawDeg) && Number.isFinite(sample.pitchDeg) ? head.aim : null;
  switch (state.kind) {
    case 'Tracking':
    case 'SafetyHold':
      if (head.faceState === 'rest') {
        return { kind: 'Rest', position: state.position, ...(params.mapping && { samples: [] }) };
      }
      if (head.faceState === 'locked') return { kind: 'SafetyHold', position: state.position };
      if (aim === null) return state;
      if (state.kind === 'Tracking') return track(state, sample, aim, params.mapping);
      return state.position === null
        ? { kind: 'Tracking', position: aim, offset: ZERO_OFFSET }
        : track(waitForFirstPose(state.position), sample, aim, params.mapping);
    case 'Held':
      return params.mapping
        ? { ...state, neckWarning: aim !== null && neckWarning(state.position, sample, params.mapping) }
        : state;
    case 'Reanchor': {
      if (now < state.startedMs) return state;
      const samples = aim !== null && input.quiet !== false ? stableWindow(state.samples, sample, params.stableMs, params) : [];
      if (aim !== null && stable(samples, params.stableMs, params)) {
        const tracking = waitForFirstPose(state.position);
        // With prefiltered HeadSteps, the settling sample is also the first displayed aim.
        return params.mapping ? tracking : track(tracking, sample, aim);
      }
      return {
        ...state, samples,
        ...(params.mapping && { neckWarning: aim !== null && neckWarning(state.position, sample, params.mapping) }),
      };
    }
    case 'Rest': {
      if (state.manual || !params.mapping) return state;
      const duration = limits.REST_RETURN_STABLE_MS;
      const samples = aim !== null && input.quiet !== false ? stableWindow(state.samples ?? [], sample, duration, params) : [];
      return aim !== null && stable(samples, duration, params)
        ? track(waitForFirstPose(state.position ?? aim), sample, aim, params.mapping)
        : { ...state, samples };
    }
  }
}
