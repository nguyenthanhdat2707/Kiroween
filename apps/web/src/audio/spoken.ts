// Words mode glue (interaction v3 §2–§4): mic blocks → ASR engine (local, in a worker) → parser → one SpokenCommand
// with the pointer position latched at the first recognised word's start − LATCH_LEAD_MS.
// Engine-agnostic: the Vosk adapter lives in asrVosk.ts. No audio or text leaves the browser.
import type { MonoMs, Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { parseVoiceCommand } from '../model/voiceIntent.ts';
import type { AudioBlock, SpokenCommand } from '../model/index.ts';

export type AsrWord = Readonly<{ word: string; start: number; end: number; conf: number }>;
/** `start`/`end` are seconds since the first sample fed to the engine. */
export type AsrResult = Readonly<{ text: string; words: readonly AsrWord[] }>;

export interface AsrEngine {
  /** Mono PCM at `sampleRate`. */
  feed(pcm: Float32Array, sampleRate: number): void;
  onResult(listener: (r: AsrResult) => void): void;
  onPartial?(listener: (text: string) => void): void;
  /** Start a fresh stream: word times restart at 0 on the next fed sample. */
  reset(): void;
  dispose(): void;
}

export type PositionSample = Readonly<{ tMs: number; position: Point | null }>;

export interface SpokenOptions {
  readonly engine: AsrEngine;
  readonly sampleRate: number;
  readonly emit: (c: SpokenCommand) => void;
  readonly partial?: (text: string) => void;
  /** Words below this mean confidence are treated as unrecognised speech (`[unk]`). */
  readonly minWordConf?: number;
  /** Pointer history kept for latching (ms). Utterances last up to ~2.5 s plus the endpoint delay. */
  readonly historyMs?: number;
}

export interface SpokenController {
  pushAudio(b: AudioBlock): void;
  pushPointer(p: PositionSample): void;
  /** Enable or disable (Words mode on/off). Disabling drops partial state. */
  setEnabled(on: boolean): void;
  readonly enabled: boolean;
  dispose(): void;
}

const DEFAULT_MIN_CONF = 0.5;
const DEFAULT_HISTORY_MS = 5000;

/** Latest pointer sample at or before `tMs`; null when the history does not reach back that far (never a stale guess). */
export function positionAt(history: readonly PositionSample[], tMs: number): Point | null {
  let best: PositionSample | null = null;
  for (const s of history) {
    if (s.position === null) continue;
    if (s.tMs <= tMs && (best === null || s.tMs > best.tMs)) best = s;
  }
  return best?.position ?? null;
}

/** One-word commands that may fire from a partial result once the speaker is quiet (red team B #3). */
const FAST_KINDS: ReadonlySet<string> = new Set(['place', 'cancel', 'hold', 'release']);
/** Quiet time after a one-word partial before it fires (Vosk's own endpoint waits ≥ 500 ms). */
export const FAST_QUIET_MS = 150;
/** A partial word is first reported roughly this long after the word starts (estimate, tune with T-asr). */
export const PARTIAL_LAG_MS = 250;
const QUIET_ABOVE_FLOOR_DB = 8;

function blockDb(pcm: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < pcm.length; i++) sum += pcm[i]! * pcm[i]!;
  return 10 * Math.log10(sum / Math.max(1, pcm.length) + 1e-12);
}

/** Text with low-confidence words replaced by `[unk]` so the parser refuses rather than guesses. */
export function gateWords(r: AsrResult, minConf: number): string {
  if (r.words.length === 0) return r.text;
  return r.words.map((w) => (w.conf >= minConf ? w.word : '[unk]')).join(' ');
}

export function createSpokenController(o: SpokenOptions): SpokenController {
  const minConf = o.minWordConf ?? DEFAULT_MIN_CONF;
  const historyMs = o.historyMs ?? DEFAULT_HISTORY_MS;
  const lead = CONSTANTS.fusion.LATCH_LEAD_MS;
  let enabled = false;
  let streamStartMs: number | null = null; // mono time of the first sample fed since enabling
  let fedSamples = 0;
  let history: PositionSample[] = [];
  // Fast path state: a one-word command seen in the partial result, waiting for quiet.
  let fast: { text: string; firstSeenMs: number } | null = null;
  let firedText: string | null = null;
  let floorDb = Number.POSITIVE_INFINITY;
  let quietMs = 0;
  const streamNow = (): number => (streamStartMs ?? 0) + (fedSamples / o.sampleRate) * 1000;

  const emitAt = (shown: string, text: string, onsetMs: number): void => {
    const latchedPosition = positionAt(history, onsetMs - lead);
    o.emit({ text: shown, parse: parseVoiceCommand(text), latchedPosition, onsetMs: onsetMs as MonoMs });
  };

  o.engine.onResult((r) => {
    if (!enabled || streamStartMs === null) return;
    const text = gateWords(r, minConf).trim();
    const already = firedText;
    fast = null;
    firedText = null;
    if (text === '' || text === '[unk]') return;
    if (already !== null && text === already) return; // the fast path already acted on this word
    const first = r.words[0];
    const onsetMs = streamStartMs + (first ? first.start * 1000 : (fedSamples / o.sampleRate) * 1000);
    emitAt(r.text, text, onsetMs);
  });
  o.engine.onPartial?.((t) => {
    if (!enabled) return;
    o.partial?.(t);
    const word = t.trim();
    if (firedText !== null) return;
    const p = word.split(/\s+/).length === 1 ? parseVoiceCommand(word) : null;
    if (p?.ok && FAST_KINDS.has(p.intent.kind)) {
      if (fast?.text !== word) fast = { text: word, firstSeenMs: streamNow() };
    } else {
      fast = null;
    }
  });

  return {
    pushAudio(b) {
      if (!enabled) return;
      if (streamStartMs === null) streamStartMs = b.receivedMs - (b.pcm.length / o.sampleRate) * 1000;
      fedSamples += b.pcm.length;
      o.engine.feed(b.pcm, o.sampleRate);
      const db = blockDb(b.pcm);
      floorDb = db < floorDb ? db : floorDb + 0.002 * (db - floorDb);
      quietMs = db < floorDb + QUIET_ABOVE_FLOOR_DB ? quietMs + (b.pcm.length / o.sampleRate) * 1000 : 0;
      if (fast !== null && firedText === null && quietMs >= FAST_QUIET_MS) {
        firedText = fast.text;
        emitAt(fast.text, fast.text, fast.firstSeenMs - PARTIAL_LAG_MS);
        fast = null;
      }
    },
    pushPointer(p) {
      history.push(p);
      const cutoff = p.tMs - historyMs;
      if (history.length > 0 && history[0]!.tMs < cutoff) history = history.filter((s) => s.tMs >= cutoff);
    },
    setEnabled(on) {
      if (on === enabled) return;
      enabled = on;
      streamStartMs = null;
      fedSamples = 0;
      fast = null;
      firedText = null;
      quietMs = 0;
      if (on) o.engine.reset();
    },
    get enabled() { return enabled; },
    dispose() { enabled = false; o.engine.dispose(); },
  };
}
