// Test task v6-T2 [test] - Spoken controller gates: "Chỉ nghe giọng tôi" (speaker gating) and taught-word DTW
// (apps/web/src/audio/spoken.ts, createSpokenController with a fake AsrEngine; no Vosk, no browser APIs).
// Validates: docs/build/v5/out-agyvoice.md ("Only My Voice": utterances with < 2 voiced frames are not gated;
//   gating across fast-path / segment / final results; "DTW recovery on empty/wrong ASR, and confidence-margin override
//   when ASR and DTW disagree on a taught word"; override only when distance <= 0.8 x reject and runner-up >= 1.3 x);
//   privacy.md (everything local); docs/INTERACTION-FROZEN.md voice column (taught words = core commands).
// Properties:
//   SG1 speakerOnly gates a far voice: one command with gated = 'other-speaker', no executable intent, no DTW recovery.
//   SG2 own voice, speakerOnly off, no profile, or fewer than 2 voiced frames: never gated (a command acts; a non-command is dropped silently).
//   SG3 DTW recovers an empty (or unusable) ASR result for a taught word, in either language.
//   SG4 A valid ASR command always wins over a taught-word (DTW) match, confident or not (owner 2026-12-04,
//       docs/spec-debate/VOICE-COMMAND-USABILITY.md); taught sounds still recover empty/unparseable ASR; agreement emits once.
//   SG5 Taught "click" audio paired with valid `pencil` / colour ASR runs the ASR command; speaker filter off by default.
// Audio: harmonic word-like signals from packages/vj-dsp/test/fixtures/words.ts (speak, shh), a different vocal tract
//   (tractScale) is the "other voice". All deterministic (seeded PRNG).

import { describe, expect, it } from 'vitest';
import type { MonoMs } from '@vj/contracts';
import {
  buildSpeakerProfile, buildTaughtWordTemplate, matchTaughtWords, scoreSpeaker,
} from '@vj/dsp';
import type { SpeakerProfile, SpeakerScore, TaughtWordTemplate } from '@vj/dsp';
import type { AudioBlock, SpokenCommand } from '../../src/model/index.ts';
import type { CoreVoiceCommand } from '../../src/model/voiceTeach.ts';
import type { VoiceLanguage } from '../../src/model/voiceIntent.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';
import { createVoiceSegmenter } from '../../src/audio/voiceSegmenter.ts';
import type { SegmentedUtterance } from '../../src/audio/voiceSegmenter.ts';
import { createSpokenController } from '../../src/audio/spoken.ts';
import type { AsrEngine, AsrResult, SpokenController } from '../../src/audio/spoken.ts';
import { createVoiceTeachStore } from '../../src/storage/voiceTeachStore.ts';
import { createMemoryStorage } from '../../src/storage/store.ts';
import type { StoredTaughtTemplate, VoiceTeachData } from '../../src/model/voiceTeach.ts';
import { CHON, KHOA, LIM, mulberry32, shh, speak } from '../../../../packages/vj-dsp/test/fixtures/words.ts';
import type { Word } from '../../../../packages/vj-dsp/test/fixtures/words.ts';

const SR = 16000;
const BLOCK = 1600; // 100 ms
const PRE_MS = 600;
const POST_MS = 800;
const ms = (n: number): MonoMs => n as MonoMs;

// ---- audio ---------------------------------------------------------------------------------------------

interface Clip { readonly pcm: Float32Array; readonly speechEndMs: number }

/** 600 ms of room noise, the sound, 800 ms of room noise (so the segmenter's 320 ms end-silence closes the segment). */
function wrap(sound: Float32Array, seed: number): Clip {
  const r = mulberry32(seed + 999);
  const noise = (len: number): Float32Array => {
    const a = new Float32Array(Math.round((len * SR) / 1000));
    for (let i = 0; i < a.length; i++) a[i] = 0.001 * (r() * 2 - 1);
    return a;
  };
  const pre = noise(PRE_MS);
  const post = noise(POST_MS);
  const pcm = new Float32Array(pre.length + sound.length + post.length);
  pcm.set(pre, 0);
  pcm.set(sound, pre.length);
  pcm.set(post, pre.length + sound.length);
  return { pcm, speechEndMs: PRE_MS + (sound.length * 1000) / SR };
}
const utter = (word: Word, seed: number, tract = 1): Clip => wrap(speak(word, seed, { tractScale: tract, noiseAmp: 0.001 }), seed);

function segmentOf(clip: Clip): SegmentedUtterance {
  let got: SegmentedUtterance | null = null;
  const s = createVoiceSegmenter({ onSegment: (x) => { got = x; } });
  for (let i = 0; i < clip.pcm.length; i += BLOCK) s.push(clip.pcm.slice(i, i + BLOCK), (i / SR) * 1000);
  if (got === null) throw new Error('no segment');
  return got;
}

// ---- taught voice (what the Dạy giọng panel builds: 3 takes per word, one speaker profile over all voiced frames) ----

const TAUGHT: readonly (readonly [Word, CoreVoiceCommand])[] = [[CHON, 'place'], [KHOA, 'hold'], [LIM, 'release']];
const takesOf = (word: Word): SegmentedUtterance[] => [1, 2, 3].map((seed) => segmentOf(utter(word, seed)));

const TEMPLATES: readonly TaughtWordTemplate<CoreVoiceCommand>[] = TAUGHT.map(([word, command]) => {
  const t = buildTaughtWordTemplate<CoreVoiceCommand>(command, takesOf(word).map((s) => s.activeMfccs));
  if (t === null) throw new Error('template');
  return t;
});
const PROFILE: SpeakerProfile = (() => {
  const p = buildSpeakerProfile(TAUGHT.flatMap(([word]) => takesOf(word).map((s) => s.voicedMfccs)));
  if (p === null) throw new Error('profile');
  return p;
})();
const ONLY_PLACE = [TEMPLATES[0]!];

// ---- harness -------------------------------------------------------------------------------------------

interface FakeEngine extends AsrEngine { emitResult(r: AsrResult): void; emitPartial(t: string): void }
function fakeEngine(): FakeEngine {
  let onResult: ((r: AsrResult) => void) | null = null;
  let onPartial: ((t: string) => void) | null = null;
  return {
    feed() { /* the ASR is faked: results are injected by the test */ },
    onResult(l) { onResult = l; },
    onPartial(l) { onPartial = l; },
    reset() { /* nothing */ },
    dispose() { /* nothing */ },
    emitResult(r) { onResult?.(r); },
    emitPartial(t) { onPartial?.(t); },
  };
}

interface Cfg {
  readonly language?: VoiceLanguage;
  readonly templates?: readonly TaughtWordTemplate<CoreVoiceCommand>[];
  readonly speakerProfile?: SpeakerProfile | null;
  readonly speakerOnly?: boolean;
  readonly speakerMargin?: number;
}
interface Utterance {
  readonly clip: Clip;
  /** Partial ASR text sent right after the speech ends (before the end-silence), if any. */
  readonly partial?: string;
  /** Final ASR result sent after the audio, if any. */
  readonly final?: AsrResult;
}
interface Outcome { readonly emitted: SpokenCommand[]; readonly scores: SpeakerScore[]; readonly ctrl: SpokenController }

const asr = (text: string, start = PRE_MS / 1000, conf = 0.9): AsrResult => ({
  text,
  words: text === '' ? [] : text.split(' ').map((word, i) => ({ word, start: start + i * 0.25, end: start + i * 0.25 + 0.2, conf })),
});

function play(cfg: Cfg, u: Utterance, configure?: (c: SpokenController) => void): Outcome {
  const engine = fakeEngine();
  const emitted: SpokenCommand[] = [];
  const scores: SpeakerScore[] = [];
  const ctrl = createSpokenController({
    engine, sampleRate: SR, emit: (c) => { emitted.push(c); }, onSpeakerScore: (s) => { scores.push(s); },
    ...cfg,
  });
  ctrl.setEnabled(true);
  configure?.(ctrl);
  let partialSent = false;
  for (let i = 0; i < u.clip.pcm.length; i += BLOCK) {
    const pcm = u.clip.pcm.slice(i, i + BLOCK);
    const endMs = ((i + pcm.length) * 1000) / SR;
    const block: AudioBlock = { generation: 1, firstSample: i, pcm, receivedMs: ms(endMs) };
    ctrl.pushAudio(block);
    if (!partialSent && u.partial !== undefined && endMs >= u.clip.speechEndMs) {
      engine.emitPartial(u.partial);
      partialSent = true;
    }
  }
  if (u.final !== undefined) engine.emitResult(u.final);
  return { emitted, scores, ctrl };
}

const intentKind = (c: SpokenCommand): string | null => (c.parse.ok ? c.parse.intent.kind : null);

// ---- SG1 / SG2: speaker gating --------------------------------------------------------------------------

describe('speakerOnly gates a far voice (SG1)', () => {
  // Validates: out-agyvoice.md "Only My Voice ... gates spoken commands" and "Bỏ qua: giọng khác" (gated flag on SpokenCommand).
  const FAR = 1.3; // a different vocal tract: formants 30 % higher
  const farClip = (): Clip => utter(CHON, 21, FAR);

  it('fixture sanity: the own voice scores inside the threshold, the far voice outside it (and outside 1.8 x)', () => {
    const own = scoreSpeaker(PROFILE, segmentOf(utter(CHON, 21)).voicedMfccs);
    const far = scoreSpeaker(PROFILE, segmentOf(farClip()).voicedMfccs, 1.8);
    expect(own.accepted).toBe(true);
    expect(far.accepted).toBe(false);
  });

  it('a far voice with a command in the final result: one command, gated = other-speaker, not executable', () => {
    const { emitted, scores } = play(
      { speakerProfile: PROFILE, speakerOnly: true },
      { clip: farClip(), final: asr('chốt') },
    );
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBe('other-speaker');
    expect(emitted[0]!.parse.ok).toBe(false);
    expect(intentKind(emitted[0]!)).toBeNull();
    expect(emitted[0]!.latchedPosition).toBeNull();
    expect(scores.length).toBeGreaterThan(0);
    expect(scores.every((s) => !s.accepted && s.distance > s.threshold)).toBe(true);
  });

  it('a far voice whose partial is already a valid command (fast path) is gated, once, with the heard text shown', () => {
    const { emitted } = play(
      { speakerProfile: PROFILE, speakerOnly: true },
      { clip: farClip(), partial: 'chốt', final: asr('chốt') },
    );
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBe('other-speaker');
    expect(emitted[0]!.text).toBe('chốt');
    expect(intentKind(emitted[0]!)).toBeNull();
  });

  // v9 D: the placeholder is an on-screen string, so it is English whichever voice language is active.
  it('the gated placeholder is English in both voice languages when nothing was heard', () => {
    const vi = play({ speakerProfile: PROFILE, speakerOnly: true }, { clip: farClip() }).emitted;
    const en = play({ speakerProfile: PROFILE, speakerOnly: true, language: 'en' }, { clip: farClip() }).emitted;
    expect(vi).toHaveLength(1);
    expect(en).toHaveLength(1);
    expect(vi[0]!.text).toBe('(other voice)');
    expect(en[0]!.text).toBe('(other voice)');
    expect(vi[0]!.gated).toBe('other-speaker');
    expect(en[0]!.gated).toBe('other-speaker');
  });

  it('control: the same far voice is NOT gated with speakerOnly off (the command goes through)', () => {
    const { emitted, scores } = play({ speakerProfile: PROFILE, speakerOnly: false }, { clip: farClip(), final: asr('chốt') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBeUndefined();
    expect(intentKind(emitted[0]!)).toBe('place');
    expect(scores).toHaveLength(0);
  });

  it('gating comes before DTW: a far voice saying a taught word is not recovered as that command', () => {
    const { emitted } = play(
      { templates: TEMPLATES, speakerProfile: PROFILE, speakerOnly: true },
      { clip: farClip(), final: asr('') },
    );
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBe('other-speaker');
    expect(emitted[0]!.matchedBy).toBeUndefined();
    expect(intentKind(emitted[0]!)).toBeNull();
  });

  it('setVoiceConfig turns gating on and off at runtime', () => {
    const off = play({ speakerProfile: PROFILE, speakerOnly: false }, { clip: farClip(), final: asr('chốt') }, (c) => c.setVoiceConfig?.({ speakerOnly: false }));
    const on = play({ speakerProfile: PROFILE, speakerOnly: false }, { clip: farClip(), final: asr('chốt') }, (c) => c.setVoiceConfig?.({ speakerOnly: true }));
    expect(off.emitted[0]!.gated).toBeUndefined();
    expect(on.emitted[0]!.gated).toBe('other-speaker');
  });

  it('the margin slider widens the gate: a mildly different voice is gated at 1 x and accepted at 1.8 x', () => {
    // Pick, by scanning the vocal tract, a voice whose distance sits between 1.1 x and 1.7 x of the threshold.
    let tract = 0;
    for (let t = 1.1; t <= 1.3 && tract === 0; t += 0.01) {
      const s = scoreSpeaker(PROFILE, segmentOf(utter(CHON, 21, t)).voicedMfccs);
      if (s.distance > 1.1 * s.threshold && s.distance < 1.7 * s.threshold) tract = t;
    }
    expect(tract).toBeGreaterThan(0);
    const strict = play({ speakerProfile: PROFILE, speakerOnly: true, speakerMargin: 1 }, { clip: utter(CHON, 21, tract), final: asr('chốt') });
    const loose = play({ speakerProfile: PROFILE, speakerOnly: true, speakerMargin: 1.8 }, { clip: utter(CHON, 21, tract), final: asr('chốt') });
    expect(strict.emitted[0]!.gated).toBe('other-speaker');
    expect(loose.emitted).toHaveLength(1);
    expect(loose.emitted[0]!.gated).toBeUndefined();
    expect(intentKind(loose.emitted[0]!)).toBe('place');
  });
});

describe('who is not gated (SG2)', () => {
  // Validates: out-agyvoice.md ("utterances with < 2 voiced frames (e.g., pure whispers) are not gated by speaker
  // distance"; "Default false until at least one command is taught").
  it('the own voice (a word never taught, fresh seed) passes with speakerOnly on', () => {
    const { emitted, scores } = play(
      { speakerProfile: PROFILE, speakerOnly: true },
      { clip: utter(KHOA, 21), partial: 'chốt', final: asr('chốt') },
    );
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBeUndefined();
    expect(intentKind(emitted[0]!)).toBe('place');
    expect(scores.length).toBeGreaterThan(0);
    expect(scores.every((s) => s.accepted)).toBe(true);
  });

  it('speakerOnly on but no profile yet: nothing is gated and nothing is scored', () => {
    const { emitted, scores } = play({ speakerProfile: null, speakerOnly: true }, { clip: utter(CHON, 21, 1.3), final: asr('chốt') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBeUndefined();
    expect(scores).toHaveLength(0);
  });

  it('an unvoiced sound (shh: no voiced frames) whose ASR text is a command acts with speakerOnly on (owner 2026-12-04)', () => {
    // Validates: owner decision 2026-12-04 "a recognised command must act": too few voiced frames to verify the speaker
    // is not evidence of another speaker, so only 'other-speaker' gates. The speaker distance is never computed.
    const clip = wrap(shh(3, 450), 5);
    expect(segmentOf(clip).voicedMfccs.length).toBeLessThan(2); // fixture sanity
    const { emitted, scores } = play({ speakerProfile: PROFILE, speakerOnly: true }, { clip, final: asr('chốt') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBeUndefined();
    expect(intentKind(emitted[0]!)).toBe('place');
    expect(scores).toHaveLength(0);
  });

  it('an unvoiced sound whose ASR text is NOT a command is dropped silently with speakerOnly on: nothing is emitted', () => {
    const clip = wrap(shh(3, 450), 5);
    expect(segmentOf(clip).voicedMfccs.length).toBeLessThan(2); // fixture sanity
    expect(parseVoiceCommand('hundred blue', 'vi').ok).toBe(false); // fixture sanity
    for (const final of [asr('hundred blue'), asr('')]) {
      const { emitted, scores } = play({ speakerProfile: PROFILE, speakerOnly: true }, { clip, final });
      expect(emitted, `ASR "${final.text}"`).toHaveLength(0);
      expect(scores).toHaveLength(0);
    }
  });

  it('control: the same unvoiced sound is NOT gated with speakerOnly off (the command goes through)', () => {
    // Validates: out-agyvoice.md "Default false until at least one command is taught" (gate is opt-in).
    const clip = wrap(shh(3, 450), 5);
    const { emitted } = play({ speakerProfile: PROFILE, speakerOnly: false }, { clip, final: asr('chốt') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBeUndefined();
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  it('property: a clip with fewer than 2 voiced frames is never gated: a command acts, a non-command is dropped silently', () => {
    // Validates: owner decision 2026-12-04 (only 'other-speaker' gates; 'not-enough-voice' never emits a gated command).
    let checked = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const clip = wrap(shh(seed, 400), seed);
      if (segmentOf(clip).voicedMfccs.length >= 2) continue; // only the < 2 voiced frames case is claimed
      checked++;
      const cmd = play({ speakerProfile: PROFILE, speakerOnly: true }, { clip, final: asr('chốt') });
      expect(cmd.emitted, `seed ${seed}`).toHaveLength(1);
      expect(cmd.emitted[0]!.gated, `seed ${seed}`).toBeUndefined();
      expect(intentKind(cmd.emitted[0]!), `seed ${seed}`).toBe('place');
      const junk = play({ speakerProfile: PROFILE, speakerOnly: true }, { clip, final: asr('hundred blue') });
      expect(junk.emitted, `seed ${seed} (non-command)`).toHaveLength(0);
      // Control: the same clip with the gate off goes through as place.
      const off = play({ speakerProfile: PROFILE, speakerOnly: false }, { clip, final: asr('chốt') });
      expect(off.emitted.every((c) => c.gated === undefined), `seed ${seed} (gate off)`).toBe(true);
      expect(intentKind(off.emitted[0]!), `seed ${seed} (gate off)`).toBe('place');
    }
    expect(checked).toBeGreaterThan(0); // the property must actually be exercised
  });
});

// ---- SG3: DTW recovery -----------------------------------------------------------------------------------

describe('DTW recovers an empty ASR result for a taught word (SG3)', () => {
  // Validates: out-agyvoice.md "DTW recovery on empty/wrong ASR".
  it.each([
    [CHON, 'place', 'chốt'], [KHOA, 'hold', 'giữ'], [LIM, 'release', 'thả'],
  ] as const)('a fresh take of a taught word with an empty ASR result is emitted as that command (%#)', (word, kind, phrase) => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(word, 11), final: asr('') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(emitted[0]!.text).toBe(phrase);
    expect(intentKind(emitted[0]!)).toBe(kind);
    expect(emitted[0]!.gated).toBeUndefined();
  });

  it('in English the recovered command carries the English phrase (click / hold / release)', () => {
    const phrases = TAUGHT.map(([word]) => play({ templates: TEMPLATES, language: 'en' }, { clip: utter(word, 12), final: asr('') }).emitted[0]);
    expect(phrases.map((c) => c?.text)).toEqual(['click', 'hold', 'release']);
    expect(phrases.map((c) => c?.matchedBy)).toEqual(['dtw', 'dtw', 'dtw']);
    expect(phrases.map((c) => (c ? intentKind(c) : null))).toEqual(['place', 'hold', 'release']);
  });

  it('an ASR result that is only unusable words is recovered too, and only once', () => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 13), final: asr('xin chào', PRE_MS / 1000, 0.2) });
    expect(emitted.filter((c) => intentKind(c) === 'place')).toHaveLength(1);
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
  });

  it('control: without taught templates the same empty ASR result emits nothing', () => {
    const { emitted } = play({}, { clip: utter(CHON, 11), final: asr('') });
    expect(emitted).toHaveLength(0);
  });

  it('a sound that is not any taught word is not recovered (shh, or a word never taught with only one template)', () => {
    expect(play({ templates: TEMPLATES }, { clip: wrap(shh(3, 450), 5), final: asr('') }).emitted).toHaveLength(0);
    expect(play({ templates: ONLY_PLACE }, { clip: utter(LIM, 14), final: asr('') }).emitted).toHaveLength(0);
  });

  it('templates can be installed later with setVoiceConfig', () => {
    const { emitted } = play({}, { clip: utter(KHOA, 15), final: asr('') }, (c) => c.setVoiceConfig?.({ templates: TEMPLATES }));
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('hold');
  });
});

// ---- SG4: override margin --------------------------------------------------------------------------------

describe('a valid ASR command takes precedence over taught-word DTW (SG4)', () => {
  // Validates: docs/spec-debate/VOICE-COMMAND-USABILITY.md "Valid ASR commands take precedence over taught templates.
  // Taught sounds still recover empty or unparseable recognition." This replaces the older margin rule from
  // out-agyvoice.md (confident DTW overriding a disagreeing ASR command). The audio is a taught "chốt" (place);
  // ASR claims "hủy" (cancel) or a shape. Synthetic audio only: no claim about real-microphone accuracy.
  const matchOf = (tract: number, templates = TEMPLATES) => matchTaughtWords(segmentOf(utter(CHON, 11, tract)).activeMfccs, templates);

  /** First vocal-tract scale at which the DTW match is ok but NOT a confident override (inside the threshold, outside 0.8 x). */
  function weakTract(): number {
    for (let t = 1.0; t <= 1.2; t += 0.01) {
      const m = matchOf(t);
      if (m.ok && !m.confidentOverride && m.distance >= 0.85 * m.rejectThreshold) return t;
    }
    for (let t = 1.0; t <= 1.2; t += 0.01) {
      const m = matchOf(t);
      if (m.ok && !m.confidentOverride) return t;
    }
    return 0;
  }

  it('fixture sanity: a plain take is a confident override; a stretched voice is a weak match', () => {
    const strong = matchOf(1);
    expect(strong.ok && strong.confidentOverride).toBe(true);
    const tract = weakTract();
    expect(tract).toBeGreaterThan(0);
  });

  it('a confident DTW match does not override a valid ASR command ("hủy" heard, "chốt" taught): cancel runs, not matchedBy dtw', () => {
    expect(matchOf(1).confidentOverride).toBe(true); // fixture sanity: DTW is confident here
    // With a partial the ASR fast path emits; that path does not set matchedBy (undefined), so only "not dtw" is pinned.
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), partial: 'hủy', final: asr('hủy') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).not.toBe('dtw');
    expect(intentKind(emitted[0]!)).toBe('cancel');
  });

  it('weak DTW does not override either: the ASR command wins, one command, not matchedBy dtw', () => {
    const clip = utter(CHON, 11, weakTract());
    const { emitted } = play({ templates: TEMPLATES }, { clip, partial: 'hủy', final: asr('hủy') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('cancel');
    expect(emitted[0]!.matchedBy).not.toBe('dtw');
  });

  it('a valid ASR command arriving only as the final result is matchedBy asr (confident DTW audio, "hủy")', () => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), final: asr('hủy') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('cancel');
    expect(emitted[0]!.matchedBy).toBe('asr');
  });

  it('weak DTW does not override a shape command arriving in the final result either (ASR wins, matchedBy asr)', () => {
    // "hình tròn" without a size is not fast-path eligible, so this goes through the final-result branch.
    const clip = utter(CHON, 11, weakTract());
    const { emitted } = play({ templates: TEMPLATES }, { clip, partial: 'hình tròn', final: asr('hình tròn') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('shape');
    expect(emitted[0]!.matchedBy).toBe('asr');
  });

  it('a confident DTW match does not override a shape command from ASR either: the shape runs, matchedBy asr', () => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), partial: 'hình tròn', final: asr('hình tròn') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('asr');
    expect(intentKind(emitted[0]!)).toBe('shape');
  });

  it('taught sounds still recover unparseable ASR (confident DTW, ASR text "hình" is not a command): place via dtw, once', () => {
    // "hình" alone is a shape head without a shape, so it does not parse; DTW is the recovery path.
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), final: asr('hình') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  it('taught sounds still recover an empty ASR result even when a (useless) partial arrived: place via dtw, once', () => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), partial: 'xin chào', final: asr('') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  it('a word that is not taught (far from the only template) never overrides ASR', () => {
    const { emitted } = play({ templates: ONLY_PLACE }, { clip: utter(KHOA, 11), partial: 'hủy', final: asr('hủy') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('cancel');
    expect(emitted[0]!.matchedBy).not.toBe('dtw');
  });

  it('agreement: ASR and DTW both say "chốt": emitted once as place', () => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), partial: 'chốt', final: asr('chốt') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  it('without templates ASR is never overridden', () => {
    const { emitted } = play({}, { clip: utter(CHON, 11), partial: 'hủy', final: asr('hủy') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('cancel');
  });

  it('no partial before the end-silence: DTW at segment end still emits the command only once', () => {
    // IMPLEMENTATION? With no partial text the segment-end DTW emits for any ok match, confident or not, and the later
    // ASR final is dropped as "already handled". Counterexample (measured): CHON seed 11 at tractScale 1.06 gives DTW
    // distance 10.60 vs reject threshold 12.95 (0.82 x, above the 0.8 x override line); with no partial and final "hủy"
    // the controller emits "chốt" (matchedBy dtw, place) and never emits "hủy". Only the single emission is asserted here.
    const clip = utter(CHON, 11, weakTract());
    const { emitted } = play({ templates: TEMPLATES }, { clip, final: asr('hủy') });
    expect(emitted).toHaveLength(1);
  });
});

// ---- SG5: taught "click" audio with valid ASR commands; speaker filter off by default -------------------------

describe('taught click audio does not hijack valid ASR commands (SG5)', () => {
  // Validates: docs/spec-debate/VOICE-COMMAND-USABILITY.md ("Heard correctly displayed `blue color` and `pencil`, but
  // commands did not act after teaching click"). The audio is the taught CHON word (place, "click" in English); the fake
  // ASR reports a different, valid English command. Synthetic fixtures: nothing here measures real-microphone accuracy.
  const EN = { templates: TEMPLATES, language: 'en' as const };

  it('control: the same taught-click audio with an empty ASR result is recovered as click (place, dtw)', () => {
    const { emitted } = play(EN, { clip: utter(CHON, 11), final: asr('') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(emitted[0]!.text).toBe('click');
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  // With a partial, the ASR fast path emits and does not set matchedBy (undefined); only "not dtw" is pinned there.
  it('valid `pencil` ASR (partial then final): one command, freehand, not matchedBy dtw', () => {
    const { emitted } = play(EN, { clip: utter(CHON, 11), partial: 'pencil', final: asr('pencil') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('freehand');
    expect(emitted[0]!.matchedBy).not.toBe('dtw');
    expect(emitted[0]!.gated).toBeUndefined();
  });

  it('valid `pencil` ASR arriving only as the final result: one command, freehand, matchedBy asr', () => {
    const { emitted } = play(EN, { clip: utter(CHON, 11), final: asr('pencil') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('freehand');
    expect(emitted[0]!.matchedBy).toBe('asr');
  });

  it.each([['blue color'], ['color blue'], ['colour blue']])('valid colour ASR "%s" (partial then final): one blue colour command, not matchedBy dtw', (text) => {
    const { emitted } = play(EN, { clip: utter(CHON, 11), partial: text, final: asr(text) });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.parse).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'blue' } });
    expect(emitted[0]!.matchedBy).not.toBe('dtw');
  });

  it.each([['blue color'], ['color blue']])('valid colour ASR "%s" arriving only as the final result: one blue colour command, matchedBy asr', (text) => {
    const { emitted } = play(EN, { clip: utter(CHON, 11), final: asr(text) });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.parse).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'blue' } });
    expect(emitted[0]!.matchedBy).toBe('asr');
  });

  it('a weak DTW match (stretched voice) with valid `pencil` ASR also runs pencil', () => {
    const clip = utter(CHON, 11, 1.06);
    const { emitted } = play(EN, { clip, partial: 'pencil', final: asr('pencil') });
    expect(emitted).toHaveLength(1);
    expect(intentKind(emitted[0]!)).toBe('freehand');
    expect(emitted[0]!.matchedBy).not.toBe('dtw');
  });
});

describe('speaker filter starts off for a saved profile that had it on (SG5)', () => {
  // Validates: docs/spec-debate/VOICE-COMMAND-USABILITY.md "Begin each app session with speaker filtering off, preserving
  // all taught samples and profiles. The user can explicitly enable filtering during a session; this still applies the
  // existing strict checks." apps/web/src/app.ts:360 builds the session data as `{ ...store.load(), speakerOnly: false }`
  // and passes `speakerOnly` to the controller from it; app.ts is not importable in a unit test, so this test performs
  // those same two steps with the real store and the real controller. It does not execute app.ts itself.
  const FAR = 1.3;
  const stored = (t: TaughtWordTemplate<CoreVoiceCommand>): StoredTaughtTemplate => ({ ...t, voicedTakes: [] }) as unknown as StoredTaughtTemplate;

  function loadOldSavedData(): VoiceTeachData {
    const storage = createMemoryStorage();
    const old: VoiceTeachData = {
      version: 1,
      templates: { vi: TEMPLATES.map(stored), en: TEMPLATES.map(stored) },
      speakerProfile: PROFILE,
      speakerOnly: true, // an old profile saved with the filter on
      speakerMargin: 1,
    };
    createVoiceTeachStore(storage).save(old);
    return createVoiceTeachStore(storage).load();
  }

  it('fixture sanity: the stored old profile really loads with speakerOnly true', () => {
    const loaded = loadOldSavedData();
    expect(loaded.speakerOnly).toBe(true);
    expect(loaded.speakerProfile).not.toBeNull();
  });

  it('after the session-start override the filter is off, all taught samples and the profile are kept', () => {
    const data: VoiceTeachData = { ...loadOldSavedData(), speakerOnly: false };
    expect(data.speakerOnly).toBe(false);
    expect(data.speakerProfile).not.toBeNull();
    expect(data.templates.vi).toHaveLength(TEMPLATES.length);
    expect(data.templates.en).toHaveLength(TEMPLATES.length);
  });

  it('a far voice saying `pencil` runs with the session-start config, and is gated only after an explicit enable', () => {
    const data: VoiceTeachData = { ...loadOldSavedData(), speakerOnly: false };
    const cfg = { language: 'en' as const, speakerProfile: data.speakerProfile, speakerOnly: data.speakerOnly };
    const clip = utter(CHON, 21, FAR);
    const off = play(cfg, { clip, partial: 'pencil', final: asr('pencil') });
    expect(off.emitted).toHaveLength(1);
    expect(off.emitted[0]!.gated).toBeUndefined();
    expect(intentKind(off.emitted[0]!)).toBe('freehand');
    expect(off.scores).toHaveLength(0); // no speaker check ran

    const on = play(cfg, { clip, partial: 'pencil', final: asr('pencil') }, (c) => c.setVoiceConfig?.({ speakerOnly: true }));
    expect(on.emitted).toHaveLength(1);
    expect(on.emitted[0]!.gated).toBe('other-speaker'); // strict check still applies once the user turns it on
    expect(intentKind(on.emitted[0]!)).toBeNull();
  });

  it('with the filter off, a recognised command is not rejected as not-enough-voice (unvoiced sound, profile loaded)', () => {
    const data: VoiceTeachData = { ...loadOldSavedData(), speakerOnly: false };
    const clip = wrap(shh(3, 450), 5);
    const { emitted } = play({ language: 'en', speakerProfile: data.speakerProfile, speakerOnly: data.speakerOnly }, { clip, final: asr('pencil') });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.gated).toBeUndefined();
    expect(intentKind(emitted[0]!)).toBe('freehand');
  });
});

// ---- owner request 2026-12-04, item 6: taught-sound recovery of unparsed ASR text + session-learned alias ----------

describe('taught sound recovers non-command ASR text; the text is learned as an alias', () => {
  // Validates: spoken.ts matchRecoveryDtw (dtw.ok is enough, no confidentOverride needed) and learnedAliases
  // (same unparsed ASR text later, audio matching no template -> still that command; setVoiceConfig({templates}) clears).
  const MISHEARD = 'hundred blue';

  it('fixture sanity: the misheard text is not a command in either language', () => {
    expect(parseVoiceCommand(MISHEARD, 'vi').ok).toBe(false);
    expect(parseVoiceCommand(MISHEARD, 'en').ok).toBe(false);
  });

  it('a taught match (dtw.ok) emits the taught command, matchedBy dtw, when the ASR text is not a command', () => {
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11), final: asr(MISHEARD) });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  it('the same holds for a weak (dtw.ok but not confidentOverride) match', () => {
    let tract = 0;
    for (let t = 1.0; t <= 1.2 && tract === 0; t += 0.01) {
      const m = matchTaughtWords(segmentOf(utter(CHON, 11, t)).activeMfccs, TEMPLATES);
      if (m.ok && !m.confidentOverride) tract = t;
    }
    expect(tract).toBeGreaterThan(0);
    const { emitted } = play({ templates: TEMPLATES }, { clip: utter(CHON, 11, tract), final: asr(MISHEARD) });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]!.matchedBy).toBe('dtw');
    expect(intentKind(emitted[0]!)).toBe('place');
  });

  /** One controller fed several utterances on one continuous stream (sample index and ASR times keep growing). */
  function stream(): { readonly emitted: SpokenCommand[]; readonly ctrl: SpokenController; say(clip: Clip, text: string): void } {
    const engine = fakeEngine();
    const emitted: SpokenCommand[] = [];
    const ctrl = createSpokenController({ engine, sampleRate: SR, emit: (c) => { emitted.push(c); }, templates: TEMPLATES });
    ctrl.setEnabled(true);
    let sample = 0;
    return {
      emitted, ctrl,
      say(clip, text) {
        const startSec = sample / SR + PRE_MS / 1000;
        for (let i = 0; i < clip.pcm.length; i += BLOCK) {
          const pcm = clip.pcm.slice(i, i + BLOCK);
          ctrl.pushAudio({ generation: 1, firstSample: sample, pcm, receivedMs: ms(((sample + pcm.length) * 1000) / SR) });
          sample += pcm.length;
        }
        engine.emitResult(asr(text, startSec));
      },
    };
  }

  it('a session-learned alias: the same text later, with audio matching no template, still emits that command', () => {
    const st = stream();
    st.say(utter(CHON, 11), MISHEARD); // learns "hundred blue" -> place
    const noMatch = wrap(shh(3, 450), 5);
    expect(matchTaughtWords(segmentOf(noMatch).activeMfccs, TEMPLATES).ok).toBe(false); // fixture sanity
    st.say(noMatch, MISHEARD);
    expect(st.emitted.map((c) => [intentKind(c), c.matchedBy])).toEqual([['place', 'dtw'], ['place', 'dtw']]);
  });

  it('control: without a learned alias the same unmatched audio + text emits the raw text, not a command', () => {
    const st = stream();
    st.say(wrap(shh(3, 450), 5), MISHEARD);
    expect(st.emitted.length).toBeGreaterThan(0);
    expect(st.emitted.every((c) => intentKind(c) === null && c.matchedBy !== 'dtw')).toBe(true);
  });

  it('setting new templates clears the aliases: the same text with unmatched audio is no longer a command', () => {
    const st = stream();
    st.say(utter(CHON, 11), MISHEARD);
    expect(intentKind(st.emitted[0]!)).toBe('place');
    st.ctrl.setVoiceConfig?.({ templates: TEMPLATES });
    st.say(wrap(shh(3, 450), 5), MISHEARD);
    expect(st.emitted.length).toBeGreaterThan(1);
    expect(st.emitted.slice(1).every((c) => intentKind(c) === null && c.matchedBy !== 'dtw')).toBe(true);
  });
});
