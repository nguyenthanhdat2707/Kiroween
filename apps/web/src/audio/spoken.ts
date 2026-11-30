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

/** Latest pointer sample at or before `tMs`, or the oldest kept sample if the history starts later. */
export function positionAt(history: readonly PositionSample[], tMs: number): Point | null {
  let best: PositionSample | null = null;
  for (const s of history) {
    if (s.position === null) continue;
    if (s.tMs <= tMs && (best === null || s.tMs > best.tMs)) best = s;
  }
  if (best !== null) return best.position;
  return history.find((s) => s.position !== null)?.position ?? null;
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

  o.engine.onResult((r) => {
    if (!enabled || streamStartMs === null) return;
    const text = gateWords(r, minConf).trim();
    if (text === '' || text === '[unk]') return;
    const first = r.words[0];
    const onsetMs = streamStartMs + (first ? first.start * 1000 : (fedSamples / o.sampleRate) * 1000);
    const latchedPosition = positionAt(history, onsetMs - lead);
    o.emit({ text: r.text, parse: parseVoiceCommand(text), latchedPosition, onsetMs: onsetMs as MonoMs });
  });
  o.engine.onPartial?.((t) => { if (enabled) o.partial?.(t); });

  return {
    pushAudio(b) {
      if (!enabled) return;
      if (streamStartMs === null) streamStartMs = b.receivedMs - (b.pcm.length / o.sampleRate) * 1000;
      fedSamples += b.pcm.length;
      o.engine.feed(b.pcm, o.sampleRate);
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
      if (on) o.engine.reset();
    },
    get enabled() { return enabled; },
    dispose() { enabled = false; o.engine.dispose(); },
  };
}
