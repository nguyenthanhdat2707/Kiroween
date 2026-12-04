// v10 B.2: how much the takes of one taught sound differ. Lives in audio/ because it value-imports the DTW functions from
// @vj/dsp (model/ may only use `import type`).
import { dtwDistance, normalizeCepstralMean, type Mfcc12 } from '@vj/dsp';
import { TEACH_MAX_TAKE_DISTANCE } from '../model/voiceTeach.ts';

export type TakeSpread =
  | Readonly<{ ok: true; maxDistance: number }>
  | Readonly<{ ok: false; maxDistance: number; reason: 'unusable' | 'too-different' }>;

/** Largest pairwise distance between the takes, and whether it is within TEACH_MAX_TAKE_DISTANCE. */
export function takeSpread(rawTakes: readonly (readonly Mfcc12[])[], maxDistance = TEACH_MAX_TAKE_DISTANCE): TakeSpread {
  const takes = rawTakes.map((t) => normalizeCepstralMean(t)).filter((t): t is readonly Mfcc12[] => t !== null && t.length > 0);
  if (takes.length < 2) return { ok: false, maxDistance: Infinity, reason: 'unusable' };
  let worst = 0;
  for (let i = 0; i < takes.length; i++) {
    for (let j = i + 1; j < takes.length; j++) {
      const d = dtwDistance(takes[i]!, takes[j]!);
      if (!Number.isFinite(d)) return { ok: false, maxDistance: Infinity, reason: 'unusable' };
      if (d > worst) worst = d;
    }
  }
  return worst <= maxDistance ? { ok: true, maxDistance: worst } : { ok: false, maxDistance: worst, reason: 'too-different' };
}
