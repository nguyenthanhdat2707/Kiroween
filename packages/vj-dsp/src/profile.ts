import type { AudioProfile, ClassScores, Mfcc12, ProfileResult } from './types.ts';
import { CONSTANTS } from './constants.ts';

export const AUDIO_COMMANDS = ['PLACE', 'CLUTCH', 'CANCEL'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isMfcc(value: unknown): value is Mfcc12 {
  return Array.isArray(value) && value.length === CONSTANTS.dsp.CEPSTRUM_COUNT && value.every(isFiniteNumber);
}

function isClassScores(value: unknown): value is ClassScores {
  return Array.isArray(value) && value.length === AUDIO_COMMANDS.length && value.every(isFiniteNumber);
}

function parameters(profile: AudioProfile): AudioProfile {
  return {
    schemaVersion: profile.schemaVersion,
    classes: profile.classes.map(({ command, label }) => ({ command, label })),
    model: { means: profile.model.means, variance: profile.model.variance },
    d2P95: profile.d2P95,
    trainingBurstCounts: profile.trainingBurstCounts,
    silenceLevelDb: profile.silenceLevelDb,
    lowSeparabilityFlag: profile.lowSeparabilityFlag,
  };
}

export function serializeProfile(profile: AudioProfile): string {
  return JSON.stringify(parameters(profile));
}

export function parseProfile(json: string): ProfileResult {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Invalid profile JSON' };
  }
  if (!isRecord(value) || value.schemaVersion !== 2) return { ok: false, error: 'Unsupported profile schema' };
  const { classes, model, d2P95, trainingBurstCounts, silenceLevelDb, lowSeparabilityFlag } = value;
  if (!Array.isArray(classes) || classes.length !== AUDIO_COMMANDS.length ||
      !AUDIO_COMMANDS.every((command, i) => {
        const sound: unknown = classes[i];
        return isRecord(sound) && sound.command === command && typeof sound.label === 'string' &&
          sound.label.trim().length > 0;
      })) return { ok: false, error: 'Invalid sound classes' };
  if (!isRecord(model) || !Array.isArray(model.means) || model.means.length !== AUDIO_COMMANDS.length ||
      !model.means.every(isMfcc) || !isMfcc(model.variance) || !model.variance.every((v) => v > 0)) {
    return { ok: false, error: 'Invalid Gaussian model' };
  }
  if (!isClassScores(d2P95) || !d2P95.every((distance) => distance >= 0) ||
      !isClassScores(trainingBurstCounts) || !trainingBurstCounts.every((count) =>
        Number.isSafeInteger(count) && count >= CONSTANTS.calibration.TEACH_BURSTS,
      ) || !isFiniteNumber(silenceLevelDb) || typeof lowSeparabilityFlag !== 'boolean') {
    return { ok: false, error: 'Invalid calibration parameters' };
  }
  return { ok: true, profile: parameters({
    schemaVersion: 2,
    classes: classes.map((sound, i) => ({ command: AUDIO_COMMANDS[i], label: sound.label })),
    model: { means: model.means, variance: model.variance },
    d2P95, trainingBurstCounts, silenceLevelDb, lowSeparabilityFlag,
  }) };
}
