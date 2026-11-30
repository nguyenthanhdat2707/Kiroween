// Task 14.2 [test] - @vj/fusion CLUTCH and CANCEL fusion (impl 10.2): any mouth channel, Held target, checks that stay.
// Validates: R14.3 (face-invalid, no-mouth), R14.4 (per-command channels, 25% motion), R14.6 (latch and raw position,
//            stale context rejects), R14.7 (400 ms lockout for every command source), R?-clutch (in Held a control
//            command targets ResumeClutch without a hit-test or a latch), R?-command-table (ee = CLUTCH, oo = CANCEL).
// Properties: P27 (Fusion rejection, now for all three commands), P33 (face loss during a command candidate).
// Interface source: packages/vj-fusion/src/{fusion,types}.ts, tasks.md 10.2 ("`ee`/`oo` need motion on any mouth
//   channel; in Held a control command targets `ResumeClutch` without hit-test or latch; face, audio, context and
//   lockout checks stay"), cd findings ("Held có thể dùng một đích điều khiển ResumeClutch trong snapshot").
//
// Assumptions stated for the implementer:
//  F1  A Held pointer is signalled to Fusion by PointerSamples whose targetId is 'control:ResumeClutch', whose
//      `position` is the held point and whose `aim` may be null (no latch needed). The accepted event then carries
//      that targetId and latchedPosition = the held point.
//  F2  In Held a voice PLACE ("ah") does nothing (command table cell "-"): it is never a command event. The reason
//      is not pinned.
//  F3  ee and oo are checked for movement on any of jawOpen, mouthStretch, mouthPucker inside onset +- MOUTH_WINDOW_MS,
//      where movement is the peak within the window over the quietest value in the window (the closed baseline is
//      zero in these scenarios, so a one-sample peak is the movement).
// Not covered here: the Held-to-Tracking edge in the middle of a candidate (reason not pinned by the spec).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { CandidateId, Command, ContextId, MonoMs, Mouth, Rejection, RejectionReason, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { CommandCandidate } from '@vj/dsp';
import type { HeadSample } from '@vj/vision';
import { createFusion, fuseCandidate } from '../src/fusion.ts';
import type {
  CandidateEvidence, Decision, DetectedCandidate, FaceObservation, FusionConfig, FusionStep, PointerSample,
} from '../src/types.ts';

const FC = { numRuns: 100, seed: 20261129 } as const;
const ms = (n: number): MonoMs => n as MonoMs;
const F = CONSTANTS.fusion;
const CTX: ContextId = 1;
const REV = 3;
const STEP = 25;
const T0 = 3000;
const RESUME: TargetId = 'control:ResumeClutch';
const HELD_POINT = { x: 412, y: 233 } as const;

const ZERO: Mouth = { jawOpen: 0, mouthStretch: 0, mouthPucker: 0 };
const COMFORTABLE: Mouth = { jawOpen: 0.5, mouthStretch: 0.5, mouthPucker: 0.5 };
const CHANNELS = ['jawOpen', 'mouthStretch', 'mouthPucker'] as const;
type Channel = (typeof CHANNELS)[number];

const CFG: FusionConfig = {
  latchLeadMs: F.LATCH_LEAD_MS,
  pointerFreshMs: F.POINTER_FRESH_MS,
  latchHoldMs: F.LATCH_HOLD_MS,
  mouthWindowMs: F.MOUTH_WINDOW_MS,
  channelMotionFraction: F.CHANNEL_MOTION_FRACTION,
  faceLookaheadGraceMs: F.FACE_LOOKAHEAD_GRACE_MS,
  commandLockoutMs: CONSTANTS.burst.COMMAND_LOCKOUT_MS,
  mouthBaseline: ZERO,
  comfortableAmplitude: COMFORTABLE,
};

const grid = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let t = from; t <= to; t += STEP) out.push(t);
  return out;
};
const rawAt = (t: number) => ({ x: t / 10, y: t / 20 });
const aimAt = (t: number) => ({ x: t / 10 + 1, y: t / 20 + 1 });
const positionAt = (t: number) => ({ x: t / 10 + 2, y: t / 20 + 2 });

interface Scene {
  /** Pointer is Held (ResumeClutch snapshot) at this time. */
  readonly heldAt?: (t: number) => boolean;
  /** Face (and pointer eligibility) is invalid at this time. */
  readonly invalidAt?: (t: number) => boolean;
  readonly mouthAt?: (t: number) => Mouth;
}
function pointerSample(t: number, scene: Scene, context: ContextId = CTX): PointerSample {
  const held = scene.heldAt?.(t) ?? false;
  const eligible = !(scene.invalidAt?.(t) ?? false);
  return {
    context,
    layoutRevision: REV,
    tMs: ms(t),
    raw: rawAt(t),
    aim: held ? null : aimAt(t),
    position: held ? HELD_POINT : positionAt(t),
    targetId: held ? RESUME : 'canvas',
    eligible,
  };
}
function headSample(t: number, scene: Scene): HeadSample {
  const found = !(scene.invalidAt?.(t) ?? false);
  return { tMs: ms(t), yawDeg: 0, pitchDeg: 0, ...(scene.mouthAt?.(t) ?? ZERO), faceFound: found };
}
function faceObservation(t: number, scene: Scene, context: ContextId = CTX): FaceObservation {
  return { context, head: headSample(t, scene), pointer: pointerSample(t, scene, context) };
}
const peak = (channel: Channel, value: number, atMs: number) => (t: number): Mouth =>
  t === atMs ? { ...ZERO, [channel]: value } : ZERO;

interface Spec {
  readonly onsetMs: number;
  readonly command: Command;
}
const candidateFor = (s: Spec): CommandCandidate => ({
  onsetSample: Math.round(s.onsetMs * 16),
  endSample: Math.round((s.onsetMs + 150) * 16),
  ok: true,
  command: s.command,
});
const reasonOf = (d: Decision): RejectionReason | null => (d.kind === 'rejected' ? d.rejection.reason : null);

/** Drives voiced candidates through a factory-built fusion on a 25 ms grid; returns every decision in order. */
function drive(specs: readonly Spec[], scene: Scene, config: FusionConfig = CFG): Decision[] {
  const fusion = createFusion('Voice', config);
  const decisions: Decision[] = [];
  const take = (step: FusionStep): void => {
    if (step.decision !== null) decisions.push(step.decision);
  };
  const first = Math.min(...specs.map((s) => s.onsetMs)) - 500;
  const last = Math.max(...specs.map((s) => s.onsetMs)) + 1200;
  for (const t of grid(first, last)) {
    const now = ms(t);
    for (const s of specs) {
      if (t === s.onsetMs) take(fusion.update({ context: CTX, kind: 'voice-onset', onsetMs: ms(s.onsetMs) }, now));
    }
    const open = specs.some((s) => t >= s.onsetMs && t <= s.onsetMs + 150);
    take(fusion.update({ context: CTX, kind: 'gate', value: { context: CTX, centerMs: now, throughMs: now, gateOpen: open } }, now));
    take(fusion.update({ context: CTX, kind: 'face', value: faceObservation(t, scene) }, now));
    for (const s of specs) {
      if (t === s.onsetMs + 150) {
        take(fusion.update({ context: CTX, kind: 'voice-end', candidate: candidateFor(s), onsetMs: ms(s.onsetMs), endMs: ms(s.onsetMs + 150) }, now));
      }
    }
    take(fusion.timer(now));
  }
  return decisions;
}
function commandEvent(d: Decision | undefined) {
  if (d === undefined || d.kind !== 'command') throw new Error(`expected a command decision, got ${JSON.stringify(d)}`);
  return d.event;
}

/** True when the predicate is falsified by at least one generated input (negative-control helper). */
function isFalsified<T>(arb: fc.Arbitrary<T>, predicate: (value: T) => boolean): boolean {
  return fc.check(fc.property(arb, predicate), FC).failed;
}

const CONTROL_COMMANDS = ['CLUTCH', 'CANCEL'] as const;

describe('createFusion: CLUTCH (ee) and CANCEL (oo) accept movement on any mouth channel (Validates: R14.4; Property 27)', () => {
  it.each(CONTROL_COMMANDS.flatMap((command) => CHANNELS.map((channel) => ({ command, channel }))))(
    '$command with a 0.5 peak on $channel is accepted once, with the command, source voice and the latched position',
    ({ command, channel }) => {
      // Feature: vocal-joystick, Property 27: Fusion rejection (CLUTCH and CANCEL accepted on any channel)
      const decisions = drive([{ onsetMs: T0, command }], { mouthAt: peak(channel, 0.5, T0) });
      expect(decisions).toHaveLength(1);
      const event = commandEvent(decisions[0]);
      expect(event).toMatchObject({ command, source: 'voice', context: CTX, layoutRevision: REV, onsetMs: T0 });
      expect(event.latchedPosition).toEqual(positionAt(T0 - F.LATCH_LEAD_MS));
    },
  );

  it.each(CONTROL_COMMANDS.flatMap((command) => CHANNELS.map((channel) => ({ command, channel }))))(
    '$command with a 0.124 peak on $channel (just under 25% of 0.5) is rejected as no-mouth',
    ({ command, channel }) => {
      const decisions = drive([{ onsetMs: T0, command }], { mouthAt: peak(channel, 0.124, T0) });
      expect(decisions.map(reasonOf)).toEqual(['no-mouth']);
    },
  );

  it.each(CONTROL_COMMANDS)('%s with a closed mouth is rejected as no-mouth, exactly once', (command) => {
    const decisions = drive([{ onsetMs: T0, command }], {});
    expect(decisions.map(reasonOf)).toEqual(['no-mouth']);
  });

  it('negative control: PLACE needs jawOpen, so the same mouthStretch-only peak is no-mouth for PLACE and a command for CLUTCH', () => {
    const scene = { mouthAt: peak('mouthStretch', 0.5, T0) };
    expect(drive([{ onsetMs: T0, command: 'PLACE' }], scene).map(reasonOf)).toEqual(['no-mouth']);
    expect(drive([{ onsetMs: T0, command: 'CLUTCH' }], scene).map((d) => d.kind)).toEqual(['command']);
  });

  it('P27 through the factory: accepted iff (PLACE needs jawOpen, CLUTCH and CANCEL any channel) and peak >= 25% inside the window', () => {
    // Feature: vocal-joystick, Property 27: Fusion rejection
    const arb = fc.record({
      command: fc.constantFrom<Command>('PLACE', 'CLUTCH', 'CANCEL'),
      channel: fc.constantFrom<Channel>(...CHANNELS),
      thousandths: fc.constantFrom(0, 124, 125, 126, 500),
      offsetMs: fc.constantFrom(-225, -200, -100, 0, 200, 225),
    });
    const expected = (r: { command: Command; channel: Channel; thousandths: number; offsetMs: number }): boolean =>
      (r.command !== 'PLACE' || r.channel === 'jawOpen') && r.thousandths >= 125 && Math.abs(r.offsetMs) <= 200;
    fc.assert(
      fc.property(arb, (r) => {
        const decisions = drive([{ onsetMs: T0, command: r.command }], { mouthAt: peak(r.channel, r.thousandths / 1000, T0 + r.offsetMs) });
        return decisions.length === 1 && (expected(r) ? decisions[0]?.kind === 'command' : reasonOf(decisions[0] as Decision) === 'no-mouth');
      }),
      FC,
    );
  });
});

describe('createFusion: the checks that stay for CLUTCH and CANCEL (Validates: R14.3, R14.6, R14.7; Properties 27, 33)', () => {
  const MOVED = peak('mouthPucker', 0.5, T0);

  it.each(CONTROL_COMMANDS)('%s with the face invalid at onset or at commit is rejected as face-invalid', (command) => {
    // Feature: vocal-joystick, Property 27: face-invalid; Property 33: face loss
    const atOnset = drive([{ onsetMs: T0, command }], { mouthAt: MOVED, invalidAt: (t) => t === T0 });
    expect(atOnset.map(reasonOf)).toEqual(['face-invalid']);
    const atCommit = drive([{ onsetMs: T0, command }], { mouthAt: MOVED, invalidAt: (t) => t >= T0 + 150 });
    expect(atCommit.map(reasonOf)).toEqual(['face-invalid']);
  });

  it.each(CONTROL_COMMANDS)('%s with no valid latch sample before onset is rejected as face-invalid (missing-latch), not accepted', (command) => {
    const lookupMs = T0 - F.LATCH_LEAD_MS;
    const decisions = drive([{ onsetMs: T0, command }], { mouthAt: MOVED, invalidAt: (t) => t >= lookupMs - 150 && t <= lookupMs });
    expect(decisions).toHaveLength(1);
    expect(reasonOf(decisions[0] as Decision)).toBe('face-invalid');
  });

  it('a command locks every source for COMMAND_LOCKOUT_MS: CLUTCH then CANCEL 300 ms later is locked-out, a third 1500 ms later is accepted', () => {
    // Feature: vocal-joystick, Property 28: lockout applies to every command
    const scene = { mouthAt: (t: number): Mouth => ([T0, T0 + 300, T0 + 1500].includes(t) ? { ...ZERO, mouthStretch: 0.5 } : ZERO) };
    const decisions = drive(
      [{ onsetMs: T0, command: 'CLUTCH' }, { onsetMs: T0 + 300, command: 'CANCEL' }, { onsetMs: T0 + 1500, command: 'CLUTCH' }],
      scene,
    );
    expect(decisions.map((d) => d.kind)).toEqual(['command', 'rejected', 'command']);
    expect(reasonOf(decisions[1] as Decision)).toBe('locked-out');
    expect([0, 2].map((i) => commandEvent(decisions[i]).command)).toEqual(['CLUTCH', 'CLUTCH']);
  });

  it.each(CONTROL_COMMANDS)('%s whose context changes before the decision is rejected as mode-changed and emits no command', (command) => {
    const fusion = createFusion('Voice', CFG);
    const decisions: Decision[] = [];
    const take = (step: FusionStep): void => {
      if (step.decision !== null) decisions.push(step.decision);
    };
    const scene: Scene = { mouthAt: MOVED };
    for (const t of grid(T0 - 500, T0 + 100)) {
      const now = ms(t);
      if (t === T0) take(fusion.update({ context: CTX, kind: 'voice-onset', onsetMs: ms(T0) }, now));
      take(fusion.update({ context: CTX, kind: 'face', value: faceObservation(t, scene) }, now));
    }
    take(fusion.update({ context: CTX, kind: 'voice-end', candidate: candidateFor({ onsetMs: T0, command }), onsetMs: ms(T0), endMs: ms(T0 + 150) }, ms(T0 + 100)));
    // The screen changes: a newer context arrives before the candidate could be decided.
    const next: ContextId = CTX + 1;
    take(fusion.update({ context: next, kind: 'face', value: faceObservation(T0 + 125, scene, next) }, ms(T0 + 125)));
    for (const t of grid(T0 + 150, T0 + 1200)) {
      take(fusion.update({ context: next, kind: 'face', value: faceObservation(t, scene, next) }, ms(t)));
      take(fusion.timer(ms(t)));
    }
    expect(decisions.map((d) => d.kind)).toEqual(['rejected']);
    expect(reasonOf(decisions[0] as Decision)).toBe('mode-changed');
  });
});

describe('fuseCandidate: CLUTCH and CANCEL need a latch when Tracking (Validates: R14.6, R?-clutch; Property 29)', () => {
  const ID: CandidateId = 11;
  const ONSET = 2000;
  const COMMIT = 2250;
  function evidence(noPointers: boolean): CandidateEvidence {
    const scene: Scene = { mouthAt: peak('mouthStretch', 0.5, ONSET) };
    return {
      id: ID,
      context: CTX,
      layoutRevision: REV,
      tMs: ms(COMMIT),
      pointerHistory: noPointers ? [] : grid(1000, 2450).map((t) => pointerSample(t, scene)),
      faceHistory: grid(1700, 2450).map((t) => faceObservation(t, scene)),
      gateHistory: [],
      mouthBaseline: ZERO,
      comfortableAmplitude: COMFORTABLE,
    };
  }
  const candidate = (command: Command): DetectedCandidate => ({ onsetMs: ms(ONSET), endMs: ms(ONSET + 150), source: 'voice', ok: true, command });

  it.each(CONTROL_COMMANDS)('%s with a pointer history is accepted and carries raw and latched positions', (command) => {
    const decision = fuseCandidate(candidate(command), evidence(false), CFG);
    const event = commandEvent(decision);
    expect(event.command).toBe(command);
    expect(event.latchedPosition).toEqual(positionAt(ONSET - F.LATCH_LEAD_MS));
    expect(event.rawPosition).toEqual(rawAt(COMMIT));
  });

  it.each(CONTROL_COMMANDS)('%s with an empty pointer history is face-invalid (missing-latch)', (command) => {
    const decision = fuseCandidate(candidate(command), evidence(true), CFG);
    expect(decision).toMatchObject({ kind: 'rejected', rejection: { reason: 'face-invalid', detail: 'missing-latch' } satisfies Rejection });
  });
});

describe('createFusion: Held targets ResumeClutch without a hit-test or a latch (Validates: R?-clutch, R14.4; Property 27)', () => {
  const held = { heldAt: () => true } as const;

  it.each(CONTROL_COMMANDS)('%s in Held is accepted with targetId control:ResumeClutch and the held point, though the pointer has no aim', (command) => {
    // Feature: vocal-joystick, Property ?-clutch: control command in Held needs no hit-test or latch
    const decisions = drive([{ onsetMs: T0, command }], { ...held, mouthAt: peak('mouthStretch', 0.5, T0) });
    expect(decisions).toHaveLength(1);
    const event = commandEvent(decisions[0]);
    expect(event.command).toBe(command);
    expect(event.targetId).toBe(RESUME);
    expect(event.latchedPosition).toEqual(HELD_POINT);
  });

  it.each(CONTROL_COMMANDS)('%s in Held still needs mouth movement (no-mouth) and a valid face (face-invalid)', (command) => {
    expect(drive([{ onsetMs: T0, command }], held).map(reasonOf)).toEqual(['no-mouth']);
    const faceLost = drive([{ onsetMs: T0, command }], { ...held, mouthAt: peak('mouthStretch', 0.5, T0), invalidAt: (t) => t === T0 });
    expect(faceLost.map(reasonOf)).toEqual(['face-invalid']);
  });

  it('a voice PLACE in Held is never a command event (command table: Held / ah is "-")', () => {
    const decisions = drive([{ onsetMs: T0, command: 'PLACE' }], { ...held, mouthAt: peak('jawOpen', 0.5, T0) });
    expect(decisions.every((d) => d.kind === 'rejected')).toBe(true);
  });

  it('negative control: the same CLUTCH while Tracking has a canvas or control target from the hit-test, not ResumeClutch', () => {
    const decisions = drive([{ onsetMs: T0, command: 'CLUTCH' }], { mouthAt: peak('mouthStretch', 0.5, T0) });
    expect(commandEvent(decisions[0]).targetId).toBe('canvas');
  });
});
