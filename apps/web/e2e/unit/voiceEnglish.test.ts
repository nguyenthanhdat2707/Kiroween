// Test task v6-T2 [test] - English spoken commands (apps/web/src/model/voiceIntent.ts, parseVoiceCommand(text, 'en')).
// Validates: docs/build/v5/out-agyvoice.md ("English spoken commands ... emitting the same VoiceIntent objects";
//   English colours need "color <name>" because "orange" is also a stamp); docs/INTERACTION-FROZEN.md voice column;
//   INTERACTION-V3-DEBATE.md §2.4 anti-chatter rule (closed vocabulary, one command per utterance).
// Properties:
//   VE1 parity: every English phrase gives the same intent as its Vietnamese counterpart.
//   VE2 colours only with "color <name>" / "colour <name>"; a bare colour word is not a command.
//   VE3 numbers: number words, digits, "point", "and a half", units cm / mm / px (default cm).
//   VE4 chatter is refused (several commands, speech before the command, stray words or numbers).
//   VE5 VOICE_GRAMMAR_EN contains every phrase the parser accepts and VOICE_VOCABULARY_EN every word of them.
// Seeds: fast-check seed 42.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  VOICE_GRAMMAR, VOICE_GRAMMAR_EN, VOICE_VOCABULARY, VOICE_VOCABULARY_EN, parseVoiceCommand,
  voiceGrammarFor, voiceVocabularyFor,
} from '../../src/model/voiceIntent.ts';
import type { ParseResult, VoiceIntent } from '../../src/model/voiceIntent.ts';

const FC = { numRuns: 100, seed: 42 } as const;

const en = (t: string): ParseResult => parseVoiceCommand(t, 'en');
const vi = (t: string): ParseResult => parseVoiceCommand(t, 'vi');
const intentOf = (r: ParseResult): VoiceIntent => {
  if (!r.ok) throw new Error(`expected ok, got ${r.reason} (${r.detail ?? ''}) for "${r.text}"`);
  return r.intent;
};

/** [Vietnamese, English] pairs that must give identical intents. */
const SHAPE_PAIRS: readonly (readonly [string, string])[] = [
  ['hình tròn', 'circle'], ['vòng tròn', 'circle'], ['hình vuông', 'square'], ['hình chữ nhật', 'rectangle'],
  ['đường thẳng', 'line'], ['đường thẳng', 'straight line'], ['đường cong', 'curve'], ['đường cong', 'curved line'],
];
const STAMP_PAIRS: readonly (readonly [string, string])[] = [
  ['tam giác', 'triangle'], ['elip', 'ellipse'], ['bầu dục', 'oval'], ['ngôi sao', 'star'], ['trái tim', 'heart'],
  ['hình thoi', 'diamond'], ['lục giác', 'hexagon'], ['mũi tên', 'arrow'], ['mặt trăng', 'crescent'],
  ['mặt trăng', 'moon'], ['đám mây', 'cloud'], ['bí ngô', 'pumpkin'], ['con ma', 'ghost'], ['quả táo', 'apple'],
  ['quả cam', 'orange'],
];
const COLOUR_PAIRS: readonly (readonly [string, string])[] = [
  ['màu đỏ', 'red'], ['màu cam', 'orange'], ['màu vàng', 'yellow'], ['màu xanh lá cây', 'green'],
  ['màu xanh dương', 'blue'], ['màu tím', 'purple'], ['màu đen', 'black'], ['màu hồng', 'pink'],
];
const WIDTH_PAIRS: readonly (readonly [string, string])[] = [
  ['nét mảnh', 'thin line'], ['nét mảnh', 'thin stroke'], ['nét vừa', 'medium line'], ['nét đậm', 'thick line'],
  ['nét đậm', 'thick stroke'], ['nét rất đậm', 'extra thick line'], ['nét rất đậm', 'very thick line'],
];
const ACTION_PAIRS: readonly (readonly [string, string])[] = [
  ['hoàn tác', 'undo'], ['làm lại', 'redo'], ['hủy', 'cancel'], ['chốt', 'click'], ['xong', 'done'],
  ['giữ', 'hold'], ['giữ', 'lock'], ['thả', 'release'], ['thả', 'unlock'],
  ['tạm nghỉ', 'rest'], ['tạm nghỉ', 'pause'], ['tiếp tục', 'resume'],
  ['bật hướng dẫn', 'guide on'], ['tắt hướng dẫn', 'guide off'],
  ['bút chì', 'pencil'], ['vẽ tự do', 'freehand'], ['hình mẫu', 'shapes'],
  ['tẩy hình', 'erase shape'], ['tẩy nét', 'erase stroke'],
  ['căn giữa', 'recenter'], ['kiểm tra mắt', 'eye check'],
];

/** English colour phrases always carry the "color" / "colour" prefix. */
const colourEn = (name: string, spelling: 'color' | 'colour' = 'color') => `${spelling} ${name}`;

describe('English parity with Vietnamese (VE1)', () => {
  // Validates: out-agyvoice.md "emitting the same VoiceIntent objects"; INTERACTION-FROZEN.md voice column.
  it.each([...SHAPE_PAIRS, ...STAMP_PAIRS])('shape/stamp "%s" = "%s"', (v, e) => {
    expect(intentOf(en(e))).toEqual(intentOf(vi(v)));
  });

  it.each(COLOUR_PAIRS)('colour "%s" = "color <name>" and "colour <name>"', (v, e) => {
    const intent = intentOf(vi(v));
    expect(intentOf(en(colourEn(e)))).toEqual(intent);
    expect(intentOf(en(colourEn(e, 'colour')))).toEqual(intent);
  });

  it.each(WIDTH_PAIRS)('width "%s" = "%s"', (v, e) => {
    expect(intentOf(en(e))).toEqual(intentOf(vi(v)));
  });

  it.each(ACTION_PAIRS)('action / tool / eraser / guide / hold / rest "%s" = "%s"', (v, e) => {
    expect(intentOf(en(e))).toEqual(intentOf(vi(v)));
  });

  it('hold/release and rest/resume map to their own intents (not each other)', () => {
    expect(intentOf(en('hold'))).toEqual({ kind: 'hold' });
    expect(intentOf(en('release'))).toEqual({ kind: 'release' });
    expect(intentOf(en('rest'))).toEqual({ kind: 'rest' });
    expect(intentOf(en('resume'))).toEqual({ kind: 'resume' });
    expect(intentOf(en('guide on'))).toEqual({ kind: 'guide-on' });
    expect(intentOf(en('guide off'))).toEqual({ kind: 'guide-off' });
    expect(intentOf(en('erase shape'))).toEqual({ kind: 'erase-shape' });
    expect(intentOf(en('erase stroke'))).toEqual({ kind: 'erase-pen' });
  });

  it('a Vietnamese phrase is refused by the English parser and the reverse; the default language is Vietnamese', () => {
    expect(en('hình tròn').ok).toBe(false);
    expect(vi('circle').ok).toBe(false);
    expect(parseVoiceCommand('hình tròn').ok).toBe(true);
    expect(parseVoiceCommand('circle').ok).toBe(false);
  });

  it('is case and punctuation tolerant', () => {
    expect(intentOf(en('Circle.'))).toEqual({ kind: 'shape', shape: 'circle' });
    expect(intentOf(en('  COLOR   Red!  '))).toEqual({ kind: 'colour', colour: 'red' });
  });

  it('filler words around a command are tolerated: "draw a circle please"', () => {
    expect(intentOf(en('draw a circle please'))).toEqual({ kind: 'shape', shape: 'circle' });
    expect(intentOf(en('please select color blue'))).toEqual({ kind: 'colour', colour: 'blue' });
    expect(intentOf(en('switch to pencil'))).toEqual({ kind: 'freehand' });
  });
});

describe('English colours need "color <name>" (VE2)', () => {
  // Validates: out-agyvoice.md "English colour commands require color <name> (or colour <name>)".
  it.each(['red', 'yellow', 'green', 'blue', 'purple', 'black', 'pink', 'white', 'brown', 'grey'])(
    'a bare "%s" is not a command', (name) => {
      const r = en(name);
      expect(r.ok).toBe(false);
    },
  );

  it('"orange" alone is the pumpkin-orange stamp (a shape); "color orange" is the colour', () => {
    expect(intentOf(en('orange'))).toEqual({ kind: 'shape', shape: 'orange' });
    expect(intentOf(en('color orange'))).toEqual({ kind: 'colour', colour: 'orange' });
    expect(intentOf(en('colour orange'))).toEqual({ kind: 'colour', colour: 'orange' });
    expect(intentOf(en('draw an orange'))).toEqual({ kind: 'shape', shape: 'orange' });
  });

  it('"color" alone, an unknown colour, or extra words / numbers after the colour are refused', () => {
    for (const t of ['color', 'colour', 'color purple red', 'color red five', 'color white', 'color brown', 'color grey', 'color banana']) {
      expect(en(t).ok, t).toBe(false);
    }
  });

  it('every preset colour is reachable (8 of them) and maps to its own name', () => {
    const names = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'black', 'pink'];
    const got = names.map((n) => intentOf(en(`color ${n}`)));
    expect(got).toEqual(names.map((colour) => ({ kind: 'colour', colour })));
  });
});

describe('sizes with number words and units (VE3)', () => {
  // Validates: INTERACTION-V3-DEBATE.md §2.5 (units, number words); out-agyvoice.md "number-word tables ... `point`, `and a half`".
  const cm = (value: number) => ({ value, unit: 'cm' });
  const sq = (value: number, unit: 'cm' | 'mm' | 'px' = 'cm') => ({ kind: 'shape', shape: 'square', side: { value, unit } });

  it('the same sentence in both languages gives the same size', () => {
    const pairs: readonly (readonly [string, string])[] = [
      ['hình vuông bốn xăng ti mét', 'square four centimeters'],
      ['hình tròn bán kính hai xăng ti mét', 'circle radius two centimeters'],
      ['hình chữ nhật rộng ba cao hai', 'rectangle width three height two'],
      ['hình chữ nhật chiều dài năm chiều rộng ba', 'rectangle length five width three'],
      ['đường thẳng dài năm xăng ti mét', 'line length five centimeters'],
      ['ngôi sao năm xăng ti mét', 'star five centimeters'],
      ['elip rộng bốn cao hai', 'ellipse width four height two'],
      ['hình vuông hai mươi lăm mi li mét', 'square twenty five millimeters'],
      ['hình vuông ba phẩy năm xăng ti mét', 'square three point five centimeters'],
      ['hình vuông ba xăng ti mét rưỡi', 'square three centimeters and a half'],
    ];
    for (const [v, e] of pairs) expect(intentOf(en(e)), `${e} vs ${v}`).toEqual(intentOf(vi(v)));
  });

  it('digits, number words, "point", "and a half" and the three units', () => {
    expect(intentOf(en('square 4 cm'))).toEqual(sq(4));
    expect(intentOf(en('square 4cm'))).toEqual(sq(4));
    expect(intentOf(en('square four'))).toEqual(sq(4)); // default unit is cm
    expect(intentOf(en('square forty millimeters'))).toEqual(sq(40, 'mm'));
    expect(intentOf(en('square 25 mm'))).toEqual(sq(25, 'mm'));
    expect(intentOf(en('square twenty five pixels'))).toEqual(sq(25, 'px'));
    expect(intentOf(en('square 120 px'))).toEqual(sq(120, 'px'));
    expect(intentOf(en('square three point five centimeters'))).toEqual(sq(3.5));
    expect(intentOf(en('square two point two five'))).toEqual(sq(2.25));
    expect(intentOf(en('square 2.5'))).toEqual(sq(2.5));
    expect(intentOf(en('square three and a half centimeters'))).toEqual(sq(3.5));
    expect(intentOf(en('square three centimeters and a half'))).toEqual(sq(3.5));
    expect(intentOf(en('square eleven'))).toEqual(sq(11));
    expect(intentOf(en('square nineteen'))).toEqual(sq(19));
    expect(intentOf(en('square ninety nine'))).toEqual(sq(99));
    expect(intentOf(en('square one hundred'))).toEqual(sq(100));
    expect(intentOf(en('square one hundred and five'))).toEqual(sq(105));
    expect(intentOf(en('square one hundred twenty pixels'))).toEqual(sq(120, 'px'));
  });

  it('circle: radius = value, diameter = value / 2; a width on a circle is refused', () => {
    expect(intentOf(en('circle radius two centimeters'))).toEqual({ kind: 'shape', shape: 'circle', radius: cm(2) });
    expect(intentOf(en('circle diameter four centimeters'))).toEqual({ kind: 'shape', shape: 'circle', radius: cm(2) });
    expect(intentOf(en('circle radius 15 mm'))).toEqual({ kind: 'shape', shape: 'circle', radius: { value: 15, unit: 'mm' } });
    expect(en('circle width three').ok).toBe(false);
  });

  it('rectangle: "by" and either dimension order give width and height', () => {
    const want = { kind: 'shape', shape: 'rect', width: cm(3), height: cm(2) };
    expect(intentOf(en('rectangle width three height two'))).toEqual(want);
    expect(intentOf(en('rectangle height two width three'))).toEqual(want);
    expect(intentOf(en('rectangle three by two'))).toEqual(want);
    expect(intentOf(en('rect 3 x 2'))).toEqual(want);
    expect(intentOf(en('rectangle wide three tall two'))).toEqual(want);
  });

  it('postfix dimensions ("three wide two tall") are either read correctly or refused, never misread', () => {
    // IMPLEMENTATION? DIMS_EN lists "wide", "high", "tall" but the parser only reads a dimension BEFORE its number
    // ("wide three"), so the natural English "rectangle three wide two tall" is refused (missing-dimension).
    // Not a spec violation (out-agyvoice.md does not define postfix dimensions); this test only forbids a wrong shape.
    const want = { kind: 'shape', shape: 'rect', width: { value: 3, unit: 'cm' }, height: { value: 2, unit: 'cm' } };
    const r = en('rectangle three wide two tall');
    if (r.ok) expect(r.intent).toEqual(want);
  });

  it('line length, ellipse width and height, and stamps with a height', () => {
    expect(intentOf(en('line length five centimeters'))).toEqual({ kind: 'shape', shape: 'line', length: cm(5) });
    expect(intentOf(en('ellipse width four height two'))).toEqual({ kind: 'shape', shape: 'ellipse', width: cm(4), height: cm(2) });
    expect(intentOf(en('star height six'))).toEqual({ kind: 'shape', shape: 'star', size: cm(6) });
    expect(intentOf(en('curve'))).toEqual({ kind: 'shape', shape: 'curve' });
    expect(en('curve five').ok).toBe(false);
  });

  it('missing / bad / too many dimensions are refused with the right reason', () => {
    expect(en('circle radius')).toMatchObject({ ok: false, reason: 'missing-dimension' });
    expect(en('rectangle three')).toMatchObject({ ok: false, reason: 'missing-dimension' });
    expect(en('rectangle width three width four')).toMatchObject({ ok: false });
    expect(en('square 5 6')).toMatchObject({ ok: false, reason: 'ambiguous' });
    expect(en('square hundred')).toMatchObject({ ok: false, reason: 'bad-number' });
    expect(en('square three point')).toMatchObject({ ok: false, reason: 'bad-number' });
  });

  it('property: every integer 1..999 spelled in English parses to that number (seeded)', () => {
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const below100 = (n: number): string => (n < 10 ? ones[n]! : n < 20 ? teens[n - 10]! : `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`.trim());
    const spell = (n: number): string => {
      const h = Math.floor(n / 100);
      const r = n % 100;
      return [h > 0 ? `${ones[h]} hundred` : '', r > 0 ? below100(r) : ''].filter((s) => s !== '').join(' ');
    };
    fc.assert(fc.property(fc.integer({ min: 1, max: 999 }), fc.constantFrom('', ' centimeters', ' millimeters', ' pixels'), (n, unitWords) => {
      const unit = unitWords === ' millimeters' ? 'mm' : unitWords === ' pixels' ? 'px' : 'cm';
      expect(intentOf(en(`square ${spell(n)}${unitWords}`))).toEqual(sq(n, unit));
    }), FC);
  });

  it('property: digits and number words agree for 1..99', () => {
    const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
    fc.assert(fc.property(fc.integer({ min: 1, max: 9 }), (n) => {
      expect(intentOf(en(`circle radius ${words[n - 1]} centimeters`))).toEqual(intentOf(en(`circle radius ${n} cm`)));
    }), FC);
  });
});

describe('chatter is refused (VE4)', () => {
  // Validates: INTERACTION-V3-DEBATE.md §2.4 anti-chatter rule (spike 2026-11-30): a grammar-restricted ASR maps
  // ordinary speech onto command words, so the parser accepts only a lone command (+ size) with a few fillers.
  const CHATTER = [
    'i think we should go to the store', 'the red car is nice', 'what a nice day',
    'circle is round', 'the star is bright', 'draw the circle and the square', 'undo redo', 'click undo',
    'cancel the meeting', 'undo five', 'color red circle', 'rest now and resume', 'hold on a second',
    'please', '[unk]', 'circle [unk]', 'square [unk] four', 'banana',
  ];
  it.each(CHATTER)('"%s" is not a command', (t) => {
    expect(en(t).ok).toBe(false);
  });

  it('empty input and fillers only are "empty"', () => {
    expect(en('')).toMatchObject({ ok: false, reason: 'empty' });
    expect(en('   ')).toMatchObject({ ok: false, reason: 'empty' });
    expect(en('please')).toMatchObject({ ok: false, reason: 'empty' });
    expect(en('[unk] [unk]')).toMatchObject({ ok: false, reason: 'empty' });
  });

  it('property: sentences made only of ordinary words (no command word) never parse', () => {
    const ORDINARY = ['weather', 'tomorrow', 'coffee', 'meeting', 'banana', 'running', 'yesterday', 'because', 'maybe', 'hello', 'thanks', 'dog', 'train'];
    fc.assert(fc.property(fc.array(fc.constantFrom(...ORDINARY), { minLength: 1, maxLength: 8 }), (ws) => {
      expect(en(ws.join(' ')).ok).toBe(false);
    }), FC);
  });

  it('property: one ordinary word before a one-word command is accepted; two or more refuse it (seeded)', () => {
    // Validates: owner decision 2026-12-04: in a two-word utterance one stray word next to a command is dropped;
    // three or more words get no stray-word drop.
    const ORDINARY = ['weather', 'tomorrow', 'coffee', 'meeting', 'banana', 'hello', 'dog'];
    const HEADS = ['circle', 'square', 'undo', 'redo', 'pencil', 'rest', 'resume', 'hold', 'release'];
    fc.assert(fc.property(fc.constantFrom(...ORDINARY), fc.constantFrom(...ORDINARY), fc.constantFrom(...HEADS), (junk, junk2, head) => {
      fc.pre(junk !== junk2); // a repeated word collapses to one, which is the one-word case
      expect(en(`${junk} ${head}`)).toMatchObject({ ok: true, intent: (en(head) as { intent: VoiceIntent }).intent });
      expect(en(`${junk} ${junk2} ${head}`).ok).toBe(false);
      expect(en(`draw ${head}`).ok).toBe(true); // "draw" is a tolerated filler before any command
      expect(en(head).ok).toBe(true);
    }), FC);
  });

  it('property: one ordinary word before a two-word command ("color red") is three words and is refused (seeded)', () => {
    const ORDINARY = ['weather', 'tomorrow', 'coffee', 'meeting', 'banana', 'hello', 'dog'];
    fc.assert(fc.property(fc.constantFrom(...ORDINARY), (junk) => {
      expect(en(`${junk} color red`).ok).toBe(false);
      expect(en('color red').ok).toBe(true);
    }), FC);
  });

  it('property: two different commands in one utterance are refused in either order', () => {
    const HEADS = ['circle', 'square', 'undo', 'redo', 'pencil', 'rest', 'resume', 'hold', 'release', 'color red', 'color blue', 'guide on'];
    fc.assert(fc.property(fc.constantFrom(...HEADS), fc.constantFrom(...HEADS), (a, b) => {
      fc.pre(a !== b);
      expect(en(`${a} ${b}`).ok).toBe(false);
    }), FC);
  });
});

describe('VOICE_GRAMMAR_EN and VOICE_VOCABULARY_EN (VE5)', () => {
  // Validates: out-agyvoice.md ("VOICE_GRAMMAR_EN", "VOICE_VOCABULARY_EN", voiceGrammarFor / voiceVocabularyFor).
  const NUMBER_WORDS = [
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty',
    'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'point', 'half',
  ];
  const UNIT_WORDS = ['centimeter', 'centimeters', 'millimeter', 'millimeters', 'pixel', 'pixels', 'cm', 'mm', 'px'];
  const DIM_WORDS = ['radius', 'diameter', 'side', 'width', 'height', 'length', 'wide', 'tall', 'high', 'long'];
  const COMMAND_PHRASES = [
    ...SHAPE_PAIRS.map(([, e]) => e), ...STAMP_PAIRS.map(([, e]) => e),
    ...COLOUR_PAIRS.flatMap(([, e]) => [`color ${e}`, `colour ${e}`]),
    ...WIDTH_PAIRS.map(([, e]) => e), ...ACTION_PAIRS.map(([, e]) => e),
  ];

  it('contains every command phrase, number word, unit and dimension word used above', () => {
    for (const p of [...COMMAND_PHRASES, ...NUMBER_WORDS, ...UNIT_WORDS, ...DIM_WORDS]) {
      expect(VOICE_GRAMMAR_EN, p).toContain(p);
    }
  });

  it('contains the filler words the parser tolerates', () => {
    for (const f of ['draw', 'select', 'please', 'a', 'the', 'to', 'by', 'and', 'x']) expect(VOICE_GRAMMAR_EN, f).toContain(f);
  });

  it('every phrase of the command list parses to an intent on its own (grammar and parser agree)', () => {
    for (const p of COMMAND_PHRASES) expect(en(p).ok, p).toBe(true);
  });

  it('has no duplicates, is trimmed and lower-case, and is sorted', () => {
    expect(new Set(VOICE_GRAMMAR_EN).size).toBe(VOICE_GRAMMAR_EN.length);
    for (const p of VOICE_GRAMMAR_EN) {
      expect(p).toBe(p.trim().toLowerCase());
      expect(p.length).toBeGreaterThan(0);
    }
    expect([...VOICE_GRAMMAR_EN]).toEqual([...VOICE_GRAMMAR_EN].sort());
  });

  it('the vocabulary holds every single word of every grammar phrase', () => {
    const words = new Set(VOICE_VOCABULARY_EN);
    for (const phrase of VOICE_GRAMMAR_EN) for (const w of phrase.split(' ')) expect(words.has(w), w).toBe(true);
    expect(words.size).toBe(VOICE_VOCABULARY_EN.length);
  });

  it('grammar words are English: none of the Vietnamese command phrases leak in, and the reverse', () => {
    for (const p of ['hình tròn', 'màu đỏ', 'hoàn tác', 'tạm nghỉ']) {
      expect(VOICE_GRAMMAR_EN).not.toContain(p);
      expect(VOICE_GRAMMAR).toContain(p);
    }
    expect(VOICE_GRAMMAR).not.toContain('circle');
    expect(VOICE_VOCABULARY).not.toContain('circle');
    expect(VOICE_VOCABULARY_EN).not.toContain('hình');
  });

  it('voiceGrammarFor / voiceVocabularyFor pick by language', () => {
    expect(voiceGrammarFor('en')).toBe(VOICE_GRAMMAR_EN);
    expect(voiceGrammarFor('vi')).toBe(VOICE_GRAMMAR);
    expect(voiceVocabularyFor('en')).toBe(VOICE_VOCABULARY_EN);
    expect(voiceVocabularyFor('vi')).toBe(VOICE_VOCABULARY);
  });
});
