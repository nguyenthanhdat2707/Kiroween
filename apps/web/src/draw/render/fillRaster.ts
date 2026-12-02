// Browser-side helpers for the fill engine (DOM canvas allowed here). Worker A implements; Worker B calls.
import type { DrawOperation } from '../../model/index.ts';

function createRasterCanvas(w: number, h: number): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  return null;
}

/**
 * Rasterise the INK of `ops` (every operation except Fill, and skipping erased shapes, exactly as the renderer would
 * draw them) at the canvas size and return a barrier mask: 1 where alpha > 32, with every stroke drawn at least 2 px
 * wide so hairlines still block. Must not include earlier fills.
 */
export function rasterBarrier(
  ops: readonly DrawOperation[], width: number, height: number, draw: (g: CanvasRenderingContext2D, ops: readonly DrawOperation[]) => void,
): Uint8Array {
  const w = Number.isFinite(width) ? Math.max(0, Math.floor(width)) : 0;
  const h = Number.isFinite(height) ? Math.max(0, Math.floor(height)) : 0;
  if (w === 0 || h === 0) return new Uint8Array(0);

  const canvas = createRasterCanvas(w, h);
  if (canvas === null) return new Uint8Array(w * h);

  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (ctx === null) return new Uint8Array(w * h);

  const ctx2d = ctx as unknown as CanvasRenderingContext2D;
  ctx2d.clearRect(0, 0, w, h);

  const inkOps = ops
    .filter((op) => (op.tool as string) !== 'Fill' && op.tool !== 'EraseShape')
    .map((op) => (op.tool !== 'ErasePen' && op.widthPx < 2 ? { ...op, widthPx: 2 } : op));

  draw(ctx2d, inkOps);

  const data = ctx2d.getImageData(0, 0, w, h).data;
  const raw = new Uint8Array(w * h);
  for (let i = 0; i < raw.length; i++) {
    if (data[i * 4 + 3]! > 32) raw[i] = 1;
  }

  // Ensure every hairline (including 1 px horizontal, vertical, or diagonal strokes if `draw` ignored widthPx)
  // is at least 2 px wide and 4-connected without bloating thicker strokes or shrinking gaps.
  const mask = new Uint8Array(raw);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (raw[row + x] === 0) continue;
      const hasH = (x > 0 && raw[row + x - 1] !== 0) || (x + 1 < w && raw[row + x + 1] !== 0);
      const hasV = (y > 0 && raw[row - w + x] !== 0) || (y + 1 < h && raw[row + w + x] !== 0);
      if (!hasH) {
        if (x + 1 < w) mask[row + x + 1] = 1;
        else if (x > 0) mask[row + x - 1] = 1;
      }
      if (!hasV) {
        if (y + 1 < h) mask[row + w + x] = 1;
        else if (y > 0) mask[row - w + x] = 1;
      }
    }
  }

  return mask;
}

/** Paint spans in `colour` onto `g` (canvas pixel space, no antialiasing seams between runs). */
export function paintSpans(g: CanvasRenderingContext2D, spans: readonly number[], colour: string): void {
  if (spans.length < 3) return;
  g.fillStyle = colour;
  for (let i = 0; i + 2 < spans.length; i += 3) {
    const y = Math.trunc(spans[i]!);
    const x0 = Math.trunc(spans[i + 1]!);
    const x1 = Math.trunc(spans[i + 2]!);
    if (x1 >= x0) {
      g.fillRect(x0, y, x1 - x0 + 1, 1);
    }
  }
}
