// Task 14.2 [test] - @vj/fusion Voice-Rest jaw gesture detector (createJawGestureDetector): silent open-close = PLACE.
// Validates: R10.2 (voice candidates are ignored), R10.3 (no mouth event without a Comfortable_Amplitude),
//            R10.4 (arm 50%, open 250-600 ms, reset 25% for 100 ms, onset at the arm crossing),
//            R10.5 (speech veto from VETO_LEAD_MS before onset to closing, face loss, Work_Zone exit, over-long),
//            R10.6 (progress ring value), R14.3 (face validity), R?-mouth-classifier (Voice-Rest detector).
// Properties: P25 (Jaw_Gesture state machine; boundary jaw 249/250/600/601 ms and reset hold 99/100 ms).
// Interface source: packages/vj-fusion/src/{jaw,types}.ts (ConfirmationDetector, DetectorEvidence, DetectedCandidate),
//   design.md Property 25, ARCHITECTURE-v2 section 4 item 4-5 (veto from gate history, audio gaps never settle,
//   locked-out with typed speech-veto), tasks.md 11.2.
//
// Conventions fixed by the tests (the spec gives durations but not the sampling rule):
//  J1  Evidence arrives in time order, gate observation before the face sample of the same instant. Jaw amplitude is
//      HeadSample.jawOpen as a difference from the mouth-closed baseline, so arm = ARM_FRACTION x comfortable.
//  J2  The opening duration is (time of the first sample below the reset level) - (time of the arm crossing); the
//      arm crossing is the first sample above the arm level and is the candidate onsetMs. So with a 1 ms grid an
//      opening of D ms has D samples at the high level and the first low sample at onset + D.
//  J3  The closing hold is measured from the first sample below the reset level: low samples at +0..+100 (a
//      reopening at +101) commit, low samples at +0..+98 (a reopening at +99) do not. The single case in between
//      (reopening at +100, low samples +0..+99) depends on the sampling convention and is not asserted. The candidate settles only after the audio stream (gate observations, 10 ms
//      hops, throughMs = centerMs) covers [onset - VETO_LEAD_MS, end]; the completed candidate may therefore appear in
//      a gate step, so every update's `completed` is collected.
//  J4  A gate observation with gateOpen true is "a voiced sound" at its centerMs; one such hop inside
//      [onset - VETO_LEAD_MS, closing] vetoes the gesture (inclusive at both ends).
//  J5  Too-short and too-long openings complete as rejections (reasons too-short, too-long); a short or over-long
//      opening never completes with ok true. Over-long: rejected once, not again until the next closing.
//  Not asserted (no spec number): the progress value inside (0, 1).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { ContextId, MonoMs, Rejection } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import { createJawGestureDetector } from '../src/jaw.ts';
import type { ConfirmationDetector, DetectedCandidate, DetectorEvidence, JawParams } from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const V = CONSTANTS.voiceRest;
const ms = (n: number): MonoMs => n as MonoMs;
const CTX: ContextId = 1;
const REV = 3;
const COMFORTABLE = 0.5;
const HIGH = 0.5; // >= arm (0.25) and >= comfortable
const LOW = 0; // < reset (0.125)

const PARAMS: JawParams = {
  armFraction: V.ARM_FRACTION,
  resetFraction: V.RESET_FRACTION,
  jawMinMs: V.JAW_MIN_MS,
  jawMaxMs: V.JAW_MAX_MS,
  jawResetHoldMs: V.JAW_RESET_HOLD_MS,
  vetoLeadMs: V.VETO_LEAD_MS,
};

interface Moment {
  readonly jaw: number;
  readonly faceFound: boolean;
  readonly eligible: boolean;
}
interface Series {
  readonly endMs: number;
  /** Face evidence step in ms (1 for the boundary tests, 5 for the property tests). */
  readonly faceStepMs: number;
  /** Gate observation step in ms (10 = one hop). */
  readonly gateStepMs: number;
  readonly jawAt: (t: number) => number;
  readonly faceAt?: (t: number) => { faceFound: boolean; eligible: boolean };
  readonly speechAt?: (t: number) => boolean;
  /** Gate observations are skipped where this returns true (an audio gap). */
  readonly gateGapAt?: (t: number) => boolean;
  readonly gateFromMs?: number;
}

function faceEvidence(t: number, m: Moment): DetectorEvidence {
  return {
    context: CTX,
    kind: 'face',
    value: {
      context: CTX,
      head: { tMs: ms(t), yawDeg: 0, pitchDeg: 0, jawOpen: m.jaw, mouthStretch: 0, mouthPucker: 0, faceFound: m.faceFound },
      pointer: {
        context: CTX, layoutRevision: REV, tMs: ms(t), raw: { x: t, y: 1 }, aim: { x: t, y: 2 },
        position: { x: t, y: 3 }, targetId: 'canvas', eligible: m.eligible,
      },
    },
  };
}
function gateEvidence(t: number, open: boolean): DetectorEvidence {
  return { context: CTX, kind: 'gate', value: { context: CTX, centerMs: ms(t), throughMs: ms(t), gateOpen: open } };
}

interface Outcome {
  readonly completions: DetectedCandidate[];
  readonly onsets: number[];
  readonly progress: (number | null)[];
}
/** Feeds a whole series in time order (gate before face at the same instant) and collects what the detector reports. */
function run(detector: ConfirmationDetector, s: Series): Outcome {
  const out: Outcome = { completions: [], onsets: [], progress: [] };
  const take = (step: ReturnType<ConfirmationDetector['update']>): void => {
    if (step.completed !== null) out.completions.push(step.completed);
    if (step.onsetMs !== null) out.onsets.push(step.onsetMs);
    out.progress.push(step.jawProgress);
  };
  const gateFrom = s.gateFromMs ?? 0;
  for (let t = 0; t <= s.endMs; t += 1) {
    if (t >= gateFrom && t % s.gateStepMs === 0 && !(s.gateGapAt?.(t) ?? false)) {
      take(detector.update(gateEvidence(t, s.speechAt?.(t) ?? false)));
    }
    if (t % s.faceStepMs === 0) {
      const face = s.faceAt?.(t) ?? { faceFound: true, eligible: true };
      take(detector.update(faceEvidence(t, { jaw: s.jawAt(t), ...face })));
    }
  }
  return out;
}

const OPEN_AT = 400; // leaves 400 ms of audio before the arm crossing (> VETO_LEAD_MS)
/** One opening of `openMs` starting at OPEN_AT, then `lowMs` of closed jaw. */
function singleOpening(openMs: number, lowMs: number, over: Partial<Series> = {}): Series {
  return {
    endMs: OPEN_AT + openMs + lowMs,
    faceStepMs: 1,
    gateStepMs: 10,
    jawAt: (t) => (t >= OPEN_AT && t < OPEN_AT + openMs ? HIGH : LOW),
    ...over,
  };
}
const fresh = (comfortable = COMFORTABLE): ConfirmationDetector => createJawGestureDetector(comfortable, PARAMS);
const accepted = (o: Outcome): DetectedCandidate[] => o.completions.filter((c) => c.ok);
const rejections = (o: Outcome): Rejection[] => o.completions.flatMap((c) => (c.ok ? [] : [c.rejection]));
const reasons = (o: Outcome): string[] => rejections(o).map((r) => r.reason);

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

describe('jaw gesture timing boundaries (Validates: R10.4; Property 25)', () => {
  it('uses ARM_FRACTION 0.5, RESET_FRACTION 0.25, JAW_MIN_MS 250, JAW_MAX_MS 600, JAW_RESET_HOLD_MS 100', () => {
    expect([V.ARM_FRACTION, V.RESET_FRACTION, V.JAW_MIN_MS, V.JAW_MAX_MS, V.JAW_RESET_HOLD_MS]).toEqual([0.5, 0.25, 250, 600, 100]);
  });

  it.each([
    { openMs: 249, commits: false },
    { openMs: 250, commits: true },
    { openMs: 600, commits: true },
    { openMs: 601, commits: false },
  ])('an opening of $openMs ms commits: $commits (jaw 249/250/600/601 ms)', ({ openMs, commits }) => {
    // Feature: vocal-joystick, Property 25: Jaw_Gesture state machine (opening duration boundaries)
    const outcome = run(fresh(), singleOpening(openMs, 600));
    expect(accepted(outcome)).toHaveLength(commits ? 1 : 0);
  });

  it('a commit is one PLACE with source mouth, onset at the arm crossing and end after the closing hold', () => {
    const outcome = run(fresh(), singleOpening(300, 600));
    expect(accepted(outcome)).toHaveLength(1);
    const [c] = accepted(outcome);
    expect(c).toMatchObject({ ok: true, command: 'PLACE', source: 'mouth', onsetMs: OPEN_AT });
    expect(c?.endMs).toBeGreaterThanOrEqual(OPEN_AT + 300 + V.JAW_RESET_HOLD_MS);
    expect(outcome.onsets).toContain(OPEN_AT);
  });

  it('an over-long opening is rejected as too-long exactly once and never commits, even after the closing', () => {
    for (const openMs of [601, 700, 1500]) {
      const outcome = run(fresh(), singleOpening(openMs, 600));
      expect(accepted(outcome)).toHaveLength(0);
      expect(reasons(outcome)).toEqual(['too-long']);
    }
  });

  it('an opening shorter than JAW_MIN_MS never commits (too-short at most once)', () => {
    for (const openMs of [1, 100, 249]) {
      const outcome = run(fresh(), singleOpening(openMs, 600));
      expect(accepted(outcome)).toHaveLength(0);
      expect(reasons(outcome).filter((r) => r !== 'too-short')).toEqual([]);
    }
  });

  it('the reset hold needs JAW_RESET_HOLD_MS: low from +0 to +100 ms commits, reopening at +99 ms does not', () => {
    // Feature: vocal-joystick, Property 25: below RESET_FRACTION for at least 100 ms
    const openMs = 300;
    const reopenedAfter = (lowMs: number): Series => ({
      endMs: OPEN_AT + openMs + lowMs + 700 + 600,
      faceStepMs: 1,
      gateStepMs: 10,
      // open 300, low `lowMs`, then open again for 700 ms (over-long under every reading), then closed.
      jawAt: (t) =>
        (t >= OPEN_AT && t < OPEN_AT + openMs) || (t >= OPEN_AT + openMs + lowMs && t < OPEN_AT + openMs + lowMs + 700) ? HIGH : LOW,
    });
    expect(accepted(run(fresh(), reopenedAfter(99)))).toHaveLength(0);
    expect(accepted(run(fresh(), reopenedAfter(101)))).toHaveLength(1);
  });

  it('an opening that stays between the reset and arm levels never commits (no closing, no arming)', () => {
    const outcome = run(fresh(), { ...singleOpening(300, 600), jawAt: () => 0.15 }); // above reset 0.125, below arm 0.25
    expect(accepted(outcome)).toHaveLength(0);
    expect(outcome.onsets).toHaveLength(0);
  });
});

describe('jaw gesture state machine over generated attempts (Validates: R10.4; Property 25)', () => {
  const OPEN_CHOICES = [120, 200, 235, 265, 300, 450, 580, 620, 700, 800] as const;
  const attemptsArb = fc.array(fc.constantFrom(...OPEN_CHOICES), { minLength: 1, maxLength: 4 });
  const GAP = 500;
  const FIRST = 400;

  function seriesFor(opens: readonly number[]): { series: Series; starts: number[] } {
    const starts: number[] = [];
    let t = FIRST;
    for (const open of opens) {
      starts.push(t);
      t += open + GAP;
    }
    const intervals = opens.map((open, i) => [starts[i] as number, (starts[i] as number) + open] as const);
    return {
      starts,
      series: {
        endMs: t + 200,
        faceStepMs: 5,
        gateStepMs: 10,
        jawAt: (x) => (intervals.some(([a, b]) => x >= a && x < b) ? HIGH : LOW),
      },
    };
  }
  const expectedCommits = (opens: readonly number[], starts: readonly number[]): number[] =>
    starts.filter((_, i) => (opens[i] as number) >= V.JAW_MIN_MS && (opens[i] as number) <= V.JAW_MAX_MS);

  it('commits exactly the attempts that open for 250-600 ms, with onset at the arm crossing, and never twice for one attempt', () => {
    // Feature: vocal-joystick, Property 25: Jaw_Gesture state machine
    fc.assert(
      fc.property(attemptsArb, (opens) => {
        const { series, starts } = seriesFor(opens);
        const outcome = run(fresh(), series);
        const committedOnsets = accepted(outcome).map((c) => c.onsetMs as number);
        const seen = new Set<number>();
        const noDuplicates = outcome.completions.every((c) => !seen.has(c.onsetMs) && seen.add(c.onsetMs));
        return JSON.stringify(committedOnsets) === JSON.stringify(expectedCommits(opens, starts)) && noDuplicates;
      }),
      FC,
    );
  });

  it('every jawProgress is null or inside [0, 1], and it is null before the first arm crossing', () => {
    // Feature: vocal-joystick, Property 25 / R10.6: progress ring value
    fc.assert(
      fc.property(attemptsArb, (opens) => {
        const { series } = seriesFor(opens);
        const outcome = run(fresh(), series);
        return outcome.progress.every((p) => p === null || (p >= 0 && p <= 1));
      }),
      FC,
    );
    const idle = run(fresh(), { ...singleOpening(300, 600), jawAt: () => LOW });
    expect(idle.progress.every((p) => p === null)).toBe(true);
  });

  it('progress is a number while the opening is in progress and does not decrease until the candidate ends', () => {
    const progressByTime: (number | null)[] = [];
    const detector = fresh();
    const series = singleOpening(500, 600, { faceStepMs: 10 });
    for (let t = 0; t <= series.endMs; t += 10) {
      detector.update(gateEvidence(t, false));
      const step = detector.update(faceEvidence(t, { jaw: series.jawAt(t), faceFound: true, eligible: true }));
      if (t >= OPEN_AT + 10 && t < OPEN_AT + 500) progressByTime.push(step.jawProgress);
    }
    expect(progressByTime.every((p) => typeof p === 'number')).toBe(true);
    const numbers = progressByTime as number[];
    expect(numbers.every((p, i) => i === 0 || p >= (numbers[i - 1] as number))).toBe(true);
  });

  it('negative control: a detector that commits any opening of 100 ms or more is falsified by the generator', () => {
    expect(
      isFalsified(attemptsArb, (opens) => {
        const { starts } = seriesFor(opens);
        const mutant = starts.filter((_, i) => (opens[i] as number) >= 100 && (opens[i] as number) <= V.JAW_MAX_MS);
        return JSON.stringify(mutant) === JSON.stringify(expectedCommits(opens, starts));
      }),
    ).toBe(true);
  });

  it('is deterministic: a second detector gives the same result, and reset() restores the initial behaviour', () => {
    const { series } = seriesFor([300, 700, 450]);
    const first = run(fresh(), series);
    const second = run(fresh(), series);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));

    const detector = fresh();
    run(detector, series);
    detector.reset();
    expect(JSON.stringify(run(detector, series))).toBe(JSON.stringify(first));
  });
});

describe('speech veto (Validates: R10.5; Property 25)', () => {
  const OPEN_MS = 300;
  const LEAD = V.VETO_LEAD_MS;
  const closingStart = OPEN_AT + OPEN_MS;
  const withSpeech = (from: number, to: number): Series =>
    singleOpening(OPEN_MS, 600, { gateStepMs: 1, speechAt: (t) => t >= from && t <= to });
  const vetoed = (o: Outcome): boolean =>
    accepted(o).length === 0 && rejections(o).some((r) => r.reason === 'locked-out' && r.detail === 'speech-veto');

  it('VETO_LEAD_MS is 300 ms', () => {
    expect(V.VETO_LEAD_MS).toBe(300);
  });

  it('a voiced sound at onset - 300 ms vetoes the gesture as locked-out/speech-veto; at onset - 301 ms it does not', () => {
    // Feature: vocal-joystick, Property 25: veto from VETO_LEAD_MS before onset
    const touching = run(fresh(), withSpeech(OPEN_AT - LEAD - 30, OPEN_AT - LEAD));
    expect(vetoed(touching)).toBe(true);
    const before = run(fresh(), withSpeech(OPEN_AT - LEAD - 30, OPEN_AT - LEAD - 1));
    expect(accepted(before)).toHaveLength(1);
    expect(rejections(before)).toEqual([]);
  });

  it('a voiced sound during the opening or during the closing hold vetoes the gesture', () => {
    expect(vetoed(run(fresh(), withSpeech(OPEN_AT + 100, OPEN_AT + 140)))).toBe(true);
    expect(vetoed(run(fresh(), withSpeech(closingStart + 20, closingStart + 50)))).toBe(true);
    expect(vetoed(run(fresh(), withSpeech(OPEN_AT - 100, OPEN_AT - 80)))).toBe(true);
  });

  it('a voiced sound after the closing hold has completed does not undo the commit', () => {
    const outcome = run(fresh(), withSpeech(closingStart + V.JAW_RESET_HOLD_MS + 20, closingStart + V.JAW_RESET_HOLD_MS + 200));
    expect(accepted(outcome)).toHaveLength(1);
    expect(accepted(outcome)[0]?.onsetMs).toBe(OPEN_AT);
  });

  it('property: a sound anywhere in [onset - 300, closing] vetoes, a sound strictly outside does not', () => {
    // Feature: vocal-joystick, Property 25: speech veto window
    const lastVetoMs = closingStart + V.JAW_RESET_HOLD_MS;
    fc.assert(
      fc.property(fc.integer({ min: 20, max: OPEN_AT + OPEN_MS + 500 }), (centre) => {
        const outcome = run(fresh(), withSpeech(centre, centre + 10));
        const inside = centre + 10 >= OPEN_AT - LEAD && centre <= lastVetoMs - 10;
        const outside = centre + 10 < OPEN_AT - LEAD || centre > lastVetoMs + 10;
        if (inside) return vetoed(outcome);
        if (outside) return accepted(outcome).length === 1;
        return true; // edge band around the closing hold end is a convention (J3), not asserted
      }),
      FC,
    );
  });
});

describe('audio coverage (Validates: R10.5, R3.8; Property 25)', () => {
  it('without gate observations the gesture never commits', () => {
    const outcome = run(fresh(), singleOpening(300, 600, { gateFromMs: 1_000_000 }));
    expect(accepted(outcome)).toHaveLength(0);
  });

  it('an audio gap inside [onset - VETO_LEAD_MS, closing] never settles into a commit', () => {
    // Feature: vocal-joystick, Property 25: audio gaps never settle
    for (const [from, to] of [[OPEN_AT - 200, OPEN_AT - 150], [OPEN_AT + 100, OPEN_AT + 160], [OPEN_AT + 300, OPEN_AT + 380]]) {
      const outcome = run(fresh(), singleOpening(300, 600, { gateGapAt: (t) => t >= (from as number) && t <= (to as number) }));
      expect(accepted(outcome)).toHaveLength(0);
    }
  });

  it('audio that starts after onset - VETO_LEAD_MS cannot vouch for the lead window, so no commit', () => {
    const outcome = run(fresh(), singleOpening(300, 600, { gateFromMs: OPEN_AT - V.VETO_LEAD_MS + 50 }));
    expect(accepted(outcome)).toHaveLength(0);
  });

  it('negative control: the same opening with full audio coverage commits', () => {
    expect(accepted(run(fresh(), singleOpening(300, 600)))).toHaveLength(1);
  });
});

describe('face loss and Work_Zone exit (Validates: R10.5, R14.3; Property 25)', () => {
  it('a lost face or a Work_Zone exit during the opening cancels it: no commit, a face-invalid rejection', () => {
    // Feature: vocal-joystick, Property 25: a lost face or a Work_Zone exit rejects the gesture
    const cases = [
      { faceFound: false, eligible: false },
      { faceFound: true, eligible: false },
    ];
    for (const lost of cases) {
      const outcome = run(
        fresh(),
        singleOpening(300, 600, { faceAt: (t) => (t >= OPEN_AT + 100 && t < OPEN_AT + 110 ? lost : { faceFound: true, eligible: true }) }),
      );
      expect(accepted(outcome)).toHaveLength(0);
      expect(reasons(outcome)).toContain('face-invalid');
    }
  });

  it('a lost face during the closing hold also cancels the commit', () => {
    const closing = OPEN_AT + 300;
    const outcome = run(
      fresh(),
      singleOpening(300, 600, { faceAt: (t) => (t >= closing + 40 && t < closing + 60 ? { faceFound: false, eligible: false } : { faceFound: true, eligible: true }) }),
    );
    expect(accepted(outcome)).toHaveLength(0);
  });

  it('a gesture that starts after the face returns commits normally (the loss does not poison later gestures)', () => {
    const series: Series = {
      endMs: 3000,
      faceStepMs: 1,
      gateStepMs: 10,
      jawAt: (t) => (t >= 400 && t < 500) || (t >= 1500 && t < 1800) ? HIGH : LOW,
      faceAt: (t) => (t >= 450 && t < 700 ? { faceFound: false, eligible: false } : { faceFound: true, eligible: true }),
    };
    const outcome = run(fresh(), series);
    expect(accepted(outcome).map((c) => c.onsetMs)).toEqual([1500]);
  });
});

describe('voice candidates and missing calibration (Validates: R10.2, R10.3; Property 24)', () => {
  it('voice-onset and voice-end evidence never produce a completed candidate in the jaw detector', () => {
    const detector = fresh();
    const onset = detector.update({ context: CTX, kind: 'voice-onset', onsetMs: ms(1000) });
    const end = detector.update({
      context: CTX,
      kind: 'voice-end',
      candidate: { onsetSample: 16_000, endSample: 18_400, ok: true, command: 'PLACE' },
      onsetMs: ms(1000),
      endMs: ms(1150),
    });
    expect(onset.completed).toBeNull();
    expect(end.completed).toBeNull();
  });

  it.each([0, -1, Number.NaN])('with Comfortable_Amplitude %s no mouth command is ever emitted', (comfortable) => {
    // Feature: vocal-joystick, Property 24: no valid mouth baseline, no Command_Event
    const outcome = run(fresh(comfortable), singleOpening(300, 600));
    expect(accepted(outcome)).toHaveLength(0);
  });

  it('a larger Comfortable_Amplitude raises the arm level: an opening of 0.3 arms at 0.5 but not at 1.0', () => {
    const half: Series = { ...singleOpening(300, 600), jawAt: (t) => (t >= OPEN_AT && t < OPEN_AT + 300 ? 0.3 : LOW) };
    expect(accepted(run(fresh(0.5), half))).toHaveLength(1);
    expect(accepted(run(fresh(1.0), half))).toHaveLength(0);
  });
});
