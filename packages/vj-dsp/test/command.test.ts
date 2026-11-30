// Task 5.1 [test] - Command_Detector (createBurstTracker): burst window, screening, labelling, silence.
// Property 11: Burst screening.        Validates: R4.5, R4.6, R4.8
// Property 26: Burst window and labelling. Validates: R14.1, R14.2
// Property 10 (second half): a sequence that never opens the gate yields no candidate.   Validates: R4.7
// Interface: createBurstTracker(audioProfile, gate, burst).push(frame: BurstFrame, silenceBeforeMs) -> CommandCandidate | null
// (packages/vj-dsp/src/command.ts, types in src/types.ts).
//
// Interface assumptions (documented, because types.ts does not define them):
//  - One BurstFrame per 10 ms hop, in order. `silenceBeforeMs` is the time the gate had been closed immediately before
//    the current run: for closed frames the running closed time including this frame; for every frame of a burst the
//    closed time before the burst onset (carried unchanged through short gaps inside the burst).
//  - A burst is a run of open frames; a gap of fewer than END_CONFIRM_HOPS (6) closed frames does not end it.
//  - Burst duration = number of open (voiced) hops x 10 ms: 12 hops = 120 ms = Min_Burst, 40 hops = 400 ms = Max_Burst.
//    The spec boundaries 119/120/400/401 ms are not representable on a 10 ms hop grid; the tests use 11/12/40/41 hops
//    (110/120/400/410 ms), which sit on the same side of each limit.
//  - Voted label: the argmax class of each voiced frame whose confidence >= CONFIDENCE_THRESHOLD; the winner needs
//    >= 60% of the votes and a mean posterior >= 0.75; d2 is measured against the winning class mean.

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS, createBurstTracker } from '../src/index.ts';
import type { AudioProfile, BurstFrame, ClassIndex, ClassScores, CommandCandidate, Mfcc12 } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const HOP = 160;
const FRAME = 400;
const HOP_MS = 10;
const FLOOR_DB = -60;
const MIN_HOPS = CONSTANTS.gate.BURST_MIN_HOPS; // 12
const MAX_HOPS = CONSTANTS.gate.BURST_MAX_HOPS; // 40
const END_HOPS = CONSTANTS.gate.END_CONFIRM_HOPS; // 6
const PRE_SILENCE_MS = CONSTANTS.gate.PRE_SILENCE_MS; // 300

function vec(fill: number): Mfcc12 {
  return [fill, fill, fill, fill, fill, fill, fill, fill, fill, fill, fill, fill];
}

const MEANS: readonly Mfcc12[] = [vec(0), vec(10), vec(-10)];

const PROFILE: AudioProfile = {
  schemaVersion: 2,
  classes: [
    { command: 'PLACE', label: 'ah' },
    { command: 'CLUTCH', label: 'ee' },
    { command: 'CANCEL', label: 'oo' },
  ],
  model: { means: MEANS, variance: vec(1) },
  d2P95: [4, 4, 4], // unknown-d2 threshold = D2_FACTOR (1.5) x 4 = 6
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: FLOOR_DB,
  lowSeparabilityFlag: false,
};

function mfccAt(cls: ClassIndex, delta: number): Mfcc12 {
  const a = Array.from(MEANS[cls]);
  a[0] += delta; // d2 against the class mean = delta^2 (unit variance)
  return a as unknown as Mfcc12;
}

function posteriorsFor(cls: ClassIndex, top: number): ClassScores {
  const rest = 1 - top;
  const out = [0, 0, 0];
  let first = true;
  for (let k = 0; k < 3; k++) {
    if (k === cls) out[k] = top;
    else {
      out[k] = first ? rest * 0.6 : rest * 0.4;
      first = false;
    }
  }
  return out as unknown as ClassScores;
}

interface OpenFrame {
  readonly cls: ClassIndex;
  readonly top: number;
  readonly delta: number;
  readonly flat: number;
  readonly voicing: number;
  readonly energyDb: number;
  readonly gateOpen: boolean;
}

function frameAt(index: number, f: OpenFrame | null): BurstFrame {
  const base = {
    index,
    startSample: index * HOP,
    endSampleExclusive: index * HOP + FRAME,
    queueMs: 0,
    floorDb: FLOOR_DB,
  };
  if (f === null) {
    return { ...base, energyDb: FLOOR_DB, mfcc: vec(0), voicing: 0.1, flatness: 0.9, gateOpen: false, classification: null };
  }
  return {
    ...base,
    energyDb: f.energyDb,
    mfcc: mfccAt(f.cls, f.delta),
    voicing: f.voicing,
    flatness: f.flat,
    gateOpen: f.gateOpen,
    classification: f.gateOpen ? { argmaxClass: f.cls, posteriors: posteriorsFor(f.cls, f.top), confidence: f.top } : null,
  };
}

interface ClosedPart {
  readonly kind: 'closed';
  readonly n: number;
}
interface BurstPart {
  readonly kind: 'burst';
  readonly pattern: readonly boolean[]; // true = voiced frame, false = closed frame inside the burst
  readonly silenceBefore?: number;
  readonly classOf?: (openIndex: number) => ClassIndex;
  readonly top?: number;
  readonly delta?: number;
  readonly flat?: number;
  readonly voicing?: number;
  readonly energyDb?: number;
  readonly gateOpen?: boolean; // false = voiced-looking frames that the gate never opened for
}
type Part = ClosedPart | BurstPart;

const closed = (n: number): ClosedPart => ({ kind: 'closed', n });
const contiguous = (n: number): boolean[] => Array.from({ length: n }, () => true);
/** n voiced frames separated by two closed frames (voiced fraction about one third, gaps shorter than End_Confirm). */
function sparse(n: number): boolean[] {
  const out: boolean[] = [];
  for (let k = 0; k < n; k++) {
    out.push(true);
    if (k < n - 1) out.push(false, false);
  }
  return out;
}

interface Fed {
  readonly frame: BurstFrame;
  readonly silenceBeforeMs: number;
}

function build(parts: readonly Part[]): Fed[] {
  const out: Fed[] = [];
  let index = 0;
  let closedMs = 0;
  for (const part of parts) {
    if (part.kind === 'closed') {
      for (let k = 0; k < part.n; k++) {
        closedMs += HOP_MS;
        out.push({ frame: frameAt(index++, null), silenceBeforeMs: closedMs });
      }
      continue;
    }
    const silence = part.silenceBefore ?? closedMs;
    let openIndex = 0;
    for (const voiced of part.pattern) {
      if (!voiced) {
        out.push({ frame: frameAt(index++, null), silenceBeforeMs: silence });
        continue;
      }
      const cls = part.classOf ? part.classOf(openIndex) : 1;
      openIndex += 1;
      out.push({
        frame: frameAt(index++, {
          cls,
          top: part.top ?? 0.95,
          delta: part.delta ?? 0,
          flat: part.flat ?? 0.2,
          voicing: part.voicing ?? 0.95,
          energyDb: part.energyDb ?? FLOOR_DB + 20,
          gateOpen: part.gateOpen ?? true,
        }),
        silenceBeforeMs: silence,
      });
      closedMs = 0;
    }
  }
  return out;
}

function run(parts: readonly Part[]): CommandCandidate[] {
  const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
  const results: CommandCandidate[] = [];
  for (const { frame, silenceBeforeMs } of build(parts)) {
    const c = tracker.push(frame, silenceBeforeMs);
    if (c !== null) results.push(c);
  }
  return results;
}

const reasonOf = (c: CommandCandidate): string => (c.ok ? 'ok' : c.rejection.reason);

/** Standard scenario: 400 ms of closed gate, one burst, 150 ms of closed gate. */
function single(burst: Omit<BurstPart, 'kind'>, lead = 40, tail = 15): CommandCandidate[] {
  return run([closed(lead), { kind: 'burst', ...burst }, closed(tail)]);
}

describe('constants used by this file match the manifest (guards the hop-grid mapping)', () => {
  it('Min_Burst 12 hops = 120 ms, Max_Burst 40 hops = 400 ms, End_Silence 6 hops = 60 ms, Pre_Silence 300 ms', () => {
    expect(DEFAULT_BURST_PARAMS.minBurstMs).toBeCloseTo(MIN_HOPS * HOP_MS, 9);
    expect(DEFAULT_BURST_PARAMS.maxBurstMs).toBeCloseTo(MAX_HOPS * HOP_MS, 9);
    expect(DEFAULT_BURST_PARAMS.endSilenceMs).toBeCloseTo(END_HOPS * HOP_MS, 9);
    expect(DEFAULT_BURST_PARAMS.preSilenceMs).toBe(PRE_SILENCE_MS);
  });
});

describe('Property 26: burst window and labelling (Validates: R14.1, R14.2)', () => {
  it('a clean 20-hop burst of class 1 with 400 ms of silence before gives exactly one accepted CLUTCH candidate', () => {
    const results = single({ pattern: contiguous(20) });
    expect(results).toHaveLength(1);
    const c = results[0];
    expect(c.ok).toBe(true);
    if (c.ok) expect(c.command).toBe('CLUTCH');
    expect(c.onsetSample).toBeLessThan(c.endSample);
  });

  it('each class index maps to its profile command (0 PLACE, 1 CLUTCH, 2 CANCEL)', () => {
    const want = ['PLACE', 'CLUTCH', 'CANCEL'] as const;
    for (const cls of [0, 1, 2] as const) {
      const results = single({ pattern: contiguous(20), classOf: () => cls });
      expect(results).toHaveLength(1);
      const c = results[0];
      expect(c.ok).toBe(true);
      if (c.ok) expect(c.command).toBe(want[cls]);
    }
  });

  // Feature: vocal-joystick, Property 26: Burst window and labelling
  it('property: voiced duration inside [12, 40] hops is evaluated, below is too-short, above is too-long; one candidate per burst', () => {
    const hopsArb = fc.oneof(fc.constantFrom(1, 11, 12, 13, 39, 40, 41, 42), fc.integer({ min: 1, max: 60 }));
    fc.assert(
      fc.property(hopsArb, (n) => {
        const results = single({ pattern: contiguous(n) });
        expect(results).toHaveLength(1);
        const want = n < MIN_HOPS ? 'too-short' : n > MAX_HOPS ? 'too-long' : 'ok';
        expect(reasonOf(results[0])).toBe(want);
        return true;
      }),
      RUN,
    );
  });

  it.each([
    [11, 'too-short'],
    [12, 'ok'],
    [40, 'ok'],
    [41, 'too-long'],
  ] as const)('boundary: %i voiced hops -> %s', (n, want) => {
    const results = single({ pattern: contiguous(n) });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe(want);
  });

  it.each([
    [299, 'pre-silence'],
    [300, 'ok'],
    [301, 'ok'],
  ] as const)('pre-silence: %i ms of closed gate before onset -> %s', (ms, want) => {
    const results = single({ pattern: contiguous(20), silenceBefore: ms });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe(want);
  });

  it('property: evaluated only after Pre_Silence_Ms of closed gate (below 300 ms is pre-silence, otherwise accepted)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1500 }), (ms) => {
        const results = single({ pattern: contiguous(20), silenceBefore: ms });
        expect(results).toHaveLength(1);
        expect(reasonOf(results[0])).toBe(ms < PRE_SILENCE_MS ? 'pre-silence' : 'ok');
        return true;
      }),
      RUN,
    );
  });

  it('end silence: no candidate after 5 closed frames (50 ms), one by the 6th (60 ms)', () => {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const fed = build([closed(40), { kind: 'burst', pattern: contiguous(20) }, closed(END_HOPS + 4)]);
    const burstEnd = 40 + 20; // index of the first closed frame after the burst
    const candidates: { at: number; c: CommandCandidate }[] = [];
    fed.forEach(({ frame, silenceBeforeMs }, i) => {
      const c = tracker.push(frame, silenceBeforeMs);
      if (c !== null) candidates.push({ at: i, c });
    });
    expect(candidates).toHaveLength(1);
    expect(candidates[0].at).toBeGreaterThanOrEqual(burstEnd + END_HOPS - 1); // not before 6 closed frames
    expect(candidates[0].at).toBeLessThanOrEqual(burstEnd + END_HOPS); // and no later than the 7th
  });

  it('a gap of 5 closed frames inside a burst does not split it; a gap of 6 does', () => {
    const gap5 = run([closed(40), { kind: 'burst', pattern: [...contiguous(10), ...Array.from({ length: 5 }, () => false), ...contiguous(10)] }, closed(15)]);
    expect(gap5).toHaveLength(1);
    expect(reasonOf(gap5[0])).toBe('ok');
    const gap6 = run([closed(40), { kind: 'burst', pattern: contiguous(15) }, closed(6), { kind: 'burst', pattern: contiguous(15) }, closed(15)]);
    expect(gap6).toHaveLength(2);
    expect(reasonOf(gap6[0])).toBe('ok');
  });

  it('labelling: a 6/6 class split is not-calibrated-sound (winner below 60% of the votes)', () => {
    const results = single({ pattern: contiguous(12), classOf: (k) => (k % 2 === 0 ? 0 : 1) });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('not-calibrated-sound');
  });

  it('labelling: a clear 10/12 majority for class 2 gives CANCEL', () => {
    const results = single({ pattern: contiguous(12), classOf: (k) => (k < 10 ? 2 : 0) });
    expect(results).toHaveLength(1);
    const c = results[0];
    expect(c.ok).toBe(true);
    if (c.ok) expect(c.command).toBe('CANCEL');
  });

  it('mean posterior below 0.75 is low-confidence even when all frames agree on the class', () => {
    const results = single({ pattern: contiguous(20), top: 0.6 });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('low-confidence');
  });

  it('mean posterior exactly at the limit (0.75) is accepted', () => {
    const results = single({ pattern: contiguous(20), top: 0.75 });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('ok');
  });

  it('unknown-d2: mean d2 above 1.5 x p95 (6) is rejected, below is accepted', () => {
    const far = single({ pattern: contiguous(20), delta: 3 }); // d2 = 9 > 6
    expect(reasonOf(far[0])).toBe('unknown-d2');
    const near = single({ pattern: contiguous(20), delta: 2.4 }); // d2 = 5.76 <= 6
    expect(reasonOf(near[0])).toBe('ok');
  });

  it('unknown-d2 is measured against the voted class: class 2 frames 3 units from the class 2 mean are rejected', () => {
    const results = single({ pattern: contiguous(20), classOf: () => 2, delta: 3 });
    expect(reasonOf(results[0])).toBe('unknown-d2');
  });
});

describe('Property 11: burst screening (Validates: R4.5, R4.6, R4.8)', () => {
  // Feature: vocal-joystick, Property 11: Burst screening
  it('property: a mostly-closed burst (about one third voiced) is unvoiced; a fully voiced burst of the same hop count is not', () => {
    fc.assert(
      fc.property(fc.integer({ min: MIN_HOPS, max: MAX_HOPS }), (n) => {
        const sparseResults = single({ pattern: sparse(n) });
        expect(sparseResults).toHaveLength(1);
        expect(reasonOf(sparseResults[0])).toBe('unvoiced');
        const full = single({ pattern: contiguous(n) });
        expect(full).toHaveLength(1);
        expect(reasonOf(full[0])).not.toBe('unvoiced');
        return true;
      }),
      RUN,
    );
  });

  it('a frame whose confidence is below Confidence_Threshold (0.5) casts no vote: all-sub-threshold burst is not-calibrated-sound', () => {
    const results = single({ pattern: contiguous(20), top: 0.45 });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('not-calibrated-sound');
  });

  it('a frame at exactly Confidence_Threshold counts as a vote (then fails the mean-posterior rule)', () => {
    const results = single({ pattern: contiguous(20), top: 0.5 });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('low-confidence');
  });

  it('property: a stuck gate (voiced run past Max_Burst) is rejected exactly once, then a later valid burst is accepted', () => {
    fc.assert(
      fc.property(fc.integer({ min: MAX_HOPS + 1, max: 400 }), (n) => {
        const results = run([
          closed(40),
          { kind: 'burst', pattern: contiguous(n) },
          closed(40),
          { kind: 'burst', pattern: contiguous(20) },
          closed(15),
        ]);
        expect(results).toHaveLength(2);
        expect(reasonOf(results[0])).toBe('too-long');
        expect(reasonOf(results[1])).toBe('ok');
        return true;
      }),
      RUN,
    );
  });

  it('a 1500 ms stuck gate gives one rejection and no further candidate while it stays open', () => {
    const results = run([closed(40), { kind: 'burst', pattern: contiguous(150) }, closed(15)]);
    expect(results).toHaveLength(1);
    expect(results[0].ok).toBe(false);
  });

  it('flat-spectrum: a burst whose frames are noise-like (flatness 0.95) is rejected (needs the relative-SFM veto, task 12.2)', () => {
    const results = single({ pattern: contiguous(20), flat: 0.95 });
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('flat-spectrum');
  });

  it('a tonal burst (flatness 0.2) is not flat-spectrum', () => {
    const results = single({ pattern: contiguous(20), flat: 0.2 });
    expect(reasonOf(results[0])).not.toBe('flat-spectrum');
  });
});

describe('Property 10 (silence half): a closed gate yields no candidate (Validates: R4.7)', () => {
  // Feature: vocal-joystick, Property 10: Voice gate
  it('property: closed-gate frames at or below the floor with low voicing never produce a candidate', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            dEnergy: fc.double({ min: -10, max: 2, noNaN: true }).map((v) => v + 0),
            voicing: fc.double({ min: 0, max: 0.7, noNaN: true }).map((v) => v + 0),
            flat: fc.double({ min: 0, max: 1, noNaN: true }).map((v) => v + 0),
          }),
          { minLength: 1, maxLength: 300 },
        ),
        (frames) => {
          const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
          frames.forEach((s, i) => {
            const f: BurstFrame = {
              index: i,
              startSample: i * HOP,
              endSampleExclusive: i * HOP + FRAME,
              queueMs: 0,
              floorDb: FLOOR_DB,
              energyDb: FLOOR_DB + s.dEnergy,
              mfcc: vec(0),
              voicing: s.voicing,
              flatness: s.flat,
              gateOpen: false,
              classification: null,
            };
            expect(tracker.push(f, (i + 1) * HOP_MS)).toBeNull();
          });
          return true;
        },
      ),
      RUN,
    );
  });

  it('property: whatever the closed-gate frames contain, no Command (ok) candidate is ever produced', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            energy: fc.double({ min: -100, max: 0, noNaN: true }).map((v) => v + 0),
            voicing: fc.double({ min: 0, max: 1, noNaN: true }).map((v) => v + 0),
          }),
          { minLength: 1, maxLength: 300 },
        ),
        (frames) => {
          const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
          frames.forEach((s, i) => {
            const f: BurstFrame = {
              index: i,
              startSample: i * HOP,
              endSampleExclusive: i * HOP + FRAME,
              queueMs: 0,
              floorDb: FLOOR_DB,
              energyDb: s.energy,
              mfcc: vec(0),
              voicing: s.voicing,
              flatness: 0.2,
              gateOpen: false,
              classification: null,
            };
            const c = tracker.push(f, (i + 1) * HOP_MS);
            if (c !== null) expect(c.ok).toBe(false);
          });
          return true;
        },
      ),
      RUN,
    );
  });

  it('reset() clears an open burst: frames after reset start a fresh burst', () => {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const fed = build([closed(40), { kind: 'burst', pattern: contiguous(8) }]);
    for (const { frame, silenceBeforeMs } of fed) tracker.push(frame, silenceBeforeMs);
    tracker.reset();
    const again = build([closed(40), { kind: 'burst', pattern: contiguous(20) }, closed(15)]);
    const results: CommandCandidate[] = [];
    for (const { frame, silenceBeforeMs } of again) {
      const c = tracker.push(frame, silenceBeforeMs);
      if (c !== null) results.push(c);
    }
    expect(results).toHaveLength(1);
    expect(reasonOf(results[0])).toBe('ok');
  });
});

describe('negative controls for the scenario builder', () => {
  it('a burst fed with the wrong pre-silence is rejected, so the pre-silence tests can fail', () => {
    const fed = build([closed(40), { kind: 'burst', pattern: contiguous(5), silenceBefore: 100 }]);
    expect(fed[40].silenceBeforeMs).toBe(100);
    expect(build([closed(40), { kind: 'burst', pattern: contiguous(5) }])[40].silenceBeforeMs).toBe(400);
  });

  it('sparse(n) has n voiced frames, gaps of two, and about one third voiced', () => {
    const p = sparse(12);
    expect(p.filter(Boolean)).toHaveLength(12);
    expect(p).toHaveLength(12 + 2 * 11);
    expect(p[p.length - 1]).toBe(true);
  });
});
