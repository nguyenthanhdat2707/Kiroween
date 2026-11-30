// Sub-task 21.4 [test] - Runtime template matcher (docs/spec-debate/DESIGN-sound-enrollment.md "Mechanism" 6).
// Property M1: held-out takes of an enrolled word return that command.   Property M2: an unrelated sound is unknown-sound.
// Property M3: ambiguous within the margin.                               Property M4: result invariants and order sensitivity.
// Interface (packages/vj-dsp/src/templateMatcher.ts): matchTemplates(take: MfccSequence, templates: CommandTemplate[]) ->
//   { ok: true, command, distance, secondBestDistance } | { ok: false, reason: 'unknown-sound' | 'ambiguous',
//     closestCommand: Command | null, distance, secondBestDistance }.
//   Accept only when distance <= the closest command's rejectThreshold and the best other command is at least MARGIN_FACTOR
//   (1.2) times further; an empty take or an empty template list is unknown-sound (stay still rather than guess).
// Templates here are built in the test (fixtures/templates.ts) from dtwDistance, the leave-one-out rule of the design, so
// matcher results do not depend on the enrollment state machine; one integration test goes through createEnrollment.

import { describe, expect, it, vi } from 'vitest';
import * as fc from 'fast-check';
import { CONSTANTS, createEnrollment, matchTemplates } from '../src/index.ts';
import type { Command, CommandTemplate, Mfcc12 } from '../src/index.ts';
import { CHON, KHOA, LIM, mfccs, shh, sweep, takesOf, withChannelOffset, wordMfccs } from './fixtures/words.ts';
import type { Word } from './fixtures/words.ts';
import { jittered, templateFrom } from './fixtures/templates.ts';

const RUN = { numRuns: 100, seed: 20261129 } as const;
// Word synthesis (about 50 ms per take) dominates run time; allow for a loaded machine.
vi.setConfig({ testTimeout: 60000 });
const MARGIN = CONSTANTS.enroll.MARGIN_FACTOR;
const COMMANDS: readonly Command[] = ['PLACE', 'CLUTCH', 'CANCEL'];
const WORDS: readonly Word[] = [CHON, KHOA, LIM];
// Enrolled takes use utterance seeds 100-104; held-out takes below use other seeds (the property domain is 1000-1011).
const TEMPLATES: readonly CommandTemplate[] = WORDS.map((w, i) => templateFrom(COMMANDS[i], takesOf(w, 5, 100)));
const HELD_OUT = fc.integer({ min: 1000, max: 1011 });
const byCommand = (c: Command): CommandTemplate => TEMPLATES[COMMANDS.indexOf(c)];

describe('constants (Validates: design "Initial constants")', () => {
  it('D_REJECT_FACTOR 1.5, MARGIN_FACTOR 1.2, D_REJECT_PERCENTILE 0.95', () => {
    expect([CONSTANTS.enroll.D_REJECT_FACTOR, MARGIN, CONSTANTS.enroll.D_REJECT_PERCENTILE]).toEqual([1.5, 1.2, 0.95]);
  });
});

describe('Property M1: held-out takes return the right command (Validates: design "Mechanism" 6)', () => {
  // Feature: sound-enrollment, Property M1: held-out takes
  it('property: a held-out utterance of each enrolled word is accepted as that word\'s command', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), HELD_OUT, (w, seed) => {
        const r = matchTemplates(wordMfccs(WORDS[w], seed), TEMPLATES);
        expect(r.ok).toBe(true);
        if (r.ok) expect(r.command).toBe(COMMANDS[w]);
        return true;
      }),
      RUN,
    );
  });

  it('property: no held-out utterance is ever accepted as a different command (zero wrong-command acceptances)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), HELD_OUT, (w, seed) => {
        const r = matchTemplates(wordMfccs(WORDS[w], seed), TEMPLATES);
        if (r.ok) expect(r.command).toBe(COMMANDS[w]);
        return true;
      }),
      RUN,
    );
  });

  it('property: a constant channel offset (another microphone or room) does not change the answer (cepstral mean normalisation)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), HELD_OUT, fc.double({ min: -6, max: 6, noNaN: true }), (w, seed, offset) => {
        const r = matchTemplates(withChannelOffset(wordMfccs(WORDS[w], seed), offset), TEMPLATES);
        expect(r.ok).toBe(true);
        if (r.ok) expect(r.command).toBe(COMMANDS[w]);
        return true;
      }),
      RUN,
    );
  });

  it('every enrolled take of every word matches its own command with distance 0 and the other commands far away', () => {
    for (const [i, template] of TEMPLATES.entries()) {
      for (const take of takesOf(WORDS[i], 5, 100)) {
        const r = matchTemplates(take, TEMPLATES);
        expect(r.ok).toBe(true);
        if (r.ok) {
          expect(r.command).toBe(template.command);
          expect(r.distance).toBe(0);
          expect(r.secondBestDistance).toBeGreaterThan(5);
        }
      }
    }
  });

  it('integration: templates built by createEnrollment from near-identical takes recognise those takes', () => {
    const built = WORDS.map((w, i) => {
      const e = createEnrollment(COMMANDS[i]);
      for (let k = 0; k < 5; k++) e.addTake(jittered(wordMfccs(w, 7), k));
      const t = e.buildTemplate();
      if (t === null) throw new Error('enrollment incomplete');
      return t;
    });
    WORDS.forEach((w, i) => {
      const r = matchTemplates(jittered(wordMfccs(w, 7), 50), built);
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.command).toBe(COMMANDS[i]);
    });
  });

  it('realistic integration: templates enrolled from five different utterances recognise held-out utterances', () => {
    // Expected to fail while CONSIST_ABS (0.8) rejects same-word utterances during enrollment (see enrollment.test.ts).
    const built = WORDS.map((w, i) => {
      const e = createEnrollment(COMMANDS[i]);
      for (const t of takesOf(w, 5, 100)) e.addTake(t);
      const t = e.buildTemplate();
      if (t === null) throw new Error('enrollment incomplete: fewer than the minimum number of consistent takes');
      return t;
    });
    WORDS.forEach((w, i) => {
      const r = matchTemplates(wordMfccs(w, 1000), built);
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.command).toBe(COMMANDS[i]);
    });
  });
});

describe('Property M2: an unrelated sound is unknown-sound (Validates: design "Mechanism" 6a, new reason unknown-sound)', () => {
  // Feature: sound-enrollment, Property M2: unknown sound
  it('property: band-limited noise ("shh") and a tone sweep are rejected as unknown-sound, never mapped to a command', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12 }), fc.constantFrom('shh', 'sweep'), (seed, kind) => {
        const r = matchTemplates(mfccs(kind === 'shh' ? shh(seed) : sweep(seed)), TEMPLATES);
        expect(r.ok).toBe(false);
        if (!r.ok) {
          expect(r.reason).toBe('unknown-sound');
          expect(r.distance).toBeGreaterThan(byCommand(r.closestCommand ?? 'PLACE').rejectThreshold);
        }
        return true;
      }),
      RUN,
    );
  });

  it('a take of a word that was not enrolled (a fourth word) is not accepted as one of the three commands', () => {
    // "lim" is not enrolled here: templates only for chọn and khóa.
    const twoOnly = TEMPLATES.slice(0, 2);
    for (let seed = 1000; seed < 1012; seed++) {
      const r = matchTemplates(wordMfccs(LIM, seed), twoOnly);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reason).toBe('unknown-sound');
    }
  });

  it('a take that is close to a command but beyond its reject threshold is unknown-sound (threshold boundary)', () => {
    const base = TEMPLATES[0];
    const q = wordMfccs(CHON, 1000);
    const ok = matchTemplates(q, [base, TEMPLATES[1], TEMPLATES[2]]);
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    const tight: CommandTemplate = { ...base, rejectThreshold: ok.distance * 0.99 };
    const loose: CommandTemplate = { ...base, rejectThreshold: ok.distance * 1.01 };
    const rejected = matchTemplates(q, [tight, TEMPLATES[1], TEMPLATES[2]]);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.reason).toBe('unknown-sound');
    expect(matchTemplates(q, [loose, TEMPLATES[1], TEMPLATES[2]]).ok).toBe(true);
  });

  it('empty take and empty template list are unknown-sound with no closest command, not a crash', () => {
    const e = matchTemplates([], TEMPLATES);
    expect(e.ok).toBe(false);
    if (!e.ok) expect(e.reason).toBe('unknown-sound');
    const none = matchTemplates(wordMfccs(CHON, 1000), []);
    expect(none.ok).toBe(false);
    if (!none.ok) {
      expect(none.reason).toBe('unknown-sound');
      expect(none.closestCommand).toBeNull();
    }
  });
});

describe('Property M3: ambiguous within the margin (Validates: design "Mechanism" 6b, new reason ambiguous)', () => {
  // Feature: sound-enrollment, Property M3: margin
  // PLACE and CLUTCH enrolled with the same utterances (perturbed by 0.01): the two best distances differ by < 1 %.
  const base = takesOf(CHON, 5, 100);
  const twinA = templateFrom('PLACE', base);
  const twinB = templateFrom('CLUTCH', base.map((t, i) => jittered(t, i, 0.01)));

  it('property: a held-out take of the shared word is ambiguous, names a twin as closest, and is never accepted', () => {
    fc.assert(
      fc.property(HELD_OUT, (seed) => {
        const r = matchTemplates(wordMfccs(CHON, seed), [twinA, twinB]);
        expect(r.ok).toBe(false);
        if (!r.ok) {
          expect(r.reason).toBe('ambiguous');
          expect(['PLACE', 'CLUTCH']).toContain(r.closestCommand);
          expect(r.secondBestDistance).toBeLessThan(MARGIN * r.distance);
        }
        return true;
      }),
      RUN,
    );
  });

  it('negative control: with a clearly different second command the same take is accepted', () => {
    const r = matchTemplates(wordMfccs(CHON, 1000), [twinA, TEMPLATES[1], TEMPLATES[2]]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.secondBestDistance).toBeGreaterThanOrEqual(MARGIN * r.distance);
  });

  it('margin boundary: the best command is accepted exactly when the runner-up is at least MARGIN_FACTOR times further', () => {
    const q = wordMfccs(CHON, 1000);
    // Two real runner-ups bracket the margin: a twin command (ratio ~1.0) and a different word (ratio >> 1.2).
    const near = matchTemplates(q, [twinA, twinB]);
    const far = matchTemplates(q, [twinA, TEMPLATES[2]]);
    expect(near.ok).toBe(false);
    expect(far.ok).toBe(true);
    if (!near.ok && far.ok) {
      expect(near.secondBestDistance / near.distance).toBeLessThan(MARGIN);
      expect(far.secondBestDistance / far.distance).toBeGreaterThanOrEqual(MARGIN);
    }
  });
});

describe('Property M4: result invariants and order sensitivity (Validates: design "Mechanism" 6, "Why a new matcher")', () => {
  // Feature: sound-enrollment, Property M4: invariants
  it('property: every result is consistent with its own fields (ok => within threshold and margin; reject reasons explain why)', () => {
    const queries = (seed: number, kind: number): readonly (readonly Mfcc12[])[] => [
      wordMfccs(WORDS[kind % 3], seed),
      kind % 2 === 0 ? mfccs(shh(seed)) : mfccs(sweep(seed)),
      [...wordMfccs(WORDS[kind % 3], seed)].reverse(),
    ];
    fc.assert(
      fc.property(HELD_OUT, fc.integer({ min: 0, max: 5 }), (seed, kind) => {
        for (const q of queries(seed, kind)) {
          const r = matchTemplates(q, TEMPLATES);
          expect(r.distance).toBeGreaterThanOrEqual(0);
          expect(r.secondBestDistance).toBeGreaterThanOrEqual(r.distance);
          if (r.ok) {
            expect(r.distance).toBeLessThanOrEqual(byCommand(r.command).rejectThreshold);
            expect(r.secondBestDistance).toBeGreaterThanOrEqual(MARGIN * r.distance);
          } else if (r.reason === 'ambiguous') {
            expect(r.closestCommand).not.toBeNull();
            expect(r.secondBestDistance).toBeLessThan(MARGIN * r.distance);
          } else if (r.closestCommand !== null) {
            expect(r.distance).toBeGreaterThan(byCommand(r.closestCommand).rejectThreshold);
          }
        }
        return true;
      }),
      RUN,
    );
  });

  it('property: the order of sounds matters - a time-reversed utterance is never accepted as the command of the forward word', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), HELD_OUT, (w, seed) => {
        const r = matchTemplates([...wordMfccs(WORDS[w], seed)].reverse(), TEMPLATES);
        expect(r.ok).toBe(false);
        return true;
      }),
      RUN,
    );
  });

  it('is a pure function of its inputs: repeated calls give identical results and do not mutate templates or take', () => {
    const q = wordMfccs(KHOA, 1003);
    const snapshot = JSON.stringify([TEMPLATES, q]);
    const a = matchTemplates(q, TEMPLATES);
    const b = matchTemplates(q, TEMPLATES);
    expect(b).toEqual(a);
    expect(JSON.stringify([TEMPLATES, q])).toBe(snapshot);
  });

  it('the order of templates in the list does not change the answer', () => {
    const q = wordMfccs(LIM, 1005);
    const a = matchTemplates(q, TEMPLATES);
    const b = matchTemplates(q, [...TEMPLATES].reverse());
    expect(b.ok).toBe(a.ok);
    if (a.ok && b.ok) expect(b.command).toBe(a.command);
  });
});
