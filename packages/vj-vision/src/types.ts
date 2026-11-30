import type { MonoMs, Mouth, Point, Pose } from '@vj/contracts';

export type HeadSample = Readonly<Pose & Mouth & { tMs: MonoMs; faceFound: boolean }>;
export type FaceState = 'waiting' | 'ok' | 'locked' | 'rest';

export interface HeadPointerParams {
  readonly yawRangeDeg: number;
  readonly pitchUpDeg: number;
  readonly pitchDownDeg: number;
  readonly minCutoffHz: number;
  readonly beta: number;
  readonly dCutoffHz: number;
  readonly leashPx: number;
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
}

export interface HeadStep {
  readonly state: HeadPointerState;
  readonly raw: Point | null; // Unclamped projection of the unfiltered pose.
  readonly aim: Point | null; // Clamped and leashed position before snapping.
  readonly eligible: boolean;
  readonly faceState: FaceState;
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
