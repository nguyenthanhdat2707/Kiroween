// v8 voice phrases: Tô màu (fill), the colour fix "màu xanh" → blue, the settings phrases, and the coverage audit.
// Validates: docs/spec-debate/v8/PROPOSAL-fill-tool.md (Voice: "tô màu" / "đổ màu" select the tool; "xanh" maps to BLUE;
//            every top-row and bottom-row control reachable by a spoken phrase) and
//            docs/spec-debate/v8/VOICE-COVERAGE.md (the phrase table this file checks, row by row).
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import { describe, expect, it } from 'vitest';
import { VOICE_GRAMMAR, parseVoiceCommand } from '../../src/core/voiceIntent.ts';

describe('v8 Tô màu (fill) phrases', () => {
  // Validates: PROPOSAL-fill-tool.md Voice ("tô màu" / "đổ màu" select the tool), VOICE-COVERAGE.md bottom row
  it.each(['tô màu', 'đổ màu'])('"%s" parses to the fill tool intent', (text) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: true, intent: { kind: 'fill' } });
  });

  // Validates: VOICE-COVERAGE.md English phrases for control:tool:Fill
  it('"fill" (English) parses to the fill tool intent', () => {
    expect(parseVoiceCommand('fill', 'en')).toMatchObject({ ok: true, intent: { kind: 'fill' } });
  });
});

describe('v8 colour words', () => {
  // Validates: PROPOSAL-fill-tool.md Voice ("xanh" alone maps to BLUE), VOICE-COVERAGE.md control:colour:#2563EB
  it('"màu xanh" parses to colour blue', () => {
    expect(parseVoiceCommand('màu xanh')).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'blue' } });
  });

  // Validates: PROPOSAL-fill-tool.md ("xanh lá" stays green), VOICE-COVERAGE.md control:colour:#16A34A
  it('"màu xanh lá" parses to colour green', () => {
    expect(parseVoiceCommand('màu xanh lá')).toMatchObject({ ok: true, intent: { kind: 'colour', colour: 'green' } });
  });
});

describe('v8 settings phrases', () => {
  // Validates: VOICE-COVERAGE.md / settings window (owner 2026-12-02): each settings phrase maps to its item intent
  it.each([
    ['mở cài đặt', 'settings-open'],
    ['đóng cài đặt', 'settings-close'],
    ['cuộn xuống', 'settings-down'],
    ['lưới chấm', 'set-grid'],
    ['độ nhạy', 'set-sensitivity'],
    ['đảo chiều', 'set-invert'],
  ])('"%s" parses to %s', (text, kind) => {
    expect(parseVoiceCommand(text)).toMatchObject({ ok: true, intent: { kind } });
  });
});

describe('v8 coverage audit (VOICE-COVERAGE.md)', () => {
  // Validates: VOICE-COVERAGE.md Top row and Bottom row, every Vietnamese phrase in the table parses ok.
  // The English column is covered by the existing English tests in voiceIntent.test.ts and wordsCard.test.ts.
  const COVERAGE_VI: readonly string[] = [
    // Top row
    'căn giữa', 'di chuyển', 'đường thẳng', 'đoạn thẳng', 'hình tròn', 'vòng tròn', 'hình chữ nhật', 'chữ nhật',
    'bút chì', 'vẽ tự do', 'bút vẽ', 'hình mẫu', 'hoàn tác', 'quay lại', 'hủy', 'huỷ', 'làm lại',
    'giữ', 'giữ trỏ', 'khóa con trỏ', 'khoá con trỏ', 'thả', 'thả trỏ', 'mở khóa', 'mở khoá',
    'xuất ảnh', 'lưu ảnh', 'xuất hình', 'tạm nghỉ', 'tiếp tục', 'bật hướng dẫn', 'tắt hướng dẫn',
    // Bottom row: colours (màu + colour name)
    'màu cam', 'màu tím', 'màu xanh lá', 'màu xanh lá cây', 'màu lục', 'màu đen', 'màu đỏ', 'màu xanh',
    'màu xanh dương', 'màu xanh nước biển', 'màu xanh da trời', 'màu lam', 'màu vàng', 'màu hồng',
    // Bottom row: widths
    'nét mảnh', 'nét nhỏ', 'nét vừa', 'nét đậm', 'nét to', 'nét dày', 'nét rất đậm', 'nét rất to',
    // Bottom row: tools
    'tô màu', 'đổ màu', 'tẩy hình', 'tẩy nét',
  ];

  it.each(COVERAGE_VI)('"%s" (VOICE-COVERAGE.md) parses ok', (text) => {
    expect(parseVoiceCommand(text).ok, text).toBe(true);
  });

  // Validates: VOICE-COVERAGE.md ("Existing + Added" rows): every phrase the table lists is in the closed grammar too,
  // so the ASR can output it. Words are the whole phrase, not split, because VOICE_GRAMMAR holds whole phrases.
  it.each(COVERAGE_VI)('"%s" is an entry of VOICE_GRAMMAR', (text) => {
    expect(VOICE_GRAMMAR, text).toContain(text);
  });

  // Validates: PROPOSAL-fill-tool.md Voice (the new settings phrases and the fill and colour words are in the closed grammar)
  it.each(['tô màu', 'đổ màu', 'màu xanh', 'màu xanh lá', 'mở cài đặt', 'đóng cài đặt', 'cuộn xuống', 'lưới chấm', 'độ nhạy', 'đảo chiều'])(
    'the v8 phrase "%s" is a whole VOICE_GRAMMAR entry',
    (text) => {
      expect(VOICE_GRAMMAR).toContain(text);
    },
  );
});
