// v5-T2 [test] - session: the hands-free dock (wink/dwell = native 'place' on a row target), freehand lift, Hủy, Rest/Resume.
// Validates: debate v5 (docs/spec-debate/v5/DECISION.md) §1 (two docked rows), §2 (a click on a row target activates it
//            in every phase), §3 (Undo reads Hủy while a draft exists), §4 (freehand pen lift keeps the ink; Hủy drops it),
//            §6 (Pause <-> Resume, voice "tạm nghỉ" / "tiếp tục"), R9.6 (a colour or width selection keeps point A),
//            R9.9 (four preset widths 3/8/16/32).
// Interface source: apps/web/src/core/session.ts (PALETTE, activate, undoOrCancel, liftPen, 'lift-pen', Rest rules),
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

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs }

function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)) };
}

const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: r.now(), action }); };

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

  it("'locked' / 'live' / 'waiting' availability events do not end a manual Pause (property)", () => {
    fc.assert(fc.property(fc.array(fc.constantFrom<Availability>('locked', 'live', 'waiting'), { minLength: 1, maxLength: 12 }), (events) => {
      const r = pauseIt();
      for (const e of events) availability(r, e);
      expect(r.s.state().availability).toBe('Rest');
      expect(r.s.state().restKind).toBe('manual');
    }), FC);
  });

  // Validates: debate v5 §6 ("Turning away and back still resumes")
  it("a 'Rest' event then 'live' ends a manual Pause", () => {
    const r = pauseIt();
    availability(r, 'Rest');
    expect(r.s.state().availability).toBe('Rest');
    availability(r, 'live');
    expect(r.s.state().availability).toBe('live');
    expect(r.s.state().restKind).toBeUndefined();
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
