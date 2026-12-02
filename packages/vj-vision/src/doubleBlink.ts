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
  /** Start of the current continuous both-eye closure, null while not both-closed. */
  readonly closedSinceMs: number | null;
  /** End of the previous valid blink, null when none is pending. */
  readonly firstEndMs: number | null;
  /** True while the current closure started within the gap after a valid first blink. */
  readonly secondArmed?: boolean;
  /** The current closure is too long to be a blink (wait for open, count nothing). */
  readonly tooLong?: boolean;
  readonly quietUntilMs: number;
}

export const INITIAL_DOUBLE_BLINK_STATE: DoubleBlinkState = Object.freeze({
  closedSinceMs: null, firstEndMs: null, quietUntilMs: -Infinity,
});

/**
 * One sample in. `usable` is false when the face is lost, turned away or the head is moving: everything is dropped.
 * The closure is the time BOTH eyes stay above `closedAbove`: as soon as either eye reads open (below `openBelow`)
 * the closure ends, so one-eye time never counts. Returns `fired` when the second valid blink has just ended.
 */
export function stepDoubleBlink(
  state: DoubleBlinkState,
  s: Readonly<{ tMs: number; left: number; right: number; usable: boolean }>,
  params: DoubleBlinkParams = DEFAULT_DOUBLE_BLINK_PARAMS,
): { state: DoubleBlinkState; fired: boolean } {
  const t = s.tMs;
  if (!s.usable) return { state: { ...INITIAL_DOUBLE_BLINK_STATE, quietUntilMs: state.quietUntilMs }, fired: false };
  const bothClosed = s.left > params.closedAbove && s.right > params.closedAbove;
  const eitherOpen = s.left < params.openBelow || s.right < params.openBelow;
  if (state.closedSinceMs === null) {
    // A pending first blink expires only while no closure is in progress.
    const first = state.firstEndMs !== null && t - state.firstEndMs > params.gapMs ? null : state.firstEndMs;
    if (!bothClosed || t < state.quietUntilMs) return { state: { ...state, firstEndMs: first }, fired: false };
    return { state: { ...state, closedSinceMs: t, firstEndMs: first, secondArmed: first !== null, tooLong: false }, fired: false };
  }
  const dur = t - state.closedSinceMs;
  if (!eitherOpen) {
    if (dur > params.maxMs && state.tooLong !== true) return { state: { ...state, tooLong: true, firstEndMs: null, secondArmed: false }, fired: false };
    return { state, fired: false };
  }
  // Either eye reopened: the both-eye closure ended at t.
  const ended: DoubleBlinkState = { ...state, closedSinceMs: null, secondArmed: false, tooLong: false };
  if (state.tooLong === true || dur > params.maxMs) return { state: { ...ended, firstEndMs: null }, fired: false };
  if (dur < params.minMs) return { state: { ...ended, firstEndMs: state.secondArmed === true ? null : state.firstEndMs }, fired: false };
  if (state.secondArmed !== true || state.firstEndMs === null) return { state: { ...ended, firstEndMs: t }, fired: false };
  return { state: { closedSinceMs: null, firstEndMs: null, quietUntilMs: t + params.refractoryMs }, fired: true };
}
