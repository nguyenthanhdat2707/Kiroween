// Pure drawing transitions (task 6.1, R9.1–R9.9). No DOM, no clock.
// credit: two-point Line/Circle with live preview follows the H4 bench (docs/experiments/h4/app.js addShape / Preview).
import { CONSTANTS } from '@vj/dsp';
import type { Bounds, Point } from '@vj/contracts';
import type { DrawState, VoiceDrawState, Rect } from '../../model/index.ts';
import { outlinePaths, stampBounds, stampOf, stampPaths } from './stamps.ts';
import { isPresetColour, isPresetWidth, MOVE_PHASE } from './state.ts';
import type { Operation, Phase, Tool } from './state.ts';
import { closeFreehandEndpoints, recognizeStroke, snapDrawPoint } from './assist.ts';
import { commitWithSymmetry } from './symmetry.ts';
import { moveHandle } from './edit.ts';

export const ERASE_HIT_TOLERANCE_PX = 12;
export const ERASE_PEN_MIN_WIDTH_PX = 16;
/** Smallest centre-to-corner distance that commits a stamp shape. */
export const STAMP_MIN_PX = 10;

export const isPathPen = (tool: Tool): boolean => tool === 'Free' || tool === 'ErasePen';

export type PreviewShape = Omit<Operation, 'colour' | 'widthPx'>;
export type PlaceResult = Readonly<{ state: VoiceDrawState; nextPhase: Phase }>;

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

const ellipseEnd = (a: Point, b: Point, minimum: number): Point => ({
  x: a.x + Math.max(minimum / 2, Math.abs(b.x - a.x)),
  y: a.y + Math.max(minimum / 2, Math.abs(b.y - a.y)),
});

const copyPoint = (p: Point): Point => ({ x: p.x, y: p.y });

/**
 * PLACE on the canvas at `p` (already the Latched_Position inside the canvas).
 * Move: nothing. Armed: set A, Phase Preview (R9.3). Preview: commit one Operation and return to Move
 * iff |pA| ≥ shapeMinPx, else nothing changes (R9.5). `tool` defaults to the Phase's tool.
 */
export function placeOnCanvas(
  s: VoiceDrawState, phase: Phase, p: Point, shapeMinPx: number, tool?: Tool, axisX?: number, bounds?: Bounds,
): PlaceResult {
  if (phase.kind === 'Move') return { state: s, nextPhase: phase };
  const t = tool ?? phase.tool;
  p = snapDrawPoint({ ...phase, tool: t }, p, s.operations, s.shapeAssist !== false, { ...bounds, enabled: s.dotGrid === true });
  if (t === 'EraseShape' || t === 'Fill' || t === 'Edit') return { state: s, nextPhase: phase };
  if (phase.kind === 'Armed') {
    return { state: s, nextPhase: { kind: 'Preview', tool: t, a: copyPoint(p) } };
  }
  const commit = (op: Operation): PlaceResult => ({
    state: { ...s, operations: commitWithSymmetry(s.operations, op, s.symmetry === true, axisX) },
    nextPhase: MOVE_PHASE,
  });
  if (isPathPen(t)) {
    // Freehand / eraser pen: the stroke is the recorded path plus the final point; a single dot is not a stroke.
    const path = phase.points ?? [phase.a];
    const last = path[path.length - 1]!;
    // The lift point repeats the last recorded point when the pen is lifted in place: do not count it twice.
    const rawPoints = last.x === p.x && last.y === p.y ? [...path] : [...path, copyPoint(p)];
    if (rawPoints.length < 3) return { state: s, nextPhase: phase };
    const widthPx = t === 'ErasePen' ? Math.max(ERASE_PEN_MIN_WIDTH_PX, s.widthPx) : s.widthPx;
    const raw: Operation = { tool: t, a: phase.a, b: copyPoint(p), points: rawPoints, colour: s.colour, widthPx };
    if (t === 'ErasePen' || s.shapeAssist === false) return commit(raw);
    if (phase.finishCandidate === null) return commit(raw);
    if (phase.finishCandidate) {
      return commit({ ...phase.finishCandidate, colour: raw.colour, widthPx: raw.widthPx, rawStroke: raw });
    }
    const closedPoints = closeFreehandEndpoints(rawPoints, s.operations, widthPx, true);
    const didClose = closedPoints !== rawPoints;
    const candidate: Operation = didClose
      ? { ...raw, b: copyPoint(closedPoints[closedPoints.length - 1]!), points: closedPoints }
      : raw;
    const recognized = recognizeStroke(candidate);
    if (recognized) return commit({ ...recognized, rawStroke: raw });
    return commit(didClose ? { ...candidate, rawStroke: raw } : raw);
  }
  if (t === 'Curve' && phase.b !== undefined) {
    return commit({ tool: t, a: phase.a, b: phase.b, control: copyPoint(p), colour: s.colour, widthPx: s.widthPx });
  }
  // Stamps (triangle, star, …) may be small (owner 2026-12-04: a small triangle was heard but never drawn).
  const minimum = stampOf(t) !== undefined ? Math.min(shapeMinPx, STAMP_MIN_PX) : shapeMinPx;
  if (distance(phase.a, p) < minimum) return { state: s, nextPhase: phase };
  if (t === 'Curve') return { state: s, nextPhase: { ...phase, tool: t, b: copyPoint(p) } };
  return commit({ tool: t, a: phase.a, b: t === 'Ellipse' ? ellipseEnd(phase.a, p, shapeMinPx) : copyPoint(p), colour: s.colour, widthPx: s.widthPx });
}

/** The preview segment (Line) or circle (centre A, radius |A cursor|): a pure function of A and the cursor (R9.4). */
export function previewGeometry(
  source: DrawState | Phase, cursor: Point, tool?: Tool, bounds?: Bounds,
): PreviewShape | null {
  const phase: Phase = 'phase' in source ? source.phase : source;
  if (phase.kind !== 'Preview') return null;
  const t = tool ?? phase.tool;
  cursor = snapDrawPoint({ ...phase, tool: t }, cursor, 'phase' in source ? source.ink.operations : [],
    !('phase' in source) || source.ink.shapeAssist !== false, { ...bounds, enabled: 'phase' in source && source.ink.dotGrid === true });
  if (t === 'EraseShape' || t === 'Fill') return null;
  if (t === 'Edit') {
    if (phase.edit === undefined) return null;
    const { colour: _c, widthPx: _w, ...moved } = moveHandle(phase.edit.original, phase.edit.handle, cursor);
    return moved;
  }
  if (isPathPen(t)) return { tool: t, a: phase.a, b: copyPoint(cursor), points: [...(phase.points ?? [phase.a]), copyPoint(cursor)] };
  if (t === 'Curve' && phase.b !== undefined) return { tool: t, a: phase.a, b: phase.b, control: copyPoint(cursor) };
  return { tool: t, a: phase.a, b: t === 'Ellipse' ? ellipseEnd(phase.a, cursor, CONSTANTS.ui.SHAPE_MIN_PX) : copyPoint(cursor) };
}

/** Preset colour or width for later Operations only; anything else is ignored (R9.9). */
export function selectStyle(s: VoiceDrawState, colour?: string, widthPx?: number): VoiceDrawState {
  const c = colour !== undefined && isPresetColour(colour) ? colour : s.colour;
  const w = widthPx !== undefined && isPresetWidth(widthPx) ? widthPx : s.widthPx;
  return c === s.colour && w === s.widthPx ? s : { ...s, colour: c, widthPx: w };
}

/** Remove the most recent Operation (or symmetry pair); no-op on a blank canvas (R9.8). */
export function undo(s: VoiceDrawState): VoiceDrawState {
  const len = s.operations.length;
  const last = s.operations[len - 1];
  if (last === undefined) return s;
  const prev = len >= 2 ? s.operations[len - 2] : undefined;
  const paired = last.pairId !== undefined && prev?.pairId === last.pairId;
  if (paired && (last.rawStroke !== undefined || prev.rawStroke !== undefined)) {
    return { ...s, operations: [...s.operations.slice(0, -2), prev.rawStroke ?? prev, last.rawStroke ?? last] };
  }
  if (last.rawStroke) return { ...s, operations: [...s.operations.slice(0, -1), last.rawStroke] };
  return { ...s, operations: s.operations.slice(0, paired ? -2 : -1) };
}

// ---- DrawState-level helpers used by the session (share one implementation with native controls) ----

/** A Tool selection discards A (R9.6); Move draws nothing (R9.1); Line/Circle arm the tool (R9.2). */
export function selectTool(d: DrawState, tool: Tool | 'Move'): DrawState {
  return { ink: d.ink, phase: tool === 'Move' ? MOVE_PHASE : { kind: 'Armed', tool } };
}

/** A colour or width selection keeps A (R9.6). */
export function selectDrawStyle(d: DrawState, colour?: string, widthPx?: number): DrawState {
  const ink = selectStyle(d.ink, colour, widthPx);
  return ink === d.ink ? d : { ink, phase: d.phase };
}

export function placeDraw(d: DrawState, p: Point, shapeMinPx: number, axisX?: number, bounds?: Bounds): DrawState {
  const r = placeOnCanvas(d.ink, d.phase, p, shapeMinPx, undefined, axisX, bounds);
  return r.state === d.ink && r.nextPhase === d.phase ? d : { ink: r.state, phase: r.nextPhase };
}

/** Drop a pending A and keep the armed tool and the ink. */
export function discardPreview(d: DrawState): DrawState {
  return d.phase.kind === 'Preview' ? { ink: d.ink, phase: { kind: 'Armed', tool: d.phase.tool } } : d;
}

export function undoDraw(d: DrawState): DrawState {
  const ink = undo(d.ink);
  return ink === d.ink ? d : { ink, phase: d.phase };
}

/** Bounding box for history removal feedback; curve uses its control hull (a conservative bound). */
function pointBounds(points: readonly Point[]): Rect {
  let x = Infinity; let y = Infinity; let right = -Infinity; let bottom = -Infinity;
  for (const p of points) {
    x = Math.min(x, p.x); y = Math.min(y, p.y);
    right = Math.max(right, p.x); bottom = Math.max(bottom, p.y);
  }
  return { x, y, width: right - x, height: bottom - y };
}

export function operationBounds(op: Operation): Rect {
  if (op.tool === 'Fill') {
    if (!op.spans || op.spans.length < 3) return pointBounds([op.a, op.b]);
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (let i = 0; i + 2 < op.spans.length; i += 3) {
      const y = op.spans[i]!;
      const x0 = op.spans[i + 1]!;
      const x1 = op.spans[i + 2]!;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x0 < minX) minX = x0;
      if (x1 > maxX) maxX = x1;
    }
    if (!Number.isFinite(minX)) return pointBounds([op.a, op.b]);
    return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  }
  if (op.vertices?.length) {
    return pointBounds(op.vertices);
  }
  const stamp = stampOf(op.tool);
  if (stamp) return stampBounds(stamp.id, op.a, op.b);
  if (op.tool === 'Circle') {
    const r = distance(op.a, op.b);
    return { x: op.a.x - r, y: op.a.y - r, width: 2 * r, height: 2 * r };
  }
  if (op.tool === 'Square') {
    const r = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
    return { x: op.a.x - r, y: op.a.y - r, width: 2 * r, height: 2 * r };
  }
  const pts = isPathPen(op.tool) && op.points?.length ? op.points : [op.a, op.b, ...(op.control ? [op.control] : [])];
  return pointBounds(pts);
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

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function minDistPolyline(p: Point, pts: readonly Point[]): number {
  if (pts.length === 0) return Infinity;
  if (pts.length === 1) return distance(p, pts[0]!);
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(p, pts[i]!, pts[i + 1]!);
    if (d < best) best = d;
  }
  return best;
}

/** Shortest Euclidean distance from `point` to the drawn centerline of `op`. */
export function distanceToOperation(op: Operation, point: Point): number {
  if (op.vertices?.length) return minDistPolyline(point, op.vertices);
  const stamp = stampOf(op.tool);
  if (stamp !== undefined) {
    const box = stampBounds(stamp.id, op.a, op.b);
    let best = Infinity;
    for (const path of stampPaths(stamp)) {
      const scaled = path.map((q) => ({ x: box.x + (op.flipX ? 1 - q.x : q.x) * box.width, y: box.y + q.y * box.height }));
      const d = minDistPolyline(point, scaled);
      if (d < best) best = d;
    }
    return best;
  }
  if (op.tool === 'Curve') {
    const q = op.control ?? { x: (op.a.x + op.b.x) / 2, y: (op.a.y + op.b.y) / 2 };
    const steps = Math.max(32, Math.min(512, Math.ceil((distance(op.a, q) + distance(q, op.b)) / 4)));
    const pts: Point[] = [op.a];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps; const u = 1 - t;
      pts.push({
        x: u * u * op.a.x + 2 * u * t * q.x + t * t * op.b.x,
        y: u * u * op.a.y + 2 * u * t * q.y + t * t * op.b.y,
      });
    }
    return minDistPolyline(point, pts);
  }
  if (op.tool === 'Free') return minDistPolyline(point, smoothPath(op.points ?? [op.a, op.b]));
  if (op.tool === 'Line') return distToSegment(point, op.a, op.b);
  if (op.tool === 'Square') {
    const h = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
    return minDistPolyline(point, [
      { x: op.a.x - h, y: op.a.y - h }, { x: op.a.x + h, y: op.a.y - h },
      { x: op.a.x + h, y: op.a.y + h }, { x: op.a.x - h, y: op.a.y + h },
      { x: op.a.x - h, y: op.a.y - h },
    ]);
  }
  if (op.tool === 'Rect') {
    return minDistPolyline(point, [
      { x: op.a.x, y: op.a.y }, { x: op.b.x, y: op.a.y },
      { x: op.b.x, y: op.b.y }, { x: op.a.x, y: op.b.y },
      { x: op.a.x, y: op.a.y },
    ]);
  }
  if (op.tool === 'Circle') return Math.abs(distance(point, op.a) - distance(op.a, op.b));
  return Infinity;
}

/** Index of the topmost shape whose drawn outline lies within `tolerancePx` of `point` (canvas-local), or null. */
export function topmostOperationAt(
  operations: readonly Operation[], point: Point, tolerancePx = ERASE_HIT_TOLERANCE_PX,
): number | null {
  for (let i = operations.length - 1; i >= 0; i--) {
    const op = operations[i]!;
    if (op.tool === 'ErasePen' || op.tool === 'EraseShape' || op.tool === 'Fill') continue;
    if (distanceToOperation(op, point) > tolerancePx + op.widthPx / 2) continue;
    // A later eraser stroke that covers this point already removed the shape here (review v6 #1): look below it.
    const erased = operations.slice(i + 1).some((e) => e.tool === 'ErasePen'
      && minDistPolyline(point, smoothPath(e.points ?? [e.a, e.b])) <= e.widthPx / 2);
    if (!erased) return i;
  }
  return null;
}

/** Whether the Fill `op` painted the canvas pixel under `point` (spans are canvas-local CSS px, x1 inclusive). */
export function fillContains(op: Operation, point: Point): boolean {
  if (op.tool !== 'Fill' || !op.spans) return false;
  const y = Math.floor(point.y);
  const x = Math.floor(point.x);
  for (let i = 0; i + 2 < op.spans.length; i += 3) {
    if (op.spans[i] === y && x >= op.spans[i + 1]! && x <= op.spans[i + 2]!) return true;
  }
  return false;
}

/** Index of the newest Fill that covers `point`, or null (owner 2026-12-04: Erase shape also removes a colour fill). */
export function topmostFillAt(operations: readonly Operation[], point: Point): number | null {
  for (let i = operations.length - 1; i >= 0; i--) if (fillContains(operations[i]!, point)) return i;
  return null;
}

/** What Erase shape removes at `point`: a shape whose outline is under the cursor first, else the fill under it. */
export function eraseTargetAt(
  operations: readonly Operation[], point: Point, tolerancePx = ERASE_HIT_TOLERANCE_PX,
): number | null {
  return topmostOperationAt(operations, point, tolerancePx) ?? topmostFillAt(operations, point);
}
