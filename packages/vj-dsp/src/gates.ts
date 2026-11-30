import { CONSTANTS } from './constants.ts';
import type { GateParams, RawFrame } from './types.ts';

type VoiceHop = Pick<RawFrame, 'startSample' | 'energyDb' | 'voicing' | 'voicingHold'>;

/** Speech evidence for Voice-Rest, independent of command segmentation and classification. */
export function createSpeechVeto() {
  const { VETO_DB_MARGIN, VETO_YIN, VETO_HOPS } = CONSTANTS.voiceRest;
  let lastSample: number | null = null;
  let latestVetoSample: number | null = null;
  let consecutive = 0;

  function reset(): void {
    lastSample = null;
    latestVetoSample = null;
    consecutive = 0;
  }

  return {
    push(frame: VoiceHop, floorDb: number): boolean {
      const score = frame.voicingHold ?? frame.voicing;
      if (score === null || (lastSample !== null && frame.startSample !== lastSample + CONSTANTS.dsp.HOP_LENGTH)) {
        reset();
      }
      lastSample = frame.startSample;
      consecutive = score !== null && score >= VETO_YIN && frame.energyDb >= floorDb + VETO_DB_MARGIN
        ? Math.min(VETO_HOPS, consecutive + 1)
        : 0;
      if (consecutive < VETO_HOPS) return false;
      latestVetoSample = frame.startSample;
      return true;
    },
    get latestVetoSample() { return latestVetoSample; },
    reset,
  };
}

// credit: Tokk (MIT) core/segment.ts, re-implemented, credited
export function stepNoiseFloor(
  floorDb: number,
  energyDb: number,
  voicing: number,
  gateOpen: boolean,
  dtMs: number,
  params: GateParams,
): number {
  if (gateOpen || voicing >= params.yinOpen || !Number.isFinite(energyDb)) return floorDb;
  if (!Number.isFinite(floorDb) || energyDb <= floorDb) return energyDb;
  if (dtMs <= 0) return floorDb;
  const weight = -Math.expm1(-dtMs / params.floorRiseMs);
  return floorDb + weight * (energyDb - floorDb);
}

export function stepVoiceGate(
  prevOpen: boolean,
  energyDb: number,
  voicing: number,
  floorDb: number,
  params: GateParams,
): boolean {
  const energyMargin = prevOpen ? params.energyHoldDb : params.energyOpenDb;
  const minimumVoicing = prevOpen ? params.yinHold : params.yinOpen;
  return energyDb >= floorDb + energyMargin && voicing >= minimumVoicing;
}
