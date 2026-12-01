import type { MonoMs, Mouth, Point, Pose } from '@vj/contracts';

/** Eye closure scores in [0, 1] (MediaPipe eyeBlinkLeft/Right, the user's own left/right). Optional for old traces. */
export type Eyes = Readonly<{ left: number; right: number; smile?: number }>;
export type HeadSample = Readonly<Pose & Mouth & { tMs: MonoMs; faceFound: boolean; eyes?: Eyes }>;
export type FaceState = 'waiting' | 'ok' | 'locked' | 'rest';

export interface DrawGainAnchor {
  readonly factor: number;
  readonly anchorNormal: Point;
  readonly anchorCursor: Point;
}

export interface HeadPointerParams {
  readonly yawRangeDeg: number;
  readonly pitchUpDeg: number;
  readonly pitchDownDeg: number;
  readonly minCutoffHz: number;
  readonly beta: number;
  readonly dCutoffHz: number;
  readonly leashPx: number;
  /** Adaptive settle (interaction v3 §1 B). Absent = disabled (Day-1 behaviour). */
  readonly settle?: SettleParams;
  /** Invert horizontal head-to-cursor mapping (yaw sign). */
  readonly invertX?: boolean;
  /** Optional sensitivity scale around an anchor point (e.g. fine drawing mode). */
  readonly gain?: DrawGainAnchor;
}

export interface SettleParams {
  readonly speedInDps: number;
  readonly speedOutDps: number;
  readonly settleMs: number;
  readonly radiusMinDeg: number;
  readonly sigmaK: number;
  readonly jitterAlpha: number;
  readonly jitterInitDeg: number;
  readonly glideMs: number;
}

export interface SettleState {
  /** EWMA of the squared raw − filtered residual (deg²), learned only while slow. */
  readonly jitterVar: number;
  /** Fast EWMA of the signed raw − filtered residual (deg): zero-mean for jitter, one-signed while the filter lags. */
  readonly biasYawDeg?: number;
  readonly biasPitchDeg?: number;
  readonly slowSinceMs: MonoMs | null;
  /** Filtered pose frozen while Settled; null while Moving. */
  readonly heldPose: Pose | null;
  readonly glideUntilMs: MonoMs | null;
}

export interface FaceLostConfig {
  readonly lockMs: number;
  readonly restMs: number;
}

export interface HeadPointerState {
  readonly filteredPose: Pose | null;
  readonly filteredVelocity: Pose | null;
  readonly previousPose?: Pose;
  readonly lastValidMs: MonoMs | null;
  readonly outsideZoneSinceMs: MonoMs | null;
  readonly aim: Point | null;
  readonly settle?: SettleState;
}

export interface HeadStep {
  readonly state: HeadPointerState;
  readonly raw: Point | null; // Unclamped projection of the unfiltered pose.
  readonly aim: Point | null; // Clamped and leashed position before snapping.
  readonly eligible: boolean;
  readonly faceState: FaceState;
  /** True while the adaptive settle holds the pointer still. */
  readonly settled?: boolean;
}

export type Pointer =
  | Readonly<{ kind: 'Tracking'; position: Point; offset: Point }>
  | Readonly<{ kind: 'Held'; position: Point }>
  | Readonly<{ kind: 'Reanchor'; position: Point; startedMs: MonoMs; samples: readonly HeadSample[] }>
  | Readonly<{ kind: 'SafetyHold'; position: Point | null }>
  | Readonly<{ kind: 'Rest'; position: Point | null }>
  | Readonly<{ kind: 'Inactive' }>;

export type ClutchInput =
  | Readonly<{ kind: 'toggle'; tMs: MonoMs }>
  | Readonly<{ kind: 'sample'; sample: HeadSample; head: HeadStep }>
  | Readonly<{ kind: 'timeout' | 'stop'; tMs: MonoMs }>;

export interface ClutchParams {
  readonly stableMs: number;
  readonly swingDeg: number;
  readonly minSamples: number;
  readonly timeoutMs: number;
}

export type MouthClass = 'rest' | 'ah-shape' | 'ee' | 'oo' | 'talk' | 'smile';

export type MouthFeatures = readonly [
  number, number, number, number, number, number,
  number, number, number, number, number,
];

export interface MouthTrainingFrame {
  readonly label: MouthClass;
  readonly features: MouthFeatures;
}

export interface MouthClassifier {
  readonly classes: Readonly<Record<MouthClass, Readonly<{ centroid: MouthFeatures; distanceP95: number }>>>;
}

export class NotImplementedError extends Error {
  constructor(name: string) {
    super(`${name} is not implemented`);
    this.name = 'NotImplementedError';
  }
}
