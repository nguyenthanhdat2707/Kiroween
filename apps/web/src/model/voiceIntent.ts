import type { StampTool } from './index.ts';

// Spoken command parser (interaction v3, docs/spec-debate/INTERACTION-V3-DEBATE.md §2). Pure: no DOM, no clock.
// Layer 2 of ASR text → intent → validation → command system. It never executes anything: it only returns a
// typed intent or a reason it refused. Vocabulary is closed (the ASR grammar uses VOICE_VOCABULARY).

export type VoiceLanguage = 'vi' | 'en';

export type LengthUnit = 'cm' | 'mm' | 'px';
export type Length = Readonly<{ value: number; unit: LengthUnit }>;
export type ColourName =
  | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'black' | 'white' | 'pink' | 'brown' | 'grey';

export type ShapeIntent =
  | Readonly<{ kind: 'shape'; shape: 'circle'; radius?: Length }>
  | Readonly<{ kind: 'shape'; shape: 'square'; side?: Length }>
  | Readonly<{ kind: 'shape'; shape: 'rect'; width?: Length; height?: Length }>
  | Readonly<{ kind: 'shape'; shape: 'line'; length?: Length }>
  | Readonly<{ kind: 'shape'; shape: Lowercase<StampTool>; size?: Length; width?: Length; height?: Length }>
  | Readonly<{ kind: 'shape'; shape: 'curve' }>;

export type SimpleIntentKind =
  | 'undo' | 'redo' | 'cancel' | 'clear-all' | 'confirm' | 'place' | 'modal-select' | 'hold' | 'release'
  | 'fine-on' | 'fine-off' | 'recentre' | 'rest' | 'resume' | 'voice-rest' | 'move' | 'export'
  | 'shapes' | 'width-thick' | 'width-thin' | 'width-medium' | 'width-extra' | 'freehand'
  | 'fill' | 'edit' | 'erase-shape' | 'erase-pen' | 'eye-check' | 'send-telegram' | 'guide-on' | 'guide-off' | 'symmetry-on' | 'symmetry-off'
  | 'settings-open' | 'settings-close' | 'settings-down' | 'settings-up'
  | 'set-guide-reset' | 'set-teach' | 'set-speaker' | 'set-threshold' | 'threshold-up' | 'threshold-down' | 'teach-start'
  | 'set-invert' | 'set-assist' | 'set-suggest' | 'set-grid'
  | 'set-sensitivity' | 'set-eyeswap' | 'set-recal' | 'set-delete' | 'set-save';

export type VoiceIntent =
  | ShapeIntent
  | Readonly<{ kind: 'colour'; colour: ColourName }>
  | Readonly<{ kind: SimpleIntentKind }>;

export type ParseFailure = 'empty' | 'unknown' | 'ambiguous' | 'missing-dimension' | 'bad-number';
export type ParseResult =
  | Readonly<{ ok: true; intent: VoiceIntent; text: string }>
  | Readonly<{ ok: false; reason: ParseFailure; text: string; detail?: string }>;

type Head =
  | Readonly<{ t: 'shape'; shape: ShapeIntent['shape'] }>
  | Readonly<{ t: 'colour'; colour: ColourName | 'ambiguous' }>
  | Readonly<{ t: 'simple'; kind: SimpleIntentKind }>;
type Dim = 'radius' | 'diameter' | 'side' | 'width' | 'height' | 'long' | 'length';

type Token =
  | Readonly<{ t: 'head'; head: Head }>
  | Readonly<{ t: 'dim'; dim: Dim }>
  | Readonly<{ t: 'unit'; unit: LengthUnit }>
  | Readonly<{ t: 'word'; w: string }>;

// Anti-chatter rule (spike 2026-11-30: a grammar-restricted ASR maps ordinary speech onto command words with high
// confidence): heads are full phrases ("hình vuông", "màu đỏ"), very common words ("thôi", "bỏ", "đặt", "đường")
// are not commands, and only a few filler words may surround the command.
const SHAPES: Record<string, ShapeIntent['shape']> = {
  'hình tròn': 'circle', 'vòng tròn': 'circle',
  'hình vuông': 'square',
  'hình chữ nhật': 'rect', 'chữ nhật': 'rect',
  'đường thẳng': 'line', 'đoạn thẳng': 'line',
  'tam giác': 'triangle', 'elip': 'ellipse', 'bầu dục': 'ellipse',
  'ngôi sao': 'star', 'trái tim': 'heart', 'hình thoi': 'diamond', 'lục giác': 'hexagon',
  'mũi tên': 'arrow', 'mặt trăng': 'crescent', 'đám mây': 'cloud', 'bí ngô': 'pumpkin',
  'quả bí ngô': 'pumpkin', 'con ma': 'ghost', 'quả táo': 'apple', 'quả cam': 'orange',
  'đường cong': 'curve',
};
// Prefixed full phrases are included in the recogniser grammar as well as the parser.
for (const [name, shape] of Object.entries(SHAPES)) {
  if (!name.startsWith('hình ')) SHAPES[`hình ${name}`] = shape;
}
const COLOUR_NAMES: Record<string, ColourName | 'ambiguous'> = {
  'đỏ': 'red', 'cam': 'orange', 'vàng': 'yellow',
  'xanh lá cây': 'green', 'xanh lá': 'green', 'lục': 'green',
  'xanh dương': 'blue', 'xanh nước biển': 'blue', 'xanh da trời': 'blue', 'lam': 'blue',
  // Only colours that have a preset (white, brown, grey would only fail later and compete in the ASR grammar).
  'tím': 'purple', 'đen': 'black', 'hồng': 'pink',
  'xanh': 'blue',
};
/** Colours are commands only after "màu": "màu đỏ". */
const COLOURS: Record<string, ColourName | 'ambiguous'> = Object.fromEntries(
  Object.entries(COLOUR_NAMES).map(([k, v]) => [`màu ${k}`, v]),
);
/** Only commands the 05/12 release executes (proposal-v3 R24.4); the other SimpleIntentKinds stay reserved. */
const SIMPLE: Record<string, SimpleIntentKind> = {
  'hoàn tác': 'undo', 'quay lại': 'undo',
  'làm lại': 'redo',
  'hủy': 'cancel', 'huỷ': 'cancel',
  'chốt': 'place',
  // Finishes a two-point shape or a freehand stroke; acts only while one is pending (session).
  'xong': 'confirm',
  // Stroke width (four presets: mảnh 3, vừa 8, đậm 16, rất đậm 32 px) and the freehand brush.
  'nét nhỏ': 'width-thin', 'nét mảnh': 'width-thin', 'nét vừa': 'width-medium',
  'nét to': 'width-thick', 'nét dày': 'width-thick', 'nét đậm': 'width-thick',
  'nét rất to': 'width-extra', 'nét rất đậm': 'width-extra',
  // Rest and resume (debate v5). Two-word phrases: a lone "nghỉ" is too common in conversation.
  'tạm nghỉ': 'rest', 'tiếp tục': 'resume',
  // On-screen guide (owner 2026-12-01); handled by the shell, not the session.
  'bật hướng dẫn': 'guide-on', 'tắt hướng dẫn': 'guide-off',
  // Symmetry drawing (v7); handled by the shell, not the session.
  'đối xứng': 'symmetry-on', 'bật đối xứng': 'symmetry-on', 'vẽ đối xứng': 'symmetry-on',
  'tắt đối xứng': 'symmetry-off',
  'vẽ tự do': 'freehand', 'bút vẽ': 'freehand', 'bút chì': 'freehand',
  'di chuyển': 'move',
  'tô màu': 'fill', 'đổ màu': 'fill',
  'sửa hình': 'edit', 'chỉnh sửa': 'edit', 'sửa nét': 'edit',
  'tẩy hình': 'erase-shape', 'xóa màu': 'erase-shape', 'xoá màu': 'erase-shape', 'tẩy màu': 'erase-shape', 'tẩy nét': 'erase-pen',
  'hình mẫu': 'shapes',
  'xuất ảnh': 'export', 'lưu ảnh': 'export', 'xuất hình': 'export',
  'kiểm tra mắt': 'eye-check',
  // Send drawing to the saved Telegram bot (owner 2026-12-04). Two-word phrases only, so a stray word never sends.
  'gửi bản vẽ': 'send-telegram', 'gửi ảnh': 'send-telegram', 'gửi hình': 'send-telegram', 'gửi đi': 'send-telegram',
  // Settings window (owner 2026-12-02). Items are only acted on while the window is open; the shell handles them.
  'mở cài đặt': 'settings-open', 'cài đặt': 'settings-open',
  'đóng cài đặt': 'settings-close', 'xong cài đặt': 'settings-close',
  'cuộn xuống': 'settings-down', 'cuộn lên': 'settings-up',
  'xem lại hướng dẫn': 'set-guide-reset', 'dạy giọng': 'set-teach', 'chỉ nghe giọng tôi': 'set-speaker',
  'đảo chiều': 'set-invert', 'tự chỉnh hình': 'set-assist', 'gợi ý hoàn thiện': 'set-suggest', 'lưới chấm': 'set-grid',
  'độ nhạy': 'set-sensitivity', 'đổi mắt': 'set-eyeswap', 'hiệu chỉnh lại': 'set-recal', 'xóa hồ sơ': 'set-delete',
  'lưu bản vẽ': 'set-save',
  'giữ': 'hold', 'giữ trỏ': 'hold', 'khóa con trỏ': 'hold', 'khoá con trỏ': 'hold',
  'thả': 'release', 'thả trỏ': 'release', 'mở khóa': 'release', 'mở khoá': 'release',
  'căn giữa': 'recentre',
};
const DIMS: Record<string, Dim> = {
  'bán kính': 'radius', 'đường kính': 'diameter', 'cạnh': 'side',
  'chiều rộng': 'width', 'chiều ngang': 'width', 'rộng': 'width', 'ngang': 'width',
  'chiều cao': 'height', 'chiều dọc': 'height', 'cao': 'height', 'dọc': 'height',
  'chiều dài': 'long', 'dài': 'long',
};
const UNITS: Record<string, LengthUnit> = {
  'xăng ti mét': 'cm', 'xen ti mét': 'cm', 'xăng ti': 'cm', 'xen ti': 'cm', 'phân': 'cm', 'cm': 'cm',
  'centimet': 'cm', 'xentimet': 'cm',
  'mi li mét': 'mm', 'mi li': 'mm', 'li': 'mm', 'mm': 'mm', 'milimet': 'mm',
  'điểm ảnh': 'px', 'pixel': 'px', 'px': 'px',
};
const DIGITS: Record<string, number> = {
  'không': 0, 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'năm': 5, 'sáu': 6, 'bảy': 7, 'bẩy': 7, 'tám': 8, 'chín': 9,
};
/** Digit forms valid only after a tens word: hai mươi mốt (21), mười lăm (15), hai mươi tư (24). */
const AFTER_TENS: Record<string, number> = { 'mốt': 1, 'lăm': 5, 'tư': 4 };
/** Allowed before the command word. */
const PREFIX = new Set(['vẽ', 'cho', 'tôi', 'một', 'cái', 'hãy', 'chọn', 'đổi', 'sang']);
/** Allowed between a shape's sizes. */
const CONNECTORS = new Set(['là', 'bằng', 'nhân', 'x', 'và']);
/** Allowed only as the last words. */
const TRAILING = new Set(['nhé', 'ạ', 'đi']);
const FILLERS = new Set([...PREFIX, ...CONNECTORS, ...TRAILING]);
export const UNKNOWN_TOKEN = '[unk]';

// ---- English command tables (owner 2026-12-01, same intents as Vietnamese) -------------------------

const SHAPES_EN: Record<string, ShapeIntent['shape']> = {
  'circle': 'circle',
  'square': 'square',
  'rectangle': 'rect', 'rect': 'rect',
  'line': 'line', 'straight line': 'line',
  'curve': 'curve', 'curved line': 'curve',
  'triangle': 'triangle',
  'ellipse': 'ellipse', 'oval': 'ellipse',
  'star': 'star',
  'heart': 'heart',
  'diamond': 'diamond',
  'hexagon': 'hexagon',
  'arrow': 'arrow',
  'crescent': 'crescent', 'moon': 'crescent',
  'cloud': 'cloud',
  'pumpkin': 'pumpkin',
  'ghost': 'ghost',
  'halloween': 'halloween', 'halloween card': 'halloween', 'ghost and pumpkin': 'halloween',
  'apple': 'apple',
  'orange': 'orange',
};

const EN_COLOUR_NAMES: Record<string, ColourName> = {
  'red': 'red', 'orange': 'orange', 'yellow': 'yellow', 'green': 'green',
  'blue': 'blue', 'purple': 'purple', 'black': 'black', 'pink': 'pink',
};
const COLOURS_EN: Record<string, ColourName> = Object.fromEntries(
  Object.entries(EN_COLOUR_NAMES).flatMap(([k, v]) => [
    [`color ${k}`, v], [`colour ${k}`, v], [`${k} color`, v], [`${k} colour`, v],
  ]),
);

const SIMPLE_EN: Record<string, SimpleIntentKind> = {
  'undo': 'undo', 'go back': 'undo',
  'redo': 'redo',
  'cancel': 'cancel',
  'click': 'place', 'place': 'place', 'ok': 'modal-select', 'okay': 'modal-select',
  'done': 'confirm', 'finish': 'confirm',
  'thin line': 'width-thin', 'thin stroke': 'width-thin', 'thin width': 'width-thin',
  'medium line': 'width-medium', 'medium stroke': 'width-medium', 'medium width': 'width-medium',
  'thick line': 'width-thick', 'thick stroke': 'width-thick', 'thick width': 'width-thick',
  'extra thick line': 'width-extra', 'extra thick stroke': 'width-extra', 'extra thick width': 'width-extra',
  'very thick line': 'width-extra', 'very thick stroke': 'width-extra',
  'rest': 'rest', 'pause': 'rest',
  'resume': 'resume',
  'guide on': 'guide-on', 'show guide': 'guide-on', 'turn on guide': 'guide-on',
  'guide off': 'guide-off', 'hide guide': 'guide-off', 'turn off guide': 'guide-off',
  'symmetry on': 'symmetry-on', 'mirror on': 'symmetry-on',
  'symmetry off': 'symmetry-off', 'mirror off': 'symmetry-off',
  'pencil': 'freehand', 'freehand': 'freehand', 'draw freehand': 'freehand',
  'move': 'move', 'move tool': 'move',
  'fill': 'fill', 'paint bucket': 'fill',
  'edit': 'edit', 'edit shape': 'edit', 'edit mode': 'edit', 'reshape': 'edit',
  'erase shape': 'erase-shape', 'erase color': 'erase-shape', 'remove color': 'erase-shape', 'erase fill': 'erase-shape', 'delete shape': 'erase-shape', 'shape eraser': 'erase-shape',
  'erase stroke': 'erase-pen', 'eraser pen': 'erase-pen', 'pen eraser': 'erase-pen', 'eraser': 'erase-pen',
  'shapes': 'shapes', 'shape menu': 'shapes', 'preset shapes': 'shapes', 'more shapes': 'shapes',
  'export': 'export', 'export png': 'export', 'save image': 'export', 'export image': 'export',
  'eye check': 'eye-check', 'check eyes': 'eye-check',
  'send drawing': 'send-telegram', 'send picture': 'send-telegram', 'send to telegram': 'send-telegram', 'send telegram': 'send-telegram',
  'open settings': 'settings-open', 'settings': 'settings-open',
  'close settings': 'settings-close', 'done settings': 'settings-close',
  'scroll down': 'settings-down', 'scroll up': 'settings-up',
  'replay guide': 'set-guide-reset', 'teach voice': 'set-teach', 'only my voice': 'set-speaker',
  'threshold': 'set-threshold', 'voice match threshold': 'set-threshold', 'match threshold': 'set-threshold',
  'higher': 'threshold-up', 'increase threshold': 'threshold-up',
  'lower': 'threshold-down', 'decrease threshold': 'threshold-down',
  'start teaching': 'teach-start', 'start teach': 'teach-start',
  'invert': 'set-invert', 'auto correct': 'set-assist', 'suggestions': 'set-suggest', 'dot grid': 'set-grid',
  'sensitivity': 'set-sensitivity', 'swap eyes': 'set-eyeswap', 'recalibrate': 'set-recal',
  'delete profile': 'set-delete', 'save drawing': 'set-save',
  'hold': 'hold', 'lock': 'hold', 'lock cursor': 'hold',
  'release': 'release', 'unlock': 'release', 'unlock cursor': 'release',
  'recenter': 'recentre', 'recentre': 'recentre', 'center': 'recentre', 'centre': 'recentre',
};

const DIMS_EN: Record<string, Dim> = {
  'radius': 'radius', 'diameter': 'diameter', 'side': 'side',
  'width': 'width', 'wide': 'width',
  'height': 'height', 'high': 'height', 'tall': 'height',
  'length': 'long', 'long': 'long',
};

const UNITS_EN: Record<string, LengthUnit> = {
  'centimeter': 'cm', 'centimeters': 'cm', 'centimetre': 'cm', 'centimetres': 'cm', 'cm': 'cm',
  'millimeter': 'mm', 'millimeters': 'mm', 'millimetre': 'mm', 'millimetres': 'mm', 'mm': 'mm',
  'pixel': 'px', 'pixels': 'px', 'px': 'px',
};

const EN_ONES: Record<string, number> = {
  'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9,
};
const EN_TEENS: Record<string, number> = {
  'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
  'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
};
const EN_TENS: Record<string, number> = {
  'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
};
const EN_PREFIX = new Set(['draw', 'select', 'choose', 'pick', 'change', 'set', 'switch', 'to', 'a', 'an', 'the', 'please']);
const EN_CONNECTORS = new Set(['by', 'and', 'x', 'is', 'equals', 'of']);
const EN_TRAILING = new Set(['please', 'now']);
const EN_FILLERS = new Set([...EN_PREFIX, ...EN_CONNECTORS, ...EN_TRAILING]);

/** Every word the ASR grammar may output (for the Vosk grammar list). */
export const VOICE_VOCABULARY: readonly string[] = Object.freeze([...new Set(
  [SHAPES, COLOURS, SIMPLE, DIMS, UNITS, DIGITS, AFTER_TENS].flatMap((table) => Object.keys(table))
    .concat(['mười', 'mươi', 'trăm', 'linh', 'lẻ', 'phẩy', 'rưỡi'], [...FILLERS])
    .flatMap((phrase) => phrase.split(' ')),
)].sort());

export const VOICE_VOCABULARY_EN: readonly string[] = Object.freeze([...new Set(
  [SHAPES_EN, COLOURS_EN, SIMPLE_EN, DIMS_EN, UNITS_EN, EN_ONES, EN_TEENS, EN_TENS].flatMap((table) => Object.keys(table))
    .concat(['hundred', 'point', 'half'], [...EN_FILLERS])
    .flatMap((phrase) => phrase.split(' ')),
)].sort());

/**
 * ASR grammar as phrases (multi-word commands kept whole, plus single number / filler words). Vosk still decodes a
 * word loop, but whole phrases slightly reduce mixed-up commands (spike 2026-12-01: "làm lại" recognised instead of
 * "lăm lại"; synthetic audio only).
 */
export const VOICE_GRAMMAR: readonly string[] = Object.freeze([...new Set(
  [SHAPES, COLOURS, SIMPLE, DIMS, UNITS].flatMap((table) => Object.keys(table))
    .concat(Object.keys(DIGITS), Object.keys(AFTER_TENS), ['mười', 'mươi', 'trăm', 'linh', 'lẻ', 'phẩy', 'rưỡi'], [...FILLERS]),
)].sort());

export const VOICE_GRAMMAR_EN: readonly string[] = Object.freeze([...new Set(
  [SHAPES_EN, COLOURS_EN, SIMPLE_EN, DIMS_EN, UNITS_EN].flatMap((table) => Object.keys(table))
    .concat(Object.keys(EN_ONES), Object.keys(EN_TEENS), Object.keys(EN_TENS), ['hundred', 'point', 'half'], [...EN_FILLERS]),
)].sort());

export function voiceVocabularyFor(lang: VoiceLanguage): readonly string[] {
  return lang === 'en' ? VOICE_VOCABULARY_EN : VOICE_VOCABULARY;
}

export function voiceGrammarFor(lang: VoiceLanguage): readonly string[] {
  return lang === 'en' ? VOICE_GRAMMAR_EN : VOICE_GRAMMAR;
}

type PhraseTable = readonly (readonly [readonly string[], Token])[];

function buildPhrases(
  shapes: Record<string, ShapeIntent['shape']>,
  colours: Record<string, ColourName | 'ambiguous'>,
  simple: Record<string, SimpleIntentKind>,
  dims: Record<string, Dim>,
  units: Record<string, LengthUnit>,
): PhraseTable {
  return [
    ...Object.entries(shapes).map(([p, shape]) => [p, { t: 'head', head: { t: 'shape', shape } }] as const),
    ...Object.entries(colours).map(([p, colour]) => [p, { t: 'head', head: { t: 'colour', colour } }] as const),
    ...Object.entries(simple).map(([p, kind]) => [p, { t: 'head', head: { t: 'simple', kind } }] as const),
    ...Object.entries(dims).map(([p, dim]) => [p, { t: 'dim', dim }] as const),
    ...Object.entries(units).map(([p, unit]) => [p, { t: 'unit', unit }] as const),
  ].map(([p, token]) => [p.split(' '), token] as const)
    .sort((a, b) => b[0].length - a[0].length);
}

const PHRASES: PhraseTable = buildPhrases(SHAPES, COLOURS, SIMPLE, DIMS, UNITS);
const PHRASES_EN: PhraseTable = buildPhrases(SHAPES_EN, COLOURS_EN, SIMPLE_EN, DIMS_EN, UNITS_EN);

export function normaliseText(text: string): string[] {
  return text.normalize('NFC').toLowerCase()
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/[,.;:!?]+(?!\d)/g, ' ')
    .split(/\s+/).filter((w) => w.length > 0);
}

function tokenise(words: readonly string[], phrases: PhraseTable): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < words.length) {
    const hit = phrases.find(([p]) => p.every((w, k) => words[i + k] === w));
    if (hit) {
      out.push(hit[1]);
      i += hit[0].length;
    } else {
      out.push({ t: 'word', w: words[i]! });
      i += 1;
    }
  }
  return out;
}

const word = (tokens: readonly Token[], i: number): string | undefined => {
  const t = tokens[i];
  return t?.t === 'word' ? t.w : undefined;
};

/** Parses a Vietnamese (or digit) number starting at i. Returns null if no number starts there. */
export function parseNumberAt(tokens: readonly Token[], start: number): { value: number; next: number } | 'bad' | null {
  let i = start;
  const w0 = word(tokens, i);
  if (w0 === undefined) return null;
  const numeric = /^(\d+)(?:[.,](\d+))?$/.exec(w0);
  let value = 0;
  if (numeric) {
    value = Number(`${numeric[1]}.${numeric[2] ?? '0'}`);
    i += 1;
  } else {
    let any = false;
    let tens = false;
    const d = (k: number) => DIGITS[word(tokens, k) ?? ''];
    if (d(i) !== undefined && word(tokens, i + 1) === 'trăm') {
      value += 100 * d(i)!; i += 2; any = true;
      if (word(tokens, i) === 'linh' || word(tokens, i) === 'lẻ') {
        i += 1;
        if (d(i) === undefined) return 'bad';
        value += d(i)!; i += 1;
        return finish(tokens, value, i);
      }
      // Colloquial short forms: "một trăm rưỡi" = 150, "một trăm hai" = 120 (a lone digit after trăm is tens).
      if (word(tokens, i) === 'rưỡi') return { value: value + 50, next: i + 1 };
      if (d(i) !== undefined && d(i) !== 0 && word(tokens, i + 1) !== 'mươi') {
        return finish(tokens, value + 10 * d(i)!, i + 1);
      }
    }
    if (word(tokens, i) === 'mười') { value += 10; i += 1; any = true; tens = true; }
    else if (d(i) !== undefined && word(tokens, i + 1) === 'mươi') { value += 10 * d(i)!; i += 2; any = true; tens = true; }
    const unitWord = word(tokens, i) ?? '';
    if (d(i) !== undefined && d(i) !== 0) { value += d(i)!; i += 1; any = true; }
    else if (tens && unitWord in AFTER_TENS) { value += AFTER_TENS[unitWord]!; i += 1; }
    else if (!any && d(i) === 0) { i += 1; any = true; }
    if (!any) return word(tokens, i) === 'mươi' || word(tokens, i) === 'trăm' ? 'bad' : null;
  }
  return finish(tokens, value, i);
}

function finish(tokens: readonly Token[], integer: number, at: number): { value: number; next: number } | 'bad' {
  let i = at;
  let value = integer;
  const sep = word(tokens, i);
  if (sep === 'phẩy' || sep === 'chấm') {
    let digits = '';
    i += 1;
    while (DIGITS[word(tokens, i) ?? ''] !== undefined) { digits += String(DIGITS[word(tokens, i)!]); i += 1; }
    if (digits === '') return 'bad';
    value = Number(`${integer}.${digits}`);
  }
  if (word(tokens, i) === 'rưỡi') { value += 0.5; i += 1; }
  return { value, next: i };
}

function consumeEnglishHalf(tokens: readonly Token[], at: number): number {
  if (word(tokens, at) === 'and' && word(tokens, at + 1) === 'a' && word(tokens, at + 2) === 'half') return at + 3;
  if (word(tokens, at) === 'and' && word(tokens, at + 1) === 'half') return at + 2;
  return at;
}

function parseEnglishNumberAt(tokens: readonly Token[], start: number): { value: number; next: number } | 'bad' | null {
  let i = start;
  const w0 = word(tokens, i);
  if (w0 === undefined) return null;
  const numeric = /^(\d+)(?:[.,](\d+))?$/.exec(w0);
  let value = 0;
  if (numeric) {
    value = Number(`${numeric[1]}.${numeric[2] ?? '0'}`);
    i += 1;
  } else {
    let any = false;
    const one = (k: number) => EN_ONES[word(tokens, k) ?? ''];
    if (one(i) !== undefined && one(i) !== 0 && word(tokens, i + 1) === 'hundred') {
      value += 100 * one(i)!;
      i += 2;
      any = true;
      if (word(tokens, i) === 'and' && word(tokens, i + 1) !== 'a' && word(tokens, i + 1) !== 'half') i += 1;
    }
    const cur = word(tokens, i) ?? '';
    if (cur in EN_TEENS) {
      value += EN_TEENS[cur]!;
      i += 1;
      any = true;
    } else if (cur in EN_TENS) {
      value += EN_TENS[cur]!;
      i += 1;
      any = true;
      const u = one(i);
      if (u !== undefined && u !== 0) { value += u; i += 1; }
    } else if (one(i) !== undefined && (!any || one(i) !== 0)) {
      value += one(i)!;
      i += 1;
      any = true;
    }
    if (!any) return word(tokens, i) === 'hundred' ? 'bad' : null;
  }
  if (word(tokens, i) === 'point') {
    let digits = '';
    i += 1;
    while (EN_ONES[word(tokens, i) ?? ''] !== undefined) {
      digits += String(EN_ONES[word(tokens, i)!]);
      i += 1;
    }
    if (digits === '') return 'bad';
    value = Number(`${value}.${digits}`);
  }
  const afterHalf = consumeEnglishHalf(tokens, i);
  if (afterHalf !== i) { value += 0.5; i = afterHalf; }
  return { value, next: i };
}

type Measured = { dim: Dim | null; length: Length };

/** Hesitation sounds a recogniser writes out; dropped before the lenient retry. */
const HESITATIONS = new Set(['um', 'uh', 'uhm', 'hmm', 'er', 'erm', 'ah', 'ờ', 'ừ', 'à', 'ừm', 'ơ']);

/** Collapse a phrase said twice in a row ("circle circle", "blue color blue color") into one. */
function collapseRepeats(words: readonly string[]): string[] {
  let out = [...words];
  for (let n = Math.floor(out.length / 2); n >= 1; n--) {
    for (let i = 0; i + 2 * n <= out.length;) {
      const same = out.slice(i, i + n).every((w, k) => w === out[i + n + k]);
      if (same) out = [...out.slice(0, i + n), ...out.slice(i + 2 * n)];
      else i++;
    }
  }
  return out;
}

/**
 * Parse one utterance. A strict parse first; if that fails, one lenient retry with hesitations dropped and a repeated
 * phrase collapsed, and in a two-word utterance one unknown word next to a command dropped (owner 2026-12-04:
 * "high click" is click). The retry never invents a command word.
 */
export function parseVoiceCommand(text: string, lang: VoiceLanguage = 'vi'): ParseResult {
  const strictResult = parseStrictCommand(text, lang);
  if (strictResult.ok) return strictResult;
  const words = normaliseText(text);
  const lenient = collapseRepeats(words.filter((w) => !HESITATIONS.has(w)));
  if (lenient.length === 0) return strictResult;
  const candidates: string[][] = [lenient];
  // Two words, one a command on its own and the other not a command, number or colour (and not [unk]): the stray word
  // is a mishearing, e.g. "high click" → click (owner 2026-12-04).
  if (lenient.length === 2) {
    // Numbers and colour words carry meaning even next to a command ("undo five", "blue circle"): never dropped.
    const meaningful = new Set([
      ...Object.keys(EN_ONES), ...Object.keys(EN_TEENS), ...Object.keys(EN_TENS), 'hundred', 'point', 'half',
      ...Object.keys(DIGITS), ...Object.keys(AFTER_TENS), 'mười', 'mươi', 'trăm', 'linh', 'lẻ', 'phẩy', 'rưỡi',
      ...Object.keys(COLOURS_EN), ...Object.keys(COLOURS),
    ].flatMap((v) => normaliseText(v)));
    // Size words ("radius", "high", "cm") mean something only next to a shape: "circle radius" stays a missing size,
    // while "high click" is click.
    const sizeWords = new Set([...Object.keys(DIMS_EN), ...Object.keys(UNITS_EN), ...Object.keys(DIMS), ...Object.keys(UNITS)].flatMap((v) => normaliseText(v)));
    // A size word before a shape ("high circle") is a mishearing, sizes follow the shape name.
    const stray = (w: string, kept: string, before: boolean): boolean => {
      if (w === UNKNOWN_TOKEN || meaningful.has(w) || parseStrictCommand(w, lang).ok) return false;
      if (!sizeWords.has(w)) return true;
      const k = parseStrictCommand(kept, lang);
      return k.ok && (k.intent.kind !== 'shape' || before);
    };
    if (stray(lenient[0]!, lenient[1]!, true)) candidates.push([lenient[1]!]);
    if (stray(lenient[1]!, lenient[0]!, false)) candidates.push([lenient[0]!]);
  }
  for (const c of candidates) {
    if (c.length === 0 || c.join(' ') === words.join(' ')) continue;
    const retry = parseStrictCommand(c.join(' '), lang);
    if (retry.ok) return { ...retry, text };
  }
  return strictResult;
}

function parseStrictCommand(text: string, lang: VoiceLanguage): ParseResult {
  const words = normaliseText(text);
  const phrases = lang === 'en' ? PHRASES_EN : PHRASES;
  const fillers = lang === 'en' ? EN_FILLERS : FILLERS;
  const prefix = lang === 'en' ? EN_PREFIX : PREFIX;
  const trailing = lang === 'en' ? EN_TRAILING : TRAILING;
  const connectors = lang === 'en' ? EN_CONNECTORS : CONNECTORS;
  // Out-of-vocabulary speech only before the command word is tolerated (hesitation "ờ … hình vuông").
  const tokens = tokenise(words, phrases);
  const heads = tokens.map((t, i) => [t, i] as const).filter(([t]) => t.t === 'head');
  if (lang === 'en' && heads.length === 0) {
    const selectIdxs = tokens.map((t, i) => (t.t === 'word' && t.w === 'select' ? i : -1)).filter((i) => i >= 0);
    if (selectIdxs.length === 1) {
      const idx = selectIdxs[0]!;
      const okBefore = tokens.slice(0, idx).every((t) => t.t === 'word' && (t.w === UNKNOWN_TOKEN || prefix.has(t.w)) && t.w !== 'select');
      const okAfter = tokens.slice(idx + 1).every((t) => t.t === 'word' && trailing.has(t.w));
      if (okBefore && okAfter) return { ok: true, intent: { kind: 'modal-select' }, text };
    }
  }
  const meaningful = tokens.filter((t) => !(t.t === 'word' && (t.w === UNKNOWN_TOKEN || fillers.has(t.w))));
  if (meaningful.length === 0) return { ok: false, reason: 'empty', text };
  if (heads.length === 0) return { ok: false, reason: 'unknown', text, detail: 'no command word' };
  const distinct = new Set(heads.map(([t]) => JSON.stringify(t)));
  // Several command words in one utterance is what chatter looks like after grammar decoding: refuse silently.
  if (distinct.size > 1) return { ok: false, reason: 'unknown', text, detail: 'more than one command' };
  const [headToken, headAt] = heads[0]!;
  if (headToken.t !== 'head') return { ok: false, reason: 'unknown', text };
  // Before the command: only hesitation ([unk]) or a few filler words; anything else is a sentence, not a command.
  const before = tokens.slice(0, headAt);
  if (before.some((t) => !(t.t === 'word' && (t.w === UNKNOWN_TOKEN || prefix.has(t.w))))) {
    return { ok: false, reason: 'unknown', text, detail: 'speech before the command' };
  }
  let end = tokens.length;
  while (end > headAt + 1 && tokens[end - 1]!.t === 'word' && trailing.has((tokens[end - 1] as { w: string }).w)) end -= 1;
  const rest = tokens.slice(headAt + 1, end);
  if (rest.some((t) => t.t === 'word' && t.w === UNKNOWN_TOKEN)) {
    return { ok: false, reason: 'unknown', text, detail: 'unrecognised speech after the command' };
  }
  const head = headToken.head;

  if (head.t === 'colour') {
    if (head.colour === 'ambiguous') return { ok: false, reason: 'ambiguous', text, detail: 'xanh lá or xanh dương' };
    return strict(rest, text) ?? { ok: true, intent: { kind: 'colour', colour: head.colour }, text };
  }
  if (head.t === 'simple') return strict(rest, text) ?? { ok: true, intent: { kind: head.kind }, text };

  // Shape: collect [dim] number [unit] groups after the shape word.
  const measures: Measured[] = [];
  let pendingDim: Dim | null = null;
  for (let i = 0; i < rest.length;) {
    const t = rest[i]!;
    if (t.t === 'dim') { pendingDim = t.dim; i += 1; continue; }
    const n = lang === 'en' ? parseEnglishNumberAt(rest, i) : parseNumberAt(rest, i);
    if (n === 'bad') return { ok: false, reason: 'bad-number', text };
    if (n === null && t.t === 'word' && connectors.has(t.w)) { i += 1; continue; }
    if (n === null) return { ok: false, reason: 'unknown', text, detail: `unexpected "${describe(t)}"` };
    i = n.next;
    let unit: LengthUnit = 'cm';
    const u = rest[i];
    if (u?.t === 'unit') {
      unit = u.unit; i += 1;
      if (lang === 'en') {
        const afterHalf = consumeEnglishHalf(rest, i);
        if (afterHalf !== i) { n.value += 0.5; i = afterHalf; }
      } else {
        const half = rest[i];
        if (half?.t === 'word' && half.w === 'rưỡi') { n.value += 0.5; i += 1; }
      }
    }
    measures.push({ dim: pendingDim, length: { value: n.value, unit } });
    pendingDim = null;
  }
  if (pendingDim !== null) return { ok: false, reason: 'missing-dimension', text, detail: `no number after ${pendingDim}` };
  return shapeIntent(head.shape, measures, text);
}

function describe(t: Token): string {
  return t.t === 'word' ? t.w : t.t;
}

/** Colour and simple commands take no arguments: a stray number or dimension means mis-recognition. */
function strict(rest: readonly Token[], text: string): ParseResult | null {
  const extra = rest[0];
  return extra ? { ok: false, reason: 'unknown', text, detail: `unexpected "${describe(extra)}"` } : null;
}

function shapeIntent(shape: ShapeIntent['shape'], m: readonly Measured[], text: string): ParseResult {
  const fail = (detail: string): ParseResult => ({ ok: false, reason: 'missing-dimension', text, detail });
  const tooMany = (): ParseResult => ({ ok: false, reason: 'ambiguous', text, detail: 'too many sizes' });
  switch (shape) {
    case 'curve':
      return m.length === 0 ? { ok: true, intent: { kind: 'shape', shape }, text } : tooMany();
    case 'triangle': case 'ellipse': case 'star': case 'heart': case 'diamond': case 'hexagon':
    case 'arrow': case 'crescent': case 'cloud': case 'pumpkin': case 'ghost': case 'apple': case 'orange': case 'halloween': {
      if (m.length === 0) return { ok: true, intent: { kind: 'shape', shape }, text };
      if (shape === 'ellipse' && m.length === 2) {
        const width = m.find((q) => q.dim === 'width');
        const height = m.find((q) => q.dim === 'height');
        if (!width || !height) return fail('missing width or height');
        return { ok: true, intent: { kind: 'shape', shape, width: width.length, height: height.length }, text };
      }
      if (m.length > 1) return tooMany();
      if (m[0]!.dim !== null && m[0]!.dim !== 'height') return fail('missing height');
      return { ok: true, intent: { kind: 'shape', shape, size: m[0]!.length }, text };
    }
    case 'circle': {
      if (m.length === 0) return { ok: true, intent: { kind: 'shape', shape }, text };
      if (m.length > 1) return tooMany();
      const { dim, length } = m[0]!;
      if (dim !== null && dim !== 'radius' && dim !== 'diameter') return fail('circle takes radius or diameter');
      const radius = dim === 'diameter' ? { ...length, value: length.value / 2 } : length;
      return { ok: true, intent: { kind: 'shape', shape, radius }, text };
    }
    case 'square': {
      if (m.length === 0) return { ok: true, intent: { kind: 'shape', shape }, text };
      if (m.length > 1) return tooMany();
      return { ok: true, intent: { kind: 'shape', shape, side: m[0]!.length }, text };
    }
    case 'line': {
      if (m.length === 0) return { ok: true, intent: { kind: 'shape', shape }, text };
      if (m.length > 1) return tooMany();
      return { ok: true, intent: { kind: 'shape', shape, length: m[0]!.length }, text };
    }
    case 'rect': {
      if (m.length === 0) return { ok: true, intent: { kind: 'shape', shape }, text };
      if (m.length > 2) return tooMany();
      if (m.length === 1) return fail(m[0]!.dim === 'height' ? 'missing width' : 'missing height');
      const [a, b] = m as [Measured, Measured];
      if (a.dim !== null && a.dim === b.dim) return tooMany();
      // "dài … rộng …" names the long side first: dài = horizontal, rộng = vertical.
      const longThenWide = (x: Measured, y: Measured) => x.dim === 'long' && y.dim === 'width';
      let width: Length; let height: Length;
      if (longThenWide(a, b)) { width = a.length; height = b.length; }
      else if (longThenWide(b, a)) { width = b.length; height = a.length; }
      else if (a.dim === 'height' || b.dim === 'width' || b.dim === 'long') { width = b.length; height = a.length; }
      else { width = a.length; height = b.length; }
      return { ok: true, intent: { kind: 'shape', shape, width, height }, text };
    }
  }
}

/** What the app is showing when an utterance arrives; decides which reading of a misheard phrase makes sense. */
export interface RescueContext {
  readonly settingsOpen: boolean;
}

/**
 * Context rescue (owner 2026-12-04): when an utterance holds one of the key words "setting(s)", "click" or "ok/okay",
 * the key word decides, whatever else was heard around it ("yellow setting", "high okay", "blue click undo").
 * "setting(s)" closes Settings while it is open and opens it otherwise ("open" / "close" next to it say which way);
 * then "click", then "okay". A parse that already succeeded is kept, except a bare "settings" while Settings is open,
 * which closes it. Utterances longer than RESCUE_MAX_WORDS are conversation and are left alone.
 */
export const RESCUE_MAX_WORDS = 6;

export function rescueCommand(parse: ParseResult, lang: VoiceLanguage, ctx: RescueContext): ParseResult | null {
  if (lang !== 'en') return null;
  const words = normaliseText(parse.text).filter((w) => w !== UNKNOWN_TOKEN);
  if (words.length === 0 || words.length > RESCUE_MAX_WORDS) return null;
  const hasSettings = words.includes('setting') || words.includes('settings');
  const settingsKind = words.includes('open') ? 'settings-open'
    : words.includes('close') || words.includes('done') ? 'settings-close'
      : ctx.settingsOpen ? 'settings-close' : 'settings-open';
  if (parse.ok) {
    if (parse.intent.kind === 'settings-open' && settingsKind === 'settings-close') {
      return { ok: true, intent: { kind: 'settings-close' }, text: parse.text };
    }
    return null;
  }
  const intent: VoiceIntent | null = hasSettings ? { kind: settingsKind }
    : words.includes('click') ? { kind: 'place' }
      : words.includes('ok') || words.includes('okay') ? { kind: 'modal-select' }
        : null;
  return intent === null ? null : { ok: true, intent, text: parse.text };
}
