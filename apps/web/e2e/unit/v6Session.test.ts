// v6-T1 [test] - session: left-eye Back, the two erasers (Tẩy hình, Tẩy nét), "Giữ trỏ" faces, eraser voice commands.
// Validates: docs/INTERACTION-FROZEN.md (owner 2026-12-01, after use):
//   - "Back (Hủy / Hoàn tác)": hold the LEFT eye 0.5 s = drop a draft if one is open, otherwise undo the last shape
//     ("Làm lại" brings it back). Native action { kind: 'back', onsetMs } (commit 151f8f9, model/index.ts UiAction).
//   - "Colour / width / erasers": bottom row has Tẩy hình (click a shape to delete it) and Tẩy nét (eraser pen, like
//     Bút chì); voice "tẩy hình", "tẩy nét".
//   - "Lock / unlock the cursor": button "Giữ trỏ" (renamed from "Khoá"); it reads "Thả trỏ" while held.
//   - ordering: an eye click or back is ordered by its onset against slower commands (Codex v5 #4, debate v5).
// Interface source: apps/web/src/core/session.ts (back, activate, spoken, strokePoint), draw/model/operations.ts
//   (topmostOperationAt, ERASE_HIT_TOLERANCE_PX = 12, ERASE_PEN_MIN_WIDTH_PX = 16), app.ts (controlFaces),
//   model/voiceIntent.ts. Seeds: fast-check seed 42. Helpers mirror freehandSession.test.ts.
// The head invertX mapping is in packages/vj-vision/test/headInvert.test.ts.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, TargetId } from '@vj/contracts';
import type { AppEffect, AppEvent, AppMode, Tag, UiAction } from '../../src/model/index.ts';
import { controlFaces } from '../../src/app.ts';
import { createSession, PALETTE } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { CONTROL, centreOf, colourTarget, widthTarget } from '../../src/layout/index.ts';
import { ERASE_HIT_TOLERANCE_PX, ERASE_PEN_MIN_WIDTH_PX, topmostOperationAt } from '../../src/draw/model/operations.ts';
import { INK_WIDTHS_PX } from '../../src/draw/model/state.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

// ---- harness ---------------------------------------------------------------------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs; last(): MonoMs; skipTo(t: number): void }

function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)), last: () => ms(t), skipTo: (to) => { t = Math.max(t, to); } };
}

const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: r.now(), action }); settlePenDown(r); };

function mediaTag(r: Rig): Tag {
  for (let i = r.fx.length - 1; i >= 0; i--) {
    const e = r.fx[i]!;
    if (e.type === 'start-media') return e.tag;
  }
  throw new Error('no start-media effect');
}

/** v9 A: Pencil / eraser pen-down waits PEN_DOWN_DELAY_MS. Advance the clock to the due time and fire the timer, as the shell clock does. */
function settlePenDown(r: Rig): void {
  const m = r.s.state();
  const tag = m.pending.penDown;
  if (m.penDown == null || tag === undefined) return;
  r.skipTo(m.penDown.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: m.penDown.dueMs });
}

/** Started session: availability waiting, pointer Tracking at the stage centre, Voice Studio, Move phase. */
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  // v9 A: a pen-down countdown commits only while the face is tracked, so the fixture reports availability live.
  r.s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: r.s.state().generation, context: r.s.state().context, request: 0 } });
  return r;
}

function say(r: Rig, text: string, at: Point | null): void {
  const event: AppEvent = {
    type: 'spoken', tMs: r.now(),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() },
  };
  r.s.dispatch(event);
  settlePenDown(r);
}

const stroke = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };
const mode = (r: Rig): AppMode => r.s.state();
const canvasOf = (r: Rig) => mode(r).layout.canvas;
/** Stage point at canvas-local offset (dx, dy). */
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const opsOf = (r: Rig) => mode(r).draw.ink.operations;
const phaseOf = (r: Rig) => mode(r).draw.phase;
const feedbackOf = (r: Rig) =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');

/** Centre of a control in the current layout (the point an eye click or dwell would use). */
function ctl(r: Rig, id: TargetId): Point {
  const t = mode(r).layout.targets.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return centreOf(t.rect);
}
const clickCtl = (r: Rig, id: TargetId, onsetMs?: number): void =>
  act(r, { kind: 'place', position: ctl(r, id), ...(onsetMs === undefined ? {} : { onsetMs: ms(onsetMs) }) });

/** Finished two-point shape through the native click path: tool, point A, point B (canvas-local offsets). */
function drawTwoPoint(r: Rig, tool: 'Line' | 'Circle', a: Point, b: Point): void {
  act(r, { kind: 'select-tool', tool });
  act(r, { kind: 'place', position: inCanvas(r, a.x, a.y) });
  act(r, { kind: 'place', position: inCanvas(r, b.x, b.y) });
}

/** Finished eraser or pencil stroke from canvas-local points, ended by a click. */
function drawStroke(r: Rig, tool: 'Free' | 'ErasePen', pts: readonly Point[]): void {
  act(r, { kind: 'select-tool', tool });
  act(r, { kind: 'place', position: inCanvas(r, pts[0]!.x, pts[0]!.y) });
  for (const p of pts.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
  const end = pts[pts.length - 1]!;
  act(r, { kind: 'place', position: inCanvas(r, end.x, end.y) });
}
const WAVE: readonly Point[] = [{ x: 100, y: 100 }, { x: 140, y: 120 }, { x: 180, y: 100 }, { x: 220, y: 130 }];

// ---- left-eye Back ---------------------------------------------------------------------------------------

describe('native "back" (left-eye hold)', () => {
  // Validates: INTERACTION-FROZEN "Back": drops a draft if one is open
  it('drops an armed tool (a draft) and leaves finished shapes alone', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'select-tool', tool: 'Circle' });
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });
    act(r, { kind: 'back' });
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(1);
  });

  it('drops a pending point A (Preview) and leaves finished shapes alone', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'select-tool', tool: 'Circle' });
    act(r, { kind: 'place', position: inCanvas(r, 400, 200) });
    expect(phaseOf(r).kind).toBe('Preview');
    act(r, { kind: 'back' });
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(1);
  });

  it('drops an open pencil stroke without keeping it', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Free' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    act(r, { kind: 'back' });
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(0);
  });

  // Validates: INTERACTION-FROZEN "Back": otherwise undoes the last shape; "Làm lại" brings it back
  it('with no draft it undoes exactly one shape, newest first, and Làm lại restores it', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    drawTwoPoint(r, 'Circle', { x: 500, y: 250 }, { x: 560, y: 250 });
    const [first, second] = opsOf(r);
    expect(opsOf(r)).toHaveLength(2);
    expect(phaseOf(r).kind).toBe('Move');
    act(r, { kind: 'back' });
    expect(opsOf(r)).toEqual([first]);
    act(r, { kind: 'back' });
    expect(opsOf(r)).toEqual([]);
    act(r, { kind: 'back' }); // nothing left: no change, no error
    expect(opsOf(r)).toEqual([]);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([first]);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([first, second]);
  });

  it('a draft consumes the back: the next back (not the first) undoes the shape', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'select-tool', tool: 'Circle' });
    act(r, { kind: 'back' });
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'back' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('closes the Shapes panel first when it is open (it is not an undo)', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'shapes' });
    expect(mode(r).overlay.kind).toBe('Shapes');
    act(r, { kind: 'back' });
    expect(mode(r).overlay.kind).toBe('None');
    expect(opsOf(r)).toHaveLength(1);
  });

  // Validates: INTERACTION-FROZEN "Not available to a left-eye-only user" / Rest: nothing acts in Rest
  it('never acts in Rest or after Stop', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'pause' });
    expect(mode(r).availability).toBe('Rest');
    const before = mode(r);
    act(r, { kind: 'back' });
    expect(mode(r)).toBe(before);
    expect(opsOf(r)).toHaveLength(1);

    const r2 = live();
    drawTwoPoint(r2, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r2, { kind: 'stop' });
    const stopped = mode(r2);
    act(r2, { kind: 'back' });
    expect(mode(r2)).toBe(stopped);
    expect(opsOf(r2)).toHaveLength(1);
  });

  it('in Rest an armed draft survives a back too (property over onset)', () => {
    fc.assert(fc.property(fc.option(fc.integer({ min: 0, max: 10_000 }), { nil: undefined }), (onset) => {
      const r = live();
      drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
      act(r, { kind: 'pause' });
      const before = mode(r);
      act(r, { kind: 'back', ...(onset === undefined ? {} : { onsetMs: ms(onset) }) });
      expect(mode(r)).toBe(before);
    }), FC);
  });

  // Validates: ordering by onset "like eye clicks" (debate v5, Codex v5 #4): an older command arriving later is dropped
  it('a back older than the last command that acted is dropped; a newer one acts', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    clickCtl(r, CONTROL.circle, 5000); // eye click, onset 5000: arms Circle
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });

    act(r, { kind: 'back', onsetMs: ms(4000) }); // slower than the click it should have preceded
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });
    expect(opsOf(r)).toHaveLength(1);

    act(r, { kind: 'back', onsetMs: ms(6000) });
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(1);

    act(r, { kind: 'back', onsetMs: ms(5500) }); // older than the back at 6000
    expect(opsOf(r)).toHaveLength(1);

    act(r, { kind: 'back', onsetMs: ms(7000) });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('an eye click older than an accepted back is dropped (same ordering from the other side)', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    act(r, { kind: 'back', onsetMs: ms(8000) });
    expect(opsOf(r)).toHaveLength(0);
    clickCtl(r, CONTROL.circle, 7000);
    expect(phaseOf(r).kind).toBe('Move');
    clickCtl(r, CONTROL.circle, 9000);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });
  });

  it('a back older than a spoken command that acted is dropped', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    const event: AppEvent = {
      type: 'spoken', tMs: r.now(),
      value: { text: 'hình vuông bốn phân', parse: parseVoiceCommand('hình vuông bốn phân'), latchedPosition: inCanvas(r, 600, 300), onsetMs: ms(5000) },
    };
    r.s.dispatch(event);
    expect(opsOf(r)).toHaveLength(2);
    act(r, { kind: 'back', onsetMs: ms(4500) });
    expect(opsOf(r)).toHaveLength(2);
    act(r, { kind: 'back', onsetMs: ms(5500) });
    expect(opsOf(r)).toHaveLength(1);
  });

  it('a back whose draft already ended on its own never undoes a finished shape', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Free' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    act(r, { kind: 'lift-pen' }); // the pen left the canvas: the stroke is kept, the draft ended at this time
    const endedAt = r.last();
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r).kind).toBe('Move');

    act(r, { kind: 'back', onsetMs: ms(endedAt - 50) }); // aimed at the draft that no longer exists
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'back', onsetMs: ms(endedAt + 1000) });
    expect(opsOf(r)).toHaveLength(0);
  });
});

// ---- Tẩy hình --------------------------------------------------------------------------------------------

describe('Tẩy hình (erase a whole shape)', () => {
  const LINE_A: Point = { x: 100, y: 100 };
  const LINE_B: Point = { x: 300, y: 100 };

  // Validates: INTERACTION-FROZEN "Colour / width / erasers": click Tẩy hình, then click a shape to delete it
  it('arms from the bottom-row control and from the select-tool action', () => {
    const r = live();
    clickCtl(r, CONTROL.eraseShape);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'EraseShape' });
    act(r, { kind: 'select-tool', tool: 'Move' });
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'EraseShape' });
  });

  it('a click on a shape\'s outline deletes it; the other shapes stay', () => {
    const r = live();
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    drawTwoPoint(r, 'Circle', { x: 700, y: 300 }, { x: 760, y: 300 });
    const [line, circle] = opsOf(r);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 108) }); // 8 px off the line (<= 12 px)
    expect(opsOf(r)).toEqual([circle]);
    expect(opsOf(r)).not.toContain(line);
  });

  it('a click on a circle\'s rim deletes it, the empty inside does not', () => {
    const r = live();
    drawTwoPoint(r, 'Circle', { x: 500, y: 300 }, { x: 600, y: 300 }); // radius 100
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 500, 300) }); // the centre is 100 px from the outline
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'place', position: inCanvas(r, 500, 205) }); // 5 px from the rim
    expect(opsOf(r)).toHaveLength(0);
  });

  it('a click elsewhere deletes nothing and leaves no Làm lại step', () => {
    const r = live();
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    const before = opsOf(r);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 300) }); // 200 px from the line
    act(r, { kind: 'place', position: inCanvas(r, 900, 500) });
    expect(opsOf(r)).toEqual(before);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual(before);
  });

  it('with no shape at all a click does nothing', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 100) });
    expect(opsOf(r)).toEqual([]);
  });

  // Validates: "deletes the topmost such shape"
  it('where two outlines overlap, only the topmost (newest) shape is deleted', () => {
    const r = live();
    act(r, { kind: 'select-colour', colour: PALETTE.colours[0]! });
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    act(r, { kind: 'select-colour', colour: PALETTE.colours[4]! });
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    const [bottom, top] = opsOf(r);
    expect(bottom!.colour).not.toBe(top!.colour);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 100) });
    expect(opsOf(r)).toEqual([bottom]);
  });

  // Validates: "Làm lại restores it"
  it('Làm lại restores the deleted shape unchanged', () => {
    const r = live();
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    const [line] = opsOf(r);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 100) });
    expect(opsOf(r)).toHaveLength(0);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([line]);
  });

  it('a deleted shape in the middle comes back with Làm lại (one step), nothing else changes', () => {
    const r = live();
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    drawTwoPoint(r, 'Circle', { x: 700, y: 300 }, { x: 760, y: 300 });
    const [line, circle] = opsOf(r);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 100) });
    expect(opsOf(r)).toEqual([circle]);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toHaveLength(2);
    expect(opsOf(r)).toContainEqual(line);
    expect(opsOf(r)).toContainEqual(circle);
    act(r, { kind: 'redo' }); // nothing more to redo
    expect(opsOf(r)).toHaveLength(2);
  });

  // Known behaviour from the commit message: Hoàn tác right after Tẩy hình undoes the newest remaining shape.
  it('Hoàn tác right after a deletion undoes the newest remaining shape', () => {
    const r = live();
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    drawTwoPoint(r, 'Circle', { x: 700, y: 300 }, { x: 760, y: 300 });
    drawTwoPoint(r, 'Line', { x: 100, y: 500 }, { x: 300, y: 500 });
    const [line, circle] = opsOf(r);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 200, 100) }); // delete the first line
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual([circle]);
    expect(opsOf(r)).not.toContain(line);
  });

  it('an eraser stroke is not a shape: Tẩy hình never targets it', () => {
    const r = live();
    drawStroke(r, 'ErasePen', WAVE);
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 140, 120) }); // on the stroke
    expect(opsOf(r)).toHaveLength(1);
  });

  it('a pencil stroke is a shape: Tẩy hình deletes it', () => {
    const r = live();
    drawStroke(r, 'Free', WAVE);
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    act(r, { kind: 'place', position: inCanvas(r, 140, 120) });
    expect(opsOf(r)).toHaveLength(0);
  });

  // Validates: "within 12 px" (ERASE_HIT_TOLERANCE_PX); the hit test is pure, so it is checked as a property.
  it('topmostOperationAt hits within 12 px of a line outline and misses far away (property)', () => {
    const r = live();
    drawTwoPoint(r, 'Line', LINE_A, LINE_B);
    const ops = opsOf(r);
    expect(ERASE_HIT_TOLERANCE_PX).toBe(12);
    fc.assert(fc.property(fc.integer({ min: 100, max: 300 }), fc.integer({ min: -12, max: 12 }), (x, d) => {
      expect(topmostOperationAt(ops, { x, y: 100 + d }, ERASE_HIT_TOLERANCE_PX)).toBe(0);
    }), FC);
    fc.assert(fc.property(fc.integer({ min: 100, max: 300 }), fc.integer({ min: 30, max: 400 }), fc.boolean(), (x, d, up) => {
      expect(topmostOperationAt(ops, { x, y: 100 + (up ? -d : d) }, ERASE_HIT_TOLERANCE_PX)).toBeNull();
    }), FC);
  });

  it('is available in every width (the click works with any preset width) (property)', () => {
    fc.assert(fc.property(fc.constantFrom(...INK_WIDTHS_PX), (w) => {
      const r = live();
      act(r, { kind: 'select-width', widthPx: w });
      drawTwoPoint(r, 'Line', LINE_A, LINE_B);
      act(r, { kind: 'select-tool', tool: 'EraseShape' });
      act(r, { kind: 'place', position: inCanvas(r, 200, 100) });
      expect(opsOf(r)).toHaveLength(0);
    }), { ...FC, numRuns: 20 });
  });
});

// ---- Tẩy nét ---------------------------------------------------------------------------------------------

describe('Tẩy nét (eraser pen)', () => {
  // Validates: INTERACTION-FROZEN "Tẩy nét (eraser pen, like Bút chì)": arm, down, move, up commits one stroke
  it('arms from the bottom-row control', () => {
    const r = live();
    clickCtl(r, CONTROL.erasePen);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'ErasePen' });
  });

  it('click = pen down, head points = stroke, click = pen up: one ErasePen operation', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    const down = phaseOf(r);
    expect(down.kind).toBe('Preview');
    if (down.kind === 'Preview') expect(down.tool).toBe('ErasePen');
    expect(opsOf(r)).toHaveLength(0); // nothing is committed while the eraser is down
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    act(r, { kind: 'place', position: inCanvas(r, 220, 130) });
    expect(opsOf(r)).toHaveLength(1);
    const op = opsOf(r)[0]!;
    expect(op.tool).toBe('ErasePen');
    expect(op.points!.length).toBeGreaterThanOrEqual(3);
    expect(op.points![0]).toEqual({ x: 100, y: 100 });
    expect(op.points!.at(-1)).toEqual({ x: 220, y: 130 });
    expect(phaseOf(r).kind).toBe('Move');
  });

  // Validates: "destination-out, >= 16 px" (ERASE_PEN_MIN_WIDTH_PX)
  it('the stroke is at least 16 px wide whatever width is selected, never narrower than the selection (property)', () => {
    expect(ERASE_PEN_MIN_WIDTH_PX).toBe(16);
    fc.assert(fc.property(fc.constantFrom(...INK_WIDTHS_PX), (w) => {
      const r = live();
      act(r, { kind: 'select-width', widthPx: w });
      drawStroke(r, 'ErasePen', WAVE);
      const op = opsOf(r)[0]!;
      expect(op.widthPx).toBeGreaterThanOrEqual(16);
      expect(op.widthPx).toBeGreaterThanOrEqual(w);
    }), { ...FC, numRuns: 20 });
  });

  it('the width of a pencil stroke is not widened (only the eraser has the 16 px floor)', () => {
    const r = live();
    act(r, { kind: 'select-width', widthPx: 3 });
    drawStroke(r, 'Free', WAVE);
    expect(opsOf(r)[0]!.widthPx).toBe(3);
  });

  it('a stroke with fewer than 3 points is not committed (a dot erases nothing)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    expect(opsOf(r)).toHaveLength(0);
  });

  // Validates: INTERACTION-FROZEN "Pencil ... leaving the canvas also lifts" (same for the eraser)
  it('a head sample off the canvas adds no point, and the lift keeps the stroke as one ErasePen operation', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    const phase = phaseOf(r);
    const n = phase.kind === 'Preview' ? phase.points!.length : -1;
    stroke(r, { x: 600, y: 5 }); // on the toolbar row, off the canvas
    const after = phaseOf(r);
    expect(after.kind === 'Preview' ? after.points!.length : -2).toBe(n);

    act(r, { kind: 'lift-pen' });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('ErasePen');
    expect(phaseOf(r).kind).toBe('Move');
    act(r, { kind: 'lift-pen' }); // nothing left to lift
    expect(opsOf(r)).toHaveLength(1);
  });

  it('a lift with a too-short stroke leaves no operation', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    act(r, { kind: 'lift-pen' });
    expect(opsOf(r)).toHaveLength(0);
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('a control clicked while the eraser is down lifts it and keeps the stroke (same rule as the pencil)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    clickCtl(r, colourTarget(PALETTE.colours[4]!));
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('ErasePen');
    expect(mode(r).draw.ink.colour).toBe(PALETTE.colours[4]);
  });

  // Validates: INTERACTION-FROZEN "Cancel a draft": button Hủy / "hủy" drops it
  it('Hủy drops a stroke in progress: native cancel, the Hủy control and the left-eye back', () => {
    const open = (): Rig => {
      const r = live();
      act(r, { kind: 'select-tool', tool: 'ErasePen' });
      act(r, { kind: 'place', position: inCanvas(r, 100, 100) });
      for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
      expect(phaseOf(r).kind).toBe('Preview');
      return r;
    };
    const a = open();
    act(a, { kind: 'cancel' });
    expect(phaseOf(a).kind).toBe('Move');
    expect(opsOf(a)).toHaveLength(0);

    const b = open();
    clickCtl(b, CONTROL.undo);
    expect(phaseOf(b).kind).toBe('Move');
    expect(opsOf(b)).toHaveLength(0);

    const c = open();
    act(c, { kind: 'back' });
    expect(phaseOf(c).kind).toBe('Move');
    expect(opsOf(c)).toHaveLength(0);
  });

  it('an eraser stroke is one undo step and Làm lại brings it back', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    drawStroke(r, 'ErasePen', WAVE);
    expect(opsOf(r)).toHaveLength(2);
    const eraser = opsOf(r)[1]!;
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'redo' });
    expect(opsOf(r)[1]).toEqual(eraser);
  });
});

// ---- voice -----------------------------------------------------------------------------------------------

describe('voice "tẩy hình" / "tẩy nét"', () => {
  // Validates: INTERACTION-FROZEN "Colour / width / erasers" voice column
  it('parse to their own intents', () => {
    for (const [text, kind] of [['tẩy hình', 'erase-shape'], ['tẩy nét', 'erase-pen']] as const) {
      const p = parseVoiceCommand(text);
      expect(p.ok, text).toBe(true);
      if (p.ok) expect(p.intent).toEqual({ kind });
    }
  });

  it('"tẩy hình" arms the shape eraser, then "chốt" on an outline deletes the shape', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    say(r, 'tẩy hình', inCanvas(r, 500, 400));
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'EraseShape' });
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
    say(r, 'chốt', inCanvas(r, 200, 104));
    expect(opsOf(r)).toHaveLength(0);
  });

  it('"chốt" away from every shape deletes nothing', () => {
    const r = live();
    drawTwoPoint(r, 'Line', { x: 100, y: 100 }, { x: 300, y: 100 });
    say(r, 'tẩy hình', inCanvas(r, 500, 400));
    say(r, 'chốt', inCanvas(r, 600, 450));
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'EraseShape' });
  });

  it('"tẩy nét" on the canvas puts the eraser down at the latched point, "xong" lifts it and commits one ErasePen stroke', () => {
    const r = live();
    say(r, 'tẩy nét', inCanvas(r, 100, 100));
    const down = phaseOf(r);
    expect(down.kind).toBe('Preview');
    if (down.kind === 'Preview') expect(down.tool).toBe('ErasePen');
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    say(r, 'xong', null);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('ErasePen');
    expect(opsOf(r)[0]!.widthPx).toBeGreaterThanOrEqual(16);
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('"tẩy nét" with the cursor off the canvas only arms the tool; "chốt" in the canvas puts it down', () => {
    const r = live();
    say(r, 'tẩy nét', ctl(r, CONTROL.help));
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'ErasePen' });
    say(r, 'chốt', inCanvas(r, 100, 100));
    expect(phaseOf(r).kind).toBe('Preview');
  });

  it('"hủy" drops an eraser stroke in progress without committing it', () => {
    const r = live();
    say(r, 'tẩy nét', inCanvas(r, 100, 100));
    for (const p of WAVE.slice(1)) stroke(r, inCanvas(r, p.x, p.y));
    say(r, 'hủy', null);
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(0);
  });

  it('in Rest the eraser words change nothing', () => {
    const r = live();
    act(r, { kind: 'pause' });
    const before = mode(r);
    say(r, 'tẩy hình', inCanvas(r, 100, 100));
    say(r, 'tẩy nét', inCanvas(r, 100, 100));
    expect(mode(r)).toBe(before);
  });
});

// ---- faces -----------------------------------------------------------------------------------------------

describe('controlFaces: "Giữ trỏ" and the two erasers', () => {
  const faceOf = (m: AppMode, id: TargetId, words = false) => {
    const f = controlFaces(m, words).get(id);
    if (f === undefined) throw new Error(`no face for ${id}`);
    return f;
  };

  // Validates: INTERACTION-FROZEN "Lock / unlock the cursor" (English labels since v9 D): button "Lock"; "Release" while held
  it('the lock control reads "Lock" while tracking and "Release" (pressed) while held', () => {
    const r = live();
    expect(CONTROL.lock).toBe('control:clutch');
    const idle = faceOf(mode(r), CONTROL.lock);
    expect(idle.label).toBe('Lock');
    expect(idle.pressed).not.toBe(true);

    say(r, 'giữ', inCanvas(r, 200, 150));
    expect(mode(r).pointer.kind).toBe('Held');
    const held = faceOf(mode(r), CONTROL.lock);
    expect(held.label).toBe('Release');
    expect(held.pressed).toBe(true);
  });

  it('no face still says "Khoá"', () => {
    const r = live();
    for (const words of [false, true]) {
      for (const f of controlFaces(mode(r), words).values()) {
        expect(`${f.label} ${f.hint}`).not.toMatch(/Khoá|khoá|Khóa|khóa/);
      }
    }
  });

  // Validates: INTERACTION-FROZEN bottom row: Tẩy hình, Tẩy nét
  it('the eraser faces are labelled and pressed only while their tool is armed or down', () => {
    const r = live();
    expect(faceOf(mode(r), CONTROL.eraseShape).label).toBe('Erase shape');
    expect(faceOf(mode(r), CONTROL.erasePen).label).toBe('Eraser pen');
    expect(faceOf(mode(r), CONTROL.eraseShape).pressed).not.toBe(true);
    expect(faceOf(mode(r), CONTROL.erasePen).pressed).not.toBe(true);

    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    expect(faceOf(mode(r), CONTROL.eraseShape).pressed).toBe(true);
    expect(faceOf(mode(r), CONTROL.erasePen).pressed).not.toBe(true);

    act(r, { kind: 'select-tool', tool: 'ErasePen' });
    expect(faceOf(mode(r), CONTROL.eraseShape).pressed).not.toBe(true);
    expect(faceOf(mode(r), CONTROL.erasePen).pressed).toBe(true);
    act(r, { kind: 'place', position: inCanvas(r, 100, 100) }); // pen down (after the v9 countdown): still the eraser tool
    expect(mode(r).draw.phase.kind).toBe('Preview');
    expect(faceOf(mode(r), CONTROL.erasePen).pressed).toBe(true);
  });

  it('the eraser faces name the spoken words in Words mode', () => {
    const r = live();
    expect(faceOf(mode(r), CONTROL.eraseShape, true).hint).toContain('erase shape');
    expect(faceOf(mode(r), CONTROL.erasePen, true).hint).toContain('erase stroke');
  });

  it('every bottom-row cell of the layout has a face, erasers included', () => {
    const r = live();
    const faces = controlFaces(mode(r));
    for (const id of [...PALETTE.colours.map(colourTarget), ...PALETTE.widths.map(widthTarget), CONTROL.eraseShape, CONTROL.erasePen]) {
      expect(faces.get(id)?.label.length ?? 0, id).toBeGreaterThan(0);
      expect(mode(r).layout.targets.some((t) => t.id === id), id).toBe(true);
    }
  });

  it('the Cancel face appears while an eraser is armed (a draft exists)', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'EraseShape' });
    expect(faceOf(mode(r), CONTROL.undo).label).toBe('Cancel');
    act(r, { kind: 'back' });
    expect(faceOf(mode(r), CONTROL.undo).label).toMatch(/^Undo/);
  });
});
