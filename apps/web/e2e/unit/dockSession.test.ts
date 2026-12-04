// v5-T2 [test] - session: the hands-free dock (wink/dwell = native 'place' on a row target), freehand lift, Hủy, Rest/Resume.
// Validates: debate v5 (docs/spec-debate/v5/DECISION.md) §1 (two docked rows), §2 (a click on a row target activates it
//            in every phase), §3 (Undo reads Hủy while a draft exists), §4 (freehand pen lift keeps the ink; Hủy drops it),
//            §6 (Pause <-> Resume, voice "tạm nghỉ" / "tiếp tục"), R9.6 (a colour or width selection keeps point A),
//            R9.9 (four preset widths 3/8/16/32).
//            review v5 fixes (d9b1e86; docs/build/v5/out-codex.md, out-agy.md): Held + native place, onset ordering,
//            draftEndedMs, dock Lock at the activation point, manual Pause releases a lock.
// Interface source: apps/web/src/core/session.ts (PALETTE, activate, placeByAction, undoOrCancel, liftPen, 'lift-pen', Rest rules),
//            layout/index.ts (CONTROL, colourTarget, widthTarget), model/voiceIntent.ts (rest, resume, widths).
// Rig mirrors freehandSession.test.ts. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, TargetId } from '@vj/contracts';
import type { AppEffect, AppEvent, Availability, Tag, UiAction } from '../../src/model/index.ts';
import { createSession, PALETTE } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { CONTROL, centreOf, colourTarget, widthTarget } from '../../src/layout/index.ts';
import { INK_WIDTHS_PX } from '../../src/draw/model/state.ts';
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

/** Started session: availability waiting, pointer Tracking at the stage centre, Voice Studio. */
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  // v6 shape assist (DECISION-assist.md B) is on by default and would turn these straight test strokes into Lines.
  // This file tests raw freehand and plain two-point behaviour, so the assist is off here; assist.test.ts and
  // confine.test.ts cover it switched on.
  act(r, { kind: 'set-shape-assist', enabled: false });
  return r;
}

const availability = (r: Rig, state: Availability): void => {
  const m = r.s.state();
  r.s.dispatch({ type: 'availability', tMs: r.now(), state, tag: { generation: m.generation, context: m.context, request: 0 } });
};

const rectOf = (r: Rig, id: TargetId) => {
  const t = r.s.state().layout.targets.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no target ${id}`);
  return t.rect;
};
/** A wink on a row target = native PLACE at the target's centre. */
const tap = (r: Rig, id: TargetId): void => { act(r, { kind: 'place', position: centreOf(rectOf(r, id)) }); };
const tapAt = (r: Rig, position: Point): void => { act(r, { kind: 'place', position }); };

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const local = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });
const stroke = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };
const say = (r: Rig, text: string, at: Point | null = null): void => {
  const event: AppEvent = {
    type: 'spoken', tMs: r.now(),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() },
  };
  r.s.dispatch(event);
  settlePenDown(r);
};

const inkOf = (r: Rig) => r.s.state().draw.ink;
const opsOf = (r: Rig) => inkOf(r).operations;
const phaseOf = (r: Rig) => r.s.state().draw.phase;
const feedbackCount = (r: Rig): number => r.fx.filter((e) => e.type === 'voice-feedback').length;

/** Free tool armed, pen down at `a`, then `k` further stroke points 6 px apart. */
function penDown(r: Rig, k: number, a: Point = inCanvas(r, 300, 200)): Point[] {
  tap(r, CONTROL.free);
  tapAt(r, a);
  const pts = Array.from({ length: k }, (_, i) => ({ x: a.x + 6 * (i + 1), y: a.y + 3 * (i + 1) }));
  for (const p of pts) stroke(r, p);
  return [a, ...pts];
}

/** One finished Line from two canvas taps; leaves the phase in Move. */
function drawLine(r: Rig): void {
  tap(r, CONTROL.line);
  tapAt(r, inCanvas(r, 100, 100));
  tapAt(r, inCanvas(r, 400, 250));
}

const paletteIdx = fc.nat().map((n) => n % PALETTE.colours.length);
const widthIdx = fc.nat().map((n) => n % PALETTE.widths.length);

describe('native place on a bottom-row cell', () => {
  // Validates: debate v5 §1 (colour/width as head targets), R9.9
  it('a colour cell sets the ink colour and nothing else (property)', () => {
    fc.assert(fc.property(paletteIdx, (i) => {
      const r = live();
      const before = r.s.state();
      tap(r, colourTarget(PALETTE.colours[i]!));
      expect(inkOf(r).colour).toBe(PALETTE.colours[i]);
      expect(inkOf(r).widthPx).toBe(before.draw.ink.widthPx);
      expect(opsOf(r)).toEqual([]);
      expect(phaseOf(r)).toEqual({ kind: 'Move' });
    }), FC);
  });

  it('a width cell sets the stroke width and nothing else (property)', () => {
    fc.assert(fc.property(widthIdx, (i) => {
      const r = live();
      const before = r.s.state();
      tap(r, widthTarget(PALETTE.widths[i]!));
      expect(inkOf(r).widthPx).toBe(PALETTE.widths[i]);
      expect(inkOf(r).colour).toBe(before.draw.ink.colour);
      expect(opsOf(r)).toEqual([]);
    }), FC);
  });

  // Validates: R9.6 (a colour or width selection keeps A)
  it('keeps point A of a two-point draft and applies the new ink to the shape placed afterwards (property)', () => {
    fc.assert(fc.property(paletteIdx, widthIdx, (ci, wi) => {
      const r = live();
      tap(r, CONTROL.line);
      const a = inCanvas(r, 100, 100);
      tapAt(r, a);
      const draft = phaseOf(r);
      expect(draft).toMatchObject({ kind: 'Preview', tool: 'Line', a: local(r, a) });
      tap(r, colourTarget(PALETTE.colours[ci]!));
      tap(r, widthTarget(PALETTE.widths[wi]!));
      expect(phaseOf(r)).toEqual(draft);
      expect(opsOf(r)).toEqual([]);
      tapAt(r, inCanvas(r, 400, 250));
      expect(opsOf(r)).toHaveLength(1);
      expect(opsOf(r)[0]).toMatchObject({ tool: 'Line', a: local(r, a), colour: PALETTE.colours[ci], widthPx: PALETTE.widths[wi] });
    }), FC);
  });

  it('works while a tool is only armed (Armed stays Armed)', () => {
    const r = live();
    tap(r, CONTROL.circle);
    tap(r, colourTarget(PALETTE.colours[5]!));
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });
    expect(inkOf(r).colour).toBe(PALETTE.colours[5]);
  });

  it('the four preset widths are 3, 8, 16 and 32 px', () => {
    expect(INK_WIDTHS_PX).toEqual([3, 8, 16, 32]);
    expect(PALETTE.widths).toEqual([3, 8, 16, 32]);
    expect(PALETTE.colours).toHaveLength(8);
  });
});

describe('native place on a tool cell', () => {
  // Validates: debate v5 §1 (every tool is a head target), R9.2
  const TOOLS = [
    [CONTROL.line, 'Line'], [CONTROL.circle, 'Circle'], [CONTROL.rect, 'Rect'], [CONTROL.free, 'Free'],
  ] as const;

  it.each(TOOLS)('%s arms %s', (id, tool) => {
    const r = live();
    tap(r, id);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool });
    expect(opsOf(r)).toEqual([]);
  });

  it('Move clears an armed tool and a point A without touching the ink (property)', () => {
    fc.assert(fc.property(fc.constantFrom(...TOOLS), fc.boolean(), (tool, withA) => {
      const r = live();
      tap(r, colourTarget(PALETTE.colours[4]!));
      drawLine(r);
      tap(r, tool[0]);
      if (withA && tool[1] !== 'Free') tapAt(r, inCanvas(r, 150, 150));
      const ink = inkOf(r);
      tap(r, CONTROL.move);
      expect(phaseOf(r)).toEqual({ kind: 'Move' });
      expect(inkOf(r)).toEqual(ink);
    }), FC);
  });

  it('a tool cell while a two-point draft is open starts that tool anew (A dropped)', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tap(r, CONTROL.circle);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Circle' });
  });
});

describe('freehand: pen down, then a row target', () => {
  // Validates: debate v5 §4 (activating a row target while the pen is down lifts the pen first and keeps the ink)
  it('Free -> canvas point -> stroke points -> colour cell commits the stroke, then changes the colour', () => {
    const r = live();
    const old = inkOf(r).colour;
    const next = PALETTE.colours[5]!;
    expect(next).not.toBe(old);
    const path = penDown(r, 4);
    expect(phaseOf(r)).toMatchObject({ kind: 'Preview', tool: 'Free' });
    tap(r, colourTarget(next));
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]).toMatchObject({ tool: 'Free', colour: old, widthPx: inkOf(r).widthPx });
    expect(opsOf(r)[0]!.points!.slice(0, path.length)).toEqual(path.map((p) => local(r, p)));
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(inkOf(r).colour).toBe(next);
  });

  it('a width cell commits the stroke at the old width, then changes the width', () => {
    const r = live();
    penDown(r, 3);
    tap(r, widthTarget(32));
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.widthPx).toBe(3);
    expect(inkOf(r).widthPx).toBe(32);
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
  });

  it('a tool cell commits the stroke and arms the new tool', () => {
    const r = live();
    penDown(r, 3);
    tap(r, CONTROL.line);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Line' });
  });

  it('a stroke too short to keep is dropped (back to Move) and the target still acts', () => {
    const r = live();
    penDown(r, 0); // a single dot
    tap(r, colourTarget(PALETTE.colours[6]!));
    expect(opsOf(r)).toEqual([]);
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(inkOf(r).colour).toBe(PALETTE.colours[6]);
  });

  // Validates: debate v5 §3, §4 (Hủy drops the stroke)
  it('the Undo control (Hủy) drops an open stroke instead of keeping it', () => {
    const r = live();
    drawLine(r);
    penDown(r, 5);
    tap(r, CONTROL.undo);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Line');
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
  });
});

describe("'lift-pen' action", () => {
  // Validates: debate v5 §4 (cursor off the canvas lifts the pen and keeps the ink so far)
  it('keeps a stroke of >= 3 points and returns to Move; a shorter one is dropped (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 8 }), (k) => {
      const r = live();
      penDown(r, k); // k + 1 points including A
      act(r, { kind: 'lift-pen' });
      expect(phaseOf(r)).toEqual({ kind: 'Move' });
      expect(opsOf(r)).toHaveLength(k + 1 >= 3 ? 1 : 0);
      if (k + 1 >= 3) expect(opsOf(r)[0]).toMatchObject({ tool: 'Free' });
    }), FC);
  });

  it('exactly 3 points are kept and 2 are not (boundary)', () => {
    const keep = live();
    penDown(keep, 2);
    act(keep, { kind: 'lift-pen' });
    expect(opsOf(keep)).toHaveLength(1);
    expect(opsOf(keep)[0]!.points).toHaveLength(3);

    const drop = live();
    penDown(drop, 1);
    act(drop, { kind: 'lift-pen' });
    expect(opsOf(drop)).toHaveLength(0);
    expect(phaseOf(drop)).toEqual({ kind: 'Move' });
  });

  it('a wink after a lift does not start a new stroke when the old one was too short (agy #4)', () => {
    const r = live();
    penDown(r, 0);
    act(r, { kind: 'lift-pen' });
    tapAt(r, inCanvas(r, 200, 200));
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toEqual([]);
  });

  it('changes nothing when no freehand pen is down', () => {
    const r = live();
    act(r, { kind: 'lift-pen' });
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    tap(r, CONTROL.line);
    const armed = r.s.state();
    act(r, { kind: 'lift-pen' });
    expect(r.s.state()).toBe(armed);
    tapAt(r, inCanvas(r, 100, 100));
    const preview = r.s.state();
    act(r, { kind: 'lift-pen' });
    expect(r.s.state()).toBe(preview);
  });
});

describe('the Undo control (Hủy / Hoàn tác)', () => {
  // Validates: debate v5 §3
  it('with a two-point draft it drops only the draft: operations are unchanged', () => {
    const r = live();
    drawLine(r);
    const ops = opsOf(r);
    tap(r, CONTROL.circle);
    tapAt(r, inCanvas(r, 200, 200));
    expect(phaseOf(r).kind).toBe('Preview');
    tap(r, CONTROL.undo);
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toEqual(ops);
  });

  it('with only an armed tool it also drops the draft, not a finished shape', () => {
    const r = live();
    drawLine(r);
    tap(r, CONTROL.rect);
    tap(r, CONTROL.undo);
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
    expect(opsOf(r)).toHaveLength(1);
  });

  it('in Move it undoes exactly one operation per activation (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 4 }), (n) => {
      const r = live();
      for (let i = 0; i < n; i++) drawLine(r);
      expect(opsOf(r)).toHaveLength(n);
      tap(r, CONTROL.undo);
      expect(opsOf(r)).toHaveLength(n - 1);
      expect(phaseOf(r)).toEqual({ kind: 'Move' });
    }), FC);
  });

  it('in Move on a blank canvas it does nothing', () => {
    const r = live();
    const before = r.s.state();
    tap(r, CONTROL.undo);
    expect(r.s.state().draw).toEqual(before.draw);
  });

  it('keeps the ink (colour, width) when it drops a draft', () => {
    const r = live();
    tap(r, colourTarget(PALETTE.colours[2]!));
    tap(r, widthTarget(16));
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    tap(r, CONTROL.undo);
    expect(inkOf(r).colour).toBe(PALETTE.colours[2]);
    expect(inkOf(r).widthPx).toBe(16);
  });
});

describe('manual Pause and Resume', () => {
  const pauseIt = (): Rig => {
    const r = live();
    availability(r, 'live');
    tap(r, CONTROL.pause);
    return r;
  };

  // Validates: debate v5 §6 (Pause button -> the same target becomes Resume)
  it('native place on the Pause control rests manually', () => {
    const r = pauseIt();
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().restKind).toBe('manual');
  });

  // Validates: debate v5 §6 (updated 2026-12-01; review v5 Codex #6): face events never end a manual Pause
  it("every availability event ('Rest', 'live', 'locked', 'waiting') leaves a manual Pause in Rest (property)", () => {
    fc.assert(fc.property(fc.array(fc.constantFrom<Availability>('Rest', 'locked', 'live', 'waiting'), { minLength: 1, maxLength: 12 }), (events) => {
      const r = pauseIt();
      for (const e of events) availability(r, e);
      expect(r.s.state().availability).toBe('Rest');
      expect(r.s.state().restKind).toBe('manual');
    }), FC);
  });

  // Validates: debate v5 §6 (updated): turning away and back does NOT end a manual Pause (Codex v5 #6: the tracker may
  // still see a turned face, so the session would flap); only Resume does.
  it("a 'Rest' event then 'live' leaves a manual Pause in Rest", () => {
    const r = pauseIt();
    availability(r, 'Rest');
    expect(r.s.state().availability).toBe('Rest');
    availability(r, 'live');
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().restKind).toBe('manual');
  });

  it("the 'resume' action is the other way to end a manual Pause, after any face events", () => {
    const r = pauseIt();
    availability(r, 'Rest');
    availability(r, 'live');
    act(r, { kind: 'resume' });
    expect(r.s.state().availability).not.toBe('Rest');
    expect(r.s.state().restKind).toBeUndefined();
    expect(r.s.state().pointer.kind).toBe('Tracking');
  });

  it("a face Rest (not a manual Pause) is ended by 'live' alone", () => {
    const r = live();
    availability(r, 'live');
    availability(r, 'Rest');
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().restKind).toBe('face');
    availability(r, 'live');
    expect(r.s.state().availability).toBe('live');
  });

  // Validates: debate v5 §6 (a wink in Rest activates only the Resume target)
  it('native place on the Pause control resumes', () => {
    const r = pauseIt();
    tap(r, CONTROL.pause);
    expect(r.s.state().availability).not.toBe('Rest');
    expect(r.s.state().restKind).toBeUndefined();
    expect(r.s.state().pointer.kind).toBe('Tracking');
  });

  it('native place anywhere else in Rest changes nothing (property)', () => {
    const others = createSession(STAGE, true).state().layout.targets.map((t) => t.id).filter((id) => id !== CONTROL.pause);
    fc.assert(fc.property(fc.constantFrom(...others), (id) => {
      const r = pauseIt();
      const before = r.s.state();
      tap(r, id);
      expect(r.s.state()).toBe(before);
    }), FC);
  });

  it('native place on empty stage in Rest changes nothing', () => {
    const r = pauseIt();
    const before = r.s.state();
    tapAt(r, { x: 3, y: 400 });
    expect(r.s.state()).toBe(before);
  });

  it('a Pause keeps a freehand stroke drawn so far and drops a two-point A', () => {
    const r = live();
    penDown(r, 4);
    tap(r, CONTROL.pause); // a wink on the Pause cell lifts the pen first, then rests
    expect(opsOf(r)).toHaveLength(1);
    expect(r.s.state().availability).toBe('Rest');

    const r2 = live();
    tap(r2, CONTROL.line);
    tapAt(r2, inCanvas(r2, 100, 100));
    tap(r2, CONTROL.pause);
    expect(phaseOf(r2)).toEqual({ kind: 'Armed', tool: 'Line' });
  });
});

describe('spoken Rest / Resume', () => {
  // Validates: debate v5 §6 (voice "tạm nghỉ" / "tiếp tục")
  it('"tạm nghỉ" pauses and "tiếp tục" resumes', () => {
    const r = live();
    availability(r, 'live');
    say(r, 'tạm nghỉ');
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().restKind).toBe('manual');
    say(r, 'tiếp tục');
    expect(r.s.state().availability).not.toBe('Rest');
    expect(r.s.state().restKind).toBeUndefined();
  });

  it('"tiếp tục" when not resting changes nothing; "tạm nghỉ" twice is one pause', () => {
    const r = live();
    const before = r.s.state();
    say(r, 'tiếp tục');
    expect(r.s.state()).toBe(before);
    say(r, 'tạm nghỉ');
    const rested = r.s.state();
    say(r, 'tạm nghỉ');
    expect(r.s.state()).toBe(rested);
  });

  it('a spoken pause survives availability flicker like the button does', () => {
    const r = live();
    say(r, 'tạm nghỉ');
    availability(r, 'live');
    availability(r, 'locked');
    expect(r.s.state().availability).toBe('Rest');
  });

  // Validates: debate v5 §6 (the recogniser stays on in Rest; only "tiếp tục" acts)
  it('any other valid spoken command in Rest changes nothing (property)', () => {
    const phrases = [
      'hoàn tác', 'làm lại', 'hủy', 'chốt', 'xong', 'màu đỏ', 'màu tím', 'nét to', 'nét nhỏ', 'nét rất to', 'vẽ tự do',
      'hình tròn', 'hình vuông bốn xăng ti mét', 'đường thẳng', 'giữ', 'thả', 'căn giữa', 'tạm nghỉ',
    ];
    fc.assert(fc.property(fc.constantFrom(...phrases), fc.boolean(), (phrase, withPoint) => {
      const r = live();
      drawLine(r);
      say(r, 'tạm nghỉ');
      const before = r.s.state();
      const fb = feedbackCount(r);
      const fxCount = r.fx.length;
      say(r, phrase, withPoint ? inCanvas(r, 200, 200) : null);
      expect(r.s.state()).toBe(before);
      expect(feedbackCount(r)).toBe(fb);
      expect(r.fx.length).toBe(fxCount);
    }), FC);
  });
});

describe('spoken stroke widths', () => {
  // Validates: R9.9, debate v5 §1 (four widths); voiceIntent width words
  const WORDS: readonly (readonly [string, number])[] = [
    ['nét nhỏ', 3], ['nét mảnh', 3], ['nét vừa', 8], ['nét to', 16], ['nét đậm', 16], ['nét rất to', 32], ['nét rất đậm', 32],
  ];

  it('each width word sets its preset whatever the previous width was (property)', () => {
    fc.assert(fc.property(fc.constantFrom(...WORDS), widthIdx, ([word, px], from) => {
      const r = live();
      tap(r, widthTarget(PALETTE.widths[from]!));
      say(r, word);
      expect(inkOf(r).widthPx).toBe(px);
    }), FC);
  });

  it('the four distinct widths of the four intents are 3, 8, 16 and 32', () => {
    const r = live();
    const seen = new Set<number>();
    for (const word of ['nét nhỏ', 'nét vừa', 'nét to', 'nét rất to']) {
      say(r, word);
      seen.add(inkOf(r).widthPx);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([3, 8, 16, 32]);
  });

  it('a width word keeps point A of a two-point draft', () => {
    const r = live();
    tap(r, CONTROL.line);
    tapAt(r, inCanvas(r, 100, 100));
    const draft = phaseOf(r);
    say(r, 'nét rất to');
    expect(phaseOf(r)).toEqual(draft);
    expect(inkOf(r).widthPx).toBe(32);
  });
});

// ---- review v5 fixes (d9b1e86) ------------------------------------------------------------------

/** Locks the cursor with the spoken "giữ" at a canvas point (the parked cursor). */
function held(r: Rig, at: Point = inCanvas(r, 220, 140)): Point {
  say(r, 'giữ', at);
  expect(r.s.state().pointer).toEqual({ kind: 'Held', position: at });
  return at;
}

describe('Held: native place (wink or dwell) on a control', () => {
  // Validates: review v5 Codex #1 / agy #1: Held rejected every dock wink/dwell, including Mở khoá
  it('a place on the Lock control unlocks: the pointer becomes Reanchor', () => {
    const r = live();
    held(r);
    tap(r, CONTROL.lock);
    expect(r.s.state().pointer.kind).toBe('Reanchor');
  });

  it('a place on another control activates it and the cursor stays Held at the parked point (property)', () => {
    fc.assert(fc.property(paletteIdx, widthIdx, (ci, wi) => {
      const r = live();
      const at = held(r);
      tap(r, CONTROL.line);
      expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Line' });
      tap(r, colourTarget(PALETTE.colours[ci]!));
      expect(inkOf(r).colour).toBe(PALETTE.colours[ci]);
      tap(r, widthTarget(PALETTE.widths[wi]!));
      expect(inkOf(r).widthPx).toBe(PALETTE.widths[wi]);
      expect(r.s.state().pointer).toEqual({ kind: 'Held', position: at });
    }), FC);
  });

  it('a place on a control that is not the Lock changes the tool, so Free then Move works while Held', () => {
    const r = live();
    held(r);
    tap(r, CONTROL.free);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Free' });
    tap(r, CONTROL.move);
    expect(phaseOf(r)).toEqual({ kind: 'Move' });
  });

  // Validates: agy v5 #1 (a wink on the canvas while Held must not commit a point)
  it('a place on the canvas changes nothing (even with a tool armed)', () => {
    const r = live();
    held(r);
    tap(r, CONTROL.line);
    const before = r.s.state();
    tapAt(r, inCanvas(r, 300, 300));
    expect(r.s.state()).toBe(before);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Line' });
    expect(opsOf(r)).toEqual([]);
  });

  it('a place on empty stage (no target) changes nothing', () => {
    const r = live();
    held(r);
    const before = r.s.state();
    tapAt(r, { x: 3, y: 400 });
    expect(r.s.state()).toBe(before);
  });
});

describe('dock Lock (Tracking)', () => {
  // Validates: review v5 Codex #5: Lock locked at displayedPoint(mode), not at the activation point
  it('a place on the Lock control locks at the activation point, not at the stale session position (property)', () => {
    const lockRect = createSession(STAGE, true).state().layout.targets.find((t) => t.id === CONTROL.lock)!.rect;
    fc.assert(fc.property(
      fc.integer({ min: 0, max: Math.floor(lockRect.width) - 1 }), fc.integer({ min: 0, max: Math.floor(lockRect.height) - 1 }),
      (dx, dy) => {
        const r = live();
        const p: Point = { x: lockRect.x + dx, y: lockRect.y + dy };
        tapAt(r, p);
        expect(r.s.state().pointer).toEqual({ kind: 'Held', position: p });
      },
    ), FC);
  });
});

describe('native place ordering by onsetMs', () => {
  // Validates: review v5 Codex #4: dock winks bypassed the stale-ASR ordering (lastCommandOnsetMs)
  const sayOnset = (r: Rig, text: string, onset: number): void => {
    r.s.dispatch({
      type: 'spoken', tMs: r.now(),
      value: { text, parse: parseVoiceCommand(text), latchedPosition: null, onsetMs: ms(onset) },
    });
  };
  const placeOnset = (r: Rig, id: TargetId, onset: number): void => {
    act(r, { kind: 'place', position: centreOf(rectOf(r, id)), onsetMs: ms(onset) });
  };

  it('a place whose onset is older than the last acted command is dropped; a newer one acts and becomes the latest', () => {
    const r = live();
    sayOnset(r, 'nét rất to', 9000);
    expect(r.s.state().lastCommandOnsetMs).toBe(9000);
    expect(inkOf(r).widthPx).toBe(32);

    const before = r.s.state();
    placeOnset(r, widthTarget(3), 5000); // older: dropped
    expect(r.s.state()).toBe(before);
    expect(inkOf(r).widthPx).toBe(32);

    placeOnset(r, widthTarget(3), 9500); // newer: acts
    expect(inkOf(r).widthPx).toBe(3);
    expect(r.s.state().lastCommandOnsetMs).toBe(9500);
  });

  it('a spoken command older than a place that acted is dropped (the Codex #4 repro: two undos)', () => {
    const r = live();
    drawLine(r);
    drawLine(r);
    expect(opsOf(r)).toHaveLength(2);
    placeOnset(r, CONTROL.undo, 1000); // the dock Undo wink acts
    expect(opsOf(r)).toHaveLength(1);
    sayOnset(r, 'hoàn tác', 500); // the slower, older utterance resolves afterwards
    expect(opsOf(r)).toHaveLength(1);
    sayOnset(r, 'hoàn tác', 1500); // a newer one still acts
    expect(opsOf(r)).toHaveLength(0);
  });

  it('an onset equal to the latest one is accepted (only strictly older is stale); no onset is never ordered', () => {
    const r = live();
    placeOnset(r, widthTarget(16), 7000);
    placeOnset(r, widthTarget(8), 7000);
    expect(inkOf(r).widthPx).toBe(8);
    tap(r, widthTarget(32)); // native place without onsetMs: not ordered against 7000
    expect(inkOf(r).widthPx).toBe(32);
    expect(r.s.state().lastCommandOnsetMs).toBe(7000);
  });

  it('a dropped older place leaves the latest onset and the ink unchanged (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 4000 }), (back) => {
      const r = live();
      sayOnset(r, 'nét rất to', 9000);
      placeOnset(r, widthTarget(3), 9000 - back);
      expect(r.s.state().lastCommandOnsetMs).toBe(9000);
      expect(inkOf(r).widthPx).toBe(32);
    }), FC);
  });
});

describe('Hủy after the draft ended on its own (draftEndedMs)', () => {
  // Validates: review v5 Codex #2: an automatic pen lift turned the pending Hủy wink into an undo of a finished shape
  const undoAt = (r: Rig, onset: number): void => {
    act(r, { kind: 'place', position: centreOf(rectOf(r, CONTROL.undo)), onsetMs: ms(onset) });
  };

  it("'lift-pen' records draftEndedMs; a place on Undo that started at or before it changes nothing (property)", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 3 }), fc.integer({ min: 0, max: 500 }), (k, back) => {
      const r = live();
      drawLine(r);
      penDown(r, k);
      act(r, { kind: 'lift-pen' });
      const ended = r.s.state().draftEndedMs;
      expect(ended).toBeDefined();
      expect(phaseOf(r)).toEqual({ kind: 'Move' });
      const ops = opsOf(r).length;
      const before = r.s.state();
      undoAt(r, ended! - back);
      expect(r.s.state()).toBe(before);
      expect(opsOf(r)).toHaveLength(ops);
    }), FC);
  });

  it('a place on Undo that started after the draft ended undoes one shape (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 3 }), fc.integer({ min: 1, max: 500 }), (k, after) => {
      const r = live();
      drawLine(r);
      penDown(r, k);
      act(r, { kind: 'lift-pen' });
      const ops = opsOf(r).length;
      undoAt(r, r.s.state().draftEndedMs! + after);
      expect(opsOf(r)).toHaveLength(ops - 1);
    }), FC);
  });

  it('the Codex #2 repro: a short stroke is dropped by the lift, then the pending Hủy must not delete the earlier line', () => {
    const r = live();
    drawLine(r);
    penDown(r, 0); // a single dot: too short to keep
    act(r, { kind: 'lift-pen' });
    expect(opsOf(r)).toHaveLength(1);
    undoAt(r, r.s.state().draftEndedMs! - 10);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Line');
  });

  it('without a place onset (mouse click) Undo still undoes after a lift', () => {
    const r = live();
    drawLine(r);
    penDown(r, 4);
    act(r, { kind: 'lift-pen' });
    expect(opsOf(r)).toHaveLength(2);
    tap(r, CONTROL.undo);
    expect(opsOf(r)).toHaveLength(1);
  });
});

describe('manual Pause while the cursor is locked', () => {
  // Validates: debate v5 §6 (updated); review v5 agy #4: Held was parked as Rest, hiding the live cursor
  it('Pause with a Held pointer gives Tracking at the parked point (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 20, max: 600 }), fc.integer({ min: 20, max: 300 }), (dx, dy) => {
      const r = live();
      const at = held(r, inCanvas(r, dx, dy));
      tap(r, CONTROL.pause);
      const m = r.s.state();
      expect(m.availability).toBe('Rest');
      expect(m.restKind).toBe('manual');
      expect(m.pointer).toMatchObject({ kind: 'Tracking', position: at });
    }), FC);
  });

  it('Pause from Reanchor also gives Tracking', () => {
    const r = live();
    held(r);
    tap(r, CONTROL.lock); // unlock -> Reanchor
    expect(r.s.state().pointer.kind).toBe('Reanchor');
    act(r, { kind: 'pause' });
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().pointer.kind).toBe('Tracking');
  });

  it('resuming after that Pause leaves a Tracking pointer', () => {
    const r = live();
    held(r);
    act(r, { kind: 'pause' });
    tap(r, CONTROL.pause);
    expect(r.s.state().availability).not.toBe('Rest');
    expect(r.s.state().pointer.kind).toBe('Tracking');
  });
});

// ---- v5-T5: the session ignores the guide control (owner 2026-12-01) -------------------------------------------

describe('native place on the Help control (the shell toggles the guide, not the session)', () => {
  // Validates: owner request 2026-12-01 ("The session ignores CONTROL.help: a native place on it changes nothing")
  const helpAt = (r: Rig): Point => centreOf(rectOf(r, CONTROL.help));

  it('changes nothing in the mode and emits no effect (Move phase, Tracking)', () => {
    const r = live();
    const before = r.s.state();
    const fxBefore = r.fx.length;
    tap(r, CONTROL.help);
    expect(r.s.state()).toEqual(before);
    expect(r.fx.length).toBe(fxBefore);
  });

  it('changes nothing with a tool armed, a point A placed, and after a finished shape (property)', () => {
    fc.assert(fc.property(fc.constantFrom('armed', 'preview', 'done'), (step) => {
      const r = live();
      if (step === 'armed') tap(r, CONTROL.line);
      if (step === 'preview') { tap(r, CONTROL.circle); tapAt(r, inCanvas(r, 200, 150)); }
      if (step === 'done') drawLine(r);
      const before = r.s.state();
      tap(r, CONTROL.help);
      expect(r.s.state().draw).toEqual(before.draw);
      expect(r.s.state().pointer).toEqual(before.pointer);
      expect(r.s.state().availability).toBe(before.availability);
      expect(r.s.state().overlay).toEqual(before.overlay);
    }), FC);
  });

  it('changes nothing while the freehand pen is down (pen stays down, no stroke committed)', () => {
    const r = live();
    penDown(r, 3);
    const before = r.s.state();
    expect(before.draw.phase.kind).toBe('Preview');
    tap(r, CONTROL.help);
    expect(r.s.state().draw).toEqual(before.draw);
  });

  it('changes nothing while the cursor is Held (the lock stays, nothing is activated)', () => {
    const r = live();
    tap(r, CONTROL.line);
    act(r, { kind: 'clutch' });
    expect(r.s.state().pointer.kind).toBe('Held');
    const before = r.s.state();
    tapAt(r, helpAt(r));
    expect(r.s.state()).toEqual(before);
  });

  it('changes nothing in Rest, and Rest does not end', () => {
    const r = live();
    availability(r, 'live');
    tap(r, CONTROL.pause);
    expect(r.s.state().availability).toBe('Rest');
    const before = r.s.state();
    tap(r, CONTROL.help);
    expect(r.s.state()).toEqual(before);
    expect(r.s.state().availability).toBe('Rest');
  });

  it('a place at Help\'s hit-area edge (the overshoot band at y = 0) also changes nothing', () => {
    const r = live();
    const before = r.s.state();
    const h = r.s.state().layout.targets.find((t) => t.id === CONTROL.help)!;
    tapAt(r, { x: h.rect.x + 2, y: 0 });
    expect(r.s.state()).toEqual(before);
  });
});
