// v8 Tô màu (fill) through the session reducer: history, undo/redo, Hủy, and the leak guard's second-click confirm.
// Validates: docs/spec-debate/v8/PROPOSAL-fill-tool.md (Design: Fill is a vector-history operation, tool stays armed,
//            Hủy leaves the tool; Leak prevention 3: a region > 50 % of an inked canvas is refused, a second click within
//            4 s on the same region fills it, not after history changed, not after 4 s; Acceptance: Fill then Hoàn tác
//            restores, Làm lại restores; render order: fills first, a later fill is not erased by an earlier eraser).
// Interface: createSession / dispatch / state / effects as in session.test.ts. The shell answers a `fill-region` effect
// with a `fill-result` event (session.ts case 'fill-result'). Flood fill itself is not run here; the result is supplied.
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';

const STAGE: Bounds = { width: 1366, height: 768 };
type FillEffect = Extract<AppEffect, { type: 'fill-region' }>;

interface Rig {
  readonly s: Session;
  readonly fx: AppEffect[];
  clock: number;
  nextId: number;
}

/** A live Voice Studio: media started and delivered. */
function live(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  const r: Rig = { s, fx, clock: 1000, nextId: 1 };
  act(r, { kind: 'start' });
  const start = [...fx].reverse().find((e) => e.type === 'start-media');
  if (start?.type !== 'start-media') throw new Error('no start-media effect');
  s.dispatch({ type: 'media-result', tMs: tick(r), tag: start.tag, result: { ok: true, value: 'started' } });
  return r;
}

const tick = (r: Rig, ms = 10): MonoMs => {
  r.clock += ms;
  return r.clock as MonoMs;
};

const act = (r: Rig, action: UiAction): void => {
  r.s.dispatch({ type: 'native-action', tMs: tick(r), action });
};

/** A PLACE command at a stage point (canvas), latched at `tMs`; the onset is 50 ms earlier. */
function click(r: Rig, p: Point, tMs: MonoMs = tick(r)): void {
  const m = r.s.state();
  r.s.dispatch({
    type: 'command',
    tMs,
    value: {
      id: r.nextId++,
      context: m.context,
      layoutRevision: m.layout.revision,
      tMs,
      onsetMs: (tMs - 50) as MonoMs,
      command: 'PLACE',
      source: 'voice',
      rawPosition: p,
      latchedPosition: p,
      targetId: null,
    },
  });
}

const canvasPoint = (r: Rig, dx: number, dy: number): Point => {
  const c = r.s.state().layout.canvas;
  return { x: c.x + dx, y: c.y + dy };
};

const lastFill = (r: Rig): FillEffect => {
  const e = [...r.fx].reverse().find((x): x is FillEffect => x.type === 'fill-region');
  if (e === undefined) throw new Error('no fill-region effect emitted');
  return e;
};

/** The shell's answer to a fill-region effect. */
function answerFill(r: Rig, e: FillEffect, result: { ok: true; spans: number[] } | { ok: false; reason: 'leak' | 'on-line' }): void {
  r.s.dispatch({
    type: 'fill-result',
    tMs: tick(r),
    tag: e.tag as Tag,
    point: e.point,
    bounds: e.bounds,
    colour: e.colour,
    widthPx: e.widthPx,
    result,
  } as never);
}

const fillOps = (r: Rig) => r.s.state().draw.ink.operations.filter((o) => o.tool === 'Fill');
const allOps = (r: Rig) => r.s.state().draw.ink.operations;

/** A line across the canvas, so the canvas has ink (the leak guard only applies on an inked canvas). */
function drawInk(r: Rig): void {
  act(r, { kind: 'select-tool', tool: 'Line' } as UiAction);
  click(r, canvasPoint(r, 100, 100));
  click(r, canvasPoint(r, 300, 100));
}

describe('fill: history and tool state (PROPOSAL-fill-tool.md Design, Acceptance)', () => {
  it('Tô màu, then a click in a closed region, puts a Fill operation in history and keeps the tool armed', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    expect(r.s.state().draw.phase).toMatchObject({ kind: 'Armed', tool: 'Fill' });
    click(r, canvasPoint(r, 400, 300));
    expect(r.fx.some((e) => e.type === 'fill-region')).toBe(true);
    answerFill(r, lastFill(r), { ok: true, spans: [300, 390, 410] });
    expect(fillOps(r)).toHaveLength(1);
    expect(allOps(r).at(-1)).toMatchObject({ tool: 'Fill', spans: [300, 390, 410] });
    expect(r.s.state().draw.phase).toMatchObject({ kind: 'Armed', tool: 'Fill' });
  });

  it('Hoàn tác removes the fill and Làm lại brings it back', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 400, 300));
    answerFill(r, lastFill(r), { ok: true, spans: [300, 390, 410] });
    expect(fillOps(r)).toHaveLength(1);
    act(r, { kind: 'undo' });
    expect(fillOps(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(fillOps(r)).toHaveLength(1);
    expect(allOps(r).at(-1)).toMatchObject({ tool: 'Fill' });
  });

  it('Hủy leaves the Fill tool and adds nothing to history', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    act(r, { kind: 'cancel' });
    expect(r.s.state().draw.phase.kind).toBe('Move');
    expect(fillOps(r)).toHaveLength(0);
  });

  it('a failed fill (on a line) adds nothing and leaves the tool armed', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 400, 300));
    answerFill(r, lastFill(r), { ok: false, reason: 'on-line' });
    expect(fillOps(r)).toHaveLength(0);
    expect(r.s.state().draw.phase).toMatchObject({ kind: 'Armed', tool: 'Fill' });
  });
});

describe('fill: leak guard second-click confirm (PROPOSAL-fill-tool.md leak guard 3)', () => {
  it('a large region on an inked canvas is refused first, then filled by a second click within 4 s', () => {
    const r = live();
    drawInk(r);
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 500, 500), 2000 as MonoMs);
    expect(lastFill(r).allowLarge).toBe(false);
    answerFill(r, lastFill(r), { ok: false, reason: 'leak' });
    expect(fillOps(r)).toHaveLength(0);
    expect(r.s.state().draw.phase).toMatchObject({ kind: 'Armed', tool: 'Fill' });
    click(r, canvasPoint(r, 505, 503), 3000 as MonoMs);
    expect(lastFill(r).allowLarge).toBe(true);
  });

  it('the second click does NOT confirm after the history changed', () => {
    const r = live();
    drawInk(r);
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 500, 500), 2000 as MonoMs);
    answerFill(r, lastFill(r), { ok: false, reason: 'leak' });
    drawInk(r); // another stroke: the history revision and length change
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 505, 503), 3000 as MonoMs);
    expect(lastFill(r).allowLarge).toBe(false);
  });

  it('the second click does NOT confirm after 4 s', () => {
    const r = live();
    drawInk(r);
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 500, 500), 2000 as MonoMs);
    answerFill(r, lastFill(r), { ok: false, reason: 'leak' });
    click(r, canvasPoint(r, 505, 503), 6001 as MonoMs);
    expect(lastFill(r).allowLarge).toBe(false);
  });

  it('an empty canvas fills the background without any confirm (no ink, no leak guard)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 400, 300));
    expect(lastFill(r).allowLarge).toBe(false);
    answerFill(r, lastFill(r), { ok: true, spans: [0, 0, 1] });
    expect(fillOps(r)).toHaveLength(1);
  });
});

describe('fill: operation order (PROPOSAL-fill-tool.md render order)', () => {
  // The render helper is not in the session module, so this checks the contract its order depends on: operations are
  // kept in history order, and an eraser removes only the shape it hits.
  it('a fill drawn after an eraser is kept, and the eraser removed only the line it hit', () => {
    const r = live();
    drawInk(r); // ops[0] = Line from (100,100) to (300,100)
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 400, 300));
    answerFill(r, lastFill(r), { ok: true, spans: [300, 390, 410] }); // ops[1] = Fill
    act(r, { kind: 'select-tool', tool: 'EraseShape' } as UiAction);
    click(r, canvasPoint(r, 200, 100));
    expect(allOps(r).map((o) => o.tool)).toEqual(['Fill']);
    act(r, { kind: 'select-tool', tool: 'Fill' } as UiAction);
    click(r, canvasPoint(r, 420, 320));
    answerFill(r, lastFill(r), { ok: true, spans: [320, 410, 430] });
    expect(allOps(r).map((o) => o.tool)).toEqual(['Fill', 'Fill']);
  });
});
