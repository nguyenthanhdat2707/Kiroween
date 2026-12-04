// Task 10.4 — overlay painter: pointer state, anchor marker, head-direction vector, undo preview
// (R?-clutch, R?-undo-history, R8.6). Every state differs by stroke shape and a text tag, never by colour alone
// (ga/findings.md §3 A, WCAG 1.4.1). Held never draws a second full-screen ghost cursor: only a short vector at the
// anchor, at most 2 × MAGNET_PX long, so the user is not lured to steer a ghost back to the lock point (cd critique).
import type { Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { DrawOperation, DrawPhase, Pointer, Rect } from '../model/index.ts';

const { MAGNET_PX } = CONSTANTS.head;
/** Longest head-direction vector drawn at the anchor (48 px). */
export const HEAD_VECTOR_MAX_PX = 2 * MAGNET_PX;

/** Light-theme tokens (same values as screens.ts). */
const C = Object.freeze({
  focus: '#2563EB', focusSoft: '#EFF6FF',
  open: '#15803D', openSoft: '#F0FDF4',
  accent: '#C2410C', accentSoft: '#FFF3EB',
  warn: '#8A5700', warnSoft: '#FEF9EC', warnInk: '#713F12',
  error: '#B91C1C', errorSoft: '#FEF2F2',
  closed: '#5E5E6B', edge: '#D4D4DE', text: '#18181C', bg: '#FFFFFF',
});

export interface OverlayView {
  readonly pointer: Pointer;
  /** Displayed cursor (stage coordinates) while tracking; null hides it. */
  readonly cursor: Point | null;
  readonly phase: DrawPhase;
  /** Canvas rectangle in stage coordinates; operations and point A are canvas-local. */
  readonly canvas: Rect;
  /**
   * Live head direction relative to the anchor pose, each axis in [-1, 1] (1 = the full yaw / pitch range).
   * Shown only while Held or Reanchor to prove the camera is live; null hides it.
   */
  readonly headDirection: Point | null;
  /** Neck margin reached (|offset| ≥ NECK_WARN_DEG): the vector turns to the warning style. */
  readonly neckWarn: boolean;
  /** Reanchor stable-pose progress in [0, 1]; null when unknown. */
  readonly reanchorProgress: number | null;
  /** Voice-Rest jaw progress in [0, 1] around the cursor; null when idle. */
  readonly jawProgress: number | null;
  /** Shapes an undo / back-to-mark would remove (canvas-local); drawn with a dashed outline and a count tag. */
  readonly removal: readonly DrawOperation[];
  readonly operationBounds?: (op: DrawOperation) => Rect;
  /** First index (1-based) of the removal range for the tag text. */
  readonly removalFrom: number;
  /** Recentre in progress (interaction v3): the point to look at, hold progress in [0, 1], and optional label. */
  readonly centre?: Readonly<{ target: Point; progress: number; label?: string }> | null;
  /** Shape under cursor while Tẩy hình is armed; highlighted for deletion. */
  readonly eraseHover?: Readonly<{ index: number; op: DrawOperation }> | null;
  /** Edit tool: handles of the shape under the cursor; `grab` is the one a click takes (or the one being moved). */
  readonly editHover?: Readonly<{ op: DrawOperation; handles: readonly Point[]; grab: Point; holding: boolean }> | null;
  /** Position latched for the utterance being recognised (stage coordinates); shown until the command resolves. */
  readonly latch?: Point | null;
  /** What the recogniser hears right now (partial result), shown next to the cursor. */
  readonly listening?: string | null;
  /** Why commands are not accepted right now (face lost, paused, rest); shown on the cursor. */
  readonly cursorTag?: Readonly<{ text: string; tone: 'warn' | 'error' | 'closed' }> | null;
  /** Tag shown at the cursor while point B is pending (Words mode: say “chốt”); defaults to "B". */
  readonly previewHint?: string | null;
  /** Current ink: the cursor centre shows a dot of this colour and width (brush tip). */
  readonly ink?: Readonly<{ colour: string; widthPx: number }> | null;
  /** Dwell selection in progress (debate v5): a filling ring at `point`. */
  readonly dwell?: Readonly<{ point: Point; progress: number }> | null;
  /**
   * One eye held closed toward a click (owner 2026-12-01, docs/INTERACTION-FROZEN.md): a bar beside the cursor on the
   * closed eye's side fills up; `done` shows it full and green for a moment after the click.
   */
  readonly hold?: Readonly<{ side: 'left' | 'right'; progress: number; done: boolean; action?: 'click' | 'back' | 'lock' | 'unlock' }> | null;
  /** Anchor for the hold bar when the studio cursor is hidden (e.g. Settings or Teach modal open). */
  readonly holdAnchor?: Point | null;
  /** Pen-down countdown progress in [0, 1] for Pencil / Eraser pen (v9 section A). */
  readonly penDown?: Readonly<{ progress: number }> | null;
  /** v11 A: hold-to-drift direction and level; an arrow and a thin bar beside the cursor. */
  readonly drift?: Readonly<{ dirX: number; dirY: number; level: number }> | null;
  /** v11 C: one-line diagnostics (key D), drawn at the canvas bottom-left. */
  readonly debugLine?: string | null;
  /** Vertical mirror symmetry active: draws a faint dashed axis through the canvas centre. */
  readonly symmetry?: boolean;
  readonly completionDwell?: boolean;
}

type TagOptions = Readonly<{
  fill?: string;
  border?: string | null;
  textColour?: string;
  bold?: boolean;
  weight?: '400' | '600' | '700';
  fontSize?: number;
  alpha?: number;
  offsetY?: number;
}>;

function stageBounds(g: CanvasRenderingContext2D): { width: number; height: number } {
  const t = typeof g.getTransform === 'function' ? g.getTransform() : { a: 1, d: 1 };
  return {
    width: g.canvas.width / (t.a || 1),
    height: g.canvas.height / (t.d || 1),
  };
}

function tag(g: CanvasRenderingContext2D, p: Point, text: string, colour: string, opts?: TagOptions): void {
  const weight = opts?.weight ?? (opts?.bold ? '700' : '600');
  const fontSize = opts?.fontSize ?? 12.5;
  const padX = fontSize < 12 ? 7 : 8;
  g.font = `${weight} ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const w = Math.ceil(g.measureText(text).width) + padX * 2;
  const h = fontSize < 12 ? 20 : 22;
  const { width: stageW, height: stageH } = stageBounds(g);
  const x = Math.max(4, Math.min(stageW - w - 4, p.x + 18));
  let y = p.y + (opts?.offsetY ?? -34);
  if (y < 4) y = Math.min(stageH - h - 4, p.y + 22);
  g.save();
  if (opts?.alpha !== undefined) g.globalAlpha *= opts.alpha;
  g.setLineDash([]);
  g.beginPath();
  g.roundRect(x, y, w, h, 6);
  // Crisp white halo separates the badge from any drawing stroke underneath.
  g.strokeStyle = C.bg;
  g.lineWidth = opts?.border === null ? 2 : 3.5;
  g.stroke();
  g.fillStyle = opts?.fill ?? C.bg;
  g.fill();
  if (opts?.border !== null) {
    g.strokeStyle = opts?.border ?? colour;
    g.lineWidth = 1.5;
    g.stroke();
  }
  g.fillStyle = opts?.textColour ?? colour;
  g.fillText(text, x + padX, y + (fontSize < 12 ? 14 : 15));
  g.restore();
}

function ring(g: CanvasRenderingContext2D, p: Point, r: number, colour: string, width: number, dash: readonly number[]): void {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.setLineDash(dash);
  g.beginPath();
  g.arc(p.x, p.y, r, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
}

function haloRing(g: CanvasRenderingContext2D, p: Point, r: number, colour: string, width: number, dash: readonly number[] = []): void {
  ring(g, p, r, C.bg, width + 3, []);
  if (colour !== C.bg) ring(g, p, r, 'rgba(24, 24, 28, 0.24)', width + 0.9, dash);
  ring(g, p, r, colour, width, dash);
}

function softRing(g: CanvasRenderingContext2D, p: Point, r: number, colour: string, width = 1.5, alpha = 0.55): void {
  g.save();
  g.globalAlpha *= alpha;
  ring(g, p, r, colour, width, []);
  g.restore();
}

function centreDot(g: CanvasRenderingContext2D, p: Point, colour: string, r = 1.6): void {
  g.save();
  g.fillStyle = colour;
  g.beginPath();
  g.arc(p.x, p.y, r, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function arc(g: CanvasRenderingContext2D, p: Point, r: number, fraction: number, colour: string, width = 4.5): void {
  const f = Math.max(0, Math.min(1, fraction));
  if (f <= 0) return;
  g.save();
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.setLineDash([]);
  g.beginPath();
  g.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
  g.stroke();
  g.restore();
}

type CapsuleBarOptions = Readonly<{
  side: 'left' | 'right';
  progress: number;
  done: boolean;
  fillColour: string;
  borderColour: string;
  label: string;
  pillFill: string;
  pillText: string;
}>;

function paintCapsuleBar(g: CanvasRenderingContext2D, p: Point, opts: CapsuleBarOptions): void {
  const w = 14;
  const hgt = 64;
  // Flip to the other side when the bar would leave the stage (review 7162930 #4).
  const { width: stageW, height: stageH } = stageBounds(g);
  const leftSide = opts.side === 'left' ? p.x - 32 - w >= 4 : p.x + 32 + w > stageW - 4;
  const x = Math.max(4, Math.min(stageW - w - 4, leftSide ? p.x - 32 - w : p.x + 32));
  const y = Math.max(6, Math.min(stageH - hgt - 30, p.y - hgt / 2));
  const f = opts.done ? 1 : Math.max(0, Math.min(1, opts.progress));
  g.setLineDash([]);
  // White contrast halo + capsule track.
  g.beginPath();
  g.roundRect(x, y, w, hgt, 7);
  g.strokeStyle = C.bg;
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#EFEFF4';
  g.fill();
  g.strokeStyle = opts.borderColour;
  g.lineWidth = 1.5;
  g.stroke();
  // Rounded fill bar.
  const pad = 2.5;
  const innerH = hgt - 2 * pad;
  const fillH = innerH * f;
  if (fillH >= 1) {
    g.fillStyle = opts.fillColour;
    g.beginPath();
    g.roundRect(x + pad, y + pad + (innerH - fillH), w - 2 * pad, fillH, 4.5);
    g.fill();
  }
  // Readable pill label below the hold bar.
  g.font = '700 12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const pillW = Math.ceil(g.measureText(opts.label).width) + 12;
  const pillH = 20;
  const px = Math.max(4, Math.min(stageW - pillW - 4, x + w / 2 - pillW / 2));
  const py = y + hgt + 6;
  g.beginPath();
  g.roundRect(px, py, pillW, pillH, 6);
  g.strokeStyle = C.bg;
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = opts.pillFill;
  g.fill();
  g.strokeStyle = opts.borderColour;
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = opts.pillText;
  g.fillText(opts.label, px + 6, py + 14);
}

/** The one-eye hold bar: 14 × 64 px rounded capsule beside the cursor on the closed eye's side, filling bottom-up. */
function paintHold(
  g: CanvasRenderingContext2D, p: Point,
  h: Readonly<{ side: 'left' | 'right'; progress: number; done: boolean; action?: 'click' | 'back' | 'lock' | 'unlock' }>,
): void {
  const label = h.action === 'back' ? (h.done ? 'Cancel ✓' : 'Cancel…')
    : h.action === 'lock' ? (h.done ? 'Locked ✓' : 'Locking…')
      : h.action === 'unlock' ? (h.done ? 'Unlocked ✓' : 'Unlocking…')
        : (h.done ? 'Click ✓' : 'Click…');
  paintCapsuleBar(g, p, {
    side: h.side,
    progress: h.progress,
    done: h.done,
    fillColour: h.done ? C.open : C.focus,
    borderColour: h.done ? C.open : C.text,
    label,
    pillFill: h.done ? C.openSoft : C.bg,
    pillText: h.done ? C.open : C.text,
  });
}

function paintPenDown(g: CanvasRenderingContext2D, p: Point, side: 'left' | 'right', progress: number): void {
  paintCapsuleBar(g, p, {
    side,
    progress,
    done: false,
    fillColour: C.accent,
    borderColour: C.accent,
    label: 'Pen down…',
    pillFill: C.accentSoft,
    pillText: C.accent,
  });
}

function lockGlyph(g: CanvasRenderingContext2D, p: Point, colour: string): void {
  g.save();
  g.strokeStyle = colour;
  g.fillStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.4;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash([]);
  g.beginPath();
  g.moveTo(p.x - 2.6, p.y - 2.5);
  g.lineTo(p.x - 2.6, p.y - 4.5);
  g.arc(p.x, p.y - 4.5, 2.6, Math.PI, 0);
  g.lineTo(p.x + 2.6, p.y - 2.5);
  g.stroke();
  g.beginPath();
  g.roundRect(p.x - 4.5, p.y - 2.5, 9, 6.5, 1.8);
  g.fill();
  g.stroke();
  g.restore();
}

function bucketGlyph(g: CanvasRenderingContext2D, p: Point, inkColour: string): void {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash([]);
  const ox = p.x - 1;
  const oy = p.y - 1;
  const bucket = (): void => {
    g.beginPath();
    g.moveTo(ox - 5.5, oy + 0.5);
    g.lineTo(ox - 0.5, oy - 5);
    g.lineTo(ox + 4, oy - 0.5);
    g.lineTo(ox - 1, oy + 5);
    g.closePath();
  };
  bucket();
  g.strokeStyle = C.bg;
  g.lineWidth = 3.2;
  g.stroke();
  g.fillStyle = 'rgba(255, 255, 255, 0.92)';
  g.fill();
  g.strokeStyle = C.text;
  g.lineWidth = 1.4;
  g.stroke();
  g.beginPath();
  g.arc(ox + 5.5, oy + 3.5, 2, 0, Math.PI * 2);
  g.strokeStyle = C.bg;
  g.lineWidth = 2.4;
  g.stroke();
  g.fillStyle = inkColour;
  g.fill();
  g.restore();
}

function crosshair(g: CanvasRenderingContext2D, p: Point, colour: string): void {
  const strokeSegs = (): void => {
    g.beginPath();
    g.moveTo(p.x - 34, p.y); g.lineTo(p.x - 22, p.y);
    g.moveTo(p.x + 22, p.y); g.lineTo(p.x + 34, p.y);
    g.moveTo(p.x, p.y - 34); g.lineTo(p.x, p.y - 22);
    g.moveTo(p.x, p.y + 22); g.lineTo(p.x, p.y + 34);
    g.stroke();
  };
  g.strokeStyle = C.bg;
  g.lineWidth = 4.5;
  strokeSegs();
  g.strokeStyle = colour;
  g.lineWidth = 2;
  strokeSegs();
}

/** Short arrow from the anchor in the live head direction, clamped to `HEAD_VECTOR_MAX_PX`; hollow head. */
export function headVectorEnd(anchor: Point, dir: Point): Point {
  const dx = Math.max(-1, Math.min(1, dir.x)) * HEAD_VECTOR_MAX_PX;
  const dy = Math.max(-1, Math.min(1, dir.y)) * HEAD_VECTOR_MAX_PX;
  const len = Math.hypot(dx, dy);
  const k = len > HEAD_VECTOR_MAX_PX ? HEAD_VECTOR_MAX_PX / len : 1;
  return { x: anchor.x + dx * k, y: anchor.y + dy * k };
}

function headVector(g: CanvasRenderingContext2D, anchor: Point, dir: Point, warn: boolean): void {
  const end = headVectorEnd(anchor, dir);
  const colour = warn ? C.warn : C.closed;
  const dist = Math.hypot(end.x - anchor.x, end.y - anchor.y);
  g.strokeStyle = C.bg;
  g.lineWidth = 5;
  g.setLineDash([]);
  g.beginPath();
  g.moveTo(anchor.x, anchor.y);
  g.lineTo(end.x, end.y);
  g.stroke();
  g.strokeStyle = colour;
  g.lineWidth = 2.5;
  g.setLineDash(warn ? [5, 3] : []);
  g.beginPath();
  g.moveTo(anchor.x, anchor.y);
  g.lineTo(end.x, end.y);
  g.stroke();
  g.setLineDash([]);
  const a = Math.atan2(end.y - anchor.y, end.x - anchor.x);
  if (dist < 4) return;
  g.fillStyle = C.bg;
  g.beginPath();
  g.moveTo(end.x, end.y);
  g.lineTo(end.x - 9 * Math.cos(a - 0.45), end.y - 9 * Math.sin(a - 0.45));
  g.lineTo(end.x - 9 * Math.cos(a + 0.45), end.y - 9 * Math.sin(a + 0.45));
  g.closePath();
  g.fill();
  g.stroke();
}

function bbox(op: DrawOperation): Rect {
  if ((op.tool === 'Free' || op.tool === 'ErasePen') && op.points && op.points.length > 0) {
    let x = Infinity; let y = Infinity; let right = -Infinity; let bottom = -Infinity;
    for (const q of op.points) {
      x = Math.min(x, q.x); y = Math.min(y, q.y);
      right = Math.max(right, q.x); bottom = Math.max(bottom, q.y);
    }
    return { x, y, width: right - x, height: bottom - y };
  }
  if (op.tool === 'Square') {
    const h = Math.max(Math.abs(op.b.x - op.a.x), Math.abs(op.b.y - op.a.y));
    return { x: op.a.x - h, y: op.a.y - h, width: 2 * h, height: 2 * h };
  }
  if (op.tool === 'Circle') {
    const r = Math.hypot(op.b.x - op.a.x, op.b.y - op.a.y);
    return { x: op.a.x - r, y: op.a.y - r, width: 2 * r, height: 2 * r };
  }
  const x = Math.min(op.a.x, op.b.x);
  const y = Math.min(op.a.y, op.b.y);
  return { x, y, width: Math.abs(op.b.x - op.a.x), height: Math.abs(op.b.y - op.a.y) };
}

function removalPreview(g: CanvasRenderingContext2D, v: OverlayView): void {
  if (v.removal.length === 0) return;
  const pad = 8;
  let last: Rect | null = null;
  for (const op of v.removal) {
    const b = v.operationBounds?.(op) ?? bbox(op);
    last = b;
    const rx = v.canvas.x + b.x - pad;
    const ry = v.canvas.y + b.y - pad;
    const rw = b.width + 2 * pad;
    const rh = b.height + 2 * pad;
    g.strokeStyle = C.bg;
    g.lineWidth = 4.5;
    g.setLineDash([]);
    g.strokeRect(rx, ry, rw, rh);
    g.strokeStyle = C.error;
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.strokeRect(rx, ry, rw, rh);
  }
  g.setLineDash([]);
  if (last === null) return;
  const n = v.removal.length;
  const to = v.removalFrom + n - 1;
  const text = n === 1 ? `✕ Will remove 1 shape (#${to})` : `✕ Will remove ${n} shapes (#${v.removalFrom}–#${to})`;
  tag(g, { x: v.canvas.x + last.x + last.width / 2 - 18, y: v.canvas.y + last.y - pad + 10 }, text, C.error, {
    fill: C.errorSoft, bold: true,
  });
}

/** Paints the overlay (stage coordinates, CSS px; the caller applies the device-pixel scale). */
function paintCentre(g: CanvasRenderingContext2D, c: Readonly<{ target: Point; progress: number; label?: string }>): void {
  haloRing(g, c.target, 22, C.open, 3);
  crosshair(g, c.target, C.open);
  arc(g, c.target, 30, c.progress, C.open, 4.5);
  tag(g, c.target, `${c.label ?? 'LOOK HERE'} ${Math.round(c.progress * 100)}%`, C.open, { fill: C.openSoft, bold: true });
}

function paintEraseHover(g: CanvasRenderingContext2D, v: OverlayView): void {
  const hit = v.eraseHover;
  if (!hit) return;
  const pad = 8;
  const b = v.operationBounds?.(hit.op) ?? bbox(hit.op);
  const rx = v.canvas.x + b.x - pad;
  const ry = v.canvas.y + b.y - pad;
  const rw = b.width + 2 * pad;
  const rh = b.height + 2 * pad;
  g.strokeStyle = C.bg;
  g.lineWidth = 5;
  g.setLineDash([]);
  g.strokeRect(rx, ry, rw, rh);
  g.strokeStyle = C.error;
  g.lineWidth = 2.5;
  g.setLineDash([6, 4]);
  g.strokeRect(rx, ry, rw, rh);
  g.setLineDash([]);
  tag(g, { x: v.canvas.x + b.x + b.width / 2 - 18, y: v.canvas.y + b.y - pad + 10 }, `✕ Delete #${hit.index + 1}`, C.error, {
    fill: C.errorSoft, bold: true,
  });
}

function paintEditHover(g: CanvasRenderingContext2D, v: OverlayView): void {
  const e = v.editHover;
  if (!e) return;
  const at = (p: Point): Point => ({ x: v.canvas.x + p.x, y: v.canvas.y + p.y });
  if (!e.holding) {
    const b = v.operationBounds?.(e.op) ?? bbox(e.op);
    g.strokeStyle = C.focus;
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.strokeRect(v.canvas.x + b.x - 6, v.canvas.y + b.y - 6, b.width + 12, b.height + 12);
    g.setLineDash([]);
  }
  for (const h of e.handles) {
    const q = at(h);
    g.fillStyle = C.bg;
    g.strokeStyle = C.focus;
    g.lineWidth = 2;
    g.beginPath();
    g.rect(q.x - 5, q.y - 5, 10, 10);
    g.fill();
    g.stroke();
  }
  const grab = at(e.grab);
  haloRing(g, grab, 12, C.focus, 3, []);
  if (!e.holding) tag(g, grab, 'Grab', C.focus, { fill: C.focusSoft, bold: true });
}

function paintLatch(g: CanvasRenderingContext2D, p: Point): void {
  g.save();
  g.globalAlpha = 0.25;
  g.fillStyle = C.focus;
  g.beginPath();
  g.arc(p.x, p.y, 8, 0, Math.PI * 2);
  g.fill();
  g.restore();
  haloRing(g, p, 14, C.focus, 2.2, [4, 3]);
}

function paintSymmetryAxis(g: CanvasRenderingContext2D, canvas: Rect): void {
  const x = canvas.x + canvas.width / 2;
  g.save();
  g.strokeStyle = C.closed;
  g.globalAlpha = 0.35;
  g.lineWidth = 1.25;
  g.setLineDash([6, 6]);
  g.beginPath();
  g.moveTo(x, canvas.y);
  g.lineTo(x, canvas.y + canvas.height);
  g.stroke();
  g.restore();
}

function paintDrift(g: CanvasRenderingContext2D, p: Point, d: { dirX: number; dirY: number; level: number }): void {
  const dx = Math.sign(d.dirX);
  const dy = Math.sign(d.dirY);
  if (dx === 0 && dy === 0) return;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const tipR = 30;
  const tip = { x: p.x + ux * tipR, y: p.y + uy * tipR };
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = C.accent;
  g.fillStyle = C.accent;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(p.x + ux * 16, p.y + uy * 16);
  g.lineTo(tip.x, tip.y);
  g.stroke();
  g.beginPath();
  g.moveTo(tip.x + ux * 7, tip.y + uy * 7);
  g.lineTo(tip.x - ux * 3 - uy * 6, tip.y - uy * 3 + ux * 6);
  g.lineTo(tip.x - ux * 3 + uy * 6, tip.y - uy * 3 - ux * 6);
  g.closePath();
  g.fill();
  // Thin level bar below the cursor.
  const w = 36;
  const bx = p.x - w / 2;
  const by = p.y + 40;
  g.globalAlpha = 0.35;
  g.fillRect(bx, by, w, 4);
  g.globalAlpha = 1;
  g.fillRect(bx, by, w * Math.min(1, Math.max(0, d.level)), 4);
  g.restore();
}

function paintDebugLine(g: CanvasRenderingContext2D, canvas: Rect, text: string): void {
  g.save();
  g.font = '12px ui-monospace, monospace';
  g.textBaseline = 'bottom';
  const w = g.measureText(text).width + 12;
  g.fillStyle = 'rgba(0, 0, 0, 0.72)';
  g.fillRect(canvas.x + 6, canvas.y + canvas.height - 24, w, 20);
  g.fillStyle = '#fff';
  g.fillText(text, canvas.x + 12, canvas.y + canvas.height - 8);
  g.restore();
}

export function paintOverlay(g: CanvasRenderingContext2D, v: OverlayView): void {
  if (v.symmetry) paintSymmetryAxis(g, v.canvas);
  removalPreview(g, v);
  paintEraseHover(g, v);
  paintEditHover(g, v);
  if (v.centre) paintCentre(g, v.centre);
  if (v.latch) paintLatch(g, v.latch);
  const holdPoint = v.cursor ?? v.holdAnchor ?? null;
  if (v.hold && holdPoint) paintHold(g, holdPoint, v.hold);
  if (v.drift && v.cursor) paintDrift(g, v.cursor, v.drift);
  if (v.debugLine) paintDebugLine(g, v.canvas, v.debugLine);
  if (v.penDown && v.cursor) paintPenDown(g, v.cursor, v.hold?.side === 'right' ? 'left' : 'right', v.penDown.progress);
  if (v.dwell) {
    ring(g, v.dwell.point, 28, C.bg, 7.5, []);
    ring(g, v.dwell.point, 28, C.edge, 4, []);
    arc(g, v.dwell.point, 28, v.dwell.progress, C.open, 4.5);
  }
  if (v.phase.kind === 'Preview' && v.phase.tool === 'Free' && v.phase.completion?.displayed) {
    const candidate = v.phase.completion.displayed;
    tag(g, { x: v.canvas.x + candidate.operation.a.x, y: v.canvas.y + candidate.operation.a.y },
      `Click to finish: ${candidate.operation.assistName ?? ''}`, C.focus, { fill: C.bg, bold: true });
  }
  if (v.completionDwell && v.dwell) tag(g, v.dwell.point, 'Hold still to finish shape', C.focus, { fill: C.bg, offsetY: 24 });
  const p = v.pointer;
  switch (p.kind) {
    case 'Held': {
      const warn = v.neckWarn;
      const tone = warn ? C.warn : C.closed;
      softRing(g, p.position, 18, warn ? C.warn : C.text, 1.5, warn ? 0.85 : 0.55);
      if (v.headDirection !== null) headVector(g, p.position, v.headDirection, warn);
      lockGlyph(g, p.position, tone);
      centreDot(g, p.position, tone);
      tag(g, p.position, warn ? 'Locked · near neck limit' : 'Locked', tone, {
        fill: warn ? C.warnSoft : C.focusSoft,
        border: warn ? C.warn : null,
        textColour: warn ? C.warnInk : C.closed,
        weight: '400',
        fontSize: 11.5,
        alpha: warn ? 1 : 0.9,
      });
      return;
    }
    case 'Reanchor': {
      const warn = v.neckWarn;
      const tone = warn ? C.warn : C.open;
      softRing(g, p.position, 18, warn ? C.warn : C.text, 1.5, warn ? 0.85 : 0.45);
      softRing(g, p.position, 23, C.edge, 2.5, 0.7);
      arc(g, p.position, 23, v.reanchorProgress ?? 0, C.open, 3);
      if (v.headDirection !== null) headVector(g, p.position, v.headDirection, warn);
      centreDot(g, p.position, tone);
      const pct = v.reanchorProgress === null ? '' : ` ${Math.round(v.reanchorProgress * 100)}%`;
      tag(g, p.position, `HOLD STILL${pct}`, C.open, {
        fill: C.openSoft,
        border: null,
        textColour: C.open,
        weight: '400',
        fontSize: 11.5,
      });
      return;
    }
    case 'SafetyHold': {
      if (p.position === null) return;
      haloRing(g, p.position, 18, C.error, 2.5, [3, 3]);
      g.strokeStyle = C.error;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(p.position.x - 6, p.position.y - 6); g.lineTo(p.position.x + 6, p.position.y + 6);
      g.moveTo(p.position.x + 6, p.position.y - 6); g.lineTo(p.position.x - 6, p.position.y + 6);
      g.stroke();
      tag(g, p.position, 'FACE LOST', C.error, { fill: C.errorSoft, bold: true });
      return;
    }
    case 'Rest': {
      if (p.position === null) return;
      haloRing(g, p.position, 18, C.closed, 2.2, [5, 4]);
      tag(g, p.position, 'REST', C.closed);
      return;
    }
    case 'Inactive':
    case 'Tracking':
      break;
  }
  if (v.cursor === null) {
    // No cursor yet (e.g. no face found): still say why, at the canvas centre.
    if (v.cursorTag) {
      const at = { x: v.canvas.x + v.canvas.width / 2, y: v.canvas.y + v.canvas.height / 2 };
      const tone = v.cursorTag.tone === 'error' ? C.error : v.cursorTag.tone === 'closed' ? C.closed : C.warn;
      haloRing(g, at, 14, tone, 3, [4, 3]);
      tag(g, at, v.cursorTag.text, tone);
    }
    return;
  }
  const phase = v.phase;
  const colour = phase.kind === 'Preview' ? C.accent : phase.kind === 'Armed' ? C.open : C.focus;
  if (phase.kind === 'Preview') {
    const a = { x: v.canvas.x + phase.a.x, y: v.canvas.y + phase.a.y };
    g.fillStyle = C.accent;
    g.strokeStyle = C.bg;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(a.x, a.y, 5.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  if (phase.kind === 'Preview' && phase.tool === 'Curve' && phase.b !== undefined) {
    const b = { x: v.canvas.x + phase.b.x, y: v.canvas.y + phase.b.y };
    haloRing(g, b, 5.5, C.accent, 2);
    g.strokeStyle = C.closed;
    g.lineWidth = 1.25;
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(v.canvas.x + phase.a.x, v.canvas.y + phase.a.y);
    g.lineTo(v.cursor.x, v.cursor.y);
    g.lineTo(b.x, b.y);
    g.stroke();
    g.setLineDash([]);
  }
  const eraserPen = phase.kind !== 'Move' && phase.tool === 'ErasePen';
  const eraseShape = phase.kind === 'Armed' && phase.tool === 'EraseShape';
  const fillTool = phase.kind === 'Armed' && phase.tool === 'Fill';
  const inkColour = v.ink ? v.ink.colour : colour;
  const ringColour = eraserPen || eraseShape ? colour : inkColour;
  const tip = eraserPen
    ? (v.ink ? Math.max(16, v.ink.widthPx) / 2 : 8)
    : (v.ink ? Math.max(3, v.ink.widthPx / 2 + 1.5) : 3);
  const cursorR = eraserPen
    ? Math.max(15, tip + 3)
    : v.ink ? Math.max(8, Math.min(26, tip + 5)) : 14;
  haloRing(g, v.cursor, cursorR, ringColour, 2.8, eraseShape ? [4, 3] : []);
  // Brush tip: the next stroke's colour and width, with a white halo and subtle edge rim so it reads on any ink.
  g.fillStyle = eraserPen ? C.bg : inkColour;
  g.strokeStyle = C.bg;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(v.cursor.x, v.cursor.y, tip, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (eraserPen) {
    g.strokeStyle = C.text;
    g.lineWidth = 1.4;
    g.stroke();
  } else {
    g.strokeStyle = 'rgba(24, 24, 28, 0.3)';
    g.lineWidth = 1;
    g.stroke();
  }
  if (fillTool) bucketGlyph(g, v.cursor, inkColour);
  if (v.jawProgress !== null) {
    ring(g, v.cursor, 21, C.bg, 6.5, []);
    arc(g, v.cursor, 21, v.jawProgress, C.focus, 4);
  }
  if (v.cursorTag) {
    const tone = v.cursorTag.tone === 'error' ? C.error : v.cursorTag.tone === 'closed' ? C.closed : C.warn;
    haloRing(g, v.cursor, 14, tone, 3, [4, 3]);
    tag(g, v.cursor, v.cursorTag.text, tone);
  } else if (v.listening) tag(g, v.cursor, `“${v.listening}…”`, C.focus, { fill: C.focusSoft });
  else if (phase.kind === 'Armed') {
    const armedTag = phase.tool === 'Edit' ? (v.editHover ? 'Edit' : 'Edit: aim at a shape') : phase.tool === 'EraseShape' ? (v.eraseHover ? 'Delete' : 'Erase shape') : phase.tool === 'ErasePen' ? 'Eraser' : phase.tool === 'Fill' ? 'Fill' : 'A';
    tag(g, v.cursor, armedTag, colour, { bold: true });
  } else if (phase.kind === 'Preview') tag(g, v.cursor, phase.tool === 'Edit' ? 'Drop here' : v.previewHint ?? (phase.tool === 'Curve' && phase.b !== undefined ? 'Bend point' : 'B'), colour, {
    fill: C.accentSoft, bold: true,
  });
}
