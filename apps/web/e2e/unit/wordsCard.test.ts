// Test task v3-T5 [test]: words-card pure functions (apps/web/src/ui/wordsCard.ts).
// Validates: v3 decided behaviour (PR #13): describeIntent for every shape with and without sizes, colour, undo and
// confirm ("xong — chốt hình"); outcomeOf maps parse results to the card's cls and text. No DOM is used.
// v5-T7 update (frozen interaction, docs/INTERACTION-FROZEN.md; commit 7162930): freehand reads "bút chì (hạ bút)", preset
// shapes / curve / "Hình mẫu" panel descriptions, and the card is titled "Hướng dẫn" with a "Cách dùng" table plus a closed
// "Lệnh nói mẫu" section (checked against a minimal fake Document: the unit config runs in node, no DOM library).
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import { describe, expect, it } from 'vitest';
import { describeIntent, mountWordsCard, outcomeOf } from '../../src/ui/wordsCard.ts';
import type { WordsCardView, WordsHeard } from '../../src/ui/wordsCard.ts';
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

  // Validates: frozen interaction, Tools row: the pencil is "Bút chì" (was "Tự do" / "vẽ tự do")
  it('freehand says "bút chì (hạ bút)" and eye-check says "kiểm tra mắt"', () => {
    expect(describeIntent({ kind: 'freehand' })).toBe('bút chì (hạ bút)');
    expect(describeIntent({ kind: 'eye-check' })).toBe('kiểm tra mắt');
  });

  it('the old "vẽ tự do" wording is gone from every simple intent text', () => {
    const kinds = ['undo', 'redo', 'cancel', 'clear-all', 'confirm', 'place', 'hold', 'release', 'fine-on', 'fine-off',
      'recentre', 'rest', 'resume', 'voice-rest', 'shapes', 'width-thick', 'width-thin', 'width-medium', 'width-extra',
      'freehand', 'eye-check', 'guide-on', 'guide-off'] as const;
    for (const kind of kinds) expect(describeIntent({ kind })).not.toContain('vẽ tự do');
  });

  // Validates: frozen interaction, "Hình mẫu" tool (preset shapes panel)
  it('"hình mẫu" opens the preset-shape panel and a curve needs three points', () => {
    expect(describeIntent({ kind: 'shapes' })).toBe('mở bảng hình mẫu');
    expect(describeIntent({ kind: 'shape', shape: 'curve' })).toBe('đường cong (điểm đầu · điểm cuối · điểm uốn)');
  });

  const NAMES = {
    triangle: 'tam giác', ellipse: 'elip', star: 'ngôi sao', heart: 'trái tim', diamond: 'hình thoi',
    hexagon: 'lục giác', arrow: 'mũi tên', crescent: 'mặt trăng', cloud: 'đám mây', pumpkin: 'bí ngô',
    ghost: 'con ma', apple: 'quả táo', orange: 'quả cam',
  } as const;

  it('every preset shape has its Vietnamese name, with a size, with width and height, or asking for the size', () => {
    for (const [shape, name] of Object.entries(NAMES) as [keyof typeof NAMES, string][]) {
      expect(describeIntent({ kind: 'shape', shape, size: cm(3) })).toBe(`${name} cao 3 cm`);
      expect(describeIntent({ kind: 'shape', shape, width: cm(4), height: cm(2) })).toBe(`${name} rộng 4 cm cao 2 cm`);
      expect(describeIntent({ kind: 'shape', shape })).toBe(`${name} (chọn kích thước)`);
    }
  });

  it('the heard preset-shape phrases parse and show their description as an ok outcome', () => {
    expect(outcomeOf(heard('ngôi sao ba phân'))).toEqual({ text: 'ngôi sao cao 3 cm', cls: 'ok' });
    expect(outcomeOf(heard('trái tim'))).toEqual({ text: 'trái tim (chọn kích thước)', cls: 'ok' });
    expect(outcomeOf(heard('đường cong'))).toEqual({ text: 'đường cong (điểm đầu · điểm cuối · điểm uốn)', cls: 'ok' });
    expect(outcomeOf(heard('hình mẫu'))).toEqual({ text: 'mở bảng hình mẫu', cls: 'ok' });
    expect(outcomeOf(heard('bút chì'))).toEqual({ text: 'bút chì (hạ bút)', cls: 'ok' });
  });
});

describe('wordsCard: mountWordsCard (frozen interaction guide: "Hướng dẫn", "Cách dùng", "Lệnh nói mẫu")', () => {
  // A minimal fake Document: just what mountWordsCard touches (createElement, append, replaceChildren, setAttribute...).
  class FakeEl {
    className = ''; id = ''; textContent = ''; hidden = false; open = false;
    readonly attrs: Record<string, string> = {};
    readonly children: FakeEl[] = [];
    readonly style: Record<string, string> = {};
    constructor(readonly tagName: string) {}
    append(...kids: FakeEl[]): void { this.children.push(...kids); }
    replaceChildren(...kids: FakeEl[]): void { this.children.length = 0; this.children.push(...kids); }
    setAttribute(k: string, v: string): void { this.attrs[k] = v; }
    remove(): void { /* detached */ }
    /** Own text of the element and everything below it. */
    text(): string { return this.textContent + this.children.map((c) => c.text()).join(' '); }
  }
  const fakeDoc = { createElement: (tag: string) => new FakeEl(tag) } as unknown as Document;
  const mount = (): { card: ReturnType<typeof mountWordsCard>; root: FakeEl } => {
    const card = mountWordsCard(fakeDoc);
    return { card, root: card.el as unknown as FakeEl };
  };
  const view = (guide?: boolean): WordsCardView => ({
    done: new Set(), centreProgress: null, blocked: null, pending: null, listening: null, last: null, history: [],
    ...(guide === undefined ? {} : { guide }),
  });

  // Validates: commit 7162930: the card title and aria-label are "Hướng dẫn" (was "Lệnh bằng lời")
  it('the card is titled "Hướng dẫn" (heading and aria-label)', () => {
    const { root } = mount();
    expect(root.id).toBe('gb-words');
    expect(root.attrs['aria-label']).toBe('Hướng dẫn');
    const h2 = root.children.find((c) => c.tagName === 'h2');
    expect(h2?.textContent).toBe('Hướng dẫn');
  });

  it('the first section is the "Cách dùng" table, open, placed right after the title', () => {
    const { root } = mount();
    expect(root.children[0]!.tagName).toBe('h2');
    const help = root.children[1]!;
    expect(help.tagName).toBe('details');
    expect(help.open).toBe(true);
    expect(help.children[0]!.tagName).toBe('summary');
    expect(help.children[0]!.textContent).toBe('Cách dùng');
    const table = help.children[1]!;
    expect(table.tagName).toBe('dl');
    expect(table.className).toBe('gb-wtable');
    expect(table.children.length).toBeGreaterThan(0);
    expect(table.children.length % 2).toBe(0);
    table.children.forEach((c, i) => expect(c.tagName).toBe(i % 2 === 0 ? 'dt' : 'dd'));
  });

  // Validates: docs/INTERACTION-FROZEN.md (v6, owner 2026-12-01): RIGHT eye = Chốt, LEFT eye = Hủy / Hoàn tác, "Giữ con trỏ"
  it('the table teaches the frozen gestures: right eye = click, left eye = Hủy / Hoàn tác, both eyes = lock, dwell fallback, pencil, preset shapes', () => {
    const table = mount().root.children[1]!.children[1]!;
    const rows = new Map<string, string>();
    for (let i = 0; i < table.children.length; i += 2) rows.set(table.children[i]!.textContent, table.children[i + 1]!.textContent);
    expect(rows.get('Chốt')).toContain('mắt PHẢI');
    expect(rows.get('Hủy / Hoàn tác')).toContain('mắt TRÁI');
    expect(rows.get('Giữ con trỏ')).toContain('CẢ HAI mắt');
    expect(rows.has('Khoá con trỏ')).toBe(false);
    expect(rows.get('Không nhắm được 1 mắt')).toContain('Để yên con trỏ');
    expect(rows.get('Bút chì')).toContain('hạ bút');
    expect(rows.has('Hình mẫu')).toBe(true);
    expect(rows.has('Tẩy hình')).toBe(true);
    expect(rows.has('Tẩy nét')).toBe(true);
    expect([...rows.values()].join(' ')).not.toMatch(/nháy|Nháy|Tự do/);
  });

  it('the spoken examples are a second, closed section "Lệnh nói mẫu" at the end of the card', () => {
    const { root } = mount();
    const voice = root.children[root.children.length - 1]!;
    expect(voice.tagName).toBe('details');
    expect(voice.open).toBe(false);
    expect(voice.children[0]!.textContent).toContain('Lệnh nói mẫu');
    expect(voice.text()).toContain('bút chì');
    expect(voice.text()).toContain('hình mẫu');
    expect(voice.text()).not.toMatch(/nháy|Nháy/);
  });

  it('update({guide}) opens and closes only the "Cách dùng" section, not the voice examples', () => {
    const { card, root } = mount();
    const help = root.children[1]!;
    const voice = root.children[root.children.length - 1]!;
    card.update(view(false));
    expect(help.open).toBe(false);
    card.update(view(true));
    expect(help.open).toBe(true);
    expect(voice.open).toBe(false);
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
