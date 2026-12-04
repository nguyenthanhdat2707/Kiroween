// v4-T10 [test] - regression tests for the agy v4 flow review (docs/evidence/reviews/agy-v4-flows.md, findings 2-4, 7,
// 9, 15, 17). Fix commit: 2e63783. Each test replays the repro sequence and asserts the FIXED behaviour.
// Interface source: apps/web/src/core/session.ts (faceRest, strokePoint, spokenAct cancel/recentre),
//                   apps/web/src/model/voiceIntent.ts (căn giữa), apps/web/src/audio/spoken.ts (onset age, [unk]).
// Helpers mirror codexV4Regression.test.ts and spokenController.test.ts. No randomness.

import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point } from '@vj/contracts';
import type { AppEffect, AudioBlock, Availability, SpokenCommand, Tag, UiAction } from '../../src/model/index.ts';
import { createSession } from '../../src/core/session.ts';
import type { Session } from '../../src/core/session.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';
import {
  FAST_QUIET_MS, MAX_ONSET_AGE_MS, PARTIAL_LAG_MS, createSpokenController,
} from '../../src/audio/spoken.ts';
import type { AsrEngine, AsrResult } from '../../src/audio/spoken.ts';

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

function say(r: Rig, text: string, at: Point | null): void {
  const tMs = r.now();
  r.s.dispatch({
    type: 'spoken', tMs,
    value: { text, parse: parseVoiceCommand(text), latchedPosition: at, onsetMs: tMs },
  });
  settlePenDown(r);
}

const strokeAt = (r: Rig, point: Point): void => { r.s.dispatch({ type: 'stroke-point', tMs: r.now(), point }); };

const availability = (r: Rig, state: Availability): void => {
  const m = r.s.state();
  r.s.dispatch({ type: 'availability', state, tag: { generation: m.generation, context: m.context, request: 0 }, tMs: r.now() });
};

/** v11 B: the face-grace timer the session scheduled; fires it at its due time, as the shell clock does. */
function expireGrace(r: Rig): void {
  const e = [...r.fx].reverse().find((x): x is Extract<AppEffect, { type: 'schedule-timer' }> => x.type === 'schedule-timer' && x.timer === 'face-grace');
  if (e === undefined) throw new Error('no face-grace timer scheduled');
  r.skipTo(e.dueMs);
  r.s.dispatch({ type: 'timer', timer: 'face-grace', tag: e.tag, tMs: e.dueMs });
}

const canvasOf = (r: Rig) => r.s.state().layout.canvas;
const inCanvas = (r: Rig, dx: number, dy: number): Point => ({ x: canvasOf(r).x + dx, y: canvasOf(r).y + dy });
const local = (r: Rig, p: Point): Point => ({ x: p.x - canvasOf(r).x, y: p.y - canvasOf(r).y });
const opsOf = (r: Rig) => r.s.state().draw.ink.operations;
const phaseOf = (r: Rig) => r.s.state().draw.phase;
const feedbackOf = (r: Rig) =>
  r.fx.filter((e): e is Extract<AppEffect, { type: 'voice-feedback' }> => e.type === 'voice-feedback');

// ---- 2. Face loss keeps drafts (agy v4 flows #3, #4) ----------------------------------------------

describe('agy v4 #4: face loss keeps a two-point draft', () => {
  // Validates: agy-v4-flows #4 (session.ts faceRest keeps point A). Fixed: Rest does not discard the Preview.
  it('"hình tròn" + "chốt" (Preview, A), Rest, live: still Preview with the same A; "chốt" then commits one Circle', () => {
    const r = live();
    const a = inCanvas(r, 300, 200);
    const b = inCanvas(r, 450, 300);
    say(r, 'hình tròn', a);
    const before = phaseOf(r);
    expect(before.kind).toBe('Preview');
    if (before.kind !== 'Preview') return;
    expect(before.tool).toBe('Circle');

    availability(r, 'Rest');
    // v11 B: inside the 3000 ms grace the app is not in Rest; the draft stays and the tool stays armed.
    expect(r.s.state().availability).toBe('locked');
    expect(r.s.state().faceGraceUntilMs).not.toBeNull();
    availability(r, 'live');
    expect(r.s.state().faceGraceUntilMs ?? null).toBeNull();

    const after = phaseOf(r);
    expect(after.kind).toBe('Preview');
    if (after.kind !== 'Preview') return;
    expect(after.a).toEqual(before.a);
    expect(opsOf(r)).toHaveLength(0);

    say(r, 'chốt', b);
    expect(opsOf(r)).toHaveLength(1);
    const op = opsOf(r)[0]!;
    expect(op.tool).toBe('Circle');
    expect(op.a).toEqual(local(r, a));
    expect(op.b).toEqual(local(r, b));
    expect(phaseOf(r).kind).toBe('Move');
  });
});

describe('agy v4 #4 / v11 B: face loss keeps an open freehand stroke for the grace, then lifts it', () => {
  // Validates: agy-v4-flows #4 (faceRest lifts the stroke as drawn so far; one that is too short is dropped).
  it('freehand with 3 points, face lost: the stroke stays open (no operation) until the grace expires, then one Free operation', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    expect(phaseOf(r).kind).toBe('Preview');
    strokeAt(r, { x: p.x + 20, y: p.y + 5 });
    strokeAt(r, { x: p.x + 40, y: p.y + 10 });

    availability(r, 'Rest');
    expect(opsOf(r)).toHaveLength(0);
    expect(phaseOf(r).kind).toBe('Preview');
    expect(r.s.state().availability).toBe('locked');

    expireGrace(r);
    expect(r.s.state().availability).toBe('Rest');
    expect(opsOf(r)).toHaveLength(1);
    const op = opsOf(r)[0]!;
    expect(op.tool).toBe('Free');
    expect(op.points!.length).toBeGreaterThanOrEqual(3);
    expect(op.points![0]).toEqual(local(r, p));
    expect(phaseOf(r).kind).toBe('Move');
  });

  it('freehand with 3 points, face back inside the grace: the same stroke continues and is one operation', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    strokeAt(r, { x: p.x + 20, y: p.y + 5 });
    strokeAt(r, { x: p.x + 40, y: p.y + 10 });
    availability(r, 'Rest');
    r.skipTo(r.now() + 1500);
    availability(r, 'live');
    expect(r.s.state().availability).not.toBe('Rest');
    strokeAt(r, { x: p.x + 60, y: p.y + 15 });
    expect(phaseOf(r).kind).toBe('Preview');
    expect(opsOf(r)).toHaveLength(0);
    // the old grace timer fires late: it must not lift the stroke
    expireGrace(r);
    expect(phaseOf(r).kind).toBe('Preview');
    expect(r.s.state().availability).not.toBe('Rest');
  });

  it('freehand with fewer than 3 points: after the grace, no operation and no Preview left', () => {
    const r = live();
    const p = inCanvas(r, 300, 200);
    say(r, 'vẽ tự do', p);
    strokeAt(r, { x: p.x + 20, y: p.y + 5 }); // start point + 1 = 2 points

    availability(r, 'Rest');
    expect(phaseOf(r).kind).toBe('Preview');
    expireGrace(r);

    expect(opsOf(r)).toHaveLength(0);
    // discardPreview re-arms the tool (Armed), the same as Pause; the point is that no Preview is left.
    expect(phaseOf(r).kind).not.toBe('Preview');
  });
});

// ---- 3. stroke-point ignored while locked / Rest (agy v4 flows #4) ----------------------------------

describe('agy v4 #4: stroke points are ignored while the face is flickering or lost', () => {
  // Validates: agy-v4-flows #4 (strokePoint only while the face is tracked live).
  for (const state of ['locked', 'Rest'] as const) {
    it(`stroke-point is ignored while availability is '${state}'`, () => {
      const r = live();
      const p = inCanvas(r, 300, 200);
      say(r, 'vẽ tự do', p);
      strokeAt(r, { x: p.x + 20, y: p.y });
      const before = phaseOf(r);
      expect(before.kind).toBe('Preview');
      if (before.kind !== 'Preview') return;
      const n = (before.points ?? [before.a]).length;

      availability(r, state);
      // v11 B: a lost face (Rest) keeps the stroke open inside the grace, like 'locked'; points are still ignored.
      const draw = r.s.state().draw;
      strokeAt(r, { x: p.x + 80, y: p.y + 30 });
      expect(r.s.state().draw).toEqual(draw);

      {
        const ph = phaseOf(r);
        expect(ph.kind).toBe('Preview');
        if (ph.kind !== 'Preview') return;
        expect((ph.points ?? [ph.a]).length).toBe(n);
        // And it resumes once the face is live again.
        availability(r, 'live');
        strokeAt(r, { x: p.x + 80, y: p.y + 30 });
        const resumed = phaseOf(r);
        expect(resumed.kind).toBe('Preview');
        if (resumed.kind !== 'Preview') return;
        expect((resumed.points ?? [resumed.a]).length).toBe(n + 1);
      }
    });
  }
});

// ---- 4. Spoken "hủy" never deletes a finished shape (agy v4 flows #7) -------------------------------

describe('agy v4 #7: spoken "hủy" is not an undo', () => {
  // Validates: agy-v4-flows #7 (session.ts spokenAct cancel). In Move, no overlay, pointer Tracking: info only.
  it('"hủy" in Move with no overlay and a Tracking pointer: ops unchanged, one info feedback mentioning "hoàn tác"', () => {
    const r = live();
    say(r, 'hình vuông bốn phân', inCanvas(r, 300, 200));
    expect(opsOf(r)).toHaveLength(1);
    expect(phaseOf(r).kind).toBe('Move');
    expect(r.s.state().overlay.kind).toBe('None');
    expect(r.s.state().pointer.kind).toBe('Tracking');

    const fbBefore = feedbackOf(r).length;
    say(r, 'hủy', inCanvas(r, 300, 200));

    expect(opsOf(r)).toHaveLength(1);
    const fb = feedbackOf(r).slice(fbBefore);
    expect(fb).toHaveLength(1);
    expect(fb[0]!.tone).toBe('info');
    expect(fb[0]!.text).toContain('undo');
  });

  it('"hủy" with a Preview open still clears the draft and leaves finished shapes alone', () => {
    const r = live();
    say(r, 'hình vuông bốn phân', inCanvas(r, 300, 200));
    say(r, 'hình tròn', inCanvas(r, 500, 300));
    expect(phaseOf(r).kind).toBe('Preview');

    say(r, 'hủy', inCanvas(r, 500, 300));
    expect(phaseOf(r).kind).toBe('Move');
    expect(opsOf(r)).toHaveLength(1);
  });

  it('"hoàn tác" still undoes the last shape', () => {
    const r = live();
    say(r, 'hình vuông bốn phân', inCanvas(r, 300, 200));
    expect(opsOf(r)).toHaveLength(1);
    say(r, 'hoàn tác', inCanvas(r, 300, 200));
    expect(opsOf(r)).toHaveLength(0);
  });
});

// ---- 5. "căn giữa" (agy v4 flows #17) --------------------------------------------------------------

describe('agy v4 #17: "căn giữa" recentres by voice', () => {
  // Validates: agy-v4-flows #17 (voiceIntent SIMPLE 'căn giữa' -> recentre; session spokenAct -> measure-centre).
  it('parses to { kind: "recentre" }', () => {
    const p = parseVoiceCommand('căn giữa');
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.intent).toEqual({ kind: 'recentre' });
  });

  it('in Voice Studio it emits a measure-centre effect', () => {
    const r = live();
    const before = r.fx.filter((e) => e.type === 'measure-centre').length;
    say(r, 'căn giữa', null);
    const measures = r.fx.filter((e) => e.type === 'measure-centre');
    expect(measures).toHaveLength(before + 1);
  });
});

// ---- 6. Spoken controller (agy v4 flows #2, #7, #15) -------------------------------------------------

const SR = 16000;

interface FakeEngine extends AsrEngine {
  emitResult(r: AsrResult): void;
  emitPartial(text: string): void;
}

function fakeEngine(): FakeEngine {
  let listener: ((r: AsrResult) => void) | null = null;
  let partialListener: ((text: string) => void) | null = null;
  return {
    feed() { /* audio is irrelevant to the fake */ },
    onResult(l) { listener = l; },
    onPartial(l) { partialListener = l; },
    reset() { /* no state */ },
    dispose() { /* no state */ },
    emitResult(r) { listener?.(r); },
    emitPartial(t) { partialListener?.(t); },
  };
}

/** Drives the controller with 10 ms blocks; stream time is `base + 10 * blocks` (the first block starts at `base`). */
function audioRig() {
  const engine = fakeEngine();
  const emitted: SpokenCommand[] = [];
  const ctrl = createSpokenController({ engine, sampleRate: SR, emit: (c) => { emitted.push(c); } });
  ctrl.setEnabled(true);
  const BASE = 990; // first block received at 1000 ms, 10 ms long: the stream starts at 990 ms
  let blocks = 0;
  const push = (level: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      blocks += 1;
      const b: AudioBlock = {
        generation: 1, firstSample: 0, pcm: new Float32Array(160).fill(level), receivedMs: ms(1000 + (blocks - 1) * 10),
      };
      ctrl.pushAudio(b);
    }
  };
  return {
    engine, emitted, ctrl,
    quiet: (n: number) => push(0, n),
    loud: (n: number) => push(0.5, n),
    /** Stream time now, in ms. */
    now: () => BASE + blocks * 10,
  };
}

describe('agy v4 #2: the energy onset is bounded and consumed per utterance', () => {
  // Validates: agy-v4-flows #2 (spoken.ts MAX_ONSET_AGE_MS; onset = first partial time - PARTIAL_LAG_MS when too old).
  it('an energy onset older than MAX_ONSET_AGE_MS at the first partial is not used', () => {
    const a = audioRig();
    a.quiet(20);
    a.loud(1);
    const soundStart = a.now() - 10;
    const idle = Math.ceil((MAX_ONSET_AGE_MS + 200) / 10);
    a.quiet(idle); // chatter long ago, then silence
    const seen = a.now();
    expect(seen - soundStart).toBeGreaterThan(MAX_ONSET_AGE_MS);

    a.engine.emitPartial('chốt');
    a.quiet(Math.ceil(FAST_QUIET_MS / 10));

    expect(a.emitted).toHaveLength(1);
    expect(a.emitted[0]!.onsetMs).toBe(seen - PARTIAL_LAG_MS);
  });

  it('a recent energy onset (well inside the bound) is used', () => {
    const a = audioRig();
    a.quiet(20);
    a.loud(1);
    const soundStart = a.now() - 10;
    a.quiet(50); // 500 ms later
    const seen = a.now();
    expect(seen - soundStart).toBeLessThanOrEqual(MAX_ONSET_AGE_MS);

    a.engine.emitPartial('chốt');
    a.quiet(Math.ceil(FAST_QUIET_MS / 10));

    expect(a.emitted).toHaveLength(1);
    expect(a.emitted[0]!.onsetMs).toBe(soundStart);
  });

  it('the onset is consumed: the next utterance without new sound falls back to first partial - PARTIAL_LAG_MS', () => {
    const a = audioRig();
    a.quiet(20);
    a.loud(1);
    const soundStart = a.now() - 10;
    a.quiet(20);
    a.engine.emitPartial('chốt');
    a.quiet(Math.ceil(FAST_QUIET_MS / 10));
    expect(a.emitted).toHaveLength(1);
    expect(a.emitted[0]!.onsetMs).toBe(soundStart);
    a.engine.emitResult({ text: 'chốt', words: [{ word: 'chốt', start: 0.3, end: 0.5, conf: 0.9 }] });

    a.quiet(30);
    const seen = a.now();
    a.engine.emitPartial('hủy'); // no new loud block since the first utterance
    a.quiet(Math.ceil(FAST_QUIET_MS / 10));
    expect(a.emitted).toHaveLength(2);
    expect(a.emitted[1]!.onsetMs).toBe(seen - PARTIAL_LAG_MS);
  });
});

describe('agy v4 #7: a partial containing [unk] never fast-fires', () => {
  // Validates: agy-v4-flows #7 (spoken.ts fast path skips partials with [unk]; partials carry no confidence).
  it('"[unk] hủy" waits for the final result; the clean "hủy" fires after FAST_QUIET_MS', () => {
    expect(parseVoiceCommand('[unk] hủy').ok).toBe(true); // the parser alone would accept it
    const a = audioRig();
    a.quiet(20);
    a.loud(5);
    a.engine.emitPartial('[unk] hủy');
    a.quiet(40); // 400 ms of quiet, far beyond FAST_QUIET_MS
    expect(a.emitted).toHaveLength(0);

    a.loud(5); // the speaker continues, then a clean partial of the same utterance
    a.engine.emitPartial('hủy');
    a.quiet(Math.ceil(FAST_QUIET_MS / 10) - 1);
    expect(a.emitted).toHaveLength(0);
    a.quiet(1);
    expect(a.emitted).toHaveLength(1);
    expect(a.emitted[0]!.parse).toMatchObject({ ok: true, intent: { kind: 'cancel' } });
  });
});

describe('agy v4 #15: the noise floor warms up quickly in a loud room', () => {
  // Validates: agy-v4-flows #15 (spoken.ts FLOOR_WARMUP_MS: floor follows a louder room at 0.05/block for the first 1.5 s).
  // Counter-example form: after starting in a steady noisy room at -30 dBFS (constant 0.03), a pause (quiet by 8 dB
  // above the learned floor) must count as quiet within a few seconds, so a one-word partial can fast-fire.
  // The floor starts at -60 dBFS. Without the warm-up it would rise by only 0.002 per block and constant -30 dBFS noise
  // would still look like speech after 2 s; with it the floor reaches the noise level and the pause counts as quiet.
  it('steady room noise at -30 dBFS counts as quiet after the 1.5 s warm-up, so "chốt" fast-fires', () => {
    const engine = fakeEngine();
    const emitted: SpokenCommand[] = [];
    const ctrl = createSpokenController({ engine, sampleRate: SR, emit: (c) => { emitted.push(c); } });
    ctrl.setEnabled(true);
    let blocks = 0;
    const push = (n: number): void => {
      for (let i = 0; i < n; i++) {
        blocks += 1;
        ctrl.pushAudio({
          generation: 1, firstSample: 0, pcm: new Float32Array(160).fill(0.03), receivedMs: ms(1000 + (blocks - 1) * 10),
        });
      }
    };
    push(200); // 2 s of constant noise (-30 dBFS RMS)
    engine.emitPartial('chốt');
    push(Math.ceil(FAST_QUIET_MS / 10) + 1);
    expect(emitted).toHaveLength(1);
  });
});
