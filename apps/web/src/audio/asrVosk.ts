// Vosk adapter for Words mode (interaction v3 §2.2). vosk-browser (Apache-2.0) and the Vietnamese model are
// self-hosted under /vendor/vosk/ like MediaPipe (ADR-013): the script runs Kaldi in a Web Worker; the model is
// fetched from our own origin only. Audio never leaves the browser.
import type { VoiceLanguage } from '../model/voiceIntent.ts';
import type { AsrEngine, AsrResult } from './spoken.ts';

/** The subset of the vosk-browser UMD global we use (dist/model.d.ts, v0.0.8). */
interface VoskRecognizer {
  on(event: 'result' | 'partialresult', listener: (m: VoskMessage) => void): void;
  setWords(words: boolean): void;
  acceptWaveformFloat(buffer: Float32Array, sampleRate: number): void;
  remove(): void;
}
interface VoskModel {
  readonly KaldiRecognizer: new (sampleRate: number, grammar?: string) => VoskRecognizer;
  terminate(): void;
}
type VoskMessage = Readonly<{
  result: Readonly<{ text?: string; partial?: string; result?: readonly Readonly<{ word: string; start: number; end: number; conf: number }>[] }>;
}>;
interface VoskGlobal { createModel(modelUrl: string, logLevel?: number): Promise<VoskModel> }

export const VOSK_SCRIPT_URL = '/vendor/vosk/vosk.js';
export const VOSK_MODEL_URL = '/vendor/vosk/vosk-model-small-vn-0.4.tgz'; // .tgz, not .tar.gz: static servers add Content-Encoding to .gz;
export const VOSK_MODEL_URL_EN = '/vendor/vosk/vosk-model-small-en-us-0.15.tgz';

export function voskModelUrl(lang: VoiceLanguage): string {
  return lang === 'en' ? VOSK_MODEL_URL_EN : VOSK_MODEL_URL;
}

function loadScript(doc: Document, src: string): Promise<VoskGlobal> {
  const existing = (doc.defaultView as unknown as { Vosk?: VoskGlobal } | null)?.Vosk;
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve, reject) => {
    const s = doc.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => {
      const g = (doc.defaultView as unknown as { Vosk?: VoskGlobal } | null)?.Vosk;
      if (g) resolve(g); else reject(new Error('vosk-global-missing'));
    };
    s.onerror = () => reject(new Error('vosk-script-failed'));
    doc.head.append(s);
  });
}

export interface VoskOptions {
  readonly scriptUrl?: string;
  readonly lang?: VoiceLanguage;
}

/**
 * Loads the model (~32 MB, cached by the browser after the first load) and returns an engine restricted to
 * `vocabulary` plus `[unk]`: out-of-grammar speech decodes to `[unk]`, which the parser ignores.
 */
export async function createVoskEngine(
  doc: Document, vocabulary: readonly string[], sampleRate: number, modelUrl = VOSK_MODEL_URL, options?: VoskOptions,
): Promise<AsrEngine> {
  const Vosk = await loadScript(doc, options?.scriptUrl ?? VOSK_SCRIPT_URL);
  const model = await Vosk.createModel(modelUrl, -1);
  // Words missing from the small model lexicons (Vosk warns and drops them); kept in the parser for typed/digit input.
  const isEn = options?.lang !== undefined ? options.lang === 'en' : modelUrl === VOSK_MODEL_URL_EN;
  const OOV = isEn
    ? new Set(['px', 'cm', 'mm', 'centimetre', 'centimetres', 'millimetre', 'millimetres', 'recentre'])
    : new Set(['px', 'cm', 'mm', 'pixel', 'milimet', 'centimet', 'xentimet', 'x']);
  const grammar = JSON.stringify([...vocabulary.filter((w) => !w.split(' ').some((x) => OOV.has(x))), '[unk]']);
  const resultListeners: ((r: AsrResult) => void)[] = [];
  const partialListeners: ((t: string) => void)[] = [];
  let rec: VoskRecognizer;
  const make = (): VoskRecognizer => {
    const r = new model.KaldiRecognizer(sampleRate, grammar);
    r.setWords(true);
    r.on('result', (m) => {
      const text = m.result.text ?? '';
      if (text === '') return;
      const words = (m.result.result ?? []).map((w) => ({ word: w.word, start: w.start, end: w.end, conf: w.conf }));
      for (const l of resultListeners) l({ text, words });
    });
    r.on('partialresult', (m) => { for (const l of partialListeners) l(m.result.partial ?? ''); });
    return r;
  };
  rec = make();
  return {
    feed(pcm, rate) { rec.acceptWaveformFloat(pcm, rate); },
    onResult(l) { resultListeners.push(l); },
    onPartial(l) { partialListeners.push(l); },
    reset() { rec.remove(); rec = make(); },
    dispose() { rec.remove(); model.terminate(); },
  };
}
