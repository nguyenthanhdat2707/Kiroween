// Test task v3-T1 [test]: spoken command parser (apps/web/src/core/voiceIntent.ts).
// Validates: INTERACTION-V3-DEBATE.md §2.4 (command grammar, closed vocabulary) and §2.5 (units, number words).
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { VOICE_VOCABULARY, normaliseText, parseVoiceCommand } from '../../src/core/voiceIntent.ts';

const SEED = { seed: 42 };

/** Spells an integer 1..99 in Vietnamese, following the grammar in §2.4 (mười lăm, hai mươi mốt, hai mươi tư). */
function spellVi(n: number): string {
  const digit = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  if (n < 10) return digit[n]!;
  if (n === 10) return 'mười';
  if (n < 20) {
    const u = n - 10;
    return u === 5 ? 'mười lăm' : `mười ${digit[u]}`;
  }
  const tens = Math.floor(n / 10);
  const u = n % 10;
  if (u === 0) return `${digit[tens]} mươi`;
  if (u === 1) return `${digit[tens]} mươi mốt`;
  if (u === 4) return `${digit[tens]} mươi tư`;
  if (u === 5) return `${digit[tens]} mươi lăm`;
  return `${digit[tens]} mươi ${digit[u]}`;
}

const cm = (value: number) => ({ value, unit: 'cm' });

describe('voiceIntent: owner examples (§2.4)', () => {
  // Validates: §2.4 shapes and §2.5 default unit.
  it('"hình tròn" parses to a circle with no radius (arms the two-point tool)', () => {
    const r = parseVoiceCommand('hình tròn');
    expect(r).toMatchObject({ ok: true, intent: { kind: 'shape', shape: 'circle' } });
    if (r.ok && r.intent.kind === 'shape') expect(r.intent.shape === 'circle' && r.intent.radius).toBeUndefined();
  });

  it('"hình vuông bốn xăng ti mét" parses to a square with side 4 cm', () => {
    expect(parseVoiceCommand('hình vuông bốn xăng ti mét')).toMatchObject({
      ok: true, intent: { kind: 'shape', shape: 'square', side: cm(4) },
    });
  });

  it('"hình tròn bán kính hai xăng ti mét" parses to a circle with radius 2 cm', () => {
    expect(parseVoiceCommand('hình tròn bán kính hai xăng ti mét')).toMatchObject({
      ok: true, intent: { kind: 'shape', shape: 'circle', radius: cm(2) },
    });
  });

  it('"hình chữ nhật rộng bốn xăng ti mét cao hai xăng ti mét" parses to width 4 cm, height 2 cm', () => {
    expect(parseVoiceCommand('hình chữ nhật rộng bốn xăng ti mét cao hai xăng ti mét')).toMatchObject({
      ok: true, intent: { kind: 'shape', shape: 'rect', width: cm(4), height: cm(2) },
    });
  });

  it('"đường thẳng" parses to a line with no length', () => {
    const r = parseVoiceCommand('đường thẳng');
    expect(r).toMatchObject({ ok: true, intent: { kind: 'shape', shape: 'line' } });
  });

  it('"màu đỏ" parses to colour red', () => {
    expect(parseVoiceCommand('màu đỏ')).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'red' } });
  });

  it('"hoàn tác" parses to undo', () => {
    expect(parseVoiceCommand('hoàn tác')).toMatchObject({ ok: true, intent: { kind: 'undo' } });
  });
});

describe('voiceIntent: synonyms and digits (§2.4, §2.5)', () => {
  it('"phân" is a synonym of cm', () => {
    expect(parseVoiceCommand('hình vuông bốn phân')).toMatchObject({
      ok: true, intent: { shape: 'square', side: cm(4) },
    });
  });

  it('"mi li mét" is millimetres', () => {
    expect(parseVoiceCommand('hình vuông bốn mi li mét')).toMatchObject({
      ok: true, intent: { shape: 'square', side: { value: 4, unit: 'mm' } },
    });
  });

  it('"quay lại" is undo', () => {
    expect(parseVoiceCommand('quay lại')).toMatchObject({ ok: true, intent: { kind: 'undo' } });
  });

  it('"huỷ" and "hủy" are both cancel', () => {
    expect(parseVoiceCommand('huỷ')).toMatchObject({ ok: true, intent: { kind: 'cancel' } });
    expect(parseVoiceCommand('hủy')).toMatchObject({ ok: true, intent: { kind: 'cancel' } });
  });

  it('digits glued to the unit ("4cm") split and parse as 4 cm', () => {
    expect(normaliseText('4cm')).toEqual(['4', 'cm']);
    expect(parseVoiceCommand('hình vuông 4cm')).toMatchObject({ ok: true, intent: { shape: 'square', side: cm(4) } });
  });

  it('a number with the unit omitted defaults to cm', () => {
    expect(parseVoiceCommand('hình vuông 4')).toMatchObject({ ok: true, intent: { shape: 'square', side: cm(4) } });
  });

  // The diameter phrase only means something after a circle command: "hình tròn đường kính 3".
  it('"đường kính 3" inside a circle command means radius 1.5 cm', () => {
    expect(parseVoiceCommand('hình tròn đường kính 3')).toMatchObject({
      ok: true, intent: { shape: 'circle', radius: cm(1.5) },
    });
  });
});

describe('voiceIntent: Vietnamese numbers (§2.5)', () => {
  it.each([
    ['mười', 10], ['mười lăm', 15], ['hai mươi mốt', 21], ['hai mươi tư', 24], ['một trăm linh năm', 105],
  ])('"%s" in a square command parses to %d', (words, n) => {
    expect(parseVoiceCommand(`hình vuông ${words} phân`)).toMatchObject({
      ok: true, intent: { shape: 'square', side: cm(n) },
    });
  });

  it('"hai phẩy năm" is 2.5 cm', () => {
    expect(parseVoiceCommand('hình vuông hai phẩy năm phân')).toMatchObject({
      ok: true, intent: { shape: 'square', side: cm(2.5) },
    });
  });

  it('"hai rưỡi" is 2.5 cm', () => {
    expect(parseVoiceCommand('hình vuông hai rưỡi')).toMatchObject({
      ok: true, intent: { shape: 'square', side: cm(2.5) },
    });
  });

  it('"hai phân rưỡi" is 2.5 cm', () => {
    expect(parseVoiceCommand('hình vuông hai phân rưỡi')).toMatchObject({
      ok: true, intent: { shape: 'square', side: cm(2.5) },
    });
  });

  it('property: every integer 1..99 spelt in Vietnamese parses back to itself (seed 42)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 99 }), (n) => {
        const r = parseVoiceCommand(`hình vuông ${spellVi(n)} phân`);
        return r.ok && r.intent.kind === 'shape' && r.intent.shape === 'square' && r.intent.side?.value === n;
      }),
      SEED,
    );
  });
});

describe('voiceIntent: refusals (§2.4)', () => {
  it('empty text is refused as empty', () => {
    expect(parseVoiceCommand('')).toMatchObject({ ok: false, reason: 'empty' });
  });

  it('out-of-vocabulary speech is unknown', () => {
    expect(parseVoiceCommand('hôm nay trời đẹp')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  it('"xanh" alone is ambiguous (xanh lá or xanh dương)', () => {
    expect(parseVoiceCommand('xanh')).toMatchObject({ ok: false, reason: 'ambiguous' });
  });

  it('a colour and a shape in one utterance is ambiguous', () => {
    expect(parseVoiceCommand('đỏ hình vuông')).toMatchObject({ ok: false, reason: 'ambiguous' });
  });

  it('a rectangle with only a width is missing-dimension', () => {
    expect(parseVoiceCommand('hình chữ nhật rộng bốn')).toMatchObject({ ok: false, reason: 'missing-dimension' });
  });

  it('a circle with a radius word but no number is missing-dimension', () => {
    expect(parseVoiceCommand('hình tròn bán kính')).toMatchObject({ ok: false, reason: 'missing-dimension' });
  });

  it('"mươi" with no tens digit is a bad-number', () => {
    expect(parseVoiceCommand('hình vuông mươi')).toMatchObject({ ok: false, reason: 'bad-number' });
  });

  it('leading hesitation ("[unk]" before the command) is tolerated', () => {
    expect(parseVoiceCommand('[unk] hình vuông ba')).toMatchObject({
      ok: true, intent: { shape: 'square', side: cm(3) },
    });
  });

  it('unrecognised speech after the command word is unknown', () => {
    expect(parseVoiceCommand('hình vuông [unk] ba')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  it('a stray number after an argument-free command is unknown', () => {
    expect(parseVoiceCommand('hoàn tác ba')).toMatchObject({ ok: false, reason: 'unknown' });
  });
});

describe('voiceIntent: robustness and vocabulary (§2.4)', () => {
  it('property: parseVoiceCommand never throws on arbitrary strings (seed 42)', () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        expect(() => parseVoiceCommand(text)).not.toThrow();
        return true;
      }),
      SEED,
    );
  });

  // The filter keeps only words that are not in the closed vocabulary, so any phrase match is impossible.
  it('property: strings made only of out-of-vocabulary words return ok=false (seed 42)', () => {
    const vocab = new Set(VOICE_VOCABULARY);
    const outOfVocab = fc.stringMatching(/^[a-z]{1,8}$/).filter((w) => !vocab.has(w));
    fc.assert(
      fc.property(fc.array(outOfVocab, { minLength: 1, maxLength: 6 }), (words) => {
        const r = parseVoiceCommand(words.join(' '));
        return r.ok === false;
      }),
      SEED,
    );
  });

  it('VOICE_VOCABULARY contains every word of the owner examples', () => {
    const owner = [
      'hình tròn', 'hình vuông bốn xăng ti mét', 'hình tròn bán kính hai xăng ti mét',
      'hình chữ nhật rộng bốn xăng ti mét cao hai xăng ti mét', 'đường thẳng', 'màu đỏ', 'hoàn tác',
    ];
    const words = new Set(owner.flatMap((s) => s.split(' ')));
    for (const w of words) expect(VOICE_VOCABULARY).toContain(w);
  });

  it('VOICE_VOCABULARY is sorted and duplicate-free', () => {
    expect([...VOICE_VOCABULARY]).toEqual([...VOICE_VOCABULARY].sort());
    expect(new Set(VOICE_VOCABULARY).size).toBe(VOICE_VOCABULARY.length);
  });
});
