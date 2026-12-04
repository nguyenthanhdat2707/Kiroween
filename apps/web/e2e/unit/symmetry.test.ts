// v7 [test] - "Vẽ đối xứng": pure mirror model, paired commit per tool, paired undo/redo with shape assist,
// Tẩy hình on one shape of a pair, default OFF, and the mirror axis never reaching the drawing layer.
// Validates: docs/build/v7/TASK-icon-symmetry.md Task B; REPORT-icon-symmetry.md "What Kiro Should Test" item 2;
// docs/INTERACTION-FROZEN.md rows "Back (Hủy / Hoàn tác)", "B. Tự chỉnh hình" (first undo restores the raw stroke) and
// "Colour / width / erasers" (Tẩy hình deletes the clicked shape).
// Spec source: the interface in REPORT-icon-symmetry.md (mirrorPoint, mirrorOperation, mirrorPreview, nextPairId,
// withPairId, commitWithSymmetry; `symmetry` on VoiceDrawState; `set-symmetry` UiAction). Mirror axis is the canvas
// centre, canvas-local x = canvas.width / 2 (session.ts `canvasAxisX`).
//
// Not covered here (needs a real 2D context): paintSymmetryAxis in `paintOverlay` and the "Cài đặt ▾" menu button; see
// docs/build/v7/REPORT-symmetry-tests.md for the Playwright follow-up.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, AppMode, DrawOperation, Tag, UiAction, VoiceDrawState } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';
import {
  commitWithSymmetry, mirrorOperation, mirrorPoint, mirrorPreview, nextPairId, withPairId,
} from '../../src/draw/model/symmetry.ts';
import { placeOnCanvas, topmostOperationAt, undo } from '../../src/draw/model/operations.ts';
import { initialDrawState, initialVoiceDrawState, INK_COLOURS, INK_WIDTHS_PX } from '../../src/draw/model/state.ts';
import type { Phase, Tool } from '../../src/draw/model/state.ts';
import { STAMPS, outlinePaths, stampBounds } from '../../src/draw/model/stamps.ts';
import { exportCanvasPng, renderOperations, renderPreview } from '../../src/draw/render/index.ts';
import type { Canvas2DLike } from '../../src/draw/render/index.ts';
import { CONTROL } from '../../src/layout/index.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;
const AXIS = 600; // canvas-local axis used by the pure tests

// ---- recording 2D context (same shape as draw.test.ts) ----------------------------------------------

type Call = readonly [name: string, ...args: readonly unknown[]];
interface Recorder extends Canvas2DLike {
  readonly calls: Call[];
  readonly strokes: Array<{ strokeStyle: unknown; lineWidth: number; dash: readonly number[]; composite: unknown; path: Call[] }>;
}

function recorder(): Recorder {
  const calls: Call[] = [];
  const strokes: Recorder['strokes'] = [];
  let path: Call[] = [];
  let dash: readonly number[] = [];
  const g: Recorder = {
    strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalCompositeOperation: 'source-over',
    calls, strokes,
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
      strokes.push({ strokeStyle: g.strokeStyle, lineWidth: g.lineWidth, dash, composite: g.globalCompositeOperation, path: [...path] });
    },
    setLineDash(s) { dash = [...s]; calls.push(['setLineDash', ...s]); },
  };
  return g;
}

/** Geometry of a recorded path as sorted, rounded "x,y" keys (arcs as centre + radius; the arc's start moveTo is dropped). */
function geometry(path: readonly Call[], mirrorAxis?: number): string[] {
  const keys: string[] = [];
  const r = (n: number): string => (Math.round(n * 1e6) / 1e6 + 0).toString();
  path.forEach((c, i) => {
    if (c[0] === 'moveTo' && path[i + 1]?.[0] === 'arc') return;
    const x = c[1] as number; const y = c[2] as number;
    const mx = mirrorAxis === undefined ? x : 2 * mirrorAxis - x;
    keys.push(c[0] === 'arc' ? `arc ${r(mx)},${r(y)} r=${r(c[3] as number)}` : `${r(mx)},${r(y)}`);
  });
  // Unique keys: a closed path repeats its first vertex, and a mirrored closed path may start at another vertex.
  return [...new Set(keys)].sort();
}

// ---- generators and helpers ------------------------------------------------------------------------

const int = (min: number, max: number) => fc.integer({ min, max });
const pointArb: fc.Arbitrary<Point> = fc.record({ x: int(0, 1300), y: int(0, 700) });
const colourArb = fc.constantFrom(...INK_COLOURS.map((c) => c.value));
const widthArb = fc.constantFrom(...INK_WIDTHS_PX);
const axisArb = fc.integer({ min: 100, max: 1200 }).map((n) => n / 2); // multiples of 0.5: 2 * axis is an exact integer
const STAMP_IDS = STAMPS.map((s) => s.id);
const TOOLS: readonly Tool[] = ['Line', 'Circle', 'Rect', 'Square', 'Free', 'ErasePen', 'Curve', ...STAMP_IDS];

const opArb: fc.Arbitrary<DrawOperation> = fc.record({
  tool: fc.constantFrom(...TOOLS),
  a: pointArb, b: pointArb,
  colour: colourArb, widthPx: widthArb,
}, { requiredKeys: ['tool', 'a', 'b', 'colour', 'widthPx'] }).chain((base) => fc.record({
  control: fc.option(pointArb, { nil: undefined }),
  points: fc.option(fc.array(pointArb, { minLength: 3, maxLength: 6 }), { nil: undefined }),
  vertices: fc.option(fc.array(pointArb, { minLength: 3, maxLength: 5 }), { nil: undefined }),
}).map((extra) => ({
  ...base,
  ...(extra.control ? { control: extra.control } : {}),
  ...(extra.points ? { points: extra.points } : {}),
  ...(extra.vertices ? { vertices: extra.vertices } : {}),
})));

const stampOp = (tool: Tool, a: Point, b: Point): DrawOperation => ({ tool, a, b, colour: '#FF0000', widthPx: 4 });

/** Build the ink state the pure tests commit into: symmetry on, shape assist off (plain geometry). */
const ink = (over: Partial<VoiceDrawState> = {}): VoiceDrawState =>
  ({ ...initialVoiceDrawState(), shapeAssist: false, symmetry: true, ...over });

/** Commit one operation of `tool` through the real placeOnCanvas transitions (A, then B; Curve also C; pens use a path). */
function commitTool(tool: Tool, s: VoiceDrawState, axisX: number | null = AXIS): VoiceDrawState {
  const axis = axisX ?? undefined;
  const A = { x: 100, y: 120 }; const B = { x: 260, y: 220 }; const C = { x: 180, y: 60 };
  const min = 4;
  if (tool === 'Free' || tool === 'ErasePen') {
    const pts = [A, { x: 140, y: 150 }, { x: 190, y: 140 }, { x: 240, y: 190 }];
    const phase: Phase = { kind: 'Preview', tool, a: A, points: pts };
    return placeOnCanvas(s, phase, B, min, undefined, axis).state;
  }
  let phase: Phase = { kind: 'Armed', tool };
  phase = placeOnCanvas(s, phase, A, min, undefined, axis).nextPhase;
  if (tool === 'Curve') {
    phase = placeOnCanvas(s, phase, B, min, undefined, axis).nextPhase;
    return placeOnCanvas(s, phase, C, min, undefined, axis).state;
  }
  return placeOnCanvas(s, phase, B, min, undefined, axis).state;
}

// ---- session harness (same pattern as v6Session.test.ts) ----------------------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs; skipTo(t: number): void }

function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)), skipTo: (to) => { t = Math.max(t, to); } };
}
/** v9 A: Pencil / eraser pen-down waits PEN_DOWN_DELAY_MS. Face found, then advance the clock to the due time and fire the timer, as the shell clock does. */
function settlePenDown(r: Rig): void {
  const m0 = r.s.state();
  const tag = m0.pending.penDown;
  if (m0.penDown == null || tag === undefined) return;
  if (m0.availability === 'waiting') {
    r.s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: m0.generation, context: m0.context, request: 0 } });
  }
  const pd = r.s.state().penDown!;
  r.skipTo(pd.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: pd.dueMs });
}

const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: r.now(), action }); settlePenDown(r); };
function mediaTag(r: Rig): Tag {
  for (let i = r.fx.length - 1; i >= 0; i--) {
    const e = r.fx[i]!;
    if (e.type === 'start-media') return e.tag;
  }
  throw new Error('no start-media effect');
}
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  return r;
}
const mode = (r: Rig): AppMode => r.s.state();
const canvasOf = (r: Rig) => mode(r).layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const opsOf = (r: Rig): readonly DrawOperation[] => mode(r).draw.ink.operations;
const axisOf = (r: Rig): number => canvasOf(r).width / 2;
const stroke = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };
const say = (r: Rig, text: string, at: Point | null): void => {
  const event: AppEvent = {
    type: 'spoken', tMs: r.now(),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() },
  };
  r.s.dispatch(event);
  settlePenDown(r);
};
function drawTwoPoint(r: Rig, tool: 'Line' | 'Circle' | 'Rect', a: Point, b: Point): void {
  act(r, { kind: 'select-tool', tool });
  act(r, { kind: 'place', position: inCanvas(r, a.x, a.y) });
  act(r, { kind: 'place', position: inCanvas(r, b.x, b.y) });
}
/** Pencil: a closed loop of radius `radius` around a canvas-local centre; the pen is lifted with 'lift-pen'. */
function drawLoop(r: Rig, centre: Point, radius: number): void {
  const pts: Point[] = [];
  for (let deg = 0; deg <= 360; deg += 5) {
    const t = deg * Math.PI / 180;
    pts.push(inCanvas(r, centre.x + radius * Math.cos(t), centre.y + radius * Math.sin(t)));
  }
  act(r, { kind: 'select-tool', tool: 'Free' });
  act(r, { kind: 'place', position: pts[0]! });
  for (const p of pts.slice(1)) stroke(r, p);
  act(r, { kind: 'lift-pen' });
}

// ---- 1. pure mirror functions -------------------------------------------------------------------------

describe('mirrorPoint', () => {
  // Validates: Task B "mirrored twin (x' = 2·axisX − x)"
  it('x\' = 2·axisX − x and y is unchanged (property)', () => {
    fc.assert(fc.property(pointArb, axisArb, (p, axis) => {
      const m = mirrorPoint(p, axis);
      expect(m.x).toBe(2 * axis - p.x);
      expect(m.y).toBe(p.y);
    }), FC);
  });

  it('is an involution on exact values (property)', () => {
    fc.assert(fc.property(pointArb, axisArb, (p, axis) => {
      expect(mirrorPoint(mirrorPoint(p, axis), axis)).toEqual(p);
    }), FC);
  });

  it('a point on the axis is a fixed point', () => {
    expect(mirrorPoint({ x: 600, y: 33 }, 600)).toEqual({ x: 600, y: 33 });
  });

  it('distance to the axis is preserved (property)', () => {
    fc.assert(fc.property(pointArb, axisArb, (p, axis) => {
      expect(Math.abs(mirrorPoint(p, axis).x - axis)).toBe(Math.abs(p.x - axis));
    }), FC);
  });
});

describe('mirrorOperation', () => {
  // Validates: Task B "involution, y unchanged, colour/width kept"
  it('is an involution for every tool (property)', () => {
    fc.assert(fc.property(opArb, axisArb, (op, axis) => {
      expect(mirrorOperation(mirrorOperation(op, axis), axis)).toEqual(op);
    }), FC);
  });

  it('keeps tool, colour and widthPx, and mirrors a, b, control, points and vertices with y unchanged (property)', () => {
    fc.assert(fc.property(opArb, axisArb, (op, axis) => {
      const m = mirrorOperation(op, axis);
      expect(m.tool).toBe(op.tool);
      expect(m.colour).toBe(op.colour);
      expect(m.widthPx).toBe(op.widthPx);
      expect(m.a).toEqual({ x: 2 * axis - op.a.x, y: op.a.y });
      expect(m.b).toEqual({ x: 2 * axis - op.b.x, y: op.b.y });
      if (op.control) expect(m.control).toEqual({ x: 2 * axis - op.control.x, y: op.control.y });
      else expect(m.control).toBeUndefined();
      expect(m.points).toEqual(op.points?.map((p) => ({ x: 2 * axis - p.x, y: p.y })));
      expect(m.vertices).toEqual(op.vertices?.map((p) => ({ x: 2 * axis - p.x, y: p.y })));
    }), FC);
  });

  it('does not mutate its input', () => {
    const op: DrawOperation = { tool: 'Free', a: { x: 1, y: 2 }, b: { x: 3, y: 4 }, points: [{ x: 1, y: 2 }, { x: 3, y: 4 }], colour: '#FF0000', widthPx: 4 };
    const copy = structuredClone(op);
    mirrorOperation(op, AXIS);
    expect(op).toEqual(copy);
  });

  it('a mirrored operation shares the original colour even for a non-preset colour string', () => {
    fc.assert(fc.property(fc.string({ minLength: 1 }), fc.integer({ min: 1, max: 40 }), (colour, widthPx) => {
      const m = mirrorOperation({ tool: 'Line', a: { x: 1, y: 1 }, b: { x: 9, y: 9 }, colour, widthPx }, AXIS);
      expect(m.colour).toBe(colour);
      expect(m.widthPx).toBe(widthPx);
    }), FC);
  });

  describe('flipX on stamps', () => {
    // Validates: Task B "flipX on asymmetric stamps"
    it.each(STAMP_IDS)('%s without vertices gets flipX: true, and mirroring twice clears it again', (id) => {
      const op = stampOp(id, { x: 200, y: 200 }, { x: 260, y: 240 });
      const m = mirrorOperation(op, AXIS);
      expect(m.flipX).toBe(true);
      expect(mirrorOperation(m, AXIS).flipX ?? false).toBe(false);
    });

    it('a stamp that already carries flipX loses it when mirrored (it is flipped back)', () => {
      const m = mirrorOperation({ ...stampOp('Arrow', { x: 200, y: 200 }, { x: 260, y: 240 }), flipX: true }, AXIS);
      expect(m.flipX ?? false).toBe(false);
    });

    it('a recognised polygon (stamp tool with vertices) mirrors its vertices and does not set flipX', () => {
      const verts = [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 150, y: 190 }, { x: 100, y: 100 }];
      const m = mirrorOperation({ ...stampOp('Triangle', { x: 150, y: 150 }, { x: 150, y: 190 }), vertices: verts }, AXIS);
      expect(m.flipX ?? false).toBe(false);
      expect(m.vertices).toEqual(verts.map((p) => ({ x: 2 * AXIS - p.x, y: p.y })));
    });

    it.each(['Line', 'Circle', 'Rect', 'Square', 'Free', 'ErasePen', 'Curve'] as const)('%s never gets flipX', (tool) => {
      const m = mirrorOperation({ tool, a: { x: 100, y: 100 }, b: { x: 200, y: 160 }, colour: '#FF0000', widthPx: 4 }, AXIS);
      expect(m.flipX).toBeUndefined();
    });
  });

  it('mirrors rawStroke recursively and keeps assistName and pairId', () => {
    const raw: DrawOperation = {
      tool: 'Free', a: { x: 10, y: 20 }, b: { x: 30, y: 40 }, points: [{ x: 10, y: 20 }, { x: 20, y: 30 }, { x: 30, y: 40 }],
      colour: '#FF0000', widthPx: 4, pairId: 3,
    };
    const op: DrawOperation = { tool: 'Line', a: raw.a, b: raw.b, colour: '#FF0000', widthPx: 4, rawStroke: raw, assistName: 'đường thẳng', pairId: 3 };
    const m = mirrorOperation(op, AXIS);
    expect(m.assistName).toBe('đường thẳng');
    expect(m.pairId).toBe(3);
    expect(m.rawStroke).toEqual(mirrorOperation(raw, AXIS));
    expect(m.rawStroke!.points!.map((p) => p.x)).toEqual([1190, 1180, 1170]);
    expect(m.rawStroke!.points!.map((p) => p.y)).toEqual([20, 30, 40]);
  });
});

describe('mirrorPreview', () => {
  // Validates: Task B "The live preview shows the mirror too"
  it('mirrors geometry like mirrorOperation, and is an involution (property)', () => {
    fc.assert(fc.property(opArb, axisArb, (op, axis) => {
      const { colour: _c, widthPx: _w, ...shape } = op;
      const m = mirrorPreview(shape, axis);
      const full = mirrorOperation(op, axis);
      const { colour: _c2, widthPx: _w2, ...expected } = full;
      expect(m).toEqual(expected);
      expect(mirrorPreview(m, axis)).toEqual(shape);
    }), FC);
  });

  it('a preview carries no colour or width (style comes from the ink)', () => {
    const m = mirrorPreview({ tool: 'Line', a: { x: 1, y: 1 }, b: { x: 2, y: 2 } }, AXIS);
    expect('colour' in m).toBe(false);
    expect('widthPx' in m).toBe(false);
  });
});

describe('nextPairId / withPairId', () => {
  it('nextPairId is 1 for a list without pairs and max + 1 otherwise (property)', () => {
    expect(nextPairId([])).toBe(1);
    expect(nextPairId([stampOp('Line', { x: 0, y: 0 }, { x: 9, y: 9 })])).toBe(1);
    fc.assert(fc.property(fc.array(int(1, 50), { minLength: 1, maxLength: 6 }), (ids) => {
      const ops = ids.map((pairId) => ({ ...stampOp('Line', { x: 0, y: 0 }, { x: 9, y: 9 }), pairId }));
      expect(nextPairId(ops)).toBe(Math.max(...ids) + 1);
    }), FC);
  });

  it('withPairId stamps the operation and its rawStroke', () => {
    const raw = stampOp('Free', { x: 0, y: 0 }, { x: 9, y: 9 });
    const op: DrawOperation = { ...stampOp('Line', { x: 0, y: 0 }, { x: 9, y: 9 }), rawStroke: raw };
    const w = withPairId(op, 7);
    expect(w.pairId).toBe(7);
    expect(w.rawStroke!.pairId).toBe(7);
    expect(op.pairId).toBeUndefined(); // input untouched
  });
});

describe('commitWithSymmetry', () => {
  const op = stampOp('Line', { x: 100, y: 100 }, { x: 200, y: 140 });

  it('OFF: appends exactly the operation, with no pairId', () => {
    expect(commitWithSymmetry([], op, false, AXIS)).toEqual([op]);
  });

  it('ON but no axis (undefined, NaN, ±Infinity): appends exactly the operation', () => {
    for (const axis of [undefined, Number.NaN, Infinity, -Infinity]) {
      expect(commitWithSymmetry([], op, true, axis)).toEqual([op]);
    }
  });

  it('ON: appends [primary, twin] with one shared pairId; the twin is the mirror of the primary (property)', () => {
    fc.assert(fc.property(opArb, axisArb, fc.array(opArb, { maxLength: 3 }), (o, axis, before) => {
      const out = commitWithSymmetry(before, o, true, axis);
      expect(out).toHaveLength(before.length + 2);
      expect(out.slice(0, before.length)).toEqual(before);
      const [primary, twin] = out.slice(before.length) as [DrawOperation, DrawOperation];
      expect(primary.pairId).toBe(nextPairId(before));
      expect(twin.pairId).toBe(primary.pairId);
      expect(twin).toEqual(mirrorOperation(primary, axis));
      expect(twin.colour).toBe(o.colour);
      expect(twin.widthPx).toBe(o.widthPx);
    }), FC);
  });

  it('successive pairs get different pairIds', () => {
    let ops: readonly DrawOperation[] = [];
    for (let i = 0; i < 4; i++) ops = commitWithSymmetry(ops, op, true, AXIS);
    expect(ops.map((o) => o.pairId)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it('an assisted operation carries the same pairId on its rawStroke and on the twin\'s rawStroke', () => {
    const raw: DrawOperation = { tool: 'Free', a: { x: 100, y: 100 }, b: { x: 200, y: 100 }, points: [{ x: 100, y: 100 }, { x: 150, y: 101 }, { x: 200, y: 100 }], colour: '#FF0000', widthPx: 4 };
    const assisted: DrawOperation = { tool: 'Line', a: raw.a, b: raw.b, colour: '#FF0000', widthPx: 4, rawStroke: raw, assistName: 'đường thẳng' };
    const [primary, twin] = commitWithSymmetry([], assisted, true, AXIS) as [DrawOperation, DrawOperation];
    expect(primary.rawStroke!.pairId).toBe(primary.pairId);
    expect(twin.rawStroke!.pairId).toBe(primary.pairId);
    expect(twin.rawStroke!.points![0]).toEqual({ x: 1100, y: 100 });
  });
});

// ---- 2. every tool commits a pair ------------------------------------------------------------------------

describe('every tool commits [primary, twin] with a shared pairId when symmetry is on', () => {
  // Validates: Task B "every committed operation from Pencil, Line, Circle, Rect/Square, preset shapes, and the eraser
  // pen gets a mirrored twin, same colour/width"
  it.each(TOOLS)('%s', (tool) => {
    const s = ink({ colour: '#7C3AED', widthPx: 8 });
    const out = commitTool(tool, s).operations;
    expect(out).toHaveLength(2);
    const [primary, twin] = out as [DrawOperation, DrawOperation];
    expect(primary.tool).toBe(tool);
    expect(twin.tool).toBe(tool);
    expect(primary.pairId).toBeDefined();
    expect(twin.pairId).toBe(primary.pairId);
    expect(twin.colour).toBe(primary.colour);
    expect(twin.widthPx).toBe(primary.widthPx);
    expect(twin).toEqual(mirrorOperation(primary, AXIS));
    expect(twin.a.y).toBe(primary.a.y);
    expect(twin.b.y).toBe(primary.b.y);
    expect(twin.a.x).toBe(2 * AXIS - primary.a.x);
    expect(twin.b.x).toBe(2 * AXIS - primary.b.x);
  });

  it('the eraser pen twin is also an eraser pen with the (minimum-clamped) width of the primary', () => {
    const out = commitTool('ErasePen', ink({ widthPx: 4 })).operations;
    expect(out.map((o) => o.tool)).toEqual(['ErasePen', 'ErasePen']);
    expect(out[0]!.widthPx).toBe(out[1]!.widthPx);
  });

  it('the stage tool\'s twin of an asymmetric stamp is flipX; symmetric tools are not', () => {
    const arrow = commitTool('Arrow', ink()).operations;
    expect(arrow[0]!.flipX).toBeUndefined();
    expect(arrow[1]!.flipX).toBe(true);
    const line = commitTool('Line', ink()).operations;
    expect(line[1]!.flipX).toBeUndefined();
  });

  it('property: a pair in a list that already holds pairs gets a fresh pairId and leaves earlier ones alone', () => {
    fc.assert(fc.property(fc.array(fc.constantFrom(...TOOLS), { minLength: 1, maxLength: 5 }), (tools) => {
      let s = ink();
      for (const t of tools) s = commitTool(t, s);
      const ids = s.operations.map((o) => o.pairId);
      expect(s.operations).toHaveLength(tools.length * 2);
      for (let i = 0; i < tools.length; i++) {
        expect(ids[2 * i]).toBe(i + 1);
        expect(ids[2 * i + 1]).toBe(i + 1);
      }
    }), { ...FC, numRuns: 30 });
  });

  it('OFF commits one operation with no pairId and no flipX, whatever the axis', () => {
    for (const tool of TOOLS) {
      const out = commitTool(tool, ink({ symmetry: false })).operations;
      expect(out).toHaveLength(1);
      expect(out[0]!.pairId).toBeUndefined();
      expect(out[0]!.flipX).toBeUndefined();
    }
  });

  it('an unset `symmetry` flag means OFF', () => {
    const { symmetry: _s, ...rest } = ink();
    for (const tool of ['Line', 'Free'] as const) expect(commitTool(tool, rest).operations).toHaveLength(1);
  });

  it('ON without an axis commits one operation', () => {
    expect(commitTool('Circle', ink(), null).operations).toHaveLength(1);
  });
});

// ---- 3. rendering: the twin is the geometric mirror, and the axis is not drawn --------------------------

describe('render: the twin is the mirror image of the primary', () => {
  // Validates: Task B "mirrored twin ... same colour/width"; flipX stamps render mirrored across their own box
  it.each(TOOLS)('%s: drawn path of the twin = mirror of the primary path (same style)', (tool) => {
    const ops = commitTool(tool, ink({ colour: '#C026D3', widthPx: 8 })).operations;
    const g = recorder();
    renderOperations(g, { operations: ops }, 1366, 600);
    expect(g.strokes).toHaveLength(2);
    const [p, t] = g.strokes as [Recorder['strokes'][number], Recorder['strokes'][number]];
    expect(t.strokeStyle).toBe(p.strokeStyle);
    expect(t.lineWidth).toBe(p.lineWidth);
    expect(t.composite).toBe(p.composite);
    const a = geometry(t.path);
    const b = geometry(p.path, AXIS);
    expect(a).toHaveLength(b.length);
    // Chaikin smoothing (pens) may differ in the last float digit, so compare numerically, not by string.
    const num = (k: string): number[] => k.replace('arc ', '').replace(' r=', ',').split(',').map(Number);
    for (let i = 0; i < a.length; i++) {
      const u = num(a[i]!); const v = num(b[i]!);
      u.forEach((n, j) => expect(n).toBeCloseTo(v[j]!, 4));
    }
  });

  it('flipX is honoured: an Arrow twin points the other way (tip x on the far side of the axis)', () => {
    const ops = commitTool('Arrow', ink()).operations;
    const g = recorder();
    renderOperations(g, { operations: ops }, 1366, 600);
    const tipX = (i: number): number => {
      const xs = g.strokes[i]!.path.map((c) => c[1] as number);
      return Math.max(...xs) === xs[3] ? Math.max(...xs) : Math.min(...xs);
    };
    // Arrow outline index 3 is the tip (1, .5): rightmost for the primary, leftmost for the flipped twin.
    expect(tipX(0)).toBe(Math.max(...g.strokes[0]!.path.map((c) => c[1] as number)));
    expect(tipX(1)).toBe(Math.min(...g.strokes[1]!.path.map((c) => c[1] as number)));
    expect(tipX(0)).toBeLessThan(AXIS);
    expect(tipX(1)).toBeGreaterThan(AXIS);
  });

  it('renderPreview draws both the shape and its mirror when given an array, and one when given a single shape', () => {
    const shape = { tool: 'Line' as const, a: { x: 100, y: 100 }, b: { x: 260, y: 180 } };
    const style = { colour: '#0EA5E9', widthPx: 8 };
    const both = recorder();
    renderPreview(both, [shape, mirrorPreview(shape, AXIS)], style, 1366, 600);
    expect(both.strokes).toHaveLength(2);
    expect(both.strokes.map((s) => s.strokeStyle)).toEqual([style.colour, style.colour]);
    expect(both.strokes.map((s) => s.lineWidth)).toEqual([8, 8]);
    expect(geometry(both.strokes[1]!.path)).toEqual(geometry(both.strokes[0]!.path, AXIS));
    const one = recorder();
    renderPreview(one, shape, style, 1366, 600);
    expect(one.strokes).toHaveLength(1);
    const none = recorder();
    renderPreview(none, null, style, 1366, 600);
    renderPreview(none, [], style, 1366, 600);
    expect(none.strokes).toHaveLength(0);
  });

  it('the live preview of a freehand stroke and an eraser pen also gets a mirror', () => {
    const pts = [{ x: 100, y: 100 }, { x: 140, y: 130 }, { x: 180, y: 110 }];
    const style = { colour: '#0EA5E9', widthPx: 4 };
    for (const tool of ['Free', 'ErasePen'] as const) {
      const shape = { tool, a: pts[0]!, b: pts[2]!, points: pts };
      const g = recorder();
      renderPreview(g, [shape, mirrorPreview(shape, AXIS)], style, 1366, 600);
      // Free: one stroke each; ErasePen: an outline stroke and a fill stroke each
      expect(g.strokes.length).toBe(tool === 'Free' ? 2 : 4);
    }
  });
});

describe('the mirror axis never reaches the drawing layer or the PNG', () => {
  // Validates: Task B "Draw the axis as a faint dashed line only while symmetry is on" (overlay only; not in the PNG)
  it('renderOperations draws nothing for an empty drawing even when symmetry is on', () => {
    const g = recorder();
    renderOperations(g, ink({ operations: [] }), 1366, 600);
    expect(g.strokes).toHaveLength(0);
    expect(g.calls.some((c) => c[0] === 'stroke')).toBe(false);
  });

  it('with symmetry on or off the same operations render identically; every stroke is solid and one per operation', () => {
    const ops = commitTool('Line', ink({ colour: '#7C3AED' })).operations;
    const on = recorder(); const off = recorder();
    renderOperations(on, { ...ink({ symmetry: true }), operations: ops }, 1366, 600);
    renderOperations(off, { ...ink({ symmetry: false }), operations: ops }, 1366, 600);
    expect(on.calls).toEqual(off.calls);
    expect(on.strokes).toHaveLength(ops.length);
    for (const s of on.strokes) expect(s.dash).toEqual([]);
    for (const c of on.calls) if (c[0] === 'setLineDash') expect(c.slice(1)).toEqual([]);
  });

  it('no stroke sits on the axis for operations away from it (the axis is not an operation)', () => {
    const ops = commitTool('Rect', ink()).operations;
    const g = recorder();
    renderOperations(g, { operations: ops }, 1366, 600);
    for (const s of g.strokes) {
      const xs = s.path.map((c) => c[1] as number);
      expect(xs.some((x) => x === AXIS)).toBe(false);
    }
  });

  it('exportCanvasPng encodes the drawing layer as given and nothing else (no overlay hook)', async () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    let calls = 0;
    const layer = { toBlob(cb: (b: Blob | null) => void, type?: string) { calls++; expect(type).toBe('image/png'); cb(blob); } };
    await expect(exportCanvasPng(layer as unknown as HTMLCanvasElement)).resolves.toBe(blob);
    expect(calls).toBe(1);
  });
});

// ---- 4. default OFF ----------------------------------------------------------------------------------

describe('symmetry defaults to OFF', () => {
  // Validates: Task B "default OFF"
  it('the initial pure states do not have symmetry on', () => {
    expect(initialVoiceDrawState().symmetry).not.toBe(true);
    expect(initialDrawState().ink.symmetry).not.toBe(true);
  });

  it('a started session has symmetry off, and a drawn Line is one operation', () => {
    const r = live();
    expect(mode(r).draw.ink.symmetry).not.toBe(true);
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.pairId).toBeUndefined();
  });

  it('set-symmetry true then false toggles the flag and does not touch the operations', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    const before = [...opsOf(r)];
    act(r, { kind: 'set-symmetry', enabled: true });
    expect(mode(r).draw.ink.symmetry).toBe(true);
    expect(opsOf(r)).toEqual(before);
    act(r, { kind: 'set-symmetry', enabled: false });
    expect(mode(r).draw.ink.symmetry).toBe(false);
    expect(opsOf(r)).toEqual(before);
  });

  it('voice: "đối xứng" / "tắt đối xứng" turn it on / off (optional hook, REPORT Task B item 5)', () => {
    const r = live();
    say(r, 'đối xứng', null);
    expect(mode(r).draw.ink.symmetry).toBe(true);
    say(r, 'tắt đối xứng', null);
    expect(mode(r).draw.ink.symmetry).toBe(false);
  });
});

// ---- 5. session: commit pairs, undo / redo ------------------------------------------------------------

describe('session: with symmetry on, finished shapes come as a pair', () => {
  // Validates: Task B "every committed operation ... gets a mirrored twin" through the real click path
  it.each(['Line', 'Circle', 'Rect'] as const)('%s: one finished shape adds [primary, mirrored twin] with one pairId', (tool) => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    const colour = '#7C3AED';
    act(r, { kind: 'select-colour', colour });
    act(r, { kind: 'select-width', widthPx: 8 });
    drawTwoPoint(r, tool, { x: 100, y: 100 }, { x: 300, y: 180 });
    const ops = opsOf(r);
    expect(ops).toHaveLength(2);
    expect(ops[0]!.pairId).toBeDefined();
    expect(ops[1]!.pairId).toBe(ops[0]!.pairId);
    expect(ops[1]).toEqual(mirrorOperation(ops[0]!, axisOf(r)));
    expect(ops[1]!.colour).toBe(colour);
    expect(ops[1]!.widthPx).toBe(8);
    expect(ops[1]!.a.y).toBe(ops[0]!.a.y);
  });

  it('the axis is the canvas centre (canvas.width / 2), not the stage centre', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    const [p, t] = opsOf(r) as [DrawOperation, DrawOperation];
    expect(p.a.x + t.a.x).toBe(2 * axisOf(r));
    expect(p.b.x + t.b.x).toBe(2 * axisOf(r));
  });

  it('a freehand stroke commits a pair; the twin\'s path is the mirrored path', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    act(r, { kind: 'set-shape-assist', enabled: false });
    act(r, { kind: 'select-tool', tool: 'Free' });
    const pts = [{ x: 100, y: 100 }, { x: 140, y: 130 }, { x: 190, y: 110 }, { x: 230, y: 160 }];
    act(r, { kind: 'place', position: inCanvas(r, pts[0]!.x, pts[0]!.y) });
    for (const p of pts.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    act(r, { kind: 'lift-pen' });
    const ops = opsOf(r);
    expect(ops).toHaveLength(2);
    expect(ops.map((o) => o.tool)).toEqual(['Free', 'Free']);
    expect(ops[1]!.points!.map((p) => p.x)).toEqual(ops[0]!.points!.map((p) => 2 * axisOf(r) - p.x));
    expect(ops[1]!.points!.map((p) => p.y)).toEqual(ops[0]!.points!.map((p) => p.y));
  });

  it('a preset shape and an eraser stroke commit pairs through the session', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    act(r, { kind: 'select-tool', tool: 'Arrow' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 200) });
    act(r, { kind: 'place', position: inCanvas(r, 260, 240) });
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Arrow', 'Arrow']);
    expect(opsOf(r)[1]!.flipX).toBe(true);
    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    stroke(r, inCanvas(r, 140, 120)); stroke(r, inCanvas(r, 190, 110));
    act(r, { kind: 'lift-pen' });
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Arrow', 'Arrow', 'ErasePen', 'ErasePen']);
    expect(opsOf(r)[2]!.pairId).toBe(opsOf(r)[3]!.pairId);
    expect(opsOf(r)[2]!.pairId).not.toBe(opsOf(r)[0]!.pairId);
  });

  it('a voice-sized shape ("hình vuông bốn phân") also commits a pair', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    say(r, 'hình vuông bốn phân', inCanvas(r, 200, 150));
    expect(opsOf(r)).toHaveLength(2);
    expect(opsOf(r)[1]).toEqual(mirrorOperation(opsOf(r)[0]!, axisOf(r)));
  });
});

describe('session: one Undo removes the pair, one Redo brings it back', () => {
  // Validates: Task B "One undo (Hủy/Hoàn tác) removes the pair together; Làm lại brings back the pair";
  // INTERACTION-FROZEN row "Back": undoes the last shape, "Làm lại" brings it back
  it('undo removes both, redo restores both in the same order (native undo)', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    const pair = [...opsOf(r)];
    expect(pair).toHaveLength(2);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(pair);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(pair);
  });

  it('left-eye Back and voice "hoàn tác" undo the pair as one step too', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Circle', { x: 300, y: 200 }, { x: 360, y: 200 });
    expect(opsOf(r)).toHaveLength(2);
    act(r, { kind: 'back' });
    expect(opsOf(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toHaveLength(2);
    say(r, 'hoàn tác', null);
    expect(opsOf(r)).toHaveLength(0);
  });

  it('only the newest pair goes; earlier pairs and single shapes stay (toggle mid-session)', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });          // single (symmetry off)
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Line', { x: 100, y: 200 }, { x: 300, y: 200 });          // pair 1
    drawTwoPoint(r, 'Line', { x: 100, y: 300 }, { x: 300, y: 300 });          // pair 2
    const all = [...opsOf(r)];
    expect(all).toHaveLength(5);
    expect(all[1]!.pairId).not.toBe(all[3]!.pairId);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual(all.slice(0, 3));
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual(all.slice(0, 1));
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
    for (let i = 0; i < 3; i++) act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(all);
  });

  it('with symmetry turned off again, new shapes are single and undo takes one at a time', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'set-symmetry', enabled: false });
    drawTwoPoint(r, 'Line', { x: 100, y: 200 }, { x: 300, y: 200 });
    expect(opsOf(r)).toHaveLength(3);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(2);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('a new pair after an undo clears Redo', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'undo' });
    drawTwoPoint(r, 'Line', { x: 100, y: 200 }, { x: 300, y: 200 });
    const now = [...opsOf(r)];
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(now);
  });

  it('property: n pairs then n undos leave a blank canvas; n redos restore everything', () => {
    fc.assert(fc.property(int(1, 5), (n) => {
      const r = live();
      act(r, { kind: 'set-symmetry', enabled: true });
      for (let i = 0; i < n; i++) drawTwoPoint(r, 'Line', { x: 100, y: 60 + 50 * i }, { x: 300, y: 60 + 50 * i });
      const all = [...opsOf(r)];
      expect(all).toHaveLength(2 * n);
      for (let i = 0; i < n; i++) {
        act(r, { kind: 'undo' });
        expect(opsOf(r)).toHaveLength(2 * (n - i - 1));
      }
      for (let i = 0; i < n; i++) act(r, { kind: 'redo' });
      expect(opsOf(r)).toEqual(all);
    }), { ...FC, numRuns: 20 });
  });

  it('the pure `undo` also removes a pair together and leaves other shapes (R9.8 for pairs)', () => {
    const single = commitTool('Line', ink({ symmetry: false }));
    const withPair = commitTool('Circle', { ...single, symmetry: true });
    expect(withPair.operations).toHaveLength(3);
    expect(undo(withPair).operations).toEqual(withPair.operations.slice(0, 1));
  });
});

describe('session: shape assist + symmetry + undo / redo', () => {
  // Validates: Task B "Shape assist runs on the original stroke first, then the corrected shape is mirrored; first
  // undo restores BOTH raw strokes"; INTERACTION-FROZEN "B. Tự chỉnh hình" (first undo restores the raw stroke)
  const CENTRE: Point = { x: 400, y: 250 };

  function assistedPair(): Rig {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawLoop(r, CENTRE, 100);
    return r;
  }

  it('a loop is recognised once, as a Circle, then mirrored: [Circle, mirrored Circle], each with the raw stroke', () => {
    const r = assistedPair();
    const ops = opsOf(r);
    expect(ops).toHaveLength(2);
    expect(ops.map((o) => o.tool)).toEqual(['Circle', 'Circle']);
    expect(ops[0]!.rawStroke).toMatchObject({ tool: 'Free' });
    expect(ops[1]!.rawStroke).toMatchObject({ tool: 'Free' });
    expect(ops[0]!.assistName).toBeDefined();
    expect(ops[1]!.assistName).toBe(ops[0]!.assistName);
    expect(ops[1]).toEqual(mirrorOperation(ops[0]!, axisOf(r)));
    expect(ops[1]!.rawStroke).toEqual(mirrorOperation(ops[0]!.rawStroke!, axisOf(r)));
    // Recognition ran on the ORIGINAL stroke: the primary circle is centred on the drawn loop, not on the mirror.
    expect(ops[0]!.a.x).toBeCloseTo(CENTRE.x, 0);
    expect(ops[1]!.a.x).toBeCloseTo(2 * axisOf(r) - CENTRE.x, 0);
    expect(ops[0]!.pairId).toBe(ops[1]!.pairId);
    expect(ops[0]!.rawStroke!.pairId).toBe(ops[0]!.pairId);
    expect(ops[1]!.rawStroke!.pairId).toBe(ops[0]!.pairId);
  });

  it('first undo restores BOTH raw strokes; redo restores both corrected shapes', () => {
    const r = assistedPair();
    const corrected = [...opsOf(r)];
    act(r, { kind: 'undo' });
    const afterFirst = opsOf(r);
    expect(afterFirst).toHaveLength(2);
    expect(afterFirst.map((o) => o.tool)).toEqual(['Free', 'Free']);
    expect(afterFirst[0]).toEqual(corrected[0]!.rawStroke);
    expect(afterFirst[1]).toEqual(corrected[1]!.rawStroke);
    expect(afterFirst.every((o) => o.rawStroke === undefined)).toBe(true);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(corrected);
  });

  it('second undo removes both; redo brings back both raw strokes, a second redo both corrected shapes', () => {
    const r = assistedPair();
    const corrected = [...opsOf(r)];
    act(r, { kind: 'undo' });
    const raw = [...opsOf(r)];
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(raw);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(corrected);
  });

  it('voice "hủy" restores BOTH raw strokes and never deletes them; "hoàn tác" then removes both', () => {
    // Voice "hủy" only restores the raw stroke (confine.test.ts B.2, session.ts `case 'cancel'`); the explicit
    // undo word removes the finished shapes.
    const r = assistedPair();
    const corrected = [...opsOf(r)];
    say(r, 'hủy', null);
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Free', 'Free']);
    expect(opsOf(r)[0]).toEqual(corrected[0]!.rawStroke);
    expect(opsOf(r)[1]).toEqual(corrected[1]!.rawStroke);
    say(r, 'hủy', null);
    expect(opsOf(r)).toHaveLength(2);
    say(r, 'hoàn tác', null);
    expect(opsOf(r)).toHaveLength(0);
  });

  it('with the assist OFF, the stroke stays raw and the pair still undoes in one step', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    act(r, { kind: 'set-shape-assist', enabled: false });
    drawLoop(r, CENTRE, 100);
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Free', 'Free']);
    expect(opsOf(r).every((o) => o.rawStroke === undefined)).toBe(true);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('pure `undo` (assisted pair): first call restores both raw strokes, second removes both', () => {
    const raw = (x: number): DrawOperation => ({
      tool: 'Free', a: { x, y: 100 }, b: { x: x + 100, y: 100 }, points: [{ x, y: 100 }, { x: x + 50, y: 101 }, { x: x + 100, y: 100 }],
      colour: '#FF0000', widthPx: 4,
    });
    const assisted: DrawOperation = { tool: 'Line', a: { x: 100, y: 100 }, b: { x: 200, y: 100 }, colour: '#FF0000', widthPx: 4, rawStroke: raw(100), assistName: 'đường thẳng' };
    const s: VoiceDrawState = { ...ink(), operations: commitWithSymmetry([], assisted, true, AXIS) };
    const once = undo(s);
    expect(once.operations).toHaveLength(2);
    expect(once.operations.map((o) => o.tool)).toEqual(['Free', 'Free']);
    expect(once.operations[0]).toEqual(s.operations[0]!.rawStroke);
    expect(once.operations[1]).toEqual(s.operations[1]!.rawStroke);
    expect(undo(once).operations).toHaveLength(0);
  });
});

// ---- 6. Tẩy hình deletes one shape only -------------------------------------------------------------------

describe('Tẩy hình on a symmetry pair deletes only the clicked shape', () => {
  // Validates: Task B "Shape-erase (Tẩy hình) deletes one shape only (the one clicked), not its twin";
  // INTERACTION-FROZEN "Colour / width / erasers": click a shape to delete it
  function pairOfLines(): Rig {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    return r;
  }
  const eraseAt = (r: Rig, x: number, y: number): void => {
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, x, y) });
  };

  it('clicking the primary leaves the twin', () => {
    const r = pairOfLines();
    const [, twin] = opsOf(r) as [DrawOperation, DrawOperation];
    eraseAt(r, 200, 104);
    expect(opsOf(r)).toEqual([twin]);
  });

  it('clicking the twin leaves the primary', () => {
    const r = pairOfLines();
    const [primary, twin] = opsOf(r) as [DrawOperation, DrawOperation];
    eraseAt(r, (twin.a.x + twin.b.x) / 2, 104);
    expect(opsOf(r)).toEqual([primary]);
  });

  it('the remaining shape is a normal single shape: one Undo removes it, Redo brings back only it', () => {
    const r = pairOfLines();
    const [, twin] = opsOf(r) as [DrawOperation, DrawOperation];
    eraseAt(r, 200, 104);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([twin]);
  });

  it('Redo after Tẩy hình restores the erased shape at its place, so the pair is whole again', () => {
    const r = pairOfLines();
    const pair = [...opsOf(r)];
    eraseAt(r, 200, 104);
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(pair);
  });

  it('a pair that lost one shape does not make the next Undo take a neighbouring pair\'s shape', () => {
    const r = pairOfLines();
    drawTwoPoint(r, 'Line', { x: 100, y: 300 }, { x: 300, y: 300 }); // pair 2
    const all = [...opsOf(r)];
    eraseAt(r, 200, 304); // delete pair 2's primary
    expect(opsOf(r)).toEqual([all[0], all[1], all[3]]);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual([all[0], all[1]]);
  });

  it('hit-testing a mirrored stamp uses its flipX outline: clicking the twin\'s outline finds the twin, not the primary', () => {
    const r = live();
    act(r, { kind: 'set-symmetry', enabled: true });
    act(r, { kind: 'select-tool', tool: 'Arrow' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 200) });
    act(r, { kind: 'place', position: inCanvas(r, 260, 240) });
    const ops = opsOf(r);
    const twin = ops[1]!;
    const box = stampBounds('Arrow', twin.a, twin.b);
    const stamp = STAMPS.find((s) => s.id === 'Arrow')!;
    const tip = outlinePaths(stamp.outline)[0]![3]!; // arrow tip (1, .5): on the left after flipping
    const onTwinTip: Point = { x: box.x + (1 - tip.x) * box.width, y: box.y + tip.y * box.height };
    expect(topmostOperationAt(ops, onTwinTip)).toBe(1);
    const primaryBox = stampBounds('Arrow', ops[0]!.a, ops[0]!.b);
    const onPrimaryTip: Point = { x: primaryBox.x + tip.x * primaryBox.width, y: primaryBox.y + tip.y * primaryBox.height };
    expect(topmostOperationAt(ops, onPrimaryTip)).toBe(0);
  });
});
