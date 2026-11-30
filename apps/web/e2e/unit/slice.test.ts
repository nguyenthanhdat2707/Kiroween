// Task 7.5 [test] - Day-1 slice proof in Node: test Profile + array audio and camera sources drive the REAL pipeline and the
// REAL session reducer. `ah` at A and B commits a Line, Undo removes it, a second Line commits. A missing component fails.
// Validates: R8.1 (PLACE acts on the target under the latched position), R9.3 (first PLACE sets A, Preview), R9.5 (second PLACE
//            commits one Line iff |AB| >= SHAPE_MIN_PX), R9.8 (Undo removes the most recent Operation), R13.1/R14.5 (face frames
//            and audio candidates join into one terminal decision per burst), R14.5. Properties 28/29 (design.md) through the
//            session. R9.10 (PNG pixels) and the real-face camera path are Chromium-only (png.spec.ts, slice.spec.ts).
//
// Wiring mirrors apps/web/src/app.ts minus the DOM: createSession + createRuntimePipeline over createAudioClock, audio from
// createArrayFrameSource, face from createArrayCameraSource, pipeline sinks dispatching into the session, session effects
// (sync-context, schedule-timer, pipeline-timer, start-media) routed back to the pipeline. Nothing here is mocked.
//
// The synthetic vowel generator and the profile trained on it follow join.test.ts (same distribution for training and test).

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CommandEvent, MonoMs, Point } from '@vj/contracts';
import {
  CONSTANTS, frameWholeSignal, mahalanobisD2, percentileNearestRank, trainGaussianModel,
} from '@vj/dsp';
import type { ClassIndex, Mfcc12 } from '@vj/dsp';
import type { Decision } from '@vj/fusion';
import type { HeadSample } from '@vj/vision';
import { createArrayFrameSource, createAudioClock } from '../../src/audio/index.ts';
import { createArrayCameraSource } from '../../src/camera/cameraSource.ts';
import { createSession } from '../../src/core/session.ts';
import { centreOf, CONTROL, layoutSnapshot } from '../../src/layout/index.ts';
import type {
  AppEffect, AudioBlock, DrawOperation, FaceFrame, Profile, Tag, TimerKind, UiAction,
} from '../../src/model/index.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';
import type { PipelineClock } from '../../src/pipeline/index.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const SR = CONSTANTS.dsp.SAMPLE_RATE_HZ;
const HOP = CONSTANTS.dsp.HOP_LENGTH;
const SHAPE_MIN_PX = CONSTANTS.ui.SHAPE_MIN_PX;
const ms = (n: number): MonoMs => n as MonoMs;
const STAGE = { width: 1366, height: 768 } as const;

// ---------- synthetic voice (same generator as join.test.ts) ----------

type Vowel = 'ah' | 'ee' | 'oo';
const FORMANTS: Record<Vowel, readonly [number, number]> = { ah: [730, 1090], ee: [270, 2290], oo: [300, 870] };

function vowelSignal(vowel: Vowel, durationMs: number, peak = 0.3): Float32Array {
  const n = Math.round((durationMs * SR) / 1000);
  const period = Math.round(SR / 140);
  const [f1, f2] = FORMANTS[vowel];
  const res = (f: number, bw: number) => {
    const r = Math.exp((-Math.PI * bw) / SR);
    return { a1: -2 * r * Math.cos((2 * Math.PI * f) / SR), a2: r * r };
  };
  const [r1, r2] = [res(f1, 80), res(f2, 100)];
  const out = new Float32Array(n);
  let [p1, p2, q1, q2] = [0, 0, 0, 0];
  for (let i = 0; i < n; i += 1) {
    const x = i % period === 0 ? 1 : 0;
    const y1 = x - r1.a1 * p1 - r1.a2 * p2;
    p2 = p1; p1 = y1;
    const y2 = y1 - r2.a1 * q1 - r2.a2 * q2;
    q2 = q1; q1 = y2;
    out[i] = y2;
  }
  let max = 0;
  for (const v of out) max = Math.max(max, Math.abs(v));
  const fade = Math.round(0.004 * SR);
  for (let i = 0; i < n; i += 1) {
    const edge = Math.min(1, i / fade, (n - 1 - i) / fade);
    out[i] = Math.fround((out[i] / max) * peak * Math.max(0, edge));
  }
  return out;
}

function noise(n: number, seed: number): Float32Array {
  const out = new Float32Array(n);
  let s = seed >>> 0;
  for (let i = 0; i < n; i += 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    out[i] = Math.fround(((s / 0xffffffff) - 0.5) * 4e-4);
  }
  return out;
}

interface Burst { readonly startMs: number; readonly durMs: number; readonly vowel: Vowel; readonly jaw?: boolean }

function audioOf(bursts: readonly Burst[], totalMs: number): Float32Array {
  const pcm = noise(Math.round((totalMs * SR) / 1000), 7);
  for (const b of bursts) {
    const sig = vowelSignal(b.vowel, b.durMs);
    const at = Math.round((b.startMs * SR) / 1000);
    for (let i = 0; i < sig.length && at + i < pcm.length; i += 1) pcm[at + i] += sig[i];
  }
  return pcm;
}

let cachedProfile: Profile | null = null;
const trainedProfile = (): Profile => (cachedProfile ??= buildProfile());

function buildProfile(): Profile {
  const vowels: Vowel[] = ['ah', 'ee', 'oo'];
  const pad = Math.round(0.1 * SR);
  const fade = Math.round(0.004 * SR);
  const perClass: Mfcc12[][] = [[], [], []];
  vowels.forEach((vowel, c) => {
    for (let take = 0; take < 5; take += 1) {
      const sig = vowelSignal(vowel, 300);
      const padded = new Float32Array(sig.length + 2 * pad);
      padded.set(noise(padded.length, 11 + take));
      for (let i = 0; i < sig.length; i += 1) padded[pad + i] += sig[i];
      for (const frame of frameWholeSignal(padded)) {
        if (frame.startSample >= pad + fade + HOP && frame.endSampleExclusive <= pad + sig.length - fade) perClass[c].push(frame.mfcc);
      }
    }
  });
  const model = trainGaussianModel(perClass.flatMap((list, c) => list.map((mfcc) => ({ classIndex: c as ClassIndex, mfcc }))));
  const p95 = perClass.map((list, c) => percentileNearestRank(list.map((m) => mahalanobisD2(model, c as ClassIndex, m)), 0.95));
  return {
    schemaVersion: 2,
    classes: [{ command: 'PLACE', label: 'ah' }, { command: 'CLUTCH', label: 'ee' }, { command: 'CANCEL', label: 'oo' }],
    model,
    d2P95: [p95[0], p95[1], p95[2]],
    trainingBurstCounts: [5, 5, 5],
    silenceLevelDb: -79,
    lowSeparabilityFlag: false,
    neutralPose: { yawDeg: 0, pitchDeg: 0 },
    mouthBaseline: { jawOpen: 0, mouthStretch: 0, mouthPucker: 0 },
    comfortableAmplitude: { jawOpen: 0.5, mouthStretch: 0.5, mouthPucker: 0.5 },
  };
}

// ---------- synthetic head and jaw ----------

type Pose2 = Readonly<{ yawDeg: number; pitchDeg: number }>;
type Key = readonly [tMs: number, yawDeg: number, pitchDeg?: number];

/** Head pose as a piecewise-linear path through `[tMs, yawDeg, pitchDeg]` keyframes; constant outside the first and last. */
function posePath(keys: readonly Key[]): (tMs: number) => Pose2 {
  const pose = (k: Key): Pose2 => ({ yawDeg: k[1], pitchDeg: k[2] ?? 0 });
  return (t) => {
    if (t <= keys[0][0]) return pose(keys[0]);
    for (let i = 1; i < keys.length; i += 1) {
      const [a, b] = [pose(keys[i - 1]), pose(keys[i])];
      const [t0, t1] = [keys[i - 1][0], keys[i][0]];
      if (t <= t1) {
        const f = (t - t0) / (t1 - t0);
        return { yawDeg: a.yawDeg + (b.yawDeg - a.yawDeg) * f, pitchDeg: a.pitchDeg + (b.pitchDeg - a.pitchDeg) * f };
      }
    }
    return pose(keys[keys.length - 1]);
  };
}

/** Head pose that aims at `p` (design.md "Head pointer": x = W(yaw+R)/2R, y = H(UP-pitch)/(UP+DOWN), Neutral_Pose 0,0). */
function poseAimingAt(p: Point): Pick<Pose2, 'yawDeg' | 'pitchDeg'> {
  const R = CONSTANTS.head.YAW_RANGE_DEG;
  const { PITCH_UP_DEG: up, PITCH_DOWN_DEG: down } = CONSTANTS.head;
  return { yawDeg: (2 * R * p.x) / STAGE.width - R, pitchDeg: up - (p.y * (up + down)) / STAGE.height };
}

function faceSamples(bursts: readonly Burst[], pose: (t: number) => Pose2, totalMs: number): HeadSample[] {
  const out: HeadSample[] = [];
  for (let t = 0; t <= totalMs; t += 33) {
    let jaw = 0;
    for (const b of bursts) {
      if (b.jaw === false) continue;
      const rise = Math.min(1, Math.max(0, (t - (b.startMs - 30)) / 60));
      const fall = Math.min(1, Math.max(0, (b.startMs + b.durMs + 100 - t) / 60));
      jaw = Math.max(jaw, 0.5 * Math.min(rise, fall));
    }
    out.push({ tMs: ms(t), yawDeg: pose(t).yawDeg, pitchDeg: pose(t).pitchDeg, jawOpen: jaw, mouthStretch: 0, mouthPucker: 0, faceFound: true });
  }
  return out;
}

// ---------- the rig: session + pipeline + array sources ----------

interface Checkpoint { readonly label: string; readonly ops: readonly DrawOperation[]; readonly phase: string }

interface Scene {
  readonly bursts: readonly Burst[];
  readonly pose: (tMs: number) => Pose2;
  readonly totalMs: number;
  /** No camera frames after this time (the camera stalls or is missing). */
  readonly faceEndMs?: number;
  /** `null` runs the pipeline with no Profile while the session still shows Voice Studio (a missing component). */
  readonly pipelineProfile: Profile | null;
  /** Native, time-triggered actions (Tool selection, native Undo). Each shares the operation with the voice command (R8.5). */
  readonly actions: readonly { readonly atMs: number; readonly action: UiAction }[];
  /** Times at which `Checkpoint`s of the session state are recorded. */
  readonly checkpoints: readonly { readonly atMs: number; readonly label: string }[];
}

interface Outcome {
  readonly decisions: readonly Decision[];
  readonly commands: readonly CommandEvent[];
  readonly checkpoints: readonly Checkpoint[];
  readonly finalOps: readonly DrawOperation[];
  readonly canvas: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}

async function run(scene: Scene): Promise<Outcome> {
  const session = createSession(STAGE, true, trainedProfile());
  const canvas = session.state().layout.canvas;
  const audioClock = createAudioClock();
  let nowMs = 0;
  const clock: PipelineClock = {
    now: () => ms(nowMs),
    timeOfSample: (i) => audioClock.timeOfSample(i),
    observe: (p) => audioClock.observe(p),
    acceptBlock: (b) => audioClock.acceptBlock(b),
    state: () => audioClock.state(),
    reset: (c) => audioClock.reset(c),
    log: () => audioClock.log(),
  };
  const tagNow = (request: number): Tag => {
    const m = session.state();
    return { generation: m.generation, context: m.context, request };
  };

  const decisions: Decision[] = [];
  const commands: CommandEvent[] = [];
  let lastAvailability: string | null = null;
  const pipeline = createRuntimePipeline(clock, {
    decision: (d) => {
      decisions.push(d);
      if (d.kind === 'command') {
        commands.push(d.event);
        session.dispatch({ type: 'command', value: d.event, tMs: ms(nowMs) });
      }
    },
    faceState: (state) => {
      const m = session.state();
      if (m.availability === 'stopped' || m.availability === 'starting') return;
      const want = state === 'ok' ? 'live' : state === 'locked' ? 'locked' : state === 'rest' ? 'Rest' : 'waiting';
      if (want === lastAvailability) return;
      lastAvailability = want;
      session.dispatch({ type: 'availability', state: want, tag: tagNow(0), tMs: ms(nowMs) });
    },
    requestTimer: (timer, dueMs) => session.dispatch({ type: 'timer-request', timer, tag: tagNow(Math.floor(dueMs)), dueMs, tMs: ms(nowMs) }),
  }, { layout: session.state().layout, context: session.state().context });
  pipeline.setProfile(scene.pipelineProfile);

  // Effects: the shell's one binding per effect type, DOM-free subset.
  const timers: { timer: TimerKind; dueMs: number; tag: Tag }[] = [];
  let generation = 0;
  session.effects((fx: AppEffect) => {
    switch (fx.type) {
      case 'start-media':
        generation = fx.tag.generation;
        pipeline.setGeneration(generation);
        session.dispatch({ type: 'media-result', tag: fx.tag, result: { ok: true, value: 'started' }, tMs: ms(nowMs) });
        break;
      case 'sync-context': pipeline.syncContext(fx.context, fx.cutoff, fx.layout); break;
      case 'schedule-timer': timers.push({ timer: fx.timer, dueMs: fx.dueMs, tag: fx.tag }); break;
      case 'cancel-timers':
        for (let i = timers.length - 1; i >= 0; i -= 1) if (timers[i].tag.context === fx.context) timers.splice(i, 1);
        break;
      case 'pipeline-timer': pipeline.timer(fx.timer, fx.tMs); break;
      default: break;
    }
  });

  // Start gesture (R12.2): the only way devices come on. Availability goes stopped -> starting -> waiting.
  session.dispatch({ type: 'native-action', action: { kind: 'start' }, tMs: ms(0) });

  const pcm = audioOf(scene.bursts, scene.totalMs);
  const faceQueue: FaceFrame[] = [];
  await createArrayCameraSource(faceSamples(scene.bursts, scene.pose, scene.faceEndMs ?? scene.totalMs)).start((f) => faceQueue.push(f), () => undefined, { generation });
  const pendingActions = [...scene.actions].sort((a, b) => a.atMs - b.atMs);
  const pendingChecks = [...scene.checkpoints].sort((a, b) => a.atMs - b.atMs);
  const checkpoints: Checkpoint[] = [];

  const onBlock = (block: AudioBlock): void => {
    const end = block.receivedMs;
    nowMs = end + 5;
    for (; pendingChecks.length > 0 && pendingChecks[0].atMs <= end; pendingChecks.shift()) {
      const m = session.state();
      checkpoints.push({ label: pendingChecks[0].label, ops: m.draw.ink.operations, phase: m.draw.phase.kind });
    }
    for (; pendingActions.length > 0 && pendingActions[0].atMs <= end; pendingActions.shift()) {
      session.dispatch({ type: 'native-action', action: pendingActions[0].action, tMs: ms(nowMs) });
    }
    pipeline.pushAudio(block);
    while (faceQueue.length > 0 && faceQueue[0].sample.tMs <= end) pipeline.pushFace(faceQueue.shift() as FaceFrame);
    for (let i = timers.length - 1; i >= 0; i -= 1) {
      if (timers[i].dueMs <= nowMs) {
        const [due] = timers.splice(i, 1);
        session.dispatch({ type: 'timer', timer: due.timer, tag: due.tag, tMs: ms(nowMs) });
      }
    }
    pipeline.tick(ms(nowMs));
  };
  await createArrayFrameSource(pcm).start(onBlock, () => undefined, { generation, onClock: (p) => pipeline.observeClock(p) });

  const last = session.state();
  return { decisions, commands, checkpoints, finalOps: last.draw.ink.operations, canvas };
}

const arm = (atMs: number): Scene['actions'][number] => ({ atMs, action: { kind: 'select-tool', tool: 'Line' } });
const dist = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

const UNDO_CENTRE: Point = (() => {
  const t = layoutSnapshot('Voice Studio', STAGE, CONSTANTS.ui.MIN_TARGET_PX, 0, null).targets.find((x) => x.id === CONTROL.undo);
  if (t === undefined) throw new Error('Voice Studio layout has no Undo control');
  return centreOf(t.rect);
})();

/**
 * The full Day-1 scenario. Line 1: ah at A, head turns, ah at B. Undo: the head aims at the Undo control and `ah` PLACEs on it
 * (the Day-1 voice path to Undo, R8.1/R8.5; `oo` = CANCEL belongs to task 10.2). Line 2: Line armed again, ah at A', ah at B'.
 * The head holds still for >= 600 ms before every burst so the One Euro filter has settled.
 */
function dayOne(overrides: Partial<Scene> = {}): Scene {
  const bursts: Burst[] = [
    { startMs: 1200, durMs: 250, vowel: 'ah' }, // A
    { startMs: 3400, durMs: 250, vowel: 'ah' }, // B, commits Line 1
    { startMs: 5600, durMs: 250, vowel: 'ah' }, // PLACE on the Undo control
    { startMs: 8000, durMs: 250, vowel: 'ah' }, // A'
    { startMs: 10200, durMs: 250, vowel: 'ah' }, // B', commits Line 2
  ];
  const u = poseAimingAt(UNDO_CENTRE);
  return {
    bursts,
    pose: posePath([
      [0, -9, 0], [1700, -9, 0], [2700, 9, 0], [4100, 9, 0],
      [4700, u.yawDeg, u.pitchDeg], [6300, u.yawDeg, u.pitchDeg],
      [7000, 9, 0], [8700, 9, 0], [9500, -9, 0],
    ]),
    totalMs: 11600,
    pipelineProfile: trainedProfile(),
    actions: [arm(400), arm(6800)],
    checkpoints: [
      { atMs: 1100, label: 'armed' },
      { atMs: 2900, label: 'after-A' },
      { atMs: 5000, label: 'after-line-1' },
      { atMs: 6600, label: 'after-undo' },
      { atMs: 9300, label: 'after-A2' },
      { atMs: 11500, label: 'after-line-2' },
    ],
    ...overrides,
  };
}

const at = (o: Outcome, label: string): Checkpoint => {
  const c = o.checkpoints.find((x) => x.label === label);
  if (c === undefined) throw new Error(`no checkpoint ${label}`);
  return c;
};
const places = (o: Outcome): CommandEvent[] => o.commands.filter((c) => c.command === 'PLACE');

describe('Day-1 slice: Line, Undo, second Line through the real pipeline and session (R8.1, R9.3, R9.5, R9.8)', () => {
  // Feature: vocal-joystick, Property 28: One event per candidate; slice proof for R8.1, R9.3, R9.5, R9.8
  it('ah at A and ah at B commits one Line whose endpoints are the two latched positions', async () => {
    const o = await run(dayOne());
    expect(at(o, 'armed').phase).toBe('Armed');
    expect(at(o, 'armed').ops).toHaveLength(0);
    expect(at(o, 'after-A').phase).toBe('Preview'); // R9.3
    expect(at(o, 'after-A').ops).toHaveLength(0);
    const afterOne = at(o, 'after-line-1');
    expect(afterOne.phase).toBe('Move'); // the Tool returns to Move after a commit
    expect(afterOne.ops).toHaveLength(1);
    const [line] = afterOne.ops;
    expect(line.tool).toBe('Line');
    const [pa, pb] = places(o);
    // Operations are canvas-local; commands carry stage coordinates.
    expect(line.a.x).toBeCloseTo(pa.latchedPosition.x - o.canvas.x, 6);
    expect(line.a.y).toBeCloseTo(pa.latchedPosition.y - o.canvas.y, 6);
    expect(line.b.x).toBeCloseTo(pb.latchedPosition.x - o.canvas.x, 6);
    expect(line.b.y).toBeCloseTo(pb.latchedPosition.y - o.canvas.y, 6);
    expect(dist(line.a, line.b)).toBeGreaterThanOrEqual(SHAPE_MIN_PX); // R9.5
    expect(pa.targetId).toBe('canvas'); // R8.1
    expect(pb.targetId).toBe('canvas');
    expect(line.b.x).toBeGreaterThan(line.a.x); // the head turned from yaw -9 to +9 between the bursts
  });

  it('ah on the Undo control removes exactly the committed Line (R8.1, R9.8)', async () => {
    const o = await run(dayOne());
    expect(at(o, 'after-line-1').ops).toHaveLength(1);
    const onUndo = places(o).filter((c) => c.targetId === CONTROL.undo);
    expect(onUndo).toHaveLength(1);
    expect(at(o, 'after-undo').ops).toHaveLength(0);
  });

  it('a second Line commits after Undo at its own two positions and is the only Operation left', async () => {
    const o = await run(dayOne());
    expect(at(o, 'after-A2').phase).toBe('Preview');
    expect(at(o, 'after-line-2').ops).toHaveLength(1);
    expect(o.finalOps).toHaveLength(1);
    const first = at(o, 'after-line-1').ops[0];
    const second = o.finalOps[0];
    expect(second.tool).toBe('Line');
    expect(dist(second.a, second.b)).toBeGreaterThanOrEqual(SHAPE_MIN_PX);
    expect(second).not.toEqual(first); // a new Operation, not the undone one resurrected
    expect(second.a.x).toBeGreaterThan(second.b.x); // the head turned from yaw +9 to -9
  });

  it('every burst gets one terminal decision, all PLACE from voice, with unique ids', async () => {
    const o = await run(dayOne());
    const ids = o.decisions.map((d) => (d.kind === 'command' ? d.event.id : d.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(o.decisions).toHaveLength(5);
    expect(o.commands.map((c) => [c.command, c.targetId])).toEqual([
      ['PLACE', 'canvas'], ['PLACE', 'canvas'], ['PLACE', CONTROL.undo], ['PLACE', 'canvas'], ['PLACE', 'canvas'],
    ]);
    expect(new Set(o.commands.map((c) => c.source))).toEqual(new Set(['voice']));
  });

  it('native Undo gives the same result as voice Undo (shared operation, R8.5)', async () => {
    const o = await run(dayOne({
      bursts: dayOne().bursts.filter((b) => b.startMs !== 5600),
      actions: [arm(400), { atMs: 5900, action: { kind: 'undo' } }, arm(6800)],
    }));
    expect(at(o, 'after-line-1').ops).toHaveLength(1);
    expect(at(o, 'after-undo').ops).toHaveLength(0);
    expect(o.finalOps).toHaveLength(1);
    expect(places(o).some((c) => c.targetId === CONTROL.undo)).toBe(false);
  });

  it('negative control: without the Undo burst the first Line is still there, so the Undo above is what removed it', async () => {
    const o = await run(dayOne({ bursts: dayOne().bursts.filter((b) => b.startMs !== 5600) }));
    expect(at(o, 'after-undo').ops).toHaveLength(1);
    expect(o.finalOps).toHaveLength(2);
  });
});

describe('a missing component fails the slice (negative controls)', () => {
  it('no Profile in the pipeline: no decisions, no commands, no ink, though audio and face are identical', async () => {
    const o = await run(dayOne({ pipelineProfile: null }));
    expect(o.commands).toHaveLength(0);
    expect(o.finalOps).toHaveLength(0);
    expect(at(o, 'after-A').phase).toBe('Armed'); // A was never set
  });

  it('closed jaw: the same ah bursts without jaw motion are rejected as no-mouth and draw nothing', async () => {
    const closed = dayOne().bursts.map((b) => ({ ...b, jaw: false }));
    const o = await run(dayOne({ bursts: closed }));
    expect(o.commands).toHaveLength(0);
    expect(o.finalOps).toHaveLength(0);
    const reasons = o.decisions.flatMap((d) => (d.kind === 'rejected' ? [d.rejection.reason] : []));
    expect(reasons.length).toBeGreaterThan(0);
    expect(new Set(reasons)).toEqual(new Set(['no-mouth']));
  });

  it('no tool armed: ah on the canvas in Move draws nothing (moving never draws)', async () => {
    const o = await run(dayOne({ actions: [] }));
    expect(o.finalOps).toHaveLength(0);
    expect(places(o).length).toBeGreaterThanOrEqual(2); // the commands arrived; the reducer ignored them
  });

  it('camera stops before the first burst: no command reaches the session and nothing is drawn', async () => {
    const o = await run(dayOne({ faceEndMs: 900 }));
    expect(o.commands).toHaveLength(0);
    expect(o.finalOps).toHaveLength(0);
    expect(o.decisions.length).toBeGreaterThan(0); // the candidates were seen and rejected, not silently lost
  });

  it('ee (CLUTCH) never commits a Line or removes one in the Day-1 session', async () => {
    const swapped = dayOne().bursts.map((b) => (b.vowel === 'ah' ? { ...b, vowel: 'ee' as const } : b));
    const o = await run(dayOne({ bursts: swapped }));
    expect(places(o)).toHaveLength(0);
    expect(o.finalOps).toHaveLength(0);
  });
});

describe('property: any two head poses at least SHAPE_MIN_PX apart commit a Line between the latched positions', () => {
  // Feature: vocal-joystick, Property 28: slice proof for R9.3, R9.5 across head poses
  it('Line endpoints equal the latched positions and lie on the canvas', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: -10, max: 10 }),
        fc.integer({ min: -10, max: 10 }),
        async (yawA, yawB) => {
          fc.pre(Math.abs(yawA - yawB) >= 4); // far enough apart on screen to pass SHAPE_MIN_PX
          const bursts: Burst[] = [{ startMs: 1200, durMs: 250, vowel: 'ah' }, { startMs: 3400, durMs: 250, vowel: 'ah' }];
          const o = await run({
            bursts,
            pose: posePath([[0, yawA], [1700, yawA], [2700, yawB]]),
            totalMs: 4600,
            pipelineProfile: trainedProfile(),
            actions: [arm(400)],
            checkpoints: [],
          });
          expect(o.finalOps).toHaveLength(1);
          const [line] = o.finalOps;
          const [pa, pb] = places(o);
          expect(line.a.x).toBeCloseTo(pa.latchedPosition.x - o.canvas.x, 6);
          expect(line.b.x).toBeCloseTo(pb.latchedPosition.x - o.canvas.x, 6);
          expect(dist(line.a, line.b)).toBeGreaterThanOrEqual(SHAPE_MIN_PX);
          for (const p of [line.a, line.b]) {
            expect(p.x).toBeGreaterThanOrEqual(0);
            expect(p.x).toBeLessThanOrEqual(o.canvas.width);
            expect(p.y).toBeGreaterThanOrEqual(0);
            expect(p.y).toBeLessThanOrEqual(o.canvas.height);
          }
        },
      ),
      RUNS,
    );
  }, 600_000);

  it('negative control: two poses closer than SHAPE_MIN_PX commit nothing and B stays a pending preview', async () => {
    const bursts: Burst[] = [{ startMs: 1200, durMs: 250, vowel: 'ah' }, { startMs: 3400, durMs: 250, vowel: 'ah' }];
    const o = await run({
      bursts, pose: () => ({ yawDeg: 3, pitchDeg: 0 }), totalMs: 4600, pipelineProfile: trainedProfile(), actions: [arm(400)],
      checkpoints: [{ atMs: 4500, label: 'end' }],
    });
    expect(o.finalOps).toHaveLength(0);
    expect(at(o, 'end').phase).toBe('Preview'); // R9.5: too short, nothing changes
  });
});
