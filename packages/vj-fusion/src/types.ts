import type {
  CandidateId, Command, CommandEvent, ContextId, MonoMs, Mouth, Point, Rejection, TargetId,
} from '@vj/contracts';
import type { CommandCandidate } from '@vj/dsp';
import type { HeadSample } from '@vj/vision';

export type InputMode = 'Voice' | 'Voice_Rest';

export interface PointerSample {
  readonly context: ContextId;
  readonly layoutRevision: number;
  readonly tMs: MonoMs;
  readonly raw: Point | null;
  readonly aim: Point | null;
  readonly position: Point | null;
  readonly targetId: TargetId | null;
  readonly eligible: boolean;
}

export type Latch = Readonly<{
  context: ContextId;
  layoutRevision: number;
  sampleMs: MonoMs;
  aim: Point;
  position: Point;
  targetId: TargetId | null;
}>;

export interface GateObservation {
  readonly context: ContextId;
  readonly centerMs: MonoMs;
  readonly throughMs: MonoMs;
  readonly gateOpen: boolean;
}

export interface FaceObservation {
  readonly context: ContextId;
  readonly head: HeadSample;
  readonly pointer: PointerSample;
}

export interface MouthCalibration {
  readonly mouthBaseline: Mouth;
  readonly comfortableAmplitude: Mouth;
}

export type DetectorEvidence = Readonly<{ context: ContextId }> & (
  | Readonly<{ kind: 'voice-onset'; onsetMs: MonoMs }>
  | Readonly<{
      kind: 'voice-end';
      candidate: CommandCandidate;
      onsetMs: MonoMs;
      endMs: MonoMs;
      mouthCalibration?: MouthCalibration;
    }>
  | Readonly<{ kind: 'face'; value: FaceObservation }>
  | Readonly<{ kind: 'gate'; value: GateObservation }>
);

export type DetectedCandidate = Readonly<{ onsetMs: MonoMs; endMs: MonoMs; source: 'voice' | 'mouth' }> & (
  | Readonly<{ ok: true; command: Command }>
  | Readonly<{ ok: false; rejection: Rejection }>
);

export interface JawStep {
  readonly phase: 'idle' | 'arming' | 'closing' | 'rejected';
  readonly onsetMs: MonoMs | null;
  readonly progress: number;
  readonly completed: DetectedCandidate | null;
}

export interface DetectorStep {
  readonly onsetMs: MonoMs | null;
  readonly completed: DetectedCandidate | null;
  readonly jawProgress: number | null;
}

export interface ConfirmationDetector {
  update(evidence: DetectorEvidence): DetectorStep;
  reset(): void;
}

export type Decision =
  | Readonly<{ kind: 'command'; event: CommandEvent }>
  | Readonly<{
      kind: 'rejected';
      id: CandidateId;
      context: ContextId;
      tMs: MonoMs;
      onsetMs: MonoMs;
      rejection: Rejection;
    }>;

export interface FusionStep {
  readonly decision: Decision | null;
  readonly marker: Latch | null;
  readonly jawProgress: number | null;
}

export interface LatchConfig {
  readonly latchLeadMs: number;
  readonly pointerFreshMs: number;
}

export interface JawParams {
  readonly armFraction: number;
  readonly resetFraction: number;
  readonly jawMinMs: number;
  readonly jawMaxMs: number;
  readonly jawResetHoldMs: number;
  readonly vetoLeadMs: number;
}

export interface FusionConfig extends LatchConfig {
  readonly latchHoldMs: number;
  readonly mouthWindowMs: number;
  readonly channelMotionFraction: number;
  readonly faceLookaheadGraceMs: number;
  readonly commandLockoutMs: number;
  // Required: without the user's mouth calibration no PLACE can pass the jaw gate (Kiro review, gate 4.2).
  readonly mouthBaseline: Mouth;
  readonly comfortableAmplitude: Mouth;
}

export interface CandidateEvidence {
  readonly id: CandidateId;
  readonly context: ContextId;
  readonly layoutRevision: number;
  readonly tMs: MonoMs;
  readonly pointerHistory: readonly PointerSample[];
  readonly faceHistory: readonly FaceObservation[];
  readonly gateHistory: readonly GateObservation[];
  readonly mouthBaseline?: Mouth;
  readonly comfortableAmplitude?: Mouth;
  // The arbiter can retain a latch after its source frame rotates out of history.
  readonly latch?: Latch | null;
  readonly lockedOut?: boolean;
  readonly faceWindowCovered?: boolean;
}

export interface Fusion {
  update(evidence: DetectorEvidence, now: MonoMs): FusionStep;
  timer(now: MonoMs): FusionStep;
  reset(): void;
}

export class NotImplementedError extends Error {
  constructor(name: string) {
    super(`${name} is not implemented`);
    this.name = 'NotImplementedError';
  }
}
