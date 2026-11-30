// Task 6.7 — minimal Calibration_Wizard controller (R1.1–R1.9, R1.14, R1.15). DOM-free: the shell pushes audio
// blocks and face frames from the live (or array) sources and calls `tick` from its frame loop; time is injected.
// Order: silence (SILENCE_MS) → for each of the three sounds: countdown (COUNTDOWN_MS) → Capture_Window (until
// TEACH_BURSTS accepted or CAPTURE_TIMEOUT_MS) → rest (REST_MS, excluded from training). A short window is repeated
// once; a second failure stops with no Profile. There is no Next and no skip. Raw audio and video are never kept:
// only per-frame MFCC vectors of accepted bursts (for training) and mouth peaks live until the result is built.
// credit: pooled diagonal Gaussian and class d² p95 follow the H4 / spike reference (vj-core.js) through `@vj/dsp`.
import type { Mouth } from '@vj/contracts';
import {
  AUDIO_COMMANDS, CONSTANTS, DEFAULT_BURST_PARAMS, DEFAULT_GATE_PARAMS, createCaptureTracker, createStreamingFramer,
  finalizeProfile, mahalanobisD2, pairwiseSeparability, percentileNearestRank, separabilityWarnings, trainGaussianModel,
  type AudioProfile, type BurstParams, type CaptureTracker, type ClassIndex, type DraftProfile, type GateParams,
  type Mfcc12, type RawFrame, type StreamingFramer,
} from '@vj/dsp';
import type { HeadSample } from '@vj/vision';
import type { AudioBlock, FaceFrame, Profile } from '../model/index.ts';
import { comfortableAmplitude, mouthPeakOverBaseline, summarizeSilence } from './silence.ts';

const C = CONSTANTS.calibration;
const CLASSES: readonly ClassIndex[] = [0, 1, 2];
/** Face samples kept for the mouth peak of one burst: the longest burst plus its end silence and the mouth window. */
const MOUTH_LOOKBACK_MS = DEFAULT_BURST_PARAMS.maxBurstMs + DEFAULT_BURST_PARAMS.endSilenceMs + CONSTANTS.fusion.MOUTH_WINDOW_MS;

export const DEFAULT_LABELS: readonly [string, string, string] = Object.freeze(['ah', 'ee', 'oo'] as const);

export type CalibrationStep = 'silence' | 'countdown' | 'capture' | 'rest' | 'done' | 'failed';

export interface CalibrationProgress {
  readonly step: CalibrationStep;
  readonly classIndex: ClassIndex | null;
  readonly label: string | null;
  readonly attempt: 1 | 2;
  readonly accepted: number;
  readonly target: number;
  /** Time left in the current step (countdown, capture or rest). */
  readonly remainingMs: number;
  readonly elapsedMs: number;
  /** One sentence for the banner: the instruction, or which sound failed and why. */
  readonly message: string;
  readonly noisyWarning: boolean;
}

export type CalibrationFailure = 'face-not-found' | 'no-audio' | 'sound-failed' | 'training-failed' | 'cancelled';

export type CalibrationResult =
  | Readonly<{ ok: true; draft: DraftProfile; profile: Profile; noisy: boolean }>
  | Readonly<{ ok: false; reason: CalibrationFailure; message: string; classIndex?: ClassIndex }>;

export interface CalibrationController {
  start(labels?: readonly [string, string, string]): Promise<CalibrationResult>;
  pushAudio(block: AudioBlock): void;
  pushFace(frame: FaceFrame): void;
  tick(nowMs?: number): void;
  onProgress(l: (p: CalibrationProgress) => void): () => void;
  cancel(): void;
  running(): boolean;
}

export interface CalibrationDeps {
  readonly now: () => number;
  readonly gate?: GateParams;
  readonly burst?: BurstParams;
}

type Phase =
  | Readonly<{ kind: 'idle' }>
  | Readonly<{ kind: 'silence'; untilMs: number }>
  | Readonly<{ kind: 'countdown'; cls: ClassIndex; attempt: 1 | 2; untilMs: number }>
  | Readonly<{ kind: 'capture'; cls: ClassIndex; attempt: 1 | 2; untilMs: number }>
  | Readonly<{ kind: 'rest'; next: Readonly<{ cls: ClassIndex; attempt: 1 | 2 }> | null; untilMs: number }>;

function percentP95(values: readonly number[]): number {
  return percentileNearestRank(values, CONSTANTS.burst.D2_PERCENTILE);
}

export function createCalibrationController(deps: CalibrationDeps): CalibrationController {
  const gate = deps.gate ?? DEFAULT_GATE_PARAMS;
  const burst = deps.burst ?? DEFAULT_BURST_PARAMS;
  const listeners = new Set<(p: CalibrationProgress) => void>();

  let phase: Phase = { kind: 'idle' };
  let labels: readonly [string, string, string] = DEFAULT_LABELS;
  let resolve: ((r: CalibrationResult) => void) | null = null;
  let startedMs = 0;
  let framer: StreamingFramer | null = null;
  let nextSample: number | null = null;

  // Silence evidence (energies only; no samples).
  let silenceEnergies: number[] = [];
  let silenceFaces: HeadSample[] = [];
  let silenceLevelDb = 0;
  let noisy = false;
  let neutralPose = { yawDeg: 0, pitchDeg: 0 };
  let baseline: Mouth = { jawOpen: 0, mouthStretch: 0, mouthPucker: 0 };

  // Capture evidence.
  let tracker: CaptureTracker | null = null;
  let accepted = 0;
  let heardVoice = false;
  let recentFaces: HeadSample[] = [];
  let mfccs: [Mfcc12[], Mfcc12[], Mfcc12[]] = [[], [], []];
  let counts: [number, number, number] = [0, 0, 0];
  let peaks: Mouth[] = [];
  let message = '';

  const reset = (): void => {
    framer = null; nextSample = null;
    silenceEnergies = []; silenceFaces = []; noisy = false;
    tracker = null; accepted = 0; heardVoice = false; recentFaces = [];
    mfccs = [[], [], []]; counts = [0, 0, 0]; peaks = []; message = '';
  };

  const labelOf = (cls: ClassIndex): string => labels[cls];

  const progress = (now: number): CalibrationProgress => {
    const step: CalibrationStep = phase.kind === 'idle' ? 'done' : phase.kind;
    const cls = phase.kind === 'countdown' || phase.kind === 'capture' ? phase.cls
      : phase.kind === 'rest' && phase.next !== null ? phase.next.cls : null;
    const attempt = phase.kind === 'countdown' || phase.kind === 'capture' ? phase.attempt
      : phase.kind === 'rest' && phase.next !== null ? phase.next.attempt : 1;
    return {
      step,
      classIndex: cls,
      label: cls === null ? null : labelOf(cls),
      attempt,
      accepted: phase.kind === 'capture' ? accepted : 0,
      target: C.TEACH_BURSTS,
      remainingMs: phase.kind === 'idle' ? 0 : Math.max(0, phase.untilMs - now),
      elapsedMs: Math.max(0, now - startedMs),
      message,
      noisyWarning: noisy,
    };
  };

  const emit = (now: number): void => {
    const p = progress(now);
    for (const l of [...listeners]) l(p);
  };

  const finish = (r: CalibrationResult, now: number): void => {
    const done = resolve;
    resolve = null;
    phase = { kind: 'idle' };
    message = r.ok ? 'Calibration done.' : r.message;
    const final: CalibrationProgress = { ...progress(now), step: r.ok ? 'done' : 'failed', message };
    for (const l of [...listeners]) l(final);
    reset();
    done?.(r);
  };

  const beginCapture = (cls: ClassIndex, attempt: 1 | 2, now: number): void => {
    tracker = createCaptureTracker(gate, burst, silenceLevelDb);
    accepted = 0;
    heardVoice = false;
    phase = { kind: 'capture', cls, attempt, untilMs: now + C.CAPTURE_TIMEOUT_MS };
    message = `Say “${labelOf(cls)}” short and clear, ${C.TEACH_BURSTS} times, with a short pause between.`;
  };

  const beginCountdown = (cls: ClassIndex, attempt: 1 | 2, now: number): void => {
    phase = { kind: 'countdown', cls, attempt, untilMs: now + C.COUNTDOWN_MS };
    message = attempt === 1 ? `Get ready to say “${labelOf(cls)}”.` : `Once more: get ready to say “${labelOf(cls)}”.`;
  };

  const train = (now: number): void => {
    for (const cls of CLASSES) {
      if (counts[cls] < C.TEACH_BURSTS || mfccs[cls].length < C.TEACH_MIN_HOPS_PER_CLASS) {
        finish({
          ok: false, reason: 'training-failed', classIndex: cls,
          message: `Not enough voiced sound for “${labelOf(cls)}”. No profile was saved; calibrate again.`,
        }, now);
        return;
      }
    }
    const training = CLASSES.flatMap((classIndex) => mfccs[classIndex].map((mfcc) => ({ classIndex, mfcc })));
    const model = trainGaussianModel(training);
    const d2 = (cls: ClassIndex): number => percentP95(mfccs[cls].map((m) => mahalanobisD2(model, cls, m)));
    const audio: AudioProfile = {
      schemaVersion: 2,
      classes: CLASSES.map((i) => ({ command: AUDIO_COMMANDS[i], label: labelOf(i) })),
      model,
      d2P95: [d2(0), d2(1), d2(2)],
      trainingBurstCounts: [counts[0], counts[1], counts[2]],
      silenceLevelDb,
      lowSeparabilityFlag: false,
    };
    const draft: DraftProfile = {
      profile: audio,
      warnings: separabilityWarnings(pairwiseSeparability(model), C.SEPARABILITY_THRESHOLD),
    };
    // Day 1: separability is advisory (R2); the flag records it and calibration continues.
    const finalAudio = finalizeProfile(draft, true);
    const profile: Profile = {
      ...finalAudio,
      neutralPose,
      mouthBaseline: baseline,
      comfortableAmplitude: comfortableAmplitude(peaks),
    };
    finish({ ok: true, draft, profile, noisy }, now);
  };

  const endCapture = (now: number): void => {
    if (phase.kind !== 'capture') return;
    const { cls, attempt } = phase;
    if (accepted >= C.TEACH_BURSTS && tracker !== null) {
      mfccs[cls] = tracker.voicedMfccs().slice();
      counts[cls] = accepted;
      tracker = null;
      const nextCls = CLASSES[cls + 1];
      if (nextCls === undefined) { train(now); return; }
      phase = { kind: 'rest', next: { cls: nextCls, attempt: 1 }, untilMs: now + C.REST_MS };
      message = `Good. Rest for a moment.`;
      return;
    }
    // Discard this window's evidence, including its mouth peaks.
    peaks = peaks.slice(0, peaks.length - accepted);
    tracker = null;
    const why = !heardVoice
      ? 'no voiced sound was heard (speak louder or move closer)'
      : `only ${accepted} of ${C.TEACH_BURSTS} were accepted (keep each one short, about a quarter second, with a pause before it)`;
    if (attempt === 2) {
      finish({
        ok: false, reason: 'sound-failed', classIndex: cls,
        message: `“${labelOf(cls)}” failed again: ${why}. No profile was saved.`,
      }, now);
      return;
    }
    phase = { kind: 'rest', next: { cls, attempt: 2 }, untilMs: now + C.REST_MS };
    message = `“${labelOf(cls)}” failed: ${why}. It will repeat once.`;
  };

  const advance = (now: number): void => {
    for (let guard = 0; guard < 8; guard += 1) {
      switch (phase.kind) {
        case 'idle': return;
        case 'silence': {
          if (now < phase.untilMs) return;
          const s = summarizeSilence(silenceEnergies, silenceFaces);
          silenceEnergies = []; silenceFaces = [];
          if (!s.ok) {
            finish(s.reason === 'face-not-found'
              ? {
                  ok: false, reason: 'face-not-found',
                  message: `Your face was found in ${Math.round(s.faceFraction * 100)}% of the silence (needs ${Math.round(C.FACE_FOUND_MIN * 100)}%). Face the camera in good light and try again.`,
                }
              : { ok: false, reason: 'no-audio', message: 'No microphone audio arrived during the silence. Check the microphone and try again.' },
            now);
            return;
          }
          silenceLevelDb = s.silenceLevelDb;
          noisy = s.noisy;
          neutralPose = s.neutralPose;
          baseline = s.mouthBaseline;
          beginCountdown(0, 1, now);
          break;
        }
        case 'countdown':
          if (now < phase.untilMs) return;
          beginCapture(phase.cls, phase.attempt, now);
          break;
        case 'capture':
          if (now < phase.untilMs && accepted < C.TEACH_BURSTS) return;
          endCapture(now);
          break;
        case 'rest':
          if (now < phase.untilMs) return;
          if (phase.next === null) { phase = { kind: 'idle' }; return; }
          beginCountdown(phase.next.cls, phase.next.attempt, now);
          break;
      }
    }
  };

  const onFrame = (frame: RawFrame): void => {
    const now = deps.now();
    advance(now);
    if (phase.kind === 'silence') { silenceEnergies.push(frame.energyDb); return; }
    if (phase.kind !== 'capture' || tracker === null) return;
    if (frame.energyDb >= silenceLevelDb + gate.energyOpenDb) heardVoice = true;
    const r = tracker.push({ ...frame, gateOpen: false, floorDb: null, classification: null });
    if (r.accepted > accepted) {
      accepted = r.accepted;
      // Relative to the newest face sample, so the window does not depend on the face clock matching now().
      const newest = recentFaces.length === 0 ? 0 : recentFaces[recentFaces.length - 1]!.tMs;
      const window = recentFaces.filter((f) => f.tMs >= newest - MOUTH_LOOKBACK_MS);
      const peak = mouthPeakOverBaseline(window, baseline);
      if (peak !== null) peaks.push(peak);
      message = `“${labelOf(phase.cls)}”: ${accepted} of ${C.TEACH_BURSTS}.`;
      if (accepted >= C.TEACH_BURSTS) advance(now);
      emit(now);
    }
  };

  return {
    start(next = DEFAULT_LABELS) {
      if (resolve !== null) return Promise.resolve({ ok: false, reason: 'cancelled', message: 'Calibration is already running.' });
      reset();
      labels = next;
      const now = deps.now();
      startedMs = now;
      phase = { kind: 'silence', untilMs: now + C.SILENCE_MS };
      message = 'Stay quiet, keep your mouth closed and look at the centre of the screen.';
      const p = new Promise<CalibrationResult>((r) => { resolve = r; });
      emit(now);
      return p;
    },

    pushAudio(block) {
      if (phase.kind === 'idle') return;
      if (framer === null || nextSample !== block.firstSample) {
        framer = createStreamingFramer(onFrame, { originSample: block.firstSample, yinThresholds: () => gate });
      }
      nextSample = block.firstSample + block.pcm.length;
      framer.push(block.pcm);
    },

    pushFace(frame) {
      if (phase.kind === 'idle') return;
      const s = frame.sample;
      if (phase.kind === 'silence') silenceFaces.push(s);
      recentFaces.push(s);
      if (recentFaces[0]!.tMs < s.tMs - 2 * MOUTH_LOOKBACK_MS) {
        recentFaces = recentFaces.filter((f) => f.tMs >= s.tMs - 2 * MOUTH_LOOKBACK_MS);
      }
    },

    tick(nowMs) {
      const now = nowMs ?? deps.now();
      if (phase.kind === 'idle') return;
      advance(now);
      if (resolve !== null) emit(now);
    },

    onProgress(l) {
      listeners.add(l);
      return () => { listeners.delete(l); };
    },

    cancel() {
      if (resolve === null) return;
      finish({ ok: false, reason: 'cancelled', message: 'Calibration stopped. No profile was saved.' }, deps.now());
    },

    running: () => resolve !== null,
  };
}
