// Task 7.1 [test] - pure drawing model and renderer: place/preview/commit, Point A retention, Undo,
// style timing, drawing-layer contents and PNG encoding.
// Validates: R9.1, R9.3-R9.10 (Properties 20, 21, 22, 23).
// Spec source: design.md Properties 20-23 and the `placeOnCanvas` / `previewGeometry` / `selectStyle` / `undo`
// interface; tasks.md 6.1 and 7.1.
//
// Scope: pure functions in src/draw/{model,render}. Session routing (PLACE outside the canvas, stale tags,
// Undo through the CANCEL priority) is in session.test.ts; pixel equality of the decoded PNG is the Playwright
// spec 7.5 (png.spec.ts). Here the renderer runs against a recording 2D context and the encoder against fake
// canvases, so what is asserted is exactly what is drawn and which encoder call is made.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { VoiceDrawState } from '../../src/model/index.ts';
import {
  discardPreview, distance, placeDraw, placeOnCanvas, previewGeometry,
  selectDrawStyle, selectStyle, selectTool, undo, undoDraw,
} from '../../src/draw/model/operations.ts';
import {
  INK_COLOURS, INK_WIDTHS_PX, INK_WIDTH_NAMES, MOVE_PHASE, currentTool, initialDrawState, initialVoiceDrawState,
} from '../../src/draw/model/state.ts';
import type { Operation, Phase, Tool } from '../../src/draw/model/state.ts';
import { exportCanvasPng, renderOperations, renderPreview } from '../../src/draw/render/index.ts';
import type { Canvas2DLike } from '../../src/draw/render/index.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const { SHAPE_MIN_PX } = CONSTANTS.ui;

// ---- generators and helpers ------------------------------------------------------------------------

const coord = fc.double({ min: 0, max: 1300, noNaN: true, noDefaultInfinity: true });
const pointArb: fc.Arbitrary<Point> = fc.record({ x: coord, y: coord });
const toolArb: fc.Arbitrary<Tool> = fc.constantFrom<Tool>('Line', 'Circle');
const colourArb = fc.constantFrom(...INK_COLOURS.map((c) => c.value));
const widthArb = fc.constantFrom(...INK_WIDTHS_PX);
const opArb: fc.Arbitrary<Operation> = fc.record({
  tool: toolArb, a: pointArb, b: pointArb, colour: colourArb, widthPx: widthArb,
});
// v6: shape assist (snapping to existing anchors, angle/square snap) is on by default and would move B or refuse a
// commit; these properties are about the plain geometry (R9.x), so the generated states switch the assist off.
// assist.test.ts covers the snapping itself.
const stateArb: fc.Arbitrary<VoiceDrawState> = fc.record({
  shapeAssist: fc.constant(false),
  operations: fc.array(opArb, { maxLength: 8 }),
  colour: colourArb,
  widthPx: widthArb,
});
/** A string that is never one of the preset colours. */
const foreignColourArb = fc.string({ maxLength: 12 }).filter((s) => !INK_COLOURS.some((c) => c.value === s));
/** A number that is never one of the preset widths. */
const foreignWidthArb = fc.double({ min: -50, max: 50, noNaN: true }).filter((w) => !INK_WIDTHS_PX.includes(w));

const preview = (tool: Tool, a: Point): Phase => ({ kind: 'Preview', tool, a });
const armed = (tool: Tool): Phase => ({ kind: 'Armed', tool });
/** A blank canvas with the shape assist off (see stateArb). */
const blank = (): VoiceDrawState => ({ ...initialVoiceDrawState(), shapeAssist: false });
/** A point at exactly `d` px from `a` along +x, so the distance is exact in floating point. */
const at = (a: Point, d: number): Point => ({ x: a.x + d, y: a.y });

// ---- recording 2D context --------------------------------------------------------------------------

type Call = readonly [name: string, ...args: readonly unknown[]];
interface Recorder extends Canvas2DLike {
  readonly calls: Call[];
  /** Style and path captured at each `stroke()`. */
  readonly strokes: Array<{ strokeStyle: unknown; lineWidth: number; dash: readonly number[]; path: Call[] }>;
}

function recorder(): Recorder {
  const calls: Call[] = [];
  const strokes: Recorder['strokes'] = [];
  let path: Call[] = [];
  let dash: readonly number[] = [];
  const g: Recorder = {
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    calls,
    strokes,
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

// ---- Property 20: place, preview, commit (R9.1, R9.3-R9.5) ------------------------------------------

describe('Property 20: place, preview, commit', () => {
  it('R9.1: Voice Studio opens in Tool Move, Phase Move, blank canvas, first preset style', () => {
    const d = initialDrawState();
    expect(d.phase).toEqual({ kind: 'Move' });
    expect(currentTool(d.phase)).toBe('Move');
    expect(d.ink.operations).toEqual([]);
    expect(d.ink.colour).toBe(INK_COLOURS[0]!.value);
    expect(d.ink.widthPx).toBe(INK_WIDTHS_PX[0]!);
  });

  it('R9.1: Tool Move draws nothing on PLACE, for any state and point', () => {
    fc.assert(
      fc.property(stateArb, pointArb, (s, p) => {
        const r = placeOnCanvas(s, MOVE_PHASE, p, SHAPE_MIN_PX);
        expect(r.state).toBe(s);
        expect(r.nextPhase).toBe(MOVE_PHASE);
      }),
      RUNS,
    );
  });

  it('R9.3: PLACE on the canvas with an Armed tool sets A at the latched point and enters Preview', () => {
    fc.assert(
      fc.property(stateArb, toolArb, pointArb, (s, tool, p) => {
        const r = placeOnCanvas(s, armed(tool), p, SHAPE_MIN_PX);
        expect(r.nextPhase).toEqual({ kind: 'Preview', tool, a: p });
        expect(r.state.operations).toEqual(s.operations); // placing A commits nothing
      }),
      RUNS,
    );
  });

  it('R9.3: A is a copy of the placed point, not an alias of the caller\'s object', () => {
    const p: Point = { x: 10, y: 20 };
    const r = placeOnCanvas(blank(), armed('Line'), p, SHAPE_MIN_PX);
    expect(r.nextPhase.kind === 'Preview' && r.nextPhase.a).toEqual(p);
    expect(r.nextPhase.kind === 'Preview' && r.nextPhase.a).not.toBe(p);
  });

  it('R9.5: SHAPE_MIN_PX is the 40 px tunable of the spec (guards the boundary values below)', () => {
    expect(SHAPE_MIN_PX).toBe(40);
  });

  it('R9.5: A-B distance at SHAPE_MIN_PX - 1 changes nothing; at SHAPE_MIN_PX and + 1 commits exactly one Operation', () => {
    const a: Point = { x: 200, y: 200 };
    for (const tool of ['Line', 'Circle'] as const) {
      const ph = preview(tool, a);
      const s = blank();

      const below = placeOnCanvas(s, ph, at(a, SHAPE_MIN_PX - 1), SHAPE_MIN_PX);
      expect(below.state).toBe(s);
      expect(below.nextPhase).toBe(ph); // Preview and A stay

      for (const d of [SHAPE_MIN_PX, SHAPE_MIN_PX + 1]) {
        const r = placeOnCanvas(s, ph, at(a, d), SHAPE_MIN_PX);
        expect(r.state.operations).toHaveLength(1);
        expect(r.state.operations[0]).toEqual({
          tool, a, b: at(a, d), colour: s.colour, widthPx: s.widthPx,
        });
        expect(r.nextPhase).toEqual({ kind: 'Move' });
      }
    }
  });

  it('R9.5: the boundary holds on every axis and diagonal (distance is Euclidean, not per-axis)', () => {
    const a: Point = { x: 300, y: 300 };
    const m = SHAPE_MIN_PX;
    const d45 = (d: number): Point => ({ x: a.x + d / Math.SQRT2, y: a.y + d / Math.SQRT2 });
    const commits = (p: Point): boolean =>
      placeOnCanvas(blank(), preview('Line', a), p, m).state.operations.length === 1;
    expect(commits({ x: a.x, y: a.y - m })).toBe(true);
    expect(commits({ x: a.x - m, y: a.y })).toBe(true);
    expect(commits({ x: a.x, y: a.y + (m - 1) })).toBe(false);
    expect(commits(d45(m + 1))).toBe(true);
    expect(commits(d45(m - 1))).toBe(false);
    // 30 px on both axes is 42.4 px apart: over the minimum although each axis alone is under it.
    expect(commits({ x: a.x + 30, y: a.y + 30 })).toBe(true);
  });

  it('R9.5: for any A, B and tool a Preview PLACE commits one Operation iff distance >= SHAPE_MIN_PX', () => {
    fc.assert(
      fc.property(stateArb, toolArb, pointArb, pointArb, (s, tool, a, b) => {
        const ph = preview(tool, a);
        const r = placeOnCanvas(s, ph, b, SHAPE_MIN_PX);
        if (distance(a, b) >= SHAPE_MIN_PX) {
          expect(r.state.operations).toHaveLength(s.operations.length + 1);
          expect(r.state.operations.slice(0, -1)).toEqual(s.operations);
          expect(r.state.operations.at(-1)).toEqual({ tool, a, b, colour: s.colour, widthPx: s.widthPx });
          expect(r.nextPhase).toEqual({ kind: 'Move' });
        } else {
          expect(r.state).toBe(s);
          expect(r.nextPhase).toBe(ph);
        }
      }),
      RUNS,
    );
  });

  it('R9.5: negative control - an oracle using ">" instead of ">=" disagrees exactly at SHAPE_MIN_PX', () => {
    const a: Point = { x: 0, y: 0 };
    const real = placeOnCanvas(blank(), preview('Line', a), at(a, SHAPE_MIN_PX), SHAPE_MIN_PX).state.operations.length;
    const wrongOracle = distance(a, at(a, SHAPE_MIN_PX)) > SHAPE_MIN_PX ? 1 : 0;
    expect(real).toBe(1);
    expect(wrongOracle).not.toBe(real);
  });

  it('R9.5: a commit uses the tool the Phase carries unless a tool is passed explicitly', () => {
    const a: Point = { x: 0, y: 0 };
    const b = at(a, 100);
    expect(placeOnCanvas(blank(), preview('Circle', a), b, SHAPE_MIN_PX).state.operations[0]!.tool).toBe('Circle');
    expect(placeOnCanvas(blank(), preview('Circle', a), b, SHAPE_MIN_PX, 'Line').state.operations[0]!.tool).toBe('Line');
  });

  it('R9.4: previewGeometry is a pure function of A and the cursor', () => {
    fc.assert(
      fc.property(toolArb, pointArb, pointArb, (tool, a, c) => {
        const ph = preview(tool, a);
        // v6: the preview is the snapped result; with the assist off it is the raw cursor.
        const first = previewGeometry({ ink: blank(), phase: ph }, c);
        expect(first).toEqual({ tool, a, b: c });
        expect(previewGeometry({ ink: blank(), phase: ph }, c)).toEqual(first); // same inputs, same output
        // A bare Phase carries no ink, so it previews with the default (assist on, no operations): it must equal the
        // DrawState of a fresh ink. (IMPLEMENTATION? previewGeometry(Phase) cannot know the assist is off; callers
        // that need the toggle must pass the DrawState. Not a bug while the session always passes DrawState.)
        expect(previewGeometry(ph, c)).toEqual(previewGeometry({ ink: initialVoiceDrawState(), phase: ph }, c));
        expect(ph).toEqual(preview(tool, a)); // the Phase is not mutated
      }),
      RUNS,
    );
  });

  it('R9.4: previewGeometry is null outside Phase Preview and honours an explicit tool', () => {
    const c: Point = { x: 5, y: 5 };
    expect(previewGeometry(MOVE_PHASE, c)).toBeNull();
    expect(previewGeometry(armed('Line'), c)).toBeNull();
    expect(previewGeometry(preview('Line', { x: 0, y: 0 }), c, 'Circle')?.tool).toBe('Circle');
  });

  it('R9.4: the cursor in a preview is copied, so later cursor mutation cannot move the preview', () => {
    const c: Point = { x: 5, y: 5 };
    const shape = previewGeometry(preview('Line', { x: 0, y: 0 }), c);
    expect(shape?.b).not.toBe(c);
  });

  it('R9.3, R9.5: placeDraw walks Armed -> Preview -> committed Move and keeps unchanged states by identity', () => {
    const d0 = selectDrawStyle(selectTool(initialDrawState(), 'Line'), '#7C3AED', 8);
    expect(d0.phase).toEqual({ kind: 'Armed', tool: 'Line' });
    const a: Point = { x: 100, y: 100 };
    const d1 = placeDraw(d0, a, SHAPE_MIN_PX);
    expect(d1.phase).toEqual({ kind: 'Preview', tool: 'Line', a });
    const tooClose = placeDraw(d1, at(a, SHAPE_MIN_PX - 1), SHAPE_MIN_PX);
    expect(tooClose).toBe(d1);
    const d2 = placeDraw(d1, at(a, SHAPE_MIN_PX), SHAPE_MIN_PX);
    expect(d2.phase).toEqual({ kind: 'Move' });
    expect(d2.ink.operations).toEqual([{ tool: 'Line', a, b: at(a, SHAPE_MIN_PX), colour: '#7C3AED', widthPx: 8 }]);
    expect(placeDraw(d2, a, SHAPE_MIN_PX)).toBe(d2); // Move: nothing
  });
});

// ---- Property 21: Point A retention (R9.6, R9.7) ----------------------------------------------------

describe('Property 21: Point A retention', () => {
  it('R9.6: a colour or width selection in Preview keeps A, the tool and the Phase', () => {
    fc.assert(
      fc.property(stateArb, toolArb, pointArb, colourArb, widthArb, (ink, tool, a, colour, widthPx) => {
        const d = { ink, phase: preview(tool, a) };
        const after = selectDrawStyle(d, colour, widthPx);
        expect(after.phase).toEqual({ kind: 'Preview', tool, a });
        expect(after.ink.colour).toBe(colour);
        expect(after.ink.widthPx).toBe(widthPx);
        expect(after.ink.operations).toBe(ink.operations);
      }),
      RUNS,
    );
  });

  it('R9.6: a Tool selection in Preview clears A (Armed with the new tool, or Move)', () => {
    fc.assert(
      fc.property(stateArb, toolArb, pointArb, fc.constantFrom<Tool | 'Move'>('Line', 'Circle', 'Move'), (ink, tool, a, next) => {
        const after = selectTool({ ink, phase: preview(tool, a) }, next);
        expect(after.phase).toEqual(next === 'Move' ? { kind: 'Move' } : { kind: 'Armed', tool: next });
        expect(JSON.stringify(after.phase)).not.toContain('"a"');
        expect(after.ink).toBe(ink);
      }),
      RUNS,
    );
  });

  it('R9.6: after a Tool selection the next PLACE sets a fresh A and cannot commit the old one', () => {
    const oldA: Point = { x: 10, y: 10 };
    const d = selectTool({ ink: blank(), phase: preview('Line', oldA) }, 'Line');
    const near = at(oldA, SHAPE_MIN_PX + 100);
    const after = placeDraw(d, near, SHAPE_MIN_PX);
    expect(after.ink.operations).toHaveLength(0);
    expect(after.phase).toEqual({ kind: 'Preview', tool: 'Line', a: near });
  });

  it('R9.6: a style selection that changes nothing returns the same DrawState', () => {
    const d = { ink: blank(), phase: preview('Circle', { x: 1, y: 2 }) };
    expect(selectDrawStyle(d)).toBe(d);
    expect(selectDrawStyle(d, d.ink.colour, d.ink.widthPx)).toBe(d);
  });

  it('R9.7: a point that does not commit (B rejected) keeps A and the Preview, however many times it is tried', () => {
    // Session routing drops a cursor outside the canvas before it reaches the model (session.test.ts);
    // the model-level half of R9.7 is that a rejected B leaves A untouched.
    fc.assert(
      fc.property(toolArb, pointArb, fc.array(fc.double({ min: 0, max: SHAPE_MIN_PX - 0.001, noNaN: true }), { minLength: 1, maxLength: 5 }), (tool, a, ds) => {
        let d = { ink: blank(), phase: preview(tool, a) };
        const start = d;
        for (const dist of ds) d = placeDraw(d, at(a, dist), SHAPE_MIN_PX);
        expect(d).toBe(start);
        expect(d.phase).toEqual({ kind: 'Preview', tool, a });
      }),
      RUNS,
    );
  });

  it('R9.6: discardPreview drops A but keeps the armed tool and the ink; other Phases are unchanged', () => {
    const ink = blank();
    expect(discardPreview({ ink, phase: preview('Circle', { x: 3, y: 4 }) })).toEqual({ ink, phase: { kind: 'Armed', tool: 'Circle' } });
    const armedState = { ink, phase: armed('Line') };
    expect(discardPreview(armedState)).toBe(armedState);
    const moveState = { ink, phase: MOVE_PHASE };
    expect(discardPreview(moveState)).toBe(moveState);
  });
});

// ---- Property 22: Undo (R9.8) -----------------------------------------------------------------------

describe('Property 22: Undo', () => {
  it('R9.8: n Operations followed by n Undos leave a blank canvas', () => {
    fc.assert(
      fc.property(stateArb, (s) => {
        let cur = s;
        for (let i = 0; i < s.operations.length; i++) cur = undo(cur);
        expect(cur.operations).toEqual([]);
        expect(cur.colour).toBe(s.colour);
        expect(cur.widthPx).toBe(s.widthPx);
      }),
      RUNS,
    );
  });

  it('R9.8: Undo on a blank canvas is a no-op (same object)', () => {
    const s = blank();
    expect(undo(s)).toBe(s);
    const d = initialDrawState();
    expect(undoDraw(d)).toBe(d);
  });

  it('R9.8: one Undo removes exactly the latest Operation and nothing else', () => {
    fc.assert(
      fc.property(stateArb.filter((s) => s.operations.length > 0), (s) => {
        const after = undo(s);
        expect(after.operations).toEqual(s.operations.slice(0, -1));
        expect(after.operations).toHaveLength(s.operations.length - 1);
      }),
      RUNS,
    );
  });

  it('R9.8: Undo does not mutate its input', () => {
    fc.assert(
      fc.property(stateArb, (s) => {
        const snapshot = JSON.stringify(s);
        undo(s);
        expect(JSON.stringify(s)).toBe(snapshot);
      }),
      RUNS,
    );
  });

  it('R9.8: undoDraw keeps the Phase (a pending A survives an Undo of an earlier shape)', () => {
    fc.assert(
      fc.property(stateArb.filter((s) => s.operations.length > 0), toolArb, pointArb, (ink, tool, a) => {
        const d = { ink, phase: preview(tool, a) };
        const after = undoDraw(d);
        expect(after.phase).toBe(d.phase);
        expect(after.ink.operations).toHaveLength(ink.operations.length - 1);
      }),
      RUNS,
    );
  });

  it('R9.8: place two shapes, undo once, only the second is gone; undo again, blank', () => {
    const s0 = blank();
    const a: Point = { x: 50, y: 50 };
    const first = placeOnCanvas(s0, preview('Line', a), at(a, 60), SHAPE_MIN_PX).state;
    const second = placeOnCanvas(first, preview('Circle', a), at(a, 90), SHAPE_MIN_PX).state;
    expect(second.operations.map((o) => o.tool)).toEqual(['Line', 'Circle']);
    expect(undo(second).operations.map((o) => o.tool)).toEqual(['Line']);
    expect(undo(undo(second)).operations).toEqual([]);
  });
});

// ---- Property 23: style timing and PNG round trip (R9.9, R9.10) -------------------------------------

describe('Property 23: style timing', () => {
  it('R9.9 (debate v5): the presets are exactly eight colours and four widths [3, 8, 16, 32] px, each with a text name', () => {
    expect(INK_COLOURS).toHaveLength(8);
    expect(INK_COLOURS.map((c) => c.name)).toEqual([
      'Pumpkin', 'Violet', 'Green', 'Ink', 'Red', 'Blue', 'Yellow', 'Pink',
    ]);
    expect(new Set(INK_COLOURS.map((c) => c.value)).size).toBe(8);
    expect(INK_WIDTHS_PX).toEqual([3, 8, 16, 32]);
    expect(INK_WIDTH_NAMES).toEqual(['Thin', 'Medium', 'Thick', 'Extra thick']);
    expect(INK_WIDTH_NAMES).toHaveLength(INK_WIDTHS_PX.length);
  });

  it('R9.9: a colour or width outside the presets is ignored', () => {
    fc.assert(
      fc.property(stateArb, foreignColourArb, foreignWidthArb, (s, colour, widthPx) => {
        expect(selectStyle(s, colour, widthPx)).toBe(s);
        expect(selectStyle(s, colour)).toBe(s);
        expect(selectStyle(s, undefined, widthPx)).toBe(s);
      }),
      RUNS,
    );
  });

  it('R9.9: a valid half of a mixed selection is applied, the invalid half is ignored', () => {
    const s = blank();
    const r = selectStyle(s, INK_COLOURS[2]!.value, 99);
    expect(r.colour).toBe(INK_COLOURS[2]!.value);
    expect(r.widthPx).toBe(s.widthPx);
    const w = selectStyle(s, 'red', INK_WIDTHS_PX[1]!);
    expect(w.colour).toBe(s.colour);
    expect(w.widthPx).toBe(INK_WIDTHS_PX[1]!);
  });

  it('R9.9: for any commits interleaved with style selections each Operation keeps its commit-time style', () => {
    type Step =
      | { readonly kind: 'style'; readonly colour: string; readonly widthPx: number }
      | { readonly kind: 'commit'; readonly tool: Tool; readonly dx: number };
    const stepArb: fc.Arbitrary<Step> = fc.oneof(
      fc.record({ kind: fc.constant('style' as const), colour: colourArb, widthPx: widthArb }),
      fc.record({ kind: fc.constant('commit' as const), tool: toolArb, dx: fc.integer({ min: SHAPE_MIN_PX, max: 400 }) }),
    );
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 20 }), (steps) => {
        let s = blank();
        const expected: Array<Pick<Operation, 'colour' | 'widthPx'>> = [];
        const a: Point = { x: 100, y: 100 };
        for (const step of steps) {
          if (step.kind === 'style') {
            s = selectStyle(s, step.colour, step.widthPx);
          } else {
            expected.push({ colour: s.colour, widthPx: s.widthPx });
            s = placeOnCanvas(s, preview(step.tool, a), at(a, step.dx), SHAPE_MIN_PX).state;
          }
        }
        expect(s.operations.map((o) => ({ colour: o.colour, widthPx: o.widthPx }))).toEqual(expected);
      }),
      RUNS,
    );
  });

  it('R9.9: a style selection after a commit does not restyle the committed Operation', () => {
    const a: Point = { x: 0, y: 0 };
    const committed = placeOnCanvas(blank(), preview('Line', a), at(a, 80), SHAPE_MIN_PX).state;
    const before = committed.operations[0]!;
    const restyled = selectStyle(committed, INK_COLOURS[3]!.value, INK_WIDTHS_PX[1]!);
    expect(restyled.operations[0]).toBe(before);
    expect(restyled.operations[0]).toMatchObject({ colour: INK_COLOURS[0]!.value, widthPx: INK_WIDTHS_PX[0]! });
  });

  it('R9.9: negative control - a colour change before the commit is visible in the Operation', () => {
    const a: Point = { x: 0, y: 0 };
    const styled = selectStyle(blank(), INK_COLOURS[1]!.value, INK_WIDTHS_PX[1]!);
    const op = placeOnCanvas(styled, preview('Line', a), at(a, 80), SHAPE_MIN_PX).state.operations[0]!;
    expect(op.colour).toBe(INK_COLOURS[1]!.value);
    expect(op.widthPx).toBe(INK_WIDTHS_PX[1]!);
  });
});

describe('Property 23: drawing layer and PNG export', () => {
  it('R9.10: renderOperations clears the layer once, then strokes exactly the committed Operations in order with their own style', () => {
    fc.assert(
      fc.property(stateArb, fc.constantFrom(1, 2), (s, scale) => {
        const g = recorder();
        renderOperations(g, s, 800, 600, scale);
        expect(g.calls.filter((c) => c[0] === 'clearRect')).toEqual([['clearRect', 0, 0, 800, 600]]);
        expect(g.calls.find((c) => c[0] === 'scale')).toEqual(['scale', scale, scale]);
        expect(g.strokes).toHaveLength(s.operations.length);
        s.operations.forEach((op, i) => {
          const st = g.strokes[i]!;
          expect(st.strokeStyle).toBe(op.colour);
          expect(st.lineWidth).toBe(op.widthPx);
          expect(st.dash).toEqual([]); // committed shapes are solid; dashes are the preview's
        });
      }),
      RUNS,
    );
  });

  it('R9.10: a Line is drawn A to B and a Circle is centred on A with radius |AB|', () => {
    const a: Point = { x: 100, y: 120 };
    const line: Operation = { tool: 'Line', a, b: { x: 160, y: 200 }, colour: INK_COLOURS[0]!.value, widthPx: 3 };
    const circle: Operation = { tool: 'Circle', a, b: { x: 130, y: 160 }, colour: INK_COLOURS[1]!.value, widthPx: 8 };
    const g = recorder();
    renderOperations(g, { operations: [line, circle] }, 800, 600);
    expect(g.strokes[0]!.path).toEqual([['moveTo', 100, 120], ['lineTo', 160, 200]]);
    const r = distance(circle.a, circle.b);
    expect(r).toBe(50);
    expect(g.strokes[1]!.path).toEqual([['moveTo', 100 + r, 120], ['arc', 100, 120, r, 0, Math.PI * 2]]);
  });

  it('v3: a Square is drawn as a closed square of half side max(|dx|, |dy|) around A (B sets the size)', () => {
    const a: Point = { x: 100, y: 100 };
    const square: Operation = { tool: 'Square', a, b: { x: 130, y: 110 }, colour: INK_COLOURS[0]!.value, widthPx: 3 };
    const g = recorder();
    renderOperations(g, { operations: [square] }, 800, 600);
    expect(g.strokes).toHaveLength(1);
    expect(g.strokes[0]!.path).toEqual([
      ['moveTo', 70, 70], ['lineTo', 130, 70], ['lineTo', 130, 130], ['lineTo', 70, 130], ['lineTo', 70, 70],
    ]);
  });

  it('R9.10: the drawing layer holds committed Operations only: no dash, no preview geometry, no extra stroke', () => {
    const g = recorder();
    renderOperations(g, blank(), 800, 600);
    expect(g.strokes).toEqual([]);
    expect(g.calls.some((c) => c[0] === 'setLineDash' && c.length > 1)).toBe(false);
  });

  it('R9.10: re-rendering after Undo draws one fewer Operation (the layer the PNG encodes follows the model)', () => {
    const a: Point = { x: 20, y: 20 };
    const one = placeOnCanvas(blank(), preview('Line', a), at(a, 100), SHAPE_MIN_PX).state;
    const two = placeOnCanvas(one, preview('Circle', a), at(a, 100), SHAPE_MIN_PX).state;
    const count = (s: VoiceDrawState): number => {
      const g = recorder();
      renderOperations(g, s, 800, 600);
      return g.strokes.length;
    };
    expect([count(two), count(undo(two)), count(undo(undo(two)))]).toEqual([2, 1, 0]);
  });

  it('R9.4, R9.10: the preview is drawn dashed on its own layer, in the current style, and null clears it', () => {
    const g = recorder();
    renderPreview(g, { tool: 'Line', a: { x: 1, y: 2 }, b: { x: 30, y: 40 } }, { colour: INK_COLOURS[2]!.value, widthPx: 8 }, 800, 600);
    expect(g.strokes).toHaveLength(1);
    expect(g.strokes[0]).toMatchObject({ strokeStyle: INK_COLOURS[2]!.value, lineWidth: 8 });
    expect(g.strokes[0]!.dash.length).toBeGreaterThan(0);
    const cleared = recorder();
    renderPreview(cleared, null, blank(), 800, 600);
    expect(cleared.strokes).toEqual([]);
    expect(cleared.calls.filter((c) => c[0] === 'clearRect')).toHaveLength(1);
  });

  it('R9.10: negative control - the preview renderer on the drawing layer would leave a dashed stroke that renderOperations never produces', () => {
    const s: VoiceDrawState = { ...blank(), operations: [{ tool: 'Line', a: { x: 0, y: 0 }, b: { x: 90, y: 0 }, colour: INK_COLOURS[0]!.value, widthPx: 3 }] };
    const g = recorder();
    renderOperations(g, s, 400, 300);
    expect(g.strokes.every((st) => st.dash.length === 0)).toBe(true);
  });

  it('R9.10: exportCanvasPng asks a canvas for image/png and resolves with its Blob', async () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    let asked: string | undefined;
    const layer = { toBlob: (cb: (b: Blob | null) => void, type?: string) => { asked = type; cb(blob); } };
    await expect(exportCanvasPng(layer as unknown as HTMLCanvasElement)).resolves.toBe(blob);
    expect(asked).toBe('image/png');
  });

  it('R9.10: exportCanvasPng rejects when the encoder yields no Blob (so the session can show the failure)', async () => {
    const layer = { toBlob: (cb: (b: Blob | null) => void) => { cb(null); } };
    await expect(exportCanvasPng(layer as unknown as HTMLCanvasElement)).rejects.toThrow('png-encode-failed');
  });

  it('R9.10: exportCanvasPng prefers convertToBlob on an OffscreenCanvas', async () => {
    const blob = new Blob(['y'], { type: 'image/png' });
    let asked: { type?: string } | undefined;
    const layer = { convertToBlob: async (o?: { type?: string }) => { asked = o; return blob; } };
    await expect(exportCanvasPng(layer as unknown as OffscreenCanvas)).resolves.toBe(blob);
    expect(asked).toEqual({ type: 'image/png' });
  });
});
