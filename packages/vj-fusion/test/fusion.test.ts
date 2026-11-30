// Task 5.3 [test] - @vj/fusion candidate fusion: mouth evidence, face validity, latch, one decision per candidate.
// Validates: R14.3, R14.4 (face-invalid / no-mouth, per-command channels, 25% motion), R14.5 (one event per
//            accepted candidate, none per rejected), R14.6 (latched and raw positions recorded, stale context rejects),
//            R14.10 (one reason per rejection, first failing in REJECTION_ORDER), R5.8 (latch sweep 0/100/150 ms).
// Properties: P27 (fusion rejection), P28 (one event per candidate, one reason per rejection),
//             P29 (latch positions; exactly-once across resets for createFusion).
// Interface source: packages/vj-fusion/src/{fusion,types}.ts, ARCHITECTURE-v2 sections 2-4.
// TODO: enable describe 'fuseCandidate: CLUTCH and CANCEL accept any mouth channel (impl 10.2)' in task 10.2 (Paired: 14.x).
//       It is describe.skip until then because its behaviour belongs to task 10.2, not the Day-1 gate.
//
// Scenario geometry (all times on a 25 ms grid): onset 2000, voiced end 2150, commit 2250. Face observations and
// pointer samples cover 1700..2450. Mouth baseline is zero so the motion rule reads the same whether or not the
// implementation subtracts the baseline; Comfortable_Amplitude is 0.5 per channel, so the 25% rule is 0.125 exactly.
//
// Expected-failing notes for the implementer:
//  - CLUTCH ("ee") and CANCEL ("oo") accept any mouth channel (P27); that rule lands with impl 10.2, so those
//    cases are grouped in a describe named "(impl 10.2)".
//  - Review docs/evidence/reviews/20261130T154935-4.2.json finding 1: the createFusion-level describe
//    'createFusion with a mouth profile' builds the fusion through its public factory with
//    FusionConfig.mouthBaseline / comfortableAmplitude and drives a voiced candidate end to end. It fails until
//    the 4.2 fix makes resolve() use the mouth profile from the config.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CandidateId, Command, ContextId, MonoMs, Mouth, Rejection, RejectionReason, TargetId } from '@vj/contracts';
import { CONSTANTS, REJECTION_ORDER } from '@vj/dsp';
import type { CommandCandidate } from '@vj/dsp';
import type { HeadSample } from '@vj/vision';
import { createFusion, fuseCandidate } from '../src/fusion.ts';
import type {
  CandidateEvidence,
  Decision,
  DetectedCandidate,
  FaceObservation,
  FusionConfig,
  FusionStep,
  GateObservation,
  PointerSample,
} from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const ms = (n: number): MonoMs => n as MonoMs;
const F = CONSTANTS.fusion;

const CTX: ContextId = 1;
const REV = 3;
const ID: CandidateId = 7;
const ONSET = 2000;
const END = 2150;
const COMMIT = 2250;
const STEP = 25;

const CFG: FusionConfig = {
  latchLeadMs: F.LATCH_LEAD_MS,
  pointerFreshMs: F.POINTER_FRESH_MS,
  latchHoldMs: F.LATCH_HOLD_MS,
  mouthWindowMs: F.MOUTH_WINDOW_MS,
  channelMotionFraction: F.CHANNEL_MOTION_FRACTION,
  faceLookaheadGraceMs: F.FACE_LOOKAHEAD_GRACE_MS,
  commandLockoutMs: CONSTANTS.burst.COMMAND_LOCKOUT_MS,
};
const ZERO_MOUTH: Mouth = { jawOpen: 0, mouthStretch: 0, mouthPucker: 0 };
const COMFORTABLE: Mouth = { jawOpen: 0.5, mouthStretch: 0.5, mouthPucker: 0.5 };
const MOUTH_KEYS = ['jawOpen', 'mouthStretch', 'mouthPucker'] as const;
type Channel = (typeof MOUTH_KEYS)[number];

const grid = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let t = from; t <= to; t += STEP) out.push(t);
  return out;
};

const rawAt = (t: number) => ({ x: t / 10, y: t / 20 });
const aimAt = (t: number) => ({ x: t / 10 + 1, y: t / 20 + 1 });
const positionAt = (t: number) => ({ x: t / 10 + 2, y: t / 20 + 2 });
/** The sample at 1900 (the default latch lookup) sits on a control target so the sweep also changes the target. */
const targetAt = (t: number): TargetId => (t === 1900 ? 'control:undo' : 'canvas');

function pointerSample(t: number, context: ContextId, layoutRevision: number, eligible: boolean): PointerSample {
  return {
    context,
    layoutRevision,
    tMs: ms(t),
    raw: rawAt(t),
    aim: aimAt(t),
    position: positionAt(t),
    targetId: targetAt(t),
    eligible,
  };
}
function headSample(t: number, mouth: Mouth, faceFound: boolean): HeadSample {
  return { tMs: ms(t), yawDeg: 0, pitchDeg: 0, ...mouth, faceFound };
}
function faceObservation(t: number, mouth: Mouth, faceFound: boolean, context: ContextId = CTX): FaceObservation {
  return { context, head: headSample(t, mouth, faceFound), pointer: pointerSample(t, context, REV, faceFound) };
}
function gateObservation(t: number): GateObservation {
  return { context: CTX, centerMs: ms(t), throughMs: ms(t), gateOpen: t >= ONSET && t <= END };
}

interface Scenario {
  /** Mouth value at an observation time (default: all channels 0). */
  readonly mouthAt?: (t: number) => Mouth;
  /** Observation times at which the face is invalid (also makes the pointer sample ineligible). */
  readonly invalidAt?: readonly number[];
  readonly pointerContext?: ContextId;
  readonly pointerRevision?: number;
  readonly noPointers?: boolean;
  readonly noFaces?: boolean;
}
function evidenceFor(s: Scenario = {}): CandidateEvidence {
  const mouthAt = s.mouthAt ?? ((): Mouth => ZERO_MOUTH);
  const invalid = new Set(s.invalidAt ?? []);
  const pointerHistory = s.noPointers
    ? []
    : grid(1000, 2450).map((t) => pointerSample(t, s.pointerContext ?? CTX, s.pointerRevision ?? REV, !invalid.has(t)));
  const faceHistory = s.noFaces ? [] : grid(1700, 2450).map((t) => faceObservation(t, mouthAt(t), !invalid.has(t)));
  return {
    id: ID,
    context: CTX,
    layoutRevision: REV,
    tMs: ms(COMMIT),
    pointerHistory,
    faceHistory,
    gateHistory: grid(1700, 2450).map(gateObservation),
    mouthBaseline: ZERO_MOUTH,
    comfortableAmplitude: COMFORTABLE,
  };
}
/** A single peak on one channel at one observation time. */
const peak = (channel: Channel, value: number, atMs: number) => (t: number): Mouth =>
  t === atMs ? { ...ZERO_MOUTH, [channel]: value } : ZERO_MOUTH;

function voiceCandidate(command: Command): DetectedCandidate {
  return { onsetMs: ms(ONSET), endMs: ms(END), source: 'voice', ok: true, command };
}
function rejectedCandidate(rejection: Rejection): DetectedCandidate {
  return { onsetMs: ms(ONSET), endMs: ms(END), source: 'voice', ok: false, rejection };
}
const decide = (command: Command, s: Scenario = {}, config: FusionConfig = CFG): Decision =>
  fuseCandidate(voiceCandidate(command), evidenceFor(s), config);

function commandEvent(d: Decision) {
  if (d.kind !== 'command') throw new Error(`expected a command decision, got rejection ${JSON.stringify(d.rejection)}`);
  return d.event;
}
const reasonOf = (d: Decision): RejectionReason | null => (d.kind === 'rejected' ? d.rejection.reason : null);

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

describe('fuseCandidate: PLACE needs jawOpen motion (Validates: R14.3, R14.4; Property 27)', () => {
  it('accepts a PLACE with a jawOpen peak at the onset', () => {
    // Feature: vocal-joystick, Property 27: Fusion rejection
    const d = decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET) });
    expect(commandEvent(d)).toMatchObject({ id: ID, context: CTX, layoutRevision: REV, tMs: COMMIT, onsetMs: ONSET, command: 'PLACE', source: 'voice' });
  });

  it('rejects no-mouth when nothing moved, and when only mouthStretch or mouthPucker moved', () => {
    expect(reasonOf(decide('PLACE'))).toBe('no-mouth');
    expect(reasonOf(decide('PLACE', { mouthAt: peak('mouthStretch', 0.5, ONSET) }))).toBe('no-mouth');
    expect(reasonOf(decide('PLACE', { mouthAt: peak('mouthPucker', 0.5, ONSET) }))).toBe('no-mouth');
  });

  it('threshold is 25% of the Comfortable_Amplitude: 0.125 accepts, 0.124 rejects', () => {
    expect(decide('PLACE', { mouthAt: peak('jawOpen', 0.125, ONSET) }).kind).toBe('command');
    expect(reasonOf(decide('PLACE', { mouthAt: peak('jawOpen', 0.124, ONSET) }))).toBe('no-mouth');
  });

  it('the window is onset +-200 ms inclusive: peaks at -200/+200 count, at -225/+225 do not', () => {
    expect(decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET - 200) }).kind).toBe('command');
    expect(decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET + 200) }).kind).toBe('command');
    expect(reasonOf(decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET - 225) }))).toBe('no-mouth');
    expect(reasonOf(decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET + 225) }))).toBe('no-mouth');
  });

  // Oracle shared by the property and its negative controls.
  const outcome = (thousandths: number, offsetMs: number, strict = false, halfWindow = 200): boolean =>
    Math.abs(offsetMs) <= halfWindow && (strict ? thousandths > 125 : thousandths >= 125);
  const peakArb = fc.oneof(
    {
      weight: 3,
      arbitrary: fc.record({
        thousandths: fc.constantFrom(124, 125, 126),
        offsetMs: fc.constantFrom(-225, -200, 0, 200, 225),
      }),
    },
    {
      weight: 1,
      arbitrary: fc.record({
        thousandths: fc.integer({ min: 0, max: 1000 }),
        offsetMs: fc.integer({ min: -12, max: 12 }).map((n) => n * STEP),
      }),
    },
  );

  it('Property 27: for any peak size and time, PLACE is accepted iff the jawOpen peak is >= 25% inside the window, else no-mouth', () => {
    fc.assert(
      fc.property(peakArb, ({ thousandths, offsetMs }) => {
        const d = decide('PLACE', { mouthAt: peak('jawOpen', thousandths / 1000, ONSET + offsetMs) });
        const expected = outcome(thousandths, offsetMs);
        return expected ? d.kind === 'command' : reasonOf(d) === 'no-mouth';
      }),
      FC,
    );
  });

  it('negative control: a strict (>) threshold mutant and a +-300 ms window mutant are both caught', () => {
    expect(isFalsified(peakArb, ({ thousandths, offsetMs }) => outcome(thousandths, offsetMs, true) === outcome(thousandths, offsetMs))).toBe(true);
    expect(isFalsified(peakArb, ({ thousandths, offsetMs }) => outcome(thousandths, offsetMs, false, 300) === outcome(thousandths, offsetMs))).toBe(true);
  });
});

// enable in task 10.2 (Paired: 14.x)
describe.skip('fuseCandidate: CLUTCH and CANCEL accept any mouth channel (impl 10.2) (Validates: R14.4; Property 27)', () => {
  it.each(['CLUTCH', 'CANCEL'] as const)('%s is accepted on any one of jawOpen, mouthStretch, mouthPucker and rejected with none', (command) => {
    for (const channel of MOUTH_KEYS) {
      expect(decide(command, { mouthAt: peak(channel, 0.5, ONSET) }).kind).toBe('command');
      expect(decide(command, { mouthAt: peak(channel, 0.124, ONSET) }).kind).toBe('rejected');
    }
    expect(reasonOf(decide(command))).toBe('no-mouth');
  });
});

describe('fuseCandidate: face validity (Validates: R14.3, R14.6; Property 27)', () => {
  const MOVED = { mouthAt: peak('jawOpen', 0.5, ONSET) } as const;

  it('rejects face-invalid when the face is invalid at onset', () => {
    expect(reasonOf(decide('PLACE', { ...MOVED, invalidAt: [ONSET] }))).toBe('face-invalid');
  });

  it('rejects face-invalid when the face is invalid at commit', () => {
    expect(reasonOf(decide('PLACE', { ...MOVED, invalidAt: [COMMIT] }))).toBe('face-invalid');
  });

  it('rejects face-invalid when no pointer history sample is valid', () => {
    expect(reasonOf(decide('PLACE', { ...MOVED, noPointers: true }))).toBe('face-invalid');
    const allIneligible = grid(1000, 2450);
    expect(reasonOf(decide('PLACE', { ...MOVED, invalidAt: allIneligible }))).toBe('face-invalid');
  });

  it('rejects face-invalid when there are no face observations', () => {
    expect(reasonOf(decide('PLACE', { ...MOVED, noFaces: true }))).toBe('face-invalid');
  });

  it('rejects a pointer history from another context or layout revision (face-invalid or mode-changed), never a command', () => {
    for (const s of [{ pointerContext: 2 }, { pointerRevision: REV + 1 }]) {
      const reason = reasonOf(decide('PLACE', { ...MOVED, ...s }));
      expect(['face-invalid', 'mode-changed']).toContain(reason);
    }
  });
});

describe('fuseCandidate: one decision, one reason, in REJECTION_ORDER (Validates: R14.5, R14.10; Property 28)', () => {
  const passThrough: readonly Rejection[] = [
    { reason: 'low-energy' },
    { reason: 'mode-changed' },
    { reason: 'locked-out' },
    { reason: 'locked-out', detail: 'speech-veto' },
    { reason: 'pre-silence' },
    { reason: 'too-long' },
    { reason: 'too-short' },
    { reason: 'unvoiced' },
    { reason: 'flat-spectrum' },
    { reason: 'not-calibrated-sound' },
    { reason: 'low-confidence' },
    { reason: 'unknown-d2' },
  ];

  it('face-invalid wins over no-mouth when both fail (face-invalid precedes no-mouth in the order)', () => {
    // Feature: vocal-joystick, Property 28: One event per candidate, one reason per rejection
    expect(REJECTION_ORDER.indexOf('face-invalid')).toBeLessThan(REJECTION_ORDER.indexOf('no-mouth'));
    expect(reasonOf(decide('PLACE', { invalidAt: [ONSET] }))).toBe('face-invalid');
    expect(reasonOf(decide('PLACE', { noPointers: true }))).toBe('face-invalid');
  });

  it('a candidate the detector already rejected keeps exactly its own rejection, even when the face is invalid too', () => {
    for (const rejection of passThrough) {
      for (const s of [{}, { invalidAt: [ONSET] }, { noPointers: true }, { mouthAt: peak('jawOpen', 0.5, ONSET) }] as readonly Scenario[]) {
        const d = fuseCandidate(rejectedCandidate(rejection), evidenceFor(s), CFG);
        expect(d).toMatchObject({ kind: 'rejected', id: ID, context: CTX, tMs: COMMIT, onsetMs: ONSET });
        expect(d.kind === 'rejected' ? d.rejection : null).toEqual(rejection);
      }
    }
  });

  it('every decision is either one command event or one rejection from the closed set, never both', () => {
    const arb = fc.record({
      command: fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'),
      thousandths: fc.integer({ min: 0, max: 1000 }),
      invalid: fc.boolean(),
      channel: fc.constantFrom<Channel>(...MOUTH_KEYS),
    });
    fc.assert(
      fc.property(arb, ({ command, thousandths, invalid, channel }) => {
        const d = decide(command, {
          mouthAt: peak(channel, thousandths / 1000, ONSET),
          invalidAt: invalid ? [COMMIT] : [],
        });
        if (d.kind === 'command') return d.event.command === command && !('rejection' in d);
        return (REJECTION_ORDER as readonly string[]).includes(d.rejection.reason) && !('event' in d);
      }),
      FC,
    );
  });

  it('is deterministic and does not mutate its evidence', () => {
    const evidence = evidenceFor({ mouthAt: peak('jawOpen', 0.5, ONSET) });
    const frozen = Object.freeze({
      ...evidence,
      pointerHistory: Object.freeze(evidence.pointerHistory.map((p) => Object.freeze({ ...p }))),
      faceHistory: Object.freeze(evidence.faceHistory.map((f) => Object.freeze({ ...f }))),
      gateHistory: Object.freeze(evidence.gateHistory.map((g) => Object.freeze({ ...g }))),
    });
    const a = fuseCandidate(voiceCandidate('PLACE'), frozen, CFG);
    const b = fuseCandidate(voiceCandidate('PLACE'), frozen, CFG);
    expect(b).toEqual(a);
  });
});

describe('fuseCandidate: latched and raw position in the event (Validates: R14.6, R5.8; Property 29)', () => {
  it.each([
    [0, 2000, 'canvas'],
    [100, 1900, 'control:undo'],
    [150, 1850, 'canvas'],
  ] as const)('latch lead %i ms records the position at onset - lead (t=%i) and its target', (lead, lookup, target) => {
    // Feature: vocal-joystick, Property 29: Latch, context change, lockout
    const d = decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET) }, { ...CFG, latchLeadMs: lead });
    const event = commandEvent(d);
    expect(event.latchedPosition).toEqual(positionAt(lookup));
    expect(event.targetId).toBe(target);
    expect(event.rawPosition).toEqual(rawAt(COMMIT));
  });

  it('speaking does not drag the point: the latched position differs from the position at commit', () => {
    const event = commandEvent(decide('PLACE', { mouthAt: peak('jawOpen', 0.5, ONSET) }));
    expect(event.latchedPosition).not.toEqual(positionAt(COMMIT));
    expect(event.latchedPosition).not.toEqual(event.rawPosition);
  });
});

describe('createFusion: exactly one decision per candidate, across resets (Validates: R14.5, R14.7; Properties 28, 29)', () => {
  const rejectionArb: fc.Arbitrary<Rejection> = fc.constantFrom<Rejection>(
    { reason: 'too-short' },
    { reason: 'too-long' },
    { reason: 'unvoiced' },
    { reason: 'low-confidence' },
    { reason: 'unknown-d2' },
    { reason: 'low-energy' },
  );

  function audioRejected(onsetMs: number, endMs: number, rejection: Rejection): CommandCandidate {
    return { onsetSample: Math.round(onsetMs * 16), endSample: Math.round(endMs * 16), ok: false, rejection };
  }
  /** Drives one audio-rejected candidate through a fusion in time order and returns every decision it emitted. */
  function drive(fusion: ReturnType<typeof createFusion>, onsetMs: number, rejection: Rejection): Decision[] {
    const decisions: Decision[] = [];
    const take = (step: FusionStep): void => {
      if (step.decision !== null) decisions.push(step.decision);
    };
    const endMs = onsetMs + 150;
    take(fusion.update({ context: CTX, kind: 'voice-onset', onsetMs: ms(onsetMs) }, ms(onsetMs)));
    for (const t of grid(onsetMs, onsetMs + 1200)) {
      take(fusion.update({ context: CTX, kind: 'gate', value: { context: CTX, centerMs: ms(t), throughMs: ms(t), gateOpen: t >= onsetMs && t <= endMs } }, ms(t)));
      take(fusion.update({ context: CTX, kind: 'face', value: faceObservation(t, ZERO_MOUTH, true) }, ms(t)));
      if (t === endMs) {
        take(
          fusion.update(
            { context: CTX, kind: 'voice-end', candidate: audioRejected(onsetMs, endMs, rejection), onsetMs: ms(onsetMs), endMs: ms(endMs) },
            ms(t),
          ),
        );
      }
      take(fusion.timer(ms(t)));
    }
    return decisions;
  }

  it('a timer with no candidate yields no decision', () => {
    const fusion = createFusion('Voice', CFG);
    for (const t of grid(1000, 2000)) expect(fusion.timer(ms(t)).decision).toBeNull();
  });

  it('one audio-rejected candidate yields exactly one rejected decision carrying its reason', () => {
    const fusion = createFusion('Voice', CFG);
    const decisions = drive(fusion, 3000, { reason: 'too-short' });
    expect(decisions).toHaveLength(1);
    expect(decisions[0]).toMatchObject({ kind: 'rejected', context: CTX, onsetMs: 3000 });
    expect(reasonOf(decisions[0] as Decision)).toBe('too-short');
  });

  it('three candidates in a row yield three decisions with distinct ids', () => {
    const fusion = createFusion('Voice', CFG);
    const all = [3000, 6000, 9000].flatMap((onset) => drive(fusion, onset, { reason: 'unvoiced' }));
    expect(all).toHaveLength(3);
    const ids = all.map((d) => (d.kind === 'command' ? d.event.id : d.id));
    expect(new Set(ids).size).toBe(3);
  });

  it('a reset mid-candidate abandons it: no decision follows for the abandoned onset, and the next candidate still gets one', () => {
    const fusion = createFusion('Voice', CFG);
    const stray: Decision[] = [];
    fusion.update({ context: CTX, kind: 'voice-onset', onsetMs: ms(3000) }, ms(3000));
    fusion.reset();
    for (const t of grid(3000, 5000)) {
      const step = fusion.timer(ms(t));
      if (step.decision !== null) stray.push(step.decision);
    }
    expect(stray).toHaveLength(0);
    expect(drive(fusion, 8000, { reason: 'too-long' })).toHaveLength(1);
  });

  it('Property 28/29: for any sequence of candidates with resets between them, decisions equal candidates, in order, once each', () => {
    // Feature: vocal-joystick, Property 28: One event per candidate, one reason per rejection
    const arb = fc.array(fc.record({ rejection: rejectionArb, resetBefore: fc.boolean() }), { minLength: 1, maxLength: 4 });
    fc.assert(
      fc.property(arb, (candidates) => {
        const fusion = createFusion('Voice', CFG);
        const seen: (RejectionReason | null)[] = [];
        candidates.forEach((c, i) => {
          if (c.resetBefore) fusion.reset();
          for (const d of drive(fusion, 3000 + i * 4000, c.rejection)) seen.push(reasonOf(d));
        });
        return JSON.stringify(seen) === JSON.stringify(candidates.map((c) => c.rejection.reason));
      }),
      FC,
    );
  });
});

describe('createFusion with a mouth profile: PLACE through the public factory (Validates: R14.3, R14.4, R14.5; Properties 27, 28)', () => {
  // Review 20261130T154935-4.2 finding 1: fuseCandidate tests pass the profile in the evidence, but createFusion
  // builds the evidence itself, so the profile must come from the FusionConfig it was given.
  const PROFILED: FusionConfig = { ...CFG, mouthBaseline: ZERO_MOUTH, comfortableAmplitude: COMFORTABLE };
  const T0 = 3000;

  function placeCandidate(onsetMs: number): CommandCandidate {
    return { onsetSample: Math.round(onsetMs * 16), endSample: Math.round((onsetMs + 150) * 16), ok: true, command: 'PLACE' };
  }
  /** Drives one voiced 'ah' (PLACE) candidate through the factory-built fusion; returns every decision emitted. */
  function driveVoiced(fusion: ReturnType<typeof createFusion>, onsetMs: number, mouthAt: (t: number) => Mouth): Decision[] {
    const decisions: Decision[] = [];
    const take = (step: FusionStep): void => {
      if (step.decision !== null) decisions.push(step.decision);
    };
    const endMs = onsetMs + 150;
    for (const t of grid(onsetMs - 500, onsetMs + 1200)) {
      if (t === onsetMs) take(fusion.update({ context: CTX, kind: 'voice-onset', onsetMs: ms(onsetMs) }, ms(t)));
      take(fusion.update({ context: CTX, kind: 'gate', value: { context: CTX, centerMs: ms(t), throughMs: ms(t), gateOpen: t >= onsetMs && t <= endMs } }, ms(t)));
      take(fusion.update({ context: CTX, kind: 'face', value: faceObservation(t, mouthAt(t), true) }, ms(t)));
      if (t === endMs) {
        take(
          fusion.update(
            { context: CTX, kind: 'voice-end', candidate: placeCandidate(onsetMs), onsetMs: ms(onsetMs), endMs: ms(endMs) },
            ms(t),
          ),
        );
      }
      take(fusion.timer(ms(t)));
    }
    return decisions;
  }
  const jawPeak = (value: number, atMs: number) => peak('jawOpen', value, atMs);

  it('a voiced ah with a jaw peak at the onset yields exactly one PLACE command carrying the latched position', () => {
    // Feature: vocal-joystick, Property 27: Fusion rejection (acceptance side), Property 28: one event per candidate
    const decisions = driveVoiced(createFusion('Voice', PROFILED), T0, jawPeak(0.5, T0));
    expect(decisions).toHaveLength(1);
    const event = commandEvent(decisions[0] as Decision);
    expect(event).toMatchObject({ context: CTX, layoutRevision: REV, onsetMs: T0, command: 'PLACE', source: 'voice' });
    expect(event.latchedPosition).toEqual(positionAt(T0 - F.LATCH_LEAD_MS));
  });

  it('a jaw peak anywhere inside MOUTH_WINDOW_MS (onset -200 and +200) still yields exactly one PLACE', () => {
    for (const offset of [-F.MOUTH_WINDOW_MS, F.MOUTH_WINDOW_MS]) {
      const decisions = driveVoiced(createFusion('Voice', PROFILED), T0, jawPeak(0.5, T0 + offset));
      expect(decisions.map((d) => d.kind)).toEqual(['command']);
    }
  });

  it('a closed jaw yields exactly one rejection, no-mouth, and no command', () => {
    const decisions = driveVoiced(createFusion('Voice', PROFILED), T0, () => ZERO_MOUTH);
    expect(decisions).toHaveLength(1);
    expect(reasonOf(decisions[0] as Decision)).toBe('no-mouth');
  });

  it('rejects no-mouth when the peak is below 25% of the comfortable amplitude, outside the window, or on another channel', () => {
    for (const mouthAt of [jawPeak(0.124, T0), jawPeak(0.5, T0 + 225), jawPeak(0.5, T0 - 225), peak('mouthStretch', 0.5, T0), peak('mouthPucker', 0.5, T0)]) {
      const decisions = driveVoiced(createFusion('Voice', PROFILED), T0, mouthAt);
      expect(decisions.map(reasonOf)).toEqual(['no-mouth']);
    }
  });

  it('Property 27 through the factory: PLACE is accepted iff the jawOpen peak is >= 25% inside the window, else no-mouth', () => {
    // Feature: vocal-joystick, Property 27: Fusion rejection
    const arb = fc.record({
      thousandths: fc.constantFrom(0, 124, 125, 126, 500),
      offsetMs: fc.constantFrom(-225, -200, -100, 0, 200, 225),
    });
    fc.assert(
      fc.property(arb, ({ thousandths, offsetMs }) => {
        const decisions = driveVoiced(createFusion('Voice', PROFILED), T0, jawPeak(thousandths / 1000, T0 + offsetMs));
        const accepted = Math.abs(offsetMs) <= 200 && thousandths >= 125;
        return decisions.length === 1 && (accepted ? decisions[0]?.kind === 'command' : reasonOf(decisions[0] as Decision) === 'no-mouth');
      }),
      FC,
    );
  });

  it('negative control: the same voiced ah is accepted with the profile and the open-jaw / closed-jaw outcomes differ', () => {
    const open = driveVoiced(createFusion('Voice', PROFILED), T0, jawPeak(0.5, T0)).map((d) => d.kind);
    const closed = driveVoiced(createFusion('Voice', PROFILED), T0, () => ZERO_MOUTH).map((d) => d.kind);
    expect(open).toEqual(['command']);
    expect(closed).toEqual(['rejected']);
  });

  it('two accepted candidates in a row produce two PLACE commands with distinct ids (one event per candidate)', () => {
    const fusion = createFusion('Voice', PROFILED);
    const all = [T0, T0 + 4000].flatMap((onset) => driveVoiced(fusion, onset, jawPeak(0.5, onset)));
    expect(all.map((d) => d.kind)).toEqual(['command', 'command']);
    expect(new Set(all.map((d) => (d.kind === 'command' ? d.event.id : d.id))).size).toBe(2);
  });
});
