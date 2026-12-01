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
  /** Ignore while laughing / talking widely / moving the head fast (expressions and motion fake winks). */
  readonly maxSmile: number;
  readonly maxJawOpen: number;
  readonly maxHeadSpeedDps: number;
}

/** Per-user eye range from the eye check: scores are mapped so that `open` → 0 and `closed` → 1 for each eye. */
export interface EyeProfile {
  readonly left: Readonly<{ open: number; closed: number }>;
  readonly right: Readonly<{ open: number; closed: number }>;
  /** Which gestures this user produced in the check; a missing side is ignored. */
  readonly winkLeft: boolean;
  readonly winkRight: boolean;
  readonly triple: boolean;
  /** MediaPipe's eyeBlinkLeft closed when the user winked the RIGHT eye: channels are swapped before use. */
  readonly swap?: boolean;
}

/** Normalises raw scores with the user's own range (identity without a profile). */
export function normaliseEyes(
  eyes: Readonly<{ left: number; right: number; smile?: number }>, profile: EyeProfile | null,
): Readonly<{ left: number; right: number; smile?: number }> {
  if (profile === null) return eyes;
  const n = (v: number, r: Readonly<{ open: number; closed: number }>): number => {
    const span = r.closed - r.open;
    return span > 0.05 ? Math.min(1, Math.max(0, (v - r.open) / span)) : v;
  };
  const left = profile.swap ? eyes.right : eyes.left;
  const right = profile.swap ? eyes.left : eyes.right;
  return { ...eyes, left: n(left, profile.left), right: n(right, profile.right) };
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
  maxSmile: 0.6,
  maxJawOpen: 0.35,
  maxHeadSpeedDps: 40,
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
  /** Previous sample (for head speed). */
  readonly last?: Readonly<{ tMs: number; yawDeg: number; pitchDeg: number }>;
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
  const last = state.last;
  const dt = last === undefined ? 0 : (s.tMs - last.tMs) / 1000;
  const speed = last === undefined || dt <= 0 ? 0
    : Math.hypot(s.yawDeg - last.yawDeg, s.pitchDeg - last.pitchDeg) / dt;
  const here = { tMs: s.tMs, yawDeg: s.yawDeg, pitchDeg: s.pitchDeg };
  const frontal = s.faceFound && eyes !== undefined
    && Math.abs(s.yawDeg - neutral.yawDeg) <= params.maxYawDeg
    && Math.abs(s.pitchDeg - neutral.pitchDeg) <= params.maxPitchDeg;
  const calm = (eyes?.smile ?? 0) <= params.maxSmile && s.jawOpen <= params.maxJawOpen && speed <= params.maxHeadSpeedDps;
  // Not frontal, laughing, mouth wide open or head moving fast: drop any closure in progress (no gesture).
  if (!frontal || !calm || eyes === undefined) return { state: { ...state, closure: null, last: here }, gesture: null };
  state = { ...state, last: here };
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
  // The other eye must never close during a wink (Codex v4 #6: staggered closures are not a wink).
  const cleanWink = c.cleanWink && which !== 'both' && marginOk && otherEye <= params.closedAbove;
  if (stillClosed) return { state: { ...state, blinks, closure: { which, startMs: c.startMs, cleanWink } }, gesture: null };

  // The closure ended at t.
  const dur = t - c.startMs;
  const base: EyeGestureState = { closure: null, blinks, quietUntilMs: state.quietUntilMs, last: here };
  if (t < state.quietUntilMs) return { state: base, gesture: null };
  const otherOpenNow = (c.which === 'left' ? rightOpen : leftOpen);
  if (which !== 'both' && cleanWink && otherOpenNow && dur >= params.winkMinMs && dur <= params.winkMaxMs) {
    const side = c.which as 'left' | 'right';
    return {
      state: { closure: null, blinks: [], quietUntilMs: t + params.refractoryMs, last: here },
      gesture: { kind: 'wink', side, onsetMs: c.startMs as MonoMs, tMs: t as MonoMs },
    };
  }
  if (which === 'both' && dur >= params.blinkMinMs && dur <= params.blinkMaxMs) {
    const next = [...blinks, c.startMs];
    if (next.length >= params.tripleCount) {
      return {
        state: { closure: null, blinks: [], quietUntilMs: t + params.refractoryMs, last: here },
        gesture: { kind: 'triple-blink', onsetMs: next[next.length - params.tripleCount]! as MonoMs, tMs: t as MonoMs },
      };
    }
    return { state: { ...base, blinks: next }, gesture: null };
  }
  // Too long (resting eyes) or too short: nothing, and a long closure breaks a triple sequence.
  return { state: { ...base, blinks: dur > params.blinkMaxMs ? [] : blinks }, gesture: null };
}
