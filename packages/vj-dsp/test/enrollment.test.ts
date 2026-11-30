// Sub-task 21.4 [test] - Sound enrollment: consistency check and distinctness check
// (docs/spec-debate/DESIGN-sound-enrollment.md "Mechanism" 2-4; owner requirement: a different word in a later take is an error).
// Property E6: consistent takes are accepted.          Property E7: a different word is rejected as inconsistent-take.
// Property E8: retries, status and outlier resolution.  Property E9: distinctness blocks near-identical commands.
// Interface (packages/vj-dsp/src/enrollment.ts):
//   createEnrollment(command).addTake(take: MfccSequence) -> { kind: 'accepted' | 'inconsistent-take', distance, accepted,
//     retriesRemaining, status: 'collecting' | 'complete' | 'choose-different-word' }; buildTemplate() -> CommandTemplate | null
//     (null below ENROLL_MIN_CONSISTENT takes); checkDistinctness(templates) -> { distinct, conflicts[{commands, crossDistance,
//     minimumDistance}] }. Takes are raw MFCC c1..c12 sequences; the module normalises them (cepstral mean) itself.
// Assumptions: the first take is always accepted (the check starts at take 2); "3 retries" means the command stays
//   'collecting' through three consecutive rejections and becomes terminal at the fourth.
// Two tiers: "logic" tests feed near-identical takes (a 0.05 jitter on one utterance, distance ~0.13) so they hold for any
// CONSIST_ABS; "realistic" tests feed different utterances of one word from the seeded generator (distance ~8, test/fixtures/words.ts).

import { describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, checkDistinctness, createEnrollment, dtwDistance } from '../src/index.ts';
import type { Command, CommandTemplate } from '../src/index.ts';
import { CHON, CHON_TWIN, KHOA, LIM, takesOf, wordMfccs } from './fixtures/words.ts';
import type { Word } from './fixtures/words.ts';
import { jittered, nearestOtherDistances, normalized, templateFrom } from './fixtures/templates.ts';
import type { Take } from './fixtures/templates.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
// Word synthesis (about 50 ms per take) dominates run time; allow for a loaded machine.
vi.setConfig({ testTimeout: 60000 });
const E = CONSTANTS.enroll;
const COMMANDS: readonly Command[] = ['PLACE', 'CLUTCH', 'CANCEL'];

/** Near-identical takes of one utterance: consistent under any CONSIST_ABS >= 0.3. */
const copies = (word: Word, utterance: number, count: number, offset = 0): readonly Take[] =>
  Array.from({ length: count }, (_, i) => jittered(wordMfccs(word, utterance), offset + i));

function enrollAll(command: Command, takes: readonly Take[]) {
  const e = createEnrollment(command);
  const results = takes.map((t) => e.addTake(t));
  return { e, results };
}

describe('constants (Validates: design "Initial constants")', () => {
  it('ENROLL_TAKES 5, ENROLL_MIN_CONSISTENT 4, ENROLL_MAX_RETRIES 3, CONSIST_FACTOR 1.8, DISTINCT_FACTOR 1.5', () => {
    expect([E.ENROLL_TAKES, E.ENROLL_MIN_CONSISTENT, E.ENROLL_MAX_RETRIES, E.CONSIST_FACTOR, E.DISTINCT_FACTOR]).toEqual([5, 4, 3, 1.8, 1.5]);
  });
});

describe('Property E6: consistent takes are accepted (Validates: design "Mechanism" 3)', () => {
  // Feature: sound-enrollment, Property E6: consistent takes accepted
  it('logic: five near-identical takes are all accepted; the first has distance 0; status is complete after the fifth', () => {
    const { e, results } = enrollAll('PLACE', copies(CHON, 1, 5));
    expect(results.map((r) => r.kind)).toEqual(['accepted', 'accepted', 'accepted', 'accepted', 'accepted']);
    expect(results.map((r) => r.accepted)).toEqual([1, 2, 3, 4, 5]);
    expect(results[0].distance).toBe(0);
    expect(results.slice(0, 4).every((r) => r.status === 'collecting')).toBe(true);
    expect(results[4].status).toBe('complete');
    expect(e.buildTemplate()).not.toBeNull();
  });

  it('property: near-identical takes of any of the three words are accepted, whichever utterance seed is used', () => {
    fc.assert(
      fc.property(fc.constantFrom(CHON, KHOA, LIM), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 0, max: 1000 }), (word, utterance, jitterSeed) => {
        const { results } = enrollAll('CLUTCH', copies(word, utterance, 5, jitterSeed));
        expect(results.every((r) => r.kind === 'accepted')).toBe(true);
        expect(results[4].status).toBe('complete');
        return true;
      }),
      RUN,
    );
  });

  it('realistic: five different utterances of the same word by one simulated speaker are accepted (distance ~8 per frame)', () => {
    // Expected to fail while CONSIST_ABS (0.8) is smaller than the natural spread of c1..c12 distances: same-word takes of the
    // generator sit at 6-10 on the MFCC scale, and the second take is judged against CONSIST_ABS alone (design "Mechanism" 3).
    const { results } = enrollAll('PLACE', takesOf(CHON, 5, 100));
    expect(results.map((r) => r.kind)).toEqual(['accepted', 'accepted', 'accepted', 'accepted', 'accepted']);
    expect(results[4].status).toBe('complete');
  });

  it('realistic: the acceptance limit is not smaller than the spread of same-word takes (CONSIST_ABS calibration)', () => {
    const takes = takesOf(CHON, 6, 300).map(normalized);
    const typical = Math.max(...nearestOtherDistances(takes));
    expect(E.CONSIST_ABS).toBeGreaterThan(typical);
  });
});

describe('Property E7: a different word is rejected as inconsistent-take (Validates: design "Mechanism" 3; owner requirement)', () => {
  // Feature: sound-enrollment, Property E7: different word rejected
  it('logic: after four consistent takes of "chọn", "khóa" is inconsistent-take with distance above the limit and is not counted', () => {
    const e = createEnrollment('PLACE');
    for (const t of copies(CHON, 1, 4)) expect(e.addTake(t).kind).toBe('accepted');
    const r = e.addTake(wordMfccs(KHOA, 1));
    expect(r.kind).toBe('inconsistent-take');
    expect(r.accepted).toBe(4);
    expect(r.distance).toBeGreaterThan(E.CONSIST_ABS);
    expect(r.status).toBe('collecting');
    // The rejected take left no trace: a consistent take afterwards is still accepted and completes the set.
    const next = e.addTake(jittered(wordMfccs(CHON, 1), 99));
    expect(next.kind).toBe('accepted');
    expect(next.accepted).toBe(5);
    expect(next.status).toBe('complete');
  });

  it('property: a different word at any take position >= 2 is rejected, whichever words are involved', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 2 }),
        fc.integer({ min: 1, max: 2 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 4 }),
        (wordIndex, shift, utterance, accepted) => {
          const words = [CHON, KHOA, LIM];
          const taught = words[wordIndex];
          const other = words[(wordIndex + shift) % 3];
          const e = createEnrollment('PLACE');
          for (const t of copies(taught, utterance, accepted)) expect(e.addTake(t).kind).toBe('accepted');
          const r = e.addTake(wordMfccs(other, utterance));
          expect(r.kind).toBe('inconsistent-take');
          expect(r.accepted).toBe(accepted);
          expect(Number.isFinite(r.distance)).toBe(true);
          return true;
        },
      ),
      RUN,
    );
  });

  it('property: the reported distance of a rejected take exceeds max(CONSIST_ABS, CONSIST_FACTOR x median intra-distance)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), (utterance) => {
        const takes = copies(CHON, utterance, 4);
        const e = createEnrollment('PLACE');
        for (const t of takes) e.addTake(t);
        const norm = takes.map(normalized);
        const pairs: number[] = [];
        for (let i = 0; i < norm.length; i++) for (let j = 0; j < i; j++) pairs.push(dtwDistance(norm[i], norm[j]));
        pairs.sort((a, b) => a - b);
        const median = (pairs[Math.floor((pairs.length - 1) / 2)] + pairs[Math.floor(pairs.length / 2)]) / 2;
        const limit = Math.max(E.CONSIST_ABS, E.CONSIST_FACTOR * median);
        const r = e.addTake(wordMfccs(KHOA, utterance));
        expect(r.kind).toBe('inconsistent-take');
        expect(r.distance).toBeGreaterThan(limit);
        return true;
      }),
      RUN,
    );
  });

  it('negative control: the same word again is not rejected (the check is about the word, not about repetition)', () => {
    const e = createEnrollment('PLACE');
    e.addTake(wordMfccs(CHON, 4));
    expect(e.addTake(jittered(wordMfccs(CHON, 4), 1)).kind).toBe('accepted');
  });

  it('an empty take is rejected, not accepted and not a crash', () => {
    const e = createEnrollment('PLACE');
    e.addTake(wordMfccs(CHON, 1));
    expect(e.addTake([]).kind).toBe('inconsistent-take');
    expect(e.addTake([]).accepted).toBe(1);
  });

  it('realistic: "khóa" among four utterances of "chọn" is rejected (the owner scenario: a different word on the second go)', () => {
    // Fails together with the realistic acceptance test above while CONSIST_ABS is below natural same-word spread: the
    // four "chọn" takes are never accepted, so the rejection of "khóa" cannot be reached with accepted === 4.
    const e = createEnrollment('PLACE');
    for (const t of takesOf(CHON, 4, 100)) e.addTake(t);
    const r = e.addTake(wordMfccs(KHOA, 100));
    expect(r.kind).toBe('inconsistent-take');
    expect(r.accepted).toBe(4);
  });
});

describe('Property E8: retries, status and outlier resolution (Validates: design "Mechanism" 3)', () => {
  // Feature: sound-enrollment, Property E8: enrollment state machine
  it('buildTemplate is null below ENROLL_MIN_CONSISTENT takes and exists at the minimum', () => {
    const e = createEnrollment('CANCEL');
    const takes = copies(LIM, 2, 4);
    for (let i = 0; i < takes.length; i++) {
      e.addTake(takes[i]);
      if (i + 1 < E.ENROLL_MIN_CONSISTENT) expect(e.buildTemplate()).toBeNull();
    }
    expect(e.buildTemplate()).not.toBeNull();
  });

  it('three rejections leave the command collecting; the fourth consecutive rejection with < 4 accepted takes offers another word', () => {
    const e = createEnrollment('PLACE');
    expect(e.addTake(wordMfccs(CHON, 1)).kind).toBe('accepted');
    const statuses = [KHOA, LIM, KHOA, LIM].map((w, i) => e.addTake(wordMfccs(w, i + 1)));
    expect(statuses.every((r) => r.kind === 'inconsistent-take')).toBe(true);
    expect(statuses.slice(0, 3).map((r) => r.status)).toEqual(['collecting', 'collecting', 'collecting']);
    expect(statuses[3].status).toBe('choose-different-word');
    expect(e.buildTemplate()).toBeNull();
  });

  it('retriesRemaining never increases and never goes below zero', () => {
    const e = createEnrollment('PLACE');
    e.addTake(wordMfccs(CHON, 1));
    let previous = Infinity;
    for (let i = 0; i < 6; i++) {
      const r = e.addTake(wordMfccs(i % 2 === 0 ? KHOA : LIM, i + 1));
      expect(r.retriesRemaining).toBeLessThanOrEqual(previous);
      expect(r.retriesRemaining).toBeGreaterThanOrEqual(0);
      previous = r.retriesRemaining;
    }
  });

  it('after the minimum is reached, running out of retries completes the command with the takes it has', () => {
    const e = createEnrollment('PLACE');
    for (const t of copies(CHON, 1, 4)) e.addTake(t);
    const rejections = [KHOA, LIM, KHOA, LIM].map((w, i) => e.addTake(wordMfccs(w, i + 1)));
    expect(rejections.slice(0, 3).every((r) => r.status === 'collecting')).toBe(true);
    expect(rejections[3].status).toBe('complete');
    expect(e.buildTemplate()?.takes.length).toBe(4);
  });

  it('a finished enrollment is not changed by further takes', () => {
    const { e } = enrollAll('PLACE', copies(CHON, 1, 5));
    const before = e.buildTemplate();
    const late = e.addTake(wordMfccs(KHOA, 1));
    expect(late.status).toBe('complete');
    expect(late.accepted).toBe(5);
    expect(e.buildTemplate()?.takes.length).toBe(before?.takes.length);
  });

  it('outlier first take: take 2 disagrees, take 3 agrees with take 2, so the pair that agrees is kept and the outlier is dropped', () => {
    const e = createEnrollment('PLACE');
    const outlier = wordMfccs(KHOA, 1);
    const r1 = e.addTake(outlier);
    const r2 = e.addTake(jittered(wordMfccs(CHON, 1), 1));
    const r3 = e.addTake(jittered(wordMfccs(CHON, 1), 2));
    expect([r1.kind, r2.kind, r3.kind]).toEqual(['accepted', 'inconsistent-take', 'accepted']);
    expect(r3.accepted).toBe(2);
    for (const t of copies(CHON, 1, 3, 10)) e.addTake(t);
    const template = e.buildTemplate();
    expect(template).not.toBeNull();
    const kept = template?.takes ?? [];
    expect(kept.length).toBeGreaterThanOrEqual(E.ENROLL_MIN_CONSISTENT);
    const outlierNorm = normalized(outlier);
    for (const t of kept) expect(dtwDistance(t, outlierNorm)).toBeGreaterThan(5);
    expect(Math.max(...nearestOtherDistances(kept))).toBeLessThan(1);
  });

  it('outlier second take: take 3 agrees with take 1, so take 2 is dropped', () => {
    const e = createEnrollment('PLACE');
    const r1 = e.addTake(jittered(wordMfccs(CHON, 2), 1));
    const r2 = e.addTake(wordMfccs(LIM, 2));
    const r3 = e.addTake(jittered(wordMfccs(CHON, 2), 2));
    expect([r1.kind, r2.kind, r3.kind]).toEqual(['accepted', 'inconsistent-take', 'accepted']);
    expect(r3.accepted).toBe(2);
    for (const t of copies(CHON, 2, 3, 10)) e.addTake(t);
    const kept = e.buildTemplate()?.takes ?? [];
    expect(kept.length).toBeGreaterThanOrEqual(E.ENROLL_MIN_CONSISTENT);
    expect(Math.max(...nearestOtherDistances(kept))).toBeLessThan(1);
  });

  it('built template: right command, centred takes, reject threshold covers every enrolled take', () => {
    const { e } = enrollAll('CLUTCH', copies(KHOA, 3, 5));
    const t = e.buildTemplate();
    expect(t).not.toBeNull();
    if (t === null) return;
    expect(t.command).toBe('CLUTCH');
    expect(t.takes.length).toBe(5);
    for (const take of t.takes) {
      for (let c = 0; c < 12; c++) {
        expect(Math.abs(take.reduce((s, f) => s + f[c], 0) / take.length)).toBeLessThan(1e-9);
      }
    }
    expect(Number.isFinite(t.rejectThreshold)).toBe(true);
    expect(t.rejectThreshold).toBeGreaterThan(0);
    const nearest = nearestOtherDistances(t.takes);
    // Leave-one-out: threshold = p95 of nearest-other distances x D_REJECT_FACTOR, so it is at least the largest of them.
    expect(t.rejectThreshold).toBeGreaterThanOrEqual(Math.max(...nearest) - 1e-9);
    expect(t.rejectThreshold).toBeCloseTo(Math.max(...nearest) * E.D_REJECT_FACTOR, 6);
    expect(t.intraDistance).toBeGreaterThan(0);
  });
});

function templateOf(command: Command, takes: readonly Take[]): CommandTemplate {
  const { e } = enrollAll(command, takes);
  const t = e.buildTemplate();
  if (t === null) throw new Error('enrollment did not complete');
  return t;
}

describe('Property E9: distinctness blocks near-identical commands (Validates: design "Mechanism" 4, replaces the advisory R2 warning)', () => {
  // Feature: sound-enrollment, Property E9: distinctness
  it('three clearly different words are distinct, with no conflicts (via enrollment)', () => {
    const templates = [CHON, KHOA, LIM].map((w, i) => templateOf(COMMANDS[i], copies(w, 5, 5)));
    const r = checkDistinctness(templates);
    expect(r.distinct).toBe(true);
    expect(r.conflicts).toEqual([]);
  });

  it('three different words of five real utterances each are distinct (independent of the enrollment path)', () => {
    const templates = [CHON, KHOA, LIM].map((w, i) => templateFrom(COMMANDS[i], takesOf(w, 5, 100)));
    expect(checkDistinctness(templates)).toEqual({ distinct: true, conflicts: [] });
  });

  it('the same word enrolled for two commands is blocked, and the conflict names exactly that pair', () => {
    const templates = [
      templateOf('PLACE', copies(CHON, 1, 5, 0)),
      templateOf('CLUTCH', copies(CHON, 1, 5, 100)),
      templateOf('CANCEL', copies(LIM, 1, 5)),
    ];
    const r = checkDistinctness(templates);
    expect(r.distinct).toBe(false);
    expect(r.conflicts.length).toBe(1);
    expect([...r.conflicts[0].commands].sort()).toEqual(['CLUTCH', 'PLACE']);
    expect(r.conflicts[0].crossDistance).toBeLessThan(r.conflicts[0].minimumDistance);
  });

  it('two renderings of the same word by different utterances are blocked as well', () => {
    const a = templateFrom('PLACE', takesOf(CHON, 5, 100));
    const b = templateFrom('CLUTCH', takesOf(CHON_TWIN, 5, 400));
    const r = checkDistinctness([a, b, templateFrom('CANCEL', takesOf(LIM, 5, 100))]);
    expect(r.distinct).toBe(false);
    expect(r.conflicts.map((c) => [...c.commands].sort().join('+'))).toEqual(['CLUTCH+PLACE']);
  });

  it('identical take sets (cross distance 0, intra distance 0) are still blocked', () => {
    const base = wordMfccs(CHON, 1);
    const same = (command: Command) => templateFrom(command, [base, base, base, base]);
    expect(checkDistinctness([same('PLACE'), same('CLUTCH')]).distinct).toBe(false);
  });

  it('property: the conflict list is exactly the pairs whose cross distance is below DISTINCT_FACTOR x the larger intra distance', () => {
    // Templates are built once per (word, seedStep) and reused across runs: synthesis dominates run time.
    const cache = new Map<string, CommandTemplate>();
    const build = (w: Word, step: number, command: Command): CommandTemplate => {
      const key = `${w.text}#${step}#${command}`;
      let t = cache.get(key);
      if (t === undefined) {
        t = templateFrom(command, takesOf(w, 5, 100 + step * 5 + (w === CHON_TWIN ? 200 : 0)));
        cache.set(key, t);
      }
      return t;
    };
    fc.assert(
      fc.property(fc.subarray([CHON, KHOA, LIM, CHON_TWIN], { minLength: 2, maxLength: 3 }), (words) => {
        const r = checkDistinctness(words.map((w, i) => build(w, 0, COMMANDS[i])));
        for (const c of r.conflicts) expect(c.crossDistance).toBeLessThan(c.minimumDistance);
        expect(r.distinct).toBe(r.conflicts.length === 0);
        // CHON and its twin are the only pair of the same word; every other pair is a different word.
        expect(r.distinct).toBe(!(words.includes(CHON) && words.includes(CHON_TWIN)));
        return true;
      }),
      RUN,
    );
  }, 30000);
});
