// Task 6.7 — silence segment summary (R1.2, R1.3, R1.15). Pure, no DOM.
// Silence_Level = FLOOR_SEED_PERCENTILE of the Frame_Energy; Neutral_Pose and the mouth-closed baseline are medians of
// the faceFound samples. Fewer than FACE_FOUND_MIN found faces saves no Neutral_Pose.
import type { Mouth, Pose } from '@vj/contracts';
import { CONSTANTS, percentileNearestRank } from '@vj/dsp';
import type { HeadSample } from '@vj/vision';

const { FACE_FOUND_MIN } = CONSTANTS.calibration;
const { FLOOR_SEED_PERCENTILE, NOISE_WARN_DBFS } = CONSTANTS.gate;

export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN;
  const s = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export type SilenceSummary =
  | Readonly<{
      ok: true;
      silenceLevelDb: number;
      noisy: boolean;
      faceFraction: number;
      neutralPose: Pose;
      mouthBaseline: Mouth;
    }>
  | Readonly<{ ok: false; reason: 'no-audio' | 'face-not-found'; faceFraction: number; silenceLevelDb: number | null }>;

export function summarizeSilence(energiesDb: readonly number[], faces: readonly HeadSample[]): SilenceSummary {
  const found = faces.filter((f) => f.faceFound);
  const faceFraction = faces.length === 0 ? 0 : found.length / faces.length;
  const level = energiesDb.length === 0 ? NaN : percentileNearestRank(energiesDb, FLOOR_SEED_PERCENTILE);
  const silenceLevelDb = Number.isFinite(level) ? level : null;
  if (silenceLevelDb === null) return { ok: false, reason: 'no-audio', faceFraction, silenceLevelDb };
  if (faceFraction < FACE_FOUND_MIN) return { ok: false, reason: 'face-not-found', faceFraction, silenceLevelDb };
  return {
    ok: true,
    silenceLevelDb,
    noisy: silenceLevelDb > NOISE_WARN_DBFS,
    faceFraction,
    neutralPose: { yawDeg: median(found.map((f) => f.yawDeg)), pitchDeg: median(found.map((f) => f.pitchDeg)) },
    mouthBaseline: {
      jawOpen: median(found.map((f) => f.jawOpen)),
      mouthStretch: median(found.map((f) => f.mouthStretch)),
      mouthPucker: median(found.map((f) => f.mouthPucker)),
    },
  };
}

/** Peak of each mouth channel above the baseline over `faces` (negative peaks clamp to 0). */
export function mouthPeakOverBaseline(faces: readonly HeadSample[], baseline: Mouth): Mouth | null {
  const found = faces.filter((f) => f.faceFound);
  if (found.length === 0) return null;
  const peak = (k: keyof Mouth): number => Math.max(0, Math.max(...found.map((f) => f[k])) - baseline[k]);
  return { jawOpen: peak('jawOpen'), mouthStretch: peak('mouthStretch'), mouthPucker: peak('mouthPucker') };
}

/** Comfortable_Amplitude (R1.8): the per-channel median of the burst peaks. */
export function comfortableAmplitude(peaks: readonly Mouth[]): Mouth {
  const m = (k: keyof Mouth): number => {
    const v = median(peaks.map((p) => p[k]));
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  };
  return { jawOpen: m('jawOpen'), mouthStretch: m('mouthStretch'), mouthPucker: m('mouthPucker') };
}
