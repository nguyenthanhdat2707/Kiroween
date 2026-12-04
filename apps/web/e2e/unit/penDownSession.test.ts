// v9-T[test] - session: Pencil / Eraser pen-down countdown (PEN_DOWN_DELAY_MS).
// Validates: docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md section A:
//   A.1 a click on the canvas with Pencil armed starts a countdown of PEN_DOWN_DELAY_MS = 1000 ms instead of the stroke;
//   A.2 the cursor keeps following the head and the stroke starts at the cursor position when the countdown ends (not at the click);
//   A.3 the voice path (`freehand` intent and `place` while Pencil / Eraser pen is armed) uses the same countdown;
//   A.4 Back (left eye), "cancel" or leaving the canvas during the countdown cancels it and nothing is drawn;
//   A.5 pen UP stays immediate;
//   A.6 the logic lives in core/session.ts (state + transition, driven by the session clock: the `timer` event or a stroke-point
//       at or after the due time), never a wall-clock timer.
// Also pinned (the app shell relies on them): face loss, Rest, settings / teach open (the shell re-arms the tool with a
// `select-tool` action), the shapes panel, a cursor lock and Stop each cancel the countdown.
// Interface source: apps/web/src/core/session.ts (PEN_DOWN_DELAY_MS, startPenDown, commitPenDown), model/index.ts (PenDownState,
// 'pen-down' TimerKind, AppMode.penDown, AppMode.pending.penDown). Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, Availability, Tag, UiAction } from '../../src/model/index.ts';
import { createSession, PEN_DOWN_DELAY_MS } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const FC = { numRuns: 50, seed: 42 } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

interface Rig { readonly s: Session; readonly fx: AppEffect[]; t: number }

function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  return { s, fx, t: 1000 };
}
const step = (r: Rig, dt = 10): MonoMs => { r.t += dt; return ms(r.t); };
const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: step(r), action }); };

function mediaTag(r: Rig): Tag {
  for (let i = r.fx.length - 1; i >= 0; i--) {
    const e = r.fx[i]!;
    if (e.type === 'start-media') return e.tag;
  }
  throw new Error('no start-media effect');
}
function setAvailability(r: Rig, state: Availability): void {
  const m = r.s.state();
  r.s.dispatch({ type: 'availability', tMs: step(r), state, tag: { generation: m.generation, context: m.context, request: 0 } });
}

/** Started session, face tracked (availability live), Tracking pointer, Voice Studio, shape assist off (raw strokes). */
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: step(r), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  setAvailability(r, 'live');
  act(r, { kind: 'set-shape-assist', enabled: false });
  return r;
}

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const local = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });
const modeOf = (r: Rig) => r.s.state();
const phaseOf = (r: Rig) => modeOf(r).draw.phase;
const opsOf = (r: Rig) => modeOf(r).draw.ink.operations;
const stroke = (r: Rig, point: Point, dt = 10): void => { r.s.dispatch({ type: 'stroke-point', tMs: step(r, dt), point }); };
const click = (r: Rig, p: Point): void => act(r, { kind: 'place', position: p });
const say = (r: Rig, text: string, at: Point | null): void => {
  const event: AppEvent = {
    type: 'spoken', tMs: step(r),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: ms(r.t) },
  };
  r.s.dispatch(event);
};
const feedbackOf = (r: Rig) =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');
const penTimers = (r: Rig, from = 0) =>
  r.fx.slice(from).filter((e): e is Extract<AppEffect, { type: 'schedule-timer' }> => e.type === 'schedule-timer' && e.timer === 'pen-down');

/** Fire the session clock's pen-down timer for `tag` at `tMs` (what the shell clock does when the schedule-timer effect is due). */
function fire(r: Rig, tag: Tag, tMs: number): void {
  r.t = Math.max(r.t, tMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: ms(tMs) });
}
function pendingTag(r: Rig): Tag {
  const tag = modeOf(r).pending.penDown;
  if (tag === undefined) throw new Error('no pending pen-down tag');
  return tag;
}

/** Pencil armed, one click on the canvas at `p`: countdown running. Returns the click time. */
function startCountdown(r: Rig, p: Point, tool: 'Free' | 'ErasePen' = 'Free'): number {
  act(r, { kind: 'select-tool', tool });
  click(r, p);
  return modeOf(r).penDown!.startedMs;
}
const expectNoCountdown = (r: Rig): void => {
  expect(modeOf(r).penDown ?? null).toBeNull();
  expect(modeOf(r).pending.penDown).toBeUndefined();
};

describe('A.1 the click starts a countdown, not the stroke', () => {
  // Validates: v9 A.1 (one named constant, PEN_DOWN_DELAY_MS = 1000 ms)
  it('PEN_DOWN_DELAY_MS is 1000 ms', () => {
    expect(PEN_DOWN_DELAY_MS).toBe(1000);
  });

  // Validates: v9 A.1 + A.6 (state in the session, scheduled on the existing clock)
  it('a click on the canvas with Pencil armed keeps the phase Armed, records the countdown and schedules one pen-down timer', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Free' });
    const mark = r.fx.length;
    const p = inCanvas(r, 300, 200);
    click(r, p);
    const m = modeOf(r);
    expect(m.draw.phase).toEqual({ kind: 'Armed', tool: 'Free' });
    expect(opsOf(r)).toHaveLength(0);
    expect(m.penDown).toMatchObject({ tool: 'Free', cursor: local(r, p) });
    expect(m.penDown!.dueMs - m.penDown!.startedMs).toBe(PEN_DOWN_DELAY_MS);
    const timers = penTimers(r, mark);
    expect(timers).toHaveLength(1);
    expect(timers[0]!.dueMs).toBe(m.penDown!.dueMs);
    expect(timers[0]!.tag).toEqual(m.pending.penDown);
  });

  it('the Eraser pen has the same countdown, with tool ErasePen', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200), 'ErasePen');
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'ErasePen' });
    expect(modeOf(r).penDown).toMatchObject({ tool: 'ErasePen' });
    expect(modeOf(r).penDown!.dueMs - modeOf(r).penDown!.startedMs).toBe(PEN_DOWN_DELAY_MS);
  });

  // Validates: v9 A.6 (the clock decides: nothing starts before the due time, whatever else happens)
  it('head samples before the due time never start the stroke; the phase stays Armed and no operation is added', () => {
    const r = live();
    const t0 = startCountdown(r, inCanvas(r, 300, 200));
    for (let i = 1; i <= 9; i++) {
      r.t = t0 + i * 100 - 10;
      stroke(r, inCanvas(r, 300 + i * 10, 200));
      expect(phaseOf(r).kind, `at +${i * 100 - 10} ms`).toBe('Armed');
    }
    expect(opsOf(r)).toHaveLength(0);
    expect(modeOf(r).penDown).not.toBeNull();
  });

  it('a second click during the countdown neither restarts it nor schedules another timer', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200));
    const before = modeOf(r).penDown;
    const tag = pendingTag(r);
    const mark = r.fx.length;
    click(r, inCanvas(r, 500, 300));
    expect(modeOf(r).penDown).toEqual(before);
    expect(pendingTag(r)).toEqual(tag);
    expect(penTimers(r, mark)).toHaveLength(0);
    expect(phaseOf(r).kind).toBe('Armed');
  });
});

describe('A.2 the stroke starts at the cursor when the countdown ends', () => {
  // Validates: v9 A.2 ("the stroke starts at the cursor position when the bar is full, not at the click position")
  it('commit by the timer: Preview with A and the first path point at the latest cursor, not at the click point', () => {
    const r = live();
    const click0 = inCanvas(r, 100, 100);
    const t0 = startCountdown(r, click0);
    const later = inCanvas(r, 420, 260);
    r.t = t0 + 500;
    stroke(r, later);
    expect(modeOf(r).penDown!.cursor).toEqual(local(r, later)); // the cursor keeps following during the countdown
    expect(phaseOf(r).kind).toBe('Armed');
    fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
    const ph = phaseOf(r);
    expect(ph.kind).toBe('Preview');
    if (ph.kind !== 'Preview') return;
    expect(ph.tool).toBe('Free');
    expect(ph.a).toEqual(local(r, later));
    expect(ph.points).toEqual([local(r, later)]);
    expect(opsOf(r)).toHaveLength(0);
    expectNoCountdown(r);
  });

  it('commit by a head sample at or after the due time: Preview starts at that sample', () => {
    const r = live();
    const t0 = startCountdown(r, inCanvas(r, 100, 100));
    const at = inCanvas(r, 350, 240);
    r.t = t0 + PEN_DOWN_DELAY_MS - 10; // step() adds 10: the sample lands exactly on the due time
    stroke(r, at);
    const ph = phaseOf(r);
    expect(ph.kind).toBe('Preview');
    if (ph.kind !== 'Preview') return;
    expect(ph.a).toEqual(local(r, at));
    expect(ph.points).toEqual([local(r, at)]);
    expectNoCountdown(r);
  });

  it('with no head movement the stroke starts at the click point', () => {
    const r = live();
    const p = inCanvas(r, 250, 180);
    const t0 = startCountdown(r, p);
    fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
    const ph = phaseOf(r);
    if (ph.kind !== 'Preview') throw new Error('expected Preview');
    expect(ph.a).toEqual(local(r, p));
  });

  it('the stroke then follows the head: points are appended after the commit', () => {
    const r = live();
    const t0 = startCountdown(r, inCanvas(r, 100, 100));
    fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
    stroke(r, inCanvas(r, 140, 120));
    stroke(r, inCanvas(r, 180, 100));
    const ph = phaseOf(r);
    if (ph.kind !== 'Preview') throw new Error('expected Preview');
    expect(ph.points).toHaveLength(3);
  });

  it('P-pen-down-start: for either pen, any click and any in-canvas drift, the stroke starts at the last cursor sample (property)', () => {
    fc.assert(fc.property(
      fc.constantFrom<'Free' | 'ErasePen'>('Free', 'ErasePen'),
      fc.record({ x: fc.integer({ min: 40, max: 1280 }), y: fc.integer({ min: 40, max: 470 }) }),
      fc.array(fc.record({ x: fc.integer({ min: 40, max: 1280 }), y: fc.integer({ min: 40, max: 470 }) }), { maxLength: 8 }),
      (tool, first, drift) => {
        const r = live();
        const t0 = startCountdown(r, inCanvas(r, first.x, first.y), tool);
        let last = inCanvas(r, first.x, first.y);
        drift.forEach((d, i) => {
          r.t = t0 + 50 + i * 50; // all before the due time
          last = inCanvas(r, d.x, d.y);
          stroke(r, last);
        });
        expect(phaseOf(r).kind).toBe('Armed');
        fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
        const ph = phaseOf(r);
        expect(ph.kind).toBe('Preview');
        if (ph.kind !== 'Preview') return;
        expect(ph.tool).toBe(tool);
        expect(ph.a).toEqual(local(r, last));
        expect(ph.points).toEqual([local(r, last)]);
        expect(opsOf(r)).toHaveLength(0);
      },
    ), FC);
  });
});

describe('A.3 the voice path uses the same countdown', () => {
  // Validates: v9 A.3 ("No voice command acts instantly for pen-down")
  it('"vẽ tự do" on the canvas starts the countdown at the latched point: Armed, not Preview', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    const mark = r.fx.length;
    say(r, 'vẽ tự do', p);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Free' });
    expect(modeOf(r).penDown).toMatchObject({ tool: 'Free', cursor: local(r, p) });
    expect(penTimers(r, mark)).toHaveLength(1);
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
  });

  it('"vẽ tự do" becomes a stroke only when the countdown ends, starting at the cursor then', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    const t0 = modeOf(r).penDown!.startedMs;
    const later = inCanvas(r, 380, 230);
    r.t = t0 + 400;
    stroke(r, later);
    fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
    const ph = phaseOf(r);
    if (ph.kind !== 'Preview') throw new Error('expected Preview');
    expect(ph.tool).toBe('Free');
    expect(ph.a).toEqual(local(r, later));
  });

  it('"chốt" while Pencil is armed starts the countdown too', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Free' });
    say(r, 'chốt', inCanvas(r, 200, 150));
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'Free' });
    expect(modeOf(r).penDown).toMatchObject({ tool: 'Free' });
  });

  it('"tẩy nét" on the canvas starts an ErasePen countdown; off the canvas it only arms the tool', () => {
    const r = live();
    const toolbarPoint: Point = { x: 600, y: 5 };
    say(r, 'tẩy nét', toolbarPoint);
    expect(phaseOf(r)).toEqual({ kind: 'Armed', tool: 'ErasePen' });
    expectNoCountdown(r);
    say(r, 'chốt', inCanvas(r, 100, 100));
    expect(modeOf(r).penDown).toMatchObject({ tool: 'ErasePen' });
    expect(phaseOf(r).kind).toBe('Armed');
    const t0 = modeOf(r).penDown!.startedMs;
    fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
    expect(phaseOf(r)).toMatchObject({ kind: 'Preview', tool: 'ErasePen' });

    const r2 = live();
    say(r2, 'tẩy nét', inCanvas(r2, 100, 100));
    expect(phaseOf(r2)).toEqual({ kind: 'Armed', tool: 'ErasePen' });
    expect(modeOf(r2).penDown).toMatchObject({ tool: 'ErasePen' });
  });

  it('"vẽ tự do" with the cursor off the canvas starts no countdown and refuses with bad feedback', () => {
    const r = live();
    say(r, 'vẽ tự do', { x: 2, y: 2 });
    expectNoCountdown(r);
    expect(phaseOf(r).kind).toBe('Move');
    expect(feedbackOf(r).at(-1)!.tone).toBe('bad');
  });

  it('"hủy" (cancel) during a voice countdown cancels it and draws nothing', () => {
    const r = live();
    say(r, 'vẽ tự do', inCanvas(r, 300, 200));
    const tag = pendingTag(r);
    const due = modeOf(r).penDown!.dueMs;
    say(r, 'hủy', null);
    expectNoCountdown(r);
    expect(phaseOf(r).kind).not.toBe('Preview');
    fire(r, tag, due); // the stale timer changes nothing
    expect(phaseOf(r).kind).not.toBe('Preview');
    expect(opsOf(r)).toHaveLength(0);
  });
});

describe('A.4 cancel: nothing is drawn', () => {
  /** Run a cancelling step, then check the countdown is gone, a late (stale) timer cannot start a stroke, and nothing is drawn. */
  function expectCancelled(r: Rig, cancel: () => void): void {
    const tag = pendingTag(r);
    const due = modeOf(r).penDown!.dueMs;
    cancel();
    expectNoCountdown(r);
    expect(phaseOf(r).kind).not.toBe('Preview');
    fire(r, tag, due);
    expect(phaseOf(r).kind).not.toBe('Preview');
    stroke(r, inCanvas(r, 320, 220), 2000); // a later head sample must not resurrect it
    expect(phaseOf(r).kind).not.toBe('Preview');
    expect(opsOf(r)).toHaveLength(0);
  }

  // Validates: v9 A.4 (Back = left eye)
  it('Back (left eye) cancels the countdown and drops the draft', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200));
    expectCancelled(r, () => act(r, { kind: 'back' }));
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('Back never undoes a finished shape while a countdown is pending', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    click(r, inCanvas(r, 100, 100));
    click(r, inCanvas(r, 300, 100));
    expect(opsOf(r)).toHaveLength(1);
    startCountdown(r, inCanvas(r, 300, 300));
    act(r, { kind: 'back' });
    expectNoCountdown(r);
    expect(opsOf(r)).toHaveLength(1);
  });

  // Validates: v9 A.4 ("cancel")
  it('the native cancel action cancels the countdown', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200));
    expectCancelled(r, () => act(r, { kind: 'cancel' }));
  });

  // Validates: v9 A.4 ("leaving the canvas during the countdown cancels it")
  it('a head sample off the canvas during the countdown cancels it; the stale timer draws nothing', () => {
    const r = live();
    const t0 = startCountdown(r, inCanvas(r, 300, 200));
    r.t = t0 + 300;
    expectCancelled(r, () => stroke(r, { x: 600, y: 5 })); // on the toolbar row
  });

  it('for either pen, any off-canvas aim during the countdown cancels it (property)', () => {
    fc.assert(fc.property(
      fc.constantFrom<'Free' | 'ErasePen'>('Free', 'ErasePen'),
      fc.constantFrom<Point>({ x: 600, y: 5 }, { x: 3, y: 400 }, { x: 1360, y: 400 }, { x: 600, y: 760 }),
      fc.integer({ min: 0, max: 900 }),
      (tool, off, wait) => {
        const r = live();
        const t0 = startCountdown(r, inCanvas(r, 300, 200), tool);
        r.t = t0 + wait;
        stroke(r, off);
        expectNoCountdown(r);
        expect(phaseOf(r).kind).not.toBe('Preview');
      },
    ), FC);
  });

  // Validates: v9 A.4 + app contract: face loss
  it('losing the face (availability waiting / locked / Rest) cancels the countdown', () => {
    for (const state of ['waiting', 'locked', 'Rest'] as const) {
      const r = live();
      startCountdown(r, inCanvas(r, 300, 200));
      expectCancelled(r, () => setAvailability(r, state));
    }
  });

  it('a manual pause (Rest) cancels the countdown', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200));
    expectCancelled(r, () => act(r, { kind: 'pause' }));
    expect(modeOf(r).availability).toBe('Rest');
  });

  it('if the face is not live when the countdown ends, nothing starts', () => {
    // Face loss clears the countdown, so the timer carries a stale tag; either way nothing may start without a live face.
    const r = live();
    const t0 = startCountdown(r, inCanvas(r, 300, 200));
    const tag = pendingTag(r);
    setAvailability(r, 'waiting');
    fire(r, tag, t0 + PEN_DOWN_DELAY_MS);
    expect(phaseOf(r).kind).not.toBe('Preview');
    expect(opsOf(r)).toHaveLength(0);
  });

  // Validates: v9 A.4 + B/C (settings / teach open): app.ts onSettingsToggle / onOpenTeach dispatch `select-tool` with the armed
  // tool while a countdown runs; the session must drop the countdown and keep the tool armed so closing the window resumes cleanly.
  it('settings / teach open: re-selecting the armed tool drops the countdown and keeps the tool armed', () => {
    for (const tool of ['Free', 'ErasePen'] as const) {
      const r = live();
      startCountdown(r, inCanvas(r, 300, 200), tool);
      expectCancelled(r, () => act(r, { kind: 'select-tool', tool }));
      expect(phaseOf(r)).toMatchObject({ kind: 'Armed', tool });
    }
  });

  it('opening the shapes panel, locking the cursor, or stopping the camera cancels the countdown', () => {
    const cases: ReadonlyArray<readonly [string, UiAction]> = [
      ['shapes panel', { kind: 'shapes' }], ['lock', { kind: 'clutch' }], ['stop', { kind: 'stop' }],
    ];
    for (const [name, action] of cases) {
      const r = live();
      startCountdown(r, inCanvas(r, 300, 200));
      const tag = pendingTag(r);
      const due = modeOf(r).penDown!.dueMs;
      act(r, action);
      expect(modeOf(r).penDown ?? null, name).toBeNull();
      expect(modeOf(r).pending.penDown, name).toBeUndefined();
      fire(r, tag, due);
      expect(phaseOf(r).kind, name).not.toBe('Preview');
    }
  });

  it('choosing another tool during the countdown cancels it', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200));
    expectCancelled(r, () => act(r, { kind: 'select-tool', tool: 'Move' }));
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('a new countdown after a cancel works and ignores the old tag', () => {
    const r = live();
    startCountdown(r, inCanvas(r, 300, 200));
    const oldTag = pendingTag(r);
    act(r, { kind: 'back' });
    const t1 = startCountdown(r, inCanvas(r, 400, 250));
    const newTag = pendingTag(r);
    expect(newTag).not.toEqual(oldTag);
    fire(r, oldTag, t1 + 10); // stale
    expect(phaseOf(r).kind).toBe('Armed');
    fire(r, newTag, t1 + PEN_DOWN_DELAY_MS);
    expect(phaseOf(r).kind).toBe('Preview');
  });
});

describe('A.5 pen UP stays immediate', () => {
  /** A committed pencil stroke with a path of `n` extra points, pen down already (countdown ended). */
  function penIsDown(r: Rig, tool: 'Free' | 'ErasePen' = 'Free', extra = 4): void {
    const t0 = startCountdown(r, inCanvas(r, 100, 100), tool);
    fire(r, pendingTag(r), t0 + PEN_DOWN_DELAY_MS);
    for (let i = 1; i <= extra; i++) stroke(r, inCanvas(r, 100 + 40 * i, 100 + 15 * i));
    expect(phaseOf(r).kind).toBe('Preview');
  }

  // Validates: v9 A.5
  it('the lift click commits the stroke at once: one operation, back to Move, no new countdown', () => {
    const r = live();
    penIsDown(r);
    const mark = r.fx.length;
    click(r, inCanvas(r, 300, 160));
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
    expect(phaseOf(r).kind).toBe('Move');
    expectNoCountdown(r);
    expect(penTimers(r, mark)).toHaveLength(0);
  });

  it('the eraser lift click also commits at once', () => {
    const r = live();
    penIsDown(r, 'ErasePen');
    click(r, inCanvas(r, 300, 160));
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('ErasePen');
    expect(phaseOf(r).kind).toBe('Move');
    expectNoCountdown(r);
  });

  it('voice "xong" and "chốt" lift at once and start no countdown', () => {
    for (const word of ['xong', 'chốt']) {
      const r = live();
      penIsDown(r);
      const mark = r.fx.length;
      say(r, word, inCanvas(r, 300, 160));
      expect(opsOf(r), word).toHaveLength(1);
      expect(phaseOf(r).kind, word).toBe('Move');
      expectNoCountdown(r);
      expect(penTimers(r, mark), word).toHaveLength(0);
    }
  });

  it('the native lift-pen action (pen left the canvas) commits at once', () => {
    const r = live();
    penIsDown(r);
    act(r, { kind: 'lift-pen' });
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('a click while the pen is down never starts a second countdown, even when the lift is refused (stroke too short)', () => {
    const r = live();
    penIsDown(r, 'Free', 1);
    const mark = r.fx.length;
    click(r, inCanvas(r, 140, 115));
    expectNoCountdown(r);
    expect(penTimers(r, mark)).toHaveLength(0);
  });
});
