// v11-T4 [test] - B face-loss grace (core/session.ts availability + 'face-grace' timer, pipeline re-anchor on face return) and
// C angle readout rendering (ui/overlay.ts debugLine, drift arrow). Validates: PROPOSAL-hold-drift-face-grace.md B and C.
// Not unit-testable here: the key D toggle and debugLine() text in app.ts (the app needs a DOM); the toggle's visible effect is
// the `debugLine` view field, tested below as shown / not shown.

import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { PointerSample } from '@vj/fusion';
import type { AppEffect, Availability, LayoutSnapshot, Tag, UiAction } from '../../src/model/index.ts';
import { FACE_GRACE_MS, createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';
import { paintOverlay, type OverlayView } from '../../src/ui/overlay.ts';

const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

// ---- session harness (same shape as agyV4Regression.test.ts) ---------------------------------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; now(): MonoMs; skipTo(t: number): void }
function rig(): Rig {
  const s = createSession(STAGE, true);
  const fx: AppEffect[] = [];
  s.effects((e) => { fx.push(e); });
  let t = 1000;
  return { s, fx, now: () => ms((t += 10)), skipTo: (to) => { t = Math.max(t, to); } };
}
function settlePenDown(r: Rig): void {
  const m0 = r.s.state();
  const tag = m0.pending.penDown;
  if (m0.penDown == null || tag === undefined) return;
  if (m0.availability === 'waiting') r.s.dispatch({ type: 'availability', tMs: r.now(), state: 'live', tag: { generation: m0.generation, context: m0.context, request: 0 } });
  const pd = r.s.state().penDown!;
  r.skipTo(pd.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: pd.dueMs });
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
  act(r, { kind: 'set-shape-assist', enabled: false });
  return r;
}
function say(r: Rig, text: string, at: Point | null): void {
  const tMs = r.now();
  r.s.dispatch({ type: 'spoken', tMs, value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: tMs } });
  settlePenDown(r);
}
const strokeAt = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };
const avail = (r: Rig, state: Availability, tMs: MonoMs = r.now(), lastFaceMs?: number): void => {
  const m = r.s.state();
  r.s.dispatch({ type: 'availability', state, tag: { generation: m.generation, context: m.context, request: 0 }, tMs, ...(lastFaceMs === undefined ? {} : { lastFaceMs }) });
};
const canvas = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvas(r).x + dx, y: canvas(r).y + dy });
const ops = (r: Rig) => r.s.state().draw.ink.operations;
const phase = (r: Rig) => r.s.state().draw.phase;
const timers = (r: Rig) => r.fx.filter((e): e is Extract<AppEffect, { type: 'schedule-timer' }> => e.type === 'schedule-timer' && e.timer === 'face-grace');
const fire = (r: Rig, e: Extract<AppEffect, { type: 'schedule-timer' }>, tMs: number = e.dueMs): void => {
  r.skipTo(tMs);
  r.s.dispatch({ type: 'timer', timer: 'face-grace', tag: e.tag, tMs: ms(tMs) });
};

/** Pencil-like freehand stroke with three points, open. */
function openStroke(): { r: Rig; p: Point } {
  const r = live();
  const p = inCanvas(r, 300, 200);
  say(r, 'vẽ tự do', p);
  strokeAt(r, { x: p.x + 20, y: p.y + 5 });
  strokeAt(r, { x: p.x + 40, y: p.y + 10 });
  expect(phase(r).kind).toBe('Preview');
  return { r, p };
}

describe('B: face grace in the session', () => {
  it('FACE_GRACE_MS is 3000', () => { expect(FACE_GRACE_MS).toBe(3000); });

  it('deadline = lastFaceMs + 3000 (not the time of the Rest event), and the timer is scheduled for exactly that', () => {
    const { r } = openStroke();
    const lastFace = 5000;
    r.skipTo(5700);
    avail(r, 'Rest', ms(5700), lastFace); // the Rest event arrives FACE_REST_MS after the last face
    expect(r.s.state().faceGraceUntilMs).toBe(8000);
    const t = timers(r);
    expect(t).toHaveLength(1);
    expect(t[0]!.dueMs).toBe(8000);
  });

  it('without lastFaceMs the grace counts from the event time', () => {
    const { r } = openStroke();
    const t0 = ms(6000);
    r.skipTo(6000);
    avail(r, 'Rest', t0);
    expect(r.s.state().faceGraceUntilMs).toBe(9000);
  });

  it('a face lost for longer than the grace already (lastFaceMs + 3000 <= now) rests at once and lifts the stroke', () => {
    const { r } = openStroke();
    r.skipTo(9000);
    avail(r, 'Rest', ms(9000), 5000);
    expect(r.s.state().availability).toBe('Rest');
    expect(ops(r)).toHaveLength(1);
    expect(phase(r).kind).toBe('Move');
  });

  it('inside the grace the stroke stays open, the tool stays armed, the app is not in Rest, and no operation is committed', () => {
    const { r } = openStroke();
    avail(r, 'Rest');
    const m = r.s.state();
    expect(m.availability).toBe('locked');
    expect(m.restKind).toBeUndefined();
    expect(m.faceGraceUntilMs).not.toBeNull();
    expect(phase(r).kind).toBe('Preview');
    expect(ops(r)).toHaveLength(0);
  });

  it('stroke points arriving while the face is lost add no point', () => {
    const { r, p } = openStroke();
    const n = (phase(r) as { points?: readonly Point[] }).points!.length;
    avail(r, 'Rest');
    strokeAt(r, { x: p.x + 90, y: p.y + 40 });
    strokeAt(r, { x: p.x + 95, y: p.y + 45 });
    expect((phase(r) as { points?: readonly Point[] }).points!.length).toBe(n);
  });

  it('the face returns inside the grace: the same stroke continues as ONE operation and the grace is cleared', () => {
    const { r, p } = openStroke();
    avail(r, 'Rest');
    r.skipTo(r.now() + 2000);
    avail(r, 'live');
    expect(r.s.state().faceGraceUntilMs ?? null).toBeNull();
    expect(r.s.state().availability).not.toBe('Rest');
    strokeAt(r, { x: p.x + 60, y: p.y + 15 });
    strokeAt(r, { x: p.x + 80, y: p.y + 20 });
    expect(phase(r).kind).toBe('Preview');
    say(r, 'xong', null); // lift
    // either the spoken lift committed it or the stroke is still open; in both cases never two operations
    expect(ops(r).length).toBeLessThanOrEqual(1);
  });

  it('a second Rest event inside the grace does not extend the deadline or schedule another timer', () => {
    const { r } = openStroke();
    avail(r, 'Rest');
    const until = r.s.state().faceGraceUntilMs;
    avail(r, 'Rest');
    expect(r.s.state().faceGraceUntilMs).toBe(until);
    expect(timers(r)).toHaveLength(1);
  });

  it('the timer firing at the deadline gives Rest and lifts the stroke (one operation, phase back to Move)', () => {
    const { r } = openStroke();
    avail(r, 'Rest');
    fire(r, timers(r)[0]!);
    const m = r.s.state();
    expect(m.availability).toBe('Rest');
    expect(m.restKind).toBe('face');
    expect(m.faceGraceUntilMs ?? null).toBeNull();
    expect(ops(r)).toHaveLength(1);
    expect(phase(r).kind).toBe('Move');
  });

  it('a timer that fires early (before the deadline) is ignored', () => {
    const { r } = openStroke();
    avail(r, 'Rest');
    const e = timers(r)[0]!;
    fire(r, e, e.dueMs - 1000);
    expect(r.s.state().availability).toBe('locked');
    expect(phase(r).kind).toBe('Preview');
  });

  it('a stale timer after the face came back changes nothing', () => {
    const { r } = openStroke();
    avail(r, 'Rest');
    const e = timers(r)[0]!;
    avail(r, 'live');
    fire(r, e);
    expect(r.s.state().availability).not.toBe('Rest');
    expect(phase(r).kind).toBe('Preview');
    expect(ops(r)).toHaveLength(0);
  });

  it('with no tool armed (Move) a lost face rests at once (no grace)', () => {
    const r = live();
    expect(phase(r).kind).toBe('Move');
    avail(r, 'Rest');
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().faceGraceUntilMs ?? null).toBeNull();
    expect(timers(r)).toHaveLength(0);
  });

  it('an armed tool without an open stroke also gets the grace and is still armed when the face returns', () => {
    const r = live();
    act(r, { kind: 'select-tool', tool: 'Line' });
    const armed = phase(r).kind;
    expect(armed).not.toBe('Move');
    avail(r, 'Rest');
    expect(r.s.state().availability).toBe('locked');
    avail(r, 'live');
    expect(phase(r).kind).toBe(armed);
  });

  it('a two-point draft (Circle A) survives the grace and the return', () => {
    const r = live();
    const a = inCanvas(r, 300, 200);
    say(r, 'hình tròn', a);
    const before = phase(r);
    expect(before.kind).toBe('Preview');
    avail(r, 'Rest');
    avail(r, 'live');
    const after = phase(r);
    expect(after.kind).toBe('Preview');
    if (before.kind === 'Preview' && after.kind === 'Preview') expect(after.a).toEqual(before.a);
  });
});

// ---- pipeline: the face returns at another pose, the cursor does not jump -------------------------------------------------

describe('B: no jump when the face returns while drawing (pipeline re-anchor)', () => {
  const LAYOUT: LayoutSnapshot = {
    revision: 1, bounds: { width: 1366, height: 768 }, targets: [{ id: 'canvas', rect: { x: 0, y: 0, width: 1366, height: 768 } }], blockers: [],
    canvas: { x: 0, y: 0, width: 1366, height: 768 }, previewSnap: null,
  };
  function harness() {
    const samples: PointerSample[] = [];
    let t = 0;
    const pipeline = createRuntimePipeline(
      { now: () => ms(t), timeOfSample: (k: number) => ms(k / 16) }, { pointer: (p) => samples.push(p) },
      { layout: LAYOUT, context: 1, generation: 1, project: (aim) => ({ position: aim, targetId: null }) },
    );
    pipeline.setNeutral({ yawDeg: 0, pitchDeg: 0 });
    const frame = (yaw: number, pitch: number, faceFound: boolean): void => {
      t += 10;
      pipeline.pushFace({
        generation: 1,
        sample: { tMs: ms(t), yawDeg: yaw, pitchDeg: pitch, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound },
        receivedMs: ms(t + 5), timeSource: 'capture',
      });
    };
    return { pipeline, samples, hold: (n: number, yaw: number, pitch = 0, found = true) => { for (let i = 0; i < n; i++) frame(yaw, pitch, found); }, pos: () => samples[samples.length - 1]!.position! };
  }

  it('lost for 1.5 s, back at a head pose 8 degrees away: the first positions equal the position before the loss; then it follows the head', () => {
    const h = harness();
    h.hold(60, 5);
    h.pipeline.setFineMode!(true, h.pos());
    h.hold(60, 5);
    const before = { ...h.pos() };
    h.hold(150, 0, 0, false);
    expect(Math.hypot(h.pos().x - before.x, h.pos().y - before.y)).toBeLessThan(1); // frozen while lost
    h.hold(1, 13);
    expect(Math.hypot(h.pos().x - before.x, h.pos().y - before.y)).toBeLessThan(3); // back at another pose: no jump
    h.hold(30, 13);
    expect(Math.hypot(h.pos().x - before.x, h.pos().y - before.y)).toBeLessThan(3);
    // moving the head after the return moves the cursor from the old place, to the right
    h.hold(30, 15);
    expect(h.pos().x).toBeGreaterThan(before.x + 5);
  });

  it('no point is added at the jump: every step while lost and after return is small', () => {
    const h = harness();
    h.hold(60, 5);
    h.pipeline.setFineMode!(true, h.pos());
    h.hold(60, 5);
    h.hold(100, 0, 0, false);
    h.hold(40, 13);
    let maxStep = 0;
    for (let i = 1; i < h.samples.length; i++) {
      const a = h.samples[i - 1]!.position;
      const b = h.samples[i]!.position;
      if (a !== null && b !== null) maxStep = Math.max(maxStep, Math.hypot(b.x - a.x, b.y - a.y));
    }
    expect(maxStep).toBeLessThan(20);
  });
});

// ---- C: overlay rendering -------------------------------------------------------------------------------------------------

function fakeContext() {
  const texts: string[] = [];
  const calls: string[] = [];
  const g = new Proxy({} as Record<string, unknown>, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (prop === 'measureText') return (s: string) => ({ width: s.length * 7 });
      if (prop === 'fillText' || prop === 'strokeText') return (s: string) => { texts.push(s); calls.push(prop); };
      return (..._a: unknown[]) => { calls.push(prop); };
    },
    set(target, prop: string, v) { target[prop] = v; return true; },
  });
  return { g: g as unknown as CanvasRenderingContext2D, texts, calls };
}
const baseView = (over: Partial<OverlayView> = {}): OverlayView => ({
  pointer: { kind: 'Tracking', position: { x: 400, y: 300 }, offset: { x: 0, y: 0 } },
  cursor: { x: 400, y: 300 },
  phase: { kind: 'Move' },
  canvas: { x: 100, y: 100, width: 800, height: 500 },
  headDirection: null, neckWarn: false, reanchorProgress: null, jawProgress: null, removal: [], removalFrom: 1,
  ...over,
} as OverlayView);

describe('C: angle readout and drift indicator rendering', () => {
  const line = 'yaw 12.0° pitch -3.0° · offset 0.55, 0.10 · face found (ok) · idle';

  it('debugLine set (key D on) is drawn', () => {
    const f = fakeContext();
    paintOverlay(f.g, baseView({ debugLine: line }));
    expect(f.texts).toContain(line);
  });

  it('debugLine null or absent (key D off) draws no diagnostics text', () => {
    for (const v of [baseView({ debugLine: null }), baseView()]) {
      const f = fakeContext();
      paintOverlay(f.g, v);
      expect(f.texts.some((t) => t.startsWith('yaw '))).toBe(false);
    }
  });

  it('toggling on and off again leaves no trace (second paint without the line draws none)', () => {
    const on = fakeContext();
    paintOverlay(on.g, baseView({ debugLine: line }));
    const off = fakeContext();
    paintOverlay(off.g, baseView({ debugLine: null }));
    expect(on.texts.length).toBeGreaterThan(off.texts.length);
  });

  it('the drift arrow and bar are drawn only when drift is set and a cursor exists', () => {
    const idle = fakeContext();
    paintOverlay(idle.g, baseView());
    const withDrift = fakeContext();
    paintOverlay(withDrift.g, baseView({ drift: { dirX: 1, dirY: 0, level: 0.6 } }));
    expect(withDrift.calls.length).toBeGreaterThan(idle.calls.length);
    const noCursor = fakeContext();
    paintOverlay(noCursor.g, baseView({ cursor: null, drift: { dirX: 1, dirY: 0, level: 0.6 } }));
    const noCursorIdle = fakeContext();
    paintOverlay(noCursorIdle.g, baseView({ cursor: null }));
    expect(noCursor.calls.length).toBe(noCursorIdle.calls.length);
  });
});
