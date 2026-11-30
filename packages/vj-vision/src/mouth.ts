import type { MonoMs, Pose } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { MouthClass, MouthClassifier, MouthFeatures, MouthTrainingFrame } from './types.ts';

const { mouth: limits, voiceRest, fusion, dsp, burst } = CONSTANTS;

export const MOUTH_CLASSES = ['rest', 'ee', 'oo', 'talk', 'smile', 'ah-shape'] as const satisfies readonly MouthClass[];

export interface MouthLandmark {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
}

export interface MouthMeasurement {
  readonly features: MouthFeatures;
  readonly iodPx: number;
  readonly missing: readonly string[];
}

// credit: Tracky Mouse (MIT) mouth aspect ratio; H4 adds 3D lip-pair distances scaled by IOD.
export function mouthFeatures(
  landmarks: readonly MouthLandmark[],
  width: number,
  height: number,
  blendshapes: ReadonlyMap<string, number>,
): MouthMeasurement | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  const distance = (a: number, b: number): number => {
    const first = landmarks[a];
    const second = landmarks[b];
    if (first === undefined || second === undefined) return NaN;
    return Math.hypot(
      (first.x - second.x) * width,
      (first.y - second.y) * height,
      ((first.z ?? 0) - (second.z ?? 0)) * width,
    );
  };
  const iod = distance(33, 263);
  const gap = (distance(81, 178) + distance(13, 14) + distance(311, 402)) / 3;
  const mouthWidth = distance(78, 308);
  if (!Number.isFinite(iod) || !Number.isFinite(gap) || !Number.isFinite(mouthWidth)
    || iod <= 0 || mouthWidth <= 0) return null;

  const missing: string[] = [];
  const score = (name: string): number => {
    const direct = blendshapes.get(name);
    if (direct !== undefined && Number.isFinite(direct)) return Math.max(0, Math.min(1, direct));
    const sides = [blendshapes.get(name + 'Left'), blendshapes.get(name + 'Right')]
      .filter((value): value is number => value !== undefined && Number.isFinite(value));
    if (sides.length === 0) {
      missing.push(name);
      return 0;
    }
    return sides.reduce((sum, value) => sum + Math.max(0, Math.min(1, value)), 0) / sides.length;
  };

  return {
    features: [
      gap / iod, mouthWidth / iod, gap / mouthWidth,
      score('jawOpen'), score('mouthClose'), score('mouthFunnel'), score('mouthPucker'),
      score('mouthSmile'), score('mouthStretch'), score('mouthLowerDown'), score('mouthPress'),
    ],
    iodPx: (iod / width) * CONSTANTS.head.CAMERA_WIDTH,
    missing,
  };
}

type Classes<T> = Readonly<Record<MouthClass, T>>;

export interface MouthTrainingReport {
  readonly heldAccuracy: number;
  readonly openAsTalkOrSmile: number;
  readonly confusion: Classes<Classes<number>>;
  readonly acceptable: boolean;
}

export interface TrainedMouthClassifier extends MouthClassifier {
  readonly mean: MouthFeatures;
  readonly std: MouthFeatures;
  readonly report: MouthTrainingReport;
}

type ScaledClassifier = MouthClassifier & Partial<Pick<TrainedMouthClassifier, 'mean' | 'std'>>;
type FittedClassifier = Omit<TrainedMouthClassifier, 'report'>;

function perClass<T>(select: (label: MouthClass) => T): Record<MouthClass, T> {
  return {
    rest: select('rest'), 'ah-shape': select('ah-shape'), ee: select('ee'),
    oo: select('oo'), talk: select('talk'), smile: select('smile'),
  };
}

function vector(select: (index: number) => number): MouthFeatures {
  return [
    select(0), select(1), select(2), select(3), select(4), select(5),
    select(6), select(7), select(8), select(9), select(10),
  ];
}

function usable(features: MouthFeatures): boolean {
  return features.length === 11 && Array.from(features).every(Number.isFinite);
}

function average(rows: readonly MouthFeatures[]): MouthFeatures {
  return vector(index => rows.reduce((sum, row) => sum + row[index] / rows.length, 0));
}

function scale(row: MouthFeatures, mean: MouthFeatures, std: MouthFeatures): MouthFeatures {
  return vector(index => (row[index] - mean[index]) / std[index]);
}

function distance(a: MouthFeatures, b: MouthFeatures): number {
  return Math.hypot(...a.map((value, index) => value - b[index]));
}

function fit(groups: Classes<readonly MouthFeatures[]>): FittedClassifier {
  const rows = MOUTH_CLASSES.flatMap(label => groups[label]);
  const mean = average(rows);
  const std = vector(index => {
    const variance = rows.reduce((sum, row) => sum + (row[index] - mean[index]) ** 2 / rows.length, 0);
    return Math.sqrt(Math.max(variance, dsp.VARIANCE_FLOOR_EPSILON));
  });
  const classes = perClass(label => {
    const points = groups[label].map(row => scale(row, mean, std));
    const centroid = average(points);
    const distances = points.map(point => distance(point, centroid)).sort((a, b) => a - b);
    return { centroid, distanceP95: distances[Math.ceil(distances.length * burst.D2_PERCENTILE) - 1] };
  });
  return { mean, std, classes };
}

function distancesTo(model: ScaledClassifier, features: MouthFeatures): Classes<number> {
  const point = model.mean && model.std ? scale(features, model.mean, model.std) : features;
  return perClass(label => distance(point, model.classes[label].centroid));
}

function nearest(distances: Classes<number>): MouthClass {
  // Prefer a negative class on ties so an ambiguous frame cannot become an opening.
  return MOUTH_CLASSES.reduce((best, label) => distances[label] < distances[best] ? label : best);
}

// credit: Tokk (MIT) personalized negative classes and per-class p95 rejection.
// H4 uses a centroid per standardized class and measures confusion on a held-out tail.
export function trainMouthClassifier(frames: readonly MouthTrainingFrame[]): TrainedMouthClassifier {
  const groups = perClass<MouthFeatures[]>(() => []);
  for (const { label, features } of frames) {
    if (!Object.hasOwn(groups, label) || !usable(features)) throw new RangeError('Invalid mouth training frame');
    groups[label].push(features);
  }
  const missing = MOUTH_CLASSES.filter(label => groups[label].length < limits.MOUTH_MIN_FRAMES_PER_CLASS);
  if (missing.length > 0) throw new RangeError('Too few mouth training frames for ' + missing.join(', '));

  // Keep the last fifth of each take out of both normalization and centroid fitting.
  const split = (label: MouthClass) => Math.floor(groups[label].length * 4 / 5);
  const validation = fit(perClass(label => groups[label].slice(0, split(label))));
  const held = perClass(label => groups[label].slice(split(label)));
  const confusion = perClass(label => {
    const counts = perClass(() => 0);
    for (const features of held[label]) counts[nearest(distancesTo(validation, features))]++;
    return counts;
  });
  const correct = MOUTH_CLASSES.reduce((sum, label) => sum + confusion[label][label], 0);
  const total = MOUTH_CLASSES.reduce((sum, label) => sum + held[label].length, 0);
  const openAsTalkOrSmile = (confusion['ah-shape'].talk + confusion['ah-shape'].smile) / held['ah-shape'].length;
  return {
    ...fit(groups),
    report: {
      heldAccuracy: correct / total,
      openAsTalkOrSmile,
      confusion,
      acceptable: openAsTalkOrSmile <= limits.MOUTH_CONFUSION_MAX,
    },
  };
}

export interface MouthReading {
  readonly label: MouthClass | null;
  readonly score: number;
}

export function readMouth(
  model: ScaledClassifier, features: MouthFeatures, rejectFactor: number = limits.MOUTH_REJECT_FACTOR,
): MouthReading {
  if (!usable(features) || !Number.isFinite(rejectFactor) || rejectFactor < 0) return { label: null, score: -1 };
  const distances = distancesTo(model, features);
  const best = nearest(distances);
  const label = distances[best] <= model.classes[best].distanceP95 * rejectFactor ? best : null;
  const open = distances['ah-shape'];
  const negative = Math.min(distances.rest, distances.ee, distances.oo, distances.talk, distances.smile);
  const sum = open + negative;
  const score = open > model.classes['ah-shape'].distanceP95 * rejectFactor || !Number.isFinite(sum)
    ? -1
    : sum === 0 ? 0 : (negative - open) / sum;
  return { label, score };
}

export function classifyMouth(
  model: ScaledClassifier, features: MouthFeatures, rejectFactor: number = limits.MOUTH_REJECT_FACTOR,
): MouthClass | null {
  return readMouth(model, features, rejectFactor).label;
}

export interface MouthState {
  readonly lastMs: MonoMs | null;
  readonly scores: readonly number[];
  readonly riseSinceMs: MonoMs | null;
  readonly riseReached: boolean;
  readonly onsetMs: MonoMs | null;
  readonly onFrames: number;
  readonly openings: readonly MonoMs[];
  readonly talkUntilMs: number;
  readonly open: boolean;
}

export const INITIAL_MOUTH_STATE: MouthState = Object.freeze({
  lastMs: null,
  scores: Object.freeze([]),
  riseSinceMs: null,
  riseReached: false,
  onsetMs: null,
  onFrames: 0,
  openings: Object.freeze([]),
  talkUntilMs: -Infinity,
  open: false,
});

export interface MouthStateInput extends Pose {
  readonly tMs: MonoMs;
  readonly score: number;
  readonly faceFound: boolean;
  readonly iodPx: number;
  readonly headSpeedDps: number;
}

export interface MouthStep {
  readonly state: MouthState;
  readonly valid: boolean;
  readonly score: number | null;
  readonly open: boolean;
  readonly talking: boolean;
  readonly event: 'open' | 'close' | null;
}

function mouthStepResult(
  state: MouthState, tMs: MonoMs, score: number | null, event: MouthStep['event'] = null,
): MouthStep {
  return { state, valid: score !== null, score, open: state.open, talking: tMs < state.talkUntilMs, event };
}

export function stepMouth(state: MouthState, frame: MouthStateInput): MouthStep {
  const { tMs } = frame;
  if (!Number.isFinite(tMs) || (state.lastMs !== null && tMs <= state.lastMs)) {
    return mouthStepResult(state, tMs, null);
  }
  const discontinuity = state.lastMs !== null && tMs - state.lastMs > fusion.POINTER_FRESH_MS;
  const detection = discontinuity ? INITIAL_MOUTH_STATE : state;
  const openings = state.openings.filter(time => time > tMs - limits.TALK_WINDOW_MS);
  const tracking = { lastMs: tMs, openings, talkUntilMs: state.talkUntilMs };
  if (!frame.faceFound || !Number.isFinite(frame.iodPx) || frame.iodPx < limits.MOUTH_MIN_IOD_PX
    || !(Math.abs(frame.yawDeg) <= limits.MOUTH_ANGLE_MAX_DEG)
    || !(Math.abs(frame.pitchDeg) <= limits.MOUTH_ANGLE_MAX_DEG)
    || !Number.isFinite(frame.score)) {
    return mouthStepResult({ ...INITIAL_MOUTH_STATE, ...tracking }, tMs, null);
  }

  const scores = [...detection.scores, frame.score].slice(-limits.MOUTH_MEDIAN_FRAMES);
  const score = scores.length === limits.MOUTH_MEDIAN_FRAMES
    ? scores.slice().sort((a, b) => a - b)[Math.floor(scores.length / 2)]
    : frame.score;
  const recent = { ...detection, ...tracking, scores };
  if (score <= limits.MOUTH_OPEN_S_OFF) {
    const closed = { ...INITIAL_MOUTH_STATE, ...tracking, scores };
    return mouthStepResult(closed, tMs, score, detection.open ? 'close' : null);
  }
  if (detection.open) return mouthStepResult(recent, tMs, score);

  const slowHead = Number.isFinite(frame.headSpeedDps) && Math.abs(frame.headSpeedDps) <= limits.HEAD_SPEED_MAX_DPS;
  if (!slowHead) return mouthStepResult({ ...INITIAL_MOUTH_STATE, ...tracking, scores }, tMs, score);
  const riseSinceMs = detection.riseSinceMs ?? tMs;
  const riseReached = detection.riseReached
    || (score >= voiceRest.ARM_FRACTION && tMs - riseSinceMs <= limits.MOUTH_RISE_MAX_MS);
  const onFrames = detection.onsetMs !== null || score >= limits.MOUTH_OPEN_S_ON ? detection.onFrames + 1 : 0;
  const starts = detection.onsetMs === null && onFrames >= Math.ceil(limits.MOUTH_MEDIAN_FRAMES / 2);
  const onsetMs = detection.onsetMs ?? (starts ? detection.lastMs : null);
  const nextOpenings = starts && onsetMs !== null ? [...openings, onsetMs] : openings;
  const talkUntilMs = starts && nextOpenings.length >= limits.TALK_TOGGLES
    ? tMs + limits.TALK_BLOCK_MS
    : state.talkUntilMs;
  const open = onsetMs !== null && riseReached && tMs - onsetMs >= limits.MOUTH_OPEN_MIN_MS;
  return mouthStepResult({
    ...recent, riseSinceMs, riseReached, onsetMs, onFrames, open, openings: nextOpenings, talkUntilMs,
  }, tMs, score, open ? 'open' : null);
}
