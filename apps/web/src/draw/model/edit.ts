// Edit tool (owner request 2026-12-04): grab the nearest handle of a drawn shape and move it. Pure, no DOM, no clock.
// A handle is a point the user can drag: the ends of a line or curve, the bend point of a curve, the centre and edge of
// a circle, the corners of a rectangle, the first and last point of a freehand stroke, a vertex of a recognised polygon.
import type { Point } from '@vj/contracts';
import type { DrawOperation } from '../../model/index.ts';
import { stampOf } from './stamps.ts';
import { topmostOperationAt } from './operations.ts';

export type Handle = Readonly<{ id: string; point: Point }>;

/** How far (CSS px) from a shape's outline the cursor may be to count as "inside its area" for editing. */
export const EDIT_HIT_TOLERANCE_PX = 28;

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const copy = (p: Point): Point => ({ x: p.x, y: p.y });

/** Whether the Edit tool can reshape this operation. Fills and erasers are raster effects, not shapes. */
export function isEditable(op: DrawOperation): boolean {
  return op.tool !== 'Fill' && op.tool !== 'ErasePen' && op.tool !== 'EraseShape' && op.tool !== 'Edit';
}

/** The draggable points of `op`, in a stable order. */
export function handlesOf(op: DrawOperation): readonly Handle[] {
  if (!isEditable(op)) return [];
  if (op.vertices !== undefined && op.vertices.length >= 3) {
    const v = op.vertices;
    const closed = v.length > 3 && v[0]!.x === v[v.length - 1]!.x && v[0]!.y === v[v.length - 1]!.y;
    return (closed ? v.slice(0, -1) : v).map((point, i) => ({ id: `v${i}`, point }));
  }
  if (op.tool === 'Free') {
    const pts = op.points ?? [op.a, op.b];
    return [{ id: 'first', point: pts[0] ?? op.a }, { id: 'last', point: pts[pts.length - 1] ?? op.b }];
  }
  if (op.tool === 'Curve') {
    const control = op.control ?? mid(op.a, op.b);
    return [{ id: 'a', point: op.a }, { id: 'b', point: op.b }, { id: 'control', point: control }];
  }
  if (op.tool === 'Rect') {
    return [
      { id: 'a', point: op.a }, { id: 'tr', point: { x: op.b.x, y: op.a.y } },
      { id: 'b', point: op.b }, { id: 'bl', point: { x: op.a.x, y: op.b.y } },
    ];
  }
  if (op.tool === 'Line' || op.tool === 'Circle' || op.tool === 'Square' || stampOf(op.tool) !== undefined) {
    return [{ id: 'a', point: op.a }, { id: 'b', point: op.b }];
  }
  return [];
}

/** The handle of `op` closest to `p`, or null when the shape has none. */
export function nearestHandle(op: DrawOperation, p: Point): Handle | null {
  let best: Handle | null = null;
  let bestD = Infinity;
  for (const h of handlesOf(op)) {
    const d = Math.hypot(h.point.x - p.x, h.point.y - p.y);
    if (d < bestD) { bestD = d; best = h; }
  }
  return best;
}

/** `op` with the handle `handleId` moved to `to`. An unknown handle returns `op` unchanged. */
export function moveHandle(op: DrawOperation, handleId: string, to: Point): DrawOperation {
  const t = copy(to);
  const clean: DrawOperation = { ...op, rawStroke: undefined, assistName: undefined, pairId: undefined, editFrom: undefined };
  if (op.vertices !== undefined && handleId.startsWith('v')) {
    const i = Number(handleId.slice(1));
    const v = [...op.vertices];
    if (!Number.isInteger(i) || i < 0 || i >= v.length) return op;
    const closed = v.length > 3 && v[0]!.x === v[v.length - 1]!.x && v[0]!.y === v[v.length - 1]!.y;
    v[i] = t;
    if (closed && i === 0) v[v.length - 1] = copy(t);
    return { ...clean, vertices: v };
  }
  if (op.tool === 'Free') {
    const pts = [...(op.points ?? [op.a, op.b])];
    if (pts.length === 0) return op;
    if (handleId === 'first') { pts[0] = t; return { ...clean, a: t, points: pts }; }
    if (handleId === 'last') { pts[pts.length - 1] = t; return { ...clean, b: t, points: pts }; }
    return op;
  }
  if (op.tool === 'Rect') {
    if (handleId === 'a') return { ...clean, a: t };
    if (handleId === 'b') return { ...clean, b: t };
    if (handleId === 'tr') return { ...clean, a: { x: op.a.x, y: t.y }, b: { x: t.x, y: op.b.y } };
    if (handleId === 'bl') return { ...clean, a: { x: t.x, y: op.a.y }, b: { x: op.b.x, y: t.y } };
    return op;
  }
  if (handleId === 'a') {
    // Circle, Square and stamps are defined by a centre/anchor plus a second point: moving the first point moves the
    // whole shape, so the shape keeps its size instead of stretching toward the old anchor.
    if (op.tool === 'Circle' || op.tool === 'Square' || stampOf(op.tool) !== undefined) {
      const dx = t.x - op.a.x;
      const dy = t.y - op.a.y;
      return { ...clean, a: t, b: { x: op.b.x + dx, y: op.b.y + dy } };
    }
    return { ...clean, a: t };
  }
  if (handleId === 'b') return { ...clean, b: t };
  if (handleId === 'control' && op.tool === 'Curve') return { ...clean, control: t };
  return op;
}

/**
 * What a click at `local` would grab: the shape whose area contains the cursor (outline within tolerance, else one
 * whose handle is close) and its handle nearest to the cursor. Null when nothing editable is near.
 */
export function pickEdit(
  ops: readonly DrawOperation[], local: Point,
): Readonly<{ index: number; handle: Handle }> | null {
  let idx = topmostOperationAt(ops, local, EDIT_HIT_TOLERANCE_PX);
  if (idx !== null && handlesOf(ops[idx]!).length === 0) idx = null;
  if (idx === null) {
    let best = Infinity;
    for (let i = ops.length - 1; i >= 0; i--) {
      const h = nearestHandle(ops[i]!, local);
      if (h === null) continue;
      const d = Math.hypot(h.point.x - local.x, h.point.y - local.y);
      if (d < best && d <= EDIT_HIT_TOLERANCE_PX * 1.5) { best = d; idx = i; }
    }
  }
  if (idx === null) return null;
  const handle = nearestHandle(ops[idx]!, local);
  return handle === null ? null : { index: idx, handle };
}
