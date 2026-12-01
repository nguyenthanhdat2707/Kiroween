import type { SpeakerProfile, TaughtWordTemplate } from '@vj/dsp';
import type { VoiceLanguage } from './voiceIntent.ts';

/** The 9 core commands supported by Voice Teaching ("Dạy giọng"). */
export type CoreVoiceCommand =
  | 'place' | 'confirm' | 'cancel' | 'undo' | 'redo' | 'hold' | 'release' | 'rest' | 'resume';

export const TEACH_TAKES_REQUIRED = 3;
export const SPEAKER_GATE_MIN_COMMANDS = 4;

export interface CoreCommandSpec {
  readonly id: CoreVoiceCommand;
  readonly vi: string;
  readonly en: string;
  readonly viMeaning: string;
  readonly enMeaning: string;
}

export const CORE_VOICE_COMMANDS: readonly CoreCommandSpec[] = [
  { id: 'place', vi: 'chốt', en: 'click', viMeaning: 'chọn nút / đặt điểm', enMeaning: 'press button / place point' },
  { id: 'confirm', vi: 'xong', en: 'done', viMeaning: 'kết thúc hình hoặc nét', enMeaning: 'finish shape or stroke' },
  { id: 'cancel', vi: 'hủy', en: 'cancel', viMeaning: 'bỏ nét dở / đóng bảng', enMeaning: 'drop draft / close panel' },
  { id: 'undo', vi: 'hoàn tác', en: 'undo', viMeaning: 'xoá hình vừa vẽ', enMeaning: 'undo last shape' },
  { id: 'redo', vi: 'làm lại', en: 'redo', viMeaning: 'khôi phục hình vừa xoá', enMeaning: 'redo undone shape' },
  { id: 'hold', vi: 'giữ', en: 'hold', viMeaning: 'khoá con trỏ đứng yên', enMeaning: 'lock cursor in place' },
  { id: 'release', vi: 'thả', en: 'release', viMeaning: 'mở khoá con trỏ', enMeaning: 'unlock cursor' },
  { id: 'rest', vi: 'tạm nghỉ', en: 'rest', viMeaning: 'tạm dừng mọi lệnh', enMeaning: 'pause all commands' },
  { id: 'resume', vi: 'tiếp tục', en: 'resume', viMeaning: 'tiếp tục vẽ', enMeaning: 'resume drawing' },
];

export const CORE_COMMAND_SET: ReadonlySet<string> = new Set(CORE_VOICE_COMMANDS.map((c) => c.id));

export function coreCommandPhrase(id: CoreVoiceCommand, lang: VoiceLanguage): string {
  const spec = CORE_VOICE_COMMANDS.find((c) => c.id === id);
  if (!spec) return id;
  return lang === 'en' ? spec.en : spec.vi;
}

export type StoredTaughtTemplate = TaughtWordTemplate<CoreVoiceCommand> & Readonly<{
  /** Mean/raw voiced MFCC frames (c1..c12) from the teaching takes, kept as numbers to rebuild the speaker profile. */
  readonly voicedTakes: readonly (readonly (readonly [
    number, number, number, number, number, number,
    number, number, number, number, number, number,
  ])[])[];
}>;

export interface VoiceTeachData {
  readonly version: 1;
  readonly templates: Readonly<Record<VoiceLanguage, readonly StoredTaughtTemplate[]>>;
  readonly speakerProfile: SpeakerProfile | null;
  readonly speakerOnly: boolean;
  /** Multiplier applied to speakerProfile.threshold (default 1.0). */
  readonly speakerMargin: number;
}
