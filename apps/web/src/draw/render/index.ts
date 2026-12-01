// Canvas rendering and PNG export (task 6.1, R9.4, R9.10). The drawing layer holds committed
// Operations only; the preview goes to a separate layer, so the PNG never shows cursor, preview, Menu or HUD.
import type { Point } from '@vj/contracts';
import type { VoiceDrawState } from '../../model/index.ts';
import { distance } from '../model/operations.ts';
import type { PreviewShape } from '../model/operations.ts';
import type { Operation } from '../model/state.ts';

/** The subset of CanvasRenderingContext2D the renderer uses (also satisfied by OffscreenCanvas contexts). */
export interface Canvas2DLike {
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  save(): void;
  restore(): void;
  scale(x: number, y: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, start: number, end: number): void;
  stroke(): void;
  setLineDash(segments: number[]): void;
}

/**
 * Chaikin corner cutting (2 passes): a freehand head stroke is a polyline of jittery samples; this rounds it at render
 * time only (the stored path is unchanged, so undo/export/tests see the same data). Endpoints are kept.
 */
export function smoothPath(points: readonly Point[], passes = 2): readonly Point[] {
  // Moving average (window 5) first: removes head-tracking jitter; the endpoints stay where the user put them.
  let pts: readonly Point[] = points.length < 5 ? points : points.map((p, i) => {
    if (i === 0 || i === points.length - 1) return p;
    const lo = Math.max(0, i - 2);
    const hi = Math.min(points.length - 1, i + 2);
    let x = 0; let y = 0;
    for (let k = lo; k <= hi; k++) { x += points[k]!.x; y += points[k]!.y; }
    return { x: x / (hi - lo + 1), y: y / (hi - lo + 1) };
  });
  for (let k = 0; k < passes && pts.length > 2; k++) {
    const out: Point[] = [pts[0]!];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i]!;
      const q = pts[i + 1]!;
      out.push({ x: 0.75 * p.x + 0.25 * q.x, y: 0.75 * p.y + 0.25 * q.y });
      out.push({ x: 0.25 * p.x + 0.75 * q.x, y: 0.25 * p.y + 0.75 * q.y });
    }
    out.push(pts[pts.length - 1]!);
    pts = out;
  }
  return pts;
}

function strokeShape(g: Canvas2DLike, tool: Operation['tool'], a: Point, b: Point, points?: readonly Point[]): void {
  g.beginPath();
  if (tool === 'Free') {
    const path = smoothPath(points ?? [a, b]);
    g.moveTo(path[0]!.x, path[0]!.y);
    for (const q of path.slice(1)) g.lineTo(q.x, q.y);
  } else if (tool === 'Line') {
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
  } else if (tool === 'Square') {
    const h = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    g.moveTo(a.x - h, a.y - h);
    g.lineTo(a.x + h, a.y - h);
    g.lineTo(a.x + h, a.y + h);
    g.lineTo(a.x - h, a.y + h);
    g.lineTo(a.x - h, a.y - h);
  } else if (tool === 'Rect') {
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, a.y);
    g.lineTo(b.x, b.y);
    g.lineTo(a.x, b.y);
    g.lineTo(a.x, a.y);
  } else {
    const r = distance(a, b);
    g.moveTo(a.x + r, a.y);
    g.arc(a.x, a.y, r, 0, Math.PI * 2);
  }
  g.stroke();
}

function drawOperation(g: Canvas2DLike, op: Operation): void {
  g.strokeStyle = op.colour;
  g.lineWidth = op.widthPx;
  strokeShape(g, op.tool, op.a, op.b, op.points);
}

/**
 * Clear the drawing layer of `w` × `h` CSS px and draw every committed Operation with its commit-time
 * style (R9.9). `scale` is the device-pixel ratio of the backing bitmap.
 */
export function renderOperations(
  g: Canvas2DLike, s: Pick<VoiceDrawState, 'operations'>, w: number, h: number, scale = 1,
): void {
  g.save();
  g.scale(scale, scale);
  g.clearRect(0, 0, w, h);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash([]);
  for (const op of s.operations) drawOperation(g, op);
  g.restore();
}

/** Draw the dashed preview on its own layer (R9.4); `null` clears it. */
export function renderPreview(
  g: Canvas2DLike, shape: PreviewShape | null, style: Pick<VoiceDrawState, 'colour' | 'widthPx'>,
  w: number, h: number, scale = 1,
): void {
  g.save();
  g.scale(scale, scale);
  g.clearRect(0, 0, w, h);
  if (shape !== null) {
    g.strokeStyle = style.colour;
    g.lineWidth = style.widthPx;
    g.lineCap = 'round';
    g.setLineDash(shape.tool === 'Free' ? [] : [8, 6]); // a live freehand stroke looks like ink
    strokeShape(g, shape.tool, shape.a, shape.b, shape.points);
  }
  g.restore();
}

type BlobCanvas = Readonly<{ toBlob(cb: (b: Blob | null) => void, type?: string): void }>;
type OffscreenLike = Readonly<{ convertToBlob(o?: { type?: string }): Promise<Blob> }>;

/** Encode the drawing layer as PNG in the browser (R9.10). Nothing leaves the device. */
export function exportCanvasPng(layer: HTMLCanvasElement | OffscreenCanvas): Promise<Blob> {
  const l: BlobCanvas | OffscreenLike = layer;
  if ('convertToBlob' in l) return l.convertToBlob({ type: 'image/png' });
  return new Promise<Blob>((resolve, reject) => {
    l.toBlob((b) => (b ? resolve(b) : reject(new Error('png-encode-failed'))), 'image/png');
  });
}
