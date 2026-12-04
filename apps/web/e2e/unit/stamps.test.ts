// v5-T8 [test] - preset shapes (14 stamps) and the three-point curve: library, placement, undo/redo, rendering.
// Validates: docs/spec-debate/v5/DECISION-shapes.md "Shapes", "Drawing a stamp", "Curve" (centre A then B; ellipse
//            rx = |dx|, ry = |dy|, each >= SHAPE_MIN_PX / 2; other stamps keep their aspect from max(|dx|, |dy|) as
//            the half-height; owner 2026-12-04: a stamp commits from STAMP_MIN_PX (10) from A and below that nothing
//            commits, while Line / Circle / Curve keep SHAPE_MIN_PX; Curve's first point has a pen-down countdown
//            (PEN_DOWN_DELAY_MS) and its 2nd / 3rd clicks are immediate; stroke width never scales with size; one
//            Operation = one undo step; Huy drops a curve at any step), and R9.3-R9.5, R9.8 (two-point commit, undo).
// Interface source: apps/web/src/draw/model/{stamps,operations,state}.ts, draw/render/index.ts, core/session.ts.
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { SHAPE_TOOLS, STAMP_TOOLS } from '../../src/model/index.ts';
import type { AppEffect, StampTool, Tag, UiAction, VoiceDrawState } from '../../src/model/index.ts';
import { STAMPS, outlinePaths, stampBounds, stampOf } from '../../src/draw/model/stamps.ts';
import {
  STAMP_MIN_PX, discardPreview, distance, operationBounds, placeDraw, placeOnCanvas, previewGeometry, selectTool, undo, undoDraw,
} from '../../src/draw/model/operations.ts';
import { INK_COLOURS, INK_WIDTHS_PX, MOVE_PHASE, initialDrawState, initialVoiceDrawState } from '../../src/draw/model/state.ts';
import type { Operation, Phase, Tool } from '../../src/draw/model/state.ts';
import { renderOperations, renderPreview, renderThumbnail } from '../../src/draw/render/index.ts';
import type { Canvas2DLike } from '../../src/draw/render/index.ts';
import { PEN_DOWN_DELAY_MS, createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const { SHAPE_MIN_PX } = CONSTANTS.ui;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;
const EPS = 1e-6;

// ---- generators and helpers --------------------------------------------------------------------------------

const stampIdArb: fc.Arbitrary<StampTool> = fc.constantFrom(...STAMP_TOOLS);
const coord = fc.double({ min: 400, max: 900, noNaN: true, noDefaultInfinity: true });
const pointArb: fc.Arbitrary<Point> = fc.record({ x: coord, y: coord });
const colourArb = fc.constantFrom(...INK_COLOURS.map((c) => c.value));
const widthArb = fc.constantFrom(...INK_WIDTHS_PX);
const inkArb: fc.Arbitrary<VoiceDrawState> = fc.record({
  operations: fc.constant<readonly Operation[]>([]), colour: colourArb, widthPx: widthArb,
});
/** An offset from A with |offset| in [SHAPE_MIN_PX + 0.001, 300]. */
const farOffset = fc.record({ r: fc.double({ min: SHAPE_MIN_PX + 0.001, max: 300, noNaN: true }),
  angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }) })
  .map(({ r, angle }): Point => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) }));
/** An offset from A with |offset| in [0, SHAPE_MIN_PX - 0.001]. */
const nearOffset = fc.record({ r: fc.double({ min: 0, max: SHAPE_MIN_PX - 0.001, noNaN: true }),
  angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }) })
  .map(({ r, angle }): Point => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) }));
/** Stamps: an offset from A with |offset| in [STAMP_MIN_PX + 0.001, 300] (includes the 10..40 px band that now commits). */
const stampFarOffset = fc.record({ r: fc.double({ min: STAMP_MIN_PX + 0.001, max: 300, noNaN: true }),
  angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }) })
  .map(({ r, angle }): Point => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) }));
/** Stamps: an offset from A with |offset| in [0, STAMP_MIN_PX - 0.001]. */
const stampNearOffset = fc.record({ r: fc.double({ min: 0, max: STAMP_MIN_PX - 0.001, noNaN: true }),
  angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }) })
  .map(({ r, angle }): Point => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) }));
/** An offset from A with |offset| in [STAMP_MIN_PX + 0.001, SHAPE_MIN_PX - 0.001]: commits a stamp, not a Line / Circle. */
const bandOffset = fc.record({ r: fc.double({ min: STAMP_MIN_PX + 0.001, max: SHAPE_MIN_PX - 0.001, noNaN: true }),
  angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }) })
  .map(({ r, angle }): Point => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) }));
const plus = (a: Point, o: Point): Point => ({ x: a.x + o.x, y: a.y + o.y });

const preview = (tool: Tool, a: Point, b?: Point): Phase => ({ kind: 'Preview', tool, a, ...(b ? { b } : {}) });
const armed = (tool: Tool): Phase => ({ kind: 'Armed', tool });

// ---- recording 2D context (same shape as draw.test.ts; Canvas2DLike is the whole renderer surface) ----------------

type Call = readonly [name: string, ...args: readonly unknown[]];
interface Recorder extends Canvas2DLike {
  readonly calls: Call[];
  readonly strokes: Array<{ strokeStyle: unknown; lineWidth: number; dash: readonly number[]; path: Call[] }>;
}
function recorder(): Recorder {
  const calls: Call[] = [];
  const strokes: Recorder['strokes'] = [];
  let path: Call[] = [];
  let dash: readonly number[] = [];
  const g: Recorder = {
    strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', calls, strokes,
    save() { calls.push(['save']); },
    restore() { calls.push(['restore']); },
    scale(x, y) { calls.push(['scale', x, y]); },
    clearRect(x, y, w, h) { calls.push(['clearRect', x, y, w, h]); },
    beginPath() { path = []; calls.push(['beginPath']); },
    moveTo(x, y) { path.push(['moveTo', x, y]); },
    lineTo(x, y) { path.push(['lineTo', x, y]); },
    arc(x, y, r, s, e) { path.push(['arc', x, y, r, s, e]); },
    stroke() {
      calls.push(['stroke']);
      strokes.push({ strokeStyle: g.strokeStyle, lineWidth: g.lineWidth, dash, path: [...path] });
    },
    setLineDash(s) { dash = [...s]; calls.push(['setLineDash', ...s]); },
  };
  return g;
}
const pathPoints = (path: readonly Call[]): Point[] =>
  path.filter((c) => c[0] === 'moveTo' || c[0] === 'lineTo').map((c) => ({ x: c[1] as number, y: c[2] as number }));

// ---- the library --------------------------------------------------------------------------------------------

describe('stamp library (DECISION-shapes "Shapes")', () => {
  it('has the 14 stamps in the decided order with unique ids that match STAMP_TOOLS', () => {
    expect(STAMPS).toHaveLength(14);
    expect(STAMPS.map((s) => s.id)).toEqual([...STAMP_TOOLS]);
    expect(new Set(STAMPS.map((s) => s.id)).size).toBe(14);
    expect(SHAPE_TOOLS).toEqual([...STAMP_TOOLS, 'Curve']);
  });

  // v9 D: every user-visible string is English; the Vietnamese voice phrases (PHRASES) are unchanged and tested elsewhere.
  it('every stamp has a unique non-empty English name, exactly the 14 names of the decision', () => {
    const decided = ['triangle', 'ellipse', 'star', 'heart', 'diamond', 'hexagon', 'arrow', 'crescent',
      'cloud', 'pumpkin', 'ghost', 'apple', 'orange', 'halloween'];
    const names = STAMPS.map((s) => s.name);
    expect(new Set(names).size).toBe(14);
    for (const n of names) expect(n.trim()).not.toBe('');
    expect(names.map((n) => n.toLowerCase())).toEqual(decided);
  });

  it('Halloween is the last stamp: name, keep aspect, ratio 1.45 and a non-empty outline roughly inside the unit box (margin 0.1)', () => {
    expect(STAMP_TOOLS[STAMP_TOOLS.length - 1]).toBe('Halloween');
    const s = stampOf('Halloween')!;
    expect(s).toBeDefined();
    expect(STAMPS[STAMPS.length - 1]).toBe(s);
    expect(s.name).toBe('Halloween');
    expect(s.aspect).toBe('keep');
    expect(s.ratio).toBe(1.45);
    const paths = outlinePaths(s.outline);
    expect(paths.length).toBeGreaterThan(0);
    const margin = 0.1;
    for (const path of paths) {
      expect(path.length).toBeGreaterThan(1);
      for (const q of path) {
        expect(Number.isFinite(q.x) && Number.isFinite(q.y)).toBe(true);
        expect(q.x, `x=${q.x}`).toBeGreaterThanOrEqual(-margin);
        expect(q.x, `x=${q.x}`).toBeLessThanOrEqual(1 + margin);
        expect(q.y, `y=${q.y}`).toBeGreaterThanOrEqual(-margin);
        expect(q.y, `y=${q.y}`).toBeLessThanOrEqual(1 + margin);
      }
    }
  });

  it('stampOf finds every stamp by id and nothing for other tools', () => {
    for (const s of STAMPS) expect(stampOf(s.id)).toBe(s);
    for (const t of ['Line', 'Circle', 'Rect', 'Square', 'Free', 'Curve', 'Move', 'nope']) expect(stampOf(t)).toBeUndefined();
  });

  it('aspect is "free" only for the ellipse; every ratio is a positive finite number', () => {
    for (const s of STAMPS) {
      expect(s.aspect, s.id).toBe(s.id === 'Ellipse' ? 'free' : 'keep');
      expect(Number.isFinite(s.ratio) && s.ratio > 0, s.id).toBe(true);
    }
    expect(stampOf('Ellipse')!.ratio).toBe(1);
  });

  it('every outline is a non-empty set of paths and every sampled point stays inside its unit box', () => {
    for (const s of STAMPS) {
      const paths = outlinePaths(s.outline);
      expect(paths.length, s.id).toBeGreaterThan(0);
      for (const path of paths) {
        expect(path.length, s.id).toBeGreaterThan(1);
        for (const q of path) {
          expect(Number.isFinite(q.x) && Number.isFinite(q.y), `${s.id} finite`).toBe(true);
          expect(q.x, `${s.id} x=${q.x}`).toBeGreaterThanOrEqual(-EPS);
          expect(q.x, `${s.id} x=${q.x}`).toBeLessThanOrEqual(1 + EPS);
          expect(q.y, `${s.id} y=${q.y}`).toBeGreaterThanOrEqual(-EPS);
          expect(q.y, `${s.id} y=${q.y}`).toBeLessThanOrEqual(1 + EPS);
        }
      }
    }
  });

  it('every outline fills a real part of its box (at least 40% in both directions), so the box size means something', () => {
    for (const s of STAMPS) {
      const all = outlinePaths(s.outline).flat();
      const xs = all.map((q) => q.x); const ys = all.map((q) => q.y);
      expect(Math.max(...xs) - Math.min(...xs), `${s.id} width`).toBeGreaterThan(0.4);
      expect(Math.max(...ys) - Math.min(...ys), `${s.id} height`).toBeGreaterThan(0.4);
    }
  });
});

// ---- stampBounds ------------------------------------------------------------------------------------------

describe('stampBounds: A is the centre, B sets the size (DECISION-shapes "Drawing a stamp")', () => {
  it('property: every non-ellipse keeps its ratio, half height = max(|dx|, |dy|), centred on A', () => {
    fc.assert(fc.property(stampIdArb.filter((id) => id !== 'Ellipse'), pointArb, fc.double({ min: -300, max: 300, noNaN: true }),
      fc.double({ min: -300, max: 300, noNaN: true }), (id, a, dx, dy) => {
        const box = stampBounds(id, a, { x: a.x + dx, y: a.y + dy });
        const half = Math.max(Math.abs(dx), Math.abs(dy));
        expect(box.height).toBeCloseTo(2 * half, 6);
        expect(box.width).toBeCloseTo(2 * half * stampOf(id)!.ratio, 6);
        expect(box.x + box.width / 2).toBeCloseTo(a.x, 6);
        expect(box.y + box.height / 2).toBeCloseTo(a.y, 6);
      }), FC);
  });

  it('property: the ellipse has rx = |dx|, ry = |dy| (free aspect), centred on A', () => {
    fc.assert(fc.property(pointArb, fc.double({ min: -300, max: 300, noNaN: true }), fc.double({ min: -300, max: 300, noNaN: true }),
      (a, dx, dy) => {
        const box = stampBounds('Ellipse', a, { x: a.x + dx, y: a.y + dy });
        expect(box.width).toBeCloseTo(2 * Math.abs(dx), 6);
        expect(box.height).toBeCloseTo(2 * Math.abs(dy), 6);
        expect(box.x + box.width / 2).toBeCloseTo(a.x, 6);
        expect(box.y + box.height / 2).toBeCloseTo(a.y, 6);
      }), FC);
  });

  it('the side of B does not matter (the four mirrored B points give the same box)', () => {
    fc.assert(fc.property(stampIdArb, pointArb, fc.double({ min: 1, max: 200, noNaN: true }), fc.double({ min: 1, max: 200, noNaN: true }),
      (id, a, dx, dy) => {
        const ref = stampBounds(id, a, { x: a.x + dx, y: a.y + dy });
        for (const [sx, sy] of [[-1, 1], [1, -1], [-1, -1]] as const) {
          const box = stampBounds(id, a, { x: a.x + sx * dx, y: a.y + sy * dy });
          expect(box.width).toBeCloseTo(ref.width, 6);
          expect(box.height).toBeCloseTo(ref.height, 6);
          expect(box.x).toBeCloseTo(ref.x, 6);
          expect(box.y).toBeCloseTo(ref.y, 6);
        }
      }), FC);
  });
});

// ---- placement (pure) -------------------------------------------------------------------------------------

describe('placing a stamp: A (centre) then B (R9.3, R9.5; DECISION-shapes)', () => {
  it('the first PLACE on an armed stamp sets A, enters Preview and commits nothing', () => {
    fc.assert(fc.property(inkArb, stampIdArb, pointArb, (s, tool, a) => {
      const r = placeOnCanvas(s, armed(tool), a, SHAPE_MIN_PX);
      expect(r.nextPhase).toEqual({ kind: 'Preview', tool, a });
      expect(r.state.operations).toHaveLength(0);
    }), FC);
  });

  it('property: B at least STAMP_MIN_PX from A commits exactly one Operation of that stamp, sized from |dx|, |dy|', () => {
    fc.assert(fc.property(inkArb, stampIdArb, pointArb, stampFarOffset, (s, tool, a, o) => {
      const b = plus(a, o);
      const r = placeOnCanvas(s, preview(tool, a), b, SHAPE_MIN_PX);
      expect(r.state.operations).toHaveLength(1);
      expect(r.nextPhase).toBe(MOVE_PHASE);
      const op = r.state.operations[0]!;
      expect(op.tool).toBe(tool);
      expect(op.a).toEqual(a);
      expect(op.colour).toBe(s.colour);
      expect(op.widthPx).toBe(s.widthPx);
      const box = stampBounds(tool, op.a, op.b);
      const dx = Math.abs(o.x); const dy = Math.abs(o.y);
      if (tool === 'Ellipse') {
        // rx / ry follow |dx| / |dy|, each at least SHAPE_MIN_PX / 2.
        expect(box.width / 2).toBeCloseTo(Math.max(SHAPE_MIN_PX / 2, dx), 6);
        expect(box.height / 2).toBeCloseTo(Math.max(SHAPE_MIN_PX / 2, dy), 6);
      } else {
        expect(box.height / 2).toBeCloseTo(Math.max(dx, dy), 6);
        expect(box.width / box.height).toBeCloseTo(stampOf(tool)!.ratio, 9);
      }
      expect(box.x + box.width / 2).toBeCloseTo(a.x, 6);
      expect(box.y + box.height / 2).toBeCloseTo(a.y, 6);
      expect(operationBounds(op)).toEqual(box); // history feedback uses the same box
    }), FC);
  });

  it('the ellipse never collapses: a B on A\'s row or column still gives rx and ry of at least SHAPE_MIN_PX / 2', () => {
    const a: Point = { x: 500, y: 400 };
    for (const b of [{ x: a.x + 60, y: a.y }, { x: a.x, y: a.y - 60 }, { x: a.x - 45, y: a.y }]) {
      const r = placeOnCanvas(initialVoiceDrawState(), preview('Ellipse', a), b, SHAPE_MIN_PX);
      const box = stampBounds('Ellipse', r.state.operations[0]!.a, r.state.operations[0]!.b);
      expect(box.width / 2).toBeGreaterThanOrEqual(SHAPE_MIN_PX / 2 - EPS);
      expect(box.height / 2).toBeGreaterThanOrEqual(SHAPE_MIN_PX / 2 - EPS);
    }
  });

  it('property: B closer than STAMP_MIN_PX commits nothing and keeps A and the Preview (R9.5)', () => {
    fc.assert(fc.property(inkArb, stampIdArb, pointArb, stampNearOffset, (s, tool, a, o) => {
      const phase = preview(tool, a);
      const r = placeOnCanvas(s, phase, plus(a, o), SHAPE_MIN_PX);
      expect(r.state).toBe(s);
      expect(r.nextPhase).toBe(phase);
    }), FC);
  });

  it('the stamp boundary is inclusive at STAMP_MIN_PX: exactly 10 px commits, just below does not (SHAPE_MIN_PX is passed in)', () => {
    expect(STAMP_MIN_PX).toBe(10);
    expect(STAMP_MIN_PX).toBeLessThan(SHAPE_MIN_PX);
    const a: Point = { x: 500, y: 400 };
    for (const tool of STAMP_TOOLS) {
      const s = initialVoiceDrawState();
      expect(placeOnCanvas(s, preview(tool, a), { x: a.x + STAMP_MIN_PX, y: a.y }, SHAPE_MIN_PX).state.operations, tool).toHaveLength(1);
      expect(placeOnCanvas(s, preview(tool, a), { x: a.x + STAMP_MIN_PX - 0.001, y: a.y }, SHAPE_MIN_PX).state.operations, tool).toHaveLength(0);
    }
  });

  it('property: in the band STAMP_MIN_PX..SHAPE_MIN_PX a stamp commits but Line and Circle do not (they keep SHAPE_MIN_PX)', () => {
    fc.assert(fc.property(inkArb, stampIdArb, pointArb, bandOffset, (s, tool, a, o) => {
      const b = plus(a, o);
      expect(placeOnCanvas(s, preview(tool, a), b, SHAPE_MIN_PX).state.operations, tool).toHaveLength(1);
      for (const t of ['Line', 'Circle'] as const) {
        const phase = preview(t, a);
        const r = placeOnCanvas(s, phase, b, SHAPE_MIN_PX);
        expect(r.state.operations, t).toHaveLength(0);
        expect(r.nextPhase, t).toBe(phase);
      }
    }), FC);
  });

  it('Line and Circle keep the SHAPE_MIN_PX boundary: exactly SHAPE_MIN_PX commits, just below does not', () => {
    const a: Point = { x: 500, y: 400 };
    for (const tool of ['Line', 'Circle'] as const) {
      const s = initialVoiceDrawState();
      expect(placeOnCanvas(s, preview(tool, a), { x: a.x + SHAPE_MIN_PX, y: a.y }, SHAPE_MIN_PX).state.operations, tool).toHaveLength(1);
      expect(placeOnCanvas(s, preview(tool, a), { x: a.x + SHAPE_MIN_PX - 0.001, y: a.y }, SHAPE_MIN_PX).state.operations, tool).toHaveLength(0);
    }
  });

  it('stroke width and colour are the current ink and do not depend on the shape size', () => {
    fc.assert(fc.property(inkArb, stampIdArb, pointArb, farOffset, fc.double({ min: 1.5, max: 6, noNaN: true }), (s, tool, a, o, k) => {
      const small = placeOnCanvas(s, preview(tool, a), plus(a, o), SHAPE_MIN_PX).state.operations[0]!;
      const big = placeOnCanvas(s, preview(tool, a), plus(a, { x: o.x * k, y: o.y * k }), SHAPE_MIN_PX).state.operations[0]!;
      expect(big.widthPx).toBe(small.widthPx);
      expect(big.colour).toBe(small.colour);
    }), FC);
  });

  it('the preview is a pure function of A and the cursor and equals what a commit at that cursor stores', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, (tool, a, o) => {
      const cursor = plus(a, o);
      const pv = previewGeometry(preview(tool, a), cursor);
      expect(pv).not.toBeNull();
      const op = placeOnCanvas(initialVoiceDrawState(), preview(tool, a), cursor, SHAPE_MIN_PX).state.operations[0]!;
      expect(pv!.tool).toBe(tool);
      expect(pv!.a).toEqual(op.a);
      expect(pv!.b.x).toBeCloseTo(op.b.x, 9);
      expect(pv!.b.y).toBeCloseTo(op.b.y, 9);
    }), FC);
    expect(previewGeometry(armed('Heart'), { x: 5, y: 5 })).toBeNull();
    expect(previewGeometry(MOVE_PHASE, { x: 5, y: 5 })).toBeNull();
  });

  it('draw-level flow: arm, A, B commits one Operation and returns to Move; Hủy at Preview keeps the armed stamp', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, (tool, a, o) => {
      let d = selectTool(initialDrawState(), tool);
      expect(d.phase).toEqual({ kind: 'Armed', tool });
      d = placeDraw(d, a, SHAPE_MIN_PX);
      expect(d.phase).toEqual({ kind: 'Preview', tool, a });
      expect(discardPreview(d).phase).toEqual({ kind: 'Armed', tool });
      d = placeDraw(d, plus(a, o), SHAPE_MIN_PX);
      expect(d.phase).toEqual(MOVE_PHASE);
      expect(d.ink.operations).toHaveLength(1);
    }), FC);
  });

  it('undo removes exactly the stamp that was committed (one Operation = one undo step)', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, (tool, a, o) => {
      const base = initialDrawState();
      const placed = placeDraw(placeDraw(selectTool(base, tool), a, SHAPE_MIN_PX), plus(a, o), SHAPE_MIN_PX);
      expect(placed.ink.operations).toHaveLength(1);
      expect(undo(placed.ink).operations).toEqual([]);
      expect(undoDraw(placed).ink.operations).toEqual([]);
    }), FC);
  });
});

// ---- curve (pure) -----------------------------------------------------------------------------------------

describe('curve: start, end, then the bend (DECISION-shapes "Curve")', () => {
  it('property: start (A) -> end (B) -> control commits ONE Operation holding exactly the three points', () => {
    fc.assert(fc.property(inkArb, pointArb, farOffset, pointArb, (s, a, o, control) => {
      const b = plus(a, o);
      const r1 = placeOnCanvas(s, armed('Curve'), a, SHAPE_MIN_PX);
      expect(r1.nextPhase).toEqual({ kind: 'Preview', tool: 'Curve', a });
      expect(r1.state.operations).toHaveLength(0);
      const r2 = placeOnCanvas(r1.state, r1.nextPhase, b, SHAPE_MIN_PX);
      expect(r2.state.operations).toHaveLength(0); // the second click only fixes the end
      expect(r2.nextPhase).toEqual({ kind: 'Preview', tool: 'Curve', a, b });
      const r3 = placeOnCanvas(r2.state, r2.nextPhase, control, SHAPE_MIN_PX);
      expect(r3.nextPhase).toBe(MOVE_PHASE);
      expect(r3.state.operations).toHaveLength(1);
      expect(r3.state.operations[0]).toEqual({ tool: 'Curve', a, b, control, colour: s.colour, widthPx: s.widthPx });
    }), FC);
  });

  it('an end point closer than SHAPE_MIN_PX to the start does not set B', () => {
    fc.assert(fc.property(pointArb, nearOffset, (a, o) => {
      const phase = preview('Curve', a);
      const r = placeOnCanvas(initialVoiceDrawState(), phase, plus(a, o), SHAPE_MIN_PX);
      expect(r.nextPhase).toBe(phase);
      expect(r.state.operations).toHaveLength(0);
    }), FC);
  });

  it('the bend may be anywhere, even on the start point (no minimum distance for the control)', () => {
    const a: Point = { x: 500, y: 400 };
    const b: Point = { x: 700, y: 400 };
    const r = placeOnCanvas(initialVoiceDrawState(), preview('Curve', a, b), a, SHAPE_MIN_PX);
    expect(r.state.operations).toHaveLength(1);
    expect(r.state.operations[0]!.control).toEqual(a);
  });

  it('Hủy at each step drops the curve and commits nothing (draw level: Armed, Preview A, Preview A+B)', () => {
    fc.assert(fc.property(pointArb, farOffset, (a, o) => {
      const steps: Phase[] = [armed('Curve'), preview('Curve', a), preview('Curve', a, plus(a, o))];
      for (const phase of steps) {
        const d = { ink: initialVoiceDrawState(), phase };
        // The session cancels with phase Move (clear-draft); the draw model offers discardPreview for the Preview steps.
        const dropped = phase.kind === 'Preview' ? discardPreview(d) : d;
        expect(dropped.ink.operations).toHaveLength(0);
      }
    }), FC);
  });

  it('the preview follows the cursor: before B the second point, after B the bend (control = cursor)', () => {
    fc.assert(fc.property(pointArb, farOffset, pointArb, (a, o, cursor) => {
      const first = previewGeometry(preview('Curve', a), cursor)!;
      expect(first.tool).toBe('Curve');
      expect(first.b).toEqual(cursor);
      expect(first.control).toBeUndefined();
      const b = plus(a, o);
      const second = previewGeometry(preview('Curve', a, b), cursor)!;
      expect(second.a).toEqual(a);
      expect(second.b).toEqual(b);
      expect(second.control).toEqual(cursor);
    }), FC);
  });

  it('operationBounds of a curve covers its three points', () => {
    fc.assert(fc.property(pointArb, pointArb, pointArb, (a, b, control) => {
      const box = operationBounds({ tool: 'Curve', a, b, control, colour: INK_COLOURS[0]!.value, widthPx: 3 });
      for (const p of [a, b, control]) {
        expect(p.x).toBeGreaterThanOrEqual(box.x - EPS);
        expect(p.x).toBeLessThanOrEqual(box.x + box.width + EPS);
        expect(p.y).toBeGreaterThanOrEqual(box.y - EPS);
        expect(p.y).toBeLessThanOrEqual(box.y + box.height + EPS);
      }
    }), FC);
  });
});

// ---- rendering --------------------------------------------------------------------------------------------

describe('render: stamps and curve on the Canvas2DLike double', () => {
  const opOf = (tool: Tool, a: Point, o: Point, widthPx: number): Operation =>
    ({ tool, a, b: plus(a, o), colour: '#16A34A', widthPx });

  it('property: every stamp draws without throwing, as one stroke() with the Operation style', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, widthArb, (tool, a, o, w) => {
      const g = recorder();
      expect(() => renderOperations(g, { operations: [opOf(tool, a, o, w)] }, 1366, 768, 1)).not.toThrow();
      expect(g.strokes).toHaveLength(1);
      expect(g.strokes[0]!.strokeStyle).toBe('#16A34A');
      expect(g.strokes[0]!.lineWidth).toBe(w);
      expect(pathPoints(g.strokes[0]!.path).length).toBeGreaterThan(2);
    }), FC);
  });

  it('property: lineWidth does not change with the size of the shape (width never scales)', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, widthArb, fc.double({ min: 1.2, max: 8, noNaN: true }), (tool, a, o, w, k) => {
      const small = recorder(); const big = recorder();
      renderOperations(small, { operations: [opOf(tool, a, o, w)] }, 1366, 768);
      renderOperations(big, { operations: [opOf(tool, a, { x: o.x * k, y: o.y * k }, w)] }, 1366, 768);
      expect(small.strokes[0]!.lineWidth).toBe(w);
      expect(big.strokes[0]!.lineWidth).toBe(w);
      expect(big.strokes[0]!.path.length).toBe(small.strokes[0]!.path.length); // same sampling, only coordinates scale
    }), FC);
  });

  it('property: the drawn outline lies inside the stamp box (outline points scale with the box, nothing else)', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, (tool, a, o) => {
      const op = opOf(tool, a, o, 3);
      const box = stampBounds(tool, op.a, op.b);
      const g = recorder();
      renderOperations(g, { operations: [op] }, 1366, 768);
      for (const q of pathPoints(g.strokes[0]!.path)) {
        expect(q.x).toBeGreaterThanOrEqual(box.x - 1e-4);
        expect(q.x).toBeLessThanOrEqual(box.x + box.width + 1e-4);
        expect(q.y).toBeGreaterThanOrEqual(box.y - 1e-4);
        expect(q.y).toBeLessThanOrEqual(box.y + box.height + 1e-4);
      }
    }), FC);
  });

  it('a curve renders from A to B, inside the hull of A, B and the control, with the Operation width', () => {
    fc.assert(fc.property(pointArb, farOffset, pointArb, widthArb, (a, o, control, w) => {
      const b = plus(a, o);
      const g = recorder();
      renderOperations(g, { operations: [{ tool: 'Curve', a, b, control, colour: '#2563EB', widthPx: w }] }, 1366, 768);
      expect(g.strokes).toHaveLength(1);
      expect(g.strokes[0]!.lineWidth).toBe(w);
      const pts = pathPoints(g.strokes[0]!.path);
      expect(pts[0]).toEqual(a);
      expect(pts.at(-1)!.x).toBeCloseTo(b.x, 6);
      expect(pts.at(-1)!.y).toBeCloseTo(b.y, 6);
      const xs = [a.x, b.x, control.x]; const ys = [a.y, b.y, control.y];
      for (const q of pts) {
        expect(q.x).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-6);
        expect(q.x).toBeLessThanOrEqual(Math.max(...xs) + 1e-6);
        expect(q.y).toBeGreaterThanOrEqual(Math.min(...ys) - 1e-6);
        expect(q.y).toBeLessThanOrEqual(Math.max(...ys) + 1e-6);
      }
    }), FC);
  });

  it('a curve without a control (a legacy Operation) still renders without throwing', () => {
    const g = recorder();
    expect(() => renderOperations(g, { operations: [{ tool: 'Curve', a: { x: 10, y: 10 }, b: { x: 200, y: 90 }, colour: '#1B1B1F', widthPx: 3 }] }, 400, 300)).not.toThrow();
    expect(g.strokes).toHaveLength(1);
  });

  it('property: the live preview of a stamp and a curve renders dashed with the ink width, no throw', () => {
    fc.assert(fc.property(stampIdArb, pointArb, farOffset, widthArb, (tool, a, o, w) => {
      const g = recorder();
      const style = { colour: '#DC2626', widthPx: w };
      const shape = previewGeometry(preview(tool, a), plus(a, o));
      expect(() => renderPreview(g, shape, style, 1366, 768)).not.toThrow();
      expect(g.strokes).toHaveLength(1);
      expect(g.strokes[0]!.lineWidth).toBe(w);
      expect(g.strokes[0]!.dash.length).toBeGreaterThan(0);
      const curve = previewGeometry(preview('Curve', a, plus(a, o)), a);
      const g2 = recorder();
      expect(() => renderPreview(g2, curve, style, 1366, 768)).not.toThrow();
      expect(g2.strokes).toHaveLength(1);
      expect(g2.strokes[0]!.lineWidth).toBe(w);
    }), FC);
  });

  it('thumbnails draw every shape tool at any cell size without throwing, with a constant 2 px stroke', () => {
    fc.assert(fc.property(fc.constantFrom(...SHAPE_TOOLS), fc.integer({ min: 130, max: 260 }), fc.integer({ min: 100, max: 200 }),
      (tool, w, h) => {
        const g = recorder();
        expect(() => renderThumbnail(g, tool, w, h, 1)).not.toThrow();
        expect(g.strokes).toHaveLength(1);
        expect(g.strokes[0]!.lineWidth).toBe(2);
        for (const q of pathPoints(g.strokes[0]!.path)) {
          expect(Number.isFinite(q.x) && Number.isFinite(q.y)).toBe(true);
        }
      }), FC);
  });

  it('a stamp thumbnail stays inside the cell (4 px margin)', () => {
    for (const stamp of STAMPS) {
      const g = recorder();
      renderThumbnail(g, stamp.id, 180, 112, 1);
      for (const q of pathPoints(g.strokes[0]!.path)) {
        expect(q.x, stamp.id).toBeGreaterThanOrEqual(-EPS);
        expect(q.x, stamp.id).toBeLessThanOrEqual(180 + EPS);
        expect(q.y, stamp.id).toBeGreaterThanOrEqual(-EPS);
        expect(q.y, stamp.id).toBeLessThanOrEqual(112 + EPS);
      }
    }
  });
});

// ---- session: committing through the real reducer, undo/redo, Hủy on the curve -------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs; skipTo(to: number): void }
function live(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  const r: Rig = { s, fx, now: () => ms((t += 10)), skipTo: (to) => { t = Math.max(t, to); } };
  s.dispatch({ type: 'native-action', tMs: r.now(), action: { kind: 'start' } });
  const start = fx.findLast((e): e is Extract<AppEffect, { type: 'start-media' }> => e.type === 'start-media');
  if (start === undefined) throw new Error('no start-media effect');
  const tag: Tag = start.tag;
  s.dispatch({ type: 'media-result', tMs: r.now(), tag, result: { ok: true, value: 'started' } });
  // The Curve pen-down countdown commits only while the face is tracked, so the fixture reports availability live.
  s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: s.state().generation, context: s.state().context, request: 0 } });
  return r;
}
/** Curve's first point waits PEN_DOWN_DELAY_MS: advance the clock to the due time and fire the timer, as the shell clock does. */
function settlePenDown(r: Rig): void {
  const m = r.s.state();
  const tag = m.pending.penDown;
  if (m.penDown == null || tag === undefined) return;
  r.skipTo(m.penDown.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: m.penDown.dueMs });
}
const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: r.now(), action }); };
const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const clickAt = (r: Rig, p: Point): void => act(r, { kind: 'place', position: p });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const localOf = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });

describe('session: a stamp is one Operation, one undo step (R9.8)', () => {
  it('each stamp: arm, click A, click B commits one op sized from B; undo removes it; redo restores the same op', () => {
    for (const stamp of STAMPS) {
      const r = live();
      act(r, { kind: 'select-tool', tool: stamp.id });
      const a = inCanvas(r, 300, 250);
      const b = inCanvas(r, 380, 330); // dx = dy = 80
      clickAt(r, a);
      expect(r.s.state().draw.phase, stamp.id).toEqual({ kind: 'Preview', tool: stamp.id, a: localOf(r, a) });
      clickAt(r, b);
      expect(opsOf(r), stamp.id).toHaveLength(1);
      const op = opsOf(r)[0]!;
      expect(op.tool).toBe(stamp.id);
      expect(op.a).toEqual(localOf(r, a));
      const box = stampBounds(stamp.id, op.a, op.b);
      expect(box.height / 2).toBeCloseTo(80, 6);
      expect(box.width / 2).toBeCloseTo(stamp.aspect === 'free' ? 80 : 80 * stamp.ratio, 6);
      expect(r.s.state().draw.phase.kind).toBe('Move');

      act(r, { kind: 'undo' });
      expect(opsOf(r), `${stamp.id} undo`).toHaveLength(0);
      act(r, { kind: 'redo' });
      expect(opsOf(r), `${stamp.id} redo`).toEqual([op]);
    }
  });

  it('B closer than STAMP_MIN_PX to A commits nothing and keeps the preview', () => {
    for (const tool of ['Star', 'Triangle'] as const) {
      const r = live();
      act(r, { kind: 'select-tool', tool });
      const a = inCanvas(r, 300, 250);
      clickAt(r, a);
      clickAt(r, { x: a.x + 6, y: a.y + 6 }); // distance 8.5 < 10
      expect(opsOf(r), tool).toHaveLength(0);
      expect(r.s.state().draw.phase, tool).toEqual({ kind: 'Preview', tool, a: localOf(r, a) });
    }
  });

  it('a small stamp (B 12 px and 28 px from A, both under SHAPE_MIN_PX) commits through the session (owner: a small triangle was never drawn)', () => {
    for (const d of [STAMP_MIN_PX + 2, 20]) {
      for (const tool of ['Triangle', 'Star'] as const) {
        const r = live();
        act(r, { kind: 'select-tool', tool });
        const a = inCanvas(r, 300, 250);
        clickAt(r, a);
        clickAt(r, { x: a.x + d, y: a.y });
        expect(opsOf(r), `${tool} ${d}`).toHaveLength(1);
        expect(opsOf(r)[0]!.tool).toBe(tool);
        expect(r.s.state().draw.phase.kind).toBe('Move');
      }
    }
  });

  it('Line and Circle still need SHAPE_MIN_PX in the session: B 28 px from A commits nothing and keeps the preview', () => {
    for (const tool of ['Line', 'Circle'] as const) {
      const r = live();
      act(r, { kind: 'select-tool', tool });
      const a = inCanvas(r, 300, 250);
      clickAt(r, a);
      clickAt(r, { x: a.x + 20, y: a.y + 20 }); // distance 28.3 < 40
      expect(opsOf(r), tool).toHaveLength(0);
      expect(r.s.state().draw.phase.kind, tool).toBe('Preview');
    }
  });

  it('two stamps undo one at a time, newest first', () => {
    const r = live();
    for (const [tool, dx] of [['Heart', 200], ['Cloud', 600]] as const) {
      act(r, { kind: 'select-tool', tool });
      const a = inCanvas(r, dx, 250);
      clickAt(r, a);
      clickAt(r, { x: a.x + 60, y: a.y + 10 });
    }
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Heart', 'Cloud']);
    act(r, { kind: 'undo' });
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Heart']);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
  });
});

describe('session: curve start -> end -> control; Hủy at each step drops it', () => {
  it('three clicks commit one Operation with the three points (local canvas coordinates)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    const a = inCanvas(r, 200, 300); const b = inCanvas(r, 520, 300); const c = inCanvas(r, 360, 120);
    clickAt(r, a);
    expect(opsOf(r)).toHaveLength(0);
    settlePenDown(r); // first point: pen-down countdown, then Preview Curve at the cursor
    expect(r.s.state().draw.phase).toEqual({ kind: 'Preview', tool: 'Curve', a: localOf(r, a) });
    clickAt(r, b);
    expect(opsOf(r)).toHaveLength(0);
    const ph = r.s.state().draw.phase;
    expect(ph).toEqual({ kind: 'Preview', tool: 'Curve', a: localOf(r, a), b: localOf(r, b) });
    clickAt(r, c);
    expect(opsOf(r)).toHaveLength(1);
    const op = opsOf(r)[0]!;
    expect(op.tool).toBe('Curve');
    expect(op.a).toEqual(localOf(r, a));
    expect(op.b).toEqual(localOf(r, b));
    expect(op.control).toEqual(localOf(r, c));
    expect(r.s.state().draw.phase.kind).toBe('Move');
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([op]);
  });

  for (const step of [0, 1, 2] as const) {
    const label = ['armed', 'after start', 'after end'][step]!;
    it(`Hủy (cancel) ${label} drops the curve; the next click commits nothing`, () => {
      const r = live();
      act(r, { kind: 'select-tool', tool: 'Curve' });
      const a = inCanvas(r, 200, 300); const b = inCanvas(r, 520, 300);
      if (step >= 1) { clickAt(r, a); settlePenDown(r); }
      if (step >= 2) clickAt(r, b);
      act(r, { kind: 'cancel' });
      expect(r.s.state().draw.phase).toEqual({ kind: 'Move' });
      expect(opsOf(r)).toHaveLength(0);
      clickAt(r, inCanvas(r, 360, 120)); // Move: a click on the empty canvas does nothing
      expect(opsOf(r)).toHaveLength(0);
      expect(r.s.state().draw.phase.kind).toBe('Move');
    });
  }
});

describe('session: Curve pen-down countdown on the FIRST point (owner 2026-12-04)', () => {
  const pdOf = (r: Rig) => r.s.state().penDown;
  /** A stage point that is not on the canvas (hit-tests to a control or to nothing). */
  const offCanvas = (r: Rig): Point => {
    const c = canvasOf(r);
    const candidates: Point[] = [
      { x: c.x - 5, y: c.y + 10 }, { x: c.x + c.width + 5, y: c.y + 10 },
      { x: c.x + 10, y: c.y - 5 }, { x: c.x + 10, y: c.y + c.height + 5 },
    ];
    const p = candidates.find((q) => q.x >= 0 && q.y >= 0 && q.x <= STAGE.width && q.y <= STAGE.height);
    if (p === undefined) throw new Error('no off-canvas stage point');
    return p;
  };

  it('the first canvas activation in Armed Curve starts penDown (tool Curve, due PEN_DOWN_DELAY_MS later) and schedules the timer; nothing is placed yet', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    const a = inCanvas(r, 200, 300);
    const before = r.fx.length;
    clickAt(r, a);
    const pd = pdOf(r);
    expect(pd).toBeDefined();
    expect(pd!.tool).toBe('Curve');
    expect(pd!.dueMs - pd!.startedMs).toBe(PEN_DOWN_DELAY_MS);
    expect(pd!.cursor).toEqual(localOf(r, a));
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Curve' });
    expect(opsOf(r)).toHaveLength(0);
    const timers = r.fx.slice(before).filter((e): e is Extract<AppEffect, { type: 'schedule-timer' }> => e.type === 'schedule-timer');
    expect(timers).toHaveLength(1);
    expect(timers[0]!.timer).toBe('pen-down');
    expect(timers[0]!.dueMs).toBe(pd!.dueMs);
  });

  it('when the timer fires the phase becomes Preview Curve with a at the last cursor position and the countdown is gone', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    clickAt(r, inCanvas(r, 200, 300));
    const moved = inCanvas(r, 240, 280);
    r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point: moved }); // cursor follows via 'stroke-point' before due
    expect(pdOf(r)!.cursor).toEqual(localOf(r, moved));
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Curve' }); // still counting down
    settlePenDown(r);
    expect(pdOf(r)).toBeUndefined();
    expect(r.s.state().draw.phase).toEqual({ kind: 'Preview', tool: 'Curve', a: localOf(r, moved) });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('a stroke-point that arrives at or after dueMs commits the preview with a at that point', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    clickAt(r, inCanvas(r, 200, 300));
    const due = pdOf(r)!.dueMs;
    const late = inCanvas(r, 260, 310);
    r.skipTo(due);
    r.s.dispatch({ type: 'stroke-point', tMs: due, point: late });
    expect(pdOf(r)).toBeUndefined();
    expect(r.s.state().draw.phase).toEqual({ kind: 'Preview', tool: 'Curve', a: localOf(r, late) });
  });

  it('a stroke-point just before dueMs only moves the cursor', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    clickAt(r, inCanvas(r, 200, 300));
    const due = pdOf(r)!.dueMs;
    r.s.dispatch({ type: 'stroke-point', tMs: ms(due - 1), point: inCanvas(r, 220, 300) });
    expect(pdOf(r)).toBeDefined();
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Curve' });
  });

  it('the cursor leaving the canvas during the countdown cancels it: the curve stays Armed and the timer places nothing', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    clickAt(r, inCanvas(r, 200, 300));
    const tag = r.s.state().pending.penDown!;
    const due = pdOf(r)!.dueMs;
    r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point: offCanvas(r) });
    expect(pdOf(r)).toBeUndefined();
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Curve' });
    r.skipTo(due);
    r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: due }); // the old timer is stale
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Curve' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('the 2nd and 3rd clicks are immediate: no countdown after the first point is placed', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    const a = inCanvas(r, 200, 300); const b = inCanvas(r, 520, 300); const c = inCanvas(r, 360, 120);
    clickAt(r, a);
    settlePenDown(r);
    clickAt(r, b);
    expect(pdOf(r)).toBeUndefined();
    expect(r.s.state().pending.penDown).toBeUndefined();
    expect(r.s.state().draw.phase).toEqual({ kind: 'Preview', tool: 'Curve', a: localOf(r, a), b: localOf(r, b) });
    clickAt(r, c);
    expect(pdOf(r)).toBeUndefined();
    expect(opsOf(r)).toHaveLength(1);
    expect(r.s.state().draw.phase.kind).toBe('Move');
  });

  it('Hủy (cancel) during the countdown drops the curve: the pending timer must not turn it into a Preview later', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    clickAt(r, inCanvas(r, 200, 300));
    act(r, { kind: 'cancel' });
    expect(r.s.state().draw.phase).toEqual({ kind: 'Move' });
    settlePenDown(r); // fires the timer if the countdown is still pending
    expect(r.s.state().draw.phase).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(0);
  });
});
