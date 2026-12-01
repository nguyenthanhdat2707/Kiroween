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
  focus: '#2563EB', open: '#15803D', accent: '#C2410C', warn: '#8A5700', error: '#B91C1C',
  closed: '#6B6B78', text: '#1B1B1F', bg: '#FFFFFF',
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
  readonly hold?: Readonly<{ side: 'left' | 'right'; progress: number; done: boolean; action?: 'click' | 'back' }> | null;
}

function tag(g: CanvasRenderingContext2D, p: Point, text: string, colour: string): void {
  g.font = '700 12px system-ui, sans-serif';
  const w = g.measureText(text).width + 10;
  const x = p.x + 18;
  const y = p.y - 28;
  g.fillStyle = C.bg;
  g.strokeStyle = colour;
  g.lineWidth = 1.5;
  g.setLineDash([]);
  g.beginPath();
  g.roundRect(x, y, w, 18, 4);
  g.fill();
  g.stroke();
  g.fillStyle = colour;
  g.fillText(text, x + 5, y + 13);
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

function arc(g: CanvasRenderingContext2D, p: Point, r: number, fraction: number, colour: string): void {
  const f = Math.max(0, Math.min(1, fraction));
  if (f <= 0) return;
  g.strokeStyle = colour;
  g.lineWidth = 4;
  g.setLineDash([]);
  g.beginPath();
  g.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2);
  g.stroke();
}

/** The one-eye hold bar: 12 × 64 px, 30 px beside the cursor on the closed eye's side, filling bottom-up. */
function paintHold(
  g: CanvasRenderingContext2D, p: Point,
  h: Readonly<{ side: 'left' | 'right'; progress: number; done: boolean; action?: 'click' | 'back' }>,
): void {
  const w = 12;
  const hgt = 64;
  // Flip to the other side when the bar would leave the stage (review 7162930 #4).
  const stageW = g.canvas.width / (g.getTransform().a || 1);
  const leftSide = h.side === 'left' ? p.x - 30 - w >= 0 : p.x + 30 + w > stageW;
  const x = leftSide ? p.x - 30 - w : p.x + 30;
  const y = p.y - hgt / 2;
  const f = h.done ? 1 : Math.max(0, Math.min(1, h.progress));
  g.setLineDash([]);
  g.fillStyle = C.bg;
  g.strokeStyle = C.text;
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(x, y, w, hgt, 4);
  g.fill();
  g.stroke();
  g.fillStyle = h.done ? C.open : C.focus;
  g.beginPath();
  g.roundRect(x + 2, y + 2 + (hgt - 4) * (1 - f), w - 4, (hgt - 4) * f, 3);
  g.fill();
  g.font = '700 12px system-ui, sans-serif';
  g.fillStyle = h.done ? C.open : C.text;
  const back = h.action === 'back';
  const label = h.done ? (back ? 'Hủy ✓' : 'Chốt ✓') : (back ? 'Hủy…' : 'Giữ…');
  const tw = g.measureText(label).width;
  g.fillText(label, Math.max(2, Math.min(stageW - tw - 2, x + w / 2 - tw / 2)), y + hgt + 14);
}

function lockGlyph(g: CanvasRenderingContext2D, p: Point, colour: string): void {
  g.strokeStyle = colour;
  g.fillStyle = colour;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(p.x, p.y - 3, 4, Math.PI, 0);
  g.stroke();
  g.fillRect(p.x - 6, p.y - 3, 12, 9);
}

function crosshair(g: CanvasRenderingContext2D, p: Point, colour: string): void {
  g.strokeStyle = colour;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(p.x - 34, p.y); g.lineTo(p.x - 22, p.y);
  g.moveTo(p.x + 22, p.y); g.lineTo(p.x + 34, p.y);
  g.moveTo(p.x, p.y - 34); g.lineTo(p.x, p.y - 22);
  g.moveTo(p.x, p.y + 22); g.lineTo(p.x, p.y + 34);
  g.stroke();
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
  g.strokeStyle = colour;
  g.lineWidth = 2.5;
  g.setLineDash(warn ? [5, 3] : []);
  g.beginPath();
  g.moveTo(anchor.x, anchor.y);
  g.lineTo(end.x, end.y);
  g.stroke();
  g.setLineDash([]);
  const a = Math.atan2(end.y - anchor.y, end.x - anchor.x);
  if (Math.hypot(end.x - anchor.x, end.y - anchor.y) < 4) return;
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
    const xs = op.points.map((q) => q.x);
    const ys = op.points.map((q) => q.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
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
  g.strokeStyle = C.error;
  g.lineWidth = 2;
  g.setLineDash([6, 4]);
  for (const op of v.removal) {
    const b = v.operationBounds?.(op) ?? bbox(op);
    last = b;
    g.strokeRect(v.canvas.x + b.x - pad, v.canvas.y + b.y - pad, b.width + 2 * pad, b.height + 2 * pad);
  }
  g.setLineDash([]);
  if (last === null) return;
  const n = v.removal.length;
  const to = v.removalFrom + n - 1;
  const text = n === 1 ? `✕ Will remove 1 shape (#${to})` : `✕ Will remove ${n} shapes (#${v.removalFrom}–#${to})`;
  tag(g, { x: v.canvas.x + last.x + last.width / 2 - 18, y: v.canvas.y + last.y - pad + 10 }, text, C.error);
}

/** Paints the overlay (stage coordinates, CSS px; the caller applies the device-pixel scale). */
function paintCentre(g: CanvasRenderingContext2D, c: Readonly<{ target: Point; progress: number; label?: string }>): void {
  ring(g, c.target, 22, C.open, 3, []);
  crosshair(g, c.target, C.open);
  arc(g, c.target, 30, c.progress, C.open);
  tag(g, c.target, `${c.label ?? 'LOOK HERE'} ${Math.round(c.progress * 100)}%`, C.open);
}

function paintEraseHover(g: CanvasRenderingContext2D, v: OverlayView): void {
  const hit = v.eraseHover;
  if (!hit) return;
  const pad = 8;
  const b = v.operationBounds?.(hit.op) ?? bbox(hit.op);
  g.strokeStyle = C.error;
  g.lineWidth = 2.5;
  g.setLineDash([6, 4]);
  g.strokeRect(v.canvas.x + b.x - pad, v.canvas.y + b.y - pad, b.width + 2 * pad, b.height + 2 * pad);
  g.setLineDash([]);
  tag(g, { x: v.canvas.x + b.x + b.width / 2 - 18, y: v.canvas.y + b.y - pad + 10 }, `✕ Xoá hình #${hit.index + 1}`, C.error);
}

function paintLatch(g: CanvasRenderingContext2D, p: Point): void {
  g.save();
  g.globalAlpha = 0.35;
  g.fillStyle = C.focus;
  g.beginPath();
  g.arc(p.x, p.y, 8, 0, Math.PI * 2);
  g.fill();
  g.restore();
  ring(g, p, 14, C.focus, 2, [4, 3]);
}

export function paintOverlay(g: CanvasRenderingContext2D, v: OverlayView): void {
  removalPreview(g, v);
  paintEraseHover(g, v);
  if (v.centre) paintCentre(g, v.centre);
  if (v.latch) paintLatch(g, v.latch);
  if (v.hold && v.cursor) paintHold(g, v.cursor, v.hold);
  if (v.dwell) {
    ring(g, v.dwell.point, 30, C.closed, 2, [3, 3]);
    arc(g, v.dwell.point, 30, v.dwell.progress, C.open);
  }
  const p = v.pointer;
  switch (p.kind) {
    case 'Held': {
      ring(g, p.position, 26, C.warn, 2, [4, 3]);
      ring(g, p.position, 20, C.warn, 3, []);
      crosshair(g, p.position, C.warn);
      lockGlyph(g, p.position, C.warn);
      if (v.headDirection !== null) headVector(g, p.position, v.headDirection, v.neckWarn);
      tag(g, p.position, v.neckWarn ? 'ĐANG GIỮ · cổ quay gần hết mức' : 'ĐANG GIỮ', C.warn);
      return;
    }
    case 'Reanchor': {
      ring(g, p.position, 20, C.open, 3, []);
      crosshair(g, p.position, C.open);
      arc(g, p.position, 28, v.reanchorProgress ?? 0, C.open);
      if (v.headDirection !== null) headVector(g, p.position, v.headDirection, v.neckWarn);
      const pct = v.reanchorProgress === null ? '' : ` ${Math.round(v.reanchorProgress * 100)}%`;
      tag(g, p.position, `HOLD STILL${pct}`, C.open);
      return;
    }
    case 'SafetyHold': {
      if (p.position === null) return;
      ring(g, p.position, 18, C.error, 2, [3, 3]);
      g.strokeStyle = C.error;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(p.position.x - 6, p.position.y - 6); g.lineTo(p.position.x + 6, p.position.y + 6);
      g.moveTo(p.position.x + 6, p.position.y - 6); g.lineTo(p.position.x - 6, p.position.y + 6);
      g.stroke();
      tag(g, p.position, 'FACE LOST', C.error);
      return;
    }
    case 'Rest': {
      if (p.position === null) return;
      ring(g, p.position, 18, C.closed, 2, [5, 4]);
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
      ring(g, at, 14, tone, 3, [4, 3]);
      tag(g, at, v.cursorTag.text, tone);
    }
    return;
  }
  const phase = v.phase;
  const colour = phase.kind === 'Preview' ? C.accent : phase.kind === 'Armed' ? C.open : C.focus;
  if (phase.kind === 'Preview') {
    const a = { x: v.canvas.x + phase.a.x, y: v.canvas.y + phase.a.y };
    g.fillStyle = C.accent;
    g.beginPath();
    g.arc(a.x, a.y, 5, 0, Math.PI * 2);
    g.fill();
  }
  if (phase.kind === 'Preview' && phase.tool === 'Curve' && phase.b !== undefined) {
    const b = { x: v.canvas.x + phase.b.x, y: v.canvas.y + phase.b.y };
    ring(g, b, 5, C.accent, 2, []);
    g.strokeStyle = C.closed;
    g.lineWidth = 1;
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(v.canvas.x + phase.a.x, v.canvas.y + phase.a.y);
    g.lineTo(v.cursor.x, v.cursor.y);
    g.lineTo(b.x, b.y);
    g.stroke();
    g.setLineDash([]);
  }
  const eraserPen = phase.kind !== 'Move' && phase.tool === 'ErasePen';
  const tip = eraserPen
    ? (v.ink ? Math.max(16, v.ink.widthPx) / 2 : 8)
    : (v.ink ? Math.max(3, v.ink.widthPx / 2 + 1.5) : 3);
  ring(g, v.cursor, eraserPen ? Math.max(14, tip + 2) : 14, colour, 3, phase.kind === 'Armed' && phase.tool === 'EraseShape' ? [4, 3] : []);
  // Brush tip: the next stroke's colour and width, with a white rim (or white eraser with dark rim for ErasePen).
  g.fillStyle = eraserPen ? C.bg : (v.ink ? v.ink.colour : colour);
  g.strokeStyle = eraserPen ? C.text : C.bg;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(v.cursor.x, v.cursor.y, tip, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (v.jawProgress !== null) arc(g, v.cursor, 20, v.jawProgress, C.focus);
  if (v.cursorTag) {
    const tone = v.cursorTag.tone === 'error' ? C.error : v.cursorTag.tone === 'closed' ? C.closed : C.warn;
    ring(g, v.cursor, 14, tone, 3, [4, 3]);
    tag(g, v.cursor, v.cursorTag.text, tone);
  } else if (v.listening) tag(g, v.cursor, `“${v.listening}…”`, C.focus);
  else if (phase.kind === 'Armed') {
    const armedTag = phase.tool === 'EraseShape' ? (v.eraseHover ? 'Xoá' : 'Tẩy hình') : phase.tool === 'ErasePen' ? 'Tẩy' : 'A';
    tag(g, v.cursor, armedTag, colour);
  } else if (phase.kind === 'Preview') tag(g, v.cursor, v.previewHint ?? (phase.tool === 'Curve' && phase.b !== undefined ? 'Điểm uốn' : 'B'), colour);
}
