// Deliberate double blink with BOTH eyes (owner 2026-12-02): two firm both-eye closures in a row open the settings
// window. Natural blinks last ~100-150 ms, so each closure must last at least `minMs`; a closure longer than `maxMs`
// is not a blink (resting the eyes, or the 1.5 s cursor-lock hold) and resets the count. Pure; feed it normalised
// eye scores in time order. It never reads or changes the one-eye click / lock detector in eyes.ts.

export interface DoubleBlinkParams {
  /** Both eyes above this count as closed; the closure ends when both are below `openBelow` (hysteresis). */
  readonly closedAbove: number;
  readonly openBelow: number;
  /** Each closure must last at least this long (longer than a natural blink) and at most `maxMs`. */
  readonly minMs: number;
  readonly maxMs: number;
  /** The second closure must start within this long after the first ended. */
  readonly gapMs: number;
  /** After firing, ignore new blinks for this long. */
  readonly refractoryMs: number;
}

export const DEFAULT_DOUBLE_BLINK_PARAMS: DoubleBlinkParams = Object.freeze({
  closedAbove: 0.55,
  openBelow: 0.35,
  minMs: 250,
  maxMs: 1000,
  gapMs: 1200,
  refractoryMs: 1500,
});

export interface DoubleBlinkState {
  /** Start of the current both-eye closure, null while open. */
  readonly closedSinceMs: number | null;
  /** End of the previous valid blink, null when none is pending. */
  readonly firstEndMs: number | null;
  readonly quietUntilMs: number;
}

export const INITIAL_DOUBLE_BLINK_STATE: DoubleBlinkState = Object.freeze({
  closedSinceMs: null, firstEndMs: null, quietUntilMs: -Infinity,
});

/**
 * One sample in. `usable` is false when the face is lost, turned away or the head is moving: the closure in progress
 * is dropped. Returns `fired` when the second valid blink has just ended.
 */
export function stepDoubleBlink(
  state: DoubleBlinkState,
  s: Readonly<{ tMs: number; left: number; right: number; usable: boolean }>,
  params: DoubleBlinkParams = DEFAULT_DOUBLE_BLINK_PARAMS,
): { state: DoubleBlinkState; fired: boolean } {
  const t = s.tMs;
  if (!s.usable) return { state: { ...state, closedSinceMs: null, firstEndMs: null }, fired: false };
  // A pending first blink expires after the gap.
  const first = state.firstEndMs !== null && t - state.firstEndMs > params.gapMs ? null : state.firstEndMs;
  const bothClosed = s.left > params.closedAbove && s.right > params.closedAbove;
  const bothOpen = s.left < params.openBelow && s.right < params.openBelow;
  if (state.closedSinceMs === null) {
    if (!bothClosed || t < state.quietUntilMs) return { state: { ...state, firstEndMs: first }, fired: false };
    return { state: { ...state, closedSinceMs: t, firstEndMs: first }, fired: false };
  }
  const dur = t - state.closedSinceMs;
  if (dur > params.maxMs) {
    // Too long to be a blink: wait for the eyes to open, count nothing.
    return bothOpen
      ? { state: { ...state, closedSinceMs: null, firstEndMs: null }, fired: false }
      : { state: { ...state, firstEndMs: null }, fired: false };
  }
  if (!bothOpen) return { state: { ...state, firstEndMs: first }, fired: false };
  // The closure ended at t.
  if (dur < params.minMs) return { state: { ...state, closedSinceMs: null, firstEndMs: first }, fired: false };
  if (first === null) return { state: { ...state, closedSinceMs: null, firstEndMs: t }, fired: false };
  return {
    state: { closedSinceMs: null, firstEndMs: null, quietUntilMs: t + params.refractoryMs },
    fired: true,
  };
}
