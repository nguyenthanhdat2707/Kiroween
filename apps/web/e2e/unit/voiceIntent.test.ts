// Test task v3-T1 [test]: spoken command parser (apps/web/src/core/voiceIntent.ts).
// Validates: INTERACTION-V3-DEBATE.md §2.4 (command grammar, closed vocabulary) and §2.5 (units, number words).
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { VOICE_GRAMMAR, VOICE_VOCABULARY, normaliseText, parseVoiceCommand } from '../../src/core/voiceIntent.ts';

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

  // v3 decided behaviour (PR #13): "xong" finishes a pending two-point shape, same as "chốt".
  it('"xong" parses to confirm', () => {
    expect(parseVoiceCommand('xong')).toMatchObject({ ok: true, intent: { kind: 'confirm' } });
  });

  it('"xong" is in the closed VOICE_VOCABULARY', () => {
    expect(VOICE_VOCABULARY).toContain('xong');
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
    // Validates: INTERACTION-V3-DEBATE §2.5 (hundreds with rưỡi, bare hundreds, mươi, linh).
    ['một trăm rưỡi', 150], ['một trăm hai', 120], ['một trăm hai mươi', 120], ['một trăm linh hai', 102],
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

  // Validates: INTERACTION-V3-DEBATE §2.3 (anti-chatter: colours need "màu"; bare colour words are unknown).
  it('"xanh" alone is unknown (a bare colour word needs "màu")', () => {
    expect(parseVoiceCommand('xanh')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  // v8 (VOICE-COVERAGE.md, PROPOSAL-fill-tool.md): bare "xanh" after "màu" is xanh dương (blue); "xanh lá" stays green.
  it('"màu xanh" parses to colour blue (v8: xanh dương)', () => {
    expect(parseVoiceCommand('màu xanh')).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'blue' } });
  });

  it('"màu xanh lá" parses to colour green (v8)', () => {
    expect(parseVoiceCommand('màu xanh lá')).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'green' } });
  });

  // Validates: INTERACTION-V3-DEBATE §2.3 (a colour word before a shape is not a valid utterance).
  it('a colour and a shape in one utterance is unknown (silent), not ambiguous', () => {
    expect(parseVoiceCommand('đỏ hình vuông')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  it('a bare "đỏ" without "màu" is unknown', () => {
    expect(parseVoiceCommand('đỏ')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  // Validates: INTERACTION-V3-DEBATE §2.3, proposal-v3 R22.8 (colours without a preset are refused).
  it.each([['màu trắng'], ['màu nâu'], ['màu xám']])('"%s" (no preset colour) is unknown', (text) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: false, reason: 'unknown' });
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

describe('voiceIntent: anti-chatter rules (INTERACTION-V3-DEBATE §2.3)', () => {
  // Validates: §2.3 shape heads are full phrases only.
  it.each([['vuông bốn phân'], ['tròn'], ['đường'], ['vuông']])('bare head "%s" is not a command (unknown)', (text) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: false, reason: 'unknown' });
  });

  it('"vòng tròn bán kính hai xăng ti mét" is a circle with radius 2 cm', () => {
    expect(parseVoiceCommand('vòng tròn bán kính hai xăng ti mét')).toMatchObject({
      ok: true, intent: { kind: 'shape', shape: 'circle', radius: cm(2) },
    });
  });

  it('"đoạn thẳng" is a line', () => {
    expect(parseVoiceCommand('đoạn thẳng')).toMatchObject({ ok: true, intent: { kind: 'shape', shape: 'line' } });
  });

  // Validates: §2.3 removed commands are not in the vocabulary any more.
  it.each([['thôi'], ['bỏ'], ['đặt'], ['chấm'], ['trở lại']])('removed command "%s" is unknown', (text) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: false, reason: 'unknown' });
  });

  // Validates: §2.3 tokens before the command: only [unk], vẽ, cho, tôi, một, cái, hãy, chọn, đổi, sang.
  it('allowed lead-in words before a command are accepted ("vẽ", "cho tôi", "hãy")', () => {
    expect(parseVoiceCommand('vẽ hình vuông bốn phân')).toMatchObject({ ok: true, intent: { shape: 'square', side: cm(4) } });
    expect(parseVoiceCommand('cho tôi hình tròn')).toMatchObject({ ok: true, intent: { shape: 'circle' } });
    expect(parseVoiceCommand('hãy hoàn tác')).toMatchObject({ ok: true, intent: { kind: 'undo' } });
  });

  it('an unlisted word before the command is unknown ("đỏ hình vuông" and "xyz hình vuông bốn phân")', () => {
    expect(parseVoiceCommand('đỏ hình vuông')).toMatchObject({ ok: false, reason: 'unknown' });
    expect(parseVoiceCommand('hôm nay hình vuông bốn phân')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  // Validates: §2.3 several command words in one utterance are refused silently.
  it('several command words in one utterance are unknown, not ambiguous', () => {
    expect(parseVoiceCommand('màu đỏ hoàn tác')).toMatchObject({ ok: false, reason: 'unknown' });
    expect(parseVoiceCommand('hình tròn hình vuông bốn phân')).toMatchObject({ ok: false, reason: 'unknown' });
  });

  // Validates: §2.3 trailing courtesy words are allowed.
  it('trailing "nhé", "ạ", "đi" are allowed', () => {
    expect(parseVoiceCommand('hình vuông bốn phân nhé')).toMatchObject({ ok: true, intent: { shape: 'square', side: cm(4) } });
    expect(parseVoiceCommand('hoàn tác ạ')).toMatchObject({ ok: true, intent: { kind: 'undo' } });
    expect(parseVoiceCommand('hình vuông bốn phân đi')).toMatchObject({ ok: true, intent: { shape: 'square', side: cm(4) } });
  });

  // Validates: §2.3 a rectangle with two widths is refused as ambiguous.
  it('"hình chữ nhật rộng bốn rộng sáu" is ambiguous', () => {
    expect(parseVoiceCommand('hình chữ nhật rộng bốn rộng sáu')).toMatchObject({ ok: false, reason: 'ambiguous' });
  });

  // Validates: §2.3 "hình vuông bốn phân nhé" parses like the bare command.
  it('"hình vuông bốn phân nhé" parses to a 4 cm square', () => {
    expect(parseVoiceCommand('hình vuông bốn phân nhé')).toMatchObject({ ok: true, intent: { side: cm(4) } });
  });
});

// Debate v4 decision 5: the v4 command words, and the grammar that the ASR is restricted to.
describe('voiceIntent: v4 command words (debate v4 decision 5)', () => {
  // Validates: docs/spec-debate/v4 decision 5 (width, freehand and eye-check synonyms).
  it.each([
    ['nét to', 'width-thick'], ['nét dày', 'width-thick'],
    ['nét nhỏ', 'width-thin'], ['nét mảnh', 'width-thin'],
    ['vẽ tự do', 'freehand'], ['bút vẽ', 'freehand'],
    ['kiểm tra mắt', 'eye-check'],
  ])('"%s" parses to %s', (text, kind) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: true, intent: { kind } });
  });

  // Validates: docs/spec-debate/v4 decision 5 (the ASR grammar lists whole multi-word commands).
  it('VOICE_GRAMMAR contains "hình vuông" and "màu đỏ" as whole entries', () => {
    expect(VOICE_GRAMMAR).toContain('hình vuông');
    expect(VOICE_GRAMMAR).toContain('màu đỏ');
  });

  // Validates: docs/spec-debate/v4 decision 5 (every word the parser may need is reachable from the grammar).
  it('every VOICE_VOCABULARY word appears in some VOICE_GRAMMAR entry', () => {
    const grammarWords = new Set(VOICE_GRAMMAR.flatMap((entry) => entry.split(' ')));
    for (const w of VOICE_VOCABULARY) expect(grammarWords.has(w), `missing "${w}"`).toBe(true);
  });
});

// On-screen guide (owner 2026-12-01): two phrases handled by the shell, not the session.
describe('voiceIntent: on-screen guide phrases (v5-T5)', () => {
  // Validates: owner request 2026-12-01 ("bật hướng dẫn" -> guide-on, "tắt hướng dẫn" -> guide-off)
  it.each([
    ['bật hướng dẫn', 'guide-on'], ['tắt hướng dẫn', 'guide-off'],
    ['Bật hướng dẫn', 'guide-on'], ['  tắt   hướng dẫn  ', 'guide-off'],
    ['bật hướng dẫn nhé', 'guide-on'], ['hãy tắt hướng dẫn đi', 'guide-off'],
  ])('"%s" parses to %s', (text, kind) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: true, intent: { kind } });
  });

  it('the two phrases are whole entries of VOICE_GRAMMAR and every word is in VOICE_VOCABULARY', () => {
    for (const phrase of ['bật hướng dẫn', 'tắt hướng dẫn']) {
      expect(VOICE_GRAMMAR).toContain(phrase);
      for (const w of phrase.split(' ')) expect(VOICE_VOCABULARY, w).toContain(w);
    }
  });

  it('a lone "hướng dẫn" or "bật" is refused (anti-chatter: only the two-word commands switch the guide)', () => {
    for (const text of ['hướng dẫn', 'bật', 'tắt']) {
      const r = parseVoiceCommand(text);
      const kind = r.ok ? r.intent.kind : null;
      expect(kind, text).not.toBe('guide-on');
      expect(kind, text).not.toBe('guide-off');
    }
  });

  it('the opposite phrases do not collide with each other (property over filler words, seed 42)', () => {
    const fillers = fc.constantFrom('', 'nhé', 'đi', 'ạ');
    fc.assert(fc.property(fillers, (tail) => {
      const on = parseVoiceCommand(`bật hướng dẫn ${tail}`.trim());
      const off = parseVoiceCommand(`tắt hướng dẫn ${tail}`.trim());
      expect(on).toMatchObject({ ok: true, intent: { kind: 'guide-on' } });
      expect(off).toMatchObject({ ok: true, intent: { kind: 'guide-off' } });
    }), SEED);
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
