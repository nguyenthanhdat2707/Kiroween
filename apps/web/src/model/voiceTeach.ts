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

/**
 * v10 B.2: a taught sound is accepted when its takes resemble each other, not when it matches a reference word.
 * Largest allowed pairwise DTW distance (mean Euclidean distance of mean-normalised c1..c12). Measured scale on the
 * Hillenbrand spike set: unrelated sounds sit at about 15-27 (10th percentile 15), so 10 rejects clearly different
 * sounds and passes takes that are roughly alike. Not yet tuned on a real laptop microphone.
 */
export const TEACH_MAX_TAKE_DISTANCE = 10;

/** Longest taught sound in ms (v10 B.3; was 1.6 s). Normal-mode recognition of taught templates accepts the same length. */
export const TEACH_MAX_MS = 2000;
/** Segments are built from 10 ms hops, so this is the longest taught segment in frames. */
export const TEACH_MAX_FRAMES = TEACH_MAX_MS / 10;

/** Frame statistics of one recorded sound (dB values are relative to the room-noise floor measured before it). */
export interface TakeStats {
  readonly frames: number;
  readonly voicedFrames: number;
  /** Frames at least TEACH_LOUD_FRAME_DB above the room noise (10 ms each). */
  readonly loudFrames?: number;
  /** Loudest frame above the room noise. */
  readonly peakAboveFloorDb: number;
  /** Loudest frame minus the median frame: ~0 for stationary noise, large for a click or a word. */
  readonly peakAboveMedianDb: number;
  /** Median spectral flatness of the frames (1 = white noise); null when never measured. */
  readonly flatnessMedian: number | null;
}

/** A voiced sound needs at least this many voiced frames (also the speaker-enrollment minimum). */
export const TEACH_MIN_VOICED_FRAMES = 4;
/** A frame counts as sound when it is this far above the room noise (dB). */
export const TEACH_LOUD_FRAME_DB = 6;
/** Minimum amount of sound in a take (ms of frames >= TEACH_LOUD_FRAME_DB above the floor). */
export const TEACH_MIN_SOUND_MS = 120;
/** Round 4: a take is stationary noise only when its loudest frame is below this above the floor ... (dB) */
export const TEACH_MIN_UNVOICED_PEAK_DB = 10;
/** ... AND it never rises more than this above its own median frame (dB), and has no voiced frames. */
export const TEACH_MIN_ONSET_PEAK_DB = 3;
/**
 * A taught template never accepts a sound farther than this from its takes (DTW distance). Loosely taught words can
 * have a large own-spread, which would make the derived reject threshold accept almost anything; unrelated sounds sit
 * at about 15-27, so this keeps normal-mode matching selective. Only ever lowers the derived threshold.
 */
export const TEACH_MAX_REJECT_THRESHOLD = 15;

export type TakeQuality = Readonly<{ ok: true }> | Readonly<{ ok: false; reason: string }>;

/**
 * Round 4: permissive. A take needs about 120 ms of sound above the room noise; it is refused as background noise only when
 * it is obviously stationary (energy never rises clearly above the floor or its own median, and nothing is voiced).
 * Never refused for lack of pitch. Pure.
 */
export function assessTakeQuality(stats: TakeStats | undefined): TakeQuality {
  if (stats === undefined) return { ok: true };
  if (stats.loudFrames !== undefined && stats.loudFrames * 10 < TEACH_MIN_SOUND_MS) {
    return {
      ok: false,
      reason: `Too short: only ${stats.loudFrames * 10} ms of sound (need ${TEACH_MIN_SOUND_MS} ms). Say it a little longer or louder.`,
    };
  }
  if (stats.voicedFrames >= TEACH_MIN_VOICED_FRAMES) return { ok: true };
  if (stats.peakAboveFloorDb < TEACH_MIN_UNVOICED_PEAK_DB && stats.peakAboveMedianDb < TEACH_MIN_ONSET_PEAK_DB) {
    return { ok: false, reason: 'That sounds like steady background noise — make a clear sound a bit louder than the room.' };
  }
  return { ok: true };
}
