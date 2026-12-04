// Pure fine-drawing sensitivity presets and helpers (v7 draw-sensitivity).
// Re-exports the pure head-pointer gain and neutral-shift functions so tests and shell share one entry point.
export { applyDrawGain, neutralForPoint, projectPose } from '@vj/vision';

/** Provisional fine-drawing gain while canvas-confined (v7 task). */
export const DRAW_GAIN = 0.5;

export const DRAW_GAIN_PRESETS = Object.freeze([
  { id: 'low', label: 'Low', gain: 0.35 },
  { id: 'medium', label: 'Medium', gain: DRAW_GAIN },
  { id: 'normal', label: 'Normal', gain: 1.0 },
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

// v10 A.1: edge-assist gain. The head must not need an extreme pose to reach the canvas edge in fine mode.
/** Outer fraction of the canvas width / height (per axis) where outward motion speeds up. */
export const EDGE_BAND_FRACTION = 0.25;
/** Gain reached at the very edge when moving outward. */
export const EDGE_GAIN = 2.0;

/** 0..1 smooth ramp with zero slope at both ends (no jump in gain). */
export function smoothstep01(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/**
 * Gain for one axis. `pos` is the cursor coordinate, `delta` the head-driven normal displacement this frame
 * (sign gives the direction), `[lo, hi]` the canvas extent. Interior and inward motion keep `base`; outward motion
 * inside the outer band ramps smoothly from `base` to EDGE_GAIN.
 */
export function edgeAxisGain(pos: number, delta: number, lo: number, hi: number, base: number): number {
  const size = hi - lo;
  if (!(size > 0) || delta === 0 || !Number.isFinite(pos) || !Number.isFinite(delta)) return base;
  const band = size * EDGE_BAND_FRACTION;
  const depth = delta > 0 ? (pos - (hi - band)) / band : ((lo + band) - pos) / band;
  const top = Math.max(base, EDGE_GAIN);
  return base + (top - base) * smoothstep01(depth);
}

/** Per-axis edge-assist gain for a cursor on `canvas` moving by `delta` (normal-mode head displacement). */
export function edgeAssistGain(
  cursor: { readonly x: number; readonly y: number },
  delta: { readonly x: number; readonly y: number },
  canvas: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  base: number,
): { x: number; y: number } {
  return {
    x: edgeAxisGain(cursor.x, delta.x, canvas.x, canvas.x + canvas.width, base),
    y: edgeAxisGain(cursor.y, delta.y, canvas.y, canvas.y + canvas.height, base),
  };
}
