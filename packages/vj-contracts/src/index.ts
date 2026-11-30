declare const monoTime: unique symbol;

export type MonoMs = number & { readonly [monoTime]: 'monotonic-ms' };
export type ContextId = number;
export type Point = Readonly<{ x: number; y: number }>;
export type Bounds = Readonly<{ width: number; height: number }>;
export type Pose = Readonly<{ yawDeg: number; pitchDeg: number }>;
export type Mouth = Readonly<{ jawOpen: number; mouthStretch: number; mouthPucker: number }>;
export type TargetId = 'canvas' | `control:${string}`;
export type Command = 'PLACE' | 'CLUTCH' | 'CANCEL';
export type CandidateId = number;

export type RejectionReason =
  | 'low-energy' | 'mode-changed' | 'locked-out' | 'pre-silence' | 'too-long'
  | 'too-short' | 'unvoiced' | 'flat-spectrum' | 'not-calibrated-sound'
  | 'low-confidence' | 'unknown-d2' | 'face-invalid' | 'no-mouth';

export type Rejection =
  | Readonly<{ reason: 'locked-out'; detail?: 'speech-veto' }>
  | Readonly<{ reason: 'face-invalid'; detail?: 'missing-latch' | 'face-stale' }>
  | Readonly<{ reason: Exclude<RejectionReason, 'locked-out' | 'face-invalid'>; detail?: never }>;

export interface CommandEvent {
  readonly id: CandidateId;
  readonly context: ContextId;
  readonly layoutRevision: number;
  readonly tMs: MonoMs;
  readonly onsetMs: MonoMs;
  readonly command: Command;
  readonly source: 'voice' | 'mouth';
  readonly rawPosition: Point;
  readonly latchedPosition: Point;
  readonly targetId: TargetId | null;
}
