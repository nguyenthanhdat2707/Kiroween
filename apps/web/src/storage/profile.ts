// Task 6.7 — composite schema-2 Profile validation (R1.9–R1.11, R12.7). Pure, no DOM.
// The audio part is validated by `@vj/dsp` parseProfile; this module adds the head and mouth parameters the web
// composes onto it (ARCHITECTURE-v2 "Profile, MouthAmplitude, StageBounds, NeutralPose"). Only parameters are kept.
import type { Mouth, Pose } from '@vj/contracts';
import { parseProfile, serializeProfile } from '@vj/dsp';
import type { Profile } from '../model/index.ts';

export type WebProfileResult =
  | Readonly<{ ok: true; profile: Profile }>
  | Readonly<{ ok: false; error: string }>;

export interface Settings {
  readonly reducedMotion: boolean;
}

export const DEFAULT_SETTINGS: Settings = Object.freeze({ reducedMotion: false });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function asPose(v: unknown): Pose | null {
  if (!isRecord(v) || !finite(v.yawDeg) || !finite(v.pitchDeg)) return null;
  return { yawDeg: v.yawDeg, pitchDeg: v.pitchDeg };
}

/** Blendshape scores live in [0, 1]; baselines and amplitudes are therefore in [0, 1] too. */
function asMouth(v: unknown): Mouth | null {
  if (!isRecord(v)) return null;
  const { jawOpen, mouthStretch, mouthPucker } = v;
  const unit = (x: unknown): x is number => finite(x) && x >= 0 && x <= 1;
  if (!unit(jawOpen) || !unit(mouthStretch) || !unit(mouthPucker)) return null;
  return { jawOpen, mouthStretch, mouthPucker };
}

/** Parameters only: drops any extra key (raw samples, frames) a caller may have attached (R1.9). */
function webParameters(audio: Profile, neutralPose: Pose, mouthBaseline: Mouth, comfortableAmplitude: Mouth): Profile {
  return {
    ...audio,
    neutralPose: { yawDeg: neutralPose.yawDeg, pitchDeg: neutralPose.pitchDeg },
    mouthBaseline: { ...mouthBaseline },
    comfortableAmplitude: { ...comfortableAmplitude },
  };
}

export function serializeWebProfile(p: Profile): string {
  const audio: unknown = JSON.parse(serializeProfile(p));
  return JSON.stringify({
    ...(isRecord(audio) ? audio : {}),
    neutralPose: { yawDeg: p.neutralPose.yawDeg, pitchDeg: p.neutralPose.pitchDeg },
    mouthBaseline: { jawOpen: p.mouthBaseline.jawOpen, mouthStretch: p.mouthBaseline.mouthStretch, mouthPucker: p.mouthBaseline.mouthPucker },
    comfortableAmplitude: {
      jawOpen: p.comfortableAmplitude.jawOpen,
      mouthStretch: p.comfortableAmplitude.mouthStretch,
      mouthPucker: p.comfortableAmplitude.mouthPucker,
    },
  });
}

/** Never throws (R1.11): a wrong shape or schema version is `ok: false` with a reason for the message. */
export function parseWebProfile(json: string): WebProfileResult {
  const audio = parseProfile(json);
  if (!audio.ok) return { ok: false, error: audio.error };
  let value: unknown;
  try { value = JSON.parse(json); } catch { return { ok: false, error: 'Invalid profile JSON' }; }
  if (!isRecord(value)) return { ok: false, error: 'Invalid profile JSON' };
  const neutralPose = asPose(value.neutralPose);
  if (neutralPose === null) return { ok: false, error: 'Missing or invalid neutral pose' };
  const mouthBaseline = asMouth(value.mouthBaseline);
  const comfortableAmplitude = asMouth(value.comfortableAmplitude);
  if (mouthBaseline === null || comfortableAmplitude === null) return { ok: false, error: 'Missing or invalid mouth calibration' };
  const base: Profile = { ...audio.profile, neutralPose, mouthBaseline, comfortableAmplitude };
  return { ok: true, profile: webParameters(base, neutralPose, mouthBaseline, comfortableAmplitude) };
}

/** True when `p` survives its own round trip, i.e. it is a valid Profile (used before saving). */
export function isValidWebProfile(p: Profile): boolean {
  try { return parseWebProfile(serializeWebProfile(p)).ok; } catch { return false; }
}

export function serializeSettings(s: Settings): string {
  return JSON.stringify({ reducedMotion: s.reducedMotion });
}

export function parseSettings(json: string): Settings | null {
  let value: unknown;
  try { value = JSON.parse(json); } catch { return null; }
  if (!isRecord(value) || typeof value.reducedMotion !== 'boolean') return null;
  return { reducedMotion: value.reducedMotion };
}
