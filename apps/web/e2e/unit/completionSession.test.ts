// v7-T2 [test] - session flows for stroke completion (item 4 of docs/spec-debate/v7/DECISION-v7.md), through
// createSession / transition like v6Session.test.ts. Pure-model fixtures (fitPartialStroke, stepCandidate, grid) are
// covered by the other v7 test file; this file only exercises the session wiring.
//
// Validates (DECISION-v7 §4 and docs/build/v7/REPORT-completion-grid.md §5 "Session flows" items 1-3):
//   1. exact ghost -> commit through mouse / eye wink / dwell / voice "xong", the "Auto-corrected to … — Undo to keep hand stroke"
//      notice, and Undo -> raw -> Undo -> removed -> Redo, by native undo, voice "hủy" and left-eye back
//      (risk 5: Back/Hủy while drawing drops the draft; finish, then Undo restores the raw stroke).
//   2. onset freeze (risk 7: freeze at eye-hold progress >= 0.10; risk 8: voice tail trim): the committed geometry is
//      the snapshot that was shown at the closure onset, never a later fit, never a refit of the trimmed path; an
//      invalid snapshot keeps the raw stroke and says so; a ghost dismissed before onset falls back to the normal
//      pen-up recognition without the "không còn hợp lệ" message.
//   3. lifecycle exclusions (risk 10): ErasePen never predicts; Held, Reanchor, locked availability, Rest, Shapes/Menu
//      overlay, stop, tracking loss (`clear-completion`), layout change and the three settings clear the ghost, the
//      pending candidate and the holds; resuming needs a fresh sample plus 200 ms of stable fit.
//
// Constants pinned here come from DECISION-v7 / REPORT-completion-grid.md §2 (provisional, P): stability 200 ms,
// circle sweep 270 deg, eye freeze progress 0.10. Seeds: fast-check seed 20261201 (noise and properties).
// Not covered here (needs a browser, listed in REPORT-completion-tests-session.md): canvas dwell badge and the 20 px /
// DWELL_GRACE_MS wiring in app.ts, ghost paint over thick ink, PNG isolation, settings persistence.
//
// Interface source: apps/web/src/core/session.ts (strokePoint, completionHold, finishPath, clearCompletion, transition),
// draw/model/operations.ts (placeOnCanvas finishCandidate), draw/model/history.ts (undoOne / redo with rawStroke).

import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type {
  AppEffect, Availability, DrawOperation, DrawPhase, StrokeCandidate, Tag, UiAction,
} from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

vi.setConfig({ testTimeout: 60_000 });

const SEED = 20261201;
const FC = { numRuns: 12, seed: SEED } as const;
const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

const CORRECTED = 'Auto-corrected to circle — Undo to keep hand stroke';
const INVALID = 'Suggestion at click start is no longer valid — kept hand stroke';

// ---- deterministic synthetic strokes -------------------------------------------------------------------------------

/** Seeded noise in [-1, 1]; amplitude is applied per stroke. */
const NOISE = fc.sample(fc.double({ min: -1, max: 1, noNaN: true }), { seed: SEED, numRuns: 4096 });

interface ArcSpec {
  readonly cx: number; readonly cy: number; readonly radius: number;
  readonly startDeg: number; readonly sweepDeg: number; readonly dir: 1 | -1;
  readonly noisePx: number; readonly noiseOffset: number;
}
/** Canvas-local circle of radius 100 px centred at (500, 260); the canvas is 1346 x 518 at 1366 x 768. */
const BASE: ArcSpec = { cx: 500, cy: 260, radius: 100, startDeg: 200, sweepDeg: 272, dir: 1, noisePx: 0.2, noiseOffset: 0 };

/** Points every ~4 degrees (sweep / ceil(sweep / 4)); a longer sweep with the same start shares its prefix. */
function arcPoints(over: Partial<ArcSpec> = {}): Point[] {
  const a = { ...BASE, ...over };
  const n = Math.max(2, Math.ceil(a.sweepDeg / 4));
  return Array.from({ length: n + 1 }, (_, k) => {
    const th = (a.startDeg + a.dir * a.sweepDeg * k / n) * Math.PI / 180;
    const i = (a.noiseOffset + 2 * k) % NOISE.length;
    return {
      x: a.cx + a.radius * Math.cos(th) + a.noisePx * NOISE[i]!,
      y: a.cy + a.radius * Math.sin(th) + a.noisePx * NOISE[(i + 1) % NOISE.length]!,
    };
  });
}
/** The first `deg` degrees of a 4-degree-step arc. */
const upTo = (full: readonly Point[], deg: number): Point[] => full.slice(0, deg / 4 + 1);

// ---- harness -------------------------------------------------------------------------------------------------------

interface Rig { readonly s: Session; readonly fx: AppEffect[]; t: number }
type Feedback = Extract<AppEffect, { type: 'voice-feedback' }>;
type Preview = Extract<DrawPhase, { kind: 'Preview' }>;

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
/** Started session with availability `live` (completion needs live + Tracking + no overlay). */
function live(): Rig {
  const r = rig();
  act(r, { kind: 'start' });
  r.s.dispatch({ type: 'media-result', tMs: step(r), tag: mediaTag(r), result: { ok: true, value: 'started' } });
  setAvailability(r, 'live');
  expect(r.s.state().availability).toBe('live');
  expect(r.s.state().pointer.kind).toBe('Tracking');
  return r;
}

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, p: Point): Point => ({ x: canvasOf(r).x + p.x, y: canvasOf(r).y + p.y });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const phaseOf = (r: Rig): DrawPhase => r.s.state().draw.phase;
function preview(r: Rig): Preview {
  const ph = phaseOf(r);
  if (ph.kind !== 'Preview') throw new Error(`expected Preview, got ${ph.kind}`);
  return ph;
}
const ghost = (r: Rig): StrokeCandidate | null => {
  const ph = phaseOf(r);
  return ph.kind === 'Preview' ? ph.completion?.displayed ?? null : null;
};
const pendingOf = (r: Rig): StrokeCandidate | null => {
  const ph = phaseOf(r);
  return ph.kind === 'Preview' ? ph.completion?.pending ?? null : null;
};
const feedbackSince = (r: Rig, mark: number): Feedback[] =>
  r.fx.slice(mark).filter((e): e is Feedback => e.type === 'voice-feedback');

/** Pencil tool, then PLACE at the first point; the stroke starts when the pen-down countdown ends (v9 A). */
function startStroke(r: Rig, first: Point, tool: 'Free' | 'ErasePen' = 'Free'): void {
  act(r, { kind: 'select-tool', tool });
  act(r, { kind: 'place', position: inCanvas(r, first) });
  settlePenDown(r);
}
/** v9 A: the pen goes down PEN_DOWN_DELAY_MS after the click. Advance the clock to the due time and fire the timer, as the shell clock does. */
function settlePenDown(r: Rig): void {
  const m = r.s.state();
  const tag = m.pending.penDown;
  if (m.penDown == null || tag === undefined) return;
  r.t = Math.max(r.t, m.penDown.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'pen-down', tag, tMs: ms(r.t) });
}
function strokeAt(r: Rig, p: Point, tMs: number, boundaryContact = false): void {
  r.t = tMs;
  r.s.dispatch({ type: 'stroke-point', tMs: ms(tMs), point: inCanvas(r, p), boundaryContact });
}
const strokeTo = (r: Rig, p: Point, boundaryContact = false, dt = 10): void => { strokeAt(r, p, r.t + dt, boundaryContact); };
function drawStroke(r: Rig, pts: readonly Point[], tool: 'Free' | 'ErasePen' = 'Free'): void {
  startStroke(r, pts[0]!, tool);
  for (const p of pts.slice(1)) strokeTo(r, p);
}
/** Stationary samples at `p` for `totalMs`: the head held still (no new recorded points). */
function still(r: Rig, p: Point, totalMs: number, stepMs = 20): void {
  for (let left = totalMs; left > 0; left -= stepMs) strokeTo(r, p, false, Math.min(stepMs, left));
}
function say(r: Rig, text: string, at: Point | null, onsetMs: number = r.t): void {
  r.s.dispatch({
    type: 'spoken', tMs: step(r),
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: ms(onsetMs) },
  });
}
function holdEvent(r: Rig, source: 'eye' | 'dwell', onsetMs: number | null, progress?: number): void {
  r.s.dispatch({
    type: 'completion-hold', tMs: step(r, 40), source, onsetMs,
    ...(progress === undefined ? {} : { progress }),
  });
}
/** Tail that leaves the circle radially outward (contradicts any circle fit). Returns the last point. */
function leaveCircle(r: Rig, last: Point, steps = 4): Point {
  const dx = last.x - BASE.cx; const dy = last.y - BASE.cy; const d = Math.hypot(dx, dy);
  let p = last;
  for (let k = 1; k <= steps; k++) {
    p = { x: last.x + dx / d * 30 * k, y: last.y + dy / d * 30 * k };
    strokeTo(r, p);
  }
  return p;
}

interface Armed { readonly r: Rig; readonly full: Point[]; readonly pts: Point[]; readonly tLast: number; readonly G: StrokeCandidate }
/** A 272-degree arc (prefix of a 360-degree arc) held still until the ghost is displayed. */
function withGhost(over: Partial<ArcSpec> = {}): Armed {
  const r = live();
  const full = arcPoints({ ...over, sweepDeg: 360 });
  const pts = upTo(full, 272);
  drawStroke(r, pts);
  const tLast = r.t;
  still(r, pts.at(-1)!, 300);
  const G = ghost(r);
  expect(G, 'precondition: ghost displayed after 272 deg and 300 ms still').not.toBeNull();
  return { r, full, pts, tLast, G: G! };
}

/** The committed operation equals the shown snapshot exactly and keeps the (trimmed) raw stroke. */
function expectGhostCommitted(r: Rig, G: StrokeCandidate, rawPoints: readonly Point[]): DrawOperation {
  expect(phaseOf(r).kind).toBe('Move');
  const ops = opsOf(r);
  expect(ops).toHaveLength(1);
  const op = ops[0]!;
  const { rawStroke, ...shape } = op;
  expect(shape).toEqual(G.operation);
  expect(op.tool).toBe('Circle');
  expect(op.assistName).toBe('circle');
  expect(rawStroke?.tool).toBe('Free');
  expect(rawStroke?.points).toEqual(rawPoints);
  return op;
}
/** The stroke was kept exactly as drawn: no correction, no rawStroke. */
function expectRawKept(r: Rig, rawPoints?: readonly Point[]): DrawOperation {
  expect(phaseOf(r).kind).toBe('Move');
  expect(opsOf(r)).toHaveLength(1);
  const op = opsOf(r)[0]!;
  expect(op.tool).toBe('Free');
  expect(op.rawStroke).toBeUndefined();
  expect(op.assistName).toBeUndefined();
  if (rawPoints !== undefined) expect(op.points).toEqual(rawPoints);
  return op;
}

// ---- 1. exact ghost -> commit ----------------------------------------------------------------------------------------

describe('1. ghost appearance (stability and sweep boundaries)', () => {
  // Validates: DECISION-v7 "Stability and execution": same family for 200 ms on event time, stationary samples count.
  it('shows the ghost only after 200 ms of stable fit: none at 199 ms, shown at 200 ms (stationary samples)', () => {
    const r = live();
    const pts = upTo(arcPoints({ sweepDeg: 360 }), 272);
    drawStroke(r, pts);
    const tLast = r.t; const last = pts.at(-1)!;
    // Before the final point the sweep is 268 deg (< 270): no candidate yet; with it, a pending circle starts the window.
    expect(ghost(r)).toBeNull();
    expect(pendingOf(r)?.family).toBe('circle');
    strokeAt(r, last, tLast + 100);
    expect(ghost(r)).toBeNull();
    strokeAt(r, last, tLast + 199);
    expect(ghost(r)).toBeNull();
    strokeAt(r, last, tLast + 200);
    const g = ghost(r);
    expect(g?.family).toBe('circle');
    expect(g?.operation.tool).toBe('Circle');
    // Geometry sanity (noise 0.2 px): centre within 1.5 px of (500, 260), radius within 1.5 px of 100.
    expect(Math.hypot(g!.operation.a.x - BASE.cx, g!.operation.a.y - BASE.cy)).toBeLessThan(1.5);
    expect(Math.abs(Math.hypot(g!.operation.b.x - g!.operation.a.x, g!.operation.b.y - g!.operation.a.y) - BASE.radius)).toBeLessThan(1.5);
    expect(pendingOf(r)).toBeNull();
  });

  // Validates: DECISION-v7 "Partial circles": sweep >= 270 deg; boundary tested on both sides in both directions.
  const SWEEPS: Array<[number, 1 | -1, boolean]> = [[269, 1, false], [269, -1, false], [272, 1, true], [272, -1, true]];
  it.each(SWEEPS)('a %s degree arc (dir %s) shows a ghost: %s', (sweepDeg, dir, shown) => {
    const r = live();
    const pts = arcPoints({ sweepDeg, dir, startDeg: 33, noiseOffset: 40 });
    drawStroke(r, pts);
    still(r, pts.at(-1)!, 500);
    expect(ghost(r) !== null).toBe(shown);
    const mark = r.fx.length;
    act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!) });
    if (shown) {
      expect(opsOf(r)[0]!.assistName).toBe('circle');
    } else {
      expectRawKept(r);
      expect(feedbackSince(r, mark)).toHaveLength(0);
    }
  });

  it('a stroke finished before the ghost is displayed keeps the legacy pen-up path: raw arc, no notice, no invalid message', () => {
    const r = live();
    const pts = upTo(arcPoints({ sweepDeg: 360 }), 272);
    drawStroke(r, pts);
    const last = pts.at(-1)!;
    strokeAt(r, last, r.t + 100);
    expect(ghost(r)).toBeNull();
    const before = preview(r).points!;
    const mark = r.fx.length;
    const onset = r.t;
    act(r, { kind: 'place', position: inCanvas(r, last), onsetMs: ms(onset) });
    expectRawKept(r, before);
    expect(feedbackSince(r, mark)).toHaveLength(0);
  });
});

describe('1. finishing channels commit exactly the displayed ghost', () => {
  type Channel = 'mouse' | 'eye' | 'dwell' | 'voice';
  // Validates: DECISION-v7 "One acceptance path for eye/voice/dwell/mouse" and §4 "finishing accepts it".
  it.each(['mouse', 'eye', 'dwell', 'voice'] as const)('%s: committed operation equals candidate.operation, rawStroke attached, notice emitted once', (how: Channel) => {
    const { r, pts, G } = withGhost();
    const last = pts.at(-1)!;
    const before = preview(r).points!;
    const tO = r.t;
    const mark = r.fx.length;
    switch (how) {
      case 'mouse':
        act(r, { kind: 'place', position: inCanvas(r, last) });
        break;
      case 'eye':
        holdEvent(r, 'eye', tO, 0.5);
        act(r, { kind: 'place', position: inCanvas(r, last), onsetMs: ms(tO) });
        break;
      case 'dwell':
        holdEvent(r, 'dwell', tO);
        act(r, { kind: 'place', position: inCanvas(r, last), onsetMs: ms(tO) });
        break;
      case 'voice':
        say(r, 'xong', null, tO);
        break;
    }
    expectGhostCommitted(r, G, before);
    const notices = feedbackSince(r, mark).filter((f) => f.text.startsWith('Auto-corrected to'));
    expect(notices).toEqual([{ type: 'voice-feedback', text: CORRECTED, tone: 'ok' }]);
    expect(feedbackSince(r, mark).some((f) => f.text === INVALID)).toBe(false);
  });

  it('a ghost with the assist and suggestions settings left at their defaults is one undo step (one operation)', () => {
    const { r, pts } = withGhost();
    act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!) });
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r).kind).toBe('Move');
  });
});

describe('1. Undo -> raw -> remove -> Redo', () => {
  function corrected(): { r: Rig; fixed: DrawOperation; raw: DrawOperation } {
    const { r, pts } = withGhost();
    act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!) });
    const fixed = opsOf(r)[0]!;
    expect(fixed.rawStroke).toBeDefined();
    return { r, fixed, raw: fixed.rawStroke! };
  }
  const undoStep = (r: Rig, how: 'undo' | 'voice' | 'back'): void => {
    if (how === 'undo') act(r, { kind: 'undo' });
    else if (how === 'voice') say(r, 'hủy', null);
    else act(r, { kind: 'back', onsetMs: ms(r.t + 1) });
  };

  // Validates: DECISION-v7 risk 5: finish, then Undo restores raw; another Undo removes it; Redo reapplies.
  it.each(['undo', 'voice', 'back'] as const)('%s: first step restores the raw stroke, second removes it, Redo twice restores the correction', (how) => {
    const { r, fixed, raw } = corrected();
    undoStep(r, how);
    expect(opsOf(r)).toEqual([raw]);
    expect(opsOf(r)[0]!.rawStroke).toBeUndefined();
    expect(opsOf(r)[0]!.tool).toBe('Free');
    if (how === 'voice') {
      // Voice "hủy" never deletes a finished shape: the second one only reports, the explicit undo removes it.
      say(r, 'hủy', null);
      expect(opsOf(r)).toEqual([raw]);
      act(r, { kind: 'undo' });
    } else {
      undoStep(r, how);
    }
    expect(opsOf(r)).toEqual([]);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([raw]);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([fixed]);
    expect(opsOf(r)[0]!.rawStroke).toEqual(raw);
  });

  it('a single Undo followed by a single Redo restores the corrected shape', () => {
    const { r, fixed, raw } = corrected();
    act(r, { kind: 'undo' });
    expect(opsOf(r)).toEqual([raw]);
    act(r, { kind: 'redo' });
    expect(opsOf(r)).toEqual([fixed]);
  });

  it('voice "hủy" right after the correction says it kept the hand stroke', () => {
    const { r } = corrected();
    const mark = r.fx.length;
    say(r, 'hủy', null);
    expect(feedbackSince(r, mark).at(-1)).toEqual({ type: 'voice-feedback', text: '“hủy”: kept hand stroke', tone: 'ok' });
  });
});

describe('1. properties (fast-check seed 20261201)', () => {
  // Validates: DECISION-v7 "Partial circles/ellipses": any start angle, direction and sweep in the accepted range.
  it('property: a noisy arc of 275..320 deg shows a circle ghost, and a click commits exactly it', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 359 }), fc.boolean(), fc.integer({ min: 275, max: 320 }),
      (startDeg, ccw, sweepDeg) => {
        const r = live();
        const pts = arcPoints({ startDeg, dir: ccw ? -1 : 1, sweepDeg, noiseOffset: startDeg * 3 });
        drawStroke(r, pts);
        still(r, pts.at(-1)!, 300);
        const G = ghost(r);
        expect(G?.family).toBe('circle');
        const before = preview(r).points!;
        act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!) });
        expectGhostCommitted(r, G!, before);
      },
    ), FC);
  });

  it('property: a noisy arc of 200..262 deg never shows a ghost and is kept raw', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 359 }), fc.boolean(), fc.integer({ min: 200, max: 262 }),
      (startDeg, ccw, sweepDeg) => {
        const r = live();
        const pts = arcPoints({ startDeg, dir: ccw ? -1 : 1, sweepDeg, noiseOffset: startDeg * 3 });
        drawStroke(r, pts);
        still(r, pts.at(-1)!, 400);
        expect(ghost(r)).toBeNull();
        expect(pendingOf(r)).toBeNull();
        act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!) });
        expectRawKept(r);
      },
    ), FC);
  });
});

// ---- 2. onset freeze and voice tail trim -----------------------------------------------------------------------------

describe('2. voice tail trim', () => {
  // Validates: DECISION-v7 risk 8: validate the exact shown onset snapshot against the trimmed path; commit identical
  // geometry, never a newly fitted shape; samples after the onset are cut (core/session.ts finishPath).
  it.each(['continues-circle', 'leaves-circle'] as const)('tail %s after the onset is trimmed and the onset snapshot is committed', (tail) => {
    const { r, full, pts, G } = withGhost();
    const tO = r.t;
    const before = preview(r).points!;
    expect(before).toHaveLength(pts.length);
    if (tail === 'continues-circle') {
      for (const p of full.slice(pts.length, pts.length + 8)) strokeTo(r, p);
      // Same family keeps the immutable snapshot: no later fit replaces it.
      expect(ghost(r)).toBe(G);
      expect(preview(r).points).toHaveLength(before.length + 8);
    } else {
      leaveCircle(r, pts.at(-1)!);
      expect(ghost(r), 'precondition: the tail retracted the displayed ghost').toBeNull();
      expect(preview(r).points).toHaveLength(before.length + 4);
    }
    r.t += 100; // ASR result arrives late
    const mark = r.fx.length;
    say(r, 'xong', null, tO);
    expectGhostCommitted(r, G, before);
    expect(feedbackSince(r, mark).map((f) => f.text)).toEqual([CORRECTED]);
  });

  it('a boundary contact AFTER the onset does not invalidate the onset snapshot', () => {
    const { r, full, pts, G } = withGhost();
    const tO = r.t;
    const before = preview(r).points!;
    strokeTo(r, full[pts.length]!, true);
    expect(ghost(r), 'precondition: the edge contact retracted the display').toBeNull();
    expect(preview(r).boundaryTimes).toHaveLength(1);
    expect(preview(r).boundaryTimes![0]!).toBeGreaterThan(tO);
    say(r, 'xong', null, tO);
    expectGhostCommitted(r, G, before);
  });
});

describe('2. eye hold freeze (progress >= 0.10)', () => {
  // Validates: DECISION-v7 risk 7: freeze switching at hold progress >= 10%; boundary on both sides (0.0999 / 0.10).
  const PROGRESS: Array<[number, boolean]> = [[0.0999, false], [0.1, true]];
  it.each(PROGRESS)(
    'progress %s registers a hold: %s; drifting off the circle before the wink still commits the onset snapshot',
    (progress, registered) => {
      const { r, pts, G } = withGhost();
      const tO = r.t;
      const before = preview(r).points!;
      holdEvent(r, 'eye', tO, progress);
      const ph = preview(r);
      expect(ph.completionHold !== undefined).toBe(registered);
      if (registered) {
        expect(ph.completionHold).toEqual({ source: 'eye', onsetMs: tO, candidate: G });
        expect(ph.completionHold!.candidate).toBe(G);
      }
      expect(ghost(r)).toBe(G);
      leaveCircle(r, pts.at(-1)!);
      expect(ghost(r), 'precondition: drift retracted the displayed ghost').toBeNull();
      expect(pendingOf(r)).toBeNull();
      if (registered) expect(preview(r).completionHold?.candidate).toBe(G);
      const mark = r.fx.length;
      act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!), onsetMs: ms(tO) });
      expectGhostCommitted(r, G, before);
      expect(feedbackSince(r, mark).map((f) => f.text)).toEqual([CORRECTED]);
    },
  );

  it('while a hold is registered no new candidate is pending even as the stroke continues around the circle', () => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    for (const p of full.slice(pts.length)) strokeTo(r, p);
    expect(pendingOf(r)).toBeNull();
    expect(preview(r).completionHold).toBeDefined();
  });

  // Validates: DECISION-v7 risk 1 + report: dwell takes precedence over eye; releasing it falls back to the eye hold.
  it('a dwell hold takes precedence over an eye hold; releasing each hold falls back, then clears', () => {
    const { r } = withGhost();
    const tEye = r.t;
    holdEvent(r, 'eye', tEye, 0.5);
    const tDwell = r.t + 30;
    holdEvent(r, 'dwell', tDwell);
    expect(preview(r).completionHold?.source).toBe('dwell');
    expect(preview(r).completionHold?.onsetMs).toBe(tDwell);
    expect(Object.keys(preview(r).completionHolds ?? {}).sort()).toEqual(['dwell', 'eye']);
    holdEvent(r, 'dwell', null);
    expect(preview(r).completionHold?.source).toBe('eye');
    expect(preview(r).completionHold?.onsetMs).toBe(tEye);
    holdEvent(r, 'eye', null);
    expect(preview(r).completionHold).toBeUndefined();
  });

  it('a hold event for a stroke with the settings off, or without a hold to release, changes nothing', () => {
    const { r } = withGhost();
    const before = r.s.state();
    holdEvent(r, 'dwell', null); // nothing to release
    expect(r.s.state().draw).toBe(before.draw);
    act(r, { kind: 'set-suggestions', enabled: false });
    const off = r.s.state();
    holdEvent(r, 'eye', r.t, 0.5);
    expect(r.s.state().draw).toBe(off.draw);
  });
});

describe('2. invalid or missing onset snapshot', () => {
  // Validates: DECISION-v7 risk 8 "Missing/invalid snapshot: preserve trimmed raw and explain; bypass correction".
  it('a click far from the circle invalidates the shown snapshot: raw kept (with the endpoint), message emitted, no correction', () => {
    const { r, G } = withGhost();
    expect(G).not.toBeNull();
    const before = preview(r).points!;
    const far: Point = { x: BASE.cx + 220, y: BASE.cy };
    const mark = r.fx.length;
    act(r, { kind: 'place', position: inCanvas(r, far) });
    const op = expectRawKept(r);
    expect(op.points).toHaveLength(before.length + 1);
    expect(op.points!.at(-1)).toEqual(far);
    const texts = feedbackSince(r, mark).map((f) => [f.text, f.tone]);
    expect(texts).toEqual([[INVALID, 'info']]);
  });

  it('an eye hold cleared by tracking loss leaves nothing to accept: the stroke stays raw, no message', () => {
    const { r, pts } = withGhost();
    const tO = r.t;
    holdEvent(r, 'eye', tO, 0.5);
    r.s.dispatch({ type: 'clear-completion', tMs: step(r) });
    const mark = r.fx.length;
    act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!), onsetMs: ms(tO) });
    expectRawKept(r);
    expect(feedbackSince(r, mark)).toHaveLength(0);
  });

  // Validates: DECISION-v7 risk 9 + risk 8 last sentence: dismissed by contradiction before onset, then a shape is
  // closed: the normal completed-stroke recognition runs, with no spurious invalid-snapshot message.
  it('ghost dismissed by an edge contact before the onset, then the circle is closed: legacy recognition commits a circle', () => {
    const { r, full, pts } = withGhost();
    const contact = full[pts.length]!;
    strokeTo(r, contact, true);
    expect(ghost(r)).toBeNull();
    const ph = preview(r);
    expect(ph.candidateHistory!.at(-1)!.candidate).toBeNull();
    // The rest of the circle is drawn; an edge-supported stroke never regains a ghost.
    for (const p of full.slice(pts.length + 1)) strokeTo(r, p);
    still(r, full.at(-1)!, 400);
    expect(ghost(r)).toBeNull();
    expect(pendingOf(r)).toBeNull();
    const mark = r.fx.length;
    act(r, { kind: 'place', position: inCanvas(r, full.at(-1)!) });
    const op = opsOf(r)[0]!;
    expect(opsOf(r)).toHaveLength(1);
    expect(op.tool).toBe('Circle');
    expect(op.assistName).toBe('circle');
    expect(op.rawStroke?.tool).toBe('Free');
    const texts = feedbackSince(r, mark).map((f) => f.text);
    expect(texts).toEqual([CORRECTED]);
    expect(texts).not.toContain(INVALID);
  });
});

// ---- 3. lifecycle exclusions -----------------------------------------------------------------------------------------

describe('3. lifecycle exclusions', () => {
  /** Ghost, pending, holds and history are cleared; evidence restarts at the current point count; raw path kept. */
  function expectCleared(r: Rig, pointCount: number): void {
    const ph = preview(r);
    expect(ph.tool).toBe('Free');
    expect(ph.completion?.displayed ?? null).toBeNull();
    expect(ph.completion?.pending ?? null).toBeNull();
    expect(ph.completionHold).toBeUndefined();
    expect(ph.completionHolds).toBeUndefined();
    expect(ph.evidenceStart).toBe(pointCount);
    expect(ph.points).toHaveLength(pointCount);
  }
  /** Stationary samples are not evidence; one fresh sample starts a new window that needs 200 ms (199 none, 200 shown). */
  function expectNeedsFreshEvidence(r: Rig, full: readonly Point[], pointCount: number): void {
    still(r, full[pointCount - 1]!, 400);
    expect(ghost(r)).toBeNull();
    expect(pendingOf(r)).toBeNull();
    const fresh = full[pointCount]!;
    strokeTo(r, fresh);
    const tN = r.t;
    expect(pendingOf(r)?.family).toBe('circle');
    expect(ghost(r)).toBeNull();
    strokeAt(r, fresh, tN + 199);
    expect(ghost(r)).toBeNull();
    strokeAt(r, fresh, tN + 200);
    expect(ghost(r)?.family).toBe('circle');
  }

  // Validates: DECISION-v7 risk 10: ErasePen never predicts and eraser geometry is never changed.
  it('ErasePen: no candidate, history or hold is ever created; the eraser path is committed untouched', () => {
    const r = live();
    const pts = arcPoints({ sweepDeg: 360 });
    drawStroke(r, upTo(pts, 272), 'ErasePen');
    still(r, upTo(pts, 272).at(-1)!, 500);
    const ph = preview(r);
    expect(ph.tool).toBe('ErasePen');
    expect(ph.completion?.displayed ?? null).toBeNull();
    expect(ph.completion?.pending ?? null).toBeNull();
    expect(ph.candidateHistory).toBeUndefined();
    expect(ph.completionHold).toBeUndefined();
    holdEvent(r, 'eye', r.t, 0.5);
    expect(preview(r).completionHold).toBeUndefined();
    for (const p of pts.slice(69)) strokeTo(r, p);
    const count = preview(r).points!.length;
    const mark = r.fx.length;
    act(r, { kind: 'place', position: inCanvas(r, pts.at(-1)!) });
    const op = opsOf(r)[0]!;
    expect(op.tool).toBe('ErasePen');
    expect(op.points).toHaveLength(count);
    expect(op.rawStroke).toBeUndefined();
    expect(op.assistName).toBeUndefined();
    expect(feedbackSince(r, mark)).toHaveLength(0);
  });

  // Validates: DECISION-v7 risk 10: Held ("giữ") and Reanchor ("thả") clear everything; resume needs fresh evidence.
  it('Held and Reanchor clear the ghost and the holds, keep the raw path; resuming needs a fresh sample + 200 ms', () => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    expect(preview(r).completionHold).toBeDefined();
    const at = inCanvas(r, pts.at(-1)!);
    say(r, 'giữ', at);
    expect(r.s.state().pointer.kind).toBe('Held');
    expectCleared(r, pts.length);
    say(r, 'thả', at);
    expect(r.s.state().pointer.kind).toBe('Reanchor');
    expectCleared(r, pts.length);
    r.s.dispatch({ type: 'lock-event', tMs: step(r), event: 'reanchored', position: at });
    expect(r.s.state().pointer.kind).toBe('Tracking');
    expectCleared(r, pts.length);
    expectNeedsFreshEvidence(r, full, pts.length);
  });

  // Validates: DECISION-v7 risk 10: SafetyHold maps to availability 'locked' in the session; samples are ignored then.
  it("availability 'locked' clears the ghost, ignores samples, and resuming needs fresh evidence", () => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    setAvailability(r, 'locked');
    expectCleared(r, pts.length);
    strokeTo(r, full[pts.length]!);
    expect(preview(r).points).toHaveLength(pts.length); // locked: the sample is not recorded
    setAvailability(r, 'live');
    expectCleared(r, pts.length);
    expectNeedsFreshEvidence(r, full, pts.length);
  });

  // Validates: DECISION-v7 risk 10: Rest. The freehand pen is lifted and kept as drawn (existing lifecycle); a ghost
  // that was displayed is never accepted by the lift, and the next stroke starts clean.
  it.each(['manual pause', 'face rest', 'Shapes panel'] as const)('%s lifts the stroke raw (never accepts the ghost) and leaves no completion state', (how) => {
    const { r, pts } = withGhost();
    const before = preview(r).points!;
    const mark = r.fx.length;
    if (how === 'manual pause') act(r, { kind: 'pause' });
    else if (how === 'face rest') {
      // v11 B: the face loss waits FACE_GRACE_MS (stroke open, ghost cleared); the lift happens when the grace expires.
      setAvailability(r, 'Rest');
      expect(r.s.state().availability).toBe('locked');
      expect(r.s.state().draw.phase.kind).toBe('Preview');
      const e = [...r.fx].reverse().find((x): x is Extract<AppEffect, { type: 'schedule-timer' }> => x.type === 'schedule-timer' && x.timer === 'face-grace')!;
      r.t = e.dueMs;
      r.s.dispatch({ type: 'timer', timer: 'face-grace', tag: e.tag, tMs: e.dueMs });
    }
    else act(r, { kind: 'shapes' });
    if (how === 'Shapes panel') expect(r.s.state().overlay.kind).toBe('Shapes');
    else expect(r.s.state().availability).toBe('Rest');
    expectRawKept(r, before);
    expect(feedbackSince(r, mark).filter((f) => f.text.startsWith('Auto-corrected'))).toHaveLength(0);
    expect(pts.length).toBe(before.length);
  });

  it('after Rest and resume, a new stroke starts with no ghost, no pending candidate and no hold', () => {
    const { r } = withGhost();
    act(r, { kind: 'pause' });
    act(r, { kind: 'resume' });
    setAvailability(r, 'live');
    startStroke(r, { x: 300, y: 200 });
    const ph = preview(r);
    expect(ph.completion?.displayed ?? null).toBeNull();
    expect(ph.completion?.pending ?? null).toBeNull();
    expect(ph.completionHold).toBeUndefined();
    expect(ph.candidateHistory).toEqual([{ tMs: expect.any(Number), candidate: null }]);
  });

  // Validates: DECISION-v7 risk 10: overlay change (Menu keeps the stroke open).
  it('opening the Menu clears the ghost and holds; closing it needs a fresh sample + 200 ms', () => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    act(r, { kind: 'menu', position: inCanvas(r, { x: 300, y: 200 }) });
    expect(r.s.state().overlay.kind).toBe('Menu');
    expectCleared(r, pts.length);
    act(r, { kind: 'back' }); // closes the overlay, never touches the stroke
    expect(r.s.state().overlay.kind).toBe('None');
    expect(phaseOf(r).kind).toBe('Preview');
    expectCleared(r, pts.length);
    expectNeedsFreshEvidence(r, full, pts.length);
  });

  it('stop drops the stroke to an armed tool: no completion state survives, nothing is committed', () => {
    const { r } = withGhost();
    act(r, { kind: 'stop' });
    expect(r.s.state().availability).toBe('stopped');
    const ph = phaseOf(r);
    expect(ph.kind).toBe('Armed');
    expect('completion' in ph).toBe(false);
    expect('completionHold' in ph).toBe(false);
    expect(opsOf(r)).toHaveLength(0);
  });

  // Validates: DECISION-v7 risk 10 "tracking loss": app.ts dispatches clear-completion; layout change clears too.
  it('clear-completion (tracking loss / tool change) clears the ghost and holds; needs fresh evidence', () => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'dwell', r.t);
    r.s.dispatch({ type: 'clear-completion', tMs: step(r) });
    expectCleared(r, pts.length);
    expectNeedsFreshEvidence(r, full, pts.length);
  });

  it('a layout change clears the ghost and holds', () => {
    const { r, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    const layout = r.s.state().layout;
    r.s.dispatch({
      type: 'layout-changed', tMs: step(r),
      layout: { ...layout, canvas: { ...layout.canvas, width: layout.canvas.width - 40 } },
    });
    expectCleared(r, pts.length);
  });

  // Validates: DECISION-v7 "Settings": completion requires Shape Assist AND Suggestions; toggling mid-stroke clears.
  it.each(['set-shape-assist', 'set-suggestions'] as const)('%s OFF mid-stroke clears at once and no ghost returns even after fresh samples', (kind) => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    act(r, { kind, enabled: false });
    expectCleared(r, pts.length);
    for (const p of full.slice(pts.length, pts.length + 6)) strokeTo(r, p);
    still(r, full[pts.length + 5]!, 500);
    expect(ghost(r)).toBeNull();
    expect(pendingOf(r)).toBeNull();
  });

  it('set-dot-grid OFF mid-stroke clears at once (the grid alone does not disable completion): fresh evidence + 200 ms brings it back', () => {
    const { r, full, pts } = withGhost();
    holdEvent(r, 'eye', r.t, 0.5);
    act(r, { kind: 'set-dot-grid', enabled: false });
    expectCleared(r, pts.length);
    expectNeedsFreshEvidence(r, full, pts.length);
  });

  // Validates: DECISION-v7 "Suggestions OFF retains existing pen-up correction; Shape Assist OFF disables all correction".
  it('Suggestions OFF mid-stroke: the closed circle is still corrected by the legacy pen-up recognition', () => {
    const { r, full, pts } = withGhost();
    act(r, { kind: 'set-suggestions', enabled: false });
    for (const p of full.slice(pts.length)) strokeTo(r, p);
    still(r, full.at(-1)!, 400);
    expect(ghost(r)).toBeNull();
    act(r, { kind: 'place', position: inCanvas(r, full.at(-1)!) });
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.tool).toBe('Circle');
    expect(opsOf(r)[0]!.assistName).toBe('circle');
    expect(opsOf(r)[0]!.rawStroke?.tool).toBe('Free');
  });

  it('Shape Assist OFF mid-stroke: the closed circle is kept as drawn', () => {
    const { r, full, pts } = withGhost();
    act(r, { kind: 'set-shape-assist', enabled: false });
    for (const p of full.slice(pts.length)) strokeTo(r, p);
    still(r, full.at(-1)!, 400);
    expect(ghost(r)).toBeNull();
    const mark = r.fx.length;
    act(r, { kind: 'place', position: inCanvas(r, full.at(-1)!) });
    expectRawKept(r);
    expect(feedbackSince(r, mark)).toHaveLength(0);
  });
});
