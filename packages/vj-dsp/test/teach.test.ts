// Task 14.3 [test] - Teaching on the runtime segmenter, in synthetic rain (task 12.2).
// Property P?-sfm-relative / P?-segmentation (teaching half): teaching runs the same segmenter and model-free rules
// as the runtime (no teaching-only thresholds) and survives rain; silence and ambient give zero events.
// Validates: R1.4, R1.5, R1.6, R1.7, R1.15, R4.2, R4.5, R4.9, R14.1, R14.2 (R?-rain-segmentation,
// kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md "Dạy", "Nền", and the 0:00-2:15 rain check).
//
// Interfaces used (all existing exports of packages/vj-dsp/src):
//   calibrateFromSignal(pcm, track, labels, gate, burst, sepThreshold)               (calibration.ts)
//   createCaptureTracker(gate, burst, floorDb, seedFrames?, diagnostics?).push(frame) -> {state, accepted, rejection?}
//   createBurstTracker(profile, gate, burst, diagnostics?).push(frame, silenceBeforeMs)  (command.ts)
//   frameWholeSignal(pcm), classify(model, mfcc)                                      (framer.ts, gaussian.ts)
//
// Synthetic rain (documented, because tasks.md quotes "floor -43 dB, gate open ~54%" from the owner's H4 log):
//  - 2 s of calm broadband noise whose 70th-percentile hop energy is -43 dBFS (the Silence_Level the wizard seeds),
//    then noise whose level moves in 300 ms blocks: 54% of the blocks are surges of +10..+13 dB, the rest calm.
//    The fixture check below measures the fraction of hops at or above seed + ENERGY_OPEN_DB and asserts 0.45..0.65.
//    White noise has no YIN peak, so a surge is energy without voicing, the case that kept the H4 gate stuck.
//  - Vowels are the harmonic formant synthesis of tests/calibration.test.ts at 0.6 peak, 250 ms, 5 per class,
//    placed where the 29 s wizard takes them (7 s windows, 2 s rest).
// Direct module imports: src/index.ts is being extended by other tasks while this suite is written.

import { describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS } from '../src/constants.ts';
import { calibrateFromSignal, createCaptureTracker } from '../src/calibration.ts';
import { createBurstTracker } from '../src/command.ts';
import { frameWholeSignal } from '../src/framer.ts';
import { classify } from '../src/gaussian.ts';
import type { BurstFrame, CommandCandidate, LabelTrack, Mfcc12, RawFrame } from '../src/types.ts';
import type { AudioProfile } from '../src/types.ts';

// Framing 11-29 s of audio per case is slow when the machine is loaded; the rain-seed property runs 20 cases.
vi.setConfig({ testTimeout: 180_000 });

const RUN = { numRuns: 100, seed: 20261129 } as const;
const SR = 16000;
const HOP = 160;
const FRAME = 400;
const TEACH = CONSTANTS.calibration.TEACH_BURSTS;
const COMMANDS = ['PLACE', 'CLUTCH', 'CANCEL'] as const;
const LABELS = ['ah', 'ee', 'oo'] as const;
const SEED_DB = -43;
const SURGE_SHARE = 0.54;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Formants = readonly (readonly [number, number])[];
const VOWELS: readonly Formants[] = [
  [[730, 100], [1090, 120], [2440, 200]],
  [[270, 60], [2290, 150], [3010, 250]],
  [[300, 70], [870, 100], [2240, 200]],
];

function addVowel(x: Float32Array, startMs: number, durMs: number, formants: Formants, rand: () => number): void {
  const f0 = 120 + 20 * rand();
  const i0 = Math.round((startMs * SR) / 1000);
  const n = Math.round((durMs * SR) / 1000);
  const fade = Math.round(0.015 * SR);
  const harmonics: { f: number; a: number }[] = [];
  for (let h = 1; h * f0 < 4000; h++) {
    let a = 0.02;
    for (const [fc0, bw] of formants) a += Math.exp(-0.5 * ((h * f0 - fc0) / bw) ** 2);
    harmonics.push({ f: h * f0, a });
  }
  const norm = 0.6 / harmonics.reduce((s, h) => s + h.a, 0);
  for (let k = 0; k < n && i0 + k < x.length; k++) {
    const env = Math.min(1, k / fade, (n - k) / fade);
    let s = 0;
    for (const h of harmonics) s += h.a * Math.sin((2 * Math.PI * h.f * k) / SR);
    x[i0 + k] += env * norm * s;
  }
}

/** Uniform white noise with rms `10^(db/20)`: its hop energy sits at about `db` dBFS. */
const SIGMA_CALM = Math.pow(10, (SEED_DB - 0.9) / 20) * Math.sqrt(3);

/** Rain: 2 s calm, then 300 ms blocks that are surges (+10..+13 dB) with probability SURGE_SHARE. */
function rain(seconds: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const x = new Float32Array(Math.round(seconds * SR));
  const block = Math.round(0.3 * SR);
  const calmSamples = 2 * SR;
  let gain = 1;
  for (let i = 0; i < x.length; i++) {
    if (i >= calmSamples && (i - calmSamples) % block === 0) {
      gain = rand() < SURGE_SHARE ? Math.pow(10, (10 + 3 * rand()) / 20) : 1;
    }
    x[i] = SIGMA_CALM * gain * (rand() * 2 - 1);
  }
  return x;
}

interface Take {
  readonly pcm: Float32Array;
  readonly track: LabelTrack;
}

/** Wizard take: 2 s rain-only "silence", three 7 s windows (+2 s rest), `bursts[k]` vowels of 250 ms in window k. */
function rainTake(bursts: readonly [number, number, number], seed = 7): Take {
  const pcm = rain(29, seed);
  const rand = mulberry32(seed + 1);
  const segments: { startMs: number; endMs: number; label: LabelTrack['segments'][number]['label'] }[] = [
    { startMs: 0, endMs: 2000, label: 'silence' },
  ];
  for (let k = 0; k < 3; k++) {
    const windowStart = 2000 + k * 9000;
    for (let j = 0; j < bursts[k]; j++) {
      const startMs = windowStart + 500 + j * 1400;
      addVowel(pcm, startMs, 250, VOWELS[k], rand);
      segments.push({ startMs, endMs: startMs + 250, label: COMMANDS[k] });
    }
  }
  return { pcm, track: { meta: { fixtureId: 'synthetic-rain', source: 'proxy', takeSet: 'calibration', takeId: `rain-${seed}` }, segments } };
}

/** Same content on a compact timeline (2 s rain, then a vowel every 700 ms): 14 s instead of 29 s, for the 100-run property. */
function compactTake(seed: number): Take {
  const pcm = rain(14, seed);
  const rand = mulberry32(seed + 1);
  const segments: { startMs: number; endMs: number; label: LabelTrack['segments'][number]['label'] }[] = [
    { startMs: 0, endMs: 2000, label: 'silence' },
  ];
  for (let k = 0; k < 3; k++) {
    for (let j = 0; j < TEACH; j++) {
      const startMs = 2300 + (k * TEACH + j) * 700;
      addVowel(pcm, startMs, 250, VOWELS[k], rand);
      segments.push({ startMs, endMs: startMs + 250, label: COMMANDS[k] });
    }
  }
  return { pcm, track: { meta: { fixtureId: 'synthetic-rain-compact', source: 'proxy', takeSet: 'calibration', takeId: `compact-${seed}` }, segments } };
}

function calibrate(take: Take) {
  return calibrateFromSignal(take.pcm, take.track, LABELS, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, CONSTANTS.calibration.SEPARABILITY_THRESHOLD);
}

describe('synthetic rain fixture (negative controls for the generator)', () => {
  const frames = frameWholeSignal(rain(20, 3));
  const calm = frames.filter((f) => f.endSampleExclusive <= 2 * SR).map((f) => f.energyDb).sort((a, b) => a - b);
  const seed = calm[Math.ceil(0.7 * calm.length) - 1];

  it('the calm 2 s has a 70th-percentile hop energy of -43 dBFS (+-1.5 dB)', () => {
    expect(Math.abs(seed - SEED_DB)).toBeLessThan(1.5);
  });

  it('about 54% of the later hops sit at or above seed + ENERGY_OPEN_DB (0.45..0.65) and none of them has YIN >= 0.82', () => {
    const later = frames.filter((f) => f.startSample >= 2 * SR);
    const loud = later.filter((f) => f.energyDb >= seed + CONSTANTS.gate.ENERGY_OPEN_DB);
    const share = loud.length / later.length;
    expect(share).toBeGreaterThan(0.45);
    expect(share).toBeLessThan(0.65);
    const voiced = loud.filter((f) => (f.voicing ?? 0) >= CONSTANTS.gate.YIN_OPEN).length / loud.length;
    expect(voiced).toBeLessThan(0.02);
  });

  it('the vowels stand well above the surges and are periodic', () => {
    const take = rainTake([5, 5, 5]);
    const hops = frameWholeSignal(take.pcm);
    const inVowel = (f: RawFrame) => take.track.segments.some((s) => s.label !== 'silence'
      && f.startSample * 1000 / SR >= s.startMs + 40 && f.endSampleExclusive * 1000 / SR <= s.endMs - 40);
    const v = hops.filter(inVowel);
    expect(v.length).toBeGreaterThan(200);
    expect(v.filter((f) => (f.voicing ?? 0) >= CONSTANTS.gate.YIN_OPEN).length / v.length).toBeGreaterThan(0.8);
    expect(Math.min(...v.map((f) => f.energyDb))).toBeGreaterThan(seed + 20);
  });
});

describe('P?-segmentation: teaching in rain (Validates: R1.4, R1.5, R1.7, R1.15)', () => {
  it('rain take: 5 vowels per class are accepted, the Profile exists, and its Silence_Level is the rain floor of -43 dB', () => {
    const r = calibrate(rainTake([5, 5, 5]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.draft.profile.trainingBurstCounts).toEqual([TEACH, TEACH, TEACH]);
    expect(Math.abs(r.draft.profile.silenceLevelDb - SEED_DB)).toBeLessThan(1.5);
    expect(r.draft.profile.silenceLevelDb).toBeGreaterThan(CONSTANTS.gate.NOISE_WARN_DBFS); // the noisy-room warning applies
    expect(r.draft.warnings).toEqual([]);
  });

  // Feature: vocal-joystick, Property P?-segmentation: teaching accepts every generated vowel regardless of the rain seed
  it('property: for 20 rain seeds, 5/5 generated vowels of each class are accepted (compact 14 s take)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), (seed) => {
        const r = calibrate(compactTake(seed));
        if (!r.ok) throw new Error(`seed ${seed}: class ${r.classIndex} accepted ${r.accepted}`);
        expect(r.draft.profile.trainingBurstCounts).toEqual([TEACH, TEACH, TEACH]);
      }),
      // numRuns is 20, not 100: one case frames 14 s of audio (about 1.3 s), so 100 cases would take over 2 minutes.
      { numRuns: 20, seed: 20261129 },
    );
  });

  it('negative control: with only 3 vowels in the last window the rain take still fails that class (the rain does not fabricate bursts)', () => {
    const r = calibrate(rainTake([5, 5, 3]));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.classIndex).toBe(2);
    expect(r.accepted).toBe(3);
  });

  it('capture tracker: a rain window with 5 vowels reaches 5 accepted, with the room frames of the silence segment as seed', () => {
    const take = rainTake([5, 0, 0]);
    const frames = frameWholeSignal(take.pcm);
    const seedFrames = frames.filter((f) => f.endSampleExclusive <= 2 * SR);
    const silenceDb = percentile70(seedFrames.map((f) => f.energyDb));
    const tracker = createCaptureTracker(DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, silenceDb, seedFrames);
    let last = { accepted: 0, state: 'open' as string };
    for (const f of frames) {
      if (f.endSampleExclusive <= 2 * SR || f.startSample >= (2 + 9) * SR) continue;
      last = tracker.push(toBurstFrame(f));
    }
    expect(last.accepted).toBe(TEACH);
    expect(last.state).toBe('accepted');
    expect(tracker.voicedMfccs().length).toBeGreaterThanOrEqual(CONSTANTS.calibration.TEACH_MIN_USABLE_HOPS * TEACH);
  });
});

function percentile70(values: readonly number[]): number {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.ceil(0.7 * sorted.length) - 1];
}

function toBurstFrame(f: RawFrame): BurstFrame {
  return { ...f, gateOpen: false, floorDb: null, classification: null };
}

describe('P?-segmentation: teaching uses the runtime rules (Validates: R1.5, R14.1, R14.2)', () => {
  // Held-run frames shared by the teaching tracker and the runtime tracker.
  const FLOOR = -60;
  const vec = (v: number): Mfcc12 => [v, v, v, v, v, v, v, v, v, v, v, v];
  const PROFILE: AudioProfile = {
    schemaVersion: 2,
    classes: [{ command: 'PLACE', label: 'ah' }, { command: 'CLUTCH', label: 'ee' }, { command: 'CANCEL', label: 'oo' }],
    model: { means: [vec(0), vec(10), vec(-10)], variance: vec(1) },
    d2P95: [4, 4, 4],
    trainingBurstCounts: [5, 5, 5],
    silenceLevelDb: FLOOR,
    lowSeparabilityFlag: false,
  };

  type Kind = 'Q' | 'S' | 'H';
  function frame(index: number, kind: Kind, flatness: number): BurstFrame {
    const base = { index, startSample: index * HOP, endSampleExclusive: index * HOP + FRAME, queueMs: 0 };
    if (kind === 'Q') {
      return { ...base, energyDb: FLOOR, voicing: 0.1, voicingHold: 0.1, flatness: 0.2, mfcc: vec(0), gateOpen: false, floorDb: null, classification: null };
    }
    const strong = kind === 'S';
    return {
      ...base,
      energyDb: FLOOR + (strong ? 20 : 6),
      voicing: strong ? 0.95 : 0,
      voicingHold: strong ? 0.95 : 0.78,
      flatness,
      mfcc: vec(10),
      gateOpen: false,
      floorDb: null,
      classification: { argmaxClass: 1, posteriors: [0.025, 0.95, 0.025], confidence: 0.95 },
    };
  }

  /** 150 quiet hops (idle background, flatness `background`), a held run of n hops, 12 quiet hops. */
  function stream(n: number, heldFlatness: number, background: number): BurstFrame[] {
    const out: BurstFrame[] = [];
    const idle = (i: number): BurstFrame => ({ ...frame(i, 'Q', 0), flatness: background });
    for (let i = 0; i < 150; i++) out.push(idle(out.length));
    for (let k = 0; k < n; k++) out.push(frame(out.length, k < 2 ? 'S' : 'H', heldFlatness));
    for (let i = 0; i < 12; i++) out.push(idle(out.length));
    return out;
  }

  function teachOutcome(frames: readonly BurstFrame[], background: number) {
    const seedFrames = frames.slice(0, 150).map((f) => ({ ...f, flatness: background }));
    const tracker = createCaptureTracker(DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, FLOOR, seedFrames);
    let rejection: string | null = null;
    let accepted = 0;
    for (const f of frames.slice(0)) {
      const r = tracker.push(f);
      accepted = r.accepted;
      if (r.rejection) rejection = r.rejection.reason;
    }
    return { accepted, rejection };
  }

  function runtimeOutcome(frames: readonly BurstFrame[]) {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const out: CommandCandidate[] = [];
    for (const f of frames) {
      const c = tracker.push(f, DEFAULT_BURST_PARAMS.preSilenceMs);
      if (c) out.push(c);
    }
    return out;
  }

  // Feature: vocal-joystick, Property P?-segmentation: teaching and runtime agree on the model-free checks
  it('property: for every held-run length, teaching accepts exactly when the runtime accepts, with the same rejection reason', () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 60 }), (n) => {
        const frames = stream(n, 0.2, 0.75);
        const teach = teachOutcome(frames, 0.75);
        const runtime = runtimeOutcome(frames);
        expect(runtime).toHaveLength(1);
        const c = runtime[0];
        if (c.ok) {
          expect(teach.accepted).toBe(1);
          expect(teach.rejection).toBeNull();
        } else {
          expect(teach.accepted).toBe(0);
          expect(teach.rejection).toBe(c.rejection.reason);
        }
      }),
      RUN,
    );
  });

  it.each([
    [11, 'too-short'],
    [12, null],
    [40, null],
    [60, 'too-long'],
  ] as const)('boundary: a %i-hop run is %s for teaching, like the runtime', (n, reason) => {
    const frames = stream(n, 0.2, 0.75);
    expect(teachOutcome(frames, 0.75).rejection).toBe(reason);
  });

  it('teaching applies the room-relative flatness check: median 0.7 against background 0.75 is flat-spectrum, 0.5 is accepted', () => {
    const flat = stream(20, 0.7, 0.75);
    expect(teachOutcome(flat, 0.75)).toEqual({ accepted: 0, rejection: 'flat-spectrum' });
    const runtimeFlat = runtimeOutcome(flat);
    expect(runtimeFlat.map((c) => (c.ok ? 'ok' : c.rejection.reason))).toEqual(['flat-spectrum']);
    const voiced = stream(20, 0.5, 0.75);
    expect(teachOutcome(voiced, 0.75)).toEqual({ accepted: 1, rejection: null });
  });

  it('teaching has no absolute 0.5 veto: median 0.6 against background 0.75 is accepted by both', () => {
    const frames = stream(20, 0.6, 0.75);
    expect(teachOutcome(frames, 0.75)).toEqual({ accepted: 1, rejection: null });
    expect(runtimeOutcome(frames).map((c) => (c.ok ? 'ok' : c.rejection.reason))).toEqual(['ok']);
  });

  it('a too-long sound is reported with its own reason, not a generic failure (R1.7 specific reasons)', () => {
    const frames = stream(60, 0.2, 0.75);
    expect(teachOutcome(frames, 0.75).rejection).toBe('too-long');
  });

  it('negative control: a rejected sound adds nothing to the teaching set', () => {
    const tracker = createCaptureTracker(DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, FLOOR);
    for (const f of stream(60, 0.2, 0.75)) tracker.push(f);
    expect(tracker.voicedMfccs()).toHaveLength(0);
  });
});

describe('P?-segmentation: silence and ambient give zero events (Validates: R4.2, R4.7, R4.9)', () => {
  const profile = (() => {
    const r = calibrate(rainTake([5, 5, 5]));
    if (!r.ok) throw new Error('fixture: the rain take must calibrate (see the teaching tests)');
    return r.draft.profile;
  })();

  function candidatesFor(pcm: Float32Array): CommandCandidate[] {
    const tracker = createBurstTracker(profile, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const out: CommandCandidate[] = [];
    for (const f of frameWholeSignal(pcm)) {
      const burstFrame: BurstFrame = {
        ...f,
        gateOpen: false,
        floorDb: null,
        classification: f.mfcc.every(Number.isFinite) ? classify(profile.model, f.mfcc) : null,
      };
      const c = tracker.push(burstFrame, DEFAULT_BURST_PARAMS.preSilenceMs);
      if (c) out.push(c);
    }
    return out;
  }

  it('10 s of digital silence emits no candidate at all (R4.7, R4.9)', () => {
    expect(candidatesFor(new Float32Array(10 * SR))).toHaveLength(0);
  });

  it('10 s of the room ambient (the same rain, no speech) emits no accepted command (R4.9)', () => {
    const out = candidatesFor(rain(10, 99));
    expect(out.filter((c) => c.ok)).toHaveLength(0);
  });

  it('10 s of ambient at the rain floor with no surges emits no candidate at all', () => {
    const x = new Float32Array(10 * SR);
    const rand = mulberry32(5);
    for (let i = 0; i < x.length; i++) x[i] = SIGMA_CALM * (rand() * 2 - 1);
    expect(candidatesFor(x)).toHaveLength(0);
  });

  it('negative control: the same pipeline does accept the vowels of the rain take', () => {
    const out = candidatesFor(rainTake([5, 5, 5], 11).pcm);
    expect(out.filter((c) => c.ok).length).toBeGreaterThanOrEqual(10);
  });
});
