// Excalidraw export: the committed drawing as an editable `.excalidraw` file (JSON, schema type "excalidraw", version 2).
// Pure: no DOM, no clock, no random. The caller supplies `now` and, if the drawing has Fill operations, one PNG data URL
// of the fill layer (raster, because a fill is stored as pixel spans). Each operation becomes native Excalidraw elements
// so a person can move, recolour and delete single shapes in Excalidraw, Excalidraw Plus or any compatible tool.
//
// Mapping: Line/Curve/Rect(vertices)/stamp outlines -> `line`; Circle -> `ellipse`; Rect/Square -> `rectangle`;
// Free -> `freedraw`; stamp colour parts -> filled closed `line`; stamp caption -> `text`; all fills -> one `image`
// under everything. Not representable and skipped: ErasePen (it erases pixels of earlier ink) and editor-only tools.
import type { Point } from '@vj/contracts';
import type { DrawOperation } from '../../model/index.ts';
import { distance, smoothPath } from '../model/operations.ts';
import { outlinePaths, stampBounds, stampOf, stampPaths } from '../model/stamps.ts';

export const EXCALIDRAW_SOURCE = 'https://github.com/ghostbrush';
export const EXCALIDRAW_MIME = 'application/vnd.excalidraw+json';

interface Shape { [key: string]: unknown; id: string; type: string }
export type ExcalidrawElement = Readonly<Shape>;

export interface FillLayerImage {
  /** `data:image/png;base64,…` of the fill layer, the same size as the canvas. */
  readonly dataUrl: string;
}

export interface ExcalidrawExportOptions {
  readonly width: number;
  readonly height: number;
  /** Epoch ms written to `updated` and `created`. */
  readonly now: number;
  readonly fillImage?: FillLayerImage | null;
}

export interface ExcalidrawExport {
  readonly json: string;
  readonly elementCount: number;
  /** ErasePen strokes that could not be carried over. */
  readonly skippedErasers: number;
  /** Fill operations (carried as one image). */
  readonly fillCount: number;
}

const FILL_FILE_ID = 'ghostbrush-fills';
const r2 = (n: number): number => Math.round(n * 100) / 100;

function seedOf(i: number): number {
  return (Math.imul(i + 1, 2654435761) >>> 0) % 2147483647;
}

function base(i: number, type: string, x: number, y: number, width: number, height: number, stroke: string,
  background: string, strokeWidth: number, now: number, groupIds: readonly string[]): Shape {
  return {
    id: `gb-${i}`, type, x: r2(x), y: r2(y), width: r2(width), height: r2(height), angle: 0,
    strokeColor: stroke, backgroundColor: background, fillStyle: 'solid', strokeWidth, strokeStyle: 'solid',
    roughness: 0, opacity: 100, groupIds: [...groupIds], frameId: null, index: null, roundness: null,
    seed: seedOf(i), version: 1, versionNonce: seedOf(i + 7919), isDeleted: false, boundElements: null,
    updated: now, link: null, locked: false,
  };
}

function bounds(points: readonly Point[]): { x: number; y: number; width: number; height: number } {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

const rel = (points: readonly Point[]): number[][] => points.map((p) => [r2(p.x - points[0]!.x), r2(p.y - points[0]!.y)]);

interface Counter { next: number }

function line(c: Counter, points: readonly Point[], stroke: string, background: string, width: number, now: number,
  groups: readonly string[], closed: boolean): ExcalidrawElement | null {
  if (points.length < 2) return null;
  const pts = closed && (points[0]!.x !== points[points.length - 1]!.x || points[0]!.y !== points[points.length - 1]!.y)
    ? [...points, points[0]!] : points;
  const b = bounds(pts);
  return {
    ...base(c.next++, 'line', pts[0]!.x, pts[0]!.y, b.width, b.height, stroke, background, width, now, groups),
    points: rel(pts), lastCommittedPoint: null, startBinding: null, endBinding: null,
    startArrowhead: null, endArrowhead: null, polygon: closed,
  };
}

function elementsFor(c: Counter, op: DrawOperation, now: number): ExcalidrawElement[] {
  const out: ExcalidrawElement[] = [];
  const push = (e: ExcalidrawElement | null): void => { if (e !== null) out.push(e); };
  const stroke = op.colour;
  const w = Math.max(1, r2(op.widthPx));
  const tool = op.tool;
  const stamp = stampOf(tool);
  if (op.vertices !== undefined && op.vertices.length >= 2) {
    push(line(c, op.vertices, stroke, 'transparent', w, now, [], false));
  } else if (stamp !== undefined) {
    const groupId = `gb-group-${c.next}`;
    const groups = [groupId];
    const box = stampBounds(stamp.id, op.a, op.b);
    const fx = (nx: number): number => box.x + (op.flipX === true ? 1 - nx : nx) * box.width;
    const to = (q: Point): Point => ({ x: fx(q.x), y: box.y + q.y * box.height });
    if (stamp.paint !== undefined) {
      const outline = outlinePaths(stamp.outline);
      for (const part of stamp.paint) {
        const path = outline[part.path];
        if (path !== undefined && path.length >= 3) push(line(c, path.map(to), 'transparent', part.colour, 1, now, groups, true));
      }
    }
    for (const path of stampPaths(stamp)) push(line(c, path.map(to), stroke, 'transparent', w, now, groups, false));
    const cap = stamp.caption;
    if (cap !== undefined) {
      const size = Math.max(8, Math.round(cap.size * box.height));
      const width = Math.max(size, Math.round(cap.text.length * size * 0.6));
      const height = Math.round(size * 1.25);
      out.push({
        ...base(c.next++, 'text', fx(cap.x) - width / 2, box.y + cap.y * box.height - size, width, height, cap.colour,
          'transparent', 1, now, groups),
        text: cap.text, originalText: cap.text, fontSize: size, fontFamily: 1, textAlign: 'center', verticalAlign: 'top',
        containerId: null, autoResize: true, lineHeight: 1.25,
      });
    }
    if (out.length < 2) return out.map((e) => ({ ...e, groupIds: [] }));
  } else if (tool === 'Free') {
    const path = smoothPath(op.points ?? [op.a, op.b]);
    if (path.length >= 2) {
      const b = bounds(path);
      out.push({
        ...base(c.next++, 'freedraw', path[0]!.x, path[0]!.y, b.width, b.height, stroke, 'transparent', w, now, []),
        points: rel(path), pressures: [], simulatePressure: true, lastCommittedPoint: null,
      });
    }
  } else if (tool === 'Curve') {
    const q = op.control ?? { x: (op.a.x + op.b.x) / 2, y: (op.a.y + op.b.y) / 2 };
    const steps = Math.max(16, Math.min(96, Math.ceil((distance(op.a, q) + distance(q, op.b)) / 8)));
    const pts: Point[] = [op.a];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps; const u = 1 - t;
      pts.push({ x: u * u * op.a.x + 2 * u * t * q.x + t * t * op.b.x, y: u * u * op.a.y + 2 * u * t * q.y + t * t * op.b.y });
    }
    push(line(c, pts, stroke, 'transparent', w, now, [], false));
  } else if (tool === 'Line') {
    push(line(c, [op.a, op.b], stroke, 'transparent', w, now, [], false));
  } else if (tool === 'Square') {
    const h = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
    if (h > 0) out.push({ ...base(c.next++, 'rectangle', op.a.x - h, op.a.y - h, 2 * h, 2 * h, stroke, 'transparent', w, now, []) });
  } else if (tool === 'Rect') {
    const width = Math.abs(op.b.x - op.a.x); const height = Math.abs(op.b.y - op.a.y);
    if (width > 0 || height > 0) {
      out.push({ ...base(c.next++, 'rectangle', Math.min(op.a.x, op.b.x), Math.min(op.a.y, op.b.y), width, height, stroke, 'transparent', w, now, []) });
    }
  } else if (tool === 'Circle') {
    const r = distance(op.a, op.b);
    if (r > 0) out.push({ ...base(c.next++, 'ellipse', op.a.x - r, op.a.y - r, 2 * r, 2 * r, stroke, 'transparent', w, now, []) });
  }
  return out;
}

/** Build the `.excalidraw` JSON for the committed operations, in drawing order (fills underneath, as the canvas does). */
export function exportExcalidraw(operations: readonly DrawOperation[], opts: ExcalidrawExportOptions): ExcalidrawExport {
  const c: Counter = { next: 0 };
  const elements: ExcalidrawElement[] = [];
  const files: Record<string, unknown> = {};
  const fills = operations.filter((o) => o.tool === 'Fill');
  let skippedErasers = 0;
  if (fills.length > 0 && opts.fillImage != null) {
    elements.push({
      ...base(c.next++, 'image', 0, 0, opts.width, opts.height, 'transparent', 'transparent', 1, opts.now, []),
      fileId: FILL_FILE_ID, status: 'saved', scale: [1, 1], crop: null,
    });
    files[FILL_FILE_ID] = { mimeType: 'image/png', id: FILL_FILE_ID, dataURL: opts.fillImage.dataUrl, created: opts.now, lastRetrieved: opts.now };
  }
  for (const op of operations) {
    if (op.tool === 'Fill') continue;
    if (op.tool === 'ErasePen') { skippedErasers++; continue; }
    elements.push(...elementsFor(c, op, opts.now));
  }
  const file = {
    type: 'excalidraw', version: 2, source: EXCALIDRAW_SOURCE, elements,
    appState: { gridSize: null, viewBackgroundColor: '#ffffff' }, files,
  };
  return { json: JSON.stringify(file, null, 2), elementCount: elements.length, skippedErasers, fillCount: fills.length };
}

export function excalidrawFileName(now: Date): string {
  return `ghostbrush-${now.toISOString().replace(/[:.]/g, '-')}.excalidraw`;
}
