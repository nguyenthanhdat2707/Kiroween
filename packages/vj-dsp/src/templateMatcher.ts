import { CONSTANTS } from './constants.ts';
import { dtwDistance, normalizeCepstralMean, type MfccSequence } from './dtw.ts';
import type { CommandTemplate } from './enrollment.ts';
import type { Command } from './types.ts';

export type TemplateMatch = Readonly<{ distance: number; secondBestDistance: number }> & (
  | Readonly<{ ok: true; command: Command }>
  | Readonly<{ ok: false; reason: 'unknown-sound' | 'ambiguous'; closestCommand: Command | null }>
);

/** Classify one segmented burst. Scores use the nearest individual take for each command. */
export function matchTemplates(input: MfccSequence, templates: readonly CommandTemplate[]): TemplateMatch {
  const take = normalizeCepstralMean(input);
  const ranked = take ? templates.map(({ command, rejectThreshold, takes }) => ({
    command,
    rejectThreshold,
    distance: Math.min(...takes.map((other) => dtwDistance(take, other))),
  })).filter(({ distance }) => Number.isFinite(distance)).sort((a, b) => a.distance - b.distance) : [];

  const nearest = ranked[0];
  const distance = nearest?.distance ?? Infinity;
  const secondBestDistance = ranked.find(({ command }) => command !== nearest?.command)?.distance ?? Infinity;
  if (!nearest || !(distance <= nearest.rejectThreshold)) {
    return { ok: false, reason: 'unknown-sound', closestCommand: nearest?.command ?? null, distance, secondBestDistance };
  }
  if (distance === secondBestDistance || secondBestDistance < CONSTANTS.enroll.MARGIN_FACTOR * distance) {
    return { ok: false, reason: 'ambiguous', closestCommand: nearest.command, distance, secondBestDistance };
  }
  return { ok: true, command: nearest.command, distance, secondBestDistance };
}
