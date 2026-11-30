// Task 14.2 [test] - @vj/vision personal mouth classifier: nearest centroid with negative classes and a reject radius.
// Validates: R14.3, R14.4 (mouth evidence for a command), R10.4 (a silent opening is an "ah-shape" and nothing else),
//            R?-mouth-classifier (6 classes rest/ah-shape/ee/oo/talk/smile, reject beyond MOUTH_REJECT_FACTOR x p95).
// Properties: P?-mouth (own training frames classify to their own label; negative classes are never "ah-shape";
//             points outside every class radius are rejected; a larger factor only accepts more).
// Interface source: packages/vj-vision/src/{mouth,types}.ts (trainMouthClassifier, classifyMouth, MouthClassifier),
//   km findings (T3 nearest-centroid, tau_c = 1.5 x p95, 11 features, >= 50 frames per class), tasks.md 11.1.
//
// Assumptions stated for the implementer:
//  M1  `classifyMouth(model, features, rejectFactor)` returns the nearest class label, or null when the distance to
//      that class exceeds rejectFactor x its distanceP95 (the metric is the implementation's; tests only use point
//      sets whose separation is two orders of magnitude from the radius, so the metric does not matter).
//  M2  Feature values are raw (unstandardised); the classifier may standardise internally.
//  M3  `stepMouth(state, frame)` (packages/vj-vision/src/mouth.ts) is the filtered score with hysteresis, minimum
//      open time, rise limit, talk blocking and quality gates. Tests drive it with the km findings numbers
//      (MOUTH_OPEN_MIN_MS 100, MOUTH_RISE_MAX_MS 250, MOUTH_OPEN_S_OFF 0, TALK_TOGGLES 3 in TALK_WINDOW_MS 1500,
//      TALK_BLOCK_MS 1000, MOUTH_MIN_IOD_PX 60, MOUTH_ANGLE_MAX_DEG 35, HEAD_SPEED_MAX_DPS 90) on a 33 ms frame grid.
//  M4  `trainMouthClassifier` throws when a class has fewer than MOUTH_MIN_FRAMES_PER_CLASS (50) frames, and the
//      returned `report` carries the post-training confusion check (`openAsTalkOrSmile`, `acceptable` against
//      MOUTH_CONFUSION_MAX 10%). Rejecting a bad take is a spec rule; the throw and the `report` shape are the
//      implementation's current API.

import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@vj/dsp';
import { INITIAL_MOUTH_STATE, classifyMouth, stepMouth, trainMouthClassifier } from '../src/mouth.ts';
import type { MonoMs } from '@vj/contracts';
import type { MouthClass, MouthFeatures, MouthTrainingFrame } from '../src/types.ts';

// 100 trainings of 6 x 60 frames each are slower than the 5 s default on a loaded machine.
vi.setConfig({ testTimeout: 60_000 });

const FC = { numRuns: 100, seed: 20261129 } as const;
const REJECT = CONSTANTS.mouth.MOUTH_REJECT_FACTOR;
const CLASSES: readonly MouthClass[] = ['rest', 'ah-shape', 'ee', 'oo', 'talk', 'smile'];
const NEGATIVE: readonly MouthClass[] = ['rest', 'ee', 'oo', 'talk', 'smile'];
const FRAMES_PER_CLASS = CONSTANTS.mouth.MOUTH_MIN_FRAMES_PER_CLASS + 10;
const NOISE = 0.05;

/** Class centroids: 11 features; every feature differs between all six classes, so every class pair is >= sqrt(11) apart. */
const CENTROIDS: Readonly<Record<MouthClass, readonly number[]>> = Object.fromEntries(
  CLASSES.map((label, k) => [label, Array.from({ length: 11 }, (_, i) => ((k + i) % 6) + 0.1 * i)]),
) as unknown as Record<MouthClass, readonly number[]>;

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const asFeatures = (values: readonly number[]): MouthFeatures => {
  if (values.length !== 11) throw new Error('a MouthFeatures needs 11 values');
  return values as unknown as MouthFeatures;
};
const euclid = (a: readonly number[], b: readonly number[]): number => Math.hypot(...a.map((v, i) => v - (b[i] ?? 0)));
const noiseArb = fc.array(fc.double({ min: -NOISE, max: NOISE, noNaN: true }), { minLength: 11, maxLength: 11 });

/** One training set: FRAMES_PER_CLASS noisy frames around each centroid, from a seeded noise stream. */
const trainingArb = fc
  .array(noiseArb, { minLength: FRAMES_PER_CLASS, maxLength: FRAMES_PER_CLASS })
  .map((noises) => {
    const frames: MouthTrainingFrame[] = [];
    for (const label of CLASSES) {
      noises.forEach((noise, n) => {
        // Rotate the noise vector per class so the classes do not share identical noise.
        const rotated = noise.map((_, i) => noise[(i + CLASSES.indexOf(label)) % 11] ?? 0);
        frames.push({ label, features: asFeatures(CENTROIDS[label].map((c, i) => c + (rotated[i] ?? 0) * (1 + (n % 3) / 3))) });
      });
    }
    return frames;
  });

const meanOf = (frames: readonly MouthTrainingFrame[], label: MouthClass): number[] => {
  const own = frames.filter((f) => f.label === label);
  return Array.from({ length: 11 }, (_, i) => own.reduce((sum, f) => sum + (f.features[i] ?? 0), 0) / own.length);
};

describe('test fixture sanity (so a failure is the classifier, not the data)', () => {
  it('the six class centroids are at least 3 apart and MOUTH_REJECT_FACTOR is 1.5', () => {
    for (const a of CLASSES) for (const b of CLASSES) if (a !== b) expect(euclid(CENTROIDS[a], CENTROIDS[b])).toBeGreaterThan(3);
    expect(REJECT).toBe(1.5);
  });
});

describe('trainMouthClassifier (Validates: R?-mouth-classifier, R10.4; Property ?-mouth)', () => {
  it('returns all six classes, each with an 11-value finite centroid and a finite non-negative p95 distance', () => {
    // Feature: vocal-joystick, Property ?-mouth: the model has the six personal classes
    fc.assert(
      fc.property(trainingArb, (frames) => {
        const model = trainMouthClassifier(frames);
        return CLASSES.every((label) => {
          const c = model.classes[label];
          return c !== undefined && c.centroid.length === 11 && c.centroid.every(Number.isFinite)
            && Number.isFinite(c.distanceP95) && c.distanceP95 >= 0;
        });
      }),
      FC,
    );
  });

  it('is a pure function of the frames: the same input trains the same model and the input is not mutated', () => {
    fc.assert(
      fc.property(trainingArb, (frames) => {
        const copy = clone(frames);
        const first = trainMouthClassifier(Object.freeze(frames.map((f) => Object.freeze({ ...f, features: Object.freeze([...f.features]) as unknown as MouthFeatures }))));
        const second = trainMouthClassifier(copy);
        return JSON.stringify(first) === JSON.stringify(second);
      }),
      { ...FC, numRuns: 20 },
    );
  });
});

describe('classifyMouth: own classes and negative classes (Validates: R14.3, R14.4, R?-mouth-classifier; Property ?-mouth)', () => {
  const shareOwn = (frames: readonly MouthTrainingFrame[], model: ReturnType<typeof trainMouthClassifier>, label: MouthClass): number => {
    const own = frames.filter((f) => f.label === label);
    return own.filter((f) => classifyMouth(model, f.features, REJECT) === label).length / own.length;
  };

  it('at least 95% of each class\'s training frames classify to that class, and the rest are rejected, never another class', () => {
    // Feature: vocal-joystick, Property ?-mouth: own frames are accepted as their own class (p95 radius x 1.5)
    fc.assert(
      fc.property(trainingArb, (frames) => {
        const model = trainMouthClassifier(frames);
        return CLASSES.every((label) =>
          shareOwn(frames, model, label) >= 0.95
          && frames.filter((f) => f.label === label).every((f) => [label, null].includes(classifyMouth(model, f.features, REJECT)))
        );
      }),
      FC,
    );
  });

  it('negative classes (rest, ee, oo, talk, smile) are never classified as ah-shape, and ah-shape frames are not classified as any negative class', () => {
    // Feature: vocal-joystick, Property ?-mouth: negative mouth classes reject
    fc.assert(
      fc.property(trainingArb, (frames) => {
        const model = trainMouthClassifier(frames);
        const negativeOk = frames.filter((f) => NEGATIVE.includes(f.label)).every((f) => classifyMouth(model, f.features, REJECT) !== 'ah-shape');
        const ahOk = frames.filter((f) => f.label === 'ah-shape').every((f) => !NEGATIVE.includes(classifyMouth(model, f.features, REJECT) ?? 'ah-shape'));
        return negativeOk && ahOk && shareOwn(frames, model, 'ah-shape') >= 0.95;
      }),
      FC,
    );
  });

  it('the mean of each class classifies to that class', () => {
    fc.assert(
      fc.property(trainingArb, (frames) => {
        const model = trainMouthClassifier(frames);
        return CLASSES.every((label) => classifyMouth(model, asFeatures(meanOf(frames, label)), REJECT) === label);
      }),
      FC,
    );
  });
});

describe('classifyMouth: reject radius (Validates: R?-mouth-classifier, R10.4; Property ?-mouth)', () => {
  const farArb = fc.record({
    training: trainingArb,
    scale: fc.constantFrom(100, 1000, 10_000),
    sign: fc.constantFrom(-1, 1),
  });

  it('a point far from every class is rejected (null), whatever its nearest class', () => {
    // Feature: vocal-joystick, Property ?-mouth: reject beyond MOUTH_REJECT_FACTOR x p95
    fc.assert(
      fc.property(farArb, ({ training, scale, sign }) => {
        const model = trainMouthClassifier(training);
        return CLASSES.every((label) =>
          classifyMouth(model, asFeatures(CENTROIDS[label].map((c, i) => c + sign * scale * (1 + i / 11))), REJECT) === null);
      }),
      FC,
    );
  });

  it('the midpoint between two class centroids belongs to neither class (null at the default factor)', () => {
    fc.assert(
      fc.property(trainingArb, fc.constantFrom<[MouthClass, MouthClass]>(['ah-shape', 'talk'], ['ah-shape', 'smile'], ['ee', 'oo'], ['rest', 'ah-shape']), (frames, [a, b]) => {
        const model = trainMouthClassifier(frames);
        const mid = CENTROIDS[a].map((c, i) => (c + (CENTROIDS[b][i] ?? 0)) / 2);
        return classifyMouth(model, asFeatures(mid), REJECT) === null;
      }),
      FC,
    );
  });

  it('a larger factor only accepts more: accepted at f stays accepted, with the same label, at any f2 >= f', () => {
    const pointArb = fc.record({ label: fc.constantFrom(...CLASSES), shift: fc.double({ min: 0, max: 3, noNaN: true }) });
    fc.assert(
      fc.property(trainingArb, pointArb, fc.double({ min: 0.5, max: 3, noNaN: true }), fc.double({ min: 0, max: 50, noNaN: true }), (frames, p, f, extra) => {
        const model = trainMouthClassifier(frames);
        const x = asFeatures(CENTROIDS[p.label].map((c, i) => c + p.shift * (i % 2 === 0 ? 1 : -1) / 3));
        const small = classifyMouth(model, x, f);
        const large = classifyMouth(model, x, f + extra);
        return small === null || small === large;
      }),
      FC,
    );
  });

  it('the factor is used: a point outside every radius at 1.5 is accepted when the factor is effectively infinite, and rejected again at 0', () => {
    fc.assert(
      fc.property(trainingArb, (frames) => {
        const model = trainMouthClassifier(frames);
        const offCentre = asFeatures(CENTROIDS['ah-shape'].map((c, i) => c + (i % 2 === 0 ? 0.5 : -0.5)));
        return classifyMouth(model, offCentre, REJECT) === null
          && classifyMouth(model, offCentre, 1e9) === 'ah-shape'
          && classifyMouth(model, offCentre, 0) === null;
      }),
      FC,
    );
  });

  it('negative control: with no reject radius the midpoint is classified, so the reject test above is not vacuous', () => {
    const frames = CLASSES.flatMap((label) =>
      Array.from({ length: FRAMES_PER_CLASS }, (_, n) => ({
        label,
        features: asFeatures(CENTROIDS[label].map((c, i) => c + (((n * 7 + i * 3) % 11) - 5) / 100)),
      })),
    );
    const model = trainMouthClassifier(frames);
    const mid = CENTROIDS['ah-shape'].map((c, i) => (c + (CENTROIDS.talk[i] ?? 0)) / 2);
    expect(classifyMouth(model, asFeatures(mid), 1e9)).not.toBeNull();
    expect(classifyMouth(model, asFeatures(mid), REJECT)).toBeNull();
  });
});

describe('trainMouthClassifier: sample count and confusion check (Validates: R?-mouth-classifier, R1.14; Property ?-mouth)', () => {
  const frames = (perClass: number, override?: (label: MouthClass, n: number) => MouthFeatures | null): MouthTrainingFrame[] =>
    CLASSES.flatMap((label) =>
      Array.from({ length: perClass }, (_, n) => ({
        label,
        features: override?.(label, n) ?? asFeatures(CENTROIDS[label].map((c, i) => c + (((n * 7 + i * 3) % 11) - 5) / 100)),
      })),
    );

  it('MOUTH_MIN_FRAMES_PER_CLASS is 50: 50 frames per class train, 49 in any class throw', () => {
    expect(CONSTANTS.mouth.MOUTH_MIN_FRAMES_PER_CLASS).toBe(50);
    expect(() => trainMouthClassifier(frames(50))).not.toThrow();
    const dropOne = frames(50);
    dropOne.splice(dropOne.findIndex((f) => f.label === 'smile'), 1);
    expect(() => trainMouthClassifier(dropOne)).toThrow();
  });

  it('well separated classes pass the confusion check; an ah-shape take whose last fifth looks like talk fails it', () => {
    expect(trainMouthClassifier(frames(60)).report.acceptable).toBe(true);
    const confusable = frames(60, (label, n) => (label === 'ah-shape' && n >= 48 ? asFeatures(CENTROIDS.talk) : null));
    const report = trainMouthClassifier(confusable).report;
    expect(report.openAsTalkOrSmile).toBeGreaterThan(CONSTANTS.mouth.MOUTH_CONFUSION_MAX);
    expect(report.acceptable).toBe(false);
  });
});

describe('stepMouth: filtered score, quality gates, talk blocking (Validates: R10.4, R14.4, R?-mouth-classifier; Property ?-mouth)', () => {
  const M = CONSTANTS.mouth;
  type Frame = Parameters<typeof stepMouth>[1];
  const FRAME_MS = 33;
  const frame = (tMs: number, score: number, over: Partial<Frame> = {}): Frame => ({
    tMs: tMs as MonoMs, score, faceFound: true, iodPx: 120, headSpeedDps: 0, yawDeg: 0, pitchDeg: 0, ...over,
  });
  /** Feeds scores on a 33 ms grid starting at t = 1000; returns every step. */
  function play(scores: readonly number[], over: Partial<Frame> | ((i: number) => Partial<Frame>) = {}) {
    let state = INITIAL_MOUTH_STATE;
    return scores.map((score, i) => {
      const step = stepMouth(state, frame(1000 + i * FRAME_MS, score, typeof over === 'function' ? over(i) : over));
      state = step.state;
      return { ...step, tMs: 1000 + i * FRAME_MS };
    });
  }
  const repeat = (value: number, count: number): number[] => Array.from({ length: count }, () => value);

  it('opens only after MOUTH_OPEN_MIN_MS (100 ms) of a clear opening, and reports one open event then one close event', () => {
    // Feature: vocal-joystick, Property ?-mouth: minimum open time, hysteresis to close at score <= MOUTH_OPEN_S_OFF
    const steps = play([...repeat(0.9, 12), ...repeat(-0.5, 4)]);
    const opens = steps.filter((s) => s.event === 'open');
    expect(opens.length).toBeGreaterThanOrEqual(1);
    expect((opens[0]?.tMs ?? 0) - 1000).toBeGreaterThanOrEqual(M.MOUTH_OPEN_MIN_MS);
    expect(steps.filter((s) => s.event === 'close')).toHaveLength(1);
    expect(steps.at(-1)?.open).toBe(false);
  });

  it('a blip shorter than MOUTH_OPEN_MIN_MS (two frames, 66 ms) never opens', () => {
    expect(play([...repeat(0.9, 2), ...repeat(-0.5, 10)]).some((s) => s.open || s.event === 'open')).toBe(false);
  });

  it('hysteresis: once open, a score between MOUTH_OPEN_S_OFF and MOUTH_OPEN_S_ON keeps the mouth open', () => {
    const steps = play([...repeat(0.9, 12), ...repeat(0.1, 10)]);
    expect(steps.at(-1)?.open).toBe(true);
    expect(steps.filter((s) => s.event === 'close')).toHaveLength(0);
  });

  it('rise limit: a slow climb to 0.5 over more than MOUTH_RISE_MAX_MS (a yawn) never opens; a fast one does', () => {
    const slow = play([...repeat(0.21, 14), ...repeat(0.9, 12)]); // 14 frames = 462 ms above 0 before reaching 0.5
    expect(slow.some((s) => s.event === 'open')).toBe(false);
    const fast = play(repeat(0.9, 12));
    expect(fast.some((s) => s.event === 'open')).toBe(true);
  });

  it('quality gates: IOD below MOUTH_MIN_IOD_PX (60), a head angle beyond 35 degrees or no face give an invalid frame that never opens', () => {
    for (const bad of [{ iodPx: 59 }, { yawDeg: 36 }, { pitchDeg: -36 }, { faceFound: false }]) {
      const steps = play(repeat(0.9, 14), bad);
      expect(steps.every((s) => !s.valid && !s.open && s.event !== 'open')).toBe(true);
    }
    for (const good of [{ iodPx: 60 }, { yawDeg: 35 }, { pitchDeg: -35 }]) {
      expect(play(repeat(0.9, 14), good).some((s) => s.event === 'open')).toBe(true);
    }
  });

  it('a head turning faster than HEAD_SPEED_MAX_DPS (90) cannot start an opening; 90 can', () => {
    expect(play(repeat(0.9, 14), { headSpeedDps: 91 }).some((s) => s.event === 'open')).toBe(false);
    expect(play(repeat(0.9, 14), { headSpeedDps: 90 }).some((s) => s.event === 'open')).toBe(true);
  });

  it('talk blocking: TALK_TOGGLES (3) openings inside TALK_WINDOW_MS set talking for about TALK_BLOCK_MS (1000), two do not', () => {
    // Feature: vocal-joystick, Property ?-mouth: talking blocks the silent jaw command
    const cycle = [...repeat(0.9, 3), ...repeat(-0.5, 3)]; // one 200 ms open-close
    const talking = play([...cycle, ...cycle, ...cycle, ...repeat(-0.5, 60)]);
    const firstTalking = talking.findIndex((s) => s.talking);
    expect(firstTalking).toBeGreaterThan(-1);
    const lastTalking = talking.map((s) => s.talking).lastIndexOf(true);
    const blockedMs = (lastTalking - firstTalking) * FRAME_MS;
    expect(blockedMs).toBeGreaterThanOrEqual(M.TALK_BLOCK_MS - 2 * FRAME_MS);
    expect(blockedMs).toBeLessThanOrEqual(M.TALK_BLOCK_MS + M.TALK_WINDOW_MS);
    expect(talking.at(-1)?.talking).toBe(false);
    expect(play([...cycle, ...cycle, ...repeat(-0.5, 60)]).some((s) => s.talking)).toBe(false);
  });

  it('is a pure function: the same frames give the same steps, and a frame older than the last is ignored', () => {
    const scores = [...repeat(0.9, 8), ...repeat(-0.5, 4)];
    expect(JSON.stringify(play(scores))).toBe(JSON.stringify(play(scores)));
    const steps = play(scores);
    const last = steps.at(-1);
    if (last === undefined) throw new Error('no steps');
    const stale = stepMouth(last.state, frame(1000, 0.9));
    expect(stale.event).toBeNull();
    expect(stale.state).toEqual(last.state);
  });
});
