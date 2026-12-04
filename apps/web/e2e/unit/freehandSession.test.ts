// v4-T7 [test] - session: spoken hold/release (cursor lock), lock-event, freehand stroke and stroke width.
// Validates: debate v4 (docs/spec-debate/v4/TOM-TAT.md): verdict 2 ("giữ" locks at the latched point, a spoken shape while
//            Held is centred at the held point, "thả" enters Reanchor, lock-event reanchored -> Tracking and
//            reanchor-timeout -> Held) and the drawing-tool items (freehand "vẽ tự do" / "xong" / "hủy", "nét to" and
//            "nét nhỏ" = 8 / 3 px).
// Interface source: apps/web/src/core/session.ts (spoken, strokePoint, lock-event), draw/model/operations.ts (Free).
// Helpers mirror spokenSession.test.ts. Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { PX_PER_CM } from '../../src/draw/model/voiceShapes.ts';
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

/** Started session: availability waiting, pointer Tracking at the stage centre, Voice Studio. */
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  // v9 A: a pen-down countdown commits only while the face is tracked, so the fixture reports availability live.
  r.s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: r.s.state().generation, context: r.s.state().context, request: 0 } });
  // v6 shape assist (DECISION-assist.md B) is on by default and would turn these straight test strokes into Lines.
  // This file tests raw freehand and plain two-point behaviour, so the assist is off here; assist.test.ts and
  // confine.test.ts cover it switched on.
  act(r, { kind: 'set-shape-assist', enabled: false });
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
const lockEvent = (r: Rig, event: 'reanchored' | 'reanchor-timeout', position: Point): void => {
  r.s.dispatch({ type: 'lock-event', tMs: r.now(), event, position });
};

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const local = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const feedbackOf = (r: Rig) =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');
const phaseOf = (r: Rig) => r.s.state().draw.phase;

describe('spoken "giữ" / "thả" (cursor lock)', () => {
  // Validates: debate v4 verdict 2: lock at the latched point, release waits for a still head
  it('"giữ" holds at the latched point, not at the stage centre', () => {
    const r = live();
    const p = inCanvas(r, 220, 140);
    say(r, 'giữ', p);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: p });
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
  });

  it('"giữ" while already Held changes nothing; "thả" while Tracking changes nothing', () => {
    const r = live();
    const before = r.s.state();
    say(r, 'thả', inCanvas(r, 10, 10));
    expect(r.s.state()).toBe(before);

    say(r, 'giữ', inCanvas(r, 220, 140));
    const held = r.s.state();
    say(r, 'giữ', inCanvas(r, 400, 300));
    expect(r.s.state()).toBe(held);
  });

  it('a spoken sized shape while Held is centred at the held point, not the new latched point', () => {
    const r = live();
    const held = inCanvas(r, 200, 150);
    say(r, 'giữ', held);
    say(r, 'hình vuông bốn phân', inCanvas(r, 600, 350)); // the latched point is elsewhere: Held wins
    const ops = opsOf(r);
    expect(ops).toHaveLength(1);
    const c = local(r, held);
    const half = (4 * PX_PER_CM) / 2;
    expect(ops[0]!.a.x).toBeCloseTo(c.x - half, 6);
    expect(ops[0]!.a.y).toBeCloseTo(c.y - half, 6);
    expect(ops[0]!.b.x).toBeCloseTo(c.x + half, 6);
    expect(ops[0]!.b.y).toBeCloseTo(c.y + half, 6);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held }); // the lock stays
  });

  it('"thả" while Held enters Reanchor at the held point', () => {
    const r = live();
    const held = inCanvas(r, 200, 150);
    say(r, 'giữ', held);
    say(r, 'thả', inCanvas(r, 500, 300));
    const p = r.s.state().pointer;
    expect(p.kind).toBe('Reanchor');
    if (p.kind === 'Reanchor') expect(p.position).toEqual(held);
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
  });

  it('a second "thả" during Reanchor does not leave or restart it', () => {
    const r = live();
    say(r, 'giữ', inCanvas(r, 200, 150));
    say(r, 'thả', inCanvas(r, 200, 150));
    const re = r.s.state();
    say(r, 'thả', inCanvas(r, 200, 150));
    expect(r.s.state().pointer).toEqual(re.pointer);
  });
});

describe('lock-event (pipeline reports the end of a reanchor)', () => {
  // Validates: debate v4 verdict 2: reanchored -> Tracking at the held point; timeout -> Held (no stuck Reanchor)
  function reanchoring(): { r: Rig; held: Point } {
    const r = live();
    const held = inCanvas(r, 200, 150);
    say(r, 'giữ', held);
    say(r, 'thả', held);
    expect(r.s.state().pointer.kind).toBe('Reanchor');
    return { r, held };
  }

  it('"reanchored" gives Tracking at the reported position with a zero offset', () => {
    const { r, held } = reanchoring();
    lockEvent(r, 'reanchored', held);
    expect(r.s.state().pointer).toEqual({ kind: 'Tracking', position: held, offset: { x: 0, y: 0 } });
  });

  it('"reanchor-timeout" gives Held at the reported position (not stuck in Reanchor)', () => {
    const { r, held } = reanchoring();
    lockEvent(r, 'reanchor-timeout', held);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });
  });

  it('the cycle can repeat: hold, release, reanchor, hold again', () => {
    const { r, held } = reanchoring();
    lockEvent(r, 'reanchored', held);
    const next = inCanvas(r, 320, 220);
    say(r, 'giữ', next);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: next });
  });

  it('a lock-event outside Reanchor is ignored (Tracking and Held keep their state)', () => {
    const r = live();
    const tracking = r.s.state();
    lockEvent(r, 'reanchored', inCanvas(r, 5, 5));
    lockEvent(r, 'reanchor-timeout', inCanvas(r, 5, 5));
    expect(r.s.state()).toBe(tracking);
    const held = inCanvas(r, 200, 150);
    say(r, 'giữ', held);
    lockEvent(r, 'reanchored', inCanvas(r, 5, 5));
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });
  });

  it('the context advances (stale commands from before the lock change cannot act)', () => {
    const { r, held } = reanchoring();
    const ctx = r.s.state().context;
    lockEvent(r, 'reanchored', held);
    expect(r.s.state().context).toBeGreaterThan(ctx);
  });
});

describe('freehand: "vẽ tự do", stroke-point, "xong", "hủy"', () => {
  // Validates: debate v4 drawing tools: freehand stroke follows the head pointer, "xong" lifts the pen, "hủy" drops it
  it('"vẽ tự do" on the canvas enters Preview with tool Free, A and the path starting at the latched point', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    const ph = phaseOf(r);
    expect(ph.kind).toBe('Preview');
    if (ph.kind !== 'Preview') return;
    expect(ph.tool).toBe('Free');
    expect(ph.a).toEqual(local(r, p));
    expect(ph.points).toEqual([local(r, p)]);
    expect(opsOf(r)).toHaveLength(0);
    expect(feedbackOf(r).at(-1)!.tone).toBe('info');
  });

  it('"vẽ tự do" with the pointer off the canvas or without a latched point refuses with "bad" feedback', () => {
    const r = live();
    say(r, 'vẽ tự do', { x: 2, y: 2 }); // outside the canvas rectangle (toolbar / margin area)
    expect(phaseOf(r).kind).toBe('Move');
    expect(feedbackOf(r).at(-1)!.tone).toBe('bad');
    say(r, 'vẽ tự do', null);
    expect(phaseOf(r).kind).toBe('Move');
    expect(feedbackOf(r).at(-1)!.tone).toBe('bad');
  });

  it('stroke-point appends points at least 2 px from the last one', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    stroke(r, { x: p.x + 1, y: p.y }); // 1 px: ignored
    stroke(r, { x: p.x + 1.9, y: p.y }); // < 2 px: ignored
    stroke(r, { x: p.x + 2, y: p.y }); // exactly 2 px: appended
    stroke(r, { x: p.x + 3, y: p.y }); // 1 px from the new last point: ignored
    stroke(r, { x: p.x + 2, y: p.y + 5 }); // appended
    const ph = phaseOf(r);
    if (ph.kind !== 'Preview') throw new Error('expected Preview');
    expect(ph.points).toEqual([local(r, p), local(r, { x: p.x + 2, y: p.y }), local(r, { x: p.x + 2, y: p.y + 5 })]);
  });

  it('stroke-point ignores points off the canvas and does nothing outside a Free preview', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    stroke(r, p); // Move phase
    expect(phaseOf(r).kind).toBe('Move');
    say(r, 'vẽ tự do', p);
    stroke(r, { x: 2, y: 2 });
    stroke(r, { x: -50, y: 400 });
    stroke(r, { x: STAGE.width + 20, y: 400 });
    stroke(r, { x: canvasOf(r).x + canvasOf(r).width + 30, y: p.y });
    const ph = phaseOf(r);
    if (ph.kind !== 'Preview') throw new Error('expected Preview');
    expect(ph.points).toEqual([local(r, p)]);
  });

  it('P-free-path: the recorded path is exactly the greedy 2 px-spaced subsequence of the in-canvas points', () => {
    fc.assert(fc.property(
      fc.array(fc.record({
        dx: fc.integer({ min: -40, max: 400 }), dy: fc.integer({ min: -40, max: 300 }), jitter: fc.double({ min: 0, max: 4, noNaN: true }),
      }), { maxLength: 60 }),
      (pts) => {
        const r = live();
        const c = canvasOf(r);
        const start = inCanvas(r, 200, 150);
        say(r, 'vẽ tự do', start);
        let last = local(r, start);
        const expected: Point[] = [last];
        for (const q of pts) {
          const stage: Point = { x: c.x + 10 + q.dx + q.jitter, y: c.y + 10 + q.dy };
          // Only points clearly inside (8 px margin) or clearly outside the canvas rectangle are sent: the band at the edge
          // depends on blockers and is not part of this property.
          const inside = stage.x >= c.x + 8 && stage.x <= c.x + c.width - 8 && stage.y >= c.y + 8 && stage.y <= c.y + c.height - 8;
          const outside = stage.x < c.x - 1 || stage.x > c.x + c.width + 1 || stage.y < c.y - 1 || stage.y > c.y + c.height + 1;
          if (!inside && !outside) continue;
          stroke(r, stage);
          if (!inside) continue;
          const l = local(r, stage);
          if (Math.hypot(l.x - last.x, l.y - last.y) >= 2) { expected.push(l); last = l; }
        }
        const ph = phaseOf(r);
        if (ph.kind !== 'Preview') throw new Error('expected Preview');
        expect(ph.points).toEqual(expected);
      },
    ), FC);
  });

  it('"xong" commits one Free operation with the recorded path plus the final point, and returns to Move', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    const path = [10, 20, 30, 40].map((d) => ({ x: p.x + d, y: p.y + d / 2 }));
    for (const q of path) stroke(r, q);
    say(r, 'xong', null);
    const ops = opsOf(r);
    expect(ops).toHaveLength(1);
    const op = ops[0]!;
    expect(op.tool).toBe('Free');
    const recorded = [local(r, p), ...path.map((q) => local(r, q))];
    expect(op.points!.slice(0, recorded.length)).toEqual(recorded);
    expect(op.points!.length).toBeGreaterThanOrEqual(recorded.length);
    expect(op.a).toEqual(local(r, p));
    expect(op.b).toEqual(op.points![op.points!.length - 1]);
    expect(phaseOf(r).kind).toBe('Move');
    expect(feedbackOf(r).at(-1)!.tone).toBe('ok');
  });

  it('one undo step removes the freehand stroke', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    for (const d of [10, 20, 30]) stroke(r, { x: p.x + d, y: p.y });
    say(r, 'xong', null);
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('"xong" does not depend on where the cursor is: it never routes to a control under it', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    for (const d of [10, 20, 30]) stroke(r, { x: p.x + d, y: p.y });
    say(r, 'xong', { x: 2, y: 2 }); // latched point over the margin / a control
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
  });

  it('"hủy" drops the open stroke without adding an operation', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    for (const d of [10, 20, 30]) stroke(r, { x: p.x + d, y: p.y });
    say(r, 'hủy', p);
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(0);
    stroke(r, { x: p.x + 50, y: p.y }); // no open stroke any more
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('"xong" with only the start point refuses with "bad" feedback and keeps the stroke open', () => {
    const r = live();
    say(r, 'vẽ tự do', inCanvas(r, 300, 200));
    say(r, 'xong', null);
    expect(opsOf(r)).toHaveLength(0);
    expect(phaseOf(r).kind).toBe('Preview');
    expect(feedbackOf(r).at(-1)!.tone).toBe('bad');
  });

  it('P-free-short: "xong" refuses a stroke with fewer than 3 points and commits one with 3 or more', () => {
    // The lift point is appended only when it differs from the last recorded point. "xong" is sent here without a point,
    // so the recorded path is the start point plus k appended points. k = 0 or 1 gives 1 or 2 points: refused, stroke open.
    // k >= 2 gives 3 or more points: one Free operation.
    fc.assert(fc.property(fc.integer({ min: 0, max: 5 }), (k) => {
      const r = live();
      const p = inCanvas(r, 300, 200);
      say(r, 'vẽ tự do', p);
      for (let i = 1; i <= k; i++) stroke(r, { x: p.x + 20 * i, y: p.y });
      say(r, 'xong', null);
      for (const op of opsOf(r)) expect(op.points!.length).toBeGreaterThanOrEqual(3);
      if (k < 2) {
        expect(opsOf(r)).toHaveLength(0);
        expect(phaseOf(r).kind).toBe('Preview');
        expect(feedbackOf(r).at(-1)!.tone).toBe('bad');
      } else {
        expect(opsOf(r)).toHaveLength(1);
      }
    }), { ...FC, numRuns: 30 });
  });

  it('"xong" with no pending stroke or shape does nothing', () => {
    const r = live();
    const before = r.s.state();
    r.fx.length = 0;
    say(r, 'xong', inCanvas(r, 300, 200));
    expect(r.s.state()).toBe(before);
    expect(r.fx).toEqual([]);
  });
});

describe('stroke width words', () => {
  // Validates: debate v5 DECISION.md item 1 + R9.9: four widths [3, 8, 16, 32] px by voice:
  //   "nét mảnh"/"nét nhỏ" 3, "nét vừa" 8, "nét to"/"nét dày"/"nét đậm" 16, "nét rất to"/"nét rất đậm" 32
  it('debate v5: the four width words set 3, 8, 16 and 32 px, also through the synonyms', () => {
    expect(INK_WIDTHS_PX).toEqual([3, 8, 16, 32]);
    const r = live();
    const cases: ReadonlyArray<readonly [string, number]> = [
      ['nét rất to', 32], ['nét mảnh', 3], ['nét to', 16], ['nét nhỏ', 3], ['nét vừa', 8], ['nét dày', 16],
      ['nét rất đậm', 32], ['nét vừa', 8], ['nét đậm', 16],
    ];
    for (const [text, px] of cases) {
      say(r, text, null);
      expect(r.s.state().draw.ink.widthPx, text).toBe(px);
    }
  });

  it('the chosen width applies to the next freehand stroke', () => {
    const r = live();
    say(r, 'nét vừa', null);
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    for (const d of [10, 20, 30]) stroke(r, { x: p.x + d, y: p.y });
    say(r, 'xong', null);
    expect(opsOf(r)[0]!.widthPx).toBe(8);
  });

  it('debate v5: a width word also applies to the next freehand stroke at 32 px ("nét rất đậm")', () => {
    const r = live();
    say(r, 'nét rất đậm', null);
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    for (const d of [10, 20, 30]) stroke(r, { x: p.x + d, y: p.y });
    say(r, 'xong', null);
    expect(opsOf(r)[0]!.widthPx).toBe(32);
  });
});
