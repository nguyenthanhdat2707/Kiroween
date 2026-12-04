// Words mode glue (interaction v3 §2–§4): mic blocks → ASR engine (local, in a worker) → parser → one SpokenCommand
// with the pointer position latched at the first recognised word's start − LATCH_LEAD_MS.
// Engine-agnostic: the Vosk adapter lives in asrVosk.ts. No audio or text leaves the browser.
import type { MonoMs, Point } from '@vj/contracts';
import {
  CONSTANTS, matchTaughtWords, scoreSpeaker,
  type SpeakerProfile, type SpeakerScore, type TaughtWordTemplate,
} from '@vj/dsp';
import { parseVoiceCommand, type VoiceLanguage } from '../model/voiceIntent.ts';
import { TEACH_MAX_FRAMES, coreCommandPhrase, type CoreVoiceCommand } from '../model/voiceTeach.ts';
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

/** If ASR final never arrives within this window after segment end, confident DTW acts alone. */
export const DTW_ASR_WAIT_MS = 1200;

interface UtteranceToken {
  readonly id: number;
  handled: boolean;
  speakerChecked: boolean;
  seenMs: number | null;
  onsetMs: number | null;
  partialText: string;
  fast: { text: string; quietNeededMs: number } | null;
  segId: number | null;
  seg: SegmentedUtterance | null;
  dtwWaitUntilMs: number | null;
}

interface HandledSegmentRecord {
  readonly id?: number;
  readonly onsetMs: number;
  readonly endMs: number;
}

interface HandledFastRecord {
  readonly text: string;
  readonly atStreamMs: number;
  speechSeenAfter: boolean;
}

export function createSpokenController(o: SpokenOptions): SpokenController {
  const lang: VoiceLanguage = o.language ?? 'vi';
  const minConf = o.minWordConf ?? DEFAULT_MIN_CONF;
  const historyMs = o.historyMs ?? DEFAULT_HISTORY_MS;
  const lead = Math.max(CONSTANTS.fusion.LATCH_LEAD_MS, SPEECH_LATCH_LEAD_MS);
  let templates = o.templates ?? [];
  let speakerProfile = o.speakerProfile ?? null;
  let speakerOnly = o.speakerOnly ?? false;
  let speakerMargin = o.speakerMargin !== undefined && Number.isFinite(o.speakerMargin) && o.speakerMargin > 0
    ? o.speakerMargin : 1;

  let enabled = false;
  let streamStartMs: number | null = null; // mono time of the first sample fed since enabling
  let fedSamples = 0;
  let history: PositionSample[] = [];
  let nextUtteranceId = 1;
  /** Currently open / in-progress utterance (before its segment closes, or when no segmenter is active). */
  let activeUtterance: UtteranceToken | null = null;
  /** Closed, unhandled segment tokens waiting for ASR final result or DTW fallback timeout. */
  let pendingSegments: UtteranceToken[] = [];
  /** Open segment ID already handled before voiceSegmenter closed it. */
  let handledOpenSegId: number | null = null;
  /** Recently handled closed segments, to suppress duplicate late ASR results for the same segment. */
  let handledSegments: HandledSegmentRecord[] = [];
  /** Fast-path hypothesis already emitted before segment close / ASR final. */
  let handledFast: HandledFastRecord | null = null;
  let soundOnsetMs: number | null = null; // stream time the latest sound started (energy onset)
  // Noise floor starts low (not at the first block's level, which may already be speech) and follows a quieter
  // room at once but a louder one only slowly (time constant ~5 s at 100 blocks/s).
  const FLOOR_START_DB = -60;
  let floorDb = FLOOR_START_DB;
  let quietMs = 0;
  const streamNow = (): number => (streamStartMs ?? 0) + (fedSamples / o.sampleRate) * 1000;

  // Running level of loud blocks for the ASR gain; null until speech was heard (no gain on silence or noise only).
  let speechDb: number | null = null;
  const createDetachedUtterance = (segId: number | null = null): UtteranceToken => ({
    id: nextUtteranceId++,
    handled: false,
    speakerChecked: false,
    seenMs: null,
    onsetMs: null,
    partialText: '',
    fast: null,
    segId,
    seg: null,
    dtwWaitUntilMs: null,
  });
  const createUtterance = (segId: number | null = null): UtteranceToken => {
    const token = createDetachedUtterance(segId);
    activeUtterance = token;
    return token;
  };
  const recordHandledSegment = (seg: SegmentedUtterance): void => {
    handledSegments.push({ id: seg.id, onsetMs: seg.onsetMs, endMs: seg.endMs });
    if (handledSegments.length > 8) handledSegments.shift();
  };
  const markHandled = (token: UtteranceToken, claimOpenSegment = true): void => {
    token.handled = true;
    token.fast = null;
    token.dtwWaitUntilMs = null;
    if (activeUtterance === token) activeUtterance = null;
    const idx = pendingSegments.indexOf(token);
    if (idx !== -1) pendingSegments.splice(idx, 1);
    if (token.seg !== null) {
      recordHandledSegment(token.seg);
    } else if (claimOpenSegment) {
      const openId = token.segId ?? segmenter?.openSegmentId() ?? null;
      if (openId !== null) handledOpenSegId = openId;
    }
    o.marker?.(null);
  };
  const speakerGateActive = (): boolean => speakerOnly && speakerProfile !== null;

  const emitAt = (
    shown: string, text: string, onsetMs: number,
    extra: Pick<SpokenCommand, 'unclear' | 'words' | 'gated' | 'matchedBy'> = {},
  ): void => {
    const latchedPosition = positionAt(history, onsetMs - lead);
    o.emit({ text: shown, parse: parseVoiceCommand(text, lang), latchedPosition, onsetMs: onsetMs as MonoMs, ...extra });
  };
  const emitGated = (
    shown: string,
    onsetMs: number,
    reason: 'other-speaker' | 'not-enough-voice',
  ): void => {
    const fallback = reason === 'not-enough-voice'
      ? '(not enough voice)'
      : '(other voice)';
    const label = shown.trim() || fallback;
    o.emit({
      text: label,
      parse: { ok: false, reason: 'unknown', text: label, detail: reason },
      latchedPosition: null,
      onsetMs: onsetMs as MonoMs,
      gated: reason,
    });
  };
  const emitDtw = (command: CoreVoiceCommand, onsetMs: number): void => {
    const phrase = coreCommandPhrase(command, lang);
    emitAt(phrase, phrase, onsetMs, { matchedBy: 'dtw' });
  };

  const checkSpeaker = (seg: SegmentedUtterance | null): 'ok' | 'other-speaker' | 'not-enough-voice' => {
    if (!speakerOnly || speakerProfile === null) return 'ok';
    if (seg === null || seg.voicedMfccs.length < 2) return 'not-enough-voice';
    const score = scoreSpeaker(speakerProfile, seg.voicedMfccs, speakerMargin);
    o.onSpeakerScore?.(score);
    return score.accepted ? 'ok' : 'other-speaker';
  };

  /**
   * Learning from use (owner 2026-12-04): when ASR wrote something that is not a command (e.g. "hundred blue") and the
   * taught sound recognised the audio, that exact text is remembered for this session as that command, so the next
   * mishearing acts even when the taught-sound match is weaker. Memory only; cleared when templates change.
   */
  const learnedAliases = new Map<string, CoreVoiceCommand>();
  const aliasKey = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
  const learnAlias = (text: string, command: CoreVoiceCommand): void => {
    const key = aliasKey(text);
    if (key === '' || key === '[unk]' || key.includes('[unk]')) return;
    learnedAliases.set(key, command);
    if (learnedAliases.size > 24) learnedAliases.delete(learnedAliases.keys().next().value as string);
  };

  /** A taught-sound match good enough to recover an utterance ASR did not understand (inside the reject threshold). */
  const matchRecoveryDtw = (seg: SegmentedUtterance | null) => {
    if (templates.length === 0 || seg === null || seg.frameCount > TEACH_MAX_FRAMES || seg.timedOut === true) return null;
    const dtw = matchTaughtWords(seg.activeMfccs, templates);
    return dtw.ok ? dtw : null;
  };

  const matchConfidentDtw = (seg: SegmentedUtterance | null) => {
    if (templates.length === 0 || seg === null || seg.frameCount > TEACH_MAX_FRAMES || seg.timedOut === true) return null;
    const dtw = matchTaughtWords(seg.activeMfccs, templates);
    return dtw.ok && dtw.confidentOverride ? dtw : null;
  };

  const tryFastFire = (token: UtteranceToken): void => {
    if (token.handled || token.fast === null || quietMs < token.fast.quietNeededMs) return;
    // Requirement D: when the speaker gate is on, the fast path waits for the completed segment.
    if (speakerGateActive() && token.seg === null) return;
    const seg = token.seg ?? segmenter?.snapshotOpen() ?? null;
    const onset = token.onsetMs ?? (token.seenMs ?? streamNow()) - PARTIAL_LAG_MS;
    if (speakerGateActive() && !token.speakerChecked) {
      const verdict = checkSpeaker(seg);
      // Owner 2026-12-04: a recognised command must act. Too few voiced frames to verify the speaker is not evidence
      // of another speaker, so only a clear 'other-speaker' verdict blocks it.
      if (verdict === 'other-speaker') {
        token.speakerChecked = true;
        const shown = token.fast.text;
        markHandled(token);
        emitGated(shown, onset, verdict);
        return;
      }
      token.speakerChecked = true;
    }
    // A complete ASR command wins over a similar taught sound. Teaching click must not
    // delay or hijack ordinary commands such as "pencil" or "blue color".
    const text = token.fast.text;
    const unclosed = token.seg === null;
    markHandled(token);
    if (unclosed) {
      handledFast = { text, atStreamMs: streamNow(), speechSeenAfter: false };
    }
    emitAt(text, text, onset);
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
        onSegmentSuppressed(id) {
          if (handledOpenSegId === id) handledOpenSegId = null;
        },
        onSegment(seg) {
          if (!enabled) return;
          if (handledOpenSegId !== null) {
            const matches = seg.id === undefined || seg.id === handledOpenSegId;
            handledOpenSegId = null;
            if (matches) {
              recordHandledSegment(seg);
              handledFast = null;
              return;
            }
          }
          handledFast = null;
          let token: UtteranceToken;
          if (activeUtterance !== null && activeUtterance.seg === null
            && (activeUtterance.segId === null || seg.id === undefined || activeUtterance.segId === seg.id)) {
            token = activeUtterance;
            activeUtterance = null;
          } else {
            token = createDetachedUtterance(seg.id ?? null);
          }
          token.seg = seg;
          token.segId = seg.id ?? token.segId;

          if (speakerGateActive() && !token.speakerChecked) {
            const verdict = checkSpeaker(seg);
            if (verdict === 'other-speaker') {
              token.speakerChecked = true;
              const label = token.partialText;
              markHandled(token);
              emitGated(label, seg.onsetMs, verdict);
              return;
            }
            if (verdict === 'ok') {
              token.speakerChecked = true;
            } else {
              // Unvoiced/brief sounds without a recognised command are ignored silently; keep token pending
              // (without DTW timeout) so an ASR result that recognised a command can still fail closed.
              pendingSegments.push(token);
              if (pendingSegments.length > 8) pendingSegments.shift();
              if (token.fast !== null) tryFastFire(token);
              return;
            }
          }
          // Requirement B: DTW acts only on empty/[unk]/unparsable ASR final, or if no ASR final arrives within 1200 ms.
          if (templates.length > 0 && seg.frameCount <= TEACH_MAX_FRAMES && seg.timedOut !== true) {
            token.dtwWaitUntilMs = seg.endMs + DTW_ASR_WAIT_MS;
          }
          pendingSegments.push(token);
          if (pendingSegments.length > 8) pendingSegments.shift();
          if (token.fast !== null) {
            tryFastFire(token);
          }
        },
      });
    }
    return segmenter;
  };

  o.engine.onResult((r) => {
    if (!enabled || streamStartMs === null) return;
    const hasWords = r.words.length > 0;
    const first = r.words[0];
    const wordOnset = streamStartMs + (first ? first.start * 1000 : (fedSamples / o.sampleRate) * 1000);

    // 1. Suppress trailing final results for a segment already handled (gated, fast-fired, or DTW-resolved).
    const handledIdx = handledSegments.findIndex((h) => (
      hasWords
        ? wordOnset >= h.onsetMs - 250 && wordOnset <= h.endMs
        : wordOnset >= h.onsetMs - 250 && wordOnset <= h.endMs + 250
    ));
    if (handledIdx !== -1 && (hasWords || pendingSegments.length === 0)) {
      handledSegments.splice(handledIdx, 1);
      handledFast = null;
      o.marker?.(null);
      return;
    }

    // 2. Suppress trailing final result for a fast-fired unclosed partial hypothesis.
    if (handledFast !== null) {
      const fastText = handledFast.text;
      const sameUtterance = !handledFast.speechSeenAfter
        && (wordOnset <= handledFast.atStreamMs + 250 || streamNow() === handledFast.atStreamMs);
      const rText = gateWords(r, minConf).trim();
      handledFast = null;
      if (sameUtterance && (rText === fastText || rText === '' || rText === '[unk]')) {
        o.marker?.(null);
        return;
      }
    }

    // 3. Pair with the matching closed segment, or fall back to the active open utterance.
    let token: UtteranceToken | null = null;
    if (pendingSegments.length > 0) {
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < pendingSegments.length; i++) {
        const s = pendingSegments[i]!.seg!;
        const maxEnd = hasWords ? s.endMs + 50 : s.endMs + DTW_ASR_WAIT_MS;
        if (wordOnset >= s.onsetMs - 250 && wordOnset <= maxEnd) {
          const dist = Math.abs(wordOnset - s.onsetMs);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        }
      }
      if (bestIdx !== -1) {
        token = pendingSegments[bestIdx]!;
        pendingSegments.splice(bestIdx, 1);
      }
    }
    if (token === null && activeUtterance !== null) {
      token = activeUtterance;
      activeUtterance = null;
    }

    const openSnap = token === null || token.seg === null ? (segmenter?.snapshotOpen() ?? null) : null;
    const seg = token?.seg ?? openSnap;
    const openSegPending = (token === null || token.seg === null) && openSnap !== null;
    const resolvedToken = token ?? createDetachedUtterance(openSnap?.id ?? null);

    const finishHandled = (claimOpenSegment: boolean): void => {
      markHandled(resolvedToken, claimOpenSegment);
    };

    const onset = resolvedToken.onsetMs !== null ? Math.min(resolvedToken.onsetMs, wordOnset) : wordOnset;
    const text = gateWords(r, minConf).trim();
    const words = r.words.map((w) => ({ word: w.word, conf: Math.round(w.conf * 100) / 100 }));
    const unclear = r.words.some((w) => w.conf < minConf);
    const asrParse = text !== '' && text !== '[unk]' ? parseVoiceCommand(text, lang) : null;

    if (speakerGateActive() && !resolvedToken.speakerChecked) {
      const verdict = checkSpeaker(seg);
      if (verdict === 'other-speaker') {
        resolvedToken.speakerChecked = true;
        finishHandled(true);
        emitGated(r.text, onset, verdict);
        return;
      }
      if (verdict === 'ok') {
        resolvedToken.speakerChecked = true;
      } else if ((asrParse !== null && asrParse.ok) || matchRecoveryDtw(seg) !== null) {
        // 'not-enough-voice' with a recognised command or a taught sound (e.g. a click): act on it (owner 2026-12-04),
        // the speaker cannot be checked.
        resolvedToken.speakerChecked = true;
      } else {
        // 'not-enough-voice' and nothing recognised: ignore silently.
        finishHandled(true);
        return;
      }
    }

    const dtw = matchConfidentDtw(seg);

    if (text === '' || text === '[unk]') {
      const recoveredEmpty = dtw ?? matchRecoveryDtw(seg);
      if (recoveredEmpty !== null) {
        finishHandled(true);
        emitDtw(recoveredEmpty.command, seg?.onsetMs ?? onset);
        return;
      }
      if (dtw !== null) {
        finishHandled(true);
        emitDtw(dtw.command, seg?.onsetMs ?? onset);
        return;
      }
      // Everything was low-confidence: still report it so the card can say "nghe không rõ".
      if (unclear && r.text.trim() !== '') {
        finishHandled(true);
        emitAt(r.text, '[unk]', streamStartMs + (r.words[0]?.start ?? 0) * 1000, { unclear, words });
        return;
      }
      finishHandled(token !== null || openSegPending);
      return;
    }

    if (asrParse === null || !asrParse.ok) {
      const recovered = dtw ?? matchRecoveryDtw(seg);
      if (recovered !== null) {
        learnAlias(text, recovered.command);
        finishHandled(true);
        emitDtw(recovered.command, seg?.onsetMs ?? onset);
        return;
      }
      const alias = learnedAliases.get(aliasKey(text));
      if (alias !== undefined) {
        finishHandled(true);
        emitDtw(alias, seg?.onsetMs ?? onset);
        return;
      }
      finishHandled(true);
      emitAt(r.text, text, onset, { unclear, words });
      return;
    }

    finishHandled(true);
    emitAt(r.text, text, onset, { unclear, words, matchedBy: 'asr' });
  });
  o.engine.onPartial?.((t) => {
    if (!enabled) return;
    o.partial?.(t);
    const text = t.trim();
    if (text === '') return;
    if (handledFast !== null) {
      if (!handledFast.speechSeenAfter && text === handledFast.text) return;
      handledFast = null;
    }
    for (const p of pendingSegments) p.fast = null;
    const openId = segmenter?.openSegmentId() ?? null;
    if (activeUtterance !== null && activeUtterance.segId !== null && openId !== null && activeUtterance.segId !== openId) {
      activeUtterance = null;
    }
    const token = activeUtterance ?? createUtterance(openId);
    token.partialText = text;
    if (token.seenMs === null) {
      token.seenMs = streamNow();
      token.onsetMs = soundOnsetMs !== null && soundOnsetMs <= token.seenMs
        && token.seenMs - soundOnsetMs <= MAX_ONSET_AGE_MS
        ? soundOnsetMs : token.seenMs - PARTIAL_LAG_MS;
      soundOnsetMs = null; // consumed: the next utterance needs its own onset
      o.marker?.(positionAt(history, token.onsetMs - lead));
    }
    // Partials carry no confidence: one containing unrecognised speech waits for the gated final result (agy #7).
    if (!text.split(/\s+/).includes('[unk]') && fastEligible(text, lang)) {
      const words = text.split(/\s+/).length;
      token.fast = { text, quietNeededMs: words === 1 ? FAST_QUIET_MS : FULL_QUIET_MS };
    } else {
      token.fast = null;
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
      if (!quiet && handledFast !== null) handledFast.speechSeenAfter = true;
      // Energy onset: the first loud block after enough quiet marks where this utterance's sound began.
      if (!quiet && quietMs >= ONSET_QUIET_MS) soundOnsetMs = streamNow() - blockMs;
      quietMs = quiet ? quietMs + blockMs : 0;

      const nowMs = streamNow();
      for (let i = pendingSegments.length - 1; i >= 0; i--) {
        const tok = pendingSegments[i]!;
        if (tok.seg !== null && nowMs - tok.seg.endMs > historyMs) {
          pendingSegments.splice(i, 1);
          continue;
        }
        if (!tok.handled && tok.dtwWaitUntilMs !== null && nowMs >= tok.dtwWaitUntilMs) {
          tok.dtwWaitUntilMs = null;
          const dtw = matchConfidentDtw(tok.seg);
          if (dtw !== null && tok.seg !== null) {
            const onsetMs = tok.seg.onsetMs;
            markHandled(tok);
            emitDtw(dtw.command, onsetMs);
          }
          continue;
        }
        if (!tok.handled && tok.fast !== null) {
          tryFastFire(tok);
        }
      }

      if (activeUtterance !== null && !activeUtterance.handled && activeUtterance.fast !== null) {
        tryFastFire(activeUtterance);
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
      activeUtterance = null;
      pendingSegments = [];
      handledOpenSegId = null;
      handledSegments = [];
      handledFast = null;
      soundOnsetMs = null;
      quietMs = 0;
      floorDb = FLOOR_START_DB;
      speechDb = null;
      segmenter?.reset();
      if (on) o.engine.reset();
    },
    setVoiceConfig(cfg) {
      if (cfg.templates !== undefined) { templates = cfg.templates; learnedAliases.clear(); }
      if (cfg.speakerProfile !== undefined) speakerProfile = cfg.speakerProfile;
      if (cfg.speakerOnly !== undefined) speakerOnly = cfg.speakerOnly;
      if (cfg.speakerMargin !== undefined && Number.isFinite(cfg.speakerMargin) && cfg.speakerMargin > 0) {
        speakerMargin = cfg.speakerMargin;
      }
    },
    get enabled() { return enabled; },
    dispose() { enabled = false; o.engine.dispose(); },
  };
}
