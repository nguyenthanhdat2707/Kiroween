// Task 14.3 [test] - Voiced-run segmentation of the Command_Detector (task 12.1).
// Property P?-segmentation: a run starts at ONSET_HOPS (2) consecutive strong hops, is kept by energy + YIN hold, ends
// after END_CONFIRM_HOPS (6) hops without hold, is never force-closed (past BURST_MAX_HOPS it is rejected once and
// quarantined until closure), and only held hops feed votes, posteriors and d2.
// Validates: R4.3, R4.4, R4.6, R4.7, R4.8, R14.1, R14.2 (R?-rain-segmentation, kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md,
// "Phân đoạn theo chuỗi có cao độ" and the segmentation pseudo-code around startAtFirstStrongHop).
//
// Interface: createBurstTracker(audioProfile, gate, burst).push(frame: BurstFrame, silenceBeforeMs) -> CommandCandidate | null
// (packages/vj-dsp/src/command.ts). Tests only use this existing public interface.
//
// Assumptions (documented because types.ts leaves them open):
//  - One BurstFrame per 10 ms hop, contiguous `startSample`. Hop kinds: Q quiet; S strong (energy >= floor + 8 dB and
//    open YIN score >= 0.82); H hold-grade (energy >= floor + 5 dB, below the open level, hold YIN score >= 0.72);
//    R rain (energy above the open level, no YIN at all). `gateOpen` is what the hysteretic gate (stepVoiceGate) says,
//    so a Day-1 tracker that reads `gateOpen` and a 12.1 tracker that reads the raw fields see the same stream.
//  - `silenceBeforeMs` follows tests/command.test.ts: running closed time on closed hops, the closed time before the
//    run on every hop of a run (carried through gaps shorter than END_CONFIRM_HOPS).
//  - "Rejected once at hop 41" (tasks.md 14.3) is read from cd/findings.md: the 41st hop counts only when it is a
//    held hop; an exactly 400 ms sound still needs its 60 ms of end confirmation and is NOT too-long.
//  - Tests whose hop pattern needs a hold-grade hop to re-join after a gap use strong hops there, because only the
//    cd text (not the spec) says hold-grade hops re-join; this keeps the tests on the settled behaviour.
//
// The Day-1 tracker (git HEAD before task 12.1) fails the tests marked [12.1] and several unmarked ones (checked by
// running this file against the HEAD sources); with 12.1 in the working tree all of them pass.

import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
// Direct module imports: src/index.ts is being extended by other tasks while this suite is written.
import { CONSTANTS, DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS } from '../src/constants.ts';
import { createBurstTracker } from '../src/command.ts';
import { stepVoiceGate } from '../src/gates.ts';
import type { AudioProfile, BurstFrame, ClassIndex, CommandCandidate, Mfcc12 } from '../src/types.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
const HOP = 160;
const FRAME = 400;
const HOP_MS = 10;
const FLOOR_DB = -60;
const ONSET_HOPS = CONSTANTS.gate.ONSET_HOPS;
const END_HOPS = CONSTANTS.gate.END_CONFIRM_HOPS;
const MIN_HOPS = CONSTANTS.gate.BURST_MIN_HOPS;
const MAX_HOPS = CONSTANTS.gate.BURST_MAX_HOPS;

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

type Hop = 'Q' | 'S' | 'H' | 'R';

function cls(c: ClassIndex, top: number) {
  const rest = (1 - top) / 2;
  const posteriors = [rest, rest, rest] as [number, number, number];
  posteriors[c] = top;
  return { argmaxClass: c, posteriors, confidence: top } as const;
}

/** Raw hop values for each kind; class 1 (CLUTCH) for held hops, a confident class 2 for rain hops. */
function hopFields(kind: Hop) {
  switch (kind) {
    case 'Q': return { energyDb: FLOOR_DB, voicing: 0.1, voicingHold: 0.1, flatness: 0.9, mfcc: vec(0), classification: null };
    case 'S': return { energyDb: FLOOR_DB + 20, voicing: 0.95, voicingHold: 0.95, flatness: 0.2, mfcc: vec(10), classification: cls(1, 0.95) };
    case 'H': return { energyDb: FLOOR_DB + 6, voicing: 0, voicingHold: 0.78, flatness: 0.2, mfcc: vec(10), classification: cls(1, 0.95) };
    case 'R': return { energyDb: FLOOR_DB + 10, voicing: 0, voicingHold: 0.2, flatness: 0.9, mfcc: vec(-10), classification: cls(2, 0.95) };
  }
}

interface Fed {
  readonly frame: BurstFrame;
  readonly silenceBeforeMs: number;
}

/** Expands a hop string such as "QQQ SS H*10" (digits repeat the previous kind) into frames. */
function hops(spec: string): Hop[] {
  const out: Hop[] = [];
  const tokens = spec.split(/\s+/).filter((t) => t.length > 0);
  for (const token of tokens) {
    const m = /^([QSHR])(?:\*(\d+))?$/.exec(token);
    if (!m) throw new Error(`bad hop token ${token}`);
    const n = m[2] === undefined ? 1 : Number(m[2]);
    for (let k = 0; k < n; k++) out.push(m[1] as Hop);
  }
  return out;
}

function build(kinds: readonly Hop[], lead = 40): Fed[] {
  const all: Hop[] = [...Array.from({ length: lead }, () => 'Q' as const), ...kinds];
  const out: Fed[] = [];
  let open = false;
  let closedMs = 0;
  let sinceHeld: number | null = null; // hops since the last held hop while a run is active
  let runSilence = 0;
  all.forEach((kind, index) => {
    const f = hopFields(kind);
    const score = open ? f.voicingHold : f.voicing;
    open = stepVoiceGate(open, f.energyDb, score, FLOOR_DB, DEFAULT_GATE_PARAMS);
    let silenceBeforeMs: number;
    if (open) {
      if (sinceHeld === null || sinceHeld >= END_HOPS) runSilence = closedMs;
      closedMs = 0;
      sinceHeld = 0;
      silenceBeforeMs = runSilence;
    } else {
      closedMs += HOP_MS;
      if (sinceHeld !== null) sinceHeld++;
      silenceBeforeMs = sinceHeld !== null && sinceHeld < END_HOPS ? runSilence : closedMs;
    }
    out.push({
      silenceBeforeMs,
      frame: {
        index,
        startSample: index * HOP,
        endSampleExclusive: index * HOP + FRAME,
        queueMs: 0,
        floorDb: FLOOR_DB,
        gateOpen: open,
        ...f,
      },
    });
  });
  return out;
}

interface Emitted {
  readonly candidate: CommandCandidate;
  /** zero-based index into the pushed hops (lead included) */
  readonly at: number;
}

function run(kinds: readonly Hop[], lead = 40): Emitted[] {
  const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
  const out: Emitted[] = [];
  build(kinds, lead).forEach(({ frame, silenceBeforeMs }, at) => {
    const candidate = tracker.push(frame, silenceBeforeMs);
    if (candidate !== null) out.push({ candidate, at });
  });
  return out;
}

const reasonOf = (c: CommandCandidate): string => (c.ok ? 'ok' : c.rejection.reason);
const LEAD = 40;

describe('hop fixtures are what the header says (negative control for the builders)', () => {
  it('S opens the gate, a following H keeps it open, a lone H or R never opens it', () => {
    const fed = build(hops('S H*3 Q*3 H R'), 0).map((f) => f.frame.gateOpen);
    expect(fed).toEqual([true, true, true, true, false, false, false, false, false]);
  });

  it('silenceBefore is the closed time before the run, carried through gaps shorter than END_CONFIRM_HOPS', () => {
    const fed = build(hops('S*14 Q*5 S*3'), 30);
    const silences = fed.slice(30).map((f) => f.silenceBeforeMs);
    expect(new Set(silences)).toEqual(new Set([300]));
  });
});

describe('P?-segmentation: run start and hold (Validates: R4.3, R4.4, R14.1)', () => {
  it('two consecutive strong hops start exactly one run; onset is the first strong hop', () => {
    const emitted = run(hops('S*2 H*18 Q*10'));
    expect(emitted).toHaveLength(1);
    const { candidate } = emitted[0];
    expect(candidate.ok).toBe(true);
    if (candidate.ok) expect(candidate.command).toBe('CLUTCH');
    expect(candidate.onsetSample).toBe(LEAD * HOP);
  });

  it('hold-grade hops (energy + YIN hold, below the open level) keep the run alive: 2 strong + 10 hold = 12 hops is the minimum burst', () => {
    const emitted = run(hops('S*2 H*10 Q*10'));
    expect(emitted.map((e) => reasonOf(e.candidate))).toEqual(['ok']);
  });

  it.each([
    [11, 'too-short'],
    [12, 'ok'],
    [40, 'ok'],
  ] as const)('boundary: a run of %i held hops (2 strong + holds) -> %s', (n, want) => {
    const emitted = run(hops(`S*2 H*${n - 2} Q*10`));
    expect(emitted.map((e) => reasonOf(e.candidate))).toEqual([want]);
  });

  // [12.1] Day-1 opens the gate on one strong hop and emits a too-short candidate.
  it('[12.1] one strong hop alone starts no run: zero candidates', () => {
    expect(run(hops('S Q*20'))).toHaveLength(0);
  });

  // [12.1]
  it('[12.1] one strong hop followed by hold-grade hops does not start a run either', () => {
    expect(run(hops('S H*30 Q*20'))).toHaveLength(0);
  });

  // [12.1]
  it('[12.1] strong hops separated by a single non-strong hop are not consecutive: zero candidates', () => {
    expect(run(hops('S Q S Q S Q S Q*20'))).toHaveLength(0);
  });

  it('negative control: the same lone strong hops become a candidate once two are adjacent', () => {
    // 40 quiet hops separate the lone strong hops from the real onset, so pre-silence is not what is being tested.
    expect(run(hops('S Q S Q S Q*40 S*2 H*12 Q*20')).map((e) => reasonOf(e.candidate))).toEqual(['ok']);
    expect(run(hops('S Q S Q*40 S*2 H*12 Q*20')).map((e) => reasonOf(e.candidate))).toEqual(['ok']);
  });

  // Feature: vocal-joystick, Property P?-segmentation: noise without two consecutive strong hops gives no bursts
  // [12.1] when the sequence contains an isolated strong hop (Day-1 emits too-short for it).
  it('[12.1] property: any rain/quiet/hold/strong sequence with no two adjacent strong hops yields zero candidates', () => {
    const kind = fc.constantFrom<Hop>('Q', 'H', 'R', 'S');
    fc.assert(
      fc.property(fc.array(kind, { minLength: 20, maxLength: 120 }), (raw) => {
        const kinds = raw.filter((k, i) => !(k === 'S' && raw[i - 1] === 'S'));
        // removing a repeated S can create a new adjacency (S x S -> S S); separate them with a quiet hop instead.
        const spaced: Hop[] = [];
        for (const k of kinds) {
          if (k === 'S' && spaced[spaced.length - 1] === 'S') spaced.push('Q');
          spaced.push(k);
        }
        expect(run([...spaced, ...hops('Q*10')])).toHaveLength(0);
      }),
      RUN,
    );
  });

  it('property: sequences with no strong hop at all (rain, hold-grade, quiet) yield zero candidates', () => {
    const kind = fc.constantFrom<Hop>('Q', 'H', 'R');
    fc.assert(
      fc.property(fc.array(kind, { minLength: 1, maxLength: 150 }), (kinds) => {
        expect(run([...kinds, ...hops('Q*10')])).toHaveLength(0);
      }),
      RUN,
    );
  });
});

describe('P?-segmentation: end confirmation (Validates: R4.4, R14.1)', () => {
  it('a gap of END_CONFIRM_HOPS - 1 non-held hops joins the two parts into one burst (span includes the gap)', () => {
    const emitted = run(hops(`S*10 Q*${END_HOPS - 1} S*10 Q*10`));
    expect(emitted.map((e) => reasonOf(e.candidate))).toEqual(['ok']);
  });

  it('a gap of END_CONFIRM_HOPS non-held hops ends the run: two candidates, the second one rejected (lockout / pre-silence)', () => {
    const emitted = run(hops(`S*14 Q*${END_HOPS} S*14 Q*10`));
    expect(emitted).toHaveLength(2);
    expect(reasonOf(emitted[0].candidate)).toBe('ok');
    expect(emitted[1].candidate.ok).toBe(false);
    expect(['locked-out', 'pre-silence']).toContain(reasonOf(emitted[1].candidate));
  });

  it('the first run is reported when its end is confirmed: after the 6th hop without hold, not before', () => {
    const emitted = run(hops(`S*14 Q*${END_HOPS + 4}`));
    expect(emitted).toHaveLength(1);
    expect(emitted[0].at).toBe(LEAD + 14 + END_HOPS - 1);
  });

  it('rain hops (energy but no YIN) do not hold a run: 6 of them end it', () => {
    const emitted = run(hops(`S*14 R*${END_HOPS} Q*10`));
    expect(emitted).toHaveLength(1);
    expect(reasonOf(emitted[0].candidate)).toBe('ok');
    expect(emitted[0].at).toBe(LEAD + 14 + END_HOPS - 1);
  });
});

describe('P?-segmentation: no force-close, quarantine after too-long (Validates: R4.6, R14.1)', () => {
  // [12.1] Day-1 reports the burst only after its end, not at the 41st held hop.
  it('[12.1] 41 continuous held hops: rejected too-long once, at the 41st hop', () => {
    const emitted = run(hops('S*2 H*39 Q*10'));
    expect(emitted).toHaveLength(1);
    expect(reasonOf(emitted[0].candidate)).toBe('too-long');
    expect(emitted[0].at).toBe(LEAD + MAX_HOPS); // the 41st hop of the run
  });

  it('40 held hops + 6 rain hops without YIN: the run ends at 400 ms and is NOT too-long (the 41st hop is not held)', () => {
    const emitted = run(hops(`S*2 H*38 R*${END_HOPS} Q*10`));
    expect(emitted).toHaveLength(1);
    expect(reasonOf(emitted[0].candidate)).toBe('ok');
    expect(emitted[0].at).toBe(LEAD + MAX_HOPS + END_HOPS - 1);
  });

  // [12.1] Day-1 counts 40 voiced hops and accepts.
  it('[12.1] 40 held hops, 5 rain hops, then a held hop again (span 46): rejected too-long once at that held hop', () => {
    const emitted = run(hops('S*2 H*38 R*5 S Q*10'));
    expect(emitted).toHaveLength(1);
    expect(reasonOf(emitted[0].candidate)).toBe('too-long');
    expect(emitted[0].at).toBe(LEAD + MAX_HOPS + 5);
  });

  // [12.1] duration is (last - first + 1) x 10 ms including inner gaps; Day-1 counts held hops only (40 -> accepted).
  it('[12.1] duration counts the span including inner gaps: 20 held + 5 gap + 20 held = 450 ms is too-long', () => {
    const emitted = run(hops('S*20 Q*5 S*20 Q*10'));
    expect(emitted).toHaveLength(1);
    expect(reasonOf(emitted[0].candidate)).toBe('too-long');
  });

  it('the same inner gap on a shorter run keeps it valid: 10 held + 5 gap + 10 held = 250 ms', () => {
    expect(run(hops('S*10 Q*5 S*10 Q*10')).map((e) => reasonOf(e.candidate))).toEqual(['ok']);
  });

  it('a sparse run whose held hops are under VOICED_FRAC_MIN of its span is unvoiced', () => {
    // 2 strong, then (5 non-held + 1 strong) x 3 = 20 hops (200 ms span) with 5 held -> 25%.
    const emitted = run(hops('S*2 Q*5 S Q*5 S Q*5 S Q*10'));
    expect(emitted.map((e) => reasonOf(e.candidate))).toEqual(['unvoiced']);
    const wide = run(hops('S*8 Q*5 S Q*5 S*8 Q*5 S Q*5 S Q*10'));
    expect(wide.map((e) => reasonOf(e.candidate))).toEqual(['unvoiced']);
  });

  // [12.1] Day-1 emits nothing until the burst ends, then one candidate; during quarantine it must also emit none.
  it('[12.1] after the single too-long rejection, continuing held hops (up to 100) emit nothing more', () => {
    const emitted = run(hops('S*2 H*98 Q*10'));
    expect(emitted).toHaveLength(1);
    expect(reasonOf(emitted[0].candidate)).toBe('too-long');
    expect(emitted[0].at).toBe(LEAD + MAX_HOPS);
  });

  it('after quarantine ends (6 hops without hold) and 300 ms of silence, a new valid burst is accepted', () => {
    const emitted = run(hops('S*2 H*58 Q*40 S*2 H*18 Q*10'));
    expect(emitted.map((e) => reasonOf(e.candidate))).toEqual(['too-long', 'ok']);
  });

  it('a held hop appearing within 5 hops after a too-long run does not start a second rejection', () => {
    const emitted = run(hops('S*2 H*45 Q*3 S*2 Q*10'));
    expect(emitted.map((e) => reasonOf(e.candidate))).toEqual(['too-long']);
  });
});

describe('P?-segmentation: features come from held hops only (Validates: R4.8, R14.2)', () => {
  it('rain hops inside a run carry a confident wrong class but cast no vote: the burst is still CLUTCH', () => {
    const emitted = run(hops('S*8 R*5 S*8 Q*10'));
    expect(emitted).toHaveLength(1);
    const { candidate } = emitted[0];
    expect(candidate.ok).toBe(true);
    if (candidate.ok) expect(candidate.command).toBe('CLUTCH');
  });

  it('negative control: the same wrong-class fields on held hops are not ignored (the burst is rejected)', () => {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const results: CommandCandidate[] = [];
    build(hops('S*8 S*5 S*8 Q*10')).forEach(({ frame, silenceBeforeMs }, i) => {
      const wrong = i >= LEAD + 8 && i < LEAD + 13;
      const f: BurstFrame = wrong ? { ...frame, mfcc: vec(-10), classification: cls(2, 0.95) } : frame;
      const c = tracker.push(f, silenceBeforeMs);
      if (c) results.push(c);
    });
    expect(results).toHaveLength(1);
    expect(results[0].ok).toBe(false); // low-confidence or unknown-d2, whichever screen fires first
  });

  it('inner non-held hops with a flat spectrum do not enter the d2 mean: an outlier MFCC on a gap hop is ignored', () => {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const results: CommandCandidate[] = [];
    build(hops('S*8 Q*3 S*8 Q*10')).forEach(({ frame, silenceBeforeMs }) => {
      const f: BurstFrame = frame.gateOpen ? frame : { ...frame, mfcc: vec(500) };
      const c = tracker.push(f, silenceBeforeMs);
      if (c) results.push(c);
    });
    expect(results.map(reasonOf)).toEqual(['ok']);
  });
});

describe('P?-segmentation: exactly once and reset (Validates: R14.1)', () => {
  it('property: any run of S/H hops with 12..40 held hops gives exactly one accepted candidate, whatever the trailing quiet', () => {
    fc.assert(
      fc.property(fc.integer({ min: MIN_HOPS, max: MAX_HOPS }), fc.integer({ min: END_HOPS, max: 60 }), (n, tail) => {
        const emitted = run([...hops(`S*${ONSET_HOPS} H*${n - ONSET_HOPS}`), ...hops(`Q*${tail}`)]);
        expect(emitted.map((e) => reasonOf(e.candidate))).toEqual(['ok']);
      }),
      RUN,
    );
  });

  it('reset() drops a run in progress: no candidate arises from the later quiet hops', () => {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const fed = build(hops('S*2 H*8 Q*30'));
    const seen: CommandCandidate[] = [];
    fed.forEach(({ frame, silenceBeforeMs }, i) => {
      if (i === LEAD + 10) tracker.reset();
      const c = tracker.push(frame, silenceBeforeMs);
      if (c) seen.push(c);
    });
    expect(seen).toHaveLength(0);
  });

  it('a discontinuity in startSample drops the run (no burst spans a stream gap)', () => {
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS);
    const fed = build(hops('S*2 H*8 Q*30'));
    const seen: CommandCandidate[] = [];
    fed.forEach(({ frame, silenceBeforeMs }, i) => {
      const shifted = i > LEAD + 10 ? { ...frame, startSample: frame.startSample + 100 * HOP, endSampleExclusive: frame.endSampleExclusive + 100 * HOP } : frame;
      const c = tracker.push(shifted, silenceBeforeMs);
      if (c) seen.push(c);
    });
    expect(seen).toHaveLength(0);
  });
});
