// Task 6.4 — audio capture clock (ARCHITECTURE-v2 §2 "One event clock"; R3.6, R3.8, R17.1).
// timeOfSample(k) = (a+b)/2 − currentTime·1000 + 1000·k/SAMPLE_RATE_HZ, from the smallest valid bracket (newest on
// ties) among AUDIO_ANCHOR_OBSERVATIONS advancing probes. The offset is fixed within an epoch. A probe at least
// AUDIO_ANCHOR_REFRESH_MS (context time) after the last estimate re-checks it; a signed delta beyond
// AUDIO_ANCHOR_MAX_DELTA_MS, a sample gap, a regressing block or a queue backlog above AUDIO_BACKLOG_MAX_MS resets
// the clock into a new epoch, which re-arms only after fresh probes. Pure; the shell injects it into the pipeline.
import type { MonoMs } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AudioBlock } from '../model/index.ts';

const { SAMPLE_RATE_HZ } = CONSTANTS.dsp;
const F = CONSTANTS.fusion;
/** Floating-point slack for the inclusive drift limit only (not a tuning threshold). */
const FP_EPSILON = 1e-9;

/** `aMs`/`bMs`: monotonic reads before and after reading `AudioContext.currentTime` (`currentTimeS`). */
export interface ClockProbe {
  readonly aMs: number;
  readonly bMs: number;
  readonly currentTimeS: number;
}

export type ResetCause = 'gap' | 'regress' | 'backlog' | 'drift' | 'stall' | 'stop';

export type ClockLogEntry = Readonly<{
  kind: 'armed' | 'refresh' | 'reset';
  epoch: number;
  cause?: ResetCause;
  deltaMs?: number;
  offsetMs?: number;
}>;

export type BlockVerdict = Readonly<{ accepted: boolean; reason: 'ok' | 'unarmed' | 'gap' | 'regress' | 'backlog' }>;

export interface AudioClock {
  observe(probe: ClockProbe): void;
  acceptBlock(block: AudioBlock): BlockVerdict;
  timeOfSample(index: number): MonoMs | null;
  state(): Readonly<{ armed: boolean; epoch: number }>;
  /** Resets into a new epoch (e.g. on stall); no-op log entry when already disarmed is still recorded. */
  reset(cause: ResetCause): void;
  log(): readonly ClockLogEntry[];
}

export function createAudioClock(): AudioClock {
  let epoch = 0;
  let offsetMs: number | null = null;
  let lastProbeS: number | null = null;
  let estimateS = 0;
  let count = 0;
  let best: { offsetMs: number; bracketMs: number } | null = null;
  let expectedNext: number | null = null;
  const entries: ClockLogEntry[] = [];

  const reset = (cause: ResetCause, deltaMs?: number): void => {
    offsetMs = null;
    expectedNext = null;
    count = 0;
    best = null;
    epoch += 1;
    entries.push(deltaMs === undefined ? { kind: 'reset', epoch, cause } : { kind: 'reset', epoch, cause, deltaMs });
  };

  const timeOf = (k: number): MonoMs | null =>
    offsetMs === null ? null : ((offsetMs + (1000 * k) / SAMPLE_RATE_HZ) as MonoMs);

  return {
    observe(p) {
      if (!Number.isFinite(p.aMs) || !Number.isFinite(p.bMs) || !Number.isFinite(p.currentTimeS)) return;
      const bracketMs = p.bMs - p.aMs;
      if (bracketMs < 0 || bracketMs > F.AUDIO_ANCHOR_BRACKET_MAX_MS) return;
      if (lastProbeS !== null && p.currentTimeS <= lastProbeS) return;
      lastProbeS = p.currentTimeS;
      const estimate = (p.aMs + p.bMs) / 2 - p.currentTimeS * 1000;
      if (offsetMs === null) {
        count += 1;
        if (best === null || bracketMs <= best.bracketMs) best = { offsetMs: estimate, bracketMs };
        if (count >= F.AUDIO_ANCHOR_OBSERVATIONS) {
          offsetMs = best.offsetMs;
          estimateS = p.currentTimeS;
          count = 0;
          best = null;
          entries.push({ kind: 'armed', epoch, offsetMs });
        }
        return;
      }
      if ((p.currentTimeS - estimateS) * 1000 < F.AUDIO_ANCHOR_REFRESH_MS) return;
      estimateS = p.currentTimeS;
      const deltaMs = estimate - offsetMs;
      if (Math.abs(deltaMs) - F.AUDIO_ANCHOR_MAX_DELTA_MS > FP_EPSILON) reset('drift', deltaMs);
      else entries.push({ kind: 'refresh', epoch, deltaMs });
    },

    acceptBlock(block) {
      if (offsetMs === null) return { accepted: false, reason: 'unarmed' };
      if (expectedNext !== null && block.firstSample - expectedNext > F.SAMPLE_GAP_TOLERANCE) {
        reset('gap');
        return { accepted: false, reason: 'gap' };
      }
      if (expectedNext !== null && block.firstSample < expectedNext) {
        reset('regress');
        return { accepted: false, reason: 'regress' };
      }
      const end = timeOf(block.firstSample + block.pcm.length);
      if (end !== null && block.receivedMs - end > F.AUDIO_BACKLOG_MAX_MS) {
        reset('backlog');
        return { accepted: false, reason: 'backlog' };
      }
      expectedNext = block.firstSample + block.pcm.length;
      return { accepted: true, reason: 'ok' };
    },

    timeOfSample: timeOf,
    state: () => ({ armed: offsetMs !== null, epoch }),
    reset: (cause) => reset(cause),
    log: () => entries.slice(),
  };
}
