// Owner decision B: deterministic geometry only. No browser state, timing or hidden inputs.
import type { Point } from '@vj/contracts';
import type { CandidateState, CandidateSnapshot, StrokeCandidate, DrawOperation, DrawPhase, DrawTool } from '../../model/index.ts';
import { stampBounds, stampOf } from './stamps.ts';
import { stepGridSnap, type SnapState, type GridOptions, type SnapAnchor } from './grid.ts';
import { GUIDES } from '../../model/guideConstants.ts';
import { closeEndpoints } from './fillEngine.ts';

export const ASSIST = Object.freeze({
  anchorPx: GUIDES.anchorPx, angleDeg: 7, squareSnap: .10, equalAxes: .12, closure: .20,
  minSizePx: 16, lineError: .012, closedError: .035, maxError: .09,
  rectangleRotationDeg: 15, samples: 96,
});
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Geometric anchors only: path ends, polygon corners, shape centres, never eraser paths. */
export function operationAnchors(op: DrawOperation, centresOnly = false): readonly Point[] {
  if (op.tool === 'ErasePen' || op.tool === 'EraseShape' || op.tool === 'Fill') return [];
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
  grid: GridOptions = { enabled: false },
): Point {
  if (!enabled || phase.kind === 'Move') return p;
  const tool = phase.tool;
  if (tool === 'Free' || tool === 'ErasePen' || tool === 'EraseShape' || tool === 'Fill' || tool === 'Curve' || tool === 'Edit') return p;
  if (phase.kind === 'Armed' || tool === 'Line' || tool === 'Rect') {
    const snap = stepDrawSnap(phase, p, operations, enabled, grid);
    if (snap.target) return snap.target.point;
    if (phase.kind === 'Armed') return p;
  }
  if (tool === 'Line') {
    const dx = p.x - phase.a.x; const dy = p.y - phase.a.y;
    const angle = Math.atan2(dy, dx); const snap = Math.round(angle / (Math.PI / 4)) * Math.PI / 4;
    const r = Math.hypot(dx, dy);
    const angled = Math.abs(angle - snap) > 1e-12 && Math.abs(angle - snap) <= ASSIST.angleDeg * Math.PI / 180
      ? { x: phase.a.x + r * Math.cos(snap), y: phase.a.y + r * Math.sin(snap) } : p;
    // An anchor takes precedence, keeping joined endpoints exact even when it is slightly off the snapped angle.
    return angled;
  }
  if (tool === 'Rect') {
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
    return { tool: 'Line', a: first, b: last, colour: raw.colour, widthPx: raw.widthPx, rawStroke: raw, assistName: 'line' };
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
      vertices: [...vertices, vertices[0]!], name: square ? 'square' : 'rectangle', error });
  }
  const corners = closedCorners(pts, size);
  if (corners.length === 3) {
    const [a, b, c] = corners as readonly [Point, Point, Point];
    const area = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
    const perimeter = pathLength([...corners, a]);
    if (area > size * size * .12 && length >= perimeter * .8 && length <= perimeter * 1.25) {
      fits.push({ tool: 'Triangle', a, b, vertices: [...corners, a], name: 'triangle',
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
      name: circle ? 'circle' : 'ellipse', error: fitError(errors, size) });
  }
  const fit = fits.sort((a, b) => a.error - b.error)[0];
  if (!fit || fit.error > ASSIST.closedError) return null;
  return { tool: fit.tool, a: fit.a, b: fit.b, vertices: fit.vertices,
    colour: raw.colour, widthPx: raw.widthPx, rawStroke: raw, assistName: fit.name };
}

// ---- v7 live completion: geometric evidence, immutable displayed snapshots, event time only --------

export interface CompletionOptions {
  readonly width?: number;
  readonly height?: number;
  readonly boundaryContact?: boolean;
  readonly gridEnabled?: boolean;
}
export const EMPTY_CANDIDATE: CandidateState = Object.freeze({ displayed: null, pending: null, sinceMs: 0 });

function extent(pts: readonly Point[]): number {
  return Math.max(Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)),
    Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)));
}

/** Pivoted least squares, on centred and scaled points (never screen-sized normal equations). */
function leastSquares(rows: readonly (readonly number[])[], values: readonly number[]): number[] | null {
  const n = rows[0]?.length ?? 0;
  const m = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) =>
    rows.reduce((s, r, k) => s + r[i]! * (j === n ? values[k]! : r[j]!), 0)));
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k]![i]!) > Math.abs(m[pivot]![i]!)) pivot = k;
    if (Math.abs(m[pivot]![i]!) < GUIDES.solverEpsilon) return null;
    [m[i], m[pivot]] = [m[pivot]!, m[i]!];
    const v = m[i]![i]!;
    for (let j = i; j <= n; j++) m[i]![j] = m[i]![j]! / v;
    for (let k = 0; k < n; k++) if (k !== i) {
      const f = m[k]![i]!;
      for (let j = i; j <= n; j++) m[k]![j] = m[k]![j]! - f * m[i]![j]!;
    }
  }
  const result = m.map((r) => r[n]!);
  return result.every(Number.isFinite) ? result : null;
}

/** Signed geometric distance to the nearest point on an axis-aligned ellipse. */
function ellipseResidual(p: Point, cx: number, cy: number, rx: number, ry: number): number {
  if (!(rx > 0 && ry > 0)) return Infinity;
  const x = Math.abs(p.x - cx); const y = Math.abs(p.y - cy);
  let t = Math.atan2(y * rx, x * ry);
  for (let i = 0; i < GUIDES.ellipseIterations; i++) {
    const c = Math.cos(t); const s = Math.sin(t);
    const f = (ry * ry - rx * rx) * s * c + rx * x * s - ry * y * c;
    const df = (ry * ry - rx * rx) * (c * c - s * s) + rx * x * c + ry * y * s;
    if (Math.abs(df) < GUIDES.solverEpsilon) break;
    t = Math.max(0, Math.min(Math.PI / 2, t - f / df));
  }
  const gap = Math.min(Math.hypot(x - rx * Math.cos(t), y - ry * Math.sin(t)),
    Math.hypot(x - rx, y), Math.hypot(x, y - ry));
  return gap * Math.sign(Math.hypot(x / rx, y / ry) - 1);
}

function roundFit(pts: readonly Point[], size: number, ellipse: boolean): DrawOperation | null {
  const origin = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
  const local = pts.map((p) => ({ x: (p.x - origin.x) / size, y: (p.y - origin.y) / size }));
  let params: number[];
  if (ellipse) {
    const v = leastSquares(local.map(({ x, y }) => [x * x, y * y, x, y]), local.map(() => 1));
    if (!v || v[0]! <= 0 || v[1]! <= 0) return null;
    const cx = -v[2]! / (2 * v[0]!); const cy = -v[3]! / (2 * v[1]!);
    const k = 1 + v[0]! * cx * cx + v[1]! * cy * cy;
    params = [cx, cy, Math.sqrt(k / v[0]!), Math.sqrt(k / v[1]!)];
  } else {
    const v = leastSquares(local.map(({ x, y }) => [2 * x, 2 * y, 1]), local.map(({ x, y }) => x * x + y * y));
    if (!v) return null;
    params = [v[0]!, v[1]!, Math.sqrt(v[2]! + v[0]! ** 2 + v[1]! ** 2)];
  }
  const residual = (p: Point, v: readonly number[]): number => ellipse
    ? ellipseResidual(p, v[0]!, v[1]!, v[2]!, v[3]!) : Math.hypot(p.x - v[0]!, p.y - v[1]!) - v[2]!;
  // Refine the algebraic seed against geometric residuals, preserving observed intent rather than its bounding box.
  for (let i = 0; i < GUIDES.fitIterations; i++) {
    if (!params.every(Number.isFinite) || params.slice(2).some((r) => r <= 0)) return null;
    const errors = local.map((p) => residual(p, params));
    const rows = local.map((p, k) => params.map((_, j) => {
      const v = [...params]; v[j] = v[j]! + GUIDES.derivativeStep;
      return (residual(p, v) - errors[k]!) / GUIDES.derivativeStep;
    }));
    const delta = leastSquares(rows, errors.map((e) => -e));
    if (!delta) break;
    const next = params.map((v, j) => v + delta[j]!);
    if (next.slice(2).some((r) => r <= 0)
      || local.reduce((s, p) => s + residual(p, next) ** 2, 0) > errors.reduce((s, e) => s + e * e, 0)) break;
    params = next;
    if (Math.max(...delta.map(Math.abs)) < GUIDES.solverEpsilon) break;
  }
  if (!params.every(Number.isFinite)) return null;
  const a = { x: origin.x + params[0]! * size, y: origin.y + params[1]! * size };
  const rx = params[2]! * size; const ry = ellipse ? params[3]! * size : rx;
  if (Math.min(rx, ry) < GUIDES.minimumAxisPx) return null;
  return { tool: ellipse ? 'Ellipse' : 'Circle', a,
    b: { x: a.x + rx, y: a.y + (ellipse ? ry : 0) }, colour: '', widthPx: 0 };
}

function residuals(op: DrawOperation, pts: readonly Point[]): readonly number[] {
  if (op.vertices) return polygonError(pts, op.vertices.slice(0, -1));
  if (op.tool === 'Line') return pts.map((p) => segmentDistance(p, op.a, op.b));
  const rx = dist(op.a, op.b);
  return pts.map((p) => op.tool === 'Circle' ? Math.abs(dist(p, op.a) - rx)
    : Math.abs(ellipseResidual(p, op.a.x, op.a.y, Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y))));
}

function winding(pts: readonly Point[], op: DrawOperation): boolean {
  const rx = op.tool === 'Circle' ? dist(op.a, op.b) : Math.abs(op.b.x - op.a.x);
  const ry = op.tool === 'Circle' ? rx : Math.abs(op.b.y - op.a.y);
  const angles = pts.map((p) => Math.atan2((p.y - op.a.y) / ry, (p.x - op.a.x) / rx));
  const steps = angles.slice(1).map((a, i) => Math.atan2(Math.sin(a - angles[i]!), Math.cos(a - angles[i]!)));
  const total = steps.reduce((s, a) => s + a, 0); const sign = Math.sign(total);
  const backwards = steps.reduce((s, a) => s + (a * sign < 0 ? Math.abs(a) : 0), 0);
  return backwards <= GUIDES.windingNoiseRad && Math.abs(total) <= 2 * Math.PI + GUIDES.windingNoiseRad
    && Math.abs(total) + GUIDES.solverEpsilon >= (op.tool === 'Circle' ? GUIDES.circleSweepRad : GUIDES.ellipseSweepRad);
}

/** Three entire sides and observed coverage on the fourth, independent of start corner and winding. */
function rectangleCoverage(pts: readonly Point[], vertices: readonly Point[], size: number): boolean {
  const corners = vertices.slice(0, -1);
  const lengths = corners.map((a, i) => dist(a, corners[(i + 1) % corners.length]!));
  const perimeter = lengths.reduce((s, n) => s + n, 0);
  const intervals: [number, number][][] = corners.map(() => []);
  const project = (p: Point, i: number): number => {
    const a = corners[i]!; const b = corners[(i + 1) % corners.length]!;
    return Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / lengths[i]! ** 2));
  };
  for (let k = 1; k < pts.length; k++) for (let i = 0; i < corners.length; i++) {
    const a = corners[i]!; const b = corners[(i + 1) % corners.length]!;
    const before = pts[k - 1]!; const after = pts[k]!;
    if (segmentDistance(before, a, b) <= size * GUIDES.sideEndTolerance
      && segmentDistance(after, a, b) <= size * GUIDES.sideEndTolerance) {
      const lo = project(before, i); const hi = project(after, i);
      intervals[i]!.push([Math.min(lo, hi), Math.max(lo, hi)]);
    }
  }
  const positions: number[] = [];
  for (const p of pts) {
    const gaps = corners.map((a, i) => segmentDistance(p, a, corners[(i + 1) % corners.length]!));
    const edge = gaps.indexOf(Math.min(...gaps)); const a = corners[edge]!; const b = corners[(edge + 1) % corners.length]!;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / lengths[edge]! ** 2));
    positions.push(lengths.slice(0, edge).reduce((s, n) => s + n, 0) + t * lengths[edge]!);
  }
  const steps = positions.slice(1).map((p, i) => {
    let d = p - positions[i]!;
    if (d > perimeter / 2) d -= perimeter;
    if (d < -perimeter / 2) d += perimeter;
    return d;
  });
  const total = steps.reduce((s, d) => s + d, 0); const direction = Math.sign(total);
  if (Math.abs(total) > perimeter + size * GUIDES.rectangleBacktrack
    || steps.reduce((s, d) => s + (d * direction < 0 ? Math.abs(d) : 0), 0) > size * GUIDES.rectangleBacktrack) return false;
  const coverage = intervals.map((ranges) => {
    let length = 0; let end = 0;
    for (const [lo, hi] of ranges.sort((a, b) => a[0] - b[0])) {
      length += Math.max(0, hi - Math.max(lo, end)); end = Math.max(end, hi);
    }
    return length;
  });
  return coverage.filter((c) => c >= 1 - 2 * GUIDES.sideEndTolerance).length >= 3
    && coverage.every((c) => c + GUIDES.solverEpsilon >= GUIDES.fourthSide);
}

function inBounds(op: DrawOperation, options: CompletionOptions): boolean {
  let points: readonly Point[];
  if (op.vertices) points = op.vertices;
  else if (op.tool === 'Line') points = [op.a, op.b];
  else {
    const rx = op.tool === 'Circle' ? dist(op.a, op.b) : Math.abs(op.b.x - op.a.x);
    const ry = op.tool === 'Circle' ? rx : Math.abs(op.b.y - op.a.y);
    points = [{ x: op.a.x - rx, y: op.a.y - ry }, { x: op.a.x + rx, y: op.a.y + ry }];
  }
  return points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)
    && (options.width === undefined || (p.x >= GUIDES.insetPx && p.x <= options.width - GUIDES.insetPx))
    && (options.height === undefined || (p.y >= GUIDES.insetPx && p.y <= options.height - GUIDES.insetPx)));
}

/** Validate the exact shown geometry against an onset-trimmed path; this never refits or moves the snapshot. */
export function validateCandidateSnapshot(candidate: StrokeCandidate, raw: DrawOperation, options: CompletionOptions = {}, entry = false): boolean {
  if (raw.tool !== 'Free' || !raw.points || raw.points.length < 3 || options.boundaryContact
    || raw.points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y)) || !inBounds(candidate.operation, options)) return false;
  const pts = resampleStroke(raw.points); const size = extent(pts);
  if (size < ASSIST.minSizePx) return false;
  const errors = residuals(candidate.operation, pts);
  const maximum = Math.max(...errors) / size;
  if (!Number.isFinite(maximum) || maximum > (entry ? GUIDES.entryMax : GUIDES.retentionMax)) return false;
  const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length) / size;
  if (entry && rms > (candidate.family === 'line' ? ASSIST.lineError : GUIDES.entryRms)) return false;
  if (candidate.family === 'line') return recognizeStroke(raw)?.tool === 'Line';
  return candidate.family === 'rectangle' ? rectangleCoverage(pts, candidate.operation.vertices!, size) : winding(pts, candidate.operation);
}

/** Conservative partial completion only. No L, open triangle, arbitrary curve or extrapolated ray. */
export function fitPartialStroke(raw: DrawOperation, operations: readonly DrawOperation[] = [], options: CompletionOptions = {}): StrokeCandidate | null {
  if (raw.tool !== 'Free' || !raw.points || raw.points.length < 3 || options.boundaryContact
    || raw.points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const pts = resampleStroke(raw.points); const size = extent(pts);
  if (size < ASSIST.minSizePx) return null;
  const candidates: StrokeCandidate[] = [];
  const candidateOf = (op: DrawOperation, family: StrokeCandidate['family'], snap?: Readonly<{ from: Point; to: Point }>): StrokeCandidate => {
    const errors = residuals(op, pts);
    return { family, operation: op, snap, size, error: Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length) / size };
  };
  const add = (op: DrawOperation, family: StrokeCandidate['family']): void => {
    const styled = { ...op, colour: raw.colour, widthPx: raw.widthPx, rawStroke: undefined };
    const unsnapped = candidateOf(styled, family);
    if (!validateCandidateSnapshot(unsnapped, raw, options, true)) return;
    const snapped = snapFittedOperation(styled, operations, options);
    const snappedCand = candidateOf(snapped.operation, family, snapped.snap);
    if (validateCandidateSnapshot(snappedCand, raw, options, true)) {
      candidates.push(snappedCand);
      return;
    }
    if (styled.tool === 'Line') {
      const onlyA = snapFittedOperation(styled, operations, options, 'a');
      const candA = candidateOf(onlyA.operation, family, onlyA.snap);
      const validA = onlyA.snap !== undefined && validateCandidateSnapshot(candA, raw, options, true);
      const onlyB = snapFittedOperation(styled, operations, options, 'b');
      const candB = candidateOf(onlyB.operation, family, onlyB.snap);
      const validB = onlyB.snap !== undefined && validateCandidateSnapshot(candB, raw, options, true);
      if (validA && validB) {
        candidates.push(candA.error <= candB.error ? candA : candB);
        return;
      }
      if (validA) { candidates.push(candA); return; }
      if (validB) { candidates.push(candB); return; }
    }
    candidates.push(unsnapped);
  };
  const line = recognizeStroke(raw);
  if (line?.tool === 'Line') add(line, 'line');
  if (size >= ASSIST.minSizePx) {
    const circle = roundFit(pts, size, false); const ellipse = roundFit(pts, size, true);
    if (circle) add({ ...circle, assistName: 'circle' }, 'circle');
    if (ellipse) add({ ...ellipse, assistName: 'ellipse' }, 'ellipse');
    const length = pathLength(pts);
    for (let deg = -ASSIST.rectangleRotationDeg; deg <= ASSIST.rectangleRotationDeg; deg += GUIDES.rectangleStepDeg) {
      const c = Math.cos(deg * Math.PI / 180); const s = Math.sin(deg * Math.PI / 180);
      const local = pts.map((p) => ({ x: p.x * c + p.y * s, y: -p.x * s + p.y * c }));
      const lx = Math.min(...local.map((p) => p.x)); const rx = Math.max(...local.map((p) => p.x));
      const ty = Math.min(...local.map((p) => p.y)); const by = Math.max(...local.map((p) => p.y));
      const w = rx - lx; const h = by - ty;
      if (Math.min(w, h) < 2 * GUIDES.minimumAxisPx || length > 2 * (w + h) * 1.25) continue;
      const square = Math.abs(w - h) / Math.max(w, h) < ASSIST.equalAxes;
      const cx = (lx + rx) / 2; const cy = (ty + by) / 2;
      const hw = square ? (w + h) / 4 : w / 2; const hh = square ? hw : h / 2;
      const vertices = [{ x: cx - hw, y: cy - hh }, { x: cx + hw, y: cy - hh },
        { x: cx + hw, y: cy + hh }, { x: cx - hw, y: cy + hh }]
        .map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
      add({ tool: square ? 'Square' : 'Rect', a: vertices[0]!, b: vertices[2]!, vertices: [...vertices, vertices[0]!],
        colour: raw.colour, widthPx: raw.widthPx, assistName: square ? 'square' : 'rectangle' }, 'rectangle');
    }
  }
  // Alternatives within a family (rectangle orientations) do not count as ambiguous competing families.
  const best = new Map<StrokeCandidate['family'], StrokeCandidate>();
  for (const candidate of candidates) if (!best.has(candidate.family) || candidate.error < best.get(candidate.family)!.error) best.set(candidate.family, candidate);
  const circle = best.get('circle'); const ellipse = best.get('ellipse');
  if (circle && ellipse) {
    if (ellipse.error < circle.error * (1 - GUIDES.improvement)) best.delete('circle'); else best.delete('ellipse');
  }
  const ranked = [...best.values()].sort((a, b) => a.error - b.error);
  if (ranked[1] && ranked[1].error < ranked[0]!.error * GUIDES.runnerUpRatio + GUIDES.solverEpsilon) return null;
  return ranked[0] ?? null;
}

function landmarkMovement(a: StrokeCandidate, b: StrokeCandidate): number {
  const ap = a.operation.vertices ?? [a.operation.a, a.operation.b];
  const bp = b.operation.vertices ?? [b.operation.a, b.operation.b];
  return ap.length !== bp.length ? Infinity : Math.max(...ap.map((p, i) => dist(p, bp[i]!)));
}

/** Stability advances on every event, including stationary samples; nothing here commits ink. */
export function stepCandidate(previous: CandidateState, candidate: StrokeCandidate | null, raw: DrawOperation,
  tMs: number, options: CompletionOptions = {}, frozen = false): CandidateState {
  const displayed = previous.displayed && validateCandidateSnapshot(previous.displayed, raw, options) ? previous.displayed : null;
  if (frozen) return { displayed, pending: null, sinceMs: tMs };
  const displayedErrors = displayed ? residuals(displayed.operation, resampleStroke(raw.points ?? [])) : [];
  const displayedError = displayedErrors.length ? Math.sqrt(displayedErrors.reduce((s, e) => s + e * e, 0) / displayedErrors.length) / extent(raw.points!) : Infinity;
  if (!candidate || (displayed && (candidate.family === displayed.family
    || candidate.error > displayedError * (1 - GUIDES.improvement)))) return { displayed, pending: null, sinceMs: tMs };
  const stable = previous.pending?.family === candidate.family
    && landmarkMovement(previous.pending, candidate) <= GUIDES.landmarkCell * GUIDES.spacingPx;
  const sinceMs = stable ? previous.sinceMs : tMs;
  // A contradicted displayed fit starts a fresh entry window, even if a challenger was already pending.
  if (previous.displayed && !displayed) return { displayed: null, pending: candidate, sinceMs: tMs };
  return tMs - sinceMs >= GUIDES.stableMs ? { displayed: candidate, pending: null, sinceMs: tMs }
    : { displayed, pending: stable ? previous.pending : candidate, sinceMs };
}

export function candidateAt(history: readonly CandidateSnapshot[], onsetMs: number): StrokeCandidate | null | undefined {
  for (let i = history.length - 1; i >= 0; i--) if (history[i]!.tMs <= onsetMs) return history[i]!.candidate;
  return undefined;
}

/** Snap a fit as one rigid shape; endpoint snaps are independent only for lines. */
function snapFittedOperation(op: DrawOperation, operations: readonly DrawOperation[], options: CompletionOptions,
  lineEnd: 'both' | 'a' | 'b' = 'both'):
  Readonly<{ operation: DrawOperation; snap?: Readonly<{ from: Point; to: Point }> }> {
  const anchors = snapAnchors(operations, op.tool !== 'Line');
  const snap = (p: Point): Point => stepGridSnap(undefined, p, anchors, { ...options, enabled: options.gridEnabled === true, anchorPx: ASSIST.anchorPx }).target?.point ?? p;
  if (op.tool === 'Line') {
    const a = lineEnd === 'b' ? op.a : snap(op.a);
    const b = lineEnd === 'a' ? op.b : snap(op.b);
    const marker = dist(b, op.b) > 0 ? { from: op.b, to: b } : dist(a, op.a) > 0 ? { from: op.a, to: a } : undefined;
    return { operation: { ...op, a, b }, snap: marker };
  }
  const from = op.vertices ? mid(op.a, op.b) : op.a;
  const to = snap(from); const dx = to.x - from.x; const dy = to.y - from.y;
  const move = (p: Point): Point => ({ x: p.x + dx, y: p.y + dy });
  return { operation: { ...op, a: move(op.a), b: move(op.b), vertices: op.vertices?.map(move) },
    snap: dx !== 0 || dy !== 0 ? { from, to } : undefined };
}


const snapAnchors = (operations: readonly DrawOperation[], centresOnly = false): readonly SnapAnchor[] =>
  operations.flatMap((owner) => operationAnchors(owner, centresOnly).map((point, index) => ({ owner, index, point })));

/** Shared by session samples, rendering and commit; circle/stamp radii and all raw paths stay unsnapped. */
export function stepDrawSnap(phase: DrawPhase, p: Point, operations: readonly DrawOperation[], enabled: boolean,
  grid: GridOptions = { enabled: false }): SnapState {
  if (!enabled || phase.kind === 'Move' || ['Free', 'ErasePen', 'EraseShape', 'Fill', 'Curve', 'Edit'].includes(phase.tool)
    || (phase.kind === 'Preview' && phase.tool !== 'Line' && phase.tool !== 'Rect')) return { from: p, target: null };
  const centres = phase.kind === 'Armed' && (phase.tool === 'Circle' || phase.tool === 'Square' || stampOf(phase.tool) !== undefined);
  return stepGridSnap(phase.snap, p, snapAnchors(operations, centres), { ...grid, anchorPx: ASSIST.anchorPx });
}

/** Stroke endpoints and polygon corners used by pen-up endpoint closing ("làm nốt điểm"). */
function endpointAnchors(op: DrawOperation): readonly Point[] {
  if (op.tool === 'ErasePen' || op.tool === 'EraseShape' || op.tool === 'Fill' || op.tool === 'Circle') return [];
  if (op.vertices?.length) return op.vertices.slice(0, -1);
  const stamp = stampOf(op.tool);
  if (stamp !== undefined) {
    const box = stampBounds(stamp.id, op.a, op.b);
    return stamp.outline.every((part) => part.kind === 'move' || part.kind === 'line')
      ? stamp.outline.map((part) => ({
        x: box.x + (op.flipX ? 1 - part.to.x : part.to.x) * box.width,
        y: box.y + part.to.y * box.height,
      })) : [];
  }
  if (op.tool === 'Square') {
    const r = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
    return [
      { x: op.a.x - r, y: op.a.y - r }, { x: op.a.x + r, y: op.a.y - r },
      { x: op.a.x + r, y: op.a.y + r }, { x: op.a.x - r, y: op.a.y + r },
    ];
  }
  if (op.tool === 'Rect') return [op.a, op.b, { x: op.a.x, y: op.b.y }, { x: op.b.x, y: op.a.y }];
  return [op.a, op.b];
}

/** Snap a freehand stroke's end onto its start or another stroke's endpoint when "Tự chỉnh hình" is enabled. */
export function closeFreehandEndpoints(
  points: readonly Point[],
  operations: readonly DrawOperation[],
  widthPx: number,
  enabled: boolean,
): readonly Point[] {
  if (!enabled || points.length < 2) return points;
  const closePx = Math.max(14, Math.min(24, 14 + widthPx / 2));
  const anchors = operations.flatMap(endpointAnchors);
  if (pathLength(points) < closePx) {
    // Never self-close a short open stroke whose total length is below the snap radius; still allow snapping to other strokes' anchors.
    if (anchors.length === 0) return points;
    const last = points[points.length - 1]!;
    const snapped = closeEndpoints([points[0]!, last], anchors, closePx);
    if (snapped.length === 2 && (snapped[1]!.x !== last.x || snapped[1]!.y !== last.y)) {
      return [...points.slice(0, -1), snapped[1]!];
    }
    return points;
  }
  return closeEndpoints(points, anchors, closePx);
}

export type { CandidateState, CandidateSnapshot, StrokeCandidate } from '../../model/index.ts';
