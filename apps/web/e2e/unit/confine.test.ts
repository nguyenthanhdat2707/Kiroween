// v6-T6 [test] - canvas confinement rules (DECISION-assist.md section A) and the assisted-stroke undo flow
// (section B.2) at the level that is testable without a browser.
// Validates: docs/spec-debate/v5/DECISION-assist.md
//   A.1 while a drawing tool is armed or a draft is open the cursor is clamped to the canvas, inset 2 px,
//   A.2 released when the draft ends (finish, Hủy, Move tool); a tool switch from a row also ends the old confinement,
//   A.3 confinement starts only when the cursor has entered the canvas (a tool armed from the top row: free until then),
//   A.4 the 300 ms off-canvas pen lift is gone: the session never lifts the pen by itself,
//   A.5 escape hatch: left-eye Hủy ('back'), voice and the mouse still work,
//   B.2 the first Hủy / Hoàn tác after an auto-correction restores the raw stroke (one step), the next removes it;
//       a note says "Auto-corrected to <shape> — Undo to keep hand stroke". Voice "hủy" only does the first step (6e0134c):
//       a repeated voice "hủy" never removes the finished stroke, the Hoàn tác / Undo control does.
// Interface source: apps/web/src/layout/index.ts (confineToCanvas, hitTest), core/session.ts (back, undo, redo,
//   lift-pen, strokePoint, cancel by voice), core/history.ts (correctionUndoPending), docs/build/v5/out-cxassist.md.
// Scope limit: the confinement STATE (a `confined` flag) lives in the closure of src/app.ts, which needs a DOM, so the
//   start/release rules are tested through confineToCanvas (position + `active` result, which app.ts feeds back as the
//   flag) and through the session phases that app.ts reads (Move = released). The wiring in app.ts itself belongs to
//   a Playwright spec and is NOT covered here. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, TargetId } from '@vj/contracts';
import type { AppEffect, AppEvent, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { CONTROL, centreOf, confineToCanvas, hitTest } from '../../src/layout/index.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const FC = { numRuns: 100, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs; skipTo(t: number): void }

function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)), skipTo: (to) => { t = Math.max(t, to); } };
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

/** Started session, Voice Studio, shape assist at its default (on). */
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  // v9 A: a pen-down countdown commits only while the face is tracked, so the fixture reports availability live.
  r.s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: r.s.state().generation, context: r.s.state().context, request: 0 } });
  return r;
}

const rectOf = (r: Rig, id: TargetId) => {
  const t = r.s.state().layout.targets.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return t.rect;
};
const tap = (r: Rig, id: TargetId): void => { act(r, { kind: 'place', position: centreOf(rectOf(r, id)) }); };
const tapAt = (r: Rig, position: Point): void => { act(r, { kind: 'place', position }); };
const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const stroke = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };
const say = (r: Rig, text: string, at: Point | null = null): void => {
  const event: AppEvent = {
    type: 'spoken', tMs: r.now(),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() },
  };
  r.s.dispatch(event);
  settlePenDown(r);
};
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const phaseOf = (r: Rig) => r.s.state().draw.phase;
const notes = (r: Rig): string[] =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback').map((e) => e.text);

/** A closed loop of radius `radius` around a canvas-local centre, 5 degrees per sample (about 9 px apart). */
function loop(r: Rig, radius = 100, centre: Point = { x: 400, y: 250 }): Point[] {
  const pts: Point[] = [];
  for (let deg = 0; deg <= 360; deg += 5) {
    const t = deg * Math.PI / 180;
    pts.push(inCanvas(r, centre.x + radius * Math.cos(t), centre.y + radius * Math.sin(t)));
  }
  return pts;
}

/** Pencil down at the first point, drag through the rest, lift where the pen is (native lift-pen). */
function drawStroke(r: Rig, pts: readonly Point[]): void {
  tap(r, CONTROL.free);
  tapAt(r, pts[0]!);
  for (const p of pts.slice(1)) stroke(r, p);
  act(r, { kind: 'lift-pen' });
}

const CORRECTION_NOTE = 'Auto-corrected to circle — Undo to keep hand stroke';

describe('confineToCanvas: position rules (A.1, A.3)', () => {
  const canvas = { x: 10, y: 150, width: 1346, height: 518 };
  const right = canvas.x + canvas.width; const bottom = canvas.y + canvas.height;

  it('A.3: an inactive confinement leaves a point outside the canvas alone and stays inactive', () => {
    for (const p of [{ x: 300, y: 40 }, { x: 300, y: 720 }, { x: 3, y: 400 }, { x: 1360, y: 400 }, { x: 0, y: 0 }]) {
      expect(confineToCanvas(p, canvas, false)).toEqual({ position: p, active: false });
    }
  });

  it('A.3: the first point inside the canvas starts the confinement (it becomes active)', () => {
    const p = { x: 600, y: 400 };
    expect(confineToCanvas(p, canvas, false)).toEqual({ position: p, active: true });
  });

  it('A.3: a point exactly on the canvas edge counts as entered and is pulled 2 px inside', () => {
    expect(confineToCanvas({ x: 10, y: 300 }, canvas, false)).toEqual({ position: { x: 12, y: 300 }, active: true });
    expect(confineToCanvas({ x: 500, y: 668 }, canvas, false)).toEqual({ position: { x: 500, y: 666 }, active: true });
  });

  it('A.3: a point 1 px outside the canvas does not start the confinement', () => {
    expect(confineToCanvas({ x: 9, y: 300 }, canvas, false).active).toBe(false);
    expect(confineToCanvas({ x: 500, y: 669 }, canvas, false).active).toBe(false);
  });

  it('A.1: once active, a point past any edge or corner is held 2 px inside that edge', () => {
    expect(confineToCanvas({ x: 700, y: 20 }, canvas, true)).toEqual({ position: { x: 700, y: 152 }, active: true });
    expect(confineToCanvas({ x: 700, y: 760 }, canvas, true)).toEqual({ position: { x: 700, y: bottom - 2 }, active: true });
    expect(confineToCanvas({ x: -50, y: 400 }, canvas, true)).toEqual({ position: { x: 12, y: 400 }, active: true });
    expect(confineToCanvas({ x: 1366, y: 400 }, canvas, true)).toEqual({ position: { x: right - 2, y: 400 }, active: true });
    expect(confineToCanvas({ x: -9, y: -9 }, canvas, true)).toEqual({ position: { x: 12, y: 152 }, active: true });
    expect(confineToCanvas({ x: 9999, y: 9999 }, canvas, true)).toEqual({ position: { x: right - 2, y: bottom - 2 }, active: true });
  });

  it('A.1: an active point already inside the 2 px margin is not moved', () => {
    const p = { x: 640.5, y: 333.25 };
    expect(confineToCanvas(p, canvas, true)).toEqual({ position: p, active: true });
  });

  it('A.1: a canvas narrower than the margin collapses to its centre line instead of inverting', () => {
    const thin = { x: 100, y: 100, width: 3, height: 3 };
    expect(confineToCanvas({ x: 0, y: 0 }, thin, true).position).toEqual({ x: 101.5, y: 101.5 });
    expect(confineToCanvas({ x: 900, y: 900 }, thin, true).position).toEqual({ x: 101.5, y: 101.5 });
  });

  it('property: an active result is always inside the canvas inset by 2 px, and clamping twice equals clamping once (seed 42)', () => {
    fc.assert(fc.property(fc.double({ min: -500, max: 2000, noNaN: true }), fc.double({ min: -500, max: 1500, noNaN: true }), (x, y) => {
      const once = confineToCanvas({ x, y }, canvas, true);
      expect(once.active).toBe(true);
      expect(once.position.x).toBeGreaterThanOrEqual(canvas.x + 2);
      expect(once.position.x).toBeLessThanOrEqual(right - 2);
      expect(once.position.y).toBeGreaterThanOrEqual(canvas.y + 2);
      expect(once.position.y).toBeLessThanOrEqual(bottom - 2);
      expect(confineToCanvas(once.position, canvas, true)).toEqual(once);
    }), FC);
  });

  it('property: replaying head aims the way app.ts does, free until the first entry, then never outside (seed 42)', () => {
    const aim = fc.record({ x: fc.double({ min: -200, max: 1600, noNaN: true }), y: fc.double({ min: -200, max: 1000, noNaN: true }) });
    fc.assert(fc.property(fc.array(aim, { minLength: 1, maxLength: 60 }), (aims) => {
      let confined = false;
      for (const p of aims) {
        const res = confineToCanvas(p, canvas, confined);
        if (!confined && !res.active) expect(res.position).toEqual(p); // A.3: free before the first entry
        if (confined) expect(res.active).toBe(true); // A.1: stays confined until released by the caller
        if (res.active) {
          expect(res.position.x).toBeGreaterThanOrEqual(canvas.x + 2);
          expect(res.position.x).toBeLessThanOrEqual(right - 2);
          expect(res.position.y).toBeGreaterThanOrEqual(canvas.y + 2);
          expect(res.position.y).toBeLessThanOrEqual(bottom - 2);
        }
        confined = res.active;
      }
    }), FC);
  });

  it('A.2: after the caller releases (confined = false) a head aim over a row is free again', () => {
    const inside = confineToCanvas({ x: 600, y: 400 }, canvas, false);
    expect(inside.active).toBe(true);
    const confinedAimAtTopRow = confineToCanvas({ x: 600, y: 40 }, canvas, inside.active);
    expect(confinedAimAtTopRow.position.y).toBe(152);
    const released = confineToCanvas({ x: 600, y: 40 }, canvas, false);
    expect(released).toEqual({ position: { x: 600, y: 40 }, active: false });
  });
});

describe('confinement and the real layout (A.1)', () => {
  it('a clamped cursor is always on the canvas, never on a row target: the rows cannot be reached (property, seed 42)', () => {
    const r = live();
    const layout = r.s.state().layout;
    fc.assert(fc.property(fc.double({ min: -300, max: 1700, noNaN: true }), fc.double({ min: -300, max: 1100, noNaN: true }), (x, y) => {
      const { position } = confineToCanvas({ x, y }, layout.canvas, true);
      expect(hitTest(position, layout)).toBe('canvas');
    }), FC);
  });

  it('with the margin removed the corners would not all be on the canvas: the canvas leaves a gap to both rows', () => {
    // Guards the premise of the test above: the canvas does not touch any control's hit area.
    const { canvas, targets } = live().s.state().layout;
    for (const t of targets) {
      if (t.id === 'canvas') continue;
      const h = t.hit ?? t.rect;
      const overlaps = h.x < canvas.x + canvas.width && h.x + h.width > canvas.x && h.y < canvas.y + canvas.height && h.y + h.height > canvas.y;
      expect(overlaps, `${t.id} overlaps the canvas`).toBe(false);
    }
  });
});

describe('drafts end, so the confinement releases (A.2) and the escape hatch works (A.5)', () => {
  it('a freshly started Voice Studio is in Move: no confinement applies', () => {
    expect(phaseOf(live())).toEqual({ kind: 'Move' });
  });

  it('arming a drawing tool (Armed) is a drawing phase; Hủy by left eye ("back") returns to Move without touching the ink', () => {
    const r = live();
    tap(r, CONTROL.line);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Line' });
    act(r, { kind: 'back' });
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toEqual([]);
  });

  it('an open draft (Preview) ends with Hủy by left eye, with the Hủy button (mouse) and with voice, each back to Move', () => {
    for (const end of ['back', 'mouse', 'voice'] as const) {
      const r = live();
      tap(r, CONTROL.line);
      tapAt(r, inCanvas(r, 100, 100));
      expect(phaseOf(r).kind).toBe('Preview');
      if (end === 'back') act(r, { kind: 'back' });
      else if (end === 'mouse') tap(r, CONTROL.undo);
      else say(r, 'hủy');
      expect(phaseOf(r), end).toEqual({ kind: 'Move' });
      expect(opsOf(r), end).toEqual([]);
    }
  });

  it('finishing a two-point shape (second point) ends the draft: Move, one shape', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tapAt(r, inCanvas(r, 500, 300));
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(1);
  });

  it('finishing a freehand stroke by voice ("xong") ends the draft: Move', () => {
    const r = live();
    tap(r, CONTROL.free);
    tapAt(r, inCanvas(r, 300, 200));
    for (let i = 1; i <= 6; i++) stroke(r, inCanvas(r, 300 + 20 * i, 200 + 7 * i));
    say(r, 'xong');
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(1);
  });

  it('choosing the Move tool from a row ends an armed tool and an open draft', () => {
    for (const draft of [false, true]) {
      const r = live();
      tap(r, CONTROL.circle);
      if (draft) tapAt(r, inCanvas(r, 300, 300));
      tap(r, CONTROL.move);
      expect(phaseOf(r)).toEqual({ kind: 'Move' });
    }
  });

  it('choosing another tool from a row changes the phase tool (app.ts releases the old confinement on a tool change)', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tap(r, CONTROL.circle);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });
  });

  it('A.5: the mouse can still click a row button (Pause) while a draft is open', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tap(r, CONTROL.pause);
    expect(r.s.state().availability).toBe('Rest');
  });
});

describe('the session never lifts the pen by itself (A.4)', () => {
  it('stroke points outside the canvas are ignored and the pen stays down: no automatic lift, no commit', () => {
    const r = live();
    tap(r, CONTROL.free);
    tapAt(r, inCanvas(r, 300, 200));
    stroke(r, inCanvas(r, 320, 210));
    stroke(r, inCanvas(r, 340, 220));
    const before = r.s.state();
    for (const outside of [{ x: 300, y: 40 }, { x: 300, y: 720 }, { x: 3, y: 400 }]) stroke(r, outside);
    expect(r.s.state()).toBe(before);
    expect(phaseOf(r)).toMatchObject({ kind: 'Preview', tool: 'Free' });
    expect(opsOf(r)).toEqual([]);
  });

  it('the pen continues from where it was when the cursor comes back (no jump is recorded)', () => {
    const r = live();
    tap(r, CONTROL.free);
    tapAt(r, inCanvas(r, 300, 200));
    stroke(r, inCanvas(r, 320, 210));
    stroke(r, { x: 320, y: 40 });
    stroke(r, inCanvas(r, 340, 220));
    const ph = phaseOf(r);
    expect(ph.kind === 'Preview' && ph.points).toHaveLength(3);
  });
});

describe('assisted stroke: correction, note and undo (B.1, B.2)', () => {
  it('the shape assist is on by default (an unset flag means on)', () => {
    expect(live().s.state().draw.ink.shapeAssist).not.toBe(false);
  });

  it('a loop lifted on the canvas becomes one Circle that keeps the pen colour and width, with the note', () => {
    const r = live();
    drawStroke(r, loop(r));
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]).toMatchObject({ tool: 'Circle', colour: r.s.state().draw.ink.colour, widthPx: r.s.state().draw.ink.widthPx });
    expect(opsOf(r)[0]!.rawStroke).toMatchObject({ tool: 'Free' });
    expect(notes(r)).toContain(CORRECTION_NOTE);
  });

  it('a stroke that stays freehand gives no correction note and no rawStroke', () => {
    const r = live();
    const wavy = Array.from({ length: 41 }, (_, i) => inCanvas(r, 200 + 20 * i, 250 + 60 * Math.sin(i / 40 * 4 * Math.PI)));
    drawStroke(r, wavy);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
    expect(opsOf(r)[0]!.rawStroke).toBeUndefined();
    expect(notes(r).some((n) => n.startsWith('Auto-corrected to'))).toBe(false);
  });

  it('the same loop finished by voice ("xong") is corrected too', () => {
    const r = live();
    const pts = loop(r);
    tap(r, CONTROL.free);
    tapAt(r, pts[0]!);
    for (const p of pts.slice(1)) stroke(r, p);
    say(r, 'xong');
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Circle');
  });

  it('B.2: Hoàn tác restores the raw stroke once, the next Hoàn tác removes it, then Làm lại brings the correction back', () => {
    const r = live();
    drawStroke(r, loop(r));
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
    expect(opsOf(r)[0]!.points!.length).toBeGreaterThan(40);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual([]);

    const again = live();
    drawStroke(again, loop(again));
    act(again, { kind: 'undo' }); // raw back
    act(again, { kind: 'redo' });
    expect(opsOf(again)).toHaveLength(1);
    expect(opsOf(again)[0]!.tool).toBe('Circle');
  });

  it('B.2: the left-eye Hủy ("back") and the Hủy button behave like Hoàn tác: raw first, then gone', () => {
    for (const how of ['back', 'button'] as const) {
      const r = live();
      drawStroke(r, loop(r));
      const press = (): void => { if (how === 'back') act(r, { kind: 'back' }); else tap(r, CONTROL.undo); };
      press();
      expect(opsOf(r).map((o) => o.tool), how).toEqual(['Free']);
      press();
      expect(opsOf(r), how).toEqual([]);
    }
  });

  // Since 6e0134c (out-cxfix.md rule 2): voice "hủy" only restores the raw stroke; the finished stroke is removed
  // by the explicit Hoàn tác / Undo control, never by a repeated voice word (chatter must not delete drawings).
  it('B.2: "hủy" by voice restores the raw stroke once; a second and a third "hủy" leave the finished stroke in place', () => {
    const r = live();
    drawStroke(r, loop(r));
    say(r, 'hủy');
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Free']);
    expect(notes(r).at(-1)).toContain('kept hand stroke');
    for (let i = 0; i < 2; i++) {
      say(r, 'hủy');
      expect(opsOf(r).map((o) => o.tool), `hủy #${i + 2}`).toEqual(['Free']);
      expect(notes(r).at(-1)).toContain('nothing to cancel');
    }
  });

  it('B.2: after the voice "hủy" restored the raw stroke, the Hoàn tác control removes it', () => {
    const r = live();
    drawStroke(r, loop(r));
    say(r, 'hủy');
    say(r, 'hủy');
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Free']);
    tap(r, CONTROL.undo);
    expect(opsOf(r)).toEqual([]);
  });

  it('B.2: "hủy" by voice never deletes a shape that was not auto-corrected', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tapAt(r, inCanvas(r, 500, 300));
    expect(opsOf(r)).toHaveLength(1);
    say(r, 'hủy');
    expect(opsOf(r)).toHaveLength(1);
  });

  it('B.2: once another shape is drawn after the correction, "hủy" by voice no longer touches the corrected stroke', () => {
    const r = live();
    drawStroke(r, loop(r));
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 900, 100));
    tapAt(r, inCanvas(r, 1200, 400));
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Circle', 'Line']);
    say(r, 'hủy');
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Circle', 'Line']);
  });

  it('B.2: an auto-corrected stroke followed by an explicit Hoàn tác of a later shape leaves the correction in place', () => {
    const r = live();
    drawStroke(r, loop(r));
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 900, 100));
    tapAt(r, inCanvas(r, 1200, 400));
    act(r, { kind: 'undo' });
    expect(opsOf(r).map((o) => o.tool)).toEqual(['Circle']);
    expect(opsOf(r)[0]!.rawStroke).toBeDefined();
  });

  it('B.4: with the assist switched off the same loop stays a raw stroke, with no note, and one undo removes it', () => {
    const r = live();
    act(r, { kind: 'set-shape-assist', enabled: false });
    expect(r.s.state().draw.ink.shapeAssist).toBe(false);
    drawStroke(r, loop(r));
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
    expect(opsOf(r)[0]!.rawStroke).toBeUndefined();
    expect(notes(r).some((n) => n.startsWith('Auto-corrected to'))).toBe(false);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual([]);
  });

  it('B.4: switching the assist back on corrects the next loop again; the toggle itself draws nothing', () => {
    const r = live();
    act(r, { kind: 'set-shape-assist', enabled: false });
    act(r, { kind: 'set-shape-assist', enabled: true });
    expect(opsOf(r)).toEqual([]);
    drawStroke(r, loop(r));
    expect(opsOf(r)[0]!.tool).toBe('Circle');
  });

  it('B.3: a Line placed over the end of an earlier line joins it exactly (session level, assist on)', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tapAt(r, inCanvas(r, 400, 300));
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 410, 292)); // 12.8 px from the earlier endpoint (400, 300)
    expect(phaseOf(r)).toMatchObject({ kind: 'Preview', tool: 'Line', a: { x: 400, y: 300 } });
  });

  it('B.4: the same placement with the assist off keeps the point where it was put', () => {
    const r = live();
    act(r, { kind: 'set-shape-assist', enabled: false });
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tapAt(r, inCanvas(r, 400, 300));
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 410, 292));
    expect(phaseOf(r)).toMatchObject({ kind: 'Preview', tool: 'Line', a: { x: 410, y: 292 } });
  });
});
