// Task 7.1 [test] - session reducer: command routing, Place/Preview/Commit, Point A retention, Undo, style timing,
// stale tags, equal-geometry resize, device lifecycle (Start/Stop/Pause/Recentre/Export) and the FIFO session.
// Validates: R7.2-R7.4 (via layout of the session), R8.1, R8.3-R8.8, R9.1-R9.11, R12.5, R13.9, R14.7.
// Spec source: design.md Properties 19-23 and the `createSession` / `transition` interface; tasks.md 6.2 and 7.1.
//
// Tests drive the public `createSession` and `transition`; they read state through `session.state()` and effects
// through `session.effects()`. Shape coordinates are checked through observable results (committed Operation
// distance, Phase kind, layout.previewSnap), not through internal canvas-frame conventions.
// Out of this file's ownership: pure draw (draw*.test.ts), layout (layout*.test.ts), cursor (cursor*.test.ts).

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, Command, MonoMs, Point } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AppEffect, AppEvent, AppMode, Tag, TimerKind, UiAction } from '../../src/model/index.ts';
import { createSession, transition } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { CONTROL, STUDIO_TOOLBAR, centreOf, colourTarget, hitRect, hitTest, layoutSnapshot, widthTarget } from '../../src/layout/index.ts';
import { INK_COLOURS, INK_WIDTHS_PX, INK_WIDTH_NAMES } from '../../src/draw/model/state.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const { SHAPE_MIN_PX, MIN_TARGET_PX, PNG_SAVED_MS } = CONSTANTS.ui;
const { RECENTRE_TIMEOUT_MS } = CONSTANTS.head;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

// ---- harness ---------------------------------------------------------------------------------------

interface Rig {
  readonly s: Session;
  readonly fx: AppEffect[];
  /** Monotonic test clock; each dispatch advances it by 10 ms. */
  now(): MonoMs;
}

function rig(hasProfile = true, stage: Bounds = STAGE): Rig {
  const s = createSession(stage, hasProfile);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)) };
}

const act = (r: Rig, action: UiAction): void => {
  r.s.dispatch({ type: 'native-action', tMs: r.now(), action });
};

function startEffectTag(r: Rig, kind: 'start-media' | 'stop-media'): Tag {
  for (let i = r.fx.length - 1; i >= 0; i--) {
    const e = r.fx[i]!;
    if (e.type === kind) return e.tag;
  }
  throw new Error(`no ${kind} effect emitted`);
}

/** Start, then deliver the media result: the session is `waiting` with a live Profile screen. */
function live(hasProfile = true): Rig {
  const r = rig(hasProfile);
  act(r, { kind: 'start' });
  r.s.dispatch({
    type: 'media-result', tMs: r.now(), tag: startEffectTag(r, 'start-media'),
    result: { ok: true, value: 'started' },
  });
  return r;
}

function command(m: AppMode, c: Command, at: Point, over: Partial<{ context: number; layoutRevision: number }> = {}): AppEvent {
  return {
    type: 'command',
    tMs: ms(5000),
    value: {
      id: 1,
      context: over.context ?? m.context,
      layoutRevision: over.layoutRevision ?? m.layout.revision,
      tMs: ms(5000),
      onsetMs: ms(4950),
      command: c,
      source: 'voice',
      rawPosition: at,
      latchedPosition: at,
      targetId: null,
    },
  };
}

const send = (r: Rig, c: Command, at: Point): void => {
  r.s.dispatch(command(r.s.state(), c, at));
};

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
/** A stage point inside the canvas at integer offset (dx, dy) from the canvas top-left. */
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const centreOfControl = (r: Rig, id: string): Point => {
  const t = r.s.state().layout.targets.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return centreOf(t.rect);
};
/**
 * A stage point that no target's hit area contains (debate v5): the Stop guard gap at the top right, between the
 * hit area of the LAST STUDIO_TOOLBAR cell (Help since 2026-12-01; derived, not hard-coded) and Stop (hit areas now
 * reach the stage edge, so (0, 0) is no longer empty).
 */
const emptyPoint = (r: Rig): Point => {
  const m = r.s.state();
  const lastId = STUDIO_TOOLBAR[STUDIO_TOOLBAR.length - 1]!;
  const last = m.layout.targets.find((t) => t.id === lastId)!;
  const stop = m.layout.targets.find((t) => t.id === CONTROL.stop)!;
  const p = { x: hitRect(last).x + hitRect(last).width + 5, y: 10 };
  if (p.x >= stop.rect.x) throw new Error('no Stop guard gap in this layout');
  if (hitTest(p, m.layout) !== null) throw new Error('the Stop guard gap point is not empty');
  return p;
};
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const phaseOf = (r: Rig) => r.s.state().draw.phase.kind;

/** Arm a tool, place A at `a` (stage point) and return. */
function armAndPlaceA(r: Rig, tool: 'Line' | 'Circle', a: Point): void {
  act(r, { kind: 'select-tool', tool });
  send(r, 'PLACE', a);
}

const dist = (p: Point, q: Point): number => Math.hypot(q.x - p.x, q.y - p.y);
const A_OFF = { dx: 100, dy: 100 } as const;

// ---- initial state and screens ---------------------------------------------------------------------

describe('session: initial state', () => {
  it('R9.1: Voice Studio opens in Tool Move, Phase Move, blank canvas; R7.3 targets >= Min_Target_Px', () => {
    const r = rig(true);
    const m = r.s.state();
    expect(m.screen).toBe('Voice Studio');
    expect(m.availability).toBe('stopped');
    expect(m.draw.phase.kind).toBe('Move');
    expect(m.draw.ink.operations).toHaveLength(0);
    expect(m.overlay.kind).toBe('None');
    for (const t of m.layout.targets) {
      expect(t.rect.width).toBeGreaterThanOrEqual(MIN_TARGET_PX);
      expect(t.rect.height).toBeGreaterThanOrEqual(MIN_TARGET_PX);
    }
  });

  it('R9.9 (debate v5): exactly eight preset colours and four preset widths [3, 8, 16, 32] px; the first of each is selected', () => {
    const r = rig(true);
    expect(INK_COLOURS).toHaveLength(8);
    expect(INK_WIDTHS_PX).toEqual([3, 8, 16, 32]);
    expect(INK_WIDTH_NAMES).toEqual(['Thin', 'Medium', 'Thick', 'Extra thick']);
    expect(r.s.state().draw.ink.colour).toBe(INK_COLOURS[0]!.value);
    expect(r.s.state().draw.ink.widthPx).toBe(INK_WIDTHS_PX[0]!);
  });

  it('R1.14/R7.1: without a Profile the session starts on Calibrate & Check, which has no canvas target', () => {
    const r = rig(false);
    expect(r.s.state().screen).toBe('Calibrate & Check');
    expect(r.s.state().layout.targets.some((t) => t.id === 'canvas')).toBe(false);
  });

  it('R14.7: commands never act while stopped (no live evidence) or off Voice Studio', () => {
    const stopped = rig(true);
    act(stopped, { kind: 'select-tool', tool: 'Line' });
    const before = stopped.s.state();
    send(stopped, 'PLACE', inCanvas(stopped, 50, 50));
    expect(stopped.s.state().draw).toEqual(before.draw);

    const calib = live(false);
    const before2 = calib.s.state();
    send(calib, 'PLACE', { x: 20, y: 20 });
    expect(calib.s.state().draw).toEqual(before2.draw);
  });
});

// ---- Property 20: place, preview, commit -----------------------------------------------------------

describe('session: Property 20 place, preview, commit', () => {
  // Feature: vocal-joystick, Property 20: Place, preview, commit
  // Validates: R9.1, R9.3, R9.4, R9.5
  it('R9.1: PLACE on the canvas in Tool Move draws nothing', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1000 }), fc.integer({ min: 0, max: 400 }), (dx, dy) => {
      const r = live();
      send(r, 'PLACE', inCanvas(r, dx, dy));
      expect(opsOf(r)).toHaveLength(0);
      expect(phaseOf(r)).toBe('Move');
    }), RUNS);
  });

  it('R9.2/R9.3: armed Tool + PLACE on the canvas sets point A at the latched position, Phase Preview', () => {
    fc.assert(fc.property(
      fc.constantFrom('Line' as const, 'Circle' as const),
      fc.integer({ min: 5, max: 1000 }), fc.integer({ min: 5, max: 400 }),
      (tool, dx, dy) => {
        const r = live();
        act(r, { kind: 'select-tool', tool });
        expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool });
        const a = inCanvas(r, dx, dy);
        send(r, 'PLACE', a);
        const m = r.s.state();
        expect(m.draw.phase.kind).toBe('Preview');
        expect(m.layout.previewSnap).toEqual(a); // A is the layout's preview snap point (stage coordinates)
        expect(m.draw.ink.operations).toHaveLength(0);
      }), RUNS);
  });

  it('R9.5: the PLACE that commits B is at distance >= SHAPE_MIN_PX; boundary SHAPE_MIN_PX +/- 1', () => {
    for (const [d, commits] of [[SHAPE_MIN_PX - 1, false], [SHAPE_MIN_PX, true], [SHAPE_MIN_PX + 1, true]] as const) {
      const r = live();
      const a = inCanvas(r, A_OFF.dx, A_OFF.dy);
      armAndPlaceA(r, 'Line', a);
      send(r, 'PLACE', { x: a.x + d, y: a.y });
      if (commits) {
        expect(opsOf(r)).toHaveLength(1);
        expect(dist(opsOf(r)[0]!.a, opsOf(r)[0]!.b)).toBeCloseTo(d, 9);
        expect(phaseOf(r)).toBe('Move'); // R9.1: Tool Move after every committed shape
        expect(r.s.state().layout.previewSnap).toBeNull();
      } else {
        expect(opsOf(r)).toHaveLength(0);
        expect(phaseOf(r)).toBe('Preview'); // keeps the preview
        expect(r.s.state().layout.previewSnap).toEqual(a);
      }
    }
  });

  it('R9.5: for any integer distance d commit happens iff d >= SHAPE_MIN_PX (Line and Circle)', () => {
    fc.assert(fc.property(
      fc.constantFrom('Line' as const, 'Circle' as const),
      fc.integer({ min: 0, max: 200 }),
      fc.constantFrom(1, -1),
      (tool, d, sign) => {
        const r = live();
        const a = inCanvas(r, 400, 200);
        armAndPlaceA(r, tool, a);
        send(r, 'PLACE', { x: a.x + sign * d, y: a.y });
        expect(opsOf(r).length).toBe(d >= SHAPE_MIN_PX ? 1 : 0);
        if (d >= SHAPE_MIN_PX) {
          expect(opsOf(r)[0]!.tool).toBe(tool);
          expect(phaseOf(r)).toBe('Move');
        } else {
          expect(phaseOf(r)).toBe('Preview');
        }
      }), RUNS);
  });

  it('R9.5/R9.1: after a commit a further PLACE draws nothing until a Tool is chosen again', () => {
    const r = live();
    const a = inCanvas(r, 100, 100);
    armAndPlaceA(r, 'Line', a);
    send(r, 'PLACE', { x: a.x + 80, y: a.y });
    send(r, 'PLACE', inCanvas(r, 300, 300));
    send(r, 'PLACE', inCanvas(r, 500, 300));
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r)).toBe('Move');
  });

  it('negative control: a PLACE outside every target changes neither ink nor phase (R8.1)', () => {
    const r = live();
    armAndPlaceA(r, 'Line', inCanvas(r, 100, 100));
    const before = r.s.state();
    send(r, 'PLACE', emptyPoint(r)); // outside every hit area (debate v5: (0, 0) now belongs to the first top-row cell)
    expect(r.s.state().draw).toEqual(before.draw);
  });
});

// ---- Property 21: point A retention ----------------------------------------------------------------

describe('session: Property 21 point A retention', () => {
  // Feature: vocal-joystick, Property 21: Point A retention
  // Validates: R9.6, R9.7
  it('R9.6: a colour or width selection keeps A; a Tool selection clears it', () => {
    fc.assert(fc.property(
      fc.constantFrom(...INK_COLOURS.map((c) => c.value)),
      fc.constantFrom(...INK_WIDTHS_PX),
      fc.constantFrom('Line' as const, 'Circle' as const, 'Move' as const),
      (colour, width, nextTool) => {
        const r = live();
        const a = inCanvas(r, 200, 150);
        armAndPlaceA(r, 'Circle', a);
        act(r, { kind: 'select-colour', colour });
        act(r, { kind: 'select-width', widthPx: width });
        expect(phaseOf(r)).toBe('Preview');
        expect(r.s.state().layout.previewSnap).toEqual(a);
        act(r, { kind: 'select-tool', tool: nextTool });
        expect(phaseOf(r)).not.toBe('Preview');
        expect(r.s.state().layout.previewSnap).toBeNull();
        expect(opsOf(r)).toHaveLength(0);
      }), RUNS);
  });

  it('R9.7: a PLACE outside the canvas in Preview yields no B and keeps A', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 5 }), (k) => {
      const r = live();
      const a = inCanvas(r, 250, 120);
      armAndPlaceA(r, 'Line', a);
      // Points above the canvas and left of it hit no target (stage margin) or a control; neither places B.
      const outside: Point[] = [
        { x: 0, y: 0 }, { x: 1, y: 300 }, { x: STAGE.width - 1, y: 0 },
        { x: 0, y: STAGE.height - 1 }, { x: 3, y: 3 }, { x: 2, y: 400 },
      ];
      send(r, 'PLACE', outside[k]!);
      expect(opsOf(r)).toHaveLength(0);
      expect(phaseOf(r)).toBe('Preview');
      expect(r.s.state().layout.previewSnap).toEqual(a);
    }), RUNS);
  });

  it('R9.11: PLACE on a control that cannot apply (Export) leaves A and the drawing unchanged', () => {
    const r = live();
    const a = inCanvas(r, 250, 120);
    armAndPlaceA(r, 'Line', a);
    send(r, 'PLACE', centreOfControl(r, CONTROL.export));
    expect(opsOf(r)).toHaveLength(0);
    expect(phaseOf(r)).toBe('Preview');
    expect(r.s.state().layout.previewSnap).toEqual(a);
  });
});

// ---- Property 22: Undo -----------------------------------------------------------------------------

function commitLine(r: Rig, i: number): void {
  const a = inCanvas(r, 100 + (i % 7) * 40, 100 + (i % 5) * 30);
  armAndPlaceA(r, 'Line', a);
  send(r, 'PLACE', { x: a.x + 60 + i, y: a.y + 10 });
}

describe('session: Property 22 undo', () => {
  // Feature: vocal-joystick, Property 22: Undo
  // Validates: R9.8, R8.4, R8.5
  it('R9.8: n commits then n Undo actions show the blank canvas; each Undo removes exactly the latest', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 6 }), (n) => {
      const r = live();
      for (let i = 0; i < n; i++) commitLine(r, i);
      expect(opsOf(r)).toHaveLength(n);
      for (let k = n; k > 0; k--) {
        const before = opsOf(r);
        act(r, { kind: 'undo' });
        expect(opsOf(r)).toEqual(before.slice(0, -1));
      }
      expect(opsOf(r)).toHaveLength(0);
    }), RUNS);
  });

  it('R9.8: Undo on a blank canvas is a no-op', () => {
    const r = live();
    const before = r.s.state().draw;
    act(r, { kind: 'undo' });
    expect(r.s.state().draw).toEqual(before);
    expect(opsOf(r)).toHaveLength(0);
  });

  it('R8.5: the Undo control and the native Undo action have the same effect on the drawing', () => {
    const viaControl = live();
    const viaAction = live();
    for (const r of [viaControl, viaAction]) { commitLine(r, 1); commitLine(r, 2); }
    send(viaControl, 'PLACE', centreOfControl(viaControl, CONTROL.undo));
    act(viaAction, { kind: 'undo' });
    expect(viaControl.s.state().draw).toEqual(viaAction.s.state().draw);
    expect(opsOf(viaControl)).toHaveLength(1);
  });

  it('negative control: Undo never removes two Operations at once', () => {
    const r = live();
    commitLine(r, 1); commitLine(r, 2); commitLine(r, 3);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(2);
  });
});

// ---- Property 19: command routing ------------------------------------------------------------------

describe('session: Property 19 command routing', () => {
  // Feature: vocal-joystick, Property 19: Command routing
  // Validates: R8.1, R8.2, R8.3, R8.4, R8.5
  it('R8.1: PLACE on a Fixed_Control acts like the control action: Line control arms Line', () => {
    const r = live();
    send(r, 'PLACE', centreOfControl(r, CONTROL.line));
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
  });

  it('R8.1 (debate v5): PLACE acts only on the target whose hit area contains the latched position', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: STAGE.width - 1 }), fc.integer({ min: 0, max: STAGE.height - 1 }),
      (x, y) => {
        const r = live();
        act(r, { kind: 'select-tool', tool: 'Line' });
        const before = r.s.state();
        // Hit areas (TargetRect.hit, falling back to rect) reach the stage edge for the top and bottom rows.
        const hit = before.layout.targets.filter((t) => {
          const h = hitRect(t);
          return x >= h.x && x < h.x + h.width && y >= h.y && y < h.y + h.height;
        }).map((t) => t.id);
        send(r, 'PLACE', { x, y });
        const after = r.s.state();
        if (hit.length === 0) {
          expect(after.draw).toEqual(before.draw);
          expect(after.availability).toBe(before.availability);
        } else if (hit.length === 1 && hit[0] === 'canvas') {
          expect(after.draw.phase.kind).toBe('Preview');
        } else if (!hit.includes('canvas')) {
          // a control target: it never starts a shape on the canvas
          expect(after.draw.ink.operations).toHaveLength(0);
          expect(after.draw.phase.kind === 'Preview').toBe(false);
        }
      }), RUNS);
  });

  // Validates: debate v5 DECISION.md item 1: hit areas of both rows reach the stage edge so a tremor overshoot lands.
  it('R8.1 (debate v5): PLACE at the stage top edge above a top-row cell acts on that cell', () => {
    const r = live();
    const line = r.s.state().layout.targets.find((t) => t.id === CONTROL.line)!;
    send(r, 'PLACE', { x: centreOf(line.rect).x, y: 0 });
    expect(r.s.state().draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
  });

  it('R8.1, R9.9 (debate v5): PLACE at the stage bottom edge below a colour or width cell selects it', () => {
    const r = live();
    const colour = INK_COLOURS[2]!.value;
    const cell = r.s.state().layout.targets.find((t) => t.id === colourTarget(colour));
    expect(cell).toBeDefined();
    send(r, 'PLACE', { x: centreOf(cell!.rect).x, y: STAGE.height - 1 });
    expect(r.s.state().draw.ink.colour).toBe(colour);
    const wide = INK_WIDTHS_PX[3]!;
    const r2 = live(); // the test command harness reuses command id 1, so a second PLACE needs a fresh session
    const wcell = r2.s.state().layout.targets.find((t) => t.id === widthTarget(wide));
    expect(wcell).toBeDefined();
    send(r2, 'PLACE', { x: centreOf(wcell!.rect).x, y: STAGE.height - 1 });
    expect(r2.s.state().draw.ink.widthPx).toBe(wide);
  });

  it('R8.2: Menu opens next to the cursor when closed; a second Menu action keeps the first anchor', () => {
    const r = live();
    const p: Point = { x: 400, y: 300 };
    act(r, { kind: 'menu', position: p });
    expect(r.s.state().overlay.kind).toBe('Menu');
    const o = r.s.state().overlay;
    if (o.kind === 'Menu') expect(dist(o.anchor, p)).toBeLessThan(MIN_TARGET_PX * 2); // next to the cursor
    act(r, { kind: 'menu', position: { x: 900, y: 500 } });
    expect(r.s.state().overlay).toEqual(o);
  });

  it('R8.4: CANCEL closes the Menu first, keeping the preview and ink', () => {
    const r = live();
    commitLine(r, 1);
    const a = inCanvas(r, 200, 200);
    armAndPlaceA(r, 'Line', a);
    act(r, { kind: 'menu', position: { x: 400, y: 300 } });
    send(r, 'CANCEL', { x: 400, y: 300 });
    expect(r.s.state().overlay.kind).toBe('None');
    expect(phaseOf(r)).toBe('Preview');
    expect(opsOf(r)).toHaveLength(1);
  });

  it('R8.4: with no Menu, CANCEL discards the preview and does not Undo', () => {
    const r = live();
    commitLine(r, 1);
    armAndPlaceA(r, 'Circle', inCanvas(r, 200, 200));
    send(r, 'CANCEL', { x: 400, y: 300 });
    expect(phaseOf(r)).not.toBe('Preview');
    expect(r.s.state().layout.previewSnap).toBeNull();
    expect(opsOf(r)).toHaveLength(1);
  });

  it('R8.4: with no Menu and no preview, CANCEL performs exactly one Undo', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 5 }), (n) => {
      const r = live();
      for (let i = 0; i < n; i++) commitLine(r, i);
      send(r, 'CANCEL', { x: 400, y: 300 });
      expect(opsOf(r)).toHaveLength(n - 1);
    }), RUNS);
  });

  it('R8.4 priority: for any state CANCEL does exactly one of close-Menu, discard-preview, Undo', () => {
    fc.assert(fc.property(fc.boolean(), fc.boolean(), fc.integer({ min: 1, max: 3 }), (menu, preview, n) => {
      const r = live();
      for (let i = 0; i < n; i++) commitLine(r, i);
      if (preview) armAndPlaceA(r, 'Line', inCanvas(r, 300, 250));
      if (menu) act(r, { kind: 'menu', position: { x: 500, y: 300 } });
      const before = r.s.state();
      send(r, 'CANCEL', { x: 500, y: 300 });
      const after = r.s.state();
      const menuClosed = before.overlay.kind !== 'None' && after.overlay.kind === 'None';
      const previewDiscarded = before.draw.phase.kind === 'Preview' && after.draw.phase.kind !== 'Preview';
      const undone = after.draw.ink.operations.length === before.draw.ink.operations.length - 1;
      expect([menuClosed, previewDiscarded, undone].filter(Boolean)).toHaveLength(1);
      expect(menuClosed).toBe(menu);
      expect(previewDiscarded).toBe(!menu && preview);
      expect(undone).toBe(!menu && !preview);
    }), RUNS);
  });

  it('R8.3: Tool selection closes the Menu; colour and width selection keep it open', () => {
    const r = live();
    act(r, { kind: 'menu', position: { x: 400, y: 300 } });
    act(r, { kind: 'select-colour', colour: INK_COLOURS[2]!.value });
    act(r, { kind: 'select-width', widthPx: INK_WIDTHS_PX[1]! });
    expect(r.s.state().overlay.kind).toBe('Menu');
    act(r, { kind: 'select-tool', tool: 'Line' });
    expect(r.s.state().overlay.kind).toBe('None');
  });

  it('R14.7: CLUTCH and unknown-context commands never draw (negative control)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    send(r, 'CLUTCH', inCanvas(r, 100, 100));
    expect(phaseOf(r)).toBe('Armed');
    expect(opsOf(r)).toHaveLength(0);
  });
});

// ---- Property 23: style timing ---------------------------------------------------------------------

describe('session: Property 23 style timing', () => {
  // Feature: vocal-joystick, Property 23: Style timing and PNG round trip
  // Validates: R9.9, R9.10
  it('R9.9: each Operation keeps the style selected at its commit time', () => {
    fc.assert(fc.property(
      fc.array(fc.record({
        colour: fc.constantFrom(...INK_COLOURS.map((c) => c.value)),
        widthPx: fc.constantFrom(...INK_WIDTHS_PX),
      }), { minLength: 1, maxLength: 5 }),
      (styles) => {
        const r = live();
        styles.forEach((st, i) => {
          act(r, { kind: 'select-colour', colour: st.colour });
          act(r, { kind: 'select-width', widthPx: st.widthPx });
          commitLine(r, i);
        });
        const ops = opsOf(r);
        expect(ops).toHaveLength(styles.length);
        ops.forEach((op, i) => {
          expect(op.colour).toBe(styles[i]!.colour);
          expect(op.widthPx).toBe(styles[i]!.widthPx);
        });
      }), RUNS);
  });

  it('R9.9: changing the style after a commit does not recolour the committed Operation', () => {
    const r = live();
    commitLine(r, 1);
    const first = opsOf(r)[0]!;
    act(r, { kind: 'select-colour', colour: INK_COLOURS[3]!.value });
    act(r, { kind: 'select-width', widthPx: INK_WIDTHS_PX[1]! });
    expect(opsOf(r)[0]).toEqual(first);
  });

  it('R9.9: no free entry; a colour or width outside the presets is ignored', () => {
    const r = live();
    const before = r.s.state().draw.ink;
    act(r, { kind: 'select-colour', colour: '#123456' });
    act(r, { kind: 'select-width', widthPx: 5 });
    expect(r.s.state().draw.ink).toEqual(before);
  });
});

// ---- Export ----------------------------------------------------------------------------------------

describe('session: Export PNG (R9.10)', () => {
  it('Export emits one export-ink effect from the committed Operations only, preview excluded', () => {
    const r = live();
    commitLine(r, 1);
    commitLine(r, 2);
    armAndPlaceA(r, 'Line', inCanvas(r, 300, 300)); // preview must not be exported
    r.fx.length = 0;
    act(r, { kind: 'export' });
    const ex = r.fx.filter((e) => e.type === 'export-ink');
    expect(ex).toHaveLength(1);
    const e = ex[0]!;
    if (e.type === 'export-ink') {
      expect(e.operations).toEqual(opsOf(r));
      expect(e.operations).toHaveLength(2);
    }
  });

  it('R8.5: the Export control and the native action have the same effect', () => {
    const a = live(); const b = live();
    commitLine(a, 1); commitLine(b, 1);
    a.fx.length = 0; b.fx.length = 0;
    send(a, 'PLACE', centreOfControl(a, CONTROL.export));
    act(b, { kind: 'export' });
    const pick = (x: Rig) => x.fx.filter((e) => e.type === 'export-ink').map((e) => e.type === 'export-ink' ? e.operations : null);
    expect(pick(a)).toEqual(pick(b));
    expect(pick(a)).toHaveLength(1);
  });

  it('R9.10: after export-result ok the "Saved" status timer lasts at least 3 s', () => {
    const r = live();
    commitLine(r, 1);
    r.fx.length = 0;
    act(r, { kind: 'export' });
    const ex = r.fx.find((e) => e.type === 'export-ink');
    if (ex === undefined || ex.type !== 'export-ink') throw new Error('no export effect');
    r.fx.length = 0;
    const tMs = ms(20000);
    r.s.dispatch({ type: 'export-result', tMs, tag: ex.tag, result: { ok: true, value: 'saved' } });
    const t = r.fx.find((e) => e.type === 'schedule-timer' && e.timer === 'png-status');
    expect(t).toBeDefined();
    if (t !== undefined && t.type === 'schedule-timer') {
      expect(t.dueMs - tMs).toBeGreaterThanOrEqual(3000);
      expect(t.dueMs - tMs).toBe(PNG_SAVED_MS);
    }
  });

  it('R9.10: a failed export shows no "Saved" timer; a stale export result is ignored', () => {
    const r = live();
    commitLine(r, 1);
    act(r, { kind: 'export' });
    const ex = r.fx.filter((e) => e.type === 'export-ink').at(-1);
    if (ex === undefined || ex.type !== 'export-ink') throw new Error('no export effect');
    r.fx.length = 0;
    r.s.dispatch({ type: 'export-result', tMs: ms(21000), tag: ex.tag, result: { ok: false, error: 'encode' } });
    expect(r.fx.filter((e) => e.type === 'schedule-timer')).toHaveLength(0);
    r.s.dispatch({
      type: 'export-result', tMs: ms(22000), tag: { ...ex.tag, request: ex.tag.request + 999 },
      result: { ok: true, value: 'saved' },
    });
    expect(r.fx).toHaveLength(0);
  });
});

// ---- stale tags ------------------------------------------------------------------------------------

describe('session: stale tags are ignored', () => {
  // Validates: R14.7 (stale evidence never acts), tasks 6.2 "tagged timers, context advance on layout change"
  it('R14.7: a command carrying an older context or layout revision changes nothing', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    const m = r.s.state();
    const p = inCanvas(r, 200, 200);
    for (const over of [{ context: m.context - 1 }, { context: m.context + 1 }, { layoutRevision: m.layout.revision - 1 }, { layoutRevision: m.layout.revision + 1 }]) {
      r.s.dispatch(command(m, 'PLACE', p, over));
      expect(r.s.state().draw).toEqual(m.draw);
    }
    r.s.dispatch(command(m, 'PLACE', p)); // positive control: the matching command acts
    expect(phaseOf(r)).toBe('Preview');
  });

  it('R14.7: placing A advances the context, so a second command built for the old context is stale', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    const old = r.s.state();
    const a = inCanvas(r, 200, 200);
    r.s.dispatch(command(old, 'PLACE', a)); // places A and changes the snap point
    const after = r.s.state();
    expect(after.context).toBeGreaterThan(old.context);
    r.s.dispatch(command(old, 'PLACE', { x: a.x + 100, y: a.y })); // old context: must not commit B
    expect(opsOf(r)).toHaveLength(0);
    expect(phaseOf(r)).toBe('Preview');
    r.s.dispatch(command(after, 'PLACE', { x: a.x + 100, y: a.y })); // current context commits
    expect(opsOf(r)).toHaveLength(1);
  });

  const PIPE: readonly TimerKind[] = ['face-lock', 'face-rest', 'audio-stall', 'work-zone', 'fusion-deadline', 'latch-clear'];

  it('pipeline timers with the current tag are forwarded; wrong generation or context is dropped', () => {
    fc.assert(fc.property(fc.constantFrom(...PIPE), fc.integer({ min: 1, max: 5 }), (timer, k) => {
      const r = live();
      const m = r.s.state();
      const good: Tag = { generation: m.generation, context: m.context, request: 7 };
      r.fx.length = 0;
      r.s.dispatch({ type: 'timer', tMs: ms(9000), timer, tag: good });
      expect(r.fx.some((e) => e.type === 'pipeline-timer' && e.timer === timer)).toBe(true);
      r.fx.length = 0;
      r.s.dispatch({ type: 'timer', tMs: ms(9001), timer, tag: { ...good, context: m.context - k } });
      r.s.dispatch({ type: 'timer', tMs: ms(9002), timer, tag: { ...good, generation: m.generation - k } });
      r.s.dispatch({ type: 'timer', tMs: ms(9003), timer, tag: { ...good, context: m.context + k } });
      expect(r.fx).toHaveLength(0);
      expect(r.s.state()).toEqual(m);
    }), RUNS);
  });

  it('a timer scheduled in a context that has since advanced is ignored after the layout change', () => {
    const r = live();
    const m = r.s.state();
    const tag: Tag = { generation: m.generation, context: m.context, request: 1 };
    act(r, { kind: 'select-tool', tool: 'Line' });
    send(r, 'PLACE', inCanvas(r, 200, 200)); // context advances (snap point changed)
    r.fx.length = 0;
    r.s.dispatch({ type: 'timer', tMs: ms(9000), timer: 'face-lock', tag });
    expect(r.fx).toHaveLength(0);
  });

  it('timer-request with a stale tag schedules nothing; a current tag schedules exactly one timer', () => {
    const r = live();
    const m = r.s.state();
    const good: Tag = { generation: m.generation, context: m.context, request: 3 };
    r.fx.length = 0;
    r.s.dispatch({ type: 'timer-request', tMs: ms(9000), timer: 'face-lock', tag: { ...good, generation: m.generation - 1 }, dueMs: ms(9120) });
    expect(r.fx).toHaveLength(0);
    r.s.dispatch({ type: 'timer-request', tMs: ms(9000), timer: 'face-lock', tag: good, dueMs: ms(9120) });
    expect(r.fx.filter((e) => e.type === 'schedule-timer')).toHaveLength(1);
  });

  it('a profile-result with an older generation is dropped', () => {
    const r = live(false);
    const m = r.s.state();
    r.s.dispatch({
      type: 'profile-result', tMs: ms(9000), persisted: true, profile: null,
      tag: { generation: m.generation - 1, context: m.context, request: 1 },
    });
    expect(r.s.state()).toEqual(m);
  });
});

// ---- layout change and resize ---------------------------------------------------------------------

describe('session: layout changes', () => {
  it('equal-geometry resize is a no-op: same mode, no effects, context and revision unchanged', () => {
    const r = live();
    const m = r.s.state();
    r.fx.length = 0;
    const same = { ...m.layout, revision: m.layout.revision + 5 };
    r.s.dispatch({ type: 'layout-changed', tMs: ms(9000), layout: same });
    expect(r.s.state()).toEqual(m);
    expect(r.fx).toHaveLength(0);
  });

  it('a resize with different geometry advances the context, bumps the revision and syncs the pipeline', () => {
    const r = live();
    const m = r.s.state();
    r.fx.length = 0;
    const next = layoutSnapshot('Voice Studio', { width: 1280, height: 720 }, MIN_TARGET_PX, m.layout.revision + 1, null);
    r.s.dispatch({ type: 'layout-changed', tMs: ms(9000), layout: next });
    const after = r.s.state();
    expect(after.layout.bounds).toEqual({ width: 1280, height: 720 });
    expect(after.layout.revision).toBeGreaterThan(m.layout.revision);
    expect(after.context).toBe(m.context + 1);
    const cancel = r.fx.find((e) => e.type === 'cancel-timers');
    const sync = r.fx.find((e) => e.type === 'sync-context');
    expect(cancel).toEqual({ type: 'cancel-timers', context: m.context });
    expect(sync).toBeDefined();
    if (sync !== undefined && sync.type === 'sync-context') expect(sync.context).toBe(m.context + 1);
  });

  it('after a real resize a command from the earlier layout revision is stale (R14.7)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    const old = r.s.state();
    const next = layoutSnapshot('Voice Studio', { width: 1500, height: 800 }, MIN_TARGET_PX, old.layout.revision + 1, null);
    r.s.dispatch({ type: 'layout-changed', tMs: ms(9000), layout: next });
    r.s.dispatch(command(old, 'PLACE', inCanvas(r, 100, 100)));
    expect(phaseOf(r)).toBe('Armed');
  });

  it('property: any number of equal-geometry layout events leaves the mode unchanged', () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 50 }), { minLength: 1, maxLength: 6 }), (bumps) => {
      const r = live();
      const m = r.s.state();
      r.fx.length = 0;
      for (const b of bumps) {
        r.s.dispatch({ type: 'layout-changed', tMs: ms(9000), layout: { ...m.layout, revision: m.layout.revision + b } });
      }
      expect(r.s.state()).toEqual(m);
      expect(r.fx).toHaveLength(0);
    }), RUNS);
  });
});

// ---- device lifecycle ------------------------------------------------------------------------------

describe('session: Start, Stop, Pause, Recentre', () => {
  it('R12.2: Start emits one start-media effect and enters `starting`; a second Start is a no-op', () => {
    const r = rig();
    act(r, { kind: 'start' });
    expect(r.s.state().availability).toBe('starting');
    expect(r.fx.filter((e) => e.type === 'start-media')).toHaveLength(1);
    act(r, { kind: 'start' });
    expect(r.fx.filter((e) => e.type === 'start-media')).toHaveLength(1);
  });

  it('R12.2: a successful media result leaves `stopped`; a failed one (R12.6) returns to `stopped` with the device error handled', () => {
    const ok = live();
    expect(ok.s.state().availability).not.toBe('stopped');
    expect(ok.s.state().availability).not.toBe('starting');

    const bad = rig();
    act(bad, { kind: 'start' });
    bad.s.dispatch({
      type: 'media-result', tMs: bad.now(), tag: startEffectTag(bad, 'start-media'),
      result: { ok: false, error: { device: 'camera', reason: 'denied' } },
    });
    expect(bad.s.state().availability).toBe('stopped');
    // Fixed controls stay operable without a camera (R8.5, R12.6): native Undo still works.
    act(bad, { kind: 'undo' });
    expect(bad.s.state().draw.ink.operations).toHaveLength(0);
  });

  it('R12.5: Stop advances the generation, emits stop-media, drops A and keeps the ink', () => {
    const r = live();
    commitLine(r, 1);
    armAndPlaceA(r, 'Line', inCanvas(r, 300, 300));
    const before = r.s.state();
    r.fx.length = 0;
    act(r, { kind: 'stop' });
    const after = r.s.state();
    expect(after.availability).toBe('stopped');
    expect(after.generation).toBeGreaterThan(before.generation);
    expect(r.fx.some((e) => e.type === 'stop-media')).toBe(true);
    expect(after.draw.phase.kind).not.toBe('Preview');
    expect(after.draw.ink.operations).toEqual(before.draw.ink.operations);
    expect(after.pointer.kind).toBe('Inactive');
  });

  it('R12.5: after Stop a command from the earlier generation never acts', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    const old = r.s.state();
    act(r, { kind: 'stop' });
    r.s.dispatch(command(old, 'PLACE', inCanvas(r, 100, 100)));
    expect(phaseOf(r)).not.toBe('Preview');
  });

  it('R12.5: a late media-result `started` for a superseded request frees the device with stop-media', () => {
    const r = rig();
    act(r, { kind: 'start' });
    const firstTag = startEffectTag(r, 'start-media');
    act(r, { kind: 'stop' });
    r.fx.length = 0;
    r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: firstTag, result: { ok: true, value: 'started' } });
    expect(r.fx.some((e) => e.type === 'stop-media')).toBe(true);
    expect(r.s.state().availability).toBe('stopped');
  });

  it('R8.6: Pause enters Rest_State, discards the preview, keeps the ink; Stopped session ignores Pause', () => {
    const r = live();
    commitLine(r, 1);
    armAndPlaceA(r, 'Circle', inCanvas(r, 300, 300));
    act(r, { kind: 'pause' });
    expect(r.s.state().availability).toBe('Rest');
    expect(phaseOf(r)).not.toBe('Preview');
    expect(opsOf(r)).toHaveLength(1);

    const s = rig();
    act(s, { kind: 'pause' });
    expect(s.s.state().availability).toBe('stopped');
  });

  it('R8.6: Pause through the control is the same as the native action', () => {
    const a = live(); const b = live();
    send(a, 'PLACE', centreOfControl(a, CONTROL.pause));
    act(b, { kind: 'pause' });
    expect(a.s.state().availability).toBe('Rest');
    expect(b.s.state().availability).toBe('Rest');
  });

  it('R13.9: Recentre emits measure-centre and a centre-deadline of RECENTRE_TIMEOUT_MS; a second request while pending is ignored', () => {
    const r = live();
    r.fx.length = 0;
    const t0 = ms(30000);
    r.s.dispatch({ type: 'native-action', tMs: t0, action: { kind: 'recentre' } });
    expect(r.fx.filter((e) => e.type === 'measure-centre')).toHaveLength(1);
    const dl = r.fx.find((e) => e.type === 'schedule-timer' && e.timer === 'centre-deadline');
    expect(dl).toBeDefined();
    if (dl !== undefined && dl.type === 'schedule-timer') expect(dl.dueMs - t0).toBe(RECENTRE_TIMEOUT_MS);
    r.fx.length = 0;
    r.s.dispatch({ type: 'native-action', tMs: ms(30100), action: { kind: 'recentre' } });
    expect(r.fx).toHaveLength(0);
  });

  it('R13.9: a successful centre result sets the neutral pose and advances the context; a stale one does nothing', () => {
    const r = live();
    r.fx.length = 0;
    act(r, { kind: 'recentre' });
    const measure = r.fx.find((e) => e.type === 'measure-centre');
    if (measure === undefined || measure.type !== 'measure-centre') throw new Error('no measure-centre effect');
    const ctx = r.s.state().context;
    r.fx.length = 0;
    r.s.dispatch({
      type: 'centre-result', tMs: ms(31000), tag: { ...measure.tag, request: measure.tag.request + 50 },
      result: { ok: true, value: { yaw: 0, pitch: 0 } as never },
    });
    expect(r.fx).toHaveLength(0);
    expect(r.s.state().context).toBe(ctx);
    r.s.dispatch({
      type: 'centre-result', tMs: ms(31001), tag: measure.tag,
      result: { ok: true, value: { yaw: 0.1, pitch: -0.1 } as never },
    });
    expect(r.fx.some((e) => e.type === 'set-neutral')).toBe(true);
    expect(r.s.state().context).toBeGreaterThan(ctx);
  });

  it('Recentre is not available while stopped', () => {
    const r = rig();
    act(r, { kind: 'recentre' });
    expect(r.fx.filter((e) => e.type === 'measure-centre')).toHaveLength(0);
  });
});

// ---- Stop Camera and Mic placement through the session layout (R8.8) --------------------------------

describe('session: layout exposed by the session', () => {
  // Feature: vocal-joystick, Property 18: Layout and hover
  // Validates: R7.3, R8.8
  it('R8.8: stop-camera-mic keeps one Min_Target_Px from every other target on both screens', () => {
    for (const hasProfile of [true, false]) {
      const m = rig(hasProfile).s.state();
      const stop = m.layout.targets.find((t) => t.id === CONTROL.stop)!.rect;
      for (const t of m.layout.targets) {
        if (t.id === CONTROL.stop) continue;
        const gapX = Math.max(t.rect.x - (stop.x + stop.width), stop.x - (t.rect.x + t.rect.width), 0);
        const gapY = Math.max(t.rect.y - (stop.y + stop.height), stop.y - (t.rect.y + t.rect.height), 0);
        expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(MIN_TARGET_PX);
      }
    }
  });
});

// ---- FIFO session ----------------------------------------------------------------------------------

describe('session: reentrant dispatch is FIFO', () => {
  it('an event dispatched from an effect listener is queued, not nested, and processed after the current one', () => {
    const r = rig();
    const seenStatesInListener: string[] = [];
    r.s.effects((e) => {
      if (e.type === 'start-media') {
        r.s.dispatch({ type: 'media-result', tMs: ms(2000), tag: e.tag, result: { ok: true, value: 'started' } });
        seenStatesInListener.push(r.s.state().availability); // the inner event has not run yet
      }
    });
    act(r, { kind: 'start' });
    expect(seenStatesInListener).toEqual(['starting']);
    expect(r.s.state().availability).toBe('waiting'); // processed once the outer dispatch drained the queue
  });

  it('effects are delivered in emission order to every listener and an unsubscribed listener hears nothing', () => {
    const r = rig();
    const a: string[] = []; const b: string[] = [];
    const offA = r.s.effects((e) => { a.push(e.type); });
    r.s.effects((e) => { b.push(e.type); });
    act(r, { kind: 'start' });
    expect(a).toEqual(b);
    expect(a).toEqual(['start-media']);
    offA();
    act(r, { kind: 'stop' });
    expect(a).toEqual(['start-media']);
    expect(b.length).toBeGreaterThan(1);
  });

  it('a throwing listener does not wedge the queue (later dispatches still run)', () => {
    const r = rig();
    const off = r.s.effects(() => { throw new Error('listener failed'); });
    expect(() => act(r, { kind: 'start' })).toThrow();
    off();
    act(r, { kind: 'stop' });
    expect(r.s.state().availability).toBe('stopped');
  });
});

// ---- closed transition is pure --------------------------------------------------------------------

describe('transition: pure and closed', () => {
  it('does not mutate its input mode and returns the same mode object for ignored events', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 3 }), (k) => {
      const r = live();
      commitLine(r, k);
      const m = r.s.state();
      const snapshot = JSON.stringify(m);
      const t = transition(m, { type: 'native-action', tMs: ms(7000), action: { kind: 'undo' } });
      expect(JSON.stringify(m)).toBe(snapshot);
      expect(t.mode.draw.ink.operations).toHaveLength(0);
      const ignored = transition(m, command(m, 'PLACE', emptyPoint(r))); // a point in no hit area (debate v5)
      expect(ignored.mode).toEqual(m);
      expect(ignored.effects).toHaveLength(0);
    }), RUNS);
  });

  it('is deterministic: the same mode and event give equal results', () => {
    const r = live();
    const m = r.s.state();
    const e: AppEvent = { type: 'native-action', tMs: ms(7000), action: { kind: 'recentre' } };
    expect(transition(m, e)).toEqual(transition(m, e));
  });
});
