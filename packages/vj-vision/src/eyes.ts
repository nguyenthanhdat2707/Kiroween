// Eye gestures: ONE eye held closed for winkHoldMs = "chốt" (click / confirm / lift pen; owner 2026-12-01: a quick wink
// was too hard, holding one eye is easy and the other eye still sees the screen; it fires while the eye is still
// closed and `winkProgress` drives an on-screen bar); a LONG both-eye closure
// (longCloseMinMs–longCloseMaxMs) = toggle the cursor lock (debate v5, replaces the triple blink). Natural blinks are
// short (mostly < ~400 ms) and resting the eyes is longer than longCloseMaxMs, so neither fires by accident.
// Pure: feed HeadSamples in time order.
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
  /** One eye held closed this long fires the click (once per closure, while still closed). */
  readonly winkHoldMs: number;
  /** Both-eye closure that toggles the lock: at least min (longer than a blink), at most max (not resting the eyes). */
  readonly longCloseMinMs: number;
  readonly longCloseMaxMs: number;
  /**
   * Owner 2026-12-01 (after use): both eyes closed this long toggles the lock WHILE STILL CLOSED (the user cannot see a
   * bar with closed eyes, so the shell also plays a short tone). Replaces the fire-on-reopen 600–1500 ms window, which
   * silently did nothing when the eyes stayed closed longer.
   */
  readonly longCloseHoldMs: number;
  /** During a one-eye hold the other eye counts as open below this (owner: the other eye often squints a little). */
  readonly otherOpenBelow: number;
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
  /** Long both-eye closure seen in the check; undefined in profiles stored before debate v5 (not checked yet). */
  readonly longClose?: boolean;
  /** MediaPipe's eyeBlinkLeft closed when the user winked the RIGHT eye: channels are swapped before use. */
  readonly swap?: boolean;
  /** The eye check actually measured `swap` (a clean one-eye closure in a side step); otherwise the default applies. */
  readonly swapMeasured?: boolean;
}

/**
 * Owner 2026-12-01 (real use): MediaPipe's "eyeBlinkLeft" is the eye on the image's left, i.e. the USER's right eye,
 * on an unmirrored webcam. So without a measured answer the channels are swapped.
 */
export const DEFAULT_EYE_SWAP = true;

/**
 * The profile as used at runtime: `swap` is the measured one when the check measured it, else DEFAULT_EYE_SWAP, then
 * flipped by the user's manual "Đổi mắt T/P" setting. Ranges and wink flags follow the user's own eyes.
 */
export function resolveEyeProfile(profile: EyeProfile | null, flip: boolean): Readonly<{ profile: EyeProfile | null; swap: boolean }> {
  const base = profile?.swapMeasured === true ? profile.swap === true : DEFAULT_EYE_SWAP;
  const swap = base !== flip;
  if (profile === null) return { profile: null, swap };
  if (swap === (profile.swap === true)) return { profile: { ...profile, swap }, swap };
  return {
    profile: { ...profile, swap, left: profile.right, right: profile.left, winkLeft: profile.winkRight, winkRight: profile.winkLeft },
    swap,
  };
}

/** Normalises raw scores with the user's own range (identity without a profile). */
export function normaliseEyes(
  eyes: Readonly<{ left: number; right: number; smile?: number }>, profile: EyeProfile | null, swapWithoutProfile = false,
): Readonly<{ left: number; right: number; smile?: number }> {
  if (profile === null) return swapWithoutProfile ? { ...eyes, left: eyes.right, right: eyes.left } : eyes;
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
  winkHoldMs: 500,
  longCloseMinMs: 600,
  longCloseMaxMs: 1500,
  // Owner 2026-12-01: 0.8 s locked by accident; 1.5 s is clearly deliberate (a tone still confirms it).
  longCloseHoldMs: 1500,
  otherOpenBelow: 0.5,
  refractoryMs: 600,
  maxYawDeg: 25,
  maxPitchDeg: 25,
  maxSmile: 0.6,
  maxJawOpen: 0.35,
  maxHeadSpeedDps: 40,
});

export type EyeGesture =
  | Readonly<{ kind: 'wink'; side: 'left' | 'right'; onsetMs: MonoMs; tMs: MonoMs }>
  | Readonly<{ kind: 'long-close'; onsetMs: MonoMs; tMs: MonoMs }>;

type Closure = Readonly<{
  /** 'left' | 'right' while only that eye is closed so far; 'both' once both were closed together. */
  which: 'left' | 'right' | 'both';
  startMs: number;
  /** When both eyes first closed together; a long closure is timed from here, not from a one-eye start (Codex v5 #9). */
  bothMs?: number;
  /** False once the closure stopped being a clean one-eye wink (other eye closed or margin lost). */
  cleanWink: boolean;
  /** The hold already fired its click: nothing more from this closure. */
  fired?: boolean;
  /** The other eye was clearly open (below openBelow) at the last sample: the hold can count (review 7162930 #3). */
  otherOpen?: boolean;
}>;

export interface EyeGestureState {
  readonly closure: Closure | null;
  /** Previous sample (for head speed). */
  readonly last?: Readonly<{ tMs: number; yawDeg: number; pitchDeg: number }>;
  readonly quietUntilMs: number;
  /**
   * A closure was cut by an unusable frame (face lost, turned, moving): no new closure may start until both eyes are
   * seen open, so the tail of a long rest cannot become a lock gesture (Codex v5 #10).
   */
  readonly needOpen?: boolean;
}

/** The two eyes of one long closure may close this far apart and still count as one closure from the first. */
export const CLOSE_STAGGER_MS = 100;

export const INITIAL_EYE_STATE: EyeGestureState = Object.freeze({ closure: null, quietUntilMs: -Infinity });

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
  if (!frontal || !calm || eyes === undefined) {
    return { state: { ...state, closure: null, last: here, needOpen: state.needOpen === true || state.closure !== null }, gesture: null };
  }
  state = { ...state, last: here };
  const t = s.tMs;
  const leftClosed = eyes.left > params.closedAbove;
  const rightClosed = eyes.right > params.closedAbove;
  const leftOpen = eyes.left < params.openBelow;
  const rightOpen = eyes.right < params.openBelow;
  const c = state.closure;

  if (c === null) {
    if (state.needOpen === true) {
      return { state: leftOpen && rightOpen ? { ...state, needOpen: false } : state, gesture: null };
    }
    if (!leftClosed && !rightClosed) return { state, gesture: null };
    const which = leftClosed && rightClosed ? 'both' : leftClosed ? 'left' : 'right';
    const margin = Math.abs(eyes.left - eyes.right) >= params.winkMargin;
    const closure: Closure = which === 'both'
      ? { which, startMs: t, bothMs: t, cleanWink: false }
      : { which, startMs: t, cleanWink: margin, otherOpen: (which === 'left' ? eyes.right : eyes.left) < params.otherOpenBelow };
    return { state: { ...state, closure }, gesture: null };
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
  const bothMs = c.bothMs ?? (nowBoth ? t : undefined);
  if (stillClosed) {
    const otherOpen = otherEye < params.otherOpenBelow;
    // Both eyes held closed long enough: toggle the lock now, while still closed (once per closure).
    if (which === 'both' && bothMs !== undefined && c.fired !== true) {
      const from = bothMs - c.startMs <= CLOSE_STAGGER_MS ? c.startMs : bothMs;
      if (t - from >= params.longCloseHoldMs) {
        return {
          state: { ...state, closure: { which, startMs: c.startMs, bothMs, cleanWink: false, fired: true }, quietUntilMs: t + params.refractoryMs },
          gesture: { kind: 'long-close', onsetMs: c.startMs as MonoMs, tMs: t as MonoMs },
        };
      }
    }
    const next: Closure = { which, startMs: c.startMs, bothMs, cleanWink, fired: c.fired, otherOpen };
    // One eye held long enough, the other clearly open: click now, while the eye is still closed. No refractory
    // check here: a hold already needs the eye to reopen first (review 7162930 #2).
    if (which !== 'both' && cleanWink && otherOpen && c.fired !== true && t - c.startMs >= params.winkHoldMs) {
      return {
        state: { ...state, closure: { ...next, fired: true }, quietUntilMs: t + params.refractoryMs },
        gesture: { kind: 'wink', side: c.which as 'left' | 'right', onsetMs: c.startMs as MonoMs, tMs: t as MonoMs },
      };
    }
    return { state: { ...state, closure: next }, gesture: null };
  }

  // The closure ended at t.
  const dur = t - c.startMs;
  const base: EyeGestureState = { closure: null, quietUntilMs: state.quietUntilMs, last: here };
  // A held click already fired (a short one-eye closure does nothing: no quick winks any more).
  if (c.fired === true || t < state.quietUntilMs) return { state: base, gesture: null };
  // A closure that ended before any hold fired (a natural blink, a short squint): nothing.
  void dur;
  return { state: base, gesture: null };
}

/**
 * Progress of a one-eye hold toward the click, for the on-screen bar: the closed side and how full, in [0, 1];
 * null when no clean one-eye hold is in progress (or it already fired).
 */
export function winkProgress(
  state: EyeGestureState, params: EyeGestureParams = DEFAULT_EYE_PARAMS,
): Readonly<{ side: 'left' | 'right'; progress: number }> | null {
  const c = state.closure;
  const t = state.last?.tMs;
  if (c === null || t === undefined || c.which === 'both' || !c.cleanWink || c.fired === true || c.otherOpen === false) return null;
  return { side: c.which, progress: Math.max(0, Math.min(1, (t - c.startMs) / params.winkHoldMs)) };
}

/**
 * Progress of a both-eye hold toward the lock toggle (owner 2026-12-01), in [0, 1]; null when both eyes are not closed
 * together or it already fired.
 */
export function lockProgress(state: EyeGestureState, params: EyeGestureParams = DEFAULT_EYE_PARAMS): number | null {
  const c = state.closure;
  const t = state.last?.tMs;
  if (c === null || t === undefined || c.which !== 'both' || c.bothMs === undefined || c.fired === true) return null;
  const from = c.bothMs - c.startMs <= CLOSE_STAGGER_MS ? c.startMs : c.bothMs;
  return Math.max(0, Math.min(1, (t - from) / params.longCloseHoldMs));
}
