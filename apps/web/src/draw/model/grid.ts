// Pure, stateful anchor/grid snapping. All coordinates are canvas content-box CSS pixels.
import type { Point } from '@vj/contracts';
import type { SnapAnchor, SnapState } from '../../model/index.ts';
import { GUIDES } from '../../model/guideConstants.ts';

export interface GridOptions {
  readonly enabled?: boolean;
  readonly anchorPx?: number;
  readonly spacing?: number;
  readonly width?: number;
  readonly height?: number;
  readonly inset?: number;
}
const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const eligible = (p: Point, o: GridOptions): boolean => Number.isFinite(p.x) && Number.isFinite(p.y)
  && (o.width === undefined || (p.x >= (o.inset ?? GUIDES.insetPx) && p.x <= o.width - (o.inset ?? GUIDES.insetPx)))
  && (o.height === undefined || (p.y >= (o.inset ?? GUIDES.insetPx) && p.y <= o.height - (o.inset ?? GUIDES.insetPx)));

/** Indexed multiples (never repeated addition) keep fractional spacing anchored through resize/DPR changes. */
export function gridPoints(width: number, height: number, spacing = GUIDES.spacingPx): readonly Point[] {
  if (!(spacing > 0) || ![width, height, spacing].every(Number.isFinite) || width < 0 || height < 0) return [];
  const points: Point[] = [];
  for (let row = 0; row <= Math.floor(height / spacing); row++) {
    for (let col = 0; col <= Math.floor(width / spacing); col++) points.push({ x: col * spacing, y: row * spacing });
  }
  return points;
}

/** Retain an eligible anchor identity; anchors override grid hysteresis. Equal distances use input order. */
export function stepGridSnap(previous: SnapState | undefined, p: Point, anchors: readonly SnapAnchor[],
  options: GridOptions = {}): SnapState {
  const from = { ...p };
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return { from, target: null };
  const old = previous?.target;
  const anchorPx = options.anchorPx ?? GUIDES.anchorPx;
  const retained = old?.kind === 'anchor' ? anchors.find((a) => a.owner === old.anchor.owner && a.index === old.anchor.index) : undefined;
  if (retained && eligible(retained.point, options) && gap(p, retained.point) <= anchorPx) {
    return { from, target: { kind: 'anchor', anchor: retained, point: retained.point } };
  }
  let nearest: SnapAnchor | undefined; let distance = anchorPx;
  for (const a of anchors) {
    const d = gap(p, a.point);
    if (eligible(a.point, options) && d <= distance && (!nearest || d < distance)) { nearest = a; distance = d; }
  }
  if (nearest) return { from, target: { kind: 'anchor', anchor: nearest, point: nearest.point } };
  const spacing = options.spacing ?? GUIDES.spacingPx;
  if (options.enabled === false || !(spacing > 0) || !Number.isFinite(spacing)) return { from, target: null };
  if (old?.kind === 'grid' && eligible(old.point, options) && gap(p, old.point) <= GUIDES.gridReleasePx
    && Math.abs(old.point.x / spacing - Math.round(old.point.x / spacing)) <= GUIDES.solverEpsilon
    && Math.abs(old.point.y / spacing - Math.round(old.point.y / spacing)) <= GUIDES.solverEpsilon) return { from, target: old };
  const point = { x: Math.round(p.x / spacing) * spacing, y: Math.round(p.y / spacing) * spacing };
  return eligible(point, options) && gap(p, point) <= Math.min(GUIDES.gridCapturePx, spacing / 2)
    ? { from, target: { kind: 'grid', point } } : { from, target: null };
}

export type { SnapAnchor, SnapState } from '../../model/index.ts';
