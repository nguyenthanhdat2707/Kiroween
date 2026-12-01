// Owner decision B: deterministic geometry only. No browser state, timing or hidden inputs.
import type { Point } from '@vj/contracts';
import type { DrawOperation, DrawPhase, DrawTool } from '../../model/index.ts';
import { stampBounds, stampOf } from './stamps.ts';

export const ASSIST = Object.freeze({
  anchorPx: 18, angleDeg: 7, squareSnap: .10, equalAxes: .12, closure: .20,
  minSizePx: 16, lineError: .012, closedError: .035, maxError: .09,
  rectangleRotationDeg: 15, samples: 96,
});
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function nearest(p: Point, targets: readonly Point[]): Point {
  let best = p; let gap: number = ASSIST.anchorPx;
  for (const q of targets) {
    const d = dist(p, q);
    if (d <= gap) { best = q; gap = d; }
  }
  return { ...best };
}

/** Geometric anchors only: path ends, polygon corners, shape centres, never eraser paths. */
export function operationAnchors(op: DrawOperation, centresOnly = false): readonly Point[] {
  if (op.tool === 'ErasePen' || op.tool === 'EraseShape') return [];
  if (op.vertices?.length) {
    const corners = op.vertices.slice(0, -1);
    const centre = { x: corners.reduce((s, p) => s + p.x, 0) / corners.length,
      y: corners.reduce((s, p) => s + p.y, 0) / corners.length };
    return centresOnly ? [centre] : [...corners, centre];
  }
  if (op.tool === 'Circle' || op.tool === 'Square' || stampOf(op.tool)) {
    if (centresOnly || op.tool === 'Circle') return [op.a];
    const box = op.tool === 'Square'
      ? (() => { const r = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
        return { x: op.a.x - r, y: op.a.y - r, width: 2 * r, height: 2 * r }; })()
      : stampBounds(stampOf(op.tool)!.id, op.a, op.b);
    if (op.tool !== 'Square') {
      const stamp = stampOf(op.tool)!;
      const corners = stamp.outline.every((part) => part.kind === 'move' || part.kind === 'line')
        ? stamp.outline.map((part) => ({
          x: box.x + (op.flipX ? 1 - part.to.x : part.to.x) * box.width,
          y: box.y + part.to.y * box.height,
        })) : [];
      return [op.a, ...corners];
    }
    return [op.a, { x: box.x, y: box.y }, { x: box.x + box.width, y: box.y },
      { x: box.x + box.width, y: box.y + box.height }, { x: box.x, y: box.y + box.height }];
  }
  const centre = mid(op.a, op.b);
  if (centresOnly) return op.tool === 'Rect' ? [centre] : [];
  return op.tool === 'Rect'
    ? [op.a, op.b, { x: op.a.x, y: op.b.y }, { x: op.b.x, y: op.a.y }, centre]
    : op.tool === 'Line' ? [op.a, op.b, centre] : [op.a, op.b];
}

/** Same input/output geometry is used by placement and the live preview. */
export function snapDrawPoint(
  phase: DrawPhase, p: Point, operations: readonly DrawOperation[], enabled: boolean,
): Point {
  if (!enabled || phase.kind === 'Move') return p;
  const tool = phase.tool;
  if (tool === 'Free' || tool === 'ErasePen' || tool === 'EraseShape' || tool === 'Curve') return p;
  const centres = tool === 'Circle' || tool === 'Square' || stampOf(tool) !== undefined;
  if (phase.kind === 'Armed') return nearest(p, operations.flatMap((op) => operationAnchors(op, centres)));
  if (tool === 'Line') {
    const dx = p.x - phase.a.x; const dy = p.y - phase.a.y;
    const angle = Math.atan2(dy, dx); const snap = Math.round(angle / (Math.PI / 4)) * Math.PI / 4;
    const r = Math.hypot(dx, dy);
    const angled = Math.abs(angle - snap) > 1e-12 && Math.abs(angle - snap) <= ASSIST.angleDeg * Math.PI / 180
      ? { x: phase.a.x + r * Math.cos(snap), y: phase.a.y + r * Math.sin(snap) } : p;
    // An anchor takes precedence, keeping joined endpoints exact even when it is slightly off the snapped angle.
    const anchor = nearest(p, operations.flatMap((op) => operationAnchors(op)));
    return anchor.x !== p.x || anchor.y !== p.y ? anchor : angled;
  }
  if (tool === 'Rect') {
    const anchor = nearest(p, operations.flatMap((op) => operationAnchors(op)));
    if (anchor.x !== p.x || anchor.y !== p.y) return anchor;
    const dx = p.x - phase.a.x; const dy = p.y - phase.a.y;
    const size = Math.max(Math.abs(dx), Math.abs(dy));
    if (size > 0 && Math.abs(Math.abs(dx) - Math.abs(dy)) / size < ASSIST.squareSnap) {
      return { x: phase.a.x + Math.sign(dx) * size, y: phase.a.y + Math.sign(dy) * size };
    }
  }
  return p;
}

const segmentDistance = (p: Point, a: Point, b: Point): number => {
  const dx = b.x - a.x; const dy = b.y - a.y;
  const k = dx * dx + dy * dy;
  const t = k === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / k));
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
};
const pathLength = (pts: readonly Point[]): number => pts.slice(1).reduce((s, p, i) => s + dist(pts[i]!, p), 0);

/** Arc-length resampling prevents slow corners / camera frame rate from dominating the fit. */
export function resampleStroke(points: readonly Point[], count: number = ASSIST.samples): readonly Point[] {
  const length = pathLength(points);
  if (points.length < 2 || length === 0 || count < 2) return points;
  const out: Point[] = [points[0]!];
  let i = 1; let start = 0;
  for (let j = 1; j < count - 1; j++) {
    const target = length * j / (count - 1);
    while (i < points.length - 1 && start + dist(points[i - 1]!, points[i]!) < target) {
      start += dist(points[i - 1]!, points[i]!); i++;
    }
    const a = points[i - 1]!; const b = points[i]!; const span = dist(a, b);
    const t = span === 0 ? 0 : (target - start) / span;
    out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  }
  out.push(points[points.length - 1]!);
  return out;
}

function simplify(points: readonly Point[], tolerance: number): readonly Point[] {
  if (points.length <= 2) return points;
  let max = 0; let split = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = segmentDistance(points[i]!, points[0]!, points[points.length - 1]!);
    if (d > max) { max = d; split = i; }
  }
  return max <= tolerance ? [points[0]!, points[points.length - 1]!]
    : [...simplify(points.slice(0, split + 1), tolerance).slice(0, -1), ...simplify(points.slice(split), tolerance)];
}

function closedCorners(points: readonly Point[], size: number): readonly Point[] {
  // Split a closed loop at two far-apart points, then simplify both halves; starting halfway along an edge is OK.
  let far = 1;
  for (let i = 2; i < points.length; i++) if (dist(points[0]!, points[i]!) > dist(points[0]!, points[far]!)) far = i;
  let corners = [...simplify(points.slice(0, far + 1), size * .04).slice(0, -1),
    ...simplify([...points.slice(far), points[0]!], size * .04).slice(0, -1)];
  let changed = true;
  while (changed && corners.length > 3) {
    changed = false;
    for (let i = 0; i < corners.length; i++) {
      if (segmentDistance(corners[i]!, corners[(i + corners.length - 1) % corners.length]!,
        corners[(i + 1) % corners.length]!) <= size * .04) {
        corners = corners.filter((_, k) => k !== i); changed = true; break;
      }
    }
  }
  return corners;
}

type Fit = Readonly<{ tool: DrawTool; a: Point; b: Point; vertices?: readonly Point[]; name: string; error: number }>;
function polygonError(points: readonly Point[], vertices: readonly Point[]): readonly number[] {
  return points.map((p) => Math.min(...vertices.map((a, i) => segmentDistance(p, a, vertices[(i + 1) % vertices.length]!))));
}
function fitError(errors: readonly number[], size: number): number {
  if (Math.max(...errors) / size > ASSIST.maxError) return Infinity;
  return Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length) / size;
}

/** Recognize one completed pencil stroke. Null means preserve the exact recorded operation. */
export function recognizeStroke(raw: DrawOperation): DrawOperation | null {
  if (raw.tool !== 'Free' || !raw.points || raw.points.length < 3
    || raw.points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const pts = resampleStroke(raw.points);
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
  const left = Math.min(...xs); const top = Math.min(...ys);
  const width = Math.max(...xs) - left; const height = Math.max(...ys) - top;
  const size = Math.max(width, height); const length = pathLength(pts);
  if (size < ASSIST.minSizePx) return null;
  const first = pts[0]!; const last = pts[pts.length - 1]!;
  const closed = dist(first, last) <= size * ASSIST.closure;
  if (!closed) {
    const error = fitError(pts.map((p) => segmentDistance(p, first, last)), size);
    if (error > ASSIST.lineError || length > dist(first, last) * 1.12) return null;
    // A repeated wave is intentional freehand, even when its average error looks nearly straight.
    // Ignore sub-pixel jitter around the chord so a noisy straight stroke can still qualify.
    const dx = last.x - first.x; const dy = last.y - first.y;
    const chord = dist(first, last);
    let side = 0; let crossings = 0;
    for (const p of pts) {
      const deviation = (dx * (p.y - first.y) - dy * (p.x - first.x)) / chord;
      if (Math.abs(deviation) <= .5) continue;
      const nextSide = Math.sign(deviation);
      if (side !== 0 && side !== nextSide && ++crossings >= 2) return null;
      side = nextSide;
    }
    return { tool: 'Line', a: first, b: last, colour: raw.colour, widthPx: raw.widthPx, rawStroke: raw, assistName: 'đường thẳng' };
  }
  if (Math.min(width, height) < 8) return null;
  const fits: Fit[] = [];
  // Search only the approved near-axis orientations; no assumptions about the starting corner or winding.
  for (let deg = -ASSIST.rectangleRotationDeg; deg <= ASSIST.rectangleRotationDeg; deg += .5) {
    const angle = deg * Math.PI / 180; const c = Math.cos(angle); const s = Math.sin(angle);
    const local = pts.map((p) => ({ x: p.x * c + p.y * s, y: -p.x * s + p.y * c }));
    const lx = Math.min(...local.map((p) => p.x)); const rx = Math.max(...local.map((p) => p.x));
    const ty = Math.min(...local.map((p) => p.y)); const by = Math.max(...local.map((p) => p.y));
    const w = rx - lx; const h = by - ty;
    if (Math.min(w, h) < 8 || length < 2 * (w + h) * .8 || length > 2 * (w + h) * 1.25) continue;
    const square = Math.abs(w - h) / Math.max(w, h) < ASSIST.equalAxes;
    const cx = (lx + rx) / 2; const cy = (ty + by) / 2;
    const hw = square ? (w + h) / 4 : w / 2; const hh = square ? hw : h / 2;
    const vertices = [{ x: cx - hw, y: cy - hh }, { x: cx + hw, y: cy - hh },
      { x: cx + hw, y: cy + hh }, { x: cx - hw, y: cy + hh }]
      .map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
    const error = fitError(polygonError(pts, vertices), size);
    fits.push({ tool: square ? 'Square' : 'Rect', a: vertices[0]!, b: vertices[2]!,
      vertices: [...vertices, vertices[0]!], name: square ? 'hình vuông' : 'hình chữ nhật', error });
  }
  const corners = closedCorners(pts, size);
  if (corners.length === 3) {
    const [a, b, c] = corners as readonly [Point, Point, Point];
    const area = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
    const perimeter = pathLength([...corners, a]);
    if (area > size * size * .12 && length >= perimeter * .8 && length <= perimeter * 1.25) {
      fits.push({ tool: 'Triangle', a, b, vertices: [...corners, a], name: 'tam giác',
        error: fitError(polygonError(pts, corners), size) });
    }
  }
  const centre = { x: left + width / 2, y: top + height / 2 };
  const circle = Math.abs(width - height) / size < ASSIST.equalAxes;
  const rx = circle ? (width + height) / 4 : width / 2; const ry = circle ? rx : height / 2;
  const perimeter = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  if (length >= perimeter * .8 && length <= perimeter * 1.25) {
    const errors = pts.map((p) => {
      const x = p.x - centre.x; const y = p.y - centre.y;
      const r = Math.hypot(x / rx, y / ry);
      return Math.abs(r - 1) * Math.hypot(x, y) / Math.max(r, 1e-9);
    });
    fits.push({ tool: circle ? 'Circle' : 'Ellipse', a: centre,
      b: circle ? { x: centre.x + rx, y: centre.y } : { x: centre.x + rx, y: centre.y + ry },
      name: circle ? 'hình tròn' : 'elip', error: fitError(errors, size) });
  }
  const fit = fits.sort((a, b) => a.error - b.error)[0];
  if (!fit || fit.error > ASSIST.closedError) return null;
  return { tool: fit.tool, a: fit.a, b: fit.b, vertices: fit.vertices,
    colour: raw.colour, widthPx: raw.widthPx, rawStroke: raw, assistName: fit.name };
}
