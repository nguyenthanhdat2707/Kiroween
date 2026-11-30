// Task 5.2 [test] - Capture tracker, calibration from a signal, calibration duration.
// Property 5: Capture tracker closes on bursts.  Validates: R1.5, R1.7
// Examples: 29000 ms <= 30 s (R1.6); a failing class gives no Profile (R1.7, tasks 3.3); noisy-room Silence_Level
//           (R1.15); trained profile content (R1.8, R1.9); separability warning reaches the draft (R2.1, R2.4).
// Interface: createCaptureTracker(gate, burst, floorDb).push(frame) -> {state, accepted}, voicedMfccs();
//            calibrateFromSignal(pcm, track, labels, gate, burst, sepThreshold); finalizeProfile; calibrationMaxDurationMs
//            (packages/vj-dsp/src/calibration.ts). Frame and label-track types in src/types.ts.
//
// Interface assumptions (documented, types.ts does not define them):
//  - CaptureTracker takes one BurstFrame per 10 ms hop; its clock starts at the first pushed frame; a burst is accepted
//    when it passes the R14.1 checks except the class label (12..40 voiced hops, voiced fraction, 300 ms of closed
//    gate before it); it is counted when its end silence (6 closed hops) is confirmed; frames at or after
//    CAPTURE_TIMEOUT_MS (7000 ms) after the first frame, and frames after TEACH_BURSTS accepted bursts, change nothing.
//  - calibrateFromSignal maps LabelTrack segment labels PLACE/CLUTCH/CANCEL to class indices 0/1/2, uses the
//    'silence' segment for the Silence_Level, and fails with the first class that has fewer than TEACH_BURSTS accepted
//    bursts. A successful result's profile has trainingBurstCounts [5,5,5].

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import {
  CONSTANTS,
  DEFAULT_BURST_PARAMS,
  DEFAULT_GATE_PARAMS,
  calibrateFromSignal,
  calibrationMaxDurationMs,
  createCaptureTracker,
  finalizeProfile,
  pairwiseSeparability,
  separabilityWarnings,
} from '../src/index.ts';
import type { BurstFrame, LabelTrack, Mfcc12 } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const HOP = 160;
const FRAME = 400;
const FLOOR_DB = -60;
const TEACH = CONSTANTS.calibration.TEACH_BURSTS;
const TIMEOUT_MS = CONSTANTS.calibration.CAPTURE_TIMEOUT_MS;

describe('calibration duration (Validates: R1.6)', () => {
  it('2 s silence + 3 x (7 s capture + 2 s rest) = 29000 ms, within 30 s', () => {
    const c = CONSTANTS.calibration;
    expect(c.SILENCE_MS + 3 * (c.CAPTURE_TIMEOUT_MS + c.REST_MS)).toBe(29000);
    expect(calibrationMaxDurationMs()).toBe(29000);
    expect(calibrationMaxDurationMs()).toBeLessThanOrEqual(30000);
  });

  it('negative control: one repeat per class would break the 30 s quick limit but stay under the 60 s repeat limit', () => {
    const c = CONSTANTS.calibration;
    const withOneRepeat = c.SILENCE_MS + 3 * (c.CAPTURE_TIMEOUT_MS + c.REST_MS) + c.CAPTURE_TIMEOUT_MS + c.REST_MS;
    expect(withOneRepeat).toBeGreaterThan(30000);
    expect(withOneRepeat).toBeLessThanOrEqual(c.CALIB_QUICK_MAX_MS);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Property 5: capture tracker
// ---------------------------------------------------------------------------------------------------------------

function mfccOf(tag: number): Mfcc12 {
  return [tag, tag + 0.5, tag, tag, tag, tag, tag, tag, tag, tag, tag, tag];
}

function captureFrame(index: number, voicedTag: number | null): BurstFrame {
  const open = voicedTag !== null;
  return {
    index,
    startSample: index * HOP,
    endSampleExclusive: index * HOP + FRAME,
    queueMs: 0,
    floorDb: FLOOR_DB,
    energyDb: open ? FLOOR_DB + 20 : FLOOR_DB,
    mfcc: open ? mfccOf(voicedTag) : mfccOf(0),
    voicing: open ? 0.95 : 0.1,
    flatness: open ? 0.2 : 0.9,
    gateOpen: open,
    classification: open ? { argmaxClass: 1, posteriors: [0.025, 0.95, 0.025], confidence: 0.95 } : null,
  };
}

interface Timeline {
  readonly frames: BurstFrame[];
  /** tags of the voiced frames of each burst, in order */
  readonly burstTags: number[][];
  /** frame index at which each burst ended (first closed frame after it) */
  readonly burstEnds: number[];
}

/** 40 closed hops, then for each length a burst of that many voiced hops followed by `gap` closed hops. */
function timeline(lengths: readonly number[], gap: number, lead = 40): Timeline {
  const frames: BurstFrame[] = [];
  const burstTags: number[][] = [];
  const burstEnds: number[] = [];
  let tag = 1;
  for (let k = 0; k < lead; k++) frames.push(captureFrame(frames.length, null));
  for (const n of lengths) {
    const tags: number[] = [];
    for (let k = 0; k < n; k++) {
      tags.push(tag);
      frames.push(captureFrame(frames.length, tag++));
    }
    burstTags.push(tags);
    burstEnds.push(frames.length);
    for (let k = 0; k < gap; k++) frames.push(captureFrame(frames.length, null));
  }
  return { frames, burstTags, burstEnds };
}

function runCapture(frames: readonly BurstFrame[]): {
  accepted: number[];
  states: string[];
  voiced: readonly Mfcc12[];
} {
  const tracker = createCaptureTracker(DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, FLOOR_DB);
  const accepted: number[] = [];
  const states: string[] = [];
  for (const f of frames) {
    const r = tracker.push(f);
    accepted.push(r.accepted);
    states.push(r.state);
  }
  return { accepted, states, voiced: tracker.voicedMfccs() };
}

const VALID_MIN = CONSTANTS.gate.BURST_MIN_HOPS;
const VALID_MAX = CONSTANTS.gate.BURST_MAX_HOPS;

describe('Property 5: capture tracker closes on bursts (Validates: R1.5, R1.7)', () => {
  // Feature: vocal-joystick, Property 5: Capture tracker closes on bursts
  it('property: closes at the TEACH_BURSTS-th accepted burst; later frames never change voicedMfccs(); counts only valid bursts', () => {
    fc.assert(
      fc.property(
        fc.array(fc.oneof(fc.constantFrom(1, 11, 12, 20, 40, 41, 45), fc.integer({ min: 1, max: 45 })), { minLength: 1, maxLength: 6 }),
        fc.integer({ min: 35, max: 40 }),
        (lengths, gap) => {
          const t = timeline(lengths, gap);
          const run = runCapture(t.frames);
          const valid = t.burstTags.filter((tags) => tags.length >= VALID_MIN && tags.length <= VALID_MAX);
          const kept = valid.slice(0, TEACH);
          expect(run.accepted[run.accepted.length - 1]).toBe(kept.length);
          expect(run.accepted.every((a, i) => a <= TEACH && (i === 0 || a >= run.accepted[i - 1]))).toBe(true);
          const want = kept.flat().map((tag) => mfccOf(tag));
          expect(run.voiced).toEqual(want);
          return true;
        },
      ),
      RUN,
    );
  });

  it('five accepted bursts close the capture: a sixth valid burst adds nothing and the count stays 5', () => {
    const t = timeline([20, 20, 20, 20, 20, 20], 40);
    const run = runCapture(t.frames);
    expect(run.accepted[run.accepted.length - 1]).toBe(TEACH);
    expect(run.voiced).toEqual(t.burstTags.slice(0, TEACH).flat().map((tag) => mfccOf(tag)));
    // snapshot right after the 5th burst's end must already equal the final value
    const upToFifth = runCapture(t.frames.slice(0, t.burstEnds[4] + 12));
    expect(upToFifth.accepted[upToFifth.accepted.length - 1]).toBe(TEACH);
    expect(upToFifth.voiced).toEqual(run.voiced);
  });

  it('a burst of 11 hops is too-short: state too-short, nothing counted, nothing stored', () => {
    const t = timeline([11], 40);
    const run = runCapture(t.frames);
    expect(run.states).toContain('too-short');
    expect(run.accepted[run.accepted.length - 1]).toBe(0);
    expect(run.voiced).toEqual([]);
  });

  it('a burst of 12 hops is accepted: state accepted, count 1, its 12 voiced frames stored in order', () => {
    const t = timeline([12], 40);
    const run = runCapture(t.frames);
    expect(run.states).toContain('accepted');
    expect(run.accepted[run.accepted.length - 1]).toBe(1);
    expect(run.voiced).toEqual(t.burstTags[0].map((tag) => mfccOf(tag)));
  });

  it('state is open while a burst is running', () => {
    const t = timeline([20], 40);
    const run = runCapture(t.frames);
    const mid = 40 + 10; // inside the burst
    expect(run.states[mid]).toBe('open');
  });

  it('a burst that starts after Capture_Timeout (7000 ms) is ignored and the stored frames are unchanged', () => {
    const early = timeline([20], 40, 40);
    const lateStart = Math.ceil(TIMEOUT_MS / 10) + 60; // frame index beyond 7000 ms plus margin
    const frames = early.frames.slice();
    while (frames.length < lateStart) frames.push(captureFrame(frames.length, null));
    for (let k = 0; k < 20; k++) frames.push(captureFrame(frames.length, 900 + k));
    for (let k = 0; k < 40; k++) frames.push(captureFrame(frames.length, null));
    const run = runCapture(frames);
    expect(run.accepted[run.accepted.length - 1]).toBe(1);
    expect(run.voiced).toEqual(early.burstTags[0].map((tag) => mfccOf(tag)));
  });

  it('a burst that ends well before the timeout (hop 600 of 700) is still counted', () => {
    const frames: BurstFrame[] = [];
    for (let k = 0; k < 580; k++) frames.push(captureFrame(frames.length, null));
    for (let k = 0; k < 15; k++) frames.push(captureFrame(frames.length, 100 + k));
    for (let k = 0; k < 20; k++) frames.push(captureFrame(frames.length, null));
    const run = runCapture(frames);
    expect(run.accepted[run.accepted.length - 1]).toBe(1);
  });

  // Negative control: a tracker that ignores TEACH_BURSTS would accept 6; the model above says 5.
  it('negative control: the model counts min(valid, 5), not valid', () => {
    const t = timeline([20, 20, 20, 20, 20, 20], 40);
    const valid = t.burstTags.filter((tags) => tags.length >= VALID_MIN && tags.length <= VALID_MAX).length;
    expect(valid).toBe(6);
    expect(Math.min(valid, TEACH)).toBe(5);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// calibrateFromSignal on a synthetic 29 s calibration take
// ---------------------------------------------------------------------------------------------------------------

const SR = 16000;
const COMMANDS = ['PLACE', 'CLUTCH', 'CANCEL'] as const;
const LABELS = ['ah', 'ee', 'oo'] as const;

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
  [[730, 100], [1090, 120], [2440, 200]], // ah
  [[270, 60], [2290, 150], [3010, 250]], // ee
  [[300, 70], [870, 100], [2240, 200]], // oo
];

/** Additive vowel-like burst: harmonic series shaped by formant bumps, 15 ms fades, peak below 0.3. */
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
  const norm = 0.3 / harmonics.reduce((s, h) => s + h.a, 0);
  for (let k = 0; k < n && i0 + k < x.length; k++) {
    const env = Math.min(1, k / fade, (n - k) / fade);
    let s = 0;
    for (const h of harmonics) s += h.a * Math.sin((2 * Math.PI * h.f * k) / SR);
    x[i0 + k] += env * norm * s;
  }
}

interface Take {
  readonly pcm: Float32Array;
  readonly track: LabelTrack;
}

/**
 * 2 s silence, then three windows of 7 s + 2 s rest (the wizard timing, 29 s). Window k holds burstsPerClass[k] bursts of
 * 250 ms, 500 ms after the window start and 1400 ms apart. `noiseAmp` is the amplitude of uniform white noise.
 */
function takeWith(burstsPerClass: readonly [number, number, number], noiseAmp: number, vowels: readonly Formants[] = VOWELS): Take {
  const rand = mulberry32(20261129);
  const pcm = new Float32Array(29 * SR);
  for (let i = 0; i < pcm.length; i++) pcm[i] = noiseAmp * (rand() * 2 - 1);
  const segments: { startMs: number; endMs: number; label: LabelTrack['segments'][number]['label'] }[] = [{ startMs: 0, endMs: 2000, label: 'silence' }];
  for (let k = 0; k < 3; k++) {
    const windowStart = 2000 + k * 9000;
    for (let j = 0; j < burstsPerClass[k]; j++) {
      const startMs = windowStart + 500 + j * 1400;
      addVowel(pcm, startMs, 250, vowels[k], rand);
      segments.push({ startMs, endMs: startMs + 250, label: COMMANDS[k] });
    }
  }
  return { pcm, track: { meta: { fixtureId: 'synthetic-cal', source: 'proxy', takeSet: 'calibration', takeId: 'cal-1' }, segments } };
}

const QUIET = 0.001; // uniform +/-0.001: rms about -64.8 dBFS
const NOISY = Math.sqrt(3) * 0.01; // uniform noise with rms 0.01 = -40 dBFS

function calibrate(take: Take) {
  return calibrateFromSignal(take.pcm, take.track, LABELS, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, CONSTANTS.calibration.SEPARABILITY_THRESHOLD);
}

describe('calibrateFromSignal on a synthetic take (Validates: R1.7, R1.8, R1.9, R1.15, R2.1, R2.4)', () => {
  it('five bursts per class give a schema-2 Profile with the three classes, trained parameters and no raw audio', () => {
    const r = calibrate(takeWith([5, 5, 5], QUIET));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const p = r.draft.profile;
    expect(p.schemaVersion).toBe(2);
    expect(p.classes.map((c) => c.label)).toEqual(['ah', 'ee', 'oo']);
    expect(p.classes.map((c) => c.command)).toEqual(['PLACE', 'CLUTCH', 'CANCEL']);
    expect(p.trainingBurstCounts).toEqual([TEACH, TEACH, TEACH]);
    expect(p.model.means).toHaveLength(3);
    for (const m of p.model.means) expect(m).toHaveLength(12);
    for (const v of p.model.variance) expect(v).toBeGreaterThan(0);
    for (const d of p.d2P95) {
      expect(Number.isFinite(d)).toBe(true);
      expect(d).toBeGreaterThan(0);
    }
    expect(JSON.stringify(p).length).toBeLessThan(4096); // parameters only (R1.9)
  });

  it('is deterministic: the same signal and track give an identical result', () => {
    const take = takeWith([5, 5, 5], QUIET);
    expect(calibrate(take)).toEqual(calibrate(take));
  });

  it('distinct vowels give no separability warning; the draft warnings equal separabilityWarnings(pairwiseSeparability(model))', () => {
    const r = calibrate(takeWith([5, 5, 5], QUIET));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const want = separabilityWarnings(pairwiseSeparability(r.draft.profile.model), CONSTANTS.calibration.SEPARABILITY_THRESHOLD);
    expect(r.draft.warnings).toEqual(want);
    expect(r.draft.warnings).toEqual([]);
    expect(r.draft.profile.lowSeparabilityFlag).toBe(false);
  });

  it('two classes taught the same vowel give a warning for that pair, and continuing sets lowSeparabilityFlag (R2.1, R2.4)', () => {
    const r = calibrate(takeWith([5, 5, 5], QUIET, [VOWELS[0], VOWELS[1], VOWELS[1]]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const pair = r.draft.warnings.find((w) => Math.min(w.a, w.b) === 1 && Math.max(w.a, w.b) === 2);
    expect(pair).toBeDefined();
    expect(finalizeProfile(r.draft, true).lowSeparabilityFlag).toBe(true);
  });

  it('quiet room: Silence_Level is the 70th percentile of the silence segment, near -64.8 dBFS, and below the -50 dBFS warning', () => {
    const r = calibrate(takeWith([5, 5, 5], QUIET));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const level = r.draft.profile.silenceLevelDb;
    expect(Math.abs(level - 20 * Math.log10(QUIET / Math.sqrt(3)))).toBeLessThan(2);
    expect(level).toBeLessThanOrEqual(CONSTANTS.gate.NOISE_WARN_DBFS);
  });

  it('noisy room (rain at -40 dBFS): Silence_Level is reported above -50 dBFS so the wizard can warn, and calibration continues (R1.15)', () => {
    const r = calibrate(takeWith([5, 5, 5], NOISY));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const level = r.draft.profile.silenceLevelDb;
    expect(Math.abs(level - -40)).toBeLessThan(2);
    expect(level).toBeGreaterThan(CONSTANTS.gate.NOISE_WARN_DBFS);
  });

  it('a class with only 3 accepted bursts fails with that class, its label and the count; no Profile is produced', () => {
    const r = calibrate(takeWith([5, 5, 3], QUIET));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.classIndex).toBe(2);
    expect(r.label).toBe('oo');
    expect(r.accepted).toBe(3);
    expect('draft' in r).toBe(false);
  });

  it('two failing classes: no Profile, and the first failing class (index 0, 4 bursts) is the one reported', () => {
    const r = calibrate(takeWith([4, 5, 3], QUIET));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.classIndex).toBe(0);
    expect(r.label).toBe('ah');
    expect(r.accepted).toBe(4);
  });

  it('a class with no bursts at all fails with accepted 0', () => {
    const r = calibrate(takeWith([5, 0, 5], QUIET));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.classIndex).toBe(1);
    expect(r.label).toBe('ee');
    expect(r.accepted).toBe(0);
  });

  // Negative control: the generator really produces voiced energy 20+ dB over the quiet floor and the requested counts.
  it('negative control: the synthetic take has the requested burst count and a voiced level far above the noise', () => {
    const take = takeWith([5, 5, 3], QUIET);
    expect(take.track.segments.filter((s) => s.label === 'CANCEL')).toHaveLength(3);
    const seg = take.track.segments.find((s) => s.label === 'PLACE');
    expect(seg).toBeDefined();
    if (!seg) return;
    const i0 = Math.round((seg.startMs * SR) / 1000) + 400;
    let sum = 0;
    for (let i = i0; i < i0 + 1600; i++) sum += take.pcm[i] * take.pcm[i];
    const rmsDb = 10 * Math.log10(sum / 1600);
    expect(rmsDb).toBeGreaterThan(-45);
  });
});
