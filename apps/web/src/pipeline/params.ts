// Task 6.3 — parameter builders. Every value comes from @vj/dsp CONSTANTS / TUNABLES (no new thresholds).
import {
  CONSTANTS, DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS, TUNABLES,
  type BurstParams, type GateParams, type TunableName, type TuningValues,
} from '@vj/dsp';
import type { FusionConfig } from '@vj/fusion';
import { DEFAULT_SETTLE_PARAMS, type FaceLostConfig, type HeadPointerParams } from '@vj/vision';
import type { Profile } from '../model/index.ts';

/** Timing part of FusionConfig: usable before calibration (latch marker, deadlines, lockout). */
export type FusionTiming = Omit<FusionConfig, 'mouthBaseline' | 'comfortableAmplitude'>;

export function defaultTuning(): TuningValues {
  const out = {} as Record<TunableName, number>;
  for (const name of Object.keys(TUNABLES) as TunableName[]) out[name] = TUNABLES[name].initial;
  return out;
}

export function gateParams(t: TuningValues): GateParams {
  return {
    ...DEFAULT_GATE_PARAMS,
    energyOpenDb: t.ENERGY_OPEN_DB,
    energyHoldDb: t.ENERGY_HOLD_DB,
    yinOpen: t.YIN_OPEN,
    yinHold: t.YIN_HOLD,
    voicedFracMin: t.VOICED_FRAC_MIN,
    d2Factor: t.D2_FACTOR,
  };
}

export function burstParams(): BurstParams {
  return DEFAULT_BURST_PARAMS;
}

export function headParams(t: TuningValues, invertX = false): HeadPointerParams {
  const h = CONSTANTS.head;
  return {
    yawRangeDeg: t.YAW_RANGE_DEG,
    pitchUpDeg: h.PITCH_UP_DEG,
    pitchDownDeg: h.PITCH_DOWN_DEG,
    minCutoffHz: t.ONE_EURO_MIN_CUTOFF_HZ,
    beta: t.ONE_EURO_BETA,
    dCutoffHz: h.ONE_EURO_DCUTOFF_HZ,
    leashPx: t.LEASH_PX,
    settle: DEFAULT_SETTLE_PARAMS,
    ...(invertX ? { invertX: true } : {}),
  };
}

export function faceLostConfig(): FaceLostConfig {
  return { lockMs: CONSTANTS.head.FACE_LOCK_MS, restMs: CONSTANTS.head.FACE_REST_MS };
}

export function fusionTiming(): FusionTiming {
  const f = CONSTANTS.fusion;
  return {
    latchLeadMs: f.LATCH_LEAD_MS,
    pointerFreshMs: f.POINTER_FRESH_MS,
    latchHoldMs: f.LATCH_HOLD_MS,
    mouthWindowMs: f.MOUTH_WINDOW_MS,
    channelMotionFraction: f.CHANNEL_MOTION_FRACTION,
    faceLookaheadGraceMs: f.FACE_LOOKAHEAD_GRACE_MS,
    commandLockoutMs: CONSTANTS.burst.COMMAND_LOCKOUT_MS,
  };
}

/** Full fusion config: timing plus the calibrated Profile's mouth baseline and comfortable amplitude (gate 4.2). */
export function fusionConfig(profile: Pick<Profile, 'mouthBaseline' | 'comfortableAmplitude'>): FusionConfig {
  return {
    ...fusionTiming(),
    mouthBaseline: { ...profile.mouthBaseline },
    comfortableAmplitude: { ...profile.comfortableAmplitude },
  };
}

const RECOGNITION_TUNABLES: readonly TunableName[] = [
  'ENERGY_OPEN_DB', 'ENERGY_HOLD_DB', 'YIN_OPEN', 'YIN_HOLD', 'VOICED_FRAC_MIN', 'D2_FACTOR',
];

/** True when a recognition value changed: candidate evidence must be discarded (ARCHITECTURE-v2 §1 Config). */
export function recognitionChanged(a: TuningValues, b: TuningValues): boolean {
  return RECOGNITION_TUNABLES.some((n) => a[n] !== b[n]);
}

export const HOP_MS = (CONSTANTS.dsp.HOP_LENGTH / CONSTANTS.dsp.SAMPLE_RATE_HZ) * 1000;
export const FRAME_CENTER_OFFSET = CONSTANTS.dsp.FRAME_LENGTH / 2;
