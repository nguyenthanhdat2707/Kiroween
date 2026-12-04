// Canvas rendering and PNG export (task 6.1, R9.4, R9.10). The drawing layer holds committed
// Operations only; the preview goes to a separate layer, so the PNG never shows cursor, preview, Menu or HUD.
import type { Point } from '@vj/contracts';
import type { VoiceDrawState } from '../../model/index.ts';
import { distance, ERASE_PEN_MIN_WIDTH_PX, isPathPen, smoothPath } from '../model/operations.ts';
import type { PreviewShape } from '../model/operations.ts';
import { outlinePaths, stampBounds, stampOf, stampPaths } from '../model/stamps.ts';
import type { Operation } from '../model/state.ts';
import { paintSpans } from './fillRaster.ts';

import type { StrokeCandidate } from '../model/assist.ts';
import { GUIDES } from '../../model/guideConstants.ts';

export { smoothPath };

/** The subset of CanvasRenderingContext2D the renderer uses (also satisfied by OffscreenCanvas contexts). */
export interface Canvas2DLike {
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  globalCompositeOperation?: GlobalCompositeOperation;
  globalAlpha?: number;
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
 * Chaikin corner cutting moved to `../model/operations.ts` so render and hit-testing share one path.
 */

function strokeShape(
  g: Canvas2DLike, tool: Operation['tool'], a: Point, b: Point,
  points?: readonly Point[], control?: Point, vertices?: readonly Point[], flipX?: boolean,
): void {
  g.beginPath();
  const stamp = stampOf(tool);
  if (vertices?.length) {
    g.moveTo(vertices[0]!.x, vertices[0]!.y);
    for (const p of vertices.slice(1)) g.lineTo(p.x, p.y);
  } else if (stamp !== undefined) {
    const box = stampBounds(stamp.id, a, b);
    const fx = (nx: number): number => box.x + (flipX ? 1 - nx : nx) * box.width;
    paintStamp(g, stamp, box, fx);
    for (const path of stampPaths(stamp)) {
      const first = path[0]!;
      g.moveTo(fx(first.x), box.y + first.y * box.height);
      for (const q of path.slice(1)) g.lineTo(fx(q.x), box.y + q.y * box.height);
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
  } else if (isPathPen(tool)) {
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

type FillCapable = Canvas2DLike & Pick<CanvasRenderingContext2D, 'fill' | 'fillStyle' | 'closePath'>;
type TextCapable = Canvas2DLike & Pick<CanvasRenderingContext2D, 'fillText' | 'strokeText' | 'font' | 'textAlign' | 'fillStyle'>;

/**
 * Pre-coloured parts and caption of a stamp (Halloween), painted before its outline is stroked. Needs a real 2D
 * context; test doubles without `fill` / `fillText` just get the outline. Leaves a fresh path for the outline.
 */
function paintStamp(
  g: Canvas2DLike, stamp: NonNullable<ReturnType<typeof stampOf>>, box: { x: number; y: number; width: number; height: number },
  fx: (nx: number) => number,
): void {
  if (!stamp.paint && !stamp.caption) return;
  const outline = outlinePaths(stamp.outline);
  const stroke = g.strokeStyle; const width = g.lineWidth;
  if (stamp.paint && 'fill' in g && typeof (g as Partial<CanvasRenderingContext2D>).fill === 'function') {
    const f = g as FillCapable;
    for (const part of stamp.paint) {
      const path = outline[part.path];
      if (!path || path.length < 3) continue;
      f.beginPath();
      f.moveTo(fx(path[0]!.x), box.y + path[0]!.y * box.height);
      for (const q of path.slice(1)) f.lineTo(fx(q.x), box.y + q.y * box.height);
      f.closePath();
      f.fillStyle = part.colour;
      f.fill();
    }
  }
  const cap = stamp.caption;
  if (cap && 'fillText' in g && typeof (g as Partial<CanvasRenderingContext2D>).fillText === 'function') {
    const t = g as TextCapable;
    const px = Math.max(8, cap.size * box.height);
    t.font = `bold ${px}px "Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive`;
    t.textAlign = 'center';
    t.lineWidth = Math.max(2, px / 9);
    t.strokeStyle = stroke;
    t.strokeText(cap.text, fx(cap.x), box.y + cap.y * box.height);
    t.fillStyle = cap.colour;
    t.fillText(cap.text, fx(cap.x), box.y + cap.y * box.height);
  }
  g.strokeStyle = stroke; g.lineWidth = width;
  g.beginPath();
}

function drawOperation(g: Canvas2DLike, op: Operation): void {
  const prev = g.globalCompositeOperation;
  if (op.tool === 'ErasePen') {
    if (prev !== undefined) g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = '#000000';
  } else {
    if (prev !== undefined && prev !== 'source-over') g.globalCompositeOperation = 'source-over';
    g.strokeStyle = op.colour;
  }
  g.lineWidth = op.widthPx;
  strokeShape(g, op.tool, op.a, op.b, op.points, op.control, op.vertices, op.flipX);
  if (prev !== undefined) g.globalCompositeOperation = prev;
}

function createLayerCanvas(pixelW: number, pixelH: number): OffscreenCanvas | HTMLCanvasElement | null {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(pixelW, pixelH);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = pixelW;
    c.height = pixelH;
    return c;
  }
  return null;
}

/**
 * Clear the drawing layer of `w` × `h` CSS px and draw every committed Operation with its commit-time
 * style (R9.9). `scale` is the device-pixel ratio of the backing bitmap.
 *
 * Coordinate & render-order policy:
 * - Both vector operations and Fill spans use canvas-local CSS px (no rescaling on resize; clipped to `w × h`).
 * - Fills sit beneath line art, while ErasePen only erases what was drawn before it: fills are composed chronologically
 *   with subsequent erasers, and non-Fill line art is composed separately on top so earlier erasers never erase later fills.
 */
export function renderOperations(
  g: Canvas2DLike, s: Pick<VoiceDrawState, 'operations'>, w: number, h: number, scale = 1,
): void {
  g.save();
  g.scale(scale, scale);
  g.clearRect(0, 0, w, h);
  if (g.globalCompositeOperation !== undefined) g.globalCompositeOperation = 'source-over';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash([]);
  const hasFills = s.operations.some((op) => op.tool === 'Fill');
  if (!hasFills) {
    for (const op of s.operations) drawOperation(g, op);
    g.restore();
    return;
  }
  if ('rect' in g && typeof (g as Partial<CanvasRenderingContext2D>).rect === 'function'
    && 'clip' in g && typeof (g as Partial<CanvasRenderingContext2D>).clip === 'function') {
    const ctx = g as unknown as CanvasRenderingContext2D;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
  }
  // Pass 1 (colour layer): fills in history order, with only subsequent ErasePen operations erasing earlier fills.
  let seenFill = false;
  for (const op of s.operations) {
    if (op.tool === 'Fill') {
      seenFill = true;
      if (op.spans && op.spans.length > 0 && 'fillRect' in g) {
        paintSpans(g as unknown as CanvasRenderingContext2D, op.spans, op.colour);
      }
    } else if (op.tool === 'ErasePen' && seenFill) {
      drawOperation(g, op);
    }
  }
  // Pass 2 (line-art layer): all non-Fill ops in history order composed cleanly above colour.
  const hasStrokes = s.operations.some((op) => op.tool !== 'Fill' && op.tool !== 'ErasePen');
  if (hasStrokes && 'drawImage' in g && typeof (g as Partial<CanvasRenderingContext2D>).drawImage === 'function') {
    const pw = Math.max(1, Math.round(w * scale));
    const ph = Math.max(1, Math.round(h * scale));
    const layer = createLayerCanvas(pw, ph);
    const lg = layer?.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;
    if (layer && lg) {
      const l2d = lg as unknown as CanvasRenderingContext2D;
      l2d.save();
      l2d.scale(scale, scale);
      l2d.lineCap = 'round';
      l2d.lineJoin = 'round';
      l2d.setLineDash([]);
      for (const op of s.operations) {
        if (op.tool !== 'Fill') drawOperation(l2d, op);
      }
      l2d.restore();
      const ctx = g as unknown as CanvasRenderingContext2D;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(layer as CanvasImageSource, 0, 0, w, h);
    } else {
      for (const op of s.operations) {
        if (op.tool !== 'Fill') drawOperation(g, op);
      }
    }
  }
  g.restore();
}

/** Draw one or more dashed preview shapes on their own layer (R9.4); `null` or `[]` clears it. */
export function renderPreview(
  g: Canvas2DLike, shape: PreviewShape | readonly PreviewShape[] | null, style: Pick<VoiceDrawState, 'colour' | 'widthPx'>,
  w: number, h: number, scale = 1,
): void {
  g.save();
  g.scale(scale, scale);
  g.clearRect(0, 0, w, h);
  const shapes = shape === null ? [] : Array.isArray(shape) ? shape : [shape];
  if (shapes.length > 0) {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const item of shapes) {
      if (item.tool === 'ErasePen') {
        const width = Math.max(ERASE_PEN_MIN_WIDTH_PX, style.widthPx);
        g.strokeStyle = '#5F5F6B';
        g.lineWidth = width + 2;
        g.setLineDash([6, 4]);
        strokeShape(g, item.tool, item.a, item.b, item.points, item.control, item.vertices, item.flipX);
        g.strokeStyle = '#FFFFFF';
        g.lineWidth = width;
        g.setLineDash([]);
        strokeShape(g, item.tool, item.a, item.b, item.points, item.control, item.vertices, item.flipX);
      } else {
        g.strokeStyle = style.colour;
        g.lineWidth = style.widthPx;
        g.setLineDash(item.tool === 'Free' ? [] : [8, 6]); // a live freehand stroke looks like ink
        strokeShape(g, item.tool, item.a, item.b, item.points, item.control, item.vertices, item.flipX);
      }
    }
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
  const colour = tool === 'Ghost' ? '#7C3AED' : tool === 'Pumpkin' ? '#EA580C' : '#1B1B1F';
  renderOperations(g, { operations: [{ tool, a, b, control, colour, widthPx: 2 }] }, w, h, scale);
}

/** Above live ink, on the preview layer only. Never called by the PNG renderer. */
export function renderCompletion(g: Canvas2DLike, candidate: StrokeCandidate | null, w: number, h: number,
  scale = 1, dark = false): void {
  if (!candidate) return;
  const op = candidate.operation;
  g.save();
  g.scale(scale, scale);
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (g.globalAlpha !== undefined) g.globalAlpha = GUIDES.ghostAlpha;
  g.setLineDash([...GUIDES.ghostDash]);
  g.strokeStyle = dark ? GUIDES.haloDark : GUIDES.haloLight;
  g.lineWidth = GUIDES.ghostWidthPx + 2 * GUIDES.ghostHaloPx;
  strokeShape(g, op.tool, op.a, op.b, op.points, op.control, op.vertices, op.flipX);
  g.strokeStyle = dark ? GUIDES.ghostDark : GUIDES.ghostLight;
  g.lineWidth = GUIDES.ghostWidthPx;
  strokeShape(g, op.tool, op.a, op.b, op.points, op.control, op.vertices, op.flipX);
  const anchors = op.vertices?.slice(0, -1) ?? (op.tool === 'Line' ? [op.a, op.b] : [op.a]);
  for (const p of anchors) paintSnapTarget(g, p, p, dark);
  if (candidate.snap) paintSnapTarget(g, candidate.snap.from, candidate.snap.to, dark);
  g.restore();
}

/** Raw pointer stays where it is; the hollow target marks actual placement. */
export function paintSnapTarget(g: Canvas2DLike, from: Point, to: Point, dark = false): void {
  g.save();
  g.setLineDash([]);
  g.strokeStyle = dark ? GUIDES.ghostDark : GUIDES.ghostLight;
  g.lineWidth = GUIDES.connectorWidthPx;
  g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(to.x, to.y); g.stroke();
  g.beginPath(); g.arc(to.x, to.y, GUIDES.targetRadiusPx, 0, Math.PI * 2); g.stroke();
  g.restore();
}
