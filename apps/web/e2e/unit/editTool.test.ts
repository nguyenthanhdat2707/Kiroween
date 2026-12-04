// Edit tool (owner request 2026-12-04): grab the handle of a drawn shape and move it.
// Validates: owner request 2026-12-04 items 2-4 (handles / moveHandle / pickEdit; history editShape; session `edit` intent).
// Interface source: apps/web/src/draw/model/edit.ts (handlesOf, moveHandle, pickEdit), draw/model/history.ts (editShape,
//   undoOne, redo), core/session.ts (voice intent `edit`, canvas activation in tools Armed Edit / Preview Edit).
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, DrawOperation, Tag, UiAction } from '../../src/model/index.ts';
import { handlesOf, moveHandle, pickEdit } from '../../src/draw/model/edit.ts';
import { commit, createHistory, editShape, redo, undoOne } from '../../src/draw/model/history.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

const base = { colour: '#EA580C', widthPx: 8 } as const;
const P = (x: number, y: number): Point => ({ x, y });
const idsOf = (op: DrawOperation): string[] => handlesOf(op).map((h) => h.id);
const handle = (op: DrawOperation, id: string): Point => {
  const h = handlesOf(op).find((x) => x.id === id);
  if (h === undefined) throw new Error(`no handle ${id}`);
  return h.point;
};

const curve: DrawOperation = { tool: 'Curve', a: P(200, 300), b: P(520, 300), control: P(360, 120), ...base };
const rect: DrawOperation = { tool: 'Rect', a: P(100, 100), b: P(300, 220), ...base };
const circle: DrawOperation = { tool: 'Circle', a: P(400, 400), b: P(460, 400), ...base };
const star: DrawOperation = { tool: 'Star', a: P(600, 300), b: P(660, 340), ...base };
const free: DrawOperation = {
  tool: 'Free', a: P(50, 50), b: P(150, 90), points: [P(50, 50), P(80, 70), P(110, 60), P(150, 90)], ...base,
};

describe('handlesOf (R: Edit tool handles)', () => {
  // Validates: owner request 2026-12-04 item 2
  it('Curve has a, b and control (the stored control point)', () => {
    expect(idsOf(curve)).toEqual(['a', 'b', 'control']);
    expect(handle(curve, 'control')).toEqual(curve.control);
    expect(handle(curve, 'a')).toEqual(curve.a);
    expect(handle(curve, 'b')).toEqual(curve.b);
  });

  it('Rect has the four corners', () => {
    const hs = handlesOf(rect);
    expect(hs).toHaveLength(4);
    const corners = hs.map((h) => `${h.point.x},${h.point.y}`).sort();
    expect(corners).toEqual(['100,100', '100,220', '300,100', '300,220']);
  });

  it('Free has the first and last point of the stroke', () => {
    expect(idsOf(free)).toEqual(['first', 'last']);
    expect(handle(free, 'first')).toEqual(P(50, 50));
    expect(handle(free, 'last')).toEqual(P(150, 90));
  });

  it('Circle has a (centre) and b (edge)', () => {
    expect(idsOf(circle)).toEqual(['a', 'b']);
  });

  it('Fill and erasers have no handles', () => {
    for (const tool of ['Fill', 'EraseShape', 'ErasePen'] as const) {
      expect(handlesOf({ tool, a: P(1, 1), b: P(9, 9), ...base }), tool).toEqual([]);
    }
  });
});

describe('moveHandle', () => {
  // Validates: owner request 2026-12-04 item 2
  it('curve control moves only the control point', () => {
    const out = moveHandle(curve, 'control', P(380, 90));
    expect(out.control).toEqual(P(380, 90));
    expect(out.a).toEqual(curve.a);
    expect(out.b).toEqual(curve.b);
    expect(out.tool).toBe('Curve');
  });

  it('Circle handle a translates the whole shape: b follows by the same delta, size kept', () => {
    const out = moveHandle(circle, 'a', P(430, 450));
    expect(out.a).toEqual(P(430, 450));
    expect(out.b).toEqual(P(490, 450));
    expect(out.b.x - out.a.x).toBe(circle.b.x - circle.a.x);
  });

  it('a stamp (Star) handle a translates the whole shape the same way', () => {
    const out = moveHandle(star, 'a', P(500, 200));
    expect(out.a).toEqual(P(500, 200));
    expect(out.b).toEqual(P(560, 240));
  });

  it('Circle handle b resizes: a stays', () => {
    const out = moveHandle(circle, 'b', P(520, 400));
    expect(out.a).toEqual(circle.a);
    expect(out.b).toEqual(P(520, 400));
  });

  it('Rect handle tr moves the top-right corner and keeps the opposite corner (bl) where it was', () => {
    const out = moveHandle(rect, 'tr', P(350, 60));
    expect(handle(out, 'tr')).toEqual(P(350, 60));
    expect(handle(out, 'bl')).toEqual(handle(rect, 'bl'));
  });

  it('Rect handle bl moves the bottom-left corner and keeps tr', () => {
    const out = moveHandle(rect, 'bl', P(60, 260));
    expect(handle(out, 'bl')).toEqual(P(60, 260));
    expect(handle(out, 'tr')).toEqual(handle(rect, 'tr'));
  });

  it('Free first / last move only that end of the path', () => {
    const f = moveHandle(free, 'first', P(10, 10));
    expect(f.points![0]).toEqual(P(10, 10));
    expect(f.points!.at(-1)).toEqual(P(150, 90));
    const l = moveHandle(free, 'last', P(200, 200));
    expect(l.points!.at(-1)).toEqual(P(200, 200));
    expect(l.points![0]).toEqual(P(50, 50));
  });

  it('an unknown handle returns the operation unchanged; the input is never mutated', () => {
    expect(moveHandle(curve, 'nope', P(1, 1))).toBe(curve);
    const frozen = Object.freeze({ ...curve });
    expect(() => moveHandle(frozen, 'control', P(1, 1))).not.toThrow();
  });

  it('property: moving any handle of a Curve puts exactly that handle at the target (seed 42)', () => {
    const pt = fc.record({ x: fc.integer({ min: 0, max: 1000 }), y: fc.integer({ min: 0, max: 700 }) });
    fc.assert(fc.property(fc.constantFrom('a', 'b', 'control'), pt, (id, to) => {
      expect(handle(moveHandle(curve, id, to), id)).toEqual(to);
    }), FC);
  });
});

describe('pickEdit', () => {
  // Validates: owner request 2026-12-04 item 2
  it('picks the shape under the cursor and its nearest handle', () => {
    const ops = [curve];
    // the curve's apex (a + 2c + b) / 4 = (360, 210): on the line, nearest handle is the control point
    const hit = pickEdit(ops, P(360, 210));
    expect(hit).not.toBeNull();
    expect(hit!.index).toBe(0);
    expect(hit!.handle.id).toBe('control');
    // near the start of the curve: handle a
    expect(pickEdit(ops, P(205, 295))!.handle.id).toBe('a');
  });

  it('picks the topmost shape when two overlap', () => {
    const lower: DrawOperation = { tool: 'Line', a: P(100, 500), b: P(300, 500), ...base };
    const upper: DrawOperation = { tool: 'Line', a: P(200, 400), b: P(200, 600), ...base };
    const hit = pickEdit([lower, upper], P(200, 500));
    expect(hit!.index).toBe(1);
  });

  it('returns null on an empty area and on an empty drawing', () => {
    expect(pickEdit([curve, rect], P(1200, 700))).toBeNull();
    expect(pickEdit([], P(10, 10))).toBeNull();
  });

  it('ignores Fill operations: only the shape beneath is grabbed, and a lone Fill gives null', () => {
    const fill: DrawOperation = { tool: 'Fill', a: P(150, 160), b: P(150, 160), spans: [160, 100, 300], canvasSize: { width: 800, height: 600 }, ...base };
    expect(pickEdit([fill], P(150, 160))).toBeNull();
    const hit = pickEdit([rect, fill], P(102, 104));
    expect(hit!.index).toBe(0);
  });
});

describe('history editShape', () => {
  // Validates: owner request 2026-12-04 item 3
  const three = (): ReturnType<typeof createHistory> => {
    let h = createHistory();
    h = commit(h, rect); h = commit(h, curve); h = commit(h, circle);
    return h;
  };

  it('the edited copy goes to the end of the z-order; the original is not in the drawing', () => {
    const h0 = three();
    const moved = moveHandle(curve, 'control', P(380, 90));
    const h1 = editShape(h0, 1, moved);
    expect(h1.entries).toHaveLength(3);
    expect(h1.operations.map((o) => o.tool)).toEqual(['Rect', 'Circle', 'Curve']);
    expect(h1.operations.at(-1)!.control).toEqual(P(380, 90));
    expect(h1.entries.at(-1)!.id).not.toBe(h0.entries[1]!.id);
  });

  it('one undoOne restores the original at its original index with its original id', () => {
    const h0 = three();
    const h1 = editShape(h0, 1, moveHandle(curve, 'control', P(380, 90)));
    const h2 = undoOne(h1);
    expect(h2.entries.map((e) => e.id)).toEqual(h0.entries.map((e) => e.id));
    expect(h2.operations).toEqual(h0.operations);
    expect(h2.entries[1]!.op).toEqual(curve);
  });

  it('redo re-applies the edit without duplicating the original', () => {
    const h0 = three();
    const h1 = editShape(h0, 1, moveHandle(curve, 'control', P(380, 90)));
    const h3 = redo(undoOne(h1));
    expect(h3.entries).toHaveLength(3);
    expect(h3.operations.map((o) => o.tool)).toEqual(['Rect', 'Circle', 'Curve']);
    expect(h3.operations.at(-1)!.control).toEqual(P(380, 90));
    expect(h3.entries.filter((e) => e.id === h0.entries[1]!.id)).toHaveLength(0);
    expect(h3.entries.map((e) => e.id)).toEqual(h1.entries.map((e) => e.id));
  });

  it('a bad index changes nothing', () => {
    const h0 = three();
    expect(editShape(h0, 9, curve)).toBe(h0);
  });
});

describe('session: voice `edit` and the two-click edit', () => {
  // Validates: owner request 2026-12-04 item 4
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
  const inCanvas = (r: Rig, p: Point): Point => ({ x: canvasOf(r).x + p.x, y: canvasOf(r).y + p.y });
  const click = (r: Rig, localPoint: Point): void => act(r, { kind: 'place', position: inCanvas(r, localPoint) });
  const say = (r: Rig, text: string, lang: 'vi' | 'en'): void => {
    r.s.dispatch({
      type: 'spoken', tMs: r.now(),
      value: { text, parse: parseVoiceCommand(text, lang), latchedPosition: null, onsetMs: r.now() },
    });
  };
  const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
  const phaseOf = (r: Rig) => r.s.state().draw.phase;

  function withCurve(): Rig {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Curve' });
    click(r, curve.a); settlePenDown(r); // first point: pen-down countdown, then Preview Curve at the cursor
    expect(phaseOf(r)).toEqual({ kind: 'Preview', tool: 'Curve', a: curve.a });
    click(r, curve.b); click(r, curve.control!); // end and bend are immediate
    expect(opsOf(r)).toHaveLength(1);
    return r;
  }

  it('"sửa hình" (vi) and "edit" (en) parse to the edit intent and select the Edit tool', () => {
    expect(parseVoiceCommand('sửa hình', 'vi')).toMatchObject({ ok: true, intent: { kind: 'edit' } });
    expect(parseVoiceCommand('edit', 'en')).toMatchObject({ ok: true, intent: { kind: 'edit' } });
    const vi = live();
    say(vi, 'sửa hình', 'vi');
    expect(phaseOf(vi)).toEqual({ kind: 'Armed', tool: 'Edit' });
    const en = live();
    say(en, 'edit', 'en');
    expect(phaseOf(en)).toEqual({ kind: 'Armed', tool: 'Edit' });
  });

  it('activation near the curve bend grabs handle control (Preview, tool Edit); a second activation moves it; undo restores the original', () => {
    const r = withCurve();
    const original = opsOf(r)[0]!;
    say(r, 'edit', 'en');
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Edit' });

    click(r, P(360, 210)); // the curve's apex, closest handle = control
    const grabbed = phaseOf(r);
    expect(grabbed.kind).toBe('Preview');
    expect(grabbed).toMatchObject({ kind: 'Preview', tool: 'Edit', edit: { index: 0, handle: 'control' } });

    click(r, P(420, 80));
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Edit' });
    expect(opsOf(r)).toHaveLength(1);
    const edited = opsOf(r)[0]!;
    expect(edited.tool).toBe('Curve');
    expect(edited.control).toEqual(P(420, 80));
    expect(edited.a).toEqual(original.a);
    expect(edited.b).toEqual(original.b);

    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]).toEqual(original);
  });

  it('an activation on empty canvas in Edit grabs nothing and stays Armed Edit', () => {
    const r = withCurve();
    say(r, 'edit', 'en');
    click(r, P(1100, 650));
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Edit' });
    expect(opsOf(r)).toHaveLength(1);
  });
});
