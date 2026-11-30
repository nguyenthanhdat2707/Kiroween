import type { GateParams } from './types.ts';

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
