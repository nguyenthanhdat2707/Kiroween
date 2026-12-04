// Test: spoken intent 'send-telegram' (apps/web/src/model/voiceIntent.ts).
// Validates: closed command vocabulary; a stray single word must never trigger a send (privacy/safety: sending is
// an outbound action). Implementation is not edited here.

import { describe, expect, it } from 'vitest';
import { VOICE_VOCABULARY, VOICE_VOCABULARY_EN, parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const kindOf = (text: string, lang: 'en' | 'vi'): string | null => {
  const r = parseVoiceCommand(text, lang);
  return r.ok ? r.intent.kind : null;
};

describe('send-telegram voice intent', () => {
  it.each(['send drawing', 'send picture', 'send to telegram', 'send telegram'])('en "%s" parses to send-telegram', (phrase) => {
    expect(kindOf(phrase, 'en')).toBe('send-telegram');
  });

  it.each(['gửi bản vẽ', 'gửi ảnh', 'gửi hình', 'gửi đi'])('vi "%s" parses to send-telegram', (phrase) => {
    expect(kindOf(phrase, 'vi')).toBe('send-telegram');
  });

  it.each([
    ['send', 'en'],
    ['telegram', 'en'],
    ['gửi', 'vi'],
  ] as const)('single word "%s" (%s) alone does not parse to send-telegram', (word, lang) => {
    expect(kindOf(word, lang)).not.toBe('send-telegram');
  });

  it('neighbouring commands are unchanged: "save image" is export, "save drawing" is set-save', () => {
    expect(kindOf('save image', 'en')).toBe('export');
    expect(kindOf('save drawing', 'en')).toBe('set-save');
  });

  it('ASR vocabularies contain the send words', () => {
    expect(VOICE_VOCABULARY_EN).toContain('send');
    expect(VOICE_VOCABULARY_EN).toContain('telegram');
    expect(VOICE_VOCABULARY).toContain('gửi');
  });
});
