// Task 14.3 [test] - Room-relative spectral flatness (task 12.2).
// Property P?-sfm-relative: with B = median flatness of the idle background and M = median flatness of the held hops,
// a burst is rejected as `flat-spectrum` iff M >= B - SFM_REL_MARGIN, and only when the background qualifies
// (>= 100 samples, B >= 0.55, MAD <= 0.15) and >= 80% of the held hops have a valid value; otherwise the check is
// skipped (`sfm-skipped`) and the other gates decide. B = 0.75 gives the threshold 0.65.
// The Day-1 absolute SFM_VETO = 0.5 is gone from the constants.
// Validates: R4.5 (as replaced by task 12.2), R1.15, R14.1, R14.2 (R?-rain-segmentation; cd/findings.md "SFM tương đối").
//
// Interfaces: checkRelativeSfm(heldFlatness, baseline, margin) -> {state, baseline, median, coverage} and
// createRoomNoiseFloor(...).sfmBaseline(atSample) (src/noiseFloor.ts); createBurstTracker(profile, gate, burst,
// { onSfm }) and push(frame, silenceBeforeMs) (src/command.ts). `onSfm` is the observable for the logged B, M and
// `sfm-skipped`; `sfm-skipped` is a diagnostic, never a Rejection.
// Direct module imports: src/index.ts is being extended by other tasks while this suite is written.

import { describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS, TUNABLES, TUNING_STEP } from '../src/constants.ts';
import { createBurstTracker } from '../src/command.ts';
import { checkRelativeSfm, createRoomNoiseFloor } from '../src/noiseFloor.ts';
import type { RelativeSfmResult, SfmBaseline } from '../src/noiseFloor.ts';
import type { AudioProfile, BurstFrame, CommandCandidate, Mfcc12 } from '../src/types.ts';

vi.setConfig({ testTimeout: 60_000 }); // the machine is shared with other workers

const RUN = { numRuns: 100, seed: 20261129 } as const;
const HOP = 160;
const FRAME = 400;
const FLOOR_DB = -60;
const MARGIN = DEFAULT_GATE_PARAMS.sfmRelMargin;
const { SFM_BASE_MIN, SFM_BASE_MAD_MAX, SFM_COVERAGE_MIN, SFM_BASE_MIN_SAMPLES } = CONSTANTS.gate;

function baseline(median: number | null, qualified = true, count = 150, mad: number | null = 0.01): SfmBaseline {
  return { median, mad, count, qualified };
}

describe('constants (Validates: R4.5 as replaced by task 12.2)', () => {
  it('margin 0.10, background minimum 0.55, MAD maximum 0.15, coverage 0.80, 100 background samples', () => {
    expect(MARGIN).toBe(0.1);
    expect(SFM_BASE_MIN).toBe(0.55);
    expect(SFM_BASE_MAD_MAX).toBe(0.15);
    expect(SFM_COVERAGE_MIN).toBe(0.8);
    expect(SFM_BASE_MIN_SAMPLES).toBe(100);
    expect(CONSTANTS.gate.SFM_REL_MARGIN).toBe(MARGIN);
  });

  it('the Day-1 absolute SFM_VETO is removed from the constants module, the tunables and the step manifest', () => {
    expect('SFM_VETO' in CONSTANTS.gate).toBe(false);
    expect('SFM_VETO' in TUNABLES).toBe(false);
    expect('SFM_VETO' in TUNING_STEP).toBe(false);
    expect('sfmVeto' in DEFAULT_GATE_PARAMS).toBe(false);
  });
});

describe('checkRelativeSfm: the rule M >= B - margin (Validates: R4.5)', () => {
  const held = (m: number, n = 20): number[] => Array.from({ length: n }, () => m);

  it('B = 0.75 gives threshold 0.65: 0.649 passes, 0.65 and 0.651 are flat-spectrum', () => {
    const b = baseline(0.75);
    expect(checkRelativeSfm(held(0.649), b, MARGIN).state).toBe('sfm-checked');
    expect(checkRelativeSfm(held(0.75 - MARGIN), b, MARGIN).state).toBe('flat-spectrum-relative');
    expect(checkRelativeSfm(held(0.651), b, MARGIN).state).toBe('flat-spectrum-relative');
    expect(checkRelativeSfm(held(0.9), b, MARGIN).state).toBe('flat-spectrum-relative');
  });

  it('there is no absolute veto: against B = 0.75 a median of 0.6 (above the old 0.5) passes, and against B = 0.55 a median of 0.46 is flat', () => {
    expect(checkRelativeSfm(held(0.6), baseline(0.75), MARGIN).state).toBe('sfm-checked');
    expect(checkRelativeSfm(held(0.46), baseline(0.55), MARGIN).state).toBe('flat-spectrum-relative');
    expect(checkRelativeSfm(held(0.44), baseline(0.55), MARGIN).state).toBe('sfm-checked');
  });

  // Feature: vocal-joystick, Property P?-sfm-relative: flat iff M >= B - margin
  it('property: for a qualified background and full coverage the verdict is exactly M >= B - margin, and B, M are reported', () => {
    fc.assert(
      fc.property(
        fc.double({ min: SFM_BASE_MIN, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.integer({ min: 12, max: 40 }),
        (b, m, n) => {
          const r = checkRelativeSfm(held(m, n), baseline(b), MARGIN);
          expect(r.state).toBe(m >= b - MARGIN ? 'flat-spectrum-relative' : 'sfm-checked');
          expect(r.baseline).toBe(b);
          expect(r.median).toBeCloseTo(m, 12);
          expect(r.coverage).toBe(1);
        },
      ),
      RUN,
    );
  });

  it('M is the median of the held hops: a minority of flat hops does not change a voiced median, a majority does', () => {
    const b = baseline(0.75);
    const minority = [...held(0.2, 14), ...held(0.95, 6)];
    expect(checkRelativeSfm(minority, b, MARGIN).state).toBe('sfm-checked');
    const majority = [...held(0.2, 6), ...held(0.95, 14)];
    expect(checkRelativeSfm(majority, b, MARGIN).state).toBe('flat-spectrum-relative');
  });

  it('an unqualified background skips the check and reports the state, whatever M is', () => {
    for (const m of [0.1, 0.5, 0.95]) {
      const r = checkRelativeSfm(held(m), baseline(0.6, false), MARGIN);
      expect(r.state).toBe('sfm-skipped');
      expect(r.median).toBeCloseTo(m, 12);
    }
    expect(checkRelativeSfm(held(0.9), baseline(null, false, 0, null), MARGIN).state).toBe('sfm-skipped');
  });

  it('coverage: 80% valid held values is checked, 79% is skipped; null, NaN and out-of-range values are missing', () => {
    const b = baseline(0.75);
    const mixed = (valid: number, missing: number, filler: number | null): (number | null)[] =>
      [...held(0.9, valid), ...Array.from({ length: missing }, () => filler)];
    expect(checkRelativeSfm(mixed(80, 20, null), b, MARGIN)).toMatchObject({ state: 'flat-spectrum-relative', coverage: 0.8 });
    expect(checkRelativeSfm(mixed(79, 21, null), b, MARGIN)).toMatchObject({ state: 'sfm-skipped' });
    for (const bad of [Number.NaN, -0.1, 1.5, Number.POSITIVE_INFINITY]) {
      expect(checkRelativeSfm(mixed(79, 21, bad), b, MARGIN).state).toBe('sfm-skipped');
    }
    expect(checkRelativeSfm([], b, MARGIN)).toMatchObject({ state: 'sfm-skipped', coverage: 0 });
  });
});

describe('sfmBaseline qualification: >= 100 samples, B >= 0.55, MAD <= 0.15 (Validates: R4.5, R1.15)', () => {
  function qualifiedFor(values: readonly number[]): { b: SfmBaseline } {
    const floor = createRoomNoiseFloor(FLOOR_DB, DEFAULT_GATE_PARAMS);
    values.forEach((flatness, i) => floor.update(
      { startSample: i * HOP, energyDb: FLOOR_DB, voicing: 0.1, voicingHold: 0.1, flatness }, true,
    ));
    return { b: floor.sfmBaseline(values.length * HOP) };
  }
  const constant = (v: number, n: number) => Array.from({ length: n }, () => v);

  it('100 samples at 0.75 qualify with median 0.75 and MAD 0', () => {
    const { b } = qualifiedFor(constant(0.75, 100));
    expect(b).toMatchObject({ median: 0.75, mad: 0, count: 100, qualified: true });
  });

  it('99 samples do not qualify', () => {
    expect(qualifiedFor(constant(0.75, 99)).b).toMatchObject({ count: 99, qualified: false });
  });

  it('B exactly 0.55 qualifies, B just under it does not', () => {
    expect(qualifiedFor(constant(SFM_BASE_MIN, 120)).b.qualified).toBe(true);
    expect(qualifiedFor(constant(0.549, 120)).b.qualified).toBe(false);
  });

  it('MAD exactly 0.15 qualifies, a wider spread does not', () => {
    // 0.625 / 0.875 in equal numbers: median 0.75, every deviation 0.125 (binary-exact), then 0.5 / 1.0: deviation 0.25.
    const narrow = qualifiedFor([...constant(0.625, 60), ...constant(0.875, 60)]);
    expect(narrow.b).toMatchObject({ median: 0.75, mad: 0.125, qualified: true });
    const wide = qualifiedFor([...constant(0.5, 60), ...constant(1, 60)]);
    expect(wide.b).toMatchObject({ median: 0.75, mad: 0.25, qualified: false });
  });

  it('invalid flatness values (null, NaN, outside 0..1) are not counted', () => {
    const floor = createRoomNoiseFloor(FLOOR_DB, DEFAULT_GATE_PARAMS);
    const flats: (number | null)[] = [...constant(0.75, 100), null, Number.NaN, -1, 2];
    flats.forEach((flatness, i) => floor.update(
      { startSample: i * HOP, energyDb: FLOOR_DB, voicing: 0.1, voicingHold: 0.1, flatness }, true,
    ));
    expect(floor.sfmBaseline(flats.length * HOP)).toMatchObject({ count: 100, qualified: true });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Through the tracker: background = idle hops pushed before the run, M = held hops of the run.
// ---------------------------------------------------------------------------------------------------------------

function vec(v: number): Mfcc12 {
  return [v, v, v, v, v, v, v, v, v, v, v, v];
}
const PROFILE: AudioProfile = {
  schemaVersion: 2,
  classes: [{ command: 'PLACE', label: 'ah' }, { command: 'CLUTCH', label: 'ee' }, { command: 'CANCEL', label: 'oo' }],
  model: { means: [vec(0), vec(10), vec(-10)], variance: vec(1) },
  d2P95: [4, 4, 4],
  trainingBurstCounts: [5, 5, 5],
  silenceLevelDb: FLOOR_DB,
  lowSeparabilityFlag: false,
};

interface Outcome {
  readonly candidates: CommandCandidate[];
  readonly sfm: RelativeSfmResult[];
}

/**
 * `idle` quiet hops with flatness `background`, a 20-hop run (2 strong + 18 hold-grade) whose held-hop flatness comes
 * from `heldFlatness(i)`, then 12 quiet hops.
 */
function trackerRun(idle: number, background: number | ((i: number) => number), heldFlatness: (i: number) => number | null): Outcome {
  const sfm: RelativeSfmResult[] = [];
  const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, { onSfm: (r) => sfm.push(r) });
  const candidates: CommandCandidate[] = [];
  let index = 0;
  const base = () => ({ index, startSample: index * HOP, endSampleExclusive: index * HOP + FRAME, queueMs: 0, gateOpen: false, floorDb: null });
  const quiet = (flatness: number): BurstFrame => ({
    ...base(), energyDb: FLOOR_DB, voicing: 0.1, voicingHold: 0.1, flatness, mfcc: vec(0), classification: null,
  });
  const push = (frame: BurstFrame) => {
    const c = tracker.push(frame, DEFAULT_BURST_PARAMS.preSilenceMs);
    if (c) candidates.push(c);
    index++;
  };
  for (let i = 0; i < idle; i++) push(quiet(typeof background === 'function' ? background(i) : background));
  for (let k = 0; k < 20; k++) {
    const strong = k < 2;
    push({
      ...base(),
      energyDb: FLOOR_DB + (strong ? 20 : 6),
      voicing: strong ? 0.95 : 0,
      voicingHold: strong ? 0.95 : 0.78,
      flatness: heldFlatness(k),
      mfcc: vec(10),
      classification: { argmaxClass: 1, posteriors: [0.025, 0.95, 0.025], confidence: 0.95 },
    });
  }
  for (let i = 0; i < 12; i++) push(quiet(0.9));
  return { candidates, sfm };
}

const reason = (c: CommandCandidate): string => (c.ok ? 'ok' : c.rejection.reason);

describe('P?-sfm-relative through the Command_Detector (Validates: R4.5, R14.1, R14.2)', () => {
  it('B = 0.75 and a held median of 0.6 is accepted: the old absolute 0.5 veto no longer fires', () => {
    const { candidates, sfm } = trackerRun(150, 0.75, () => 0.6);
    expect(candidates.map(reason)).toEqual(['ok']);
    expect(sfm).toHaveLength(1);
    expect(sfm[0]).toMatchObject({ state: 'sfm-checked' });
    expect(sfm[0].baseline).toBeCloseTo(0.75, 12);
    expect(sfm[0].median).toBeCloseTo(0.6, 12);
  });

  it('B = 0.75: a held median of 0.7 is rejected flat-spectrum, and B and M are reported', () => {
    const { candidates, sfm } = trackerRun(150, 0.75, () => 0.7);
    expect(candidates.map(reason)).toEqual(['flat-spectrum']);
    expect(sfm[0]).toMatchObject({ state: 'flat-spectrum-relative' });
    expect(sfm[0].baseline).toBeCloseTo(0.75, 12);
    expect(sfm[0].median).toBeCloseTo(0.7, 12);
  });

  it('the 0.65 boundary through the tracker: 0.64 is accepted, 0.66 is rejected', () => {
    expect(trackerRun(150, 0.75, () => 0.64).candidates.map(reason)).toEqual(['ok']);
    expect(trackerRun(150, 0.75, () => 0.66).candidates.map(reason)).toEqual(['flat-spectrum']);
  });

  // Feature: vocal-joystick, Property P?-sfm-relative: flat iff M >= B - margin, end to end
  it('property: for B in [0.6, 0.95] and any held median, the tracker rejects as flat-spectrum iff M >= B - margin', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.6, max: 0.95, noNaN: true }), fc.double({ min: 0.05, max: 0.99, noNaN: true }), (b, m) => {
        const { candidates } = trackerRun(150, b, () => m);
        expect(candidates).toHaveLength(1);
        expect(reason(candidates[0])).toBe(m >= b - MARGIN ? 'flat-spectrum' : 'ok');
      }),
      RUN,
    );
  });

  it('too few background samples (55 idle hops): the check is skipped and a flat-looking burst is left to the other gates', () => {
    const { candidates, sfm } = trackerRun(60, 0.75, () => 0.9);
    expect(sfm[0]).toMatchObject({ state: 'sfm-skipped' });
    expect(candidates.map(reason)).toEqual(['ok']);
  });

  it('background flatness under 0.55 (a tonal room): skipped, whatever the burst looks like', () => {
    const { candidates, sfm } = trackerRun(150, 0.5, () => 0.9);
    expect(sfm[0]).toMatchObject({ state: 'sfm-skipped' });
    expect(candidates.map(reason)).toEqual(['ok']);
  });

  it('background that moves too much (ten levels from 0.3 to 1.0: median 0.65, MAD about 0.19): skipped', () => {
    const { candidates, sfm } = trackerRun(150, (i) => 0.3 + (0.7 * (i % 10)) / 9, () => 0.9);
    expect(sfm[0]).toMatchObject({ state: 'sfm-skipped' });
    expect(candidates.map(reason)).toEqual(['ok']);
  });

  it('held hops with only 70% valid flatness: skipped; with 100%: checked', () => {
    const partial = trackerRun(150, 0.75, (k) => (k % 10 < 3 ? null : 0.9));
    expect(partial.sfm[0]).toMatchObject({ state: 'sfm-skipped' });
    expect(partial.candidates.map(reason)).toEqual(['ok']);
    const full = trackerRun(150, 0.75, () => 0.9);
    expect(full.sfm[0]).toMatchObject({ state: 'flat-spectrum-relative' });
    expect(full.candidates.map(reason)).toEqual(['flat-spectrum']);
  });

  it('negative control: the same burst that is flat against rain (B = 0.75, M = 0.7) passes in a tonal room where the check is skipped', () => {
    expect(trackerRun(150, 0.75, () => 0.7).candidates.map(reason)).toEqual(['flat-spectrum']);
    expect(trackerRun(150, 0.5, () => 0.7).candidates.map(reason)).toEqual(['ok']);
  });

  it('the flatness check runs once per burst that reaches it; a burst rejected earlier (too-short) logs no SFM verdict', () => {
    const sfm: RelativeSfmResult[] = [];
    const tracker = createBurstTracker(PROFILE, DEFAULT_GATE_PARAMS, DEFAULT_BURST_PARAMS, { onSfm: (r) => sfm.push(r) });
    let index = 0;
    const frame = (kind: 'Q' | 'S'): BurstFrame => ({
      index, startSample: index * HOP, endSampleExclusive: index++ * HOP + FRAME, queueMs: 0, gateOpen: false, floorDb: null,
      energyDb: kind === 'Q' ? FLOOR_DB : FLOOR_DB + 20, voicing: kind === 'Q' ? 0.1 : 0.95, voicingHold: kind === 'Q' ? 0.1 : 0.95,
      flatness: kind === 'Q' ? 0.75 : 0.9, mfcc: vec(kind === 'Q' ? 0 : 10),
      classification: kind === 'Q' ? null : { argmaxClass: 1, posteriors: [0.025, 0.95, 0.025], confidence: 0.95 },
    });
    const seen: CommandCandidate[] = [];
    const feed = (kinds: string) => { for (const k of kinds) { const c = tracker.push(frame(k === 'Q' ? 'Q' : 'S'), 300); if (c) seen.push(c); } };
    feed('Q'.repeat(150));
    feed('S'.repeat(5));
    feed('Q'.repeat(12));
    expect(seen.map(reason)).toEqual(['too-short']);
    expect(sfm).toHaveLength(0);
  });
});
