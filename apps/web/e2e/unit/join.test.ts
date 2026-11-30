// Task 7.2 [test] - pipeline join of audio candidates with the head/mouth streams.
// Validates: R3.6 (one event clock), R14.5 (one decision per candidate), R14.6 (causal latch at onset - LATCH_LEAD_MS, both
//            positions recorded, context change rejects), R14.7 (lockout after an accepted command), R14.10 (one reason from the
//            closed set), R14.3/R14.4 (face-invalid, no-mouth). Properties 28 and 29 (design.md).
//
// ASSUMED INTERFACE (apps/web/src/pipeline did not exist when this file was written; reconcile with 6.3):
//   pipeline/index.ts: createRuntimePipeline(clock: PipelineClock, sinks: PipelineSinks): RuntimePipeline
//     PipelineClock = { now(): MonoMs; timeOfSample(index: number): MonoMs | null }
//     PipelineSinks = { decision(d: Decision): void; pointer(s: PointerSample): void; reading(r: { frameIndex: number }): void }
//     RuntimePipeline = { setProfile(p: Profile | null): void; setContext(context, cutoffMs, layout): void;
//                         pushAudio(b: AudioBlock): void; pushFace(f: FaceFrame): void; tick(nowMs: MonoMs): void }
// Scenes are synthetic voiced bursts (pulse train through two formant resonators) over low noise, with a profile trained on the
// same generator. Expected-failing until 6.3 (and 4.2/3.x) land; assertions that depend on classification will also fail
// while the DSP bodies throw NotImplemented.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CommandEvent, ContextId, MonoMs, Point, RejectionReason } from '@vj/contracts';
import {
  CONSTANTS, frameWholeSignal, mahalanobisD2, percentileNearestRank, trainGaussianModel,
} from '@vj/dsp';
import type { ClassIndex, Mfcc12 } from '@vj/dsp';
import type { Decision, PointerSample } from '@vj/fusion';
import type { HeadSample } from '@vj/vision';
import type { AudioBlock, FaceFrame, LayoutSnapshot, Profile } from '../../src/model/index.ts';
import { createRuntimePipeline } from '../../src/pipeline/index.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;
const SR = CONSTANTS.dsp.SAMPLE_RATE_HZ;
const HOP = CONSTANTS.dsp.HOP_LENGTH;
const F = CONSTANTS.fusion;
const ms = (n: number): MonoMs => n as MonoMs;
const CLOSED_SET: readonly RejectionReason[] = [
  'low-energy', 'mode-changed', 'locked-out', 'pre-silence', 'too-long', 'too-short', 'unvoiced',
  'flat-spectrum', 'not-calibrated-sound', 'low-confidence', 'unknown-d2', 'face-invalid', 'no-mouth',
];

// ---------- synthetic scene ----------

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

interface Burst { readonly startMs: number; readonly durMs: number; readonly vowel?: Vowel; readonly jaw?: boolean }

function noise(n: number, seed: number): Float32Array {
  const out = new Float32Array(n);
  let s = seed >>> 0;
  for (let i = 0; i < n; i += 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    out[i] = Math.fround(((s / 0xffffffff) - 0.5) * 4e-4);
  }
  return out;
}

function audioOf(bursts: readonly Burst[], totalMs: number): Float32Array {
  const pcm = noise(Math.round((totalMs * SR) / 1000), 7);
  for (const b of bursts) {
    const sig = vowelSignal(b.vowel ?? 'ah', b.durMs);
    const at = Math.round((b.startMs * SR) / 1000);
    for (let i = 0; i < sig.length && at + i < pcm.length; i += 1) pcm[at + i] += sig[i];
  }
  return pcm;
}

let cachedProfile: Profile | null = null;

/** Trained once per file: synthetic generator, so training and test bursts share one distribution. */
function trainedProfile(): Profile {
  cachedProfile ??= buildProfile();
  return cachedProfile;
}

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

function layout(revision: number, width = 1366, height = 768): LayoutSnapshot {
  const canvas = { x: 0, y: 0, width, height };
  return { revision, bounds: { width, height }, targets: [{ id: 'canvas', rect: canvas }], blockers: [], canvas, previewSnap: null };
}

interface FaceScript {
  readonly bursts: readonly Burst[];
  readonly yaw?: (tMs: number) => number;
  readonly endMs?: number; // no face frames after this time
}

function faceAt(tMs: number, script: FaceScript): HeadSample {
  let jaw = 0;
  for (const b of script.bursts) {
    if (b.jaw === false) continue;
    const rise = Math.min(1, Math.max(0, (tMs - (b.startMs - 30)) / 60));
    const fall = Math.min(1, Math.max(0, (b.startMs + b.durMs + 100 - tMs) / 60));
    jaw = Math.max(jaw, 0.5 * Math.min(rise, fall));
  }
  return { tMs: ms(tMs), yawDeg: script.yaw?.(tMs) ?? 0, pitchDeg: 0, jawOpen: jaw, mouthStretch: 0, mouthPucker: 0, faceFound: true };
}

interface RunResult {
  readonly decisions: readonly Decision[];
  readonly pointers: readonly PointerSample[];
}

interface RunOptions {
  readonly totalMs: number;
  readonly onTime?: (tMs: number, pipeline: ReturnType<typeof createRuntimePipeline>) => void;
}

function run(bursts: readonly Burst[], face: FaceScript, options: RunOptions): RunResult {
  const decisions: Decision[] = [];
  const pointers: PointerSample[] = [];
  let nowMs = 0;
  const pipeline = createRuntimePipeline(
    { now: () => ms(nowMs), timeOfSample: (k: number) => ms((1000 * k) / SR) },
    { decision: (d: Decision) => decisions.push(d), pointer: (p: PointerSample) => pointers.push(p), reading: () => undefined },
  );
  pipeline.setProfile(trainedProfile());
  pipeline.setContext(1, ms(0), layout(1));
  const pcm = audioOf(bursts, options.totalMs);
  let nextFace = 0;
  for (let first = 0; first + HOP <= pcm.length; first += HOP) {
    const end = ((first + HOP) * 1000) / SR;
    nowMs = end + 5;
    options.onTime?.(end, pipeline);
    const block: AudioBlock = { generation: 1, firstSample: first, pcm: pcm.slice(first, first + HOP), receivedMs: ms(nowMs) };
    pipeline.pushAudio(block);
    for (; nextFace <= end; nextFace += 33) {
      if (face.endMs !== undefined && nextFace > face.endMs) continue;
      const frame: FaceFrame = { generation: 1, sample: faceAt(nextFace, face), receivedMs: ms(nextFace + 5), timeSource: 'capture' };
      pipeline.pushFace(frame);
    }
    pipeline.tick(ms(nowMs));
  }
  return { decisions, pointers };
}

const commands = (ds: readonly Decision[]): CommandEvent[] => ds.flatMap((d) => (d.kind === 'command' ? [d.event] : []));
const rejections = (ds: readonly Decision[]) => ds.flatMap((d) => (d.kind === 'rejected' ? [d] : []));
const idOf = (d: Decision): number => (d.kind === 'command' ? d.event.id : d.id);
const onsetOf = (d: Decision): number => (d.kind === 'command' ? d.event.onsetMs : d.onsetMs);

/** Property 28 predicate: unique ids, closed reasons, at most one decision per burst, none outside a burst window. */
function onePerCandidate(decisions: readonly Decision[], bursts: readonly Burst[]): boolean {
  const ids = decisions.map(idOf);
  if (new Set(ids).size !== ids.length) return false;
  for (const d of decisions) if (d.kind === 'rejected' && !CLOSED_SET.includes(d.rejection.reason)) return false;
  return bursts.every((b) => decisions.filter((d) => onsetOf(d) >= b.startMs - 60 && onsetOf(d) <= b.startMs + b.durMs + 60).length <= 1)
    && decisions.every((d) => bursts.some((b) => onsetOf(d) >= b.startMs - 60 && onsetOf(d) <= b.startMs + b.durMs + 60));
}

const AH: Burst = { startMs: 1000, durMs: 250, vowel: 'ah' };

describe('one terminal decision per candidate (Property 28, R14.5, R14.10)', () => {
  // Feature: vocal-joystick, Property 28: One event per candidate, one reason per rejection
  it('an "ah" with jaw motion and a valid face gives exactly one PLACE command', () => {
    const { decisions } = run([AH], { bursts: [AH] }, { totalMs: 2500 });
    expect(decisions).toHaveLength(1);
    const [only] = commands(decisions);
    expect(only).toBeDefined();
    expect(only.command).toBe('PLACE');
    expect(only.source).toBe('voice');
    expect(only.onsetMs).toBeGreaterThanOrEqual(AH.startMs - 10);
    expect(only.onsetMs).toBeLessThanOrEqual(AH.startMs + 60);
    expect(only.tMs).toBeGreaterThanOrEqual(only.onsetMs);
    expect(only.context).toBe(1);
    expect(only.layoutRevision).toBe(1);
    expect(only.targetId).toBe('canvas');
  });

  it('without jaw motion the same burst is rejected once with no-mouth and no command', () => {
    const burst: Burst = { ...AH, jaw: false };
    const { decisions } = run([burst], { bursts: [burst] }, { totalMs: 2500 });
    expect(commands(decisions)).toHaveLength(0);
    expect(rejections(decisions)).toHaveLength(1);
    expect(rejections(decisions)[0].rejection.reason).toBe('no-mouth');
  });

  it('when video stops before the burst the deadline gives one face-invalid rejection and no command', () => {
    const { decisions } = run([AH], { bursts: [AH], endMs: 900 }, { totalMs: 2500 });
    expect(commands(decisions)).toHaveLength(0);
    expect(rejections(decisions)).toHaveLength(1);
    expect(rejections(decisions)[0].rejection.reason).toBe('face-invalid');
    expect(rejections(decisions)[0].tMs).toBeLessThanOrEqual(AH.startMs + AH.durMs + 60 + F.MOUTH_WINDOW_MS + F.FACE_LOOKAHEAD_GRACE_MS + 200);
  });

  it('for any bursts: unique ids, closed reason set, at most one decision per burst, none outside a burst', () => {
    const burstArb = fc.record({
      durMs: fc.constantFrom(60, 119, 120, 250, 400, 401, 700),
      jaw: fc.boolean(),
      vowel: fc.constantFrom<Vowel>('ah', 'ee', 'oo'),
    });
    fc.assert(
      fc.property(fc.array(burstArb, { minLength: 1, maxLength: 3 }), (specs) => {
        let at = 800;
        const bursts: Burst[] = specs.map((s) => {
          const b = { startMs: at, ...s };
          at += s.durMs + 1000;
          return b;
        });
        const { decisions } = run(bursts, { bursts }, { totalMs: at + 700 });
        expect(onePerCandidate(decisions, bursts)).toBe(true);
        expect(commands(decisions).length).toBeLessThanOrEqual(bursts.length);
      }),
      RUNS,
    );
  });

  it('replay is deterministic: the same scene gives the same decisions', () => {
    const a = run([AH], { bursts: [AH] }, { totalMs: 2200 }).decisions;
    const b = run([AH], { bursts: [AH] }, { totalMs: 2200 }).decisions;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('negative control: the predicate flags a duplicate decision and an orphan decision', () => {
    const real = run([AH], { bursts: [AH] }, { totalMs: 2200 }).decisions;
    expect(onePerCandidate([...real, ...real], [AH])).toBe(false); // same id twice
    expect(onePerCandidate(real, [])).toBe(false); // decision without a burst
  });
});

describe('causal latch (Property 29, R14.6)', () => {
  // Feature: vocal-joystick, Property 29: Latch, context change, lockout
  it('latchedPosition is the pointer sample at or before onset - LATCH_LEAD_MS; rawPosition is recorded too', () => {
    const moving: FaceScript = { bursts: [AH], yaw: (t) => Math.min(15, Math.max(0, ((t - 700) / 700) * 15)) };
    const { decisions, pointers } = run([AH], moving, { totalMs: 2500 });
    const [event] = commands(decisions);
    expect(event).toBeDefined();
    const lead = F.LATCH_LEAD_MS;
    const before = pointers.filter((p) => p.tMs <= event.onsetMs - lead && p.position !== null);
    const atOnset = pointers.filter((p) => p.tMs <= event.onsetMs && p.position !== null);
    const expected = before[before.length - 1].position as Point;
    const naive = atOnset[atOnset.length - 1].position as Point;
    expect(event.latchedPosition.x).toBeCloseTo(expected.x, 6);
    expect(event.latchedPosition.y).toBeCloseTo(expected.y, 6);
    // The scene must separate the two candidates, else the test could not tell a late latch from a causal one.
    expect(Math.abs(naive.x - expected.x)).toBeGreaterThan(0.5);
    expect(Number.isFinite(event.rawPosition.x) && Number.isFinite(event.rawPosition.y)).toBe(true);
  });

  it('a context change during the burst rejects it as mode-changed; a burst in the new context is accepted in it', () => {
    const second: Burst = { startMs: 2200, durMs: 250, vowel: 'ah' };
    const bursts = [AH, second];
    const { decisions } = run(bursts, { bursts }, {
      totalMs: 3600,
      onTime: (t, pipeline) => {
        if (t >= 1100 && t < 1110) pipeline.setContext(2 as ContextId, ms(1100), layout(2, 1400, 800));
      },
    });
    const first = decisions.filter((d) => onsetOf(d) < 1800);
    expect(first).toHaveLength(1);
    expect(first[0].kind).toBe('rejected');
    expect(first[0].kind === 'rejected' ? first[0].rejection.reason : null).toBe('mode-changed');
    const later = commands(decisions.filter((d) => onsetOf(d) >= 1800));
    expect(later).toHaveLength(1);
    expect(later[0].context).toBe(2);
    expect(later[0].layoutRevision).toBe(2);
  });
});

describe('lockout after an accepted command (Property 29, R14.7, COMMAND_LOCKOUT_MS)', () => {
  it('rejects candidates whose onset is within the lockout of the previous command, accepts later ones', () => {
    const bursts: Burst[] = [
      { startMs: 1000, durMs: 250 },
      { startMs: 1650, durMs: 250 },
      { startMs: 2800, durMs: 250 },
    ];
    const { decisions } = run(bursts, { bursts }, { totalMs: 4200 });
    expect(decisions).toHaveLength(3);
    let lastCommandMs: number | null = null;
    let lockedSeen = false;
    for (const d of decisions) {
      const locked = lastCommandMs !== null && onsetOf(d) < lastCommandMs + CONSTANTS.burst.COMMAND_LOCKOUT_MS;
      if (locked) {
        expect(d.kind).toBe('rejected');
        expect(d.kind === 'rejected' ? d.rejection.reason : null).toBe('locked-out');
        lockedSeen = true;
      } else {
        expect(d.kind === 'rejected' ? d.rejection.reason : null).not.toBe('locked-out');
      }
      if (d.kind === 'command') lastCommandMs = d.event.tMs;
    }
    expect(lockedSeen, 'scene must contain a candidate inside the lockout').toBe(true);
    expect(commands(decisions).length).toBeGreaterThanOrEqual(2);
  });
});
