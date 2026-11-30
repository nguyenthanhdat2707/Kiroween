// Task 5.1 [test] - Rejection reasons: closed set, reachability, precedence.
// Property 26 (rejection order part): first failing check in REJECTION_ORDER wins.   Validates: R14.1, R14.2, R14.10
// Property 11 (screening reasons): unvoiced, flat-spectrum, too-long.                 Validates: R4.5, R4.6
// Interface: createBurstTracker(...).push(frame, silenceBeforeMs) and REJECTION_ORDER (packages/vj-dsp/src).
// DSP-reachable reasons: low-energy, locked-out, pre-silence, too-long, too-short, unvoiced, flat-spectrum,
// not-calibrated-sound, low-confidence, unknown-d2. mode-changed, face-invalid and no-mouth come from the Fusion and the
// session (tasks 5.3 and 7.x); here they are only checked to be in the closed set and never produced by the DSP tracker.
// Interface assumptions are the same as in command.test.ts (one frame per 10 ms hop; silenceBeforeMs = closed time
// before the run; duration = voiced hops x 10 ms; hop-grid boundaries 11/12/40/41 stand for 110/120/400/410 ms).

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS, REJECTION_ORDER, createBurstTracker } from '../src/index.ts';
import type { AudioProfile, BurstFrame, ClassIndex, ClassScores, CommandCandidate, Mfcc12, RejectionReason } from '../src/index.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const HOP = 160;
const FRAME = 400;
const HOP_MS = 10;
const FLOOR_DB = -60;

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
  d2P95: [4, 4, 4],
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: FLOOR_DB,
  lowSeparabilityFlag: false,
};

function mfccAt(cls: ClassIndex, delta: number): Mfcc12 {
  const a = Array.from(MEANS[cls]);
  a[0] += delta;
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

interface VoicedSpec {
  readonly cls: ClassIndex;
  readonly top: number;
  readonly delta: number;
  readonly flat: number;
  readonly voicing: number;
  readonly energyDb: number;
  readonly gateOpen: boolean;
}

function frameAt(index: number, f: VoicedSpec | null): BurstFrame {
  const base = { index, startSample: index * HOP, endSampleExclusive: index * HOP + FRAME, queueMs: 0, floorDb: FLOOR_DB };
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

type Part =
  | { readonly kind: 'closed'; readonly n: number }
  | {
      readonly kind: 'burst';
      readonly pattern: readonly boolean[];
      readonly silenceBefore?: number;
      readonly classOf?: (openIndex: number) => ClassIndex;
      readonly top?: number;
      readonly delta?: number;
      readonly flat?: number;
      readonly voicing?: number;
      readonly energyDb?: number;
      readonly gateOpen?: boolean;
    };
type BurstPart = Extract<Part, { kind: 'burst' }>;

const closed = (n: number): Part => ({ kind: 'closed', n });
const contiguous = (n: number): boolean[] => Array.from({ length: n }, () => true);
function sparse(n: number): boolean[] {
  const out: boolean[] = [];
  for (let k = 0; k < n; k++) {
    out.push(true);
    if (k < n - 1) out.push(false, false);
  }
  return out;
}

function run(parts: readonly Part[]): CommandCandidate[] {
  const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
  const results: CommandCandidate[] = [];
  let index = 0;
  let closedMs = 0;
  const push = (f: BurstFrame, silence: number): void => {
    const c = tracker.push(f, silence);
    if (c !== null) results.push(c);
  };
  for (const part of parts) {
    if (part.kind === 'closed') {
      for (let k = 0; k < part.n; k++) {
        closedMs += HOP_MS;
        push(frameAt(index++, null), closedMs);
      }
      continue;
    }
    const silence = part.silenceBefore ?? closedMs;
    let openIndex = 0;
    for (const voiced of part.pattern) {
      if (!voiced) {
        push(frameAt(index++, null), silence);
        continue;
      }
      const cls = part.classOf ? part.classOf(openIndex) : 1;
      openIndex += 1;
      push(
        frameAt(index++, {
          cls,
          top: part.top ?? 0.95,
          delta: part.delta ?? 0,
          flat: part.flat ?? 0.2,
          voicing: part.voicing ?? 0.95,
          energyDb: part.energyDb ?? FLOOR_DB + 20,
          gateOpen: part.gateOpen ?? true,
        }),
        silence,
      );
      closedMs = 0;
    }
  }
  return results;
}

const reasonOf = (c: CommandCandidate): string => (c.ok ? 'ok' : c.rejection.reason);
const burst = (b: Omit<BurstPart, 'kind'>): Part => ({ kind: 'burst', ...b });
const single = (b: Omit<BurstPart, 'kind'>): CommandCandidate[] => run([closed(40), burst(b), closed(15)]);

const DSP_REASONS: readonly RejectionReason[] = [
  'low-energy', 'locked-out', 'pre-silence', 'too-long', 'too-short', 'unvoiced', 'flat-spectrum',
  'not-calibrated-sound', 'low-confidence', 'unknown-d2',
];
const OUTSIDE_DSP: readonly RejectionReason[] = ['mode-changed', 'face-invalid', 'no-mouth'];

describe('closed set and order (Validates: R14.10)', () => {
  it('REJECTION_ORDER is the documented order, without duplicates', () => {
    expect(Array.from(REJECTION_ORDER)).toEqual([
      'low-energy', 'mode-changed', 'locked-out', 'pre-silence', 'too-long', 'too-short', 'unvoiced',
      'flat-spectrum', 'not-calibrated-sound', 'low-confidence', 'unknown-d2', 'face-invalid', 'no-mouth',
    ]);
    expect(new Set(REJECTION_ORDER).size).toBe(REJECTION_ORDER.length);
  });

  it('the DSP-reachable and the Fusion/session reasons partition the closed set', () => {
    const all = [...DSP_REASONS, ...OUTSIDE_DSP].sort();
    expect(all).toEqual(Array.from(REJECTION_ORDER).sort());
  });
});

describe('every DSP-reachable RejectionReason is reachable (Validates: R14.10, R4.5, R4.6, R14.1, R14.2)', () => {
  const scenarios: readonly (readonly [RejectionReason, () => CommandCandidate | undefined])[] = [
    // a voiced run of 15 hops that the gate never opened for, energy 6 dB over the floor (between hold 5 and open 8)
    ['low-energy', () => single({ pattern: contiguous(15), gateOpen: false, voicing: 0.9, energyDb: FLOOR_DB + 6 })[0]],
    // second burst starts 100 ms after the first command: inside the 400 ms lockout (and short of Pre_Silence)
    ['locked-out', () => run([closed(40), burst({ pattern: contiguous(20) }), closed(10), burst({ pattern: contiguous(20) }), closed(15)])[1]],
    ['pre-silence', () => single({ pattern: contiguous(20), silenceBefore: 299 })[0]],
    ['too-long', () => single({ pattern: contiguous(41) })[0]],
    ['too-short', () => single({ pattern: contiguous(11) })[0]],
    ['unvoiced', () => single({ pattern: sparse(20) })[0]],
    ['flat-spectrum', () => single({ pattern: contiguous(20), flat: 0.95 })[0]],
    ['not-calibrated-sound', () => single({ pattern: contiguous(12), classOf: (k) => (k % 2 === 0 ? 0 : 1) })[0]],
    ['low-confidence', () => single({ pattern: contiguous(20), top: 0.6 })[0]],
    ['unknown-d2', () => single({ pattern: contiguous(20), delta: 3 })[0]],
  ];

  it.each(scenarios.map(([reason, make]) => [reason, make] as const))('%s is produced by a burst built to fail exactly that check', (reason, make) => {
    const c = make();
    expect(c).toBeDefined();
    expect(c?.ok).toBe(false);
    if (c !== undefined && !c.ok) expect(c.rejection.reason).toBe(reason);
  });

  it('the control burst built from the same parts with no defect is accepted', () => {
    const results = single({ pattern: contiguous(20) });
    expect(results).toHaveLength(1);
    expect(results[0].ok).toBe(true);
  });

  it('after an accepted command a second burst 800 ms later is accepted (the lockout scenario is not a false positive)', () => {
    const results = run([closed(40), burst({ pattern: contiguous(20) }), closed(80), burst({ pattern: contiguous(20) }), closed(15)]);
    expect(results.map(reasonOf)).toEqual(['ok', 'ok']);
  });

  it('the scenario table covers every DSP-reachable reason', () => {
    expect(scenarios.map(([r]) => r).sort()).toEqual(DSP_REASONS.slice().sort());
  });
});

describe('precedence: the first failing check in REJECTION_ORDER wins (Validates: R14.10)', () => {
  it('locked-out beats pre-silence and too-short on the same candidate', () => {
    const results = run([closed(40), burst({ pattern: contiguous(20) }), closed(10), burst({ pattern: contiguous(5) }), closed(15)]);
    expect(results.map(reasonOf)).toEqual(['ok', 'locked-out']);
  });

  it('pre-silence beats too-short; too-short beats unvoiced; unvoiced beats not-calibrated-sound', () => {
    expect(reasonOf(single({ pattern: contiguous(5), silenceBefore: 100 })[0])).toBe('pre-silence');
    expect(reasonOf(single({ pattern: sparse(8) })[0])).toBe('too-short');
    expect(reasonOf(single({ pattern: sparse(20), classOf: (k) => (k % 2 === 0 ? 0 : 1) })[0])).toBe('unvoiced');
  });

  it('too-long beats unknown-d2; not-calibrated-sound beats low-confidence; low-confidence beats unknown-d2', () => {
    expect(reasonOf(single({ pattern: contiguous(45), delta: 3 })[0])).toBe('too-long');
    expect(reasonOf(single({ pattern: contiguous(12), classOf: (k) => (k % 2 === 0 ? 0 : 1), top: 0.6 })[0])).toBe('not-calibrated-sound');
    expect(reasonOf(single({ pattern: contiguous(20), top: 0.6, delta: 3 })[0])).toBe('low-confidence');
  });

  // Feature: vocal-joystick, Property 26: Burst window and labelling
  it('property: for any combination of defects the reason is the first realised defect in REJECTION_ORDER', () => {
    const defects = fc.record({
      pre: fc.boolean(),
      len: fc.constantFrom('ok', 'short', 'long'),
      unv: fc.boolean(),
      mixed: fc.boolean(),
      lowConf: fc.boolean(),
      farD2: fc.boolean(),
    });
    fc.assert(
      fc.property(defects, (d) => {
        const n = d.len === 'ok' ? 20 : d.len === 'short' ? 8 : 45;
        const results = single({
          pattern: d.unv ? sparse(n) : contiguous(n),
          silenceBefore: d.pre ? 100 : undefined,
          classOf: d.mixed ? (k) => (k % 2 === 0 ? 0 : 1) : () => 1,
          top: d.lowConf ? 0.6 : 0.95,
          delta: d.farD2 ? 3 : 0,
        });
        expect(results).toHaveLength(1);
        const realised = new Set<string>();
        if (d.pre) realised.add('pre-silence');
        if (d.len === 'short') realised.add('too-short');
        if (d.len === 'long') realised.add('too-long');
        if (d.unv) realised.add('unvoiced');
        if (d.mixed) realised.add('not-calibrated-sound');
        if (d.lowConf) realised.add('low-confidence');
        if (d.farD2) realised.add('unknown-d2');
        const first = REJECTION_ORDER.find((r) => realised.has(r));
        expect(reasonOf(results[0])).toBe(first ?? 'ok');
        return true;
      }),
      RUN,
    );
  });

  // Negative control: a detector that reports the LAST failing check would pick a different reason here.
  it('negative control: the expected reason differs from the last-failing-check reason for a two-defect burst', () => {
    const realised = new Set<string>(['pre-silence', 'unknown-d2']);
    const first = REJECTION_ORDER.find((r) => realised.has(r));
    const last = [...REJECTION_ORDER].reverse().find((r) => realised.has(r));
    expect(first).toBe('pre-silence');
    expect(last).toBe('unknown-d2');
    expect(first).not.toBe(last);
  });
});

describe('one reason per rejection, one candidate per burst (Validates: R14.10)', () => {
  it('property: any burst gives exactly one candidate; a rejection carries one DSP-reachable reason and no foreign reason', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 60 }),
        fc.integer({ min: 0, max: 600 }),
        fc.boolean(),
        fc.double({ min: 0.4, max: 1, noNaN: true }).map((v) => v + 0),
        (n, pre, sparsePattern, top) => {
          const results = single({ pattern: sparsePattern ? sparse(n) : contiguous(n), silenceBefore: pre, top });
          expect(results).toHaveLength(1);
          const c = results[0];
          if (!c.ok) {
            expect(DSP_REASONS).toContain(c.rejection.reason);
            expect(OUTSIDE_DSP).not.toContain(c.rejection.reason);
          }
          return true;
        },
      ),
      RUN,
    );
  });
});
