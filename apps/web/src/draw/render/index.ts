// Canvas rendering and PNG export (task 6.1, R9.4, R9.10). The drawing layer holds committed
// Operations only; the preview goes to a separate layer, so the PNG never shows cursor, preview, Menu or HUD.
import type { Point } from '@vj/contracts';
import type { VoiceDrawState } from '../../model/index.ts';
import { distance } from '../model/operations.ts';
import type { PreviewShape } from '../model/operations.ts';
import { outlinePaths, stampBounds, stampOf } from '../model/stamps.ts';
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

function strokeShape(g: Canvas2DLike, tool: Operation['tool'], a: Point, b: Point, points?: readonly Point[], control?: Point): void {
  g.beginPath();
  const stamp = stampOf(tool);
  if (stamp !== undefined) {
    const box = stampBounds(stamp.id, a, b);
    for (const path of outlinePaths(stamp.outline)) {
      const first = path[0]!;
      g.moveTo(box.x + first.x * box.width, box.y + first.y * box.height);
      for (const q of path.slice(1)) g.lineTo(box.x + q.x * box.width, box.y + q.y * box.height);
    }
  } else if (tool === 'Curve') {
    // Sampling keeps Canvas2DLike compatible with every existing test double and export canvas.
    const q = control ?? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    g.moveTo(a.x, a.y);
    const steps = Math.max(32, Math.min(512, Math.ceil((distance(a, q) + distance(q, b)) / 4)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps; const u = 1 - t;
      g.lineTo(u * u * a.x + 2 * u * t * q.x + t * t * b.x,
        u * u * a.y + 2 * u * t * q.y + t * t * b.y);
    }
  } else if (tool === 'Free') {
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
  strokeShape(g, op.tool, op.a, op.b, op.points, op.control);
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
    g.lineJoin = 'round';
    g.setLineDash(shape.tool === 'Free' ? [] : [8, 6]); // a live freehand stroke looks like ink
    strokeShape(g, shape.tool, shape.a, shape.b, shape.points, shape.control);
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

/** Shared stamp/curve thumbnail painter. UI receives it from the shell, preserving import boundaries. */
export function renderThumbnail(g: Canvas2DLike, tool: Operation['tool'], w: number, h: number, scale = 1): void {
  const stamp = stampOf(tool);
  const ratio = stamp?.ratio ?? 1.5;
  const half = Math.max(1, Math.min((h - 8) / 2, (w - 8) / (2 * ratio)));
  const a = tool === 'Curve' ? { x: 4, y: h - 6 } : { x: w / 2, y: h / 2 };
  const b = tool === 'Curve' ? { x: w - 4, y: h - 6 }
    : { x: w / 2 + (stamp?.aspect === 'free' ? half * ratio : 0), y: h / 2 + half };
  const control = tool === 'Curve' ? { x: w / 2, y: -h / 2 + 8 } : undefined;
  renderOperations(g, { operations: [{ tool, a, b, control, colour: '#1B1B1F', widthPx: 2 }] }, w, h, scale);
}
