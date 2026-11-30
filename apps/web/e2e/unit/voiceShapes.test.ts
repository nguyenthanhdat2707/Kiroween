// Test task v3-T1 [test]: sized shapes (apps/web/src/draw/model/voiceShapes.ts).
// Validates: INTERACTION-V3-DEBATE.md §2.5 (1 cm = 96/2.54 CSS px, 0.2 cm minimum, canvas-diagonal maximum,
// centre must be on the canvas) and §2.4 (sized shape centred at the latched point; missing size arms the tool).
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import {
  MIN_SIZE_CM,
  PX_PER_CM,
  colourValue,
  lengthToPx,
  sizedShape,
} from '../../src/draw/model/voiceShapes.ts';
import type { ShapeIntent } from '../../src/core/voiceIntent.ts';

const SEED = { seed: 42 };
const CANVAS = { width: 1000, height: 600 };
const STYLE = { colour: '#DC2626', widthPx: 3 };
const CENTRE: Point = { x: 500, y: 300 };
const EPS = 1e-9;

const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

describe('voiceShapes: units (§2.5)', () => {
  it('1 cm is 96/2.54 CSS px; 10 mm is 1 cm; px is unchanged', () => {
    expect(lengthToPx({ value: 1, unit: 'cm' })).toBeCloseTo(96 / 2.54, 9);
    expect(PX_PER_CM).toBeCloseTo(96 / 2.54, 9);
    expect(lengthToPx({ value: 10, unit: 'mm' })).toBeCloseTo(lengthToPx({ value: 1, unit: 'cm' }), 9);
    expect(lengthToPx({ value: 42, unit: 'px' })).toBe(42);
  });
});

describe('voiceShapes: sized shapes centred at the latched point (§2.4, §2.5)', () => {
  it('square 4 cm at (500, 300) is a Rect from centre ∓ 2 cm', () => {
    const r = sizedShape({ kind: 'shape', shape: 'square', side: { value: 4, unit: 'cm' } }, CENTRE, CANVAS, STYLE);
    expect(r.kind).toBe('operation');
    if (r.kind !== 'operation') return;
    const h = 2 * PX_PER_CM;
    expect(r.op.tool).toBe('Rect');
    expect(r.op.a.x).toBeCloseTo(CENTRE.x - h, 9);
    expect(r.op.a.y).toBeCloseTo(CENTRE.y - h, 9);
    expect(r.op.b.x).toBeCloseTo(CENTRE.x + h, 9);
    expect(r.op.b.y).toBeCloseTo(CENTRE.y + h, 9);
  });

  it('circle radius 2 cm is a Circle with a at the centre and |b − a| = 2 cm', () => {
    const r = sizedShape({ kind: 'shape', shape: 'circle', radius: { value: 2, unit: 'cm' } }, CENTRE, CANVAS, STYLE);
    expect(r.kind).toBe('operation');
    if (r.kind !== 'operation') return;
    expect(r.op.tool).toBe('Circle');
    expect(r.op.a).toEqual(CENTRE);
    expect(dist(r.op.a, r.op.b)).toBeCloseTo(2 * PX_PER_CM, 9);
  });

  it('rectangle 4 × 2 cm is a Rect 4 cm wide and 2 cm high, centred', () => {
    const r = sizedShape(
      { kind: 'shape', shape: 'rect', width: { value: 4, unit: 'cm' }, height: { value: 2, unit: 'cm' } },
      CENTRE, CANVAS, STYLE,
    );
    expect(r.kind).toBe('operation');
    if (r.kind !== 'operation') return;
    expect(r.op.tool).toBe('Rect');
    expect(r.op.b.x - r.op.a.x).toBeCloseTo(4 * PX_PER_CM, 9);
    expect(r.op.b.y - r.op.a.y).toBeCloseTo(2 * PX_PER_CM, 9);
    expect(mid(r.op.a, r.op.b).x).toBeCloseTo(CENTRE.x, 9);
    expect(mid(r.op.a, r.op.b).y).toBeCloseTo(CENTRE.y, 9);
  });

  it('line 5 cm is a horizontal Line through the centre', () => {
    const r = sizedShape({ kind: 'shape', shape: 'line', length: { value: 5, unit: 'cm' } }, CENTRE, CANVAS, STYLE);
    expect(r.kind).toBe('operation');
    if (r.kind !== 'operation') return;
    expect(r.op.tool).toBe('Line');
    expect(r.op.a.y).toBe(CENTRE.y);
    expect(r.op.b.y).toBe(CENTRE.y);
    expect(r.op.b.x - r.op.a.x).toBeCloseTo(5 * PX_PER_CM, 9);
    expect(mid(r.op.a, r.op.b).x).toBeCloseTo(CENTRE.x, 9);
  });

  it('copies colour and width from the style', () => {
    const r = sizedShape({ kind: 'shape', shape: 'line', length: { value: 5, unit: 'cm' } }, CENTRE, CANVAS, STYLE);
    expect(r.kind === 'operation' && r.op.colour).toBe(STYLE.colour);
    expect(r.kind === 'operation' && r.op.widthPx).toBe(STYLE.widthPx);
  });
});

describe('voiceShapes: arm when no size is spoken (§2.4, D-19)', () => {
  it('circle without radius arms Circle', () => {
    expect(sizedShape({ kind: 'shape', shape: 'circle' }, CENTRE, CANVAS, STYLE)).toEqual({ kind: 'arm', tool: 'Circle' });
  });

  it('square without side arms Square (v3: A is the centre, B sets the half side)', () => {
    expect(sizedShape({ kind: 'shape', shape: 'square' }, CENTRE, CANVAS, STYLE)).toEqual({ kind: 'arm', tool: 'Square' });
  });

  it('rect without size arms Rect', () => {
    expect(sizedShape({ kind: 'shape', shape: 'rect' }, CENTRE, CANVAS, STYLE)).toEqual({ kind: 'arm', tool: 'Rect' });
  });

  it('line without length arms Line', () => {
    expect(sizedShape({ kind: 'shape', shape: 'line' }, CENTRE, CANVAS, STYLE)).toEqual({ kind: 'arm', tool: 'Line' });
  });
});

describe('voiceShapes: rejections (§2.5)', () => {
  const square = (value: number, unit: 'cm' | 'mm' | 'px' = 'cm'): ShapeIntent =>
    ({ kind: 'shape', shape: 'square', side: { value, unit } });

  it('a size below 0.2 cm is too-small', () => {
    expect(sizedShape(square(0.1), CENTRE, CANVAS, STYLE)).toEqual({
      kind: 'rejected', reason: 'too-small', limitCm: MIN_SIZE_CM,
    });
  });

  it('a size above the canvas diagonal is too-large with the limit in cm', () => {
    const diagonal = Math.hypot(CANVAS.width, CANVAS.height);
    const r = sizedShape(square(40), CENTRE, CANVAS, STYLE);
    expect(r.kind).toBe('rejected');
    if (r.kind !== 'rejected') return;
    expect(r.reason).toBe('too-large');
    expect(r.limitCm).toBeCloseTo(Math.floor((diagonal / PX_PER_CM) * 10) / 10, 9);
  });

  it('a centre outside the canvas is outside-canvas', () => {
    expect(sizedShape(square(4), { x: CANVAS.width + 1, y: 300 }, CANVAS, STYLE)).toMatchObject({
      kind: 'rejected', reason: 'outside-canvas',
    });
  });

  it('property: for any centre on the canvas and any in-range size, the op centre equals the centre (seed 42)', () => {
    const centre = fc.record({ x: fc.double({ min: 0, max: CANVAS.width, noNaN: true }), y: fc.double({ min: 0, max: CANVAS.height, noNaN: true }) });
    const cm = (min: number, max: number) => fc.double({ min, max, noNaN: true });
    const shape = fc.oneof(
      cm(MIN_SIZE_CM, 15).map((v): ShapeIntent => ({ kind: 'shape', shape: 'circle', radius: { value: v, unit: 'cm' } })),
      cm(MIN_SIZE_CM, 30).map((v): ShapeIntent => ({ kind: 'shape', shape: 'square', side: { value: v, unit: 'cm' } })),
      fc.tuple(cm(MIN_SIZE_CM, 30), cm(MIN_SIZE_CM, 30)).map(([w, h]): ShapeIntent =>
        ({ kind: 'shape', shape: 'rect', width: { value: w, unit: 'cm' }, height: { value: h, unit: 'cm' } })),
      cm(MIN_SIZE_CM, 30).map((v): ShapeIntent => ({ kind: 'shape', shape: 'line', length: { value: v, unit: 'cm' } })),
    );
    fc.assert(
      fc.property(centre, shape, (c, intent) => {
        const r = sizedShape(intent, c, CANVAS, STYLE);
        if (r.kind !== 'operation') return true; // range was chosen to stay valid; a rejection is a failure
        const anchor = intent.shape === 'circle' ? r.op.a : mid(r.op.a, r.op.b);
        return Math.abs(anchor.x - c.x) <= EPS && Math.abs(anchor.y - c.y) <= EPS;
      }),
      SEED,
    );
  });
});

describe('voiceShapes: colour presets (§2.4, R9.9)', () => {
  it.each([
    ['red', '#DC2626'], ['blue', '#2563EB'], ['yellow', '#CA8A04'], ['pink', '#DB2777'],
    ['orange', '#EA580C'], ['purple', '#7C3AED'], ['green', '#16A34A'], ['black', '#1B1B1F'],
  ] as const)('%s maps to its preset ink value %s', (name, hex) => {
    expect(colourValue(name)).toBe(hex);
  });

  it.each(['white', 'brown', 'grey'] as const)('%s has no preset and maps to null', (name) => {
    expect(colourValue(name)).toBeNull();
  });
});
