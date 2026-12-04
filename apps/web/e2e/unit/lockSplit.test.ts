// v11-T5 [test] - reproduce "pencil lost / stroke split after Lock then unlock".
// Spec source: docs/spec-debate/v11/TASKS.md T5. Arms Pencil (Free), draws, locks (CLUTCH), moves the head, unlocks,
// continues, finishes, and asserts ONE operation. Seeds: fast-check seed 42 is not needed (example-based).

import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AppEvent, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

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

function settlePenDown(r: Rig): void {
  const m = r.s.state();
  const tag = m.pending.penDown;
  if (m.penDown == null || tag === undefined) return;
  r.skipTo(m.penDown.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: m.penDown.dueMs });
}
const act = (r: Rig, action: UiAction): void => { r.s.dispatch({ type: 'native-action', tMs: r.now(), action }); settlePenDown(r); };
function mediaTag(r: Rig): Tag {
  for (let i = r.fx.length - 1; i >= 0; i--) { const e = r.fx[i]!; if (e.type === 'start-media') return e.tag; }
  throw new Error('no start-media effect');
}
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: r.now(), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  r.s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: r.s.state().generation, context: r.s.state().context, request: 0 } });
  act(r, { kind: 'set-shape-assist', enabled: false });
  return r;
}
function say(r: Rig, text: string, at: Point | null): void {
  const event: AppEvent = { type: 'spoken', tMs: r.now(), value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: r.now() } };
  r.s.dispatch(event);
  settlePenDown(r);
}
const stroke = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };
const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const phaseOf = (r: Rig) => r.s.state().draw.phase;

function drawSome(r: Rig, from: Point, n: number): Point {
  let p = from;
  for (let i = 0; i < n; i++) { p = { x: p.x + 10, y: p.y + 4 }; stroke(r, p); }
  return p;
}

describe('v11 T5: Pencil stroke survives Lock then unlock', () => {
  it('pencil armed, draw, lock via native clutch, head moves, unlock, continue, finish -> exactly ONE Free operation', () => {
    const r = live();
    const start = inCanvas(r, 200, 150);
    say(r, 'vẽ tự do', start);
    expect(phaseOf(r).kind).toBe('Preview');
    let p = drawSome(r, start, 5);

    // Lock (CLUTCH) at the last displayed point.
    act(r, { kind: 'clutch' });
    expect(r.s.state().pointer.kind).toBe('Held');
    expect(phaseOf(r).kind).toBe('Preview'); // the pen is not lifted by the lock
    const during = phaseOf(r);

    // Head moves while locked: the cursor is held, so the app feeds no new ink (or the same held point).
    const heldAt = (r.s.state().pointer as { position: Point }).position;
    for (let i = 0; i < 5; i++) stroke(r, heldAt);
    expect(phaseOf(r).kind).toBe('Preview');
    expect(phaseOf(r).kind === 'Preview' && during.kind === 'Preview' ? (phaseOf(r) as typeof during).tool : null).toBe('Free');

    // Unlock: CLUTCH again -> Reanchor, pipeline reports reanchored at a new place.
    act(r, { kind: 'clutch' });
    expect(r.s.state().pointer.kind).toBe('Reanchor');
    p = { x: p.x + 120, y: p.y + 60 };
    r.s.dispatch({ type: 'lock-event', tMs: r.now(), event: 'reanchored', position: p });
    expect(r.s.state().pointer.kind).toBe('Tracking');
    expect(phaseOf(r).kind).toBe('Preview');
    expect(opsOf(r)).toHaveLength(0);

    drawSome(r, p, 5);
    // Finish the stroke ("xong").
    say(r, 'xong', null);
    const ops = opsOf(r);
    expect(ops).toHaveLength(1);
    expect(ops[0]!.tool).toBe('Free');
  });

  it('same sequence with the spoken words "giữ" / "thả" -> exactly ONE Free operation', () => {
    const r = live();
    const start = inCanvas(r, 200, 150);
    say(r, 'vẽ tự do', start);
    const p = drawSome(r, start, 5);
    say(r, 'giữ', p);
    expect(r.s.state().pointer.kind).toBe('Held');
    expect(phaseOf(r).kind).toBe('Preview');
    say(r, 'thả', p);
    expect(r.s.state().pointer.kind).toBe('Reanchor');
    const q = { x: p.x + 100, y: p.y + 50 };
    r.s.dispatch({ type: 'lock-event', tMs: r.now(), event: 'reanchored', position: q });
    expect(phaseOf(r).kind).toBe('Preview');
    drawSome(r, q, 5);
    say(r, 'xong', null);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Free');
  });
});
