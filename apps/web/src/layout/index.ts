// Screen layout, hit testing and magnet snap (task 6.2, R7.3, R8.5, R8.8, R13.5). Pure, no DOM.
import type { Bounds, Point, TargetId } from '@vj/contracts';
import { TUNABLES } from '@vj/dsp';
import { SHAPE_TOOLS, type Overlay, type ShapeTool } from '../model/index.ts';
import type { LayoutSnapshot, Rect, Screen, TargetRect } from '../model/index.ts';

/** Fixed_Controls. Each shares its effect with the matching Command (R8.5). */
export const CONTROL = Object.freeze({
  start: 'control:start',
  line: 'control:line',
  undo: 'control:undo',
  export: 'control:export',
  pause: 'control:pause',
  recentre: 'control:recentre',
  stop: 'control:stop-camera-mic',
  // Debate v5: every tool and action is a head target (wink or dwell), not a DOM-only button.
  move: 'control:tool:Move',
  circle: 'control:tool:Circle',
  rect: 'control:tool:Rect',
  free: 'control:tool:Free',
  fill: 'control:tool:Fill',
  eraseShape: 'control:tool:EraseShape',
  edit: 'control:tool:Edit',
  erasePen: 'control:tool:ErasePen',
  shapes: 'control:shapes',
  redo: 'control:redo',
  lock: 'control:clutch',
  // On-screen guide on/off (owner 2026-12-01): a head target too, so it can be toggled without hands or voice.
  help: 'control:help',
} as const satisfies Record<string, TargetId>);

export type ControlId = (typeof CONTROL)[keyof typeof CONTROL];

/** Bottom-row cells (debate v5): one per preset colour and width. */
export const DOCK_PREFIX = Object.freeze({ colour: 'control:colour:', width: 'control:width:' } as const);
export const colourTarget = (colour: string): TargetId => `${DOCK_PREFIX.colour}${colour}`;
export const widthTarget = (widthPx: number): TargetId => `${DOCK_PREFIX.width}${widthPx}`;

/** A bottom-row cell id → its colour or width; anything else → null. */
export function parseDockTarget(id: TargetId | null): Readonly<{ colour: string }> | Readonly<{ widthPx: number }> | null {
  if (id === null) return null;
  if (id.startsWith(DOCK_PREFIX.colour)) {
    const colour = id.slice(DOCK_PREFIX.colour.length);
    return colour.length > 0 ? { colour } : null;
  }
  if (id.startsWith(DOCK_PREFIX.width)) {
    const w = id.slice(DOCK_PREFIX.width.length);
    return /^\d+$/.test(w) ? { widthPx: Number(w) } : null;
  }
  return null;
}

/** Presets drawn in the Voice Studio bottom row; without one (tests, Calibrate) there is no bottom row. */
export type Palette = Readonly<{ colours: readonly string[]; widths: readonly number[] }>;

/** Top row of the Voice Studio, left to right (debate v5 §1; Stop follows after its guard gap). */
export const STUDIO_TOOLBAR: readonly ControlId[] = [
  CONTROL.recentre, CONTROL.move, CONTROL.line, CONTROL.circle, CONTROL.rect, CONTROL.free,
  CONTROL.shapes, CONTROL.undo, CONTROL.redo, CONTROL.lock, CONTROL.export, CONTROL.pause, CONTROL.help,
];
const CALIBRATE_TOOLBAR: readonly ControlId[] = [CONTROL.start];

const rect = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });

/**
 * One row of equal cells from `x0`; each cell's hit area grows by half the gap on both sides (the outer cells to
 * the stage edge) and vertically to the stage edge on `edge` ('top' or 'bottom'), so a tremor overshoot past the
 * row still lands on the cell (debate v5 Q6).
 */
function row(
  ids: readonly TargetId[], x0: number, y: number, width: number, height: number, gap: number,
  edge: 'top' | 'bottom', stage: Bounds, leftEdge: boolean, rightEdgeX: number | null,
): TargetRect[] {
  return ids.map((id, i) => {
    const r = rect(x0 + i * (width + gap), y, width, height);
    const left = i === 0 && leftEdge ? 0 : r.x - gap / 2;
    const right = i === ids.length - 1 && rightEdgeX !== null ? rightEdgeX : r.x + r.width + gap / 2;
    const top = edge === 'top' ? 0 : r.y - gap / 2;
    // +1: the head pointer clamps to exactly stage.height / stage.width, and containment is half-open (Codex v5 #12).
    const bottom = edge === 'bottom' ? stage.height + 1 : r.y + r.height + gap / 2;
    return { id, rect: r, hit: rect(left, top, right - left, bottom - top) };
  });
}

/**
 * Targets of a Screen inside `stage`. Top row: the screen's controls from the left, Stop Camera and Mic at the right
 * end with a free gap of at least `minTargetPx` (R8.8); every control is at least `minTargetPx` square (R7.3).
 * Voice Studio adds the canvas one `minTargetPx` below the toolbar and, with a `palette`, a bottom row of colour and
 * width cells (debate v5).
 */
export function layoutTargets(screen: Screen, stage: Bounds, minTargetPx: number, palette?: Palette, overlay?: Overlay): readonly TargetRect[] {
  const studio = screen === 'Voice Studio';
  const toolbar = studio ? STUDIO_TOOLBAR : CALIBRATE_TOOLBAR;
  const pad = Math.floor(minTargetPx / 7);
  const size = minTargetPx;
  // Wide buttons carry text labels; shrink toward the minimum on narrow stages.
  const slots = toolbar.length + 2; // + Stop + the guard gap before it
  const room = stage.width - 2 * pad - (slots - 1) * pad;
  const width = Math.max(size, Math.min(2 * size, Math.floor(room / slots)));
  const targets: TargetRect[] = studio
    ? row(toolbar, pad, pad, width, size, pad, 'top', stage, true, null)
    : toolbar.map((id, i) => ({ id, rect: rect(pad + i * (width + pad), pad, width, size) }));
  // Stop keeps its drawn rectangle as its hit area: it must never be reached by overshoot.
  targets.push({ id: CONTROL.stop, rect: rect(stage.width - pad - width, pad, width, size) });
  if (studio) {
    const top = pad + size + minTargetPx; // R8.8: the canvas is a target too, keep it one Min_Target_Px below Stop
    const cells: TargetId[] = palette === undefined ? []
      : [...palette.colours.map(colourTarget), ...palette.widths.map(widthTarget), CONTROL.fill, CONTROL.edit, CONTROL.eraseShape, CONTROL.erasePen];
    let bottom = stage.height - pad;
    if (cells.length > 0) {
      const y = stage.height - pad - size;
      const w = Math.max(size, Math.floor((stage.width - 2 * pad - (cells.length - 1) * pad) / cells.length));
      targets.push(...row(cells, pad, y, w, size, pad, 'bottom', stage, true, stage.width + 1));
      bottom = y - 2 * pad;
    }
    targets.push({ id: 'canvas', rect: rect(pad, top, stage.width - 2 * pad, Math.max(size, bottom - top)) });
  }
  return studio && overlay?.kind === 'Shapes'
    ? [...targets.filter((t) => t.id === CONTROL.stop), ...shapePanelTargets(stage, targets.find((t) => t.id === 'canvas')!.rect)]
    : targets;
}

export const SHAPES_PREFIX = 'control:shapes:';
export const shapeTarget = (tool: ShapeTool): TargetId => `${SHAPES_PREFIX}${tool}`;
export const SHAPES_CLOSE: TargetId = `${SHAPES_PREFIX}close`;

/**
 * Pure panel geometry: three rows. Five columns for up to 15 cells (13 stamps, Curve, Close), six once the Halloween
 * scene stamp makes 16, so the panel still fits above the bottom row at 1280×720.
 */
export function shapePanelTargets(stage: Bounds, canvas: Rect): readonly TargetRect[] {
  const ids = [...SHAPE_TOOLS.map(shapeTarget), SHAPES_CLOSE];
  const gap = 12;
  const columns = ids.length > 15 ? 6 : 5;
  const rows = Math.ceil(ids.length / columns);
  const width = Math.max(130, Math.min(180, Math.floor((stage.width - 48 - gap * (columns - 1)) / columns)));
  const height = Math.max(100, Math.min(112, Math.floor((canvas.height - 80 - gap * (rows - 1)) / rows)));
  const x = (stage.width - columns * width - (columns - 1) * gap) / 2;
  // Leave space for the panel guide above the first row.
  const y = canvas.y + Math.max(64, (canvas.height - rows * height - (rows - 1) * gap) / 2);
  return ids.map((id, i) => {
    const r = rect(x + (i % columns) * (width + gap), y + Math.floor(i / columns) * (height + gap), width, height);
    return { id, rect: r, hit: rect(r.x - gap / 2, r.y - gap / 2, width + gap, height + gap) };
  });
}

const EMPTY_CANVAS: Rect = Object.freeze(rect(0, 0, 0, 0));

/** Full snapshot of a Screen; `previewSnap` is point A while a preview is pending. */
export function layoutSnapshot(
  screen: Screen, stage: Bounds, minTargetPx: number, revision: number, previewSnap: Point | null, palette?: Palette, overlay?: Overlay,
): LayoutSnapshot {
  const base = layoutTargets(screen, stage, minTargetPx, palette);
  const targets = overlay?.kind === 'Shapes' ? layoutTargets(screen, stage, minTargetPx, palette, overlay) : base;
  const canvas = base.find((t) => t.id === 'canvas')?.rect ?? EMPTY_CANVAS;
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

/** The area of a target that counts for pointing (its `hit` area when it has one). */
export const hitRect = (t: TargetRect): Rect => t.hit ?? t.rect;

/** The target containing `p` (hovered iff inside, R7.3); controls win over the canvas. */
export function hitTest(p: Point, layout: readonly TargetRect[] | LayoutSnapshot): TargetId | null {
  const targets = targetsOf(layout);
  for (const t of targets) if (t.id !== 'canvas' && contains(hitRect(t), p)) return t.id;
  for (const t of targets) if (t.id === 'canvas' && contains(t.rect, p)) return t.id;
  return null;
}

/** Owner decision A: acquisition requires actual entry; a confined head aim stays 2 px inside the paper. */
export function confineToCanvas(p: Point, canvas: Rect, active: boolean): Readonly<{ position: Point; active: boolean }> {
  const inside = p.x >= canvas.x && p.y >= canvas.y && p.x <= canvas.x + canvas.width && p.y <= canvas.y + canvas.height;
  if (!active && !inside) return { position: p, active: false };
  const ix = Math.min(2, canvas.width / 2); const iy = Math.min(2, canvas.height / 2);
  return { active: true, position: {
    x: Math.max(canvas.x + ix, Math.min(canvas.x + canvas.width - ix, p.x)),
    y: Math.max(canvas.y + iy, Math.min(canvas.y + canvas.height - iy, p.y)),
  } };
}

/**
 * Hit test with hover hysteresis (debate v5 Q6): a control that is already hovered (`prev`) stays hovered until the
 * point is more than `exitPx` outside its hit area, so tremor at an edge does not flicker between neighbours.
 */
export function stickyHit(
  p: Point, layout: readonly TargetRect[] | LayoutSnapshot, prev: TargetId | null, exitPx: number,
): TargetId | null {
  if (prev !== null && prev !== 'canvas') {
    const t = targetsOf(layout).find((x) => x.id === prev);
    if (t !== undefined) {
      const r = hitRect(t);
      const grown: Rect = { x: r.x - exitPx, y: r.y - exitPx, width: r.width + 2 * exitPx, height: r.height + 2 * exitPx };
      if (contains(grown, p)) return prev;
    }
  }
  return hitTest(p, layout);
}

/** Controls pull the cursor from this far outside their edge (owner 2026-12-02: "hút" so a drifting cursor is easy). */
export const CONTROL_PULL_PX = 56;
/** Within this distance of a control's edge (or inside it) the cursor sits exactly on its centre. */
export const CONTROL_LOCK_PX = 14;

const rectGap = (p: Point, r: Rect): number => {
  const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.width));
  const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.height));
  return Math.hypot(dx, dy);
};

/**
 * Magnet toward controls and the preview point. A control pulls the cursor from CONTROL_PULL_PX outside its edge:
 * full snap to its centre within CONTROL_LOCK_PX (and inside it), a smooth blend toward the centre in between, so a
 * drifting cursor slides onto the nearest button instead of jumping. The preview point still snaps within `magnetPx`
 * (never above the MAGNET_PX tunable maximum, 24 px). The free canvas keeps continuous coordinates (R13.5).
 */
export function magnetSnap(
  p: Point, targets: readonly TargetRect[], preview: Point | null, magnetPx: number,
): Point {
  const reach = Math.min(Math.max(magnetPx, 0), TUNABLES.MAGNET_PX.max);
  if (preview !== null && Math.hypot(preview.x - p.x, preview.y - p.y) <= reach) return { x: preview.x, y: preview.y };
  if (reach <= 0) return p;
  let best: TargetRect | null = null;
  let bestGap = Infinity;
  for (const t of targets) {
    if (t.id === 'canvas') continue;
    const gap = rectGap(p, hitRect(t));
    if (gap < bestGap) { best = t; bestGap = gap; }
  }
  if (best === null || bestGap > CONTROL_PULL_PX) return p;
  const c = centreOf(best.rect);
  const w = bestGap <= CONTROL_LOCK_PX ? 1 : (() => {
    const u = 1 - (bestGap - CONTROL_LOCK_PX) / (CONTROL_PULL_PX - CONTROL_LOCK_PX);
    return u * u * (3 - 2 * u);
  })();
  return { x: p.x + (c.x - p.x) * w, y: p.y + (c.y - p.y) * w };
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
