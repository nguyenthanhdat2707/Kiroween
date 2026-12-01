// Test task v3-T5 [test]: words-card pure functions (apps/web/src/ui/wordsCard.ts).
// Validates: v3 decided behaviour (PR #13): describeIntent for every shape with and without sizes, colour, undo and
// confirm ("xong — chốt hình"); outcomeOf maps parse results to the card's cls and text. No DOM is used.
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import { describe, expect, it } from 'vitest';
import { describeIntent, outcomeOf } from '../../src/ui/wordsCard.ts';
import type { WordsHeard } from '../../src/ui/wordsCard.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const cm = (value: number) => ({ value, unit: 'cm' as const });

const heard = (text: string, extra: Partial<WordsHeard> = {}): WordsHeard => ({
  text, parse: parseVoiceCommand(text), ...extra,
});

describe('wordsCard: describeIntent (v3 decided behaviour)', () => {
  it('square with a side says the side; without one it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'square', side: cm(4) })).toBe('hình vuông cạnh 4 cm');
    expect(describeIntent({ kind: 'shape', shape: 'square' })).toBe('hình vuông (chọn điểm thứ hai)');
  });

  it('circle with a radius says the radius; without one it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'circle', radius: cm(2) })).toBe('hình tròn bán kính 2 cm');
    expect(describeIntent({ kind: 'shape', shape: 'circle' })).toBe('hình tròn (chọn điểm thứ hai)');
  });

  it('rect with width and height says both; without them it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'rect', width: cm(4), height: cm(2) }))
      .toBe('hình chữ nhật 4 cm × 2 cm');
    expect(describeIntent({ kind: 'shape', shape: 'rect' })).toBe('hình chữ nhật (chọn điểm thứ hai)');
  });

  it('line with a length says the length; without one it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'line', length: cm(5) })).toBe('đường thẳng 5 cm');
    expect(describeIntent({ kind: 'shape', shape: 'line' })).toBe('đường thẳng (chọn điểm thứ hai)');
  });

  it('colour names are spoken in Vietnamese', () => {
    expect(describeIntent({ kind: 'colour', colour: 'red' })).toBe('đổi màu đỏ');
    expect(describeIntent({ kind: 'colour', colour: 'pink' })).toBe('đổi màu hồng');
  });

  it('undo says "hoàn tác"', () => {
    expect(describeIntent({ kind: 'undo' })).toBe('hoàn tác');
  });

  it('confirm says "xong — chốt hình"', () => {
    expect(describeIntent({ kind: 'confirm' })).toBe('xong — chốt hình');
  });

  // Debate v4 decision 4: stroke width, freehand brush and eye check.
  // Validates: debate v5 (ui/wordsCard.ts describeIntent): four width intents with their pixel size, plus rest / resume
  it('debate v5: the four widths say name and pixel size', () => {
    expect(describeIntent({ kind: 'width-thin' })).toBe('nét mảnh (3 px)');
    expect(describeIntent({ kind: 'width-medium' })).toBe('nét vừa (8 px)');
    expect(describeIntent({ kind: 'width-thick' })).toBe('nét đậm (16 px)');
    expect(describeIntent({ kind: 'width-extra' })).toBe('nét rất đậm (32 px)');
  });

  it('debate v5: rest says "tạm nghỉ" and resume says "tiếp tục"', () => {
    expect(describeIntent({ kind: 'rest' })).toBe('tạm nghỉ');
    expect(describeIntent({ kind: 'resume' })).toBe('tiếp tục');
  });

  // Validates: owner request 2026-12-01 (describeIntent texts for the guide switch)
  it('owner 2026-12-01: guide-on says "bật hướng dẫn" and guide-off says "tắt hướng dẫn"', () => {
    expect(describeIntent({ kind: 'guide-on' })).toBe('bật hướng dẫn');
    expect(describeIntent({ kind: 'guide-off' })).toBe('tắt hướng dẫn');
  });

  it('owner 2026-12-01: the heard phrases parse and show their description as an ok outcome', () => {
    expect(outcomeOf(heard('bật hướng dẫn'))).toEqual({ text: 'bật hướng dẫn', cls: 'ok' });
    expect(outcomeOf(heard('tắt hướng dẫn'))).toEqual({ text: 'tắt hướng dẫn', cls: 'ok' });
  });

  it('freehand says "vẽ tự do (hạ bút)" and eye-check says "kiểm tra mắt"', () => {
    expect(describeIntent({ kind: 'freehand' })).toBe('vẽ tự do (hạ bút)');
    expect(describeIntent({ kind: 'eye-check' })).toBe('kiểm tra mắt');
  });
});

describe('wordsCard: outcomeOf', () => {
  it('a parsed command with no outcome is cls ok and shows its description', () => {
    expect(outcomeOf(heard('hoàn tác'))).toEqual({ text: 'hoàn tác', cls: 'ok' });
  });

  it('a parsed command with an info outcome appends the outcome text and stays ok', () => {
    expect(outcomeOf(heard('hoàn tác', { outcome: { text: 'đã làm', tone: 'info' } })))
      .toEqual({ text: 'hoàn tác — đã làm', cls: 'ok' });
  });

  it('an unknown utterance is cls skip with the "bỏ qua" text', () => {
    expect(outcomeOf(heard('hôm nay trời đẹp'))).toEqual({ text: 'Không phải lệnh — bỏ qua', cls: 'skip' });
  });

  it('a rectangle missing its height is cls bad with "Thiếu chiều cao"', () => {
    expect(outcomeOf(heard('hình chữ nhật rộng bốn'))).toEqual({ text: 'Thiếu chiều cao', cls: 'bad' });
  });

  it('a bad outcome tone overrides a successful parse', () => {
    expect(outcomeOf(heard('hình vuông bốn phân', { outcome: { text: 'kích thước không hợp lệ', tone: 'bad' } })))
      .toEqual({ text: 'kích thước không hợp lệ', cls: 'bad' });
  });

  // Debate v4 decision 4: unclear (some words dropped for low confidence) and no command parsed → "nghe không rõ".
  it('an unclear unknown utterance is cls skip and starts with "Nghe không rõ"', () => {
    const o = outcomeOf(heard('hôm nay trời đẹp', { unclear: true }));
    expect(o.cls).toBe('skip');
    expect(o.text.startsWith('Nghe không rõ')).toBe(true);
  });

  it('an unclear refused "[unk]" is cls skip and starts with "Nghe không rõ"', () => {
    const o = outcomeOf(heard('[unk]', { parse: parseVoiceCommand('[unk]'), unclear: true }));
    expect(o.cls).toBe('skip');
    expect(o.text.startsWith('Nghe không rõ')).toBe(true);
  });

  // Debate v4 decision 4: mixed results keep the command description; "unclear" only changes refusals.
  it('an unclear result that still parsed shows the command, not "Nghe không rõ"', () => {
    expect(outcomeOf(heard('hoàn tác', { unclear: true }))).toEqual({ text: 'hoàn tác', cls: 'ok' });
  });
});
