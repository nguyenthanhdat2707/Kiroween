import { buildSpeakerProfile, CONSTANTS, type Mfcc12, type SpeakerProfile } from '@vj/dsp';
import type { VoiceLanguage } from '../model/voiceIntent.ts';
import {
  CORE_COMMAND_SET, type CoreVoiceCommand, type StoredTaughtTemplate, type VoiceTeachData,
} from '../model/voiceTeach.ts';
import type { StorageLike } from './store.ts';

export const VOICE_TEACH_KEY = 'ghostbrush.voiceTeach';

const { CEPSTRUM_COUNT } = CONSTANTS.dsp;

export interface VoiceTeachStore {
  load(): VoiceTeachData;
  save(data: VoiceTeachData): void;
  delete(): void;
}

export const EMPTY_VOICE_TEACH: VoiceTeachData = {
  version: 1,
  templates: { vi: [], en: [] },
  speakerProfile: null,
  speakerOnly: false,
  speakerMargin: 1,
};

function isFiniteNumber(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

function isMfcc12(x: unknown): x is Mfcc12 {
  return Array.isArray(x) && x.length === CEPSTRUM_COUNT && x.every(isFiniteNumber);
}

function isMfccSeq(x: unknown): x is readonly Mfcc12[] {
  return Array.isArray(x) && x.length > 0 && x.every(isMfcc12);
}

function parseTemplate(raw: unknown): StoredTaughtTemplate | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r['command'] !== 'string' || !CORE_COMMAND_SET.has(r['command'])) return null;
  if (!Array.isArray(r['takes']) || r['takes'].length < 2 || !r['takes'].every(isMfccSeq)) return null;
  if (!isFiniteNumber(r['intraDistance']) || !isFiniteNumber(r['rejectThreshold']) || r['rejectThreshold'] <= 0) return null;
  const voicedTakes = Array.isArray(r['voicedTakes'])
    ? r['voicedTakes'].filter((seq): seq is readonly Mfcc12[] => Array.isArray(seq) && seq.every(isMfcc12))
    : [];
  return {
    command: r['command'] as CoreVoiceCommand,
    takes: r['takes'] as readonly (readonly Mfcc12[])[],
    intraDistance: r['intraDistance'],
    rejectThreshold: r['rejectThreshold'],
    voicedTakes,
  };
}

function parseSpeakerProfile(raw: unknown): SpeakerProfile | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (!isMfcc12(r['mean']) || !isMfcc12(r['variance'])) return null;
  if (!r['variance'].every((v) => v > 0)) return null;
  if (!isFiniteNumber(r['threshold']) || r['threshold'] <= 0) return null;
  if (!isFiniteNumber(r['takeCount']) || !isFiniteNumber(r['frameCount'])) return null;
  return {
    mean: r['mean'],
    variance: r['variance'],
    threshold: r['threshold'],
    takeCount: r['takeCount'],
    frameCount: r['frameCount'],
  };
}

function parseVoiceTeach(raw: string): VoiceTeachData | null {
  let obj: unknown;
  try { obj = JSON.parse(raw); } catch { return null; }
  if (typeof obj !== 'object' || obj === null) return null;
  const r = obj as Record<string, unknown>;
  if (r['version'] !== 1) return null;
  const tplRaw = r['templates'];
  if (typeof tplRaw !== 'object' || tplRaw === null) return null;
  const t = tplRaw as Record<string, unknown>;
  const parseList = (list: unknown): StoredTaughtTemplate[] =>
    Array.isArray(list) ? list.map(parseTemplate).filter((x): x is StoredTaughtTemplate => x !== null) : [];
  const vi = parseList(t['vi']);
  const en = parseList(t['en']);
  const speakerProfile = r['speakerProfile'] === null ? null : parseSpeakerProfile(r['speakerProfile']);
  const speakerOnly = typeof r['speakerOnly'] === 'boolean' && speakerProfile !== null ? r['speakerOnly'] : false;
  const speakerMargin = isFiniteNumber(r['speakerMargin']) && r['speakerMargin'] >= 0.4 && r['speakerMargin'] <= 3
    ? r['speakerMargin'] : 1;
  return { version: 1, templates: { vi, en }, speakerProfile, speakerOnly, speakerMargin };
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000;
const compactSeq = (seq: readonly Mfcc12[]): readonly Mfcc12[] =>
  seq.map((f) => f.map(round3) as unknown as Mfcc12);

function compactData(d: VoiceTeachData): VoiceTeachData {
  const compactTpl = (t: StoredTaughtTemplate): StoredTaughtTemplate => ({
    command: t.command,
    takes: t.takes.map(compactSeq),
    intraDistance: round3(t.intraDistance),
    rejectThreshold: round3(t.rejectThreshold),
    voicedTakes: t.voicedTakes.map(compactSeq),
  });
  const safeMargin = isFiniteNumber(d.speakerMargin) ? Math.max(0.4, Math.min(3, d.speakerMargin)) : 1;
  return {
    version: 1,
    templates: {
      vi: d.templates.vi.map(compactTpl),
      en: d.templates.en.map(compactTpl),
    },
    speakerProfile: d.speakerProfile === null ? null : {
      mean: d.speakerProfile.mean.map(round3) as unknown as Mfcc12,
      variance: d.speakerProfile.variance.map(round3) as unknown as Mfcc12,
      threshold: round3(d.speakerProfile.threshold),
      takeCount: d.speakerProfile.takeCount,
      frameCount: d.speakerProfile.frameCount,
    },
    speakerOnly: d.speakerProfile !== null && d.speakerOnly,
    speakerMargin: round3(safeMargin),
  };
}

/** Recompute the speaker profile from all saved teaching takes across both languages. */
export function rebuildSpeakerProfile(templates: Readonly<Record<VoiceLanguage, readonly StoredTaughtTemplate[]>>): SpeakerProfile | null {
  const allVoiced = [...templates.vi, ...templates.en].flatMap((t) => t.voicedTakes);
  return buildSpeakerProfile(allVoiced);
}

export function createVoiceTeachStore(storage: StorageLike | null, key = VOICE_TEACH_KEY): VoiceTeachStore {
  return {
    load() {
      if (storage === null) return EMPTY_VOICE_TEACH;
      try {
        const raw = storage.getItem(key);
        if (raw === null) return EMPTY_VOICE_TEACH;
        const parsed = parseVoiceTeach(raw);
        if (parsed !== null) return parsed;
        storage.removeItem(key);
        return EMPTY_VOICE_TEACH;
      } catch {
        return EMPTY_VOICE_TEACH;
      }
    },
    save(data) {
      if (storage === null) return;
      try {
        storage.setItem(key, JSON.stringify(compactData(data)));
      } catch {
        /* localStorage quota/private-mode: keep in memory for this session */
      }
    },
    delete() {
      if (storage === null) return;
      try { storage.removeItem(key); } catch { /* ignore */ }
    },
  };
}
