// Task 13.1 — live "what is heard" model (R4.11, R8.7, R?-heard-feedback).
// Pure fold over per-hop inputs and fusion decisions; no DOM, clock or random globals.
// Design sources: kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md ("Âm đang nghe": label from the
// latest hops by consensus, shown as tentative; result held 1.5 s or until the next decision) and ga/findings.md §2
// (tiers, per-class bars, three-row ticker with an actionable hint per rejection, Talon-HUD style TTL).
// Independence: tier, label and posteriors are computed from hops only; a decision changes only `result` and
// `ticker`, so what is heard never depends on what the app accepted.
import type { Command, Rejection, RejectionReason } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { ClassIndex, ClassScores, ClassificationResult } from '@vj/dsp';

const { HEARD_HOPS, HEARD_CONSENSUS_HOPS, HEARD_RESULT_HOLD_MS, TICKER_ROWS, TICKER_TTL_MS } = CONSTANTS.feedback;
const { YIN_HOLD } = CONSTANTS.gate;

/** Optional diagnostic numbers carried by a hop for the listen card (never audio). */
export type HeardDiag = Readonly<{ levelDb: number; floorDb: number; voicing: number | null; flatness: number | null }>;

/** One 10 ms hop. `posteriors` is null when not voiced or no model exists. */
export type HeardHop = Readonly<{
  kind: 'hop';
  tMs: number;
  gateOpen: boolean;
  voiced: boolean;
  calibrated: boolean;
  posteriors: ClassScores | null;
  diag?: HeardDiag;
}>;

export type HeardDecision =
  | Readonly<{ ok: true; command: Command; confidence: number; source?: 'voice' | 'mouth'; effect?: string }>
  | Readonly<{ ok: false; rejection: Rejection }>;

export type HeardInput =
  | HeardHop
  | Readonly<{ kind: 'decision'; tMs: number; decision: HeardDecision }>
  | Readonly<{ kind: 'tick'; tMs: number }>;

/** silent: gate closed; noise: gate open but unpitched (rain, fan, breath); uncalibrated: voiced, no model. */
export type SignalTier = 'silent' | 'noise' | 'uncalibrated' | 'voiced';

export type HeardResult = Readonly<{ ok: boolean; tMs: number; untilMs: number; text: string; hint: string }>;

export type TickerRow = Readonly<{
  ok: boolean;
  tMs: number;
  /** Short human text (≤ 45 characters), never the raw code. */
  text: string;
  /** What to do about a rejection; empty for an accepted command. */
  hint: string;
  /** Older than `TICKER_TTL_MS`: drawn muted. The newest row is never stale and never dropped by age. */
  stale: boolean;
}>;

export interface HeardState {
  readonly nowMs: number;
  readonly tier: SignalTier;
  /** Votes of the last `HEARD_HOPS` hops: the argmax class of a voiced hop with a model, else null. */
  readonly votes: readonly (ClassIndex | null)[];
  /** Tentative label: the unique plurality class with at least `HEARD_CONSENSUS_HOPS` votes in the window. */
  readonly label: ClassIndex | null;
  /** Per-class posteriors of the latest hop (null when that hop was not voiced with a model). */
  readonly posteriors: ClassScores | null;
  readonly result: HeardResult | null;
  /** Newest first, at most `TICKER_ROWS`. */
  readonly ticker: readonly TickerRow[];
  readonly diag: HeardDiag | null;
}

export function initialHeardState(): HeardState {
  return { nowMs: 0, tier: 'silent', votes: [], label: null, posteriors: null, result: null, ticker: [], diag: null };
}

/** Short text and actionable hint for every rejection reason (R8.7: the user learns what to change). */
export const REJECTION_TEXT: Readonly<Record<RejectionReason, Readonly<{ text: string; hint: string }>>> = Object.freeze({
  'low-energy': { text: 'Too quiet for this room', hint: 'Speak a little louder or closer to the microphone.' },
  'mode-changed': { text: 'Screen changed during the sound', hint: 'Wait for the screen to settle, then say it again.' },
  'locked-out': { text: 'Too soon after the last command', hint: 'Wait half a second after a command, then say it again.' },
  'pre-silence': { text: 'No pause before the sound', hint: 'Stay quiet for about 0.3 s before the command sound.' },
  'too-long': { text: 'Too long (over 0.4 s)', hint: 'Make the sound short and crisp, under half a second.' },
  'too-short': { text: 'Too short (under 0.12 s)', hint: 'Hold the sound a little longer, about a quarter second.' },
  unvoiced: { text: 'No voice pitch (breath or noise?)', hint: 'Use a voiced sound like “ah”, not a whisper or a hiss.' },
  'flat-spectrum': { text: 'Sounds like rain or a fan', hint: 'Speak clearly over the background, or switch to Voice-Rest.' },
  'not-calibrated-sound': { text: 'Not clearly one taught sound', hint: 'Say one taught sound cleanly; watch which bar leads.' },
  'low-confidence': { text: 'Unsure which sound it was', hint: 'Say the sound the way you taught it; watch the bars.' },
  'unknown-d2': { text: 'Unlike the taught sounds', hint: 'Say it as you did in calibration, or recalibrate.' },
  'face-invalid': { text: 'Face not seen at the sound', hint: 'Face the screen so the camera sees you, then repeat.' },
  'no-mouth': { text: 'No mouth movement seen', hint: 'Open your mouth visibly while you make the sound.' },
});

const DETAIL_TEXT: Readonly<Record<string, Readonly<{ text: string; hint: string }>>> = Object.freeze({
  'speech-veto': { text: 'Blocked: speech during jaw move', hint: 'Keep silent while you open and close your jaw.' },
  'missing-latch': { text: 'No pointer position at the sound', hint: 'Face the screen so the pointer is live, then repeat.' },
  'face-stale': { text: 'Camera frame too old', hint: 'Keep your face in view; the camera fell behind.' },
});

/** Text and hint for a rejection, preferring the specific detail when present. */
export function rejectionText(r: Rejection): Readonly<{ text: string; hint: string }> {
  const d = r.detail === undefined ? undefined : DETAIL_TEXT[r.detail];
  return d ?? REJECTION_TEXT[r.reason];
}

const COMMAND_TEXT: Readonly<Record<Command, string>> = Object.freeze({ PLACE: 'Place', CLUTCH: 'Lock / release', CANCEL: 'Cancel / undo' });

function acceptedText(d: Extract<HeardDecision, { ok: true }>): string {
  const what = d.effect ?? COMMAND_TEXT[d.command];
  return `${what} · ${Math.round(d.confidence * 100)}%`.slice(0, 45);
}

/** Pipeline reading → hop: voiced needs the gate open and YIN at or above the hold score. */
export function hopFromReading(
  r: Readonly<{ centerMs: number; energyDb: number; floorDb: number; voicing: number | null; flatness: number | null;
    classification: ClassificationResult | null; gateOpen: boolean }>,
  calibrated: boolean,
): HeardHop {
  const voiced = r.gateOpen && r.voicing !== null && r.voicing >= YIN_HOLD;
  return {
    kind: 'hop', tMs: r.centerMs, gateOpen: r.gateOpen, voiced, calibrated,
    posteriors: voiced && calibrated && r.classification !== null ? r.classification.posteriors : null,
    diag: { levelDb: r.energyDb, floorDb: r.floorDb, voicing: r.voicing, flatness: r.flatness },
  };
}

function argmax(p: ClassScores): ClassIndex {
  let best: ClassIndex = 0;
  if (p[1] > p[best]) best = 1;
  if (p[2] > p[best]) best = 2;
  return best;
}

function plurality(win: readonly (ClassIndex | null)[]): ClassIndex | null {
  const votes = [0, 0, 0];
  for (const v of win) if (v !== null) votes[v] = (votes[v] ?? 0) + 1;
  const max = Math.max(...votes);
  if (max < HEARD_CONSENSUS_HOPS || votes.filter((c) => c === max).length !== 1) return null;
  return votes.indexOf(max) as ClassIndex;
}

function ageTicker(rows: readonly TickerRow[], nowMs: number): readonly TickerRow[] {
  let changed = false;
  const out = rows.map((r, i) => {
    const stale = i > 0 && nowMs - r.tMs > TICKER_TTL_MS;
    if (stale === r.stale) return r;
    changed = true;
    return { ...r, stale };
  });
  return changed ? out : rows;
}

function advance(s: HeardState, tMs: number): Pick<HeardState, 'nowMs' | 'result' | 'ticker'> {
  const nowMs = Math.max(s.nowMs, tMs);
  const result = s.result !== null && nowMs >= s.result.untilMs ? null : s.result;
  return { nowMs, result, ticker: ageTicker(s.ticker, nowMs) };
}

function onHop(s: HeardState, h: HeardHop): HeardState {
  const tier: SignalTier = !h.gateOpen ? 'silent' : !h.voiced ? 'noise' : !h.calibrated || h.posteriors === null ? 'uncalibrated' : 'voiced';
  const posteriors = tier === 'voiced' ? h.posteriors : null;
  const vote = posteriors === null ? null : argmax(posteriors);
  const votes = [...s.votes, vote].slice(-HEARD_HOPS);
  return { ...s, ...advance(s, h.tMs), tier, votes, label: plurality(votes), posteriors, diag: h.diag ?? null };
}

function onDecision(s: HeardState, tMs: number, d: HeardDecision): HeardState {
  const base = advance(s, tMs);
  const t = d.ok ? { text: acceptedText(d), hint: '' } : rejectionText(d.rejection);
  const result: HeardResult = { ok: d.ok, tMs, untilMs: tMs + HEARD_RESULT_HOLD_MS, text: t.text, hint: t.hint };
  const row: TickerRow = { ok: d.ok, tMs, text: t.text, hint: t.hint, stale: false };
  return { ...s, ...base, result, ticker: ageTicker([row, ...s.ticker].slice(0, TICKER_ROWS), base.nowMs) };
}

/** One step of the heard model. Pure: the input state is never mutated; equal inputs give equal states. */
export function heardStep(s: HeardState, input: HeardInput): HeardState {
  switch (input.kind) {
    case 'hop': return onHop(s, input);
    case 'decision': return onDecision(s, input.tMs, input.decision);
    case 'tick': {
      const next = advance(s, input.tMs);
      return next.nowMs === s.nowMs && next.result === s.result && next.ticker === s.ticker ? s : { ...s, ...next };
    }
  }
}
