// Eye gestures (debate v4, owner decision 2026-12-01): a ONE-eye wink = "chốt" (confirm / click / lift pen);
// THREE both-eye closures within EYE_TRIPLE_WINDOW_MS = toggle the cursor lock. Natural blinks close both eyes and come
// every ~3–4 s, so neither pattern is expected by accident. Pure: feed HeadSamples in time order.
// Thresholds are initial estimates from typical MediaPipe ranges (open ≈ 0–0.2, closed ≈ 0.6–0.9); tune from the
// owner's head trace (key T records `eyes`).
import type { MonoMs } from '@vj/contracts';
import type { HeadSample } from './types.ts';

export interface EyeGestureParams {
  /** An eye counts as closed above this score and open again below `openBelow` (hysteresis). */
  readonly closedAbove: number;
  readonly openBelow: number;
  /** Wink: the closed eye must exceed the other eye by at least this much for the whole closure. */
  readonly winkMargin: number;
  readonly winkMinMs: number;
  readonly winkMaxMs: number;
  /** Both-eye closure counted toward the triple pattern. */
  readonly blinkMinMs: number;
  readonly blinkMaxMs: number;
  readonly tripleCount: number;
  readonly tripleWindowMs: number;
  /** After a gesture fires, ignore new gestures for this long. */
  readonly refractoryMs: number;
  /** Gestures are ignored when the head is turned or pitched further than this (blendshapes get unreliable). */
  readonly maxYawDeg: number;
  readonly maxPitchDeg: number;
}

export const DEFAULT_EYE_PARAMS: EyeGestureParams = Object.freeze({
  closedAbove: 0.55,
  openBelow: 0.35,
  winkMargin: 0.3,
  winkMinMs: 120,
  winkMaxMs: 800,
  blinkMinMs: 40,
  blinkMaxMs: 500,
  tripleCount: 3,
  tripleWindowMs: 2000,
  refractoryMs: 600,
  maxYawDeg: 25,
  maxPitchDeg: 25,
});

export type EyeGesture =
  | Readonly<{ kind: 'wink'; side: 'left' | 'right'; onsetMs: MonoMs; tMs: MonoMs }>
  | Readonly<{ kind: 'triple-blink'; onsetMs: MonoMs; tMs: MonoMs }>;

type Closure = Readonly<{
  /** 'left' | 'right' while only that eye is closed so far; 'both' once both were closed together. */
  which: 'left' | 'right' | 'both';
  startMs: number;
  /** False once the closure stopped being a clean one-eye wink (other eye closed or margin lost). */
  cleanWink: boolean;
}>;

export interface EyeGestureState {
  readonly closure: Closure | null;
  /** Start times of recent both-eye closures that qualified as blinks. */
  readonly blinks: readonly number[];
  readonly quietUntilMs: number;
}

export const INITIAL_EYE_STATE: EyeGestureState = Object.freeze({ closure: null, blinks: [], quietUntilMs: -Infinity });

/** One sample in, at most one gesture out. `neutralYaw/Pitch` let the frontal check use the user's own neutral pose. */
export function stepEyes(
  state: EyeGestureState,
  s: HeadSample,
  params: EyeGestureParams = DEFAULT_EYE_PARAMS,
  neutral: Readonly<{ yawDeg: number; pitchDeg: number }> = { yawDeg: 0, pitchDeg: 0 },
): { state: EyeGestureState; gesture: EyeGesture | null } {
  const eyes = s.eyes;
  const frontal = s.faceFound && eyes !== undefined
    && Math.abs(s.yawDeg - neutral.yawDeg) <= params.maxYawDeg
    && Math.abs(s.pitchDeg - neutral.pitchDeg) <= params.maxPitchDeg;
  if (!frontal || eyes === undefined) return { state: { ...state, closure: null }, gesture: null };
  const t = s.tMs;
  const blinks = state.blinks.filter((b) => t - b <= params.tripleWindowMs);
  const leftClosed = eyes.left > params.closedAbove;
  const rightClosed = eyes.right > params.closedAbove;
  const leftOpen = eyes.left < params.openBelow;
  const rightOpen = eyes.right < params.openBelow;
  const c = state.closure;

  if (c === null) {
    if (!leftClosed && !rightClosed) return { state: { ...state, blinks }, gesture: null };
    const which = leftClosed && rightClosed ? 'both' : leftClosed ? 'left' : 'right';
    const margin = Math.abs(eyes.left - eyes.right) >= params.winkMargin;
    return { state: { ...state, blinks, closure: { which, startMs: t, cleanWink: which !== 'both' && margin } }, gesture: null };
  }

  // Closure in progress: track whether it is still a clean wink, end it when both eyes are open again.
  const nowBoth = leftClosed && rightClosed;
  const which: Closure['which'] = c.which === 'both' || nowBoth ? 'both' : c.which;
  const closedEye = c.which === 'left' ? eyes.left : eyes.right;
  const otherEye = c.which === 'left' ? eyes.right : eyes.left;
  const stillClosed = which === 'both' ? !(leftOpen && rightOpen) : closedEye >= params.openBelow;
  // While the eye is fully closed the other eye must stay clearly more open; during the opening phase the margin
  // naturally shrinks, so it is only required above `closedAbove`.
  const marginOk = closedEye - otherEye >= params.winkMargin || closedEye <= params.closedAbove;
  const cleanWink = c.cleanWink && which !== 'both' && marginOk;
  if (stillClosed) return { state: { ...state, blinks, closure: { which, startMs: c.startMs, cleanWink } }, gesture: null };

  // The closure ended at t.
  const dur = t - c.startMs;
  const base: EyeGestureState = { closure: null, blinks, quietUntilMs: state.quietUntilMs };
  if (t < state.quietUntilMs) return { state: base, gesture: null };
  if (which !== 'both' && c.cleanWink && dur >= params.winkMinMs && dur <= params.winkMaxMs) {
    const side = c.which as 'left' | 'right';
    return {
      state: { closure: null, blinks: [], quietUntilMs: t + params.refractoryMs },
      gesture: { kind: 'wink', side, onsetMs: c.startMs as MonoMs, tMs: t as MonoMs },
    };
  }
  if (which === 'both' && dur >= params.blinkMinMs && dur <= params.blinkMaxMs) {
    const next = [...blinks, c.startMs];
    if (next.length >= params.tripleCount) {
      return {
        state: { closure: null, blinks: [], quietUntilMs: t + params.refractoryMs },
        gesture: { kind: 'triple-blink', onsetMs: next[next.length - params.tripleCount]! as MonoMs, tMs: t as MonoMs },
      };
    }
    return { state: { ...base, blinks: next }, gesture: null };
  }
  // Too long (resting eyes) or too short: nothing, and a long closure breaks a triple sequence.
  return { state: { ...base, blinks: dur > params.blinkMaxMs ? [] : blinks }, gesture: null };
}
