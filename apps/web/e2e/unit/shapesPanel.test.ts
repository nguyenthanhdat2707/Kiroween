// v5-T8 [test] - the "Hình mẫu" shapes panel, voice shape names and the "Hình mẫu" control face.
// Validates: docs/spec-debate/v5/DECISION-shapes.md "Picking a shape hands-free" (panel cells >= 130 x 100 px at
//            1366 x 768 plus a "Đóng" cell; background targets inert while open; a cell arms its tool and closes the
//            panel; "hủy"/Hủy/Undo control/cancel close it; Stop keeps working; the face shows the armed shape's name),
//            "Voice (Words mode)" (every shape name with or without "hình", "bầu dục", "quả bí ngô"; with a size it
//            draws at once centred at the latched point, without one it arms with A at the cursor; "hình mẫu" opens
//            the panel) and debate v5 §6 (opening lifts an open pencil stroke, never loses it).
// Interface source: apps/web/src/{layout/index,core/commandTable,core/session,model/voiceIntent,app}.ts.
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { CONSTANTS } from '@vj/dsp';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, TargetId } from '@vj/contracts';
import { SHAPE_TOOLS, STAMP_TOOLS } from '../../src/model/index.ts';
import type { AppEffect, AppEvent, ShapeTool, Tag, UiAction } from '../../src/model/index.ts';
import { controlFaces } from '../../src/app.ts';
import { PALETTE, createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { overlayTarget, parseOverlayTarget, resolve } from '../../src/core/commandTable.ts';
import type { TableState } from '../../src/core/commandTable.ts';
import { CONTROL, SHAPES_CLOSE, STUDIO_TOOLBAR, centreOf, hitTest, layoutTargets, shapeTarget } from '../../src/layout/index.ts';
import { PX_PER_CM } from '../../src/draw/model/voiceShapes.ts';
import { STAMPS, stampBounds, stampOf } from '../../src/draw/model/stamps.ts';
import { VOICE_GRAMMAR, parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const { MIN_TARGET_PX } = CONSTANTS.ui;
const ms = (n: number): MonoMs => n as MonoMs;

// ---- rig (same shape as freehandSession.test.ts) -----------------------------------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs; skipTo(t: number): void }

function live(stage: Bounds = STAGE): Rig {
  const s = createSession(stage, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  const r: Rig = { s, fx, now: () => ms((t += 10)), skipTo: (to) => { t = Math.max(t, to); } };
  s.dispatch({ type: 'native-action', tMs: r.now(), action: { kind: 'start' } });
  const start = fx.findLast((e): e is Extract<AppEffect, { type: 'start-media' }> => e.type === 'start-media');
  if (start === undefined) throw new Error('no start-media effect');
  const tag: Tag = start.tag;
  s.dispatch({ type: 'media-result', tMs: r.now(), tag, result: { ok: true, value: 'started' } });
  return r;
}

const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: r.now(), action }); };
/** v9 A: the pen goes down PEN_DOWN_DELAY_MS after the command. Face found, advance the clock to the due time and fire the timer, as the shell clock does. */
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
const click = (r: Rig, p: Point): void => act(r, { kind: 'place', position: p });
const say = (r: Rig, text: string, at: Point | null): void => {
  const event: AppEvent = {
    type: 'spoken', tMs: r.now(), value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() },
  };
  r.s.dispatch(event);
};
/** A fresh-ID command built against the CURRENT context and layout revision (as historySession.test.ts). */
let nextId = 0;
const command = (r: Rig, command: 'PLACE' | 'CANCEL' | 'CLUTCH', at: Point, source: 'voice' | 'mouth' = 'voice'): void => {
  const tMs = r.now();
  const m = r.s.state();
  r.s.dispatch({
    type: 'command', tMs,
    value: {
      id: ++nextId, context: m.context, layoutRevision: m.layout.revision,
      tMs, onsetMs: ms(tMs - 50), command, source, rawPosition: at, latchedPosition: at, targetId: null,
    },
  });
};
const stroke = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };

const mode = (r: Rig) => r.s.state();
const canvasOf = (r: Rig) => mode(r).layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const fracCanvas = (r: Rig, fx: number, fy: number): Point => inCanvas(r, fx * canvasOf(r).width, fy * canvasOf(r).height);
const localOf = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });
const opsOf = (r: Rig) => mode(r).draw.ink.operations;
const ids = (r: Rig): TargetId[] => mode(r).layout.targets.map((t) => t.id);
const targetRect = (r: Rig, id: TargetId) => {
  const t = mode(r).layout.targets.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return t.rect;
};
const centreOfTarget = (r: Rig, id: TargetId): Point => centreOf(targetRect(r, id));
const feedbackOf = (r: Rig) => r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');

const CELL_IDS: readonly TargetId[] = [...SHAPE_TOOLS.map(shapeTarget), SHAPES_CLOSE];

/** Open the panel by clicking the "Hình mẫu" control, like the head pointer does. */
function openByClick(r: Rig): void {
  click(r, centreOfTarget(r, CONTROL.shapes));
  expect(mode(r).overlay.kind).toBe('Shapes');
}

// ---- layout -----------------------------------------------------------------------------------------------------

describe('panel layout (DECISION-shapes "Picking a shape hands-free")', () => {
  it('"Hình mẫu" is a top-row control placed after Bút chì (Free)', () => {
    const i = STUDIO_TOOLBAR.indexOf(CONTROL.shapes);
    expect(i).toBeGreaterThan(-1);
    expect(STUDIO_TOOLBAR[i - 1]).toBe(CONTROL.free);
    expect(ids(live())).toContain(CONTROL.shapes);
  });

  it('at 1366x768 every cell is >= 130 x 100, inside the stage, and cells do not overlap', () => {
    const r = live();
    openByClick(r);
    const rects = CELL_IDS.map((id) => ({ id, rect: targetRect(r, id) }));
    expect(rects).toHaveLength(16); // 14 stamps + curve + Đóng
    for (const { id, rect } of rects) {
      expect(rect.width, id).toBeGreaterThanOrEqual(130);
      expect(rect.height, id).toBeGreaterThanOrEqual(100);
      expect(rect.x, id).toBeGreaterThanOrEqual(0);
      expect(rect.y, id).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width, id).toBeLessThanOrEqual(STAGE.width);
      expect(rect.y + rect.height, id).toBeLessThanOrEqual(STAGE.height);
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!.rect; const b = rects[j]!.rect;
        const apart = a.x + a.width <= b.x + 1e-9 || b.x + b.width <= a.x + 1e-9
          || a.y + a.height <= b.y + 1e-9 || b.y + b.height <= a.y + 1e-9;
        expect(apart, `${rects[i]!.id} vs ${rects[j]!.id}`).toBe(true);
      }
    }
  });

  it('at 1366x768 the panel is 6 columns x 3 rows of 180 x 112 cells (16 cells, more than 15)', () => {
    const r = live();
    openByClick(r);
    const rects = CELL_IDS.map((id) => targetRect(r, id));
    for (const rect of rects) {
      expect(rect.width).toBe(180);
      expect(rect.height).toBe(112);
    }
    expect(new Set(rects.map((q) => q.x)).size).toBe(6);
    expect(new Set(rects.map((q) => q.y)).size).toBe(3);
  });

  it('at 1280x720 with PALETTE every panel cell lies inside the canvas', () => {
    const stage: Bounds = { width: 1280, height: 720 };
    const base = layoutTargets('Voice Studio', stage, MIN_TARGET_PX, PALETTE);
    const canvas = base.find((t) => t.id === 'canvas')!.rect;
    const panel = layoutTargets('Voice Studio', stage, MIN_TARGET_PX, PALETTE, { kind: 'Shapes' })
      .filter((t) => CELL_IDS.includes(t.id));
    expect(panel).toHaveLength(CELL_IDS.length);
    for (const { id, rect } of panel) {
      expect(rect.x, id).toBeGreaterThanOrEqual(canvas.x);
      expect(rect.y, id).toBeGreaterThanOrEqual(canvas.y);
      expect(rect.x + rect.width, id).toBeLessThanOrEqual(canvas.x + canvas.width);
      expect(rect.y + rect.height, id).toBeLessThanOrEqual(canvas.y + canvas.height);
    }
  });

  it('property: at any stage from 1280x720 up, no cell is smaller than 130 x 100', () => {
    fc.assert(fc.property(fc.integer({ min: 1280, max: 2560 }), fc.integer({ min: 720, max: 1440 }), (width, height) => {
      const r = live({ width, height });
      openByClick(r);
      for (const id of CELL_IDS) {
        const rect = targetRect(r, id);
        expect(rect.width, `${id} @${width}x${height}`).toBeGreaterThanOrEqual(130);
        expect(rect.height, `${id} @${width}x${height}`).toBeGreaterThanOrEqual(100);
      }
    }), { numRuns: 30, seed: 42 });
  });

  it('while open, only the 14 shape cells, Đóng and Stop exist for pointing (no canvas, no top or bottom row)', () => {
    const r = live();
    openByClick(r);
    expect([...ids(r)].sort()).toEqual([...CELL_IDS, CONTROL.stop].sort());
    expect(ids(r)).not.toContain('canvas');
    expect(ids(r)).not.toContain(CONTROL.line);
  });

  it('closing restores exactly the layout targets of before', () => {
    const r = live();
    const before = ids(r);
    openByClick(r);
    click(r, centreOfTarget(r, SHAPES_CLOSE));
    expect(mode(r).overlay.kind).toBe('None');
    expect(ids(r)).toEqual(before);
  });
});

// ---- the table: background targets are inert ------------------------------------------------------------------------

describe('commandTable with the Shapes overlay open', () => {
  const S: TableState = { pointer: 'Tracking', draw: 'Move', overlay: 'Shapes', inputMode: 'Voice' };

  it('PLACE acts only on a shape cell, Đóng and Stop; any other target is a background target', () => {
    for (const tool of SHAPE_TOOLS) {
      expect(resolve(S, 'PLACE', 'native', shapeTarget(tool)), tool).toEqual({ kind: 'activate', target: shapeTarget(tool) });
    }
    expect(resolve(S, 'PLACE', 'native', SHAPES_CLOSE)).toEqual({ kind: 'activate', target: SHAPES_CLOSE });
    expect(resolve(S, 'PLACE', 'native', CONTROL.stop)).toEqual({ kind: 'activate', target: CONTROL.stop });
    for (const id of [CONTROL.line, CONTROL.free, CONTROL.shapes, CONTROL.undo, CONTROL.export, CONTROL.pause, CONTROL.lock,
      'canvas', 'control:menu:close', 'control:history:0'] as const) {
      expect(resolve(S, 'PLACE', 'native', id), id).toMatchObject({ kind: 'none' });
    }
    expect(resolve(S, 'PLACE', 'native', null)).toMatchObject({ kind: 'none' });
  });

  it('CANCEL closes the overlay; CLUTCH does nothing while it is open', () => {
    expect(resolve(S, 'CANCEL', 'native', null)).toEqual({ kind: 'close-overlay' });
    expect(resolve(S, 'CANCEL', 'voice', null)).toEqual({ kind: 'close-overlay' });
    expect(resolve(S, 'CLUTCH', 'voice', null)).toMatchObject({ kind: 'none' });
  });

  it('a shape cell id is inert when the overlay is closed or is another one', () => {
    for (const overlay of ['None', 'Menu', 'History'] as const) {
      expect(resolve({ ...S, overlay }, 'PLACE', 'native', shapeTarget('Star')), overlay).toMatchObject({ kind: 'none' });
    }
  });

  it('cell ids round-trip through overlayTarget / parseOverlayTarget; unknown shape ids are not cells', () => {
    for (const tool of SHAPE_TOOLS) {
      expect(parseOverlayTarget(shapeTarget(tool))).toEqual({ overlay: 'Shapes', cell: 'tool', tool });
      expect(overlayTarget({ overlay: 'Shapes', cell: 'tool', tool })).toBe(shapeTarget(tool));
    }
    expect(parseOverlayTarget(SHAPES_CLOSE)).toEqual({ overlay: 'Shapes', cell: 'close' });
    expect(overlayTarget({ overlay: 'Shapes', cell: 'close' })).toBe(SHAPES_CLOSE);
    expect(parseOverlayTarget('control:shapes:Nope')).toBeNull();
    expect(parseOverlayTarget('control:shapes')).toBeNull(); // the top-row button itself is not a cell
  });
});

// ---- session: opening, picking, closing ------------------------------------------------------------------------------

describe('session: background targets are inert while the panel is open', () => {
  /** Centre of every top-row and bottom-row (dock) control of the closed layout. */
  function backgroundCentres(r: Rig): Point[] {
    return mode(r).layout.targets.filter((t) => t.id !== 'canvas' && t.id !== CONTROL.stop && t.id !== CONTROL.shapes)
      .map((t) => centreOf(t.rect));
  }

  it('the closed layout really has top-row and bottom-row targets outside the canvas (so the next tests are not vacuous)', () => {
    const r = live();
    const c = canvasOf(r);
    const centres = backgroundCentres(r);
    expect(centres.length).toBeGreaterThan(12);
    expect(centres.some((p) => p.y < c.y)).toBe(true);
    expect(centres.some((p) => p.y > c.y + c.height)).toBe(true);
    // Control: the same click on the closed layout acts.
    click(r, centreOfTarget(r, CONTROL.line));
    expect(mode(r).draw.phase).toEqual({ kind: 'Armed', tool: 'Line' });
  });

  it('native place on every top-row or bottom-row position changes nothing', () => {
    const r = live();
    const centres = backgroundCentres(r);
    // A stamp on the canvas, so "changes nothing" includes the history.
    act(r, { kind: 'select-tool', tool: 'Star' });
    click(r, inCanvas(r, 300, 200));
    click(r, inCanvas(r, 380, 280));
    expect(opsOf(r)).toHaveLength(1);
    openByClick(r);
    const before = mode(r);
    const fxBefore = r.fx.length;
    for (const p of centres) {
      expect(hitTest(p, mode(r).layout), `${p.x},${p.y}`).toBeNull();
      click(r, p);
      expect(mode(r)).toEqual(before);
    }
    click(r, inCanvas(r, 2, 2)); // the empty canvas corner is not a target either
    expect(mode(r)).toEqual(before);
    expect(r.fx.length).toBe(fxBefore); // no export, no stop, no feedback
  });

  it('a voice or mouth PLACE command at those positions changes nothing', () => {
    for (const source of ['voice', 'mouth'] as const) {
      const control = live();
      const r = live();
      if (source === 'mouth') { act(control, { kind: 'set-input-mode', mode: 'Voice_Rest' }); act(r, { kind: 'set-input-mode', mode: 'Voice_Rest' }); }
      // Control: the same command on the Line control acts when the panel is closed (so "nothing" is not just "ignored").
      command(control, 'PLACE', centreOfTarget(control, CONTROL.line), source);
      expect(mode(control).draw.phase, source).toEqual({ kind: 'Armed', tool: 'Line' });

      const centres = backgroundCentres(r);
      openByClick(r);
      const before = mode(r);
      for (const p of centres) command(r, 'PLACE', p, source);
      expect(mode(r), source).toEqual(before);
    }
  });

  it('other native actions (pause, export, recentre, redo, select-tool, colour, width) are ignored while open', () => {
    const r = live();
    openByClick(r);
    const before = mode(r);
    for (const a of [{ kind: 'pause' }, { kind: 'export' }, { kind: 'recentre' }, { kind: 'redo' }, { kind: 'history' },
      { kind: 'select-tool', tool: 'Line' }, { kind: 'select-colour', colour: '#DC2626' }, { kind: 'select-width', widthPx: 16 },
      { kind: 'clutch' }] satisfies UiAction[]) {
      act(r, a);
      expect(mode(r), a.kind).toEqual(before);
    }
  });
});

describe('session: a cell arms its tool and closes the panel', () => {
  it.each(SHAPE_TOOLS.map((t) => [t]))('cell %s: click arms it, panel closes, canvas and top row are back', (tool: ShapeTool) => {
    const r = live();
    openByClick(r);
    click(r, centreOfTarget(r, shapeTarget(tool)));
    expect(mode(r).draw.phase).toEqual({ kind: 'Armed', tool });
    expect(mode(r).overlay.kind).toBe('None');
    expect(ids(r)).toContain('canvas');
    expect(ids(r)).toContain(CONTROL.line);
    expect(ids(r)).not.toContain(SHAPES_CLOSE);
    expect(opsOf(r)).toHaveLength(0);
  });

  it('a PLACE command on a cell arms it too, from voice (Voice mode) and from the silent confirm (Voice_Rest mode)', () => {
    for (const source of ['voice', 'mouth'] as const) {
      const r = live();
      // The table hears voice only in Voice mode and the mouth only in Voice_Rest (commandTable `heard`).
      if (source === 'mouth') act(r, { kind: 'set-input-mode', mode: 'Voice_Rest' });
      openByClick(r);
      command(r, 'PLACE', centreOfTarget(r, shapeTarget('Heart')), source);
      expect(mode(r).draw.phase, source).toEqual({ kind: 'Armed', tool: 'Heart' });
      expect(mode(r).overlay.kind, source).toBe('None');
    }
  });

  it('picking a cell keeps the ink (colour, width, finished shapes)', () => {
    const r = live();
    act(r, { kind: 'select-colour', colour: '#DC2626' });
    act(r, { kind: 'select-width', widthPx: 16 });
    openByClick(r);
    click(r, centreOfTarget(r, shapeTarget('Ghost')));
    expect(mode(r).draw.ink.colour).toBe('#DC2626');
    expect(mode(r).draw.ink.widthPx).toBe(16);
  });

  it('then the stamp is drawn at once with the two-point gesture (centre, size)', () => {
    const r = live();
    openByClick(r);
    click(r, centreOfTarget(r, shapeTarget('Pumpkin')));
    const a = inCanvas(r, 400, 250);
    click(r, a);
    click(r, { x: a.x + 70, y: a.y + 30 });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Pumpkin');
  });
});

describe('session: closing the panel', () => {
  const armedLine = (): Rig => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    click(r, inCanvas(r, 300, 200));
    click(r, inCanvas(r, 420, 220));
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'select-tool', tool: 'Circle' });
    return r;
  };
  const expectClosedKeepingInk = (r: Rig, name: string): void => {
    expect(mode(r).overlay.kind, name).toBe('None');
    expect(opsOf(r), `${name}: a finished shape is never deleted by closing`).toHaveLength(1);
    expect(ids(r), name).toContain('canvas');
  };

  it('the Close cell closes it and keeps the armed tool', () => {
    const r = armedLine();
    openByClick(r);
    click(r, centreOfTarget(r, SHAPES_CLOSE));
    expectClosedKeepingInk(r, 'Close');
    expect(mode(r).draw.phase).toEqual({ kind: 'Armed', tool: 'Circle' });
  });

  it('the spoken "hủy" closes it', () => {
    const r = armedLine();
    openByClick(r);
    say(r, 'hủy', inCanvas(r, 100, 100));
    expectClosedKeepingInk(r, 'hủy');
    expect(feedbackOf(r).at(-1)!.tone).toBe('ok');
  });

  it('the Undo control (Cancel while the panel is open) closes it instead of deleting a shape', () => {
    const r = armedLine();
    openByClick(r);
    act(r, { kind: 'undo' });
    expectClosedKeepingInk(r, 'undo');
  });

  it('a native cancel closes it', () => {
    const r = armedLine();
    openByClick(r);
    act(r, { kind: 'cancel' });
    expectClosedKeepingInk(r, 'cancel');
  });

  it('the CANCEL command (oo) closes it, from voice and from the mouth source', () => {
    for (const source of ['voice', 'mouth'] as const) {
      const r = armedLine();
      openByClick(r);
      command(r, 'CANCEL', inCanvas(r, 100, 100), source);
      // The mouth source only confirms (table: a silent open-close is only ever a PLACE), so only voice closes.
      if (source === 'voice') expectClosedKeepingInk(r, 'oo');
      else expect(mode(r).overlay.kind, 'mouth CANCEL is ignored by the table').toBe('Shapes');
    }
  });

  it('the Undo control face reads Cancel while the panel is open', () => {
    const r = live();
    openByClick(r);
    expect(controlFaces(mode(r), false).get(CONTROL.undo)?.label).toBe('Cancel');
  });

  it('Stop still works while the panel is open: click on Stop stops the devices and closes the panel', () => {
    const r = live();
    openByClick(r);
    const before = r.fx.filter((e) => e.type === 'stop-media').length;
    click(r, centreOfTarget(r, CONTROL.stop));
    expect(mode(r).availability).toBe('stopped');
    expect(mode(r).overlay.kind).toBe('None');
    expect(r.fx.filter((e) => e.type === 'stop-media').length).toBe(before + 1);
  });

  it('Stop by the native stop action also works while open', () => {
    const r = live();
    openByClick(r);
    act(r, { kind: 'stop' });
    expect(mode(r).availability).toBe('stopped');
    expect(mode(r).overlay.kind).toBe('None');
  });
});

describe('session: opening the panel', () => {
  it('lifts an open pencil stroke and keeps it as one finished Operation', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'bút chì', p);
    settlePenDown(r);
    expect(mode(r).draw.phase.kind).toBe('Preview');
    stroke(r, { x: p.x + 10, y: p.y + 4 });
    stroke(r, { x: p.x + 24, y: p.y + 9 });
    stroke(r, { x: p.x + 40, y: p.y + 20 });
    openByClick(r);
    expect(mode(r).draw.phase).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
    expect(opsOf(r)[0]!.points!.length).toBeGreaterThanOrEqual(4);
  });

  it('a stroke too short to keep is dropped, not committed (and does not block opening)', () => {
    const r = live();
    say(r, 'bút chì', inCanvas(r, 300, 200)); // only the start point, once the pen-down countdown ends
    settlePenDown(r);
    expect(mode(r).draw.phase.kind).toBe('Preview');
    act(r, { kind: 'shapes' });
    expect(mode(r).overlay.kind).toBe('Shapes');
    expect(mode(r).draw.phase).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('an armed tool stays armed while the panel is open and after Đóng', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Rect' });
    act(r, { kind: 'shapes' });
    expect(mode(r).draw.phase).toEqual({ kind: 'Armed', tool: 'Rect' });
    click(r, centreOfTarget(r, SHAPES_CLOSE));
    expect(mode(r).draw.phase).toEqual({ kind: 'Armed', tool: 'Rect' });
  });

  it('opening is refused while the cursor is locked (Held) and before the devices run', () => {
    const r = live();
    say(r, 'giữ', inCanvas(r, 200, 150));
    expect(mode(r).pointer.kind).toBe('Held');
    act(r, { kind: 'shapes' });
    expect(mode(r).overlay.kind).toBe('None');

    const stopped = createSession(STAGE, true);
    stopped.dispatch({ type: 'native-action', tMs: ms(1), action: { kind: 'shapes' } });
    expect(stopped.state().overlay.kind).toBe('None');
  });
});

// ---- the "Hình mẫu" control face and the cell faces ----------------------------------------------------------------

describe('control faces', () => {
  it('unarmed, the control reads "Shapes"', () => {
    const r = live();
    const f = controlFaces(mode(r), false).get(CONTROL.shapes);
    expect(f?.label).toBe('Shapes');
    expect(f?.pressed ?? false).toBe(false);
  });

  it.each(SHAPE_TOOLS.map((t) => [t]))('armed with %s, the control shows its name and is pressed', (tool: ShapeTool) => {
    const r = live();
    act(r, { kind: 'select-tool', tool });
    const name = stampOf(tool)?.name ?? 'Curve';
    for (const words of [false, true]) {
      const f = controlFaces(mode(r), words).get(CONTROL.shapes);
      expect(f?.label, `${tool} words=${words}`).toBe(name);
      expect(f?.pressed, tool).toBe(true);
    }
    // Still the stamp's name once point A is placed (Preview), also with the guide off.
    click(r, inCanvas(r, 300, 200));
    expect(controlFaces(mode(r), false, false).get(CONTROL.shapes)?.label).toBe(name);
  });

  it('with another tool armed the control stays "Shapes"', () => {
    const r = live();
    for (const tool of ['Line', 'Circle', 'Rect', 'Free'] as const) {
      act(r, { kind: 'select-tool', tool });
      expect(controlFaces(mode(r), false).get(CONTROL.shapes)?.label, tool).toBe('Shapes');
    }
  });

  it('while the panel is open every cell has a face: the shape name and a thumbnail; Close has a label', () => {
    const r = live();
    openByClick(r);
    const faces = controlFaces(mode(r), false);
    for (const s of STAMPS) {
      const f = faces.get(shapeTarget(s.id));
      expect(f?.label, s.id).toBe(s.name);
      expect(f?.thumbnail, s.id).toBe(s.id);
    }
    expect(faces.get(shapeTarget('Curve'))?.label).toBe('Curve');
    expect(faces.get(shapeTarget('Curve'))?.thumbnail).toBe('Curve');
    expect(faces.get(SHAPES_CLOSE)?.label).toBe('Close');
    expect(faces.get(CONTROL.stop)?.label).toBe('Stop');
  });

  it('the cell faces exist for every layout target while open (R7.3: every target is drawn)', () => {
    const r = live();
    openByClick(r);
    const faces = controlFaces(mode(r), false);
    for (const t of mode(r).layout.targets) expect(faces.has(t.id), t.id).toBe(true);
  });
});

// ---- voice -----------------------------------------------------------------------------------------------------------

const NAMES: ReadonlyArray<readonly [phrase: string, shape: string]> = [
  ['tam giác', 'triangle'], ['elip', 'ellipse'], ['bầu dục', 'ellipse'], ['ngôi sao', 'star'], ['trái tim', 'heart'],
  ['hình thoi', 'diamond'], ['lục giác', 'hexagon'], ['mũi tên', 'arrow'], ['mặt trăng', 'crescent'],
  ['đám mây', 'cloud'], ['bí ngô', 'pumpkin'], ['quả bí ngô', 'pumpkin'], ['con ma', 'ghost'], ['quả táo', 'apple'],
  ['quả cam', 'orange'], ['đường cong', 'curve'],
];
/** Every phrase that must parse: the name, and the name with "hình" in front (except "hình thoi", which has it). */
const PHRASES: ReadonlyArray<readonly [phrase: string, shape: string]> = NAMES.flatMap(([p, s]) =>
  p.startsWith('hình ') ? [[p, s] as const] : [[p, s] as const, [`hình ${p}`, s] as const]);
const DIGIT_WORD = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

describe('voice: shape names (Words mode)', () => {
  it.each(PHRASES)('"%s" parses to shape %s (no size)', (phrase, shape) => {
    expect(parseVoiceCommand(phrase)).toMatchObject({ ok: true, intent: { kind: 'shape', shape } });
  });

  it('the ASR grammar lists every phrase whole, "hình mẫu" included', () => {
    for (const [phrase] of PHRASES) expect(VOICE_GRAMMAR, phrase).toContain(phrase);
    expect(VOICE_GRAMMAR).toContain('hình mẫu');
  });

  it('"hình mẫu" parses to the shapes intent; "bút chì" is the pencil', () => {
    expect(parseVoiceCommand('hình mẫu')).toMatchObject({ ok: true, intent: { kind: 'shapes' } });
    expect(parseVoiceCommand('bút chì')).toMatchObject({ ok: true, intent: { kind: 'freehand' } });
  });

  it('a size after a stamp name is the height in cm ("phân"); the ellipse takes width and height', () => {
    fc.assert(fc.property(fc.constantFrom(...PHRASES.filter(([, s]) => s !== 'curve')), fc.integer({ min: 1, max: 9 }), ([phrase, shape], n) => {
      expect(parseVoiceCommand(`${phrase} ${DIGIT_WORD[n]} phân`)).toMatchObject({
        ok: true, intent: { kind: 'shape', shape, size: { value: n, unit: 'cm' } },
      });
    }), FC);
    expect(parseVoiceCommand('elip rộng bốn phân cao hai phân')).toMatchObject({
      ok: true, intent: { kind: 'shape', shape: 'ellipse', width: { value: 4, unit: 'cm' }, height: { value: 2, unit: 'cm' } },
    });
  });

  it('the curve takes no size and a wrong dimension word is refused, not guessed', () => {
    expect(parseVoiceCommand('đường cong ba phân')).toMatchObject({ ok: false });
    expect(parseVoiceCommand('tam giác rộng ba phân')).toMatchObject({ ok: false, reason: 'missing-dimension' });
  });

  it('chatter around a name is not a command (two command words in one utterance)', () => {
    expect(parseVoiceCommand('tam giác ngôi sao')).toMatchObject({ ok: false });
    expect(parseVoiceCommand('hôm nay trái tim')).toMatchObject({ ok: false });
  });
});

describe('voice: a shape with a size draws at once, centred at the latched point', () => {
  it('property: every stamp name x height 1..9 cm commits one Operation centred at the latched point', () => {
    fc.assert(fc.property(
      fc.constantFrom(...PHRASES.filter(([, s]) => s !== 'curve')), fc.integer({ min: 1, max: 9 }),
      fc.double({ min: 0.2, max: 0.8, noNaN: true }), fc.double({ min: 0.2, max: 0.8, noNaN: true }),
      ([phrase, shape], n, fx, fy) => {
        const r = live();
        const at = fracCanvas(r, fx, fy);
        say(r, `${phrase} ${DIGIT_WORD[n]} phân`, at);
        expect(opsOf(r)).toHaveLength(1);
        expect(mode(r).draw.phase).toEqual({ kind: 'Move' });
        const op = opsOf(r)[0]!;
        const stamp = STAMPS.find((s) => s.id.toLowerCase() === shape)!;
        expect(op.tool).toBe(stamp.id);
        const c = localOf(r, at);
        expect(op.a.x).toBeCloseTo(c.x, 6);
        expect(op.a.y).toBeCloseTo(c.y, 6);
        const box = stampBounds(stamp.id, op.a, op.b);
        expect(box.height).toBeCloseTo(n * PX_PER_CM, 6); // "<shape> n phân" = the box height
        expect(box.width).toBeCloseTo(stamp.aspect === 'free' ? n * PX_PER_CM : n * PX_PER_CM * stamp.ratio, 6);
        expect(box.x + box.width / 2).toBeCloseTo(c.x, 6);
        expect(box.y + box.height / 2).toBeCloseTo(c.y, 6);
        expect(op.colour).toBe(mode(r).draw.ink.colour);
        expect(op.widthPx).toBe(mode(r).draw.ink.widthPx);
        expect(feedbackOf(r).at(-1)!.tone).toBe('ok');
      }), { numRuns: 60, seed: 42 });
  });

  it('"elip rộng bốn phân cao hai phân" is a 4 x 2 cm ellipse centred at the latched point', () => {
    const r = live();
    const at = fracCanvas(r, 0.5, 0.5);
    say(r, 'elip rộng bốn phân cao hai phân', at);
    expect(opsOf(r)).toHaveLength(1);
    const op = opsOf(r)[0]!;
    const box = stampBounds('Ellipse', op.a, op.b);
    expect(box.width).toBeCloseTo(4 * PX_PER_CM, 6);
    expect(box.height).toBeCloseTo(2 * PX_PER_CM, 6);
    const c = localOf(r, at);
    expect(box.x + box.width / 2).toBeCloseTo(c.x, 6);
    expect(box.y + box.height / 2).toBeCloseTo(c.y, 6);
  });

  it('one undo step removes a voice-drawn stamp', () => {
    const r = live();
    say(r, 'trái tim ba phân', fracCanvas(r, 0.4, 0.4));
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('a size too small, or a pointer off the canvas, draws nothing and says so ("bad")', () => {
    const r = live();
    say(r, 'ngôi sao một phân', null); // no latched point
    say(r, 'ngôi sao một phân', { x: 2, y: 2 }); // outside the canvas
    expect(opsOf(r)).toHaveLength(0);
    expect(feedbackOf(r).filter((f) => f.tone === 'bad')).toHaveLength(2);
    expect(mode(r).draw.phase).toEqual({ kind: 'Move' });
  });
});

describe('voice: a shape without a size arms it with A at the cursor', () => {
  it.each(PHRASES.map((p) => [...p]))('"%s" arms %s with A at the latched point and commits nothing', (phrase, shape) => {
    const r = live();
    const at = fracCanvas(r, 0.35, 0.4);
    say(r, phrase, at);
    expect(opsOf(r)).toHaveLength(0);
    const ph = mode(r).draw.phase;
    expect(ph.kind).toBe('Preview');
    if (ph.kind !== 'Preview') return;
    expect(ph.tool.toLowerCase()).toBe(shape);
    expect(ph.a.x).toBeCloseTo(localOf(r, at).x, 6);
    expect(ph.a.y).toBeCloseTo(localOf(r, at).y, 6);
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
  });

  it('then a second PLACE (B) commits the stamp; the curve needs its end and its bend', () => {
    const r = live();
    const at = fracCanvas(r, 0.3, 0.3);
    say(r, 'quả táo', at);
    click(r, { x: at.x + 60, y: at.y + 50 });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Apple');

    const c = live();
    const start = fracCanvas(c, 0.2, 0.5);
    say(c, 'đường cong', start);
    click(c, { x: start.x + 200, y: start.y });
    expect(opsOf(c)).toHaveLength(0);
    click(c, { x: start.x + 100, y: start.y - 80 });
    expect(opsOf(c)).toHaveLength(1);
    expect(opsOf(c)[0]).toMatchObject({ tool: 'Curve' });
    expect(opsOf(c)[0]!.control).toEqual({ x: localOf(c, start).x + 100, y: localOf(c, start).y - 80 });
  });

  it('without a usable latched point nothing is armed', () => {
    const r = live();
    say(r, 'con ma', null);
    say(r, 'con ma', { x: 2, y: 2 });
    expect(mode(r).draw.phase).toEqual({ kind: 'Move' });
    expect(feedbackOf(r).filter((f) => f.tone === 'bad')).toHaveLength(2);
  });
});

describe('voice: "hình mẫu" and the open panel', () => {
  it('"hình mẫu" opens the panel and its guide feedback is "info"', () => {
    const r = live();
    say(r, 'hình mẫu', fracCanvas(r, 0.5, 0.5));
    expect(mode(r).overlay.kind).toBe('Shapes');
    expect([...ids(r)].sort()).toEqual([...CELL_IDS, CONTROL.stop].sort());
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
  });

  it('"hình mẫu" with the cursor locked does not open the panel', () => {
    const r = live();
    say(r, 'giữ', inCanvas(r, 200, 150));
    say(r, 'hình mẫu', inCanvas(r, 200, 150));
    expect(mode(r).overlay.kind).toBe('None');
  });

  it('while open, a spoken shape name does not arm or draw: it points to the panel (info)', () => {
    const r = live();
    say(r, 'hình mẫu', fracCanvas(r, 0.5, 0.5));
    const before = mode(r);
    say(r, 'tam giác', fracCanvas(r, 0.5, 0.5));
    say(r, 'trái tim ba phân', fracCanvas(r, 0.5, 0.5));
    expect(mode(r)).toEqual(before);
    const fb = feedbackOf(r);
    expect(fb.at(-1)!.tone).toBe('info');
    expect(fb.at(-2)!.tone).toBe('info');
  });

  it('"hình mẫu" again while open changes nothing, "hủy" then closes it', () => {
    const r = live();
    say(r, 'hình mẫu', fracCanvas(r, 0.5, 0.5));
    const before = mode(r);
    say(r, 'hình mẫu', fracCanvas(r, 0.5, 0.5));
    expect(mode(r).overlay.kind).toBe('Shapes');
    expect(mode(r).layout.targets).toEqual(before.layout.targets);
    say(r, 'hủy', fracCanvas(r, 0.5, 0.5));
    expect(mode(r).overlay.kind).toBe('None');
  });

  it('a spoken "chốt" (place) while open does not act on the empty canvas or arm anything', () => {
    const r = live();
    say(r, 'hình mẫu', fracCanvas(r, 0.5, 0.5));
    say(r, 'chốt', inCanvas(r, 2, 2));
    expect(mode(r).overlay.kind).toBe('Shapes');
    expect(mode(r).draw.phase).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it("'halloween card' (and its siblings) parse to shape halloween", () => {
    for (const phrase of ['halloween', 'halloween card', 'ghost and pumpkin']) {
      expect(parseVoiceCommand(phrase, 'en'), phrase).toMatchObject({ ok: true, intent: { kind: 'shape', shape: 'halloween' } });
    }
  });

  it('the stamp list in the model matches the panel: 14 stamps + curve', () => {
    expect(STAMP_TOOLS).toHaveLength(14);
    expect(STAMP_TOOLS[STAMP_TOOLS.length - 1]).toBe('Halloween');
    expect(SHAPE_TOOLS).toHaveLength(15);
  });
});
