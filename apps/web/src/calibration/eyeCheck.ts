// Eye check (debate v4 weaknesses #1, #2, #8; debate v5): ~15 s guided test that measures each eye's open and closed
// level, which winks this user can make, whether a long both-eye closure (the lock gesture) is possible, and whether
// MediaPipe's left/right naming matches the user's own left/right. Pure: feed samples with timestamps; read status and result.
import type { EyeProfile } from '@vj/vision';

export type EyeCheckPhase = 'open' | 'right' | 'left' | 'both';

export const EYE_CHECK_STEPS: readonly (readonly [EyeCheckPhase, number, string])[] = [
  ['open', 2000, 'Mở mắt bình thường, nhìn vào màn hình'],
  ['right', 4000, 'Nháy mắt PHẢI 2 lần (chỉ mắt phải)'],
  ['left', 4000, 'Nháy mắt TRÁI 2 lần (chỉ mắt trái)'],
  ['both', 5000, 'Nhắm CẢ HAI mắt khoảng 1 giây rồi mở — làm 2 lần'],
];

type Sample = Readonly<{ phase: EyeCheckPhase; l: number; r: number; tMs?: number }>;

/** A both-eye closure in the check counts as the lock gesture from this long (a little under the detector's 600 ms). */
export const LONG_CLOSE_CHECK_MS = 500;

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

/** Longest closure (above `on` until below `off`) in timed values, in ms; 0 without timestamps. */
function longestClosureMs(xs: readonly Readonly<{ v: number; tMs?: number }>[], on: number, off: number): number {
  let best = 0;
  let from: number | null = null;
  for (const { v, tMs } of xs) {
    if (tMs === undefined) return 0;
    if (from === null && v >= on) from = tMs;
    else if (from !== null && v <= off) { best = Math.max(best, tMs - from); from = null; }
  }
  // A closure still open when the step ended counts as long as it has lasted.
  const last = xs[xs.length - 1]?.tMs;
  if (from !== null && last !== undefined) best = Math.max(best, last - from);
  return best;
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
  const usable = closedA - openA > 0.15 && closedB - openB > 0.15;
  const nA = (v: number) => (closedA - openA > 0.05 ? (v - openA) / (closedA - openA) : 0);
  const nB = (v: number) => (closedB - openB > 0.05 ? (v - openB) / (closedB - openB) : 0);
  // A clean one-eye closure in a phase: that channel high while the other stays low, in some frame.
  const wink = (p: EyeCheckPhase, ch: 'l' | 'r') => of(p).some((s) => {
    const mine = ch === 'l' ? nA(s.l) : nB(s.r);
    const other = ch === 'l' ? nB(s.r) : nA(s.l);
    return mine >= 0.6 && other <= 0.4;
  });
  // When asked for the RIGHT eye, which channel closed? Decides whether MediaPipe's naming is mirrored.
  const rightAsA = wink('right', 'l') && !wink('right', 'r');
  const swap = rightAsA || (wink('left', 'r') && !wink('left', 'l'));
  const winkRight = usable && (swap ? wink('right', 'l') : wink('right', 'r'));
  const winkLeft = usable && (swap ? wink('left', 'r') : wink('left', 'l'));
  const bothN = both.map((s) => ({ v: Math.min(nA(s.l), nB(s.r)), tMs: s.tMs }));
  const longClose = usable && longestClosureMs(bothN, 0.6, 0.35) >= LONG_CLOSE_CHECK_MS;
  const user = swap
    ? { left: { open: openB, closed: closedB }, right: { open: openA, closed: closedA } }
    : { left: { open: openA, closed: closedA }, right: { open: openB, closed: closedB } };
  const profile: EyeProfile = { ...user, winkLeft, winkRight, longClose, swap };
  const yes = (b: boolean) => (b ? '✓' : '✗');
  const text = !usable
    ? 'Camera chưa đọc được mắt rõ (ánh sáng, kính, khoảng cách). Dừng con trỏ trên nút để chọn, hoặc nói “chốt”.'
    : `Nháy mắt phải ${yes(winkRight)} · nháy mắt trái ${yes(winkLeft)} · nhắm 1 giây để khoá ${yes(longClose)}`
      + (winkLeft || winkRight ? '' : ' — chưa nháy được một mắt: dừng con trỏ trên nút để chọn.');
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
