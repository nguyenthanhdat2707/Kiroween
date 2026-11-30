// Screen layout, hit testing and magnet snap (task 6.2, R7.3, R8.5, R8.8, R13.5). Pure, no DOM.
import type { Bounds, Point, TargetId } from '@vj/contracts';
import { TUNABLES } from '@vj/dsp';
import type { LayoutSnapshot, Rect, Screen, TargetRect } from '../model/index.ts';

/** Fixed_Controls of the Day-1 slice. Each shares its effect with the matching Command (R8.5). */
export const CONTROL = Object.freeze({
  start: 'control:start',
  line: 'control:line',
  undo: 'control:undo',
  export: 'control:export',
  pause: 'control:pause',
  recentre: 'control:recentre',
  stop: 'control:stop-camera-mic',
} as const satisfies Record<string, TargetId>);

export type ControlId = (typeof CONTROL)[keyof typeof CONTROL];

const STUDIO_TOOLBAR: readonly ControlId[] = [CONTROL.line, CONTROL.undo, CONTROL.export, CONTROL.pause, CONTROL.recentre];
const CALIBRATE_TOOLBAR: readonly ControlId[] = [CONTROL.start];

const rect = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });

/**
 * Targets of a Screen inside `stage`. One toolbar row at the top: the screen's controls from the left,
 * Stop Camera and Mic at the right end with a free gap of at least `minTargetPx` (R8.8); every control is at
 * least `minTargetPx` square (R7.3). Voice Studio adds the canvas one `minTargetPx` below the toolbar.
 */
export function layoutTargets(screen: Screen, stage: Bounds, minTargetPx: number): readonly TargetRect[] {
  const toolbar = screen === 'Voice Studio' ? STUDIO_TOOLBAR : CALIBRATE_TOOLBAR;
  const pad = Math.floor(minTargetPx / 7);
  const size = minTargetPx;
  // Wide buttons carry text labels; shrink toward the minimum on narrow stages.
  const slots = toolbar.length + 2; // + Stop + the guard gap before it
  const room = stage.width - 2 * pad - (slots - 1) * pad;
  const width = Math.max(size, Math.min(2 * size, Math.floor(room / slots)));
  const targets: TargetRect[] = toolbar.map((id, i) => ({ id, rect: rect(pad + i * (width + pad), pad, width, size) }));
  targets.push({ id: CONTROL.stop, rect: rect(stage.width - pad - width, pad, width, size) });
  if (screen === 'Voice Studio') {
    const top = pad + size + minTargetPx; // R8.8: the canvas is a target too, keep it one Min_Target_Px below Stop
    targets.push({ id: 'canvas', rect: rect(pad, top, stage.width - 2 * pad, Math.max(size, stage.height - top - pad)) });
  }
  return targets;
}

const EMPTY_CANVAS: Rect = Object.freeze(rect(0, 0, 0, 0));

/** Full snapshot of a Screen; `previewSnap` is point A while a preview is pending. */
export function layoutSnapshot(
  screen: Screen, stage: Bounds, minTargetPx: number, revision: number, previewSnap: Point | null,
): LayoutSnapshot {
  const targets = layoutTargets(screen, stage, minTargetPx);
  const canvas = targets.find((t) => t.id === 'canvas')?.rect ?? EMPTY_CANVAS;
  return {
    revision,
    bounds: { width: stage.width, height: stage.height },
    targets,
    blockers: [],
    canvas,
    previewSnap: previewSnap === null ? null : { x: previewSnap.x, y: previewSnap.y },
  };
}

export function contains(r: Rect, p: Point): boolean {
  return p.x >= r.x && p.x < r.x + r.width && p.y >= r.y && p.y < r.y + r.height;
}

export function centreOf(r: Rect): Point {
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

const targetsOf = (t: readonly TargetRect[] | LayoutSnapshot): readonly TargetRect[] =>
  'targets' in t ? t.targets : t;

/** The target containing `p` (hovered iff inside, R7.3); controls win over the canvas. */
export function hitTest(p: Point, layout: readonly TargetRect[] | LayoutSnapshot): TargetId | null {
  const targets = targetsOf(layout);
  for (const t of targets) if (t.id !== 'canvas' && contains(t.rect, p)) return t.id;
  for (const t of targets) if (t.id === 'canvas' && contains(t.rect, p)) return t.id;
  return null;
}

/**
 * Snap to the nearest control centre or the preview point within `magnetPx` (never above the
 * MAGNET_PX tunable maximum, 24 px); the free canvas keeps continuous coordinates (R13.5).
 */
export function magnetSnap(
  p: Point, targets: readonly TargetRect[], preview: Point | null, magnetPx: number,
): Point {
  const reach = Math.min(Math.max(magnetPx, 0), TUNABLES.MAGNET_PX.max);
  const candidates: Point[] = targets.filter((t) => t.id !== 'canvas').map((t) => centreOf(t.rect));
  if (preview !== null) candidates.push(preview);
  let best: Point = p;
  let bestD = Infinity;
  for (const c of candidates) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d <= reach && d < bestD) { best = c; bestD = d; }
  }
  return bestD === Infinity ? p : { x: best.x, y: best.y };
}

const sameRect = (a: Rect, b: Rect): boolean =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
const samePoint = (a: Point | null, b: Point | null): boolean =>
  a === null || b === null ? a === b : a.x === b.x && a.y === b.y;

/** Equal geometry (targets, blockers, canvas, snap point, stage) regardless of revision. */
export function sameGeometry(a: LayoutSnapshot, b: LayoutSnapshot): boolean {
  return a.bounds.width === b.bounds.width && a.bounds.height === b.bounds.height
    && sameRect(a.canvas, b.canvas) && samePoint(a.previewSnap, b.previewSnap)
    && a.targets.length === b.targets.length
    && a.targets.every((t, i) => t.id === b.targets[i]!.id && sameRect(t.rect, b.targets[i]!.rect))
    && a.blockers.length === b.blockers.length
    && a.blockers.every((r, i) => sameRect(r, b.blockers[i]!));
}
