import type { Command, Rejection, RejectionReason } from '@vj/contracts';

export type { Command, Rejection, RejectionReason } from '@vj/contracts';

export type Mfcc12 = readonly [
  number, number, number, number, number, number,
  number, number, number, number, number, number,
];
export type ClassIndex = 0 | 1 | 2;
export type ClassScores = readonly [number, number, number];

export interface RawFrame {
  readonly index: number;
  readonly startSample: number;
  readonly endSampleExclusive: number;
  readonly energyDb: number;
  readonly mfcc: Mfcc12;
  /** Score at the open threshold. */
  readonly voicing: number | null;
  /** Score at the hold threshold. Optional for callers that supply one synthetic score. */
  readonly voicingHold?: number | null;
  readonly flatness: number | null;
  readonly queueMs: number;
}

export interface FramerOptions {
  readonly originSample?: number;
  readonly yinThresholds?: () => YinThresholds;
}

export interface StreamingFramer {
  push(pcm: Float32Array, queueMs?: number): void;
}

export interface GateParams {
  readonly energyOpenDb: number;
  readonly energyHoldDb: number;
  readonly yinOpen: number;
  readonly yinHold: number;
  readonly floorRiseMs: number;
  readonly voicedFracMin: number;
  readonly sfmRelMargin: number;
  readonly d2Factor: number;
}

export type YinThresholds = Pick<GateParams, 'yinOpen' | 'yinHold'>;

export interface BurstParams {
  readonly minBurstMs: number;
  readonly maxBurstMs: number;
  readonly endSilenceMs: number;
  readonly preSilenceMs: number;
  readonly voteFraction: number;
  readonly meanPosteriorMin: number;
  readonly confidenceThreshold: number;
  readonly commandLockoutMs: number;
}

export interface GaussianModel {
  readonly means: readonly Mfcc12[];
  readonly variance: Mfcc12;
}

export interface ClassificationResult {
  readonly argmaxClass: ClassIndex;
  readonly posteriors: ClassScores;
  readonly confidence: number;
}

export interface BurstFrame extends RawFrame {
  readonly gateOpen: boolean;
  readonly floorDb: number | null;
  readonly classification: ClassificationResult | null;
}

export type CommandCandidate = Readonly<{ onsetSample: number; endSample: number }> & (
  | Readonly<{ ok: true; command: Command }>
  | Readonly<{ ok: false; rejection: Rejection }>
);

export interface BurstTracker {
  push(frame: BurstFrame, silenceBeforeMs: number): CommandCandidate | null;
  reset(): void;
}

export interface PairDistance {
  readonly a: ClassIndex;
  readonly b: ClassIndex;
  readonly distance: number;
}

export interface AudioProfile {
  readonly schemaVersion: 2;
  readonly classes: readonly Readonly<{ command: Command; label: string }>[];
  readonly model: GaussianModel;
  readonly d2P95: ClassScores;
  readonly trainingBurstCounts: ClassScores;
  readonly silenceLevelDb: number;
  readonly lowSeparabilityFlag: boolean;
}

export type DraftProfile = Readonly<{
  profile: AudioProfile;
  warnings: readonly PairDistance[];
}>;

export type ProfileResult =
  | Readonly<{ ok: true; profile: AudioProfile }>
  | Readonly<{ ok: false; error: string }>;

export interface CaptureTracker {
  push(frame: BurstFrame): Readonly<{ state: 'open' | 'accepted' | 'too-short'; accepted: number }>;
  voicedMfccs(): readonly Mfcc12[];
}

export interface LabelTrack {
  readonly meta: Readonly<{ fixtureId: string; source: 'owner' | 'proxy'; takeSet: string; takeId: string }>;
  readonly segments: readonly Readonly<{
    startMs: number;
    endMs: number;
    label: Command | 'silence' | 'speech-negative';
  }>[];
}

export type EvaluationReport =
  | Readonly<{ status: 'FAIL'; reason: string }>
  | Readonly<{
      status: 'OK';
      fixtureSource: LabelTrack['meta']['source'];
      commandAccuracy: number;
      perClass: Readonly<Partial<Record<Command, Readonly<{ correct: number; total: number }>>>>;
      spuriousPerMinute: number;
      cancelCount: number;
      rejections: Readonly<Partial<Record<RejectionReason, number>>>;
      p50LatencyMs: number | null;
      baselines: Readonly<Record<string, number>>;
    }>;

export interface Fixture {
  readonly samples: Float32Array;
  readonly track: LabelTrack;
}

export interface ThresholdsRecord {
  readonly entries: readonly Readonly<{ name: string; value: number; takeIds: readonly string[] }>[];
}

export class NotImplementedError extends Error {
  constructor(name: string) {
    super(`${name} is not implemented`);
    this.name = 'NotImplementedError';
  }
}
