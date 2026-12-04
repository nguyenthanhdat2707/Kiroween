// Eye check (debate v4 weaknesses #1, #2, #8; debate v5): ~15 s guided test that measures each eye's open and closed
// level, which winks this user can make, whether a long both-eye closure (the lock gesture) is possible, and whether
// MediaPipe's left/right naming matches the user's own left/right. Pure: feed samples with timestamps; read status and result.
import { DEFAULT_EYE_SWAP, type EyeProfile } from '@vj/vision';

export type EyeCheckPhase = 'open' | 'right' | 'left' | 'both';

export const EYE_CHECK_STEPS: readonly (readonly [EyeCheckPhase, number, string])[] = [
  ['open', 2000, 'Keep both eyes open normally, looking at the screen'],
  ['right', 4000, 'Hold your RIGHT eye closed for ~1 s (keep left eye open)'],
  ['left', 4000, 'Hold your LEFT eye closed for ~1 s (keep right eye open)'],
  ['both', 5000, 'Close BOTH eyes for ~1 s then open — repeat twice'],
];

type Sample = Readonly<{ phase: EyeCheckPhase; l: number; r: number; tMs?: number }>;

/** A both-eye closure in the check counts as the lock gesture from this long (a little under the detector's 600 ms). */
export const LONG_CLOSE_CHECK_MS = 600;
/** …and up to this long (a little over the detector's 1500 ms): longer is resting, which the detector ignores. */
export const LONG_CLOSE_CHECK_MAX_MS = 1500;
/**
 * A one-eye hold in the check must last this long (a little under the detector's 500 ms winkHoldMs, owner
 * 2026-12-01: hold one eye instead of a quick wink), so one asymmetric blink frame does not count. No upper limit:
 * the detector fires during the hold.
 */
export const WINK_CHECK_MS = 400;
export const WINK_CHECK_MAX_MS = Number.POSITIVE_INFINITY;

export interface EyeCheckStatus {
  readonly phase: EyeCheckPhase;
  readonly step: number;
  readonly instruction: string;
  readonly remainingMs: number;
}

export type EyeCheckSummary = Readonly<{ profile: EyeProfile; text: string }>;

const median = (xs: readonly number[]): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
};
const quantile = (xs: readonly number[], q: number): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
};

/** Durations of the closures (above `on` until below `off`) in timed values, in ms; none without timestamps. */
function closureDurations(xs: readonly Readonly<{ v: number; tMs?: number }>[], on: number, off: number): number[] {
  const out: number[] = [];
  let from: number | null = null;
  for (const { v, tMs } of xs) {
    if (tMs === undefined) return [];
    if (from === null && v >= on) from = tMs;
    else if (from !== null && v <= off) { out.push(tMs - from); from = null; }
  }
  // A closure still open when the step ended counts as long as it has lasted.
  const last = xs[xs.length - 1]?.tMs;
  if (from !== null && last !== undefined) out.push(last - from);
  return out;
}

/** Builds the profile from recorded samples (exported for tests). */
export function summarise(samples: readonly Sample[]): EyeCheckSummary | null {
  const of = (p: EyeCheckPhase) => samples.filter((s) => s.phase === p);
  const open = of('open');
  const both = of('both');
  if (open.length < 5 || both.length < 5) return null;
  // Raw channels: a = MediaPipe "eyeBlinkLeft", b = "eyeBlinkRight".
  const openA = median(open.map((s) => s.l));
  const openB = median(open.map((s) => s.r));
  const peak = (p: EyeCheckPhase, ch: 'l' | 'r') => quantile(of(p).map((s) => s[ch]), 0.9);
  const closedA = Math.max(peak('both', 'l'), peak('right', 'l'), peak('left', 'l'));
  const closedB = Math.max(peak('both', 'r'), peak('right', 'r'), peak('left', 'r'));
  // A wink needs BOTH eyes readable (Codex verify N3): with one eye unreadable (glare stuck high or low) the live
  // detector cannot tell a wink from a blink, so that user gets dwell instead of a wink that never fires.
  const usableA = closedA - openA > 0.15;
  const usableB = closedB - openB > 0.15;
  const usable = usableA && usableB;
  const nA = (v: number) => (closedA - openA > 0.05 ? (v - openA) / (closedA - openA) : 0);
  const nB = (v: number) => (closedB - openB > 0.05 ? (v - openB) / (closedB - openB) : 0);
  // A clean one-eye closure in a phase: that channel high while the other stays low, held for WINK_CHECK_MS (three
  // frames without timestamps), with the detector's margin (agy v5 #3).
  const wink = (p: EyeCheckPhase, ch: 'l' | 'r'): boolean => {
    if (!usable) return false;
    // A closure counts when it lasts WINK_CHECK_MS–WINK_CHECK_MAX_MS, like the live detector (Codex verify 2): a
    // 1 s one-eye closure would pass a minimum-only check but never fire as a wink.
    let from: number | null = null;
    let last: number | null = null;
    let frames = 0;
    const ok = (): boolean => (from !== null && last !== null
      ? last - from >= WINK_CHECK_MS && last - from <= WINK_CHECK_MAX_MS : frames >= 12); // ~400 ms at 30 fps
    for (const s of of(p)) {
      const mine = ch === 'l' ? nA(s.l) : nB(s.r);
      const other = ch === 'l' ? nB(s.r) : nA(s.l);
      if (mine >= 0.65 && other <= 0.35) {
        frames += 1;
        if (from === null) from = s.tMs ?? null;
        last = s.tMs ?? null;
      } else {
        if (frames > 0 && ok()) return true;
        from = null; last = null; frames = 0;
      }
    }
    return frames > 0 && ok();
  };

  // When asked for the RIGHT eye, which channel closed? Decides whether MediaPipe's naming is mirrored.
  // Measured only when a side step gives an unambiguous answer; otherwise MediaPipe's usual naming (DEFAULT_EYE_SWAP:
  // "eyeBlinkLeft" is the user's right eye) applies (owner 2026-12-01: left and right were reversed).
  const rA = wink('right', 'l'); const rB = wink('right', 'r'); const lA = wink('left', 'l'); const lB = wink('left', 'r');
  const saysSwap = (rA && !rB) || (lB && !lA);
  const saysStraight = (rB && !rA) || (lA && !lB);
  const swapMeasured = saysSwap !== saysStraight;
  const swap = swapMeasured ? saysSwap : DEFAULT_EYE_SWAP;
  const winkRight = swap ? wink('right', 'l') : wink('right', 'r');
  const winkLeft = swap ? wink('left', 'r') : wink('left', 'l');
  const bothN = both.map((s) => ({ v: Math.min(nA(s.l), nB(s.r)), tMs: s.tMs }));
  // At least one closure as long as the lock gesture; resting the eyes longer does not count (agy v5 #3).
  const longClose = usableA && usableB
    && closureDurations(bothN, 0.6, 0.35).some((d) => d >= LONG_CLOSE_CHECK_MS && d <= LONG_CLOSE_CHECK_MAX_MS);
  const user = swap
    ? { left: { open: openB, closed: closedB }, right: { open: openA, closed: closedA } }
    : { left: { open: openA, closed: closedA }, right: { open: openB, closed: closedB } };
  const profile: EyeProfile = { ...user, winkLeft, winkRight, longClose, swap, swapMeasured };
  const yes = (b: boolean) => (b ? '✓' : '✗');
  const roleNote = !winkLeft && !winkRight
    ? ' — one-eye hold not detected: keep the cursor still on a button for ~1 s to select.'
    : winkLeft && !winkRight
      ? ' — use left eye to click (no eye-back).'
      : winkRight && winkLeft
        ? ' — right eye to click · left eye for back / undo.'
        : ' — right eye to click.';
  const text = !usable
    ? 'Camera could not read your eyes clearly (lighting, glasses, distance). Hold cursor still on a button to select, or say “click”.'
    : `Hold right eye ${yes(winkRight)} · left eye ${yes(winkLeft)} · close both eyes 1 s to lock ${yes(longClose)}${roleNote}`;
  return { profile, text };
}

export interface EyeCheck {
  start(tMs: number): void;
  push(tMs: number, eyes: Readonly<{ left: number; right: number }> | undefined): void;
  /** Current step, or null when not running. */
  status(tMs: number): EyeCheckStatus | null;
  /** Called once when the last step ends; null when there was not enough face data. */
  finish(): EyeCheckSummary | null;
  readonly running: boolean;
}

export function createEyeCheck(): EyeCheck {
  let startedMs: number | null = null;
  let samples: Sample[] = [];
  const at = (tMs: number): { i: number; remaining: number } | null => {
    if (startedMs === null) return null;
    let t = tMs - startedMs;
    for (let i = 0; i < EYE_CHECK_STEPS.length; i++) {
      const ms = EYE_CHECK_STEPS[i]![1];
      if (t < ms) return { i, remaining: ms - t };
      t -= ms;
    }
    return null;
  };
  return {
    start(tMs) { startedMs = tMs; samples = []; },
    push(tMs, eyes) {
      const p = at(tMs);
      if (p === null || eyes === undefined) return;
      samples.push({ phase: EYE_CHECK_STEPS[p.i]![0], l: eyes.left, r: eyes.right, tMs });
    },
    status(tMs) {
      const p = at(tMs);
      if (p === null) return null;
      const [phase, , instruction] = EYE_CHECK_STEPS[p.i]!;
      return { phase, step: p.i + 1, instruction, remainingMs: Math.ceil(p.remaining) };
    },
    finish() {
      const s = summarise(samples);
      startedMs = null;
      samples = [];
      return s;
    },
    get running() { return startedMs !== null; },
  };
}
