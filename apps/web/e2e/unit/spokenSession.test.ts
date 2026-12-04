// Task 22.2 [test] - session reducer `spoken` event and `voice-feedback` effect (interaction v3).
// Validates: proposal-v3 R22.2, R22.4, R22.5, R22.6, R22.8, R24.1, R24.3 (and A1 for the colour preset names).
// Spec source: docs/spec-debate/proposal-v3.md; INTERACTION-V3-DEBATE.md §7. Helpers mirror session.test.ts.
// Tests drive the public `createSession` and `dispatch`; they read state through `session.state()` and effects
// through `session.effects()`, and use `transition` only where the returned effects list is the observable.

import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, AppMode, Tag, UiAction } from '../../src/model/index.ts';
import { createSession, transition } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { centreOf } from '../../src/layout/index.ts';
import { INK_COLOURS, INK_WIDTHS_PX } from '../../src/draw/model/state.ts';
import { PX_PER_CM } from '../../src/draw/model/voiceShapes.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

// ---- harness (mirrors session.test.ts) -------------------------------------------------------------

interface Rig {
  readonly s: Session;
  readonly fx: AppEffect[];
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

/** Start, then deliver the media result: the session is `waiting` with a live Voice Studio. */
function live(): Rig {
  const r = rig(true);
  act(r, { kind: 'start' });
  r.s.dispatch({
    type: 'media-result', tMs: r.now(), tag: startEffectTag(r, 'start-media'),
    result: { ok: true, value: 'started' },
  });
  return r;
}

/** Sends one recognised utterance. `at` is the latched position (stage coordinates) or null. */
function say(r: Rig, text: string, at: Point | null): void {
  const event: AppEvent = {
    type: 'spoken', tMs: r.now(),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() },
  };
  r.s.dispatch(event);
}

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
/** A stage point inside the canvas at offset (dx, dy) from the canvas top-left. */
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const feedbackOf = (r: Rig) =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');

// ---- R22.4: sized shape at the latched point --------------------------------------------------------

describe('spoken session: sized shapes (R22.4, R22.6)', () => {
  // Validates: proposal-v3 R22.4, R22.6; R24.1 (Tracking allowed)
  it('R22.4: "hình vuông bốn phân" adds exactly one Rect centred at the latched point, side 4 cm, current style', () => {
    const r = live();
    const a = inCanvas(r, 200, 150);
    r.fx.length = 0;
    say(r, 'hình vuông bốn phân', a);

    const ops = opsOf(r);
    expect(ops).toHaveLength(1);
    const op = ops[0]!;
    const canvas = canvasOf(r);
    const cx = a.x - canvas.x;
    const cy = a.y - canvas.y;
    const half = (4 * PX_PER_CM) / 2;
    expect(op.tool).toBe('Rect');
    expect(op.a.x).toBeCloseTo(cx - half, 6);
    expect(op.a.y).toBeCloseTo(cy - half, 6);
    expect(op.b.x).toBeCloseTo(cx + half, 6);
    expect(op.b.y).toBeCloseTo(cy + half, 6);
    expect(op.colour).toBe(INK_COLOURS[0]!.value);
    expect(op.widthPx).toBe(INK_WIDTHS_PX[0]!);
    expect(r.s.state().draw.phase.kind).toBe('Move');

    const feedback = feedbackOf(r);
    expect(feedback).toHaveLength(1);
    expect(feedback[0]!.tone).toBe('ok');
  });

  it('R22.4: one undo step removes the spoken shape', () => {
    const r = live();
    say(r, 'hình vuông bốn phân', inCanvas(r, 200, 150));
    expect(opsOf(r)).toHaveLength(1);
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('R22.5: "hình tròn" without a size enters Preview (Circle) with A at the latched point, adds no operation', () => {
    const r = live();
    const a = inCanvas(r, 300, 200);
    say(r, 'hình tròn', a);

    const m = r.s.state();
    const p = m.draw.phase;
    expect(p.kind).toBe('Preview');
    if (p.kind !== 'Preview') return;
    expect(p.tool).toBe('Circle');
    expect(p.a).toEqual({ x: a.x - canvasOf(r).x, y: a.y - canvasOf(r).y });
    expect(opsOf(r)).toHaveLength(0);
  });

  it('R22.6: a size above the canvas diagonal ("hình vuông 1000 cm") is rejected with feedback, no operation', () => {
    const r = live();
    r.fx.length = 0;
    say(r, 'hình vuông 1000 cm', inCanvas(r, 200, 150));
    expect(opsOf(r)).toHaveLength(0);
    const feedback = feedbackOf(r);
    expect(feedback).toHaveLength(1);
    expect(feedback[0]!.tone).toBe('bad');
    expect(feedback[0]!.text).toContain('larger than');
  });
});

// ---- R22.2: colour commands -------------------------------------------------------------------------

describe('spoken session: colour commands (R22.2, R22.8)', () => {
  // Validates: proposal-v3 R22.2, R22.8; A1 (eight presets, names Red)
  it('"màu đỏ" sets the ink colour to the Red preset', () => {
    const r = live();
    const red = INK_COLOURS.find((c) => c.name === 'Red');
    expect(red).toBeDefined();
    say(r, 'màu đỏ', null);
    expect(r.s.state().draw.ink.colour).toBe(red!.value);
  });

  // Validates: INTERACTION-V3-DEBATE §2.3, proposal-v3 R22.8 (a colour without a preset is unknown, so it is silent).
  it('"màu trắng" (no preset) is unknown: the mode is unchanged and no effects are emitted', () => {
    const r = live();
    const before = r.s.state();
    r.fx.length = 0;
    say(r, 'màu trắng', null);
    expect(r.s.state()).toEqual(before);
    expect(r.fx).toHaveLength(0);
  });
});

// ---- R22.8: silence on normal speech, text on other refusals ----------------------------------------

describe('spoken session: refusals (R22.8)', () => {
  // Validates: proposal-v3 R22.8, R22.3
  it('"hôm nay trời đẹp" (unknown) leaves the mode unchanged and emits no effects', () => {
    const r = live();
    const before = r.s.state();
    r.fx.length = 0;
    say(r, 'hôm nay trời đẹp', inCanvas(r, 200, 150));
    expect(r.s.state()).toEqual(before);
    expect(r.fx).toHaveLength(0);
  });

  it('"hình chữ nhật rộng bốn" (missing dimension) changes nothing and emits one bad feedback tone', () => {
    const r = live();
    const before = r.s.state();
    r.fx.length = 0;
    say(r, 'hình chữ nhật rộng bốn', inCanvas(r, 200, 150));
    expect(r.s.state().draw).toEqual(before.draw);
    const feedback = feedbackOf(r);
    expect(feedback).toHaveLength(1);
    expect(feedback[0]!.tone).toBe('bad');
  });

  it('a latched point on a toolbar target (outside the canvas) adds no operation and emits bad feedback', () => {
    const r = live();
    const toolbar = r.s.state().layout.targets.find((t) => t.id !== 'canvas');
    expect(toolbar).toBeDefined();
    const before = r.s.state().draw;
    r.fx.length = 0;
    say(r, 'hình vuông bốn phân', centreOf(toolbar!.rect));
    expect(r.s.state().draw).toEqual(before);
    const feedback = feedbackOf(r);
    expect(feedback).toHaveLength(1);
    expect(feedback[0]!.tone).toBe('bad');
  });
});

// ---- R24.1: input mode and availability gating ------------------------------------------------------

describe('spoken session: input mode and availability (R24.1, R24.3)', () => {
  // Validates: proposal-v3 R24.1, R24.3
  it('in Voice_Rest any spoken event leaves the mode unchanged with no effects', () => {
    const r = live();
    act(r, { kind: 'set-input-mode', mode: 'Voice_Rest' });
    expect(r.s.state().inputMode).toBe('Voice_Rest');
    const m: AppMode = r.s.state();
    const res = transition(m, {
      type: 'spoken', tMs: ms(5000),
      value: {
        text: 'hình vuông bốn phân', parse: parseVoiceCommand('hình vuông bốn phân'),
        latchedPosition: inCanvas(r, 200, 150), onsetMs: ms(4990),
      },
    });
    expect(res.mode).toEqual(m);
    expect(res.effects).toHaveLength(0);
  });

  it('availability stopped: a spoken event leaves the mode unchanged', () => {
    const r = rig(true); // not started: availability is stopped
    const m: AppMode = r.s.state();
    expect(m.availability).toBe('stopped');
    const res = transition(m, {
      type: 'spoken', tMs: ms(5000),
      value: {
        text: 'hình vuông bốn phân', parse: parseVoiceCommand('hình vuông bốn phân'),
        latchedPosition: inCanvas(r, 200, 150), onsetMs: ms(4990),
      },
    });
    expect(res.mode).toEqual(m);
    expect(res.effects).toHaveLength(0);
  });
});

// ---- R22.4: the 1000 cm rejection and too-small sizes (boundary) ------------------------------------

describe('spoken session: size boundary (R22.6)', () => {
  // Validates: proposal-v3 R22.6 (sizes below 0.2 cm are rejected)
  it('"hình vuông 0 phẩy một cm" (0.1 cm, below 0.2 cm) adds no operation and shows a bad tone', () => {
    const r = live();
    r.fx.length = 0;
    say(r, 'hình vuông 0 phẩy một cm', inCanvas(r, 200, 150));
    expect(opsOf(r)).toHaveLength(0);
    expect(feedbackOf(r).map((e) => e.tone)).toEqual(['bad']);
  });
});

// ---- v3: Square tool and "xong" confirm (PR #13) ----------------------------------------------------

describe('spoken session: square two-point tool and confirm (v3)', () => {
  // Validates: v3 decided behaviour: "hình vuông" without size arms Square with A at the latched point;
  // "chốt" then commits one Square with a = first point and b = second point, both in canvas coords.
  it('"hình vuông" then "chốt" commits one Square op: a = first latched point, b = second (canvas coords)', () => {
    const r = live();
    say(r, 'hình vuông', inCanvas(r, 200, 150));
    expect(r.s.state().draw.phase).toMatchObject({ kind: 'Preview', tool: 'Square', a: { x: 200, y: 150 } });
    expect(opsOf(r)).toHaveLength(0);

    say(r, 'chốt', inCanvas(r, 260, 230));
    const ops = opsOf(r);
    expect(ops).toHaveLength(1);
    expect(ops[0]!.tool).toBe('Square');
    expect(ops[0]!.a.x).toBeCloseTo(200, 6);
    expect(ops[0]!.a.y).toBeCloseTo(150, 6);
    expect(ops[0]!.b.x).toBeCloseTo(260, 6);
    expect(ops[0]!.b.y).toBeCloseTo(230, 6);
    expect(r.s.state().draw.phase.kind).toBe('Move');
  });

  // Validates: v3 decided behaviour: "xong" finishes a pending two-point shape exactly like "chốt".
  it('"hình vuông" then "xong" commits one Square op with the same a and b as "chốt"', () => {
    const r = live();
    say(r, 'hình vuông', inCanvas(r, 200, 150));
    say(r, 'xong', inCanvas(r, 260, 230));
    const ops = opsOf(r);
    expect(ops).toHaveLength(1);
    expect(ops[0]!.tool).toBe('Square');
    expect(ops[0]!.a.x).toBeCloseTo(200, 6);
    expect(ops[0]!.a.y).toBeCloseTo(150, 6);
    expect(ops[0]!.b.x).toBeCloseTo(260, 6);
    expect(ops[0]!.b.y).toBeCloseTo(230, 6);
    expect(r.s.state().draw.phase.kind).toBe('Move');
  });

  // Validates: v3 decided behaviour: "xong" outside Preview does nothing (no mode change, no effects).
  it('"xong" in Move leaves mode unchanged with no effects', () => {
    const r = live();
    const before = r.s.state();
    expect(before.draw.phase.kind).toBe('Move');
    r.fx.length = 0;
    say(r, 'xong', inCanvas(r, 200, 150));
    expect(r.s.state()).toEqual(before);
    expect(opsOf(r)).toHaveLength(0);
    expect(r.fx).toHaveLength(0);
  });
});
