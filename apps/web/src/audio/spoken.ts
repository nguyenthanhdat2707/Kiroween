// Words mode glue (interaction v3 §2–§4): mic blocks → ASR engine (local, in a worker) → parser → one SpokenCommand
// with the pointer position latched at the first recognised word's start − LATCH_LEAD_MS.
// Engine-agnostic: the Vosk adapter lives in asrVosk.ts. No audio or text leaves the browser.
import type { MonoMs, Point } from '@vj/contracts';
import {
  CONSTANTS, matchTaughtWords, scoreSpeaker,
  type SpeakerProfile, type SpeakerScore, type TaughtWordTemplate,
} from '@vj/dsp';
import { parseVoiceCommand, type VoiceLanguage } from '../model/voiceIntent.ts';
import { coreCommandPhrase, type CoreVoiceCommand } from '../model/voiceTeach.ts';
import type { AudioBlock, SpokenCommand } from '../model/index.ts';
import { createVoiceSegmenter, type SegmentedUtterance, type VoiceSegmenter } from './voiceSegmenter.ts';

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

export interface SpokenVoiceConfig {
  readonly templates?: readonly TaughtWordTemplate<CoreVoiceCommand>[];
  readonly speakerProfile?: SpeakerProfile | null;
  readonly speakerOnly?: boolean;
  readonly speakerMargin?: number;
}

export interface SpokenOptions extends SpokenVoiceConfig {
  readonly engine: AsrEngine;
  readonly sampleRate: number;
  readonly language?: VoiceLanguage;
  readonly emit: (c: SpokenCommand) => void;
  readonly partial?: (text: string) => void;
  /** Latched position of the utterance being heard (null when it resolves): drawn as a ghost marker. */
  readonly marker?: (p: Point | null) => void;
  /** Words below this mean confidence are treated as unrecognised speech (`[unk]`). */
  readonly minWordConf?: number;
  /** Pointer history kept for latching (ms). Utterances last up to ~2.5 s plus the endpoint delay. */
  readonly historyMs?: number;
  readonly onSpeakerScore?: (score: SpeakerScore) => void;
}

export interface SpokenController {
  pushAudio(b: AudioBlock): void;
  pushPointer(p: PositionSample): void;
  /** Enable or disable (Words mode on/off). Disabling drops partial state. */
  setEnabled(on: boolean): void;
  readonly enabled: boolean;
  setVoiceConfig?(cfg: SpokenVoiceConfig): void;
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

/**
 * Fast path (red team B #3): Vosk's own endpoint fires ~1.0–1.3 s after speech ends (measured in Chromium WASM,
 * INTERACTION-V3-DEBATE §2.3). A complete command seen in the partial result fires once the speaker is quiet:
 * one-word commands after FAST_QUIET_MS, longer ones after FULL_QUIET_MS. A shape without a size never fast-fires
 * (the user may still be saying the size); it waits for the final result.
 */
export const FAST_QUIET_MS = 150;
export const FULL_QUIET_MS = 350;

export function fastEligible(text: string, lang: VoiceLanguage = 'vi'): boolean {
  const p = parseVoiceCommand(text, lang);
  if (!p.ok) return false;
  const i = p.intent;
  if (i.kind !== 'shape') return true;
  switch (i.shape) {
    case 'circle': return i.radius !== undefined;
    case 'square': return i.side !== undefined;
    case 'line': return i.length !== undefined;
    case 'rect': return i.width !== undefined && i.height !== undefined;
    case 'curve': return false;
    default: return i.size !== undefined || (i.width !== undefined && i.height !== undefined);
  }
}
/** A partial word is first reported roughly this long after the word starts (estimate, tune with T-asr). */
export const PARTIAL_LAG_MS = 250;
/**
 * Debate v4 (owner test: saying "chốt" shifted the shape): the latch is taken at the moment SOUND starts (block
 * energy above the noise floor after ≥ ONSET_QUIET_MS of quiet) minus SPEECH_LATCH_LEAD_MS, so the head movement that
 * comes with speaking is excluded. PARTIAL_LAG_MS is only a fallback when no onset was seen.
 */
export const SPEECH_LATCH_LEAD_MS = 200;
export const ONSET_QUIET_MS = 150;
/**
 * An energy onset older than this when the first partial arrives belongs to earlier sound (a cough, chatter without
 * a pause), not to this utterance (agy v4 flows #2); the partial-lag estimate is used instead.
 */
export const MAX_ONSET_AGE_MS = 1500;
/** The noise floor follows a louder room quickly for this long after enabling, then slowly (agy v4 flows #15). */
const FLOOR_WARMUP_MS = 1500;
const QUIET_ABOVE_FLOOR_DB = 8;
/**
 * The mic runs without browser AGC (the DSP needs raw levels), and laptop mics often deliver speech near −40 dBFS.
 * Only the copy fed to the recogniser is scaled so speech peaks sit near ASR_TARGET_DB (gain ≤ ASR_MAX_GAIN).
 */
const ASR_TARGET_DB = -22;
const ASR_MAX_GAIN = 8;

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
  const lang: VoiceLanguage = o.language ?? 'vi';
  const minConf = o.minWordConf ?? DEFAULT_MIN_CONF;
  const historyMs = o.historyMs ?? DEFAULT_HISTORY_MS;
  const lead = Math.max(CONSTANTS.fusion.LATCH_LEAD_MS, SPEECH_LATCH_LEAD_MS);
  let templates = o.templates ?? [];
  let speakerProfile = o.speakerProfile ?? null;
  let speakerOnly = o.speakerOnly ?? false;
  let speakerMargin = o.speakerMargin ?? 1;

  let enabled = false;
  let streamStartMs: number | null = null; // mono time of the first sample fed since enabling
  let fedSamples = 0;
  let history: PositionSample[] = [];
  // Fast path state: a one-word command seen in the partial result, waiting for quiet.
  let fast: { text: string; quietNeededMs: number } | null = null;
  let utteranceSeenMs: number | null = null; // stream time of the first non-empty partial of this utterance
  let soundOnsetMs: number | null = null; // stream time the latest sound started (energy onset)
  let utteranceOnsetMs: number | null = null; // onset of the utterance being recognised
  let firedText: string | null = null;
  let lastPartialText = '';
  let latestSeg: { seg: SegmentedUtterance; handled: boolean } | null = null;
  let openSegHandled = false;
  // Noise floor starts low (not at the first block's level, which may already be speech) and follows a quieter
  // room at once but a louder one only slowly (time constant ~5 s at 100 blocks/s).
  const FLOOR_START_DB = -60;
  let floorDb = FLOOR_START_DB;
  let quietMs = 0;
  const streamNow = (): number => (streamStartMs ?? 0) + (fedSamples / o.sampleRate) * 1000;

  // Running level of loud blocks for the ASR gain; null until speech was heard (no gain on silence or noise only).
  let speechDb: number | null = null;
  const emitAt = (
    shown: string, text: string, onsetMs: number,
    extra: Pick<SpokenCommand, 'unclear' | 'words' | 'gated' | 'matchedBy'> = {},
  ): void => {
    const latchedPosition = positionAt(history, onsetMs - lead);
    o.emit({ text: shown, parse: parseVoiceCommand(text, lang), latchedPosition, onsetMs: onsetMs as MonoMs, ...extra });
  };
  const emitGated = (shown: string, onsetMs: number): void => {
    const label = shown.trim() || (lang === 'en' ? '(other voice)' : '(giọng khác)');
    o.emit({
      text: label,
      parse: { ok: false, reason: 'unknown', text: label, detail: 'other-speaker' },
      latchedPosition: null,
      onsetMs: onsetMs as MonoMs,
      gated: 'other-speaker',
    });
  };
  const emitDtw = (command: CoreVoiceCommand, onsetMs: number): void => {
    const phrase = coreCommandPhrase(command, lang);
    emitAt(phrase, phrase, onsetMs, { matchedBy: 'dtw' });
  };

  const checkSpeaker = (seg: SegmentedUtterance | null): boolean => {
    if (!speakerOnly || speakerProfile === null) return true;
    if (seg === null || seg.voicedMfccs.length < 2) return true;
    const score = scoreSpeaker(speakerProfile, seg.voicedMfccs, speakerMargin);
    o.onSpeakerScore?.(score);
    return score.accepted;
  };

  const hasDspWork = (): boolean => templates.length > 0 || (speakerOnly && speakerProfile !== null);
  let segmenter: VoiceSegmenter | null = null;
  const ensureSegmenter = (): VoiceSegmenter | null => {
    if (!hasDspWork()) return null;
    if (segmenter === null) {
      segmenter = createVoiceSegmenter({
        endSilenceMs: 320,
        maxDurationMs: 2000,
        minActiveFrames: 8,
        onSegment(seg) {
          if (!enabled) return;
          if (openSegHandled) {
            latestSeg = { seg, handled: true };
            openSegHandled = false;
            return;
          }
          latestSeg = { seg, handled: false };
          if (!checkSpeaker(seg)) {
            latestSeg.handled = true;
            fast = null;
            firedText = null;
            utteranceSeenMs = null;
            utteranceOnsetMs = null;
            o.marker?.(null);
            emitGated(lastPartialText, seg.onsetMs);
            lastPartialText = '';
            return;
          }
          if (templates.length > 0 && seg.frameCount <= 140) {
            const dtw = matchTaughtWords(seg.activeMfccs, templates);
            if (dtw.ok) {
              const p = lastPartialText ? parseVoiceCommand(lastPartialText, lang) : null;
              if (!p?.ok || p.intent.kind === dtw.command || dtw.confidentOverride) {
                emitDtw(dtw.command, seg.onsetMs);
                latestSeg.handled = true;
                fast = null;
                firedText = coreCommandPhrase(dtw.command, lang);
                utteranceSeenMs = null;
                utteranceOnsetMs = null;
                o.marker?.(null);
              }
            }
          }
        },
      });
    }
    return segmenter;
  };

  o.engine.onResult((r) => {
    if (!enabled || streamStartMs === null) return;
    const text = gateWords(r, minConf).trim();
    const already = firedText;
    const energyOnset = utteranceOnsetMs;
    const segState = latestSeg;
    fast = null;
    firedText = null;
    utteranceSeenMs = null;
    utteranceOnsetMs = null;
    lastPartialText = '';
    o.marker?.(null);
    const first = r.words[0];
    const wordOnset = streamStartMs + (first ? first.start * 1000 : (fedSamples / o.sampleRate) * 1000);
    if (segState?.handled && (r.words.length === 0 || wordOnset <= segState.seg.endMs + 250)) {
      latestSeg = null;
      return;
    }
    if (segState !== null) latestSeg = null;
    const seg = segState?.seg ?? segmenter?.snapshotOpen() ?? null;
    const onset = energyOnset !== null ? Math.min(energyOnset, wordOnset) : wordOnset;
    if (!checkSpeaker(seg)) {
      emitGated(r.text, onset);
      return;
    }
    const words = r.words.map((w) => ({ word: w.word, conf: Math.round(w.conf * 100) / 100 }));
    const unclear = r.words.some((w) => w.conf < minConf);
    const dtw = templates.length > 0 && seg !== null && seg.frameCount <= 140
      ? matchTaughtWords(seg.activeMfccs, templates) : null;
    if (text === '' || text === '[unk]') {
      if (dtw?.ok) { emitDtw(dtw.command, seg?.onsetMs ?? onset); return; }
      // Everything was low-confidence: still report it so the card can say "nghe không rõ".
      if (unclear && r.text.trim() !== '') {
        emitAt(r.text, '[unk]', streamStartMs + (r.words[0]?.start ?? 0) * 1000, { unclear, words });
      }
      return;
    }
    if (already !== null && text === already) return; // the fast path already acted on this word
    const asrParse = parseVoiceCommand(text, lang);
    if (!asrParse.ok) {
      if (dtw?.ok) { emitDtw(dtw.command, seg?.onsetMs ?? onset); return; }
      emitAt(r.text, text, onset, { unclear, words });
      return;
    }
    if (dtw?.ok && asrParse.intent.kind !== dtw.command && dtw.confidentOverride && r.words.length <= 2) {
      emitDtw(dtw.command, seg?.onsetMs ?? onset);
      return;
    }
    emitAt(r.text, text, onset, { unclear, words, matchedBy: 'asr' });
  });
  o.engine.onPartial?.((t) => {
    if (!enabled) return;
    o.partial?.(t);
    const text = t.trim();
    lastPartialText = text;
    if (text === '') return;
    if (utteranceSeenMs === null) {
      utteranceSeenMs = streamNow();
      utteranceOnsetMs = soundOnsetMs !== null && soundOnsetMs <= utteranceSeenMs
        && utteranceSeenMs - soundOnsetMs <= MAX_ONSET_AGE_MS
        ? soundOnsetMs : utteranceSeenMs - PARTIAL_LAG_MS;
      soundOnsetMs = null; // consumed: the next utterance needs its own onset
      o.marker?.(positionAt(history, utteranceOnsetMs - lead));
    }
    if (firedText !== null) return;
    // Partials carry no confidence: one containing unrecognised speech waits for the gated final result (agy #7).
    if (!text.split(/\s+/).includes('[unk]') && fastEligible(text, lang)) {
      const words = text.split(/\s+/).length;
      fast = { text, quietNeededMs: words === 1 ? FAST_QUIET_MS : FULL_QUIET_MS };
    } else {
      fast = null;
    }
  });

  return {
    pushAudio(b) {
      if (!enabled) return;
      if (streamStartMs === null) streamStartMs = b.receivedMs - (b.pcm.length / o.sampleRate) * 1000;
      fedSamples += b.pcm.length;
      ensureSegmenter()?.push(b.pcm, streamNow());
      const db = blockDb(b.pcm);
      // Gain for the recogniser only: follow the level of loud blocks, keep quiet blocks unscaled-relative.
      if (db > floorDb + QUIET_ABOVE_FLOOR_DB) speechDb = speechDb === null ? db : speechDb + 0.05 * (db - speechDb);
      const gain = speechDb === null ? 1 : Math.min(ASR_MAX_GAIN, Math.max(1, 10 ** ((ASR_TARGET_DB - speechDb) / 20)));
      if (gain > 1.05) {
        const scaled = new Float32Array(b.pcm.length);
        for (let i = 0; i < scaled.length; i++) scaled[i] = Math.max(-1, Math.min(1, b.pcm[i]! * gain));
        o.engine.feed(scaled, o.sampleRate);
      } else {
        o.engine.feed(b.pcm, o.sampleRate);
      }
      const warm = streamNow() - (streamStartMs ?? 0) < FLOOR_WARMUP_MS;
      floorDb = db < floorDb ? db : floorDb + (warm ? 0.05 : 0.002) * (db - floorDb);
      const blockMs = (b.pcm.length / o.sampleRate) * 1000;
      const quiet = db < floorDb + QUIET_ABOVE_FLOOR_DB;
      // Energy onset: the first loud block after enough quiet marks where this utterance's sound began.
      if (!quiet && quietMs >= ONSET_QUIET_MS) soundOnsetMs = streamNow() - blockMs;
      quietMs = quiet ? quietMs + blockMs : 0;
      if (fast !== null && firedText === null && quietMs >= fast.quietNeededMs) {
        const seg = latestSeg && !latestSeg.handled ? latestSeg.seg : segmenter?.snapshotOpen() ?? null;
        const onset = utteranceOnsetMs ?? (utteranceSeenMs ?? streamNow()) - PARTIAL_LAG_MS;
        if (!checkSpeaker(seg)) {
          if (latestSeg && seg === latestSeg.seg) latestSeg.handled = true;
          else openSegHandled = true;
          emitGated(fast.text, onset);
          firedText = fast.text;
          fast = null;
          utteranceSeenMs = null;
          utteranceOnsetMs = null;
          o.marker?.(null);
          return;
        }
        if (templates.length > 0 && seg !== null && seg.frameCount <= 140) {
          const dtw = matchTaughtWords(seg.activeMfccs, templates);
          const fp = parseVoiceCommand(fast.text, lang);
          if (dtw.ok && fp.ok && fp.intent.kind !== dtw.command && dtw.confidentOverride) {
            fast = null; // wait for final / segment end to resolve ASR vs confident DTW disagreement
            return;
          }
        }
        firedText = fast.text;
        emitAt(fast.text, fast.text, onset);
        if (latestSeg && seg === latestSeg.seg) latestSeg.handled = true;
        else if (seg !== null) openSegHandled = true;
        fast = null;
        o.marker?.(null);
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
      utteranceSeenMs = null;
      utteranceOnsetMs = null;
      soundOnsetMs = null;
      lastPartialText = '';
      latestSeg = null;
      openSegHandled = false;
      quietMs = 0;
      floorDb = FLOOR_START_DB;
      segmenter?.reset();
      if (on) o.engine.reset();
    },
    setVoiceConfig(cfg) {
      if (cfg.templates !== undefined) templates = cfg.templates;
      if (cfg.speakerProfile !== undefined) speakerProfile = cfg.speakerProfile;
      if (cfg.speakerOnly !== undefined) speakerOnly = cfg.speakerOnly;
      if (cfg.speakerMargin !== undefined) speakerMargin = cfg.speakerMargin;
    },
    get enabled() { return enabled; },
    dispose() { enabled = false; o.engine.dispose(); },
  };
}
