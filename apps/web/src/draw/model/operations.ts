// Pure drawing transitions (task 6.1, R9.1–R9.9). No DOM, no clock.
// credit: two-point Line/Circle with live preview follows the H4 bench (docs/experiments/h4/app.js addShape / Preview).
import { CONSTANTS } from '@vj/dsp';
import type { Point } from '@vj/contracts';
import type { DrawState, VoiceDrawState, Rect } from '../../model/index.ts';
import { stampBounds, stampOf } from './stamps.ts';
import { isPresetColour, isPresetWidth, MOVE_PHASE } from './state.ts';
import type { Operation, Phase, Tool } from './state.ts';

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
  s: VoiceDrawState, phase: Phase, p: Point, shapeMinPx: number, tool?: Tool,
): PlaceResult {
  if (phase.kind === 'Move') return { state: s, nextPhase: phase };
  const t = tool ?? phase.tool;
  if (phase.kind === 'Armed') {
    return { state: s, nextPhase: { kind: 'Preview', tool: t, a: copyPoint(p) } };
  }
  if (t === 'Free') {
    // Freehand: the stroke is the recorded path plus the final point; a single dot is not a stroke.
    const path = phase.points ?? [phase.a];
    const last = path[path.length - 1]!;
    // The lift point repeats the last recorded point when the pen is lifted in place: do not count it twice.
    const points = last.x === p.x && last.y === p.y ? [...path] : [...path, copyPoint(p)];
    if (points.length < 3) return { state: s, nextPhase: phase };
    const op: Operation = { tool: t, a: phase.a, b: copyPoint(p), points, colour: s.colour, widthPx: s.widthPx };
    return { state: { ...s, operations: [...s.operations, op] }, nextPhase: MOVE_PHASE };
  }
  if (t === 'Curve' && phase.b !== undefined) {
    const op: Operation = { tool: t, a: phase.a, b: phase.b, control: copyPoint(p), colour: s.colour, widthPx: s.widthPx };
    return { state: { ...s, operations: [...s.operations, op] }, nextPhase: MOVE_PHASE };
  }
  if (distance(phase.a, p) < shapeMinPx) return { state: s, nextPhase: phase };
  if (t === 'Curve') return { state: s, nextPhase: { ...phase, tool: t, b: copyPoint(p) } };
  const op: Operation = { tool: t, a: phase.a, b: t === 'Ellipse' ? ellipseEnd(phase.a, p, shapeMinPx) : copyPoint(p), colour: s.colour, widthPx: s.widthPx };
  return { state: { ...s, operations: [...s.operations, op] }, nextPhase: MOVE_PHASE };
}

/** The preview segment (Line) or circle (centre A, radius |A cursor|): a pure function of A and the cursor (R9.4). */
export function previewGeometry(
  source: DrawState | Phase, cursor: Point, tool?: Tool,
): PreviewShape | null {
  const phase: Phase = 'phase' in source ? source.phase : source;
  if (phase.kind !== 'Preview') return null;
  const t = tool ?? phase.tool;
  if (t === 'Free') return { tool: t, a: phase.a, b: copyPoint(cursor), points: [...(phase.points ?? [phase.a]), copyPoint(cursor)] };
  if (t === 'Curve' && phase.b !== undefined) return { tool: t, a: phase.a, b: phase.b, control: copyPoint(cursor) };
  return { tool: t, a: phase.a, b: t === 'Ellipse' ? ellipseEnd(phase.a, cursor, CONSTANTS.ui.SHAPE_MIN_PX) : copyPoint(cursor) };
}

/** Preset colour or width for later Operations only; anything else is ignored (R9.9). */
export function selectStyle(s: VoiceDrawState, colour?: string, widthPx?: number): VoiceDrawState {
  const c = colour !== undefined && isPresetColour(colour) ? colour : s.colour;
  const w = widthPx !== undefined && isPresetWidth(widthPx) ? widthPx : s.widthPx;
  return c === s.colour && w === s.widthPx ? s : { ...s, colour: c, widthPx: w };
}

/** Remove the most recent Operation; no-op on a blank canvas (R9.8). */
export function undo(s: VoiceDrawState): VoiceDrawState {
  return s.operations.length === 0 ? s : { ...s, operations: s.operations.slice(0, -1) };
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

export function placeDraw(d: DrawState, p: Point, shapeMinPx: number): DrawState {
  const r = placeOnCanvas(d.ink, d.phase, p, shapeMinPx);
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
export function operationBounds(op: Operation): Rect {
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
  const pts = op.tool === 'Free' && op.points?.length ? op.points : [op.a, op.b, ...(op.control ? [op.control] : [])];
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
  const x = Math.min(...xs); const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
