// Layer 3 of spoken commands (docs/spec-debate/INTERACTION-V3-DEBATE.md §2.4–2.5): validate a parsed intent and
// turn a sized shape into one Operation centred at the latched point. Pure: no DOM, no clock.
import type { Point } from '@vj/contracts';
import type { ColourName, Length, ShapeIntent } from '../../model/voiceIntent.ts';
import type { Operation } from './state.ts';
import { STAMPS } from './stamps.ts';
import { INK_COLOURS } from './state.ts';

/** CSS absolute units: 1 in = 96 px = 2.54 cm. Document units, not physical screen size. */
export const PX_PER_CM = 96 / 2.54;
export const MIN_SIZE_CM = 0.2;

export type SizedShapeRejection = 'too-small' | 'too-large' | 'outside-canvas';
export type SizedShapeResult =
  | Readonly<{ kind: 'operation'; op: Operation }>
  /** No size spoken: arm the two-point tool instead (D-19), centre = latched point for Circle. */
  | Readonly<{ kind: 'arm'; tool: Operation['tool'] }>
  | Readonly<{ kind: 'rejected'; reason: SizedShapeRejection; limitCm: number }>;

export type CanvasSize = Readonly<{ width: number; height: number }>;
export type Style = Readonly<{ colour: string; widthPx: number }>;

export function lengthToPx(l: Length): number {
  switch (l.unit) {
    case 'cm': return l.value * PX_PER_CM;
    case 'mm': return (l.value / 10) * PX_PER_CM;
    case 'px': return l.value;
  }
}

/** Spoken colour → preset ink value, or null when no preset exists (white, brown, grey). */
export function colourValue(name: ColourName): string | null {
  const preset: Partial<Record<ColourName, string>> = {
    orange: 'Pumpkin', purple: 'Violet', green: 'Green', black: 'Ink',
    red: 'Red', blue: 'Blue', yellow: 'Yellow', pink: 'Pink',
  };
  const wanted = preset[name];
  return INK_COLOURS.find((c) => c.name === wanted)?.value ?? null;
}

function toolOf(shape: ShapeIntent['shape']): Operation['tool'] {
  return shape === 'circle' ? 'Circle' : shape === 'line' ? 'Line' : 'Rect';
}

/**
 * A sized shape centred at `centre` (canvas coordinates, the Latched_Position). The centre must lie on the canvas;
 * every dimension must be ≥ MIN_SIZE_CM and ≤ the canvas diagonal. The shape may extend past the canvas edge.
 */
export function sizedShape(intent: ShapeIntent, centre: Point, canvas: CanvasSize, style: Style): SizedShapeResult {
  if (centre.x < 0 || centre.y < 0 || centre.x > canvas.width || centre.y > canvas.height) {
    return { kind: 'rejected', reason: 'outside-canvas', limitCm: 0 };
  }
  const maxPx = Math.hypot(canvas.width, canvas.height);
  const check = (...px: number[]): SizedShapeResult | null => {
    if (px.some((v) => !Number.isFinite(v) || v < MIN_SIZE_CM * PX_PER_CM)) {
      return { kind: 'rejected', reason: 'too-small', limitCm: MIN_SIZE_CM };
    }
    if (px.some((v) => v > maxPx)) {
      return { kind: 'rejected', reason: 'too-large', limitCm: Math.floor((maxPx / PX_PER_CM) * 10) / 10 };
    }
    return null;
  };
  const op = (a: Point, b: Point): SizedShapeResult => ({
    kind: 'operation', op: { tool: toolOf(intent.shape), a, b, colour: style.colour, widthPx: style.widthPx },
  });
  const { x, y } = centre;
  const stamp = STAMPS.find((s) => s.id.toLowerCase() === intent.shape);
  if (stamp !== undefined && intent.shape !== 'circle' && intent.shape !== 'square' && intent.shape !== 'rect' && intent.shape !== 'line' && intent.shape !== 'curve') {
    const sized = intent;
    if (sized.size === undefined && sized.width === undefined && sized.height === undefined) return { kind: 'arm', tool: stamp.id };
    const height = sized.height ?? sized.size;
    const width = sized.width ?? sized.size;
    if (height === undefined || (stamp.aspect === 'free' && width === undefined)) {
      return { kind: 'rejected', reason: 'too-small', limitCm: MIN_SIZE_CM };
    }
    const h = lengthToPx(height) / 2;
    const w = stamp.aspect === 'free' ? lengthToPx(width!) / 2 : h * stamp.ratio;
    return check(2 * w, 2 * h) ?? { kind: 'operation', op: { tool: stamp.id, a: centre,
      b: { x: x + (stamp.aspect === 'free' ? w : 0), y: y + h }, colour: style.colour, widthPx: style.widthPx } };
  }
  switch (intent.shape) {
    case 'curve': return { kind: 'arm', tool: 'Curve' };
    case 'circle': {
      if (intent.radius === undefined) return { kind: 'arm', tool: 'Circle' };
      const r = lengthToPx(intent.radius);
      return check(2 * r) ?? op({ x, y }, { x: x + r, y });
    }
    case 'square': {
      if (intent.side === undefined) return { kind: 'arm', tool: 'Square' };
      const h = lengthToPx(intent.side) / 2;
      return check(2 * h) ?? op({ x: x - h, y: y - h }, { x: x + h, y: y + h });
    }
    case 'rect': {
      if (intent.width === undefined || intent.height === undefined) return { kind: 'arm', tool: 'Rect' };
      const w = lengthToPx(intent.width) / 2;
      const h = lengthToPx(intent.height) / 2;
      return check(2 * w, 2 * h) ?? op({ x: x - w, y: y - h }, { x: x + w, y: y + h });
    }
    case 'line': {
      if (intent.length === undefined) return { kind: 'arm', tool: 'Line' };
      const h = lengthToPx(intent.length) / 2;
      return check(2 * h) ?? op({ x: x - h, y }, { x: x + h, y });
    }
    default: return { kind: 'rejected', reason: 'too-small', limitCm: MIN_SIZE_CM };
  }
}
