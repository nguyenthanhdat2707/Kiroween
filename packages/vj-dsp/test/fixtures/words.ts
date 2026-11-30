// Deterministic word-like signal generator for the sound-enrollment tests (docs/spec-debate/DESIGN-sound-enrollment.md).
// A "word" is a sequence of phoneme targets (formant centres, bandwidths, gain). Formant centres glide linearly between
// the mid-points of neighbouring targets, so "chon" is consonant -> vowel -> nasal and not one averaged blob.
// Every take is a pure function of (word, seed): speaker pitch, speed, formant offsets and a little noise come from a
// seeded PRNG. No file or network access; used by dtw/enrollment/templateMatcher tests only.

import { CONSTANTS, computeSpectrumFeatures } from '../../src/index.ts';
import type { Mfcc12 } from '../../src/index.ts';

export const SR = 16000;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Formant = readonly [centreHz: number, bandwidthHz: number];
export interface Phone {
  readonly ms: number;
  readonly formants: readonly Formant[];
  /** Relative loudness of this phone. */
  readonly gain: number;
}
export interface Word {
  readonly text: string;
  readonly phones: readonly Phone[];
}

/** "chọn": affricate-like onset (low F1, high F2) -> open-mid back vowel -> nasal murmur. */
export const CHON: Word = {
  text: 'chọn',
  phones: [
    { ms: 90, formants: [[320, 70], [2300, 200], [3000, 250]], gain: 0.55 },
    { ms: 200, formants: [[560, 80], [900, 100], [2500, 200]], gain: 1 },
    { ms: 140, formants: [[250, 50], [1700, 250], [2600, 250]], gain: 0.45 },
  ],
};

/** "khóa": velar onset -> o -> a (open vowel at the end). */
export const KHOA: Word = {
  text: 'khóa',
  phones: [
    { ms: 80, formants: [[450, 80], [1500, 200], [2500, 250]], gain: 0.6 },
    { ms: 150, formants: [[450, 70], [800, 90], [2500, 200]], gain: 1 },
    { ms: 200, formants: [[800, 100], [1300, 120], [2600, 200]], gain: 1 },
  ],
};

/** "lim": lateral onset -> high front vowel -> bilabial nasal. Starts and ends unlike CHON and KHOA. */
export const LIM: Word = {
  text: 'lim',
  phones: [
    { ms: 80, formants: [[360, 70], [1000, 120], [2400, 250]], gain: 0.6 },
    { ms: 220, formants: [[270, 60], [2290, 150], [3010, 250]], gain: 1 },
    { ms: 130, formants: [[250, 50], [1100, 200], [2200, 250]], gain: 0.4 },
  ],
};

/** A word that differs from CHON only in the speaker's seed: used where two commands must sound identical. */
export const CHON_TWIN: Word = { ...CHON, text: 'chọn (twin)' };

const WORD_FORMANT_SCALE = 0.03; // per-take formant offset, +/-3 %
const WORD_SPEED_RANGE = 0.1; // per-take duration scale, +/-10 %

function phoneAt(word: Word, scale: number, tMs: number): { formants: readonly Formant[]; gain: number } {
  // Targets sit at phone mid-points; between two mid-points the formants interpolate linearly.
  const mids: number[] = [];
  let t = 0;
  for (const p of word.phones) {
    mids.push(t + (p.ms * scale) / 2);
    t += p.ms * scale;
  }
  if (tMs <= mids[0]) return word.phones[0];
  const last = word.phones.length - 1;
  if (tMs >= mids[last]) return word.phones[last];
  let i = 0;
  while (tMs > mids[i + 1]) i++;
  const w = (tMs - mids[i]) / (mids[i + 1] - mids[i]);
  const a = word.phones[i];
  const b = word.phones[i + 1];
  const count = Math.min(a.formants.length, b.formants.length);
  const formants: Formant[] = [];
  for (let k = 0; k < count; k++) {
    formants.push([a.formants[k][0] + w * (b.formants[k][0] - a.formants[k][0]), a.formants[k][1] + w * (b.formants[k][1] - a.formants[k][1])]);
  }
  return { formants, gain: a.gain + w * (b.gain - a.gain) };
}

export interface SpeakOptions {
  /** Pre-/post-silence in ms so the signal looks like a recorded take. Default 0 (burst only). */
  readonly padMs?: number;
  /** Uniform white-noise amplitude. Default 0.001 (about -65 dBFS rms). */
  readonly noiseAmp?: number;
  /** Fixed formant scale (e.g. a different vocal tract) applied on top of the seeded variation. */
  readonly tractScale?: number;
}

/** One utterance of `word`. Deterministic for a given (word, seed, options). */
export function speak(word: Word, seed: number, options: SpeakOptions = {}): Float32Array {
  const rand = mulberry32(seed);
  const f0 = 105 + 40 * rand();
  const speed = 1 + WORD_SPEED_RANGE * (2 * rand() - 1);
  const offsets = word.phones[0].formants.map(() => 1 + WORD_FORMANT_SCALE * (2 * rand() - 1));
  const tract = options.tractScale ?? 1;
  const pad = Math.round(((options.padMs ?? 0) * SR) / 1000);
  const total = word.phones.reduce((s, p) => s + p.ms, 0) * speed;
  const n = Math.round((total * SR) / 1000);
  const out = new Float32Array(pad + n + pad);
  const noise = options.noiseAmp ?? 0.001;
  for (let i = 0; i < out.length; i++) out[i] = noise * (rand() * 2 - 1);

  const fade = Math.round(0.015 * SR);
  const phase = new Float64Array(Math.floor(4000 / f0) + 2);
  const block = 80; // update the spectral envelope every 5 ms
  const amps = new Float64Array(phase.length);
  for (let k = 0; k < n; k++) {
    if (k % block === 0) {
      const tMs = (k * 1000) / SR;
      const { formants, gain } = phoneAt(word, speed, tMs);
      let norm = 0;
      for (let h = 1; h < phase.length; h++) {
        let a = 0.02;
        formants.forEach(([fc, bw], j) => {
          const centre = fc * offsets[Math.min(j, offsets.length - 1)] * tract;
          a += Math.exp(-0.5 * ((h * f0 - centre) / bw) ** 2);
        });
        amps[h] = a;
        norm += a;
      }
      for (let h = 1; h < phase.length; h++) amps[h] = (amps[h] / norm) * 0.3 * gain;
    }
    let s = 0;
    for (let h = 1; h < phase.length; h++) {
      if (h * f0 >= 4000) break;
      phase[h] += (2 * Math.PI * h * f0) / SR;
      if (phase[h] > 2 * Math.PI) phase[h] -= 2 * Math.PI;
      s += amps[h] * Math.sin(phase[h]);
    }
    out[pad + k] += Math.min(1, k / fade, (n - k) / fade) * s;
  }
  return out;
}

/** Band-limited noise burst ("shh"): not voiced, not a vowel, not any of the words. */
export function shh(seed: number, ms = 350): Float32Array {
  const rand = mulberry32(seed);
  const n = Math.round((ms * SR) / 1000);
  const out = new Float32Array(n);
  let lp1 = 0;
  let lp2 = 0;
  for (let k = 0; k < n; k++) {
    const x = rand() * 2 - 1;
    lp1 += 0.85 * (x - lp1); // light low-pass
    lp2 += 0.05 * (lp1 - lp2);
    out[k] = 0.25 * (lp1 - lp2) * Math.min(1, k / 200, (n - k) / 200);
  }
  return out;
}

/** Rising tone sweep 300 Hz -> 3 kHz: a pure whistle with no formant structure. */
export function sweep(seed: number, ms = 350): Float32Array {
  const rand = mulberry32(seed);
  const n = Math.round((ms * SR) / 1000);
  const out = new Float32Array(n);
  const start = 300 + 50 * rand();
  let phase = 0;
  for (let k = 0; k < n; k++) {
    phase += (2 * Math.PI * (start + ((3000 - start) * k) / n)) / SR;
    out[k] = 0.3 * Math.sin(phase) * Math.min(1, k / 200, (n - k) / 200);
  }
  return out;
}

/**
 * MFCC c1..c12 sequence of a signal (the feature the enrollment, DTW and matcher modules consume). Same framing and
 * pre-emphasis as the streaming framer, without the per-frame voicing analysis (YIN), which makes it about 10x faster.
 */
export function mfccs(pcm: Float32Array): readonly Mfcc12[] {
  const { FRAME_LENGTH, HOP_LENGTH, PRE_EMPHASIS } = CONSTANTS.dsp;
  const emphasized = new Float32Array(pcm.length);
  let previous = 0;
  for (let i = 0; i < pcm.length; i++) {
    emphasized[i] = pcm[i] - PRE_EMPHASIS * previous;
    previous = pcm[i];
  }
  const frames: Mfcc12[] = [];
  for (let start = 0; start + FRAME_LENGTH <= pcm.length; start += HOP_LENGTH) {
    frames.push(computeSpectrumFeatures(emphasized.slice(start, start + FRAME_LENGTH)).mfcc);
  }
  return frames;
}

const takeCache = new Map<string, readonly Mfcc12[]>();
/** Memoised MFCC take of `word` for `seed` (property tests revisit the same seeds). */
export function wordMfccs(word: Word, seed: number): readonly Mfcc12[] {
  const key = `${word.text}#${seed}`;
  let take = takeCache.get(key);
  if (take === undefined) {
    take = mfccs(speak(word, seed));
    takeCache.set(key, take);
  }
  return take;
}

/** `count` takes of `word` with seeds baseSeed, baseSeed+1, ... (different simulated utterances of the same word). */
export function takesOf(word: Word, count: number, baseSeed: number): readonly (readonly Mfcc12[])[] {
  return Array.from({ length: count }, (_, i) => wordMfccs(word, baseSeed + i));
}

/** Add a constant to every cepstral coefficient: a stand-in for a different microphone or room (channel offset). */
export function withChannelOffset(frames: readonly Mfcc12[], offset: number): readonly Mfcc12[] {
  return frames.map((f) => f.map((v, i) => v + offset * (1 + 0.1 * i)) as unknown as Mfcc12);
}
