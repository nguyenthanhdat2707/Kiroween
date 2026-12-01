// Pure fine-drawing sensitivity presets and helpers (v7 draw-sensitivity).
// Re-exports the pure head-pointer gain and neutral-shift functions so tests and shell share one entry point.
export { applyDrawGain, neutralForPoint, projectPose } from '@vj/vision';

/** Provisional fine-drawing gain while canvas-confined (v7 task). */
export const DRAW_GAIN = 0.5;

export const DRAW_GAIN_PRESETS = Object.freeze([
  { id: 'low', label: 'Thấp', gain: 0.35 },
  { id: 'medium', label: 'Vừa', gain: DRAW_GAIN },
  { id: 'normal', label: 'Như thường', gain: 1.0 },
] as const);

export type DrawGainPreset = (typeof DRAW_GAIN_PRESETS)[number];
export type DrawGainId = DrawGainPreset['id'];

export function drawGainPreset(id: DrawGainId): DrawGainPreset {
  return DRAW_GAIN_PRESETS.find((p) => p.id === id) ?? DRAW_GAIN_PRESETS[1];
}

export function nextDrawGainId(id: DrawGainId): DrawGainId {
  const index = DRAW_GAIN_PRESETS.findIndex((p) => p.id === id);
  return DRAW_GAIN_PRESETS[(index < 0 ? 1 : index + 1) % DRAW_GAIN_PRESETS.length]!.id;
}

export function parseDrawGainId(raw: string | null | undefined): DrawGainId {
  return DRAW_GAIN_PRESETS.some((p) => p.id === raw) ? (raw as DrawGainId) : 'medium';
}
