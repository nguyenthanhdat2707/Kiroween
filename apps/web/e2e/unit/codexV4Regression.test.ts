// v4-T9 [test] - regression tests for the six Codex v4 review findings (docs/evidence/reviews/codex-v4-review.md).
// Fix commit: bee7050. Each test replays the repro sequence Codex describes and asserts the FIXED behaviour.
// Interface source: apps/web/src/core/session.ts (availability, spoken, finishPreview, strokePoint),
//                   apps/web/src/pipeline/pipeline.ts (reanchor), packages/vj-vision/src/eyes.ts (stepEyes).
// Helpers mirror freehandSession.test.ts and pipelineLock.test.ts. One fixed repro per finding, no randomness.

import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { PointerSample } from '@vj/fusion';
import { DEFAULT_EYE_PARAMS, INITIAL_EYE_STATE, stepEyes, type EyeGesture, type HeadSample } from '@vj/vision';
import type { AppEffect, Availability, LayoutSnapshot, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const STAGE: Bounds = { width: 1366, height: 768 };
const ms = (n: number): MonoMs => n as MonoMs;

// ---- session harness -----------------------------------------------------------------------------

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

/** Started session: availability waiting, pointer Tracking, Voice Studio. */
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

/** One recognised utterance with an explicit onset (default: now). */
function say(r: Rig, text: string, at: Point | null, onsetMs?: number): void {
  const tMs = r.now();
  r.s.dispatch({
    type: 'spoken', tMs,
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: ms(onsetMs ?? tMs) },
  });
  settlePenDown(r);
}

/** What app.ts dispatches for a wink while a preview is open: intent `confirm` with the eye onset. */
function winkConfirm(r: Rig, at: Point | null, onsetMs: number, tMs: number): void {
  const text = '(nháy mắt trái)';
  r.s.dispatch({
    type: 'spoken', tMs: ms(tMs),
    value: { text, parse: { ok: true, intent: { kind: 'confirm' }, text }, latchedPosition: at, onsetMs: ms(onsetMs) },
  });
}

const strokeAt = (r: Rig, point: Point, tMs: number): void => {
  r.s.dispatch({ type: 'stroke-point', tMs: ms(tMs), point });
};

const availability = (r: Rig, state: Availability): void => {
  const m = r.s.state();
  r.s.dispatch({ type: 'availability', state, tag: { generation: m.generation, context: m.context, request: 0 }, tMs: r.now() });
};

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const local = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const phaseOf = (r: Rig) => r.s.state().draw.phase;
const feedbackOf = (r: Rig) =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');

// ---- 1. Held + face loss + face back ---------------------------------------------------------------

describe('Codex v4 #1 (behaviour changed in 2e63783): Held, face lost (Rest), face back', () => {
  // Validates: codex-v4-review #1 + agy v4 flows #3. Owner-approved behaviour: a lock survives face loss, so the
  // pointer stays Held at the held position through Rest and after the face returns; "thả" then reanchors.
  it('Held stays Held at the same position through Rest and live; "thả" then gives Reanchor', () => {
    const r = live();
    const held = inCanvas(r, 220, 140);
    say(r, 'giữ', held);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });

    availability(r, 'Rest');
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held }); // not parked in Rest

    availability(r, 'live');
    expect(r.s.state().availability).toBe('live');
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });

    say(r, 'thả', held);
    expect(r.s.state().pointer.kind).toBe('Reanchor');
  });

  it('a pointer that was Reanchor when the face was lost comes back Held at the held position', () => {
    const r = live();
    const held = inCanvas(r, 220, 140);
    say(r, 'giữ', held);
    say(r, 'thả', held);
    expect(r.s.state().pointer.kind).toBe('Reanchor');

    availability(r, 'Rest');
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });
    availability(r, 'live');
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });
  });

  it('a Held pointer still accepts shapes at the held point after the face returns', () => {
    const r = live();
    const held = inCanvas(r, 220, 140);
    say(r, 'giữ', held);
    availability(r, 'Rest');
    availability(r, 'live');
    say(r, 'hình vuông bốn phân', inCanvas(r, 500, 300));
    expect(opsOf(r)).toHaveLength(1);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: held });
  });

  // Validates: codex-v4-review #1 as changed by debate v5 DECISION.md §6 (review v5, Codex #6 + agy #4): a manual Pause
  // releases the lock (pointer Tracking, so the live cursor can aim at Tiếp tục) and is ended ONLY by Resume
  // (native place on CONTROL.pause, 'resume' action, "tiếp tục"). Every availability event leaves it in Rest.
  it('debate v5: explicit Pause with a Held pointer releases the lock and no availability event ends it; Resume does', () => {
    const r = live();
    const held = inCanvas(r, 220, 140);
    say(r, 'giữ', held);
    act(r, { kind: 'pause' });
    expect(r.s.state().availability).toBe('Rest');
    expect(r.s.state().restKind).toBe('manual');
    expect(r.s.state().pointer.kind).toBe('Tracking');

    for (const e of ['live', 'waiting', 'locked', 'Rest', 'live', 'locked', 'live'] as const) {
      availability(r, e);
      expect(r.s.state().availability, e).toBe('Rest');
      expect(r.s.state().restKind, e).toBe('manual');
      expect(r.s.state().pointer.kind, e).toBe('Tracking');
    }

    act(r, { kind: 'resume' }); // only Resume ends the Pause
    expect(r.s.state().availability).not.toBe('Rest');
    expect(r.s.state().restKind).toBeUndefined();
    expect(r.s.state().pointer.kind).toBe('Tracking');
    say(r, 'hình vuông bốn phân', inCanvas(r, 300, 200));
    expect(opsOf(r)).toHaveLength(1);
  });

  // Validates: debate v5 item 6 (voice "tiếp tục" resumes a Pause; the recogniser stays on in Rest)
  it('debate v5: "tiếp tục" resumes an explicit Pause without any face event', () => {
    const r = live();
    act(r, { kind: 'pause' });
    expect(r.s.state().availability).toBe('Rest');
    say(r, 'tiếp tục', null);
    expect(r.s.state().availability).not.toBe('Rest');
    expect(r.s.state().pointer.kind).toBe('Tracking');
  });
});

// ---- 2. Reanchor keeps the whole stage reachable ---------------------------------------------------

const PW = 1200;
const PH = 768;
const STEP = 33;
const SEC = Math.ceil(1000 / STEP);

const PLAYOUT: LayoutSnapshot = {
  revision: 1,
  bounds: { width: PW, height: PH },
  targets: [{ id: 'canvas', rect: { x: 0, y: 0, width: PW, height: PH } }],
  blockers: [],
  canvas: { x: 0, y: 0, width: PW, height: PH },
  previewSnap: null,
};

/** Unclamped head pose to stage point (headParams defaults: yaw range 22 deg, pitch 10 up / 14 down). */
const projectHead = (yaw: number, pitch: number): Point => ({
  x: PW * (0.5 + yaw / (2 * 22)),
  y: PH * ((10 - pitch) / 24),
});

function pipelineHarness() {
  const samples: PointerSample[] = [];
  const locks: string[] = [];
  const neutrals: Array<Pose | undefined> = [];
  let t = 0;
  const pipeline = createRuntimePipeline(
    { now: () => ms(t), timeOfSample: (k: number) => ms(k / 16) },
    {
      pointer: (p) => samples.push(p),
      lock: (event, _position, _tMs, neutral) => { locks.push(event); neutrals.push(neutral); },
    },
    { layout: PLAYOUT, context: 1, generation: 1, project: (aim) => ({ position: aim, targetId: null }) },
  );
  pipeline.setNeutral({ yawDeg: 0, pitchDeg: 0 });
  const still = (n: number, yaw: number, pitch = 0): void => {
    for (let i = 0; i < n; i++) {
      t += STEP;
      pipeline.pushFace({
        generation: 1,
        sample: { tMs: ms(t), yawDeg: yaw, pitchDeg: pitch, jawOpen: 0, mouthStretch: 0, mouthPucker: 0, faceFound: true },
        receivedMs: ms(t + 5),
        timeSource: 'capture',
      });
    }
  };
  return { pipeline, samples, locks, neutrals, still };
}

describe('Codex v4 #2: reanchor does not remove part of the stage', () => {
  // Validates: codex-v4-review #2 (pipeline.ts reanchor offset applied after clamping). Fixed: neutral pose shifts.
  it('lock at x=900, head at the pose mapping to x=600, reanchor: cursor stays at 900, then x~0 and x~1200 are reachable', () => {
    const h = pipelineHarness();
    expect(projectHead(0, 0).x).toBeCloseTo(600, 6);
    const held: Point = { x: 900, y: projectHead(0, 0).y };

    h.still(SEC, 0);
    h.pipeline.setLock({ kind: 'held', position: held });
    h.still(2 * SEC, 0); // head rests at the pose that maps to x=600
    h.pipeline.setLock({ kind: 'reanchor', position: held });
    h.still(2 * SEC, 0);
    expect(h.locks).toEqual(['reanchored']);

    const at = (): Point => h.samples[h.samples.length - 1]!.aim!;
    expect(Math.abs(at().x - 900)).toBeLessThan(6); // no jump

    // The head now maps relative to the held point: +11 deg reaches the right edge, -33 deg the left edge.
    h.still(3 * SEC, 11);
    expect(at().x).toBeGreaterThan(PW - 6);
    h.still(3 * SEC, -33);
    expect(at().x).toBeLessThan(6); // x < 300 was unreachable before the fix
    h.still(3 * SEC, 40);
    expect(at().x).toBeGreaterThan(PW - 6);
  });
});

describe('Codex v4 verify: reanchor from a pose beyond the stage edge does not jump', () => {
  // Validates: codex-v4-verify "new defect" (pipeline.ts reanchor derived the neutral from the clamped aim).
  // Repro: 1200 px stage, held x=900, yaw 26 deg (unclamped x ~1363), neutral 0, range 22 deg. After the reanchor a
  // 0.5 deg turn must move the cursor by about 0.5 * (1200 / 44) = 13.6 px, not ~120 px.
  it('after release at yaw 26 deg, a further 0.5 deg turn moves the cursor < 40 px (about 14 px)', () => {
    const h = pipelineHarness();
    const held: Point = { x: 900, y: projectHead(0, 0).y };
    expect(projectHead(26, 0).x).toBeGreaterThan(PW); // the pose really is beyond the edge

    h.still(SEC, 0);
    h.pipeline.setLock({ kind: 'held', position: held });
    h.still(2 * SEC, 26);
    h.pipeline.setLock({ kind: 'reanchor', position: held });
    h.still(2 * SEC, 26);
    expect(h.locks).toEqual(['reanchored']);

    const at = (): Point => h.samples[h.samples.length - 1]!.aim!;
    expect(Math.abs(at().x - 900)).toBeLessThan(6);

    h.still(2 * SEC, 26.5);
    const moved = at().x - 900;
    const expected = (0.5 * PW) / 44;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(40);
    expect(Math.abs(moved - expected)).toBeLessThan(5); // continuous mapping: ~13.6 px
  });

  // Validates: agy v4 flows #9 (the lock sink carries the shifted neutral so eye gestures follow it).
  it("the lock sink receives a `neutral` pose on 'reanchored': yaw 15 deg (26 - 22 * (2*900/1200 - 1)), pitch 0", () => {
    const h = pipelineHarness();
    h.still(SEC, 0);
    h.pipeline.setLock({ kind: 'held', position: { x: 900, y: projectHead(0, 0).y } });
    h.still(2 * SEC, 26);
    h.pipeline.setLock({ kind: 'reanchor', position: { x: 900, y: projectHead(0, 0).y } });
    h.still(2 * SEC, 26);
    expect(h.locks).toEqual(['reanchored']);
    const n = h.neutrals[0];
    expect(n).toBeDefined();
    expect(n!.yawDeg).toBeCloseTo(15, 1);
    expect(n!.pitchDeg).toBeCloseTo(0, 1);
  });
});

// ---- 3. Freehand tail cut --------------------------------------------------------------------------

describe('Codex v4 #3: freehand confirmation cuts the tail drawn while the command was spoken', () => {
  // Validates: codex-v4-review #3 (session.ts finishPreview). Points after the command onset are dropped.
  for (const word of ['xong', 'chốt']) {
    it(`"${word}" with onset between two points commits only the points up to the onset`, () => {
      const r = live();
      const p = inCanvas(r, 300, 200);
      say(r, 'vẽ tự do', p, 1000);
      const before = [10, 20].map((d) => ({ x: p.x + d, y: p.y }));
      const after = [60, 90].map((d) => ({ x: p.x + d, y: p.y + 5 }));
      strokeAt(r, before[0]!, 5100);
      strokeAt(r, before[1]!, 5200);
      // the command starts at 5250; the head keeps moving while Vosk recognises it
      strokeAt(r, after[0]!, 5300);
      strokeAt(r, after[1]!, 5400);
      say(r, word, null, 5250);

      const ops = opsOf(r);
      expect(ops).toHaveLength(1);
      const op = ops[0]!;
      expect(op.tool).toBe('Free');
      const pts = op.points!;
      expect(pts[0]).toEqual(local(r, p));
      expect(pts).toContainEqual(local(r, before[1]!));
      for (const q of after) expect(pts).not.toContainEqual(local(r, q));
      expect(op.b).toEqual(local(r, before[1]!)); // the pen lifts at the last point before the onset
      expect(phaseOf(r).kind).toBe('Move');
    });
  }
});

// ---- 4. Stale spoken command vs a newer wink -------------------------------------------------------

describe('Codex v4 #4: an older command does not act on the state a newer wink created', () => {
  // Validates: codex-v4-review #4 (session.ts spoken stale gate).
  it('preview open, wink confirm (onset T1), then "hủy" with onset T0 < T1: no undo, no cancel, one "bỏ qua" info', () => {
    const r = live();
    const a = inCanvas(r, 300, 200);
    const b = inCanvas(r, 450, 300);
    say(r, 'hình tròn', a, 1000);
    expect(phaseOf(r).kind).toBe('Preview');

    const T0 = 5900;
    const T1 = 6000;
    winkConfirm(r, b, T1, 6050); // the wink commits the circle
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r).kind).toBe('Move');

    const stateBefore = r.s.state();
    const fbBefore = feedbackOf(r).length;
    say(r, 'hủy', a, T0); // arrives after the wink but started before it

    expect(opsOf(r)).toHaveLength(1); // not undone
    expect(r.s.state().draw).toEqual(stateBefore.draw);
    const fb = feedbackOf(r).slice(fbBefore);
    expect(fb).toHaveLength(1);
    expect(fb[0]!.tone).toBe('info');
    expect(fb[0]!.text).toContain('ignored');
  });
});

// ---- 5. Finish a preview while Held ----------------------------------------------------------------

describe('Codex v4 #5: confirming a two-point preview while the cursor is Held', () => {
  // Validates: codex-v4-review #5 (finishPreview bypasses the command table). One operation at the held point.
  const A_OFF = { dx: 300, dy: 200 };
  const B_OFF = { dx: 450, dy: 300 };

  function heldPreview() {
    const r = live();
    const a = inCanvas(r, A_OFF.dx, A_OFF.dy);
    const b = inCanvas(r, B_OFF.dx, B_OFF.dy);
    say(r, 'hình tròn', a);
    expect(phaseOf(r).kind).toBe('Preview');
    say(r, 'giữ', b);
    expect(r.s.state().pointer).toEqual({ kind: 'Held', position: b });
    expect(phaseOf(r).kind).toBe('Preview'); // the lock keeps A
    return { r, a, b };
  }

  for (const word of ['xong', 'chốt']) {
    it(`"${word}" while Held commits one operation ending at the held point`, () => {
      const { r, a, b } = heldPreview();
      say(r, word, { x: 5, y: 5 }); // the latched point is ignored while Held
      expect(opsOf(r)).toHaveLength(1);
      const op = opsOf(r)[0]!;
      expect(op.tool).toBe('Circle');
      expect(op.a).toEqual(local(r, a));
      expect(op.b).toEqual(local(r, b));
      expect(phaseOf(r).kind).toBe('Move');
    });
  }

  it('a wink confirm while Held commits one operation at the held point', () => {
    const { r, a, b } = heldPreview();
    winkConfirm(r, { x: 5, y: 5 }, 9000, 9050);
    expect(opsOf(r)).toHaveLength(1);
    expect(opsOf(r)[0]!.a).toEqual(local(r, a));
    expect(opsOf(r)[0]!.b).toEqual(local(r, b));
    expect(phaseOf(r).kind).toBe('Move');
  });
});

// ---- 6. Staggered eye closures are not a wink ------------------------------------------------------

describe('Codex v4 #6: a wink never fires while the opposite eye is closed', () => {
  // Validates: codex-v4-review #6 (eyes.ts other-eye check). Head still, jaw closed.
  it('(0,0)@0, (0.9,0)@100, (0,0.9)@250, (0,0)@400 emits no gesture', () => {
    const frames: ReadonlyArray<readonly [number, number, number]> = [
      [0, 0, 0], [0.9, 0, 100], [0, 0.9, 250], [0, 0, 400],
    ];
    let state = INITIAL_EYE_STATE;
    const out: EyeGesture[] = [];
    for (const [left, right, t] of frames) {
      const s: HeadSample = {
        tMs: ms(1000 + t), faceFound: true, yawDeg: 0, pitchDeg: 0, jawOpen: 0, mouthStretch: 0, mouthPucker: 0,
        eyes: { left, right },
      };
      const res = stepEyes(state, s, DEFAULT_EYE_PARAMS);
      state = res.state;
      if (res.gesture !== null) out.push(res.gesture);
    }
    expect(out).toEqual([]);
  });
});
