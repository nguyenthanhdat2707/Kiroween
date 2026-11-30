// Task v3-T3 [test] - @vj/vision adaptive settle with hysteresis (interaction v3 section 1 B).
// Validates: R23 (adaptive settle), R13.12 as amended by A3 (leash applies while not Settled), R13.4 (purity),
//            R13.10 (pure function of the HeadSample history).
// Interface source: packages/vj-vision/src/{head,types}.ts (stepSettle, DEFAULT_SETTLE_PARAMS, stepHeadPointer with
//   params.settle), CONSTANTS.head.SETTLE_* and TUNING_STEP in @vj/dsp, docs/spec-debate/proposal-v3.md R23/A3,
//   synthetic reference docs/spec-debate/sim/head-sim.mjs.
// Helpers (sample builders, bounds, params) follow packages/vj-vision/test/head.test.ts. They are copied, not
// imported, because head.test.ts is a test file and does not export them.
//
// Noise is synthetic and deterministic: mulberry32 PRNG, bounded "Gaussian-like" (mean of 3 uniforms), |noise| <= amp.
// Where a property failure points at the implementation, the test is kept and marked `// IMPLEMENTATION?`.
// Settled is entered only after the signed residual converges (biasYawDeg/biasPitchDeg, fast EWMA α 0.2, bound
// max(0.03°, 0.5·σ)), so the hysteresis fixtures use a zero-mean residual (see `jitter`).

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Bounds, MonoMs, Point, Pose } from '@vj/contracts';
import { CONSTANTS, TUNING_STEP } from '@vj/dsp';
import { DEFAULT_SETTLE_PARAMS, stepHeadPointer, stepSettle } from '../src/head.ts';
import type { HeadPointerParams, HeadPointerState, HeadSample, HeadStep, SettleParams, SettleState } from '../src/types.ts';

const FC = { seed: 42, numRuns: 200 } as const;
const H = CONSTANTS.head;
const ms = (n: number): MonoMs => n as MonoMs;

const STAGE: Bounds = { width: 1280, height: 720 };
const NEUTRAL: Pose = { yawDeg: 4, pitchDeg: -2 };
const FRAME_MS = 1000 / 30;

const BASE: HeadPointerParams = {
  yawRangeDeg: H.YAW_RANGE_DEG,
  pitchUpDeg: H.PITCH_UP_DEG,
  pitchDownDeg: H.PITCH_DOWN_DEG,
  minCutoffHz: H.ONE_EURO_MIN_CUTOFF_HZ,
  beta: H.ONE_EURO_BETA,
  dCutoffHz: H.ONE_EURO_DCUTOFF_HZ,
  leashPx: H.LEASH_PX,
};
const SETTLE: HeadPointerParams = { ...BASE, settle: DEFAULT_SETTLE_PARAMS };
const INITIAL: HeadPointerState = {
  filteredPose: null,
  filteredVelocity: null,
  lastValidMs: null,
  outsideZoneSinceMs: null,
  aim: null,
};

// ---- helpers --------------------------------------------------------------------------------------------------

function sample(tMs: number, yawRel: number, pitchRel: number, faceFound = true): HeadSample {
  return {
    tMs: ms(tMs),
    yawDeg: NEUTRAL.yawDeg + yawRel,
    pitchDeg: NEUTRAL.pitchDeg + pitchRel,
    jawOpen: 0,
    mouthStretch: 0,
    mouthPucker: 0,
    faceFound,
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bounded Gaussian-like noise in [-amp, amp]. */
function noiser(seed: number, amp: number): () => number {
  const rnd = mulberry32(seed);
  return () => (amp * ((rnd() * 2 - 1) + (rnd() * 2 - 1) + (rnd() * 2 - 1))) / 3;
}

const frameT = (i: number, startMs = 1000): number => Math.round(startMs + i * FRAME_MS);

function fold(history: readonly HeadSample[], params: HeadPointerParams): HeadStep[] {
  let state = INITIAL;
  const steps: HeadStep[] = [];
  for (const head of history) {
    const step = stepHeadPointer(state, head, NEUTRAL, STAGE, params);
    steps.push(step);
    state = step.state;
  }
  return steps;
}

function aimOf(step: HeadStep | undefined): Point {
  if (step === undefined || step.aim === null) throw new Error('expected a non-null aim');
  return step.aim;
}

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const clampStage = (p: Point): Point => ({
  x: Math.max(0, Math.min(STAGE.width, p.x)),
  y: Math.max(0, Math.min(STAGE.height, p.y)),
});
/** Projection of a pose (absolute angles) to stage px, same mapping as R13.3 (mirrors head.ts `project`). */
function projectPose(pose: Pose, params: HeadPointerParams = BASE): Point {
  const yawRel = pose.yawDeg - NEUTRAL.yawDeg;
  const pitchRel = pose.pitchDeg - NEUTRAL.pitchDeg;
  return clampStage({
    x: STAGE.width * (0.5 + yawRel / (2 * params.yawRangeDeg)),
    y: STAGE.height * ((params.pitchUpDeg - pitchRel) / (params.pitchUpDeg + params.pitchDownDeg)),
  });
}
const freeze = (history: readonly HeadSample[]): readonly HeadSample[] =>
  Object.freeze(history.map((s) => Object.freeze({ ...s })));

/** Mixed history: constant (noisy) segments, moves, and a few face-lost frames. In-zone angles only. */
const segmentHistory = (withFaceLoss: boolean): fc.Arbitrary<HeadSample[]> =>
  fc
    .record({
      seed: fc.integer({ min: 1, max: 2 ** 30 }),
      segments: fc.array(
        fc.record({
          frames: fc.integer({ min: 1, max: 40 }),
          yawTenths: fc.integer({ min: -200, max: 200 }),
          pitchTenths: fc.integer({ min: -200, max: 80 }),
          ampHundredths: fc.integer({ min: 0, max: 15 }),
        }),
        { minLength: 1, maxLength: 8 },
      ),
    })
    .map(({ seed, segments }) => {
      const rnd = mulberry32(seed);
      const history: HeadSample[] = [];
      let i = 0;
      for (const seg of segments) {
        const noise = noiser(seed + i, seg.ampHundredths / 100);
        for (let k = 0; k < seg.frames; k++, i++) {
          const lost = withFaceLoss && rnd() < 0.05;
          history.push(sample(frameT(i), seg.yawTenths / 10 + noise(), seg.pitchTenths / 10 + noise(), !lost));
        }
      }
      return history;
    });

// ---- 1. Disabled ----------------------------------------------------------------------------------------------

describe('settle disabled: Day-1 behaviour (Validates: R23 opt-in, R13.12 original; Property 1)', () => {
  it('with params.settle absent, output carries no settle fields and is stable across runs', () => {
    // Feature: v3-T3, Property 1: disabled = Day-1 behaviour
    fc.assert(
      fc.property(segmentHistory(true), (history) => {
        const a = fold(history, BASE);
        const b = fold(history, { ...BASE });
        return a.every((step, i) => {
          const other = b[i];
          return other !== undefined
            && step.settled === undefined
            && step.state.settle === undefined
            && step.aim?.x === other.aim?.x
            && step.aim?.y === other.aim?.y;
        });
      }),
      FC,
    );
  });

  it('a settle config that can never settle (settleMs = Infinity) gives the same aim sequence as no settle', () => {
    // Guards against the settle path disturbing filter or leash while the pointer is Moving.
    const never: SettleParams = { ...DEFAULT_SETTLE_PARAMS, settleMs: Number.POSITIVE_INFINITY };
    fc.assert(
      fc.property(segmentHistory(true), (history) => {
        const day1 = fold(history, BASE);
        const moving = fold(history, { ...BASE, settle: never });
        return day1.every((step, i) => {
          const other = moving[i];
          const a = step.aim;
          const b = other?.aim;
          if (a === null || a === undefined) return b === null || b === undefined;
          return b !== null && b !== undefined && Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9
            && other?.settled !== true;
        });
      }),
      FC,
    );
  });
});

// ---- 2. Stillness ---------------------------------------------------------------------------------------------

describe('stillness: constant pose plus bounded jitter (Validates: R23, A3; Property 2)', () => {
  it('after the first 500 ms the displayed aim moves at most 1 px in total path length (|noise| <= 0.15 deg, 30 fps, 3 s)', () => {
    // Feature: v3-T3, Property 2: stillness
    // IMPLEMENTATION? if this fails: the shrunk counterexample is a (seed, amp, yawRel, pitchRel) tuple that never
    // settles or exits Settled on jitter alone.
    const arb = fc.record({
      seed: fc.integer({ min: 1, max: 2 ** 30 }),
      amp: fc.double({ min: 0.05, max: 0.15, noNaN: true }),
      yawRel: fc.integer({ min: -60, max: 60 }).map((v) => v / 10),
      pitchRel: fc.integer({ min: -60, max: 60 }).map((v) => v / 10),
    });
    fc.assert(
      fc.property(arb, ({ seed, amp, yawRel, pitchRel }) => {
        const noise = noiser(seed, amp);
        const history = Array.from({ length: 90 }, (_, i) => sample(frameT(i), yawRel + noise(), pitchRel + noise()));
        const steps = fold(history, SETTLE);
        const t0 = frameT(0);
        let path = 0;
        for (let i = 1; i < steps.length; i++) {
          if (frameT(i) - t0 < 500) continue;
          path += dist(aimOf(steps[i]), aimOf(steps[i - 1]));
        }
        return path <= 1;
      }),
      FC,
    );
  });
});

// ---- 3. Deliberate large move ---------------------------------------------------------------------------------

/** Smallest distance between the aim and the projected final pose within 700 ms after the ramp end. */
function rampMinDistance(
  params: HeadPointerParams,
  axis: 'yaw' | 'pitch',
  sign: 1 | -1,
  yawRel: number,
  pitchRel: number,
): number {
  const rampStart = 1000; // after 1 s of stillness
  const rampMs = 400;
  const history: HeadSample[] = [];
  for (let i = 0; frameT(i, 0) <= rampStart + rampMs + 1000; i++) {
    const t = frameT(i, 0);
    const progress = Math.max(0, Math.min(1, (t - rampStart) / rampMs));
    const delta = sign * 10 * progress;
    history.push(sample(t + 1000, yawRel + (axis === 'yaw' ? delta : 0), pitchRel + (axis === 'pitch' ? delta : 0)));
  }
  const steps = fold(history, params);
  const final = history[history.length - 1];
  if (final === undefined) return Number.POSITIVE_INFINITY;
  const target = projectPose({ yawDeg: final.yawDeg, pitchDeg: final.pitchDeg }, params);
  const rampEnd = rampStart + rampMs + 1000;
  let best = Number.POSITIVE_INFINITY;
  steps.forEach((step, i) => {
    const h = history[i];
    if (h !== undefined && h.tMs >= rampEnd && h.tMs <= rampEnd + 700) best = Math.min(best, dist(aimOf(step), target));
  });
  return best;
}

describe('deliberate large move is not swallowed (Validates: R23, A3; Property 3)', () => {
  it('a 10 deg ramp over 400 ms after 1 s of stillness: settle adds at most 0.5 px over Day-1 within 700 ms of the ramp end', () => {
    // Feature: v3-T3, Property 3: no swallowing of real moves
    // The remaining ~3.5 px at 700 ms is One Euro lag shared with Day-1 (proposal-v3 R23 note), so the budget is
    // relative to Day-1 with the same params and no settle.
    // IMPLEMENTATION? if this fails: the settle holds or glides the pointer more than 0.5 px short of where Day-1 is.
    const arb = fc.record({
      axis: fc.constantFrom<'yaw' | 'pitch'>('yaw', 'pitch'),
      sign: fc.constantFrom<1 | -1>(1, -1),
      yawRel: fc.integer({ min: -50, max: 50 }).map((v) => v / 10),
      pitchRel: fc.integer({ min: -30, max: 30 }).map((v) => v / 10),
      leashPx: fc.integer({ min: 0, max: 10 }),
    });
    fc.assert(
      fc.property(arb, ({ axis, sign, yawRel, pitchRel, leashPx }) => {
        const withSettle = rampMinDistance({ ...SETTLE, leashPx }, axis, sign, yawRel, pitchRel);
        const day1 = rampMinDistance({ ...BASE, leashPx }, axis, sign, yawRel, pitchRel);
        return withSettle <= day1 + 0.5;
      }),
      FC,
    );
  });

  it('diagnostic on the shrunk counterexample (yaw +10, leash 0): settle vs Day-1 minimum distance in the window', () => {
    // Budget: settle adds at most 0.5 px over Day-1 (the One Euro lag is shared, proposal-v3 R23 note).
    const withSettle = rampMinDistance({ ...SETTLE, leashPx: 0 }, 'yaw', 1, 0, 0);
    const day1 = rampMinDistance({ ...BASE, leashPx: 0 }, 'yaw', 1, 0, 0);
    expect(withSettle, `min distance px: settle=${withSettle.toFixed(2)}, Day-1=${day1.toFixed(2)}`).toBeLessThanOrEqual(day1 + 0.5);
  });
});

// ---- 4. Hysteresis (stepSettle) -------------------------------------------------------------------------------

const SP = DEFAULT_SETTLE_PARAMS;
const radiusOf = (s: SettleState): number => Math.max(SP.radiusMinDeg, SP.sigmaK * Math.sqrt(s.jitterVar));

/**
 * Zero-mean residual: +amp on even samples, -amp on odd samples. Real tracker jitter has no sustained offset, and a
 * constant offset would keep the signed bias above the convergence bound (Settled never entered).
 */
const jitter = (amp: number, k: number): number => (k % 2 === 0 ? amp : -amp);

/** Drives stepSettle with a constant filtered pose and a zero-mean residual of ±amp per axis until Settled. */
function settledAt(held: Pose, amp: number): { state: SettleState; tMs: number } {
  let state: SettleState | undefined;
  let tMs = 0;
  const still: Pose = { yawDeg: 0, pitchDeg: 0 };
  for (let i = 0; i < 200; i++) {
    tMs = Math.round(i * FRAME_MS);
    const raw: Pose = { yawDeg: held.yawDeg + jitter(amp, i), pitchDeg: held.pitchDeg + jitter(amp, i) };
    const out = stepSettle(state, raw, held, still, ms(tMs), SP);
    state = out.state;
  }
  if (state === undefined || state.heldPose === null) throw new Error('fixture did not reach Settled');
  return { state, tMs };
}

const offset = (p: Pose, d: number, angle: number): Pose => ({
  yawDeg: p.yawDeg + d * Math.cos(angle),
  pitchDeg: p.pitchDeg + d * Math.sin(angle),
});

describe('hysteresis: exit radius max(radiusMin, sigmaK * sigma) and speedOut (Validates: R23; Property 4)', () => {
  const heldArb = fc.record({
    yawDeg: fc.integer({ min: -100, max: 100 }).map((v) => v / 10),
    pitchDeg: fc.integer({ min: -100, max: 100 }).map((v) => v / 10),
  });
  const ampArb = fc.double({ min: 0, max: 0.2, noNaN: true });

  it('stays Settled while every drift is strictly inside the radius and speed stays below speedOut', () => {
    // Feature: v3-T3, Property 4a: hysteresis, no un-settling inside the radius
    const arb = fc.record({
      held: heldArb,
      amp: ampArb,
      steps: fc.array(
        fc.record({
          factor: fc.double({ min: 0, max: 0.95, noNaN: true }),
          angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
          speedFraction: fc.double({ min: 0, max: 0.9, noNaN: true }),
        }),
        { minLength: 1, maxLength: 30 },
      ),
    });
    fc.assert(
      fc.property(arb, ({ held, amp, steps }) => {
        let { state, tMs } = settledAt(held, amp);
        const frozen = state.heldPose;
        if (frozen === null) return false;
        for (const [k, step] of steps.entries()) {
          tMs += FRAME_MS;
          const filtered = offset(frozen, step.factor * radiusOf(state), step.angle);
          const raw: Pose = { yawDeg: filtered.yawDeg + jitter(amp, k), pitchDeg: filtered.pitchDeg + jitter(amp, k) };
          const velocity: Pose = { yawDeg: step.speedFraction * SP.speedOutDps, pitchDeg: 0 };
          const out = stepSettle(state, raw, filtered, velocity, ms(Math.round(tMs)), SP);
          if (!out.settled || out.exited) return false;
          state = out.state;
        }
        return true;
      }),
      FC,
    );
  });

  it('un-settles on exactly the sample whose drift exceeds the radius, and not on one that does not', () => {
    // Feature: v3-T3, Property 4b: exit iff drift > max(radiusMin, sigmaK * sigma)
    const arb = fc.record({
      held: heldArb,
      amp: ampArb,
      factor: fc.double({ min: 0.3, max: 1.8, noNaN: true }),
      angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
    });
    fc.assert(
      fc.property(arb, ({ held, amp, factor, angle }) => {
        const { state, tMs } = settledAt(held, amp);
        const drift = factor * radiusOf(state);
        const filtered = offset(held, drift, angle);
        const raw: Pose = { yawDeg: filtered.yawDeg + jitter(amp, 1), pitchDeg: filtered.pitchDeg + jitter(amp, 1) };
        const out = stepSettle(state, raw, filtered, { yawDeg: 0, pitchDeg: 0 }, ms(Math.round(tMs + FRAME_MS)), SP);
        const radiusAfter = radiusOf(out.state);
        // Measure the realised drift from the frozen pose, not the requested one (floating-point round trip).
        const realised = Math.hypot(filtered.yawDeg - held.yawDeg, filtered.pitchDeg - held.pitchDeg);
        if (Math.abs(realised - radiusAfter) < 1e-6) return true; // boundary sample: either answer is defensible
        return realised > radiusAfter ? out.exited && !out.settled : !out.exited && out.settled;
      }),
      FC,
    );
  });

  it('un-settles when the filtered speed exceeds speedOut even with zero drift', () => {
    // Feature: v3-T3, Property 4c: speedOut exit
    const arb = fc.record({
      held: heldArb,
      amp: ampArb,
      speed: fc.double({ min: SP.speedOutDps * 1.01, max: 60, noNaN: true }),
      angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
    });
    fc.assert(
      fc.property(arb, ({ held, amp, speed, angle }) => {
        const { state, tMs } = settledAt(held, amp);
        const raw: Pose = { yawDeg: held.yawDeg + jitter(amp, 0), pitchDeg: held.pitchDeg + jitter(amp, 0) };
        const velocity: Pose = { yawDeg: speed * Math.cos(angle), pitchDeg: speed * Math.sin(angle) };
        const out = stepSettle(state, raw, held, velocity, ms(Math.round(tMs + FRAME_MS)), SP);
        return out.exited && !out.settled;
      }),
      FC,
    );
  });
});

// ---- 5. No teleport -------------------------------------------------------------------------------------------

describe('no teleport on leaving Settled (Validates: R23 glide, A3; Property 5)', () => {
  it('on the exit frame the aim moves at most 30% of the gap to the new target (1280 px stage)', () => {
    // Feature: v3-T3, Property 5: no teleport
    // IMPLEMENTATION? if this fails: the glide does not cover the gap on the exit frame.
    const arb = fc.record({
      seed: fc.integer({ min: 1, max: 2 ** 30 }),
      axis: fc.constantFrom('yaw', 'pitch'),
      sign: fc.constantFrom(1, -1),
      magnitudeTenths: fc.integer({ min: 10, max: 100 }),
      rampFrames: fc.integer({ min: 1, max: 15 }),
      yawRel: fc.integer({ min: -50, max: 50 }).map((v) => v / 10),
      pitchRel: fc.integer({ min: -30, max: 30 }).map((v) => v / 10),
    });
    let exercised = 0;
    fc.assert(
      fc.property(arb, ({ seed, axis, sign, magnitudeTenths, rampFrames, yawRel, pitchRel }) => {
        const noise = noiser(seed, 0.03);
        const stillFrames = 45; // 1.5 s
        const history: HeadSample[] = [];
        for (let i = 0; i < stillFrames + rampFrames + 30; i++) {
          const progress = Math.max(0, Math.min(1, (i - stillFrames + 1) / rampFrames));
          const delta = (sign * magnitudeTenths * progress) / 10;
          history.push(sample(frameT(i), yawRel + noise() + (axis === 'yaw' ? delta : 0), pitchRel + noise() + (axis === 'pitch' ? delta : 0)));
        }
        const steps = fold(history, SETTLE);
        for (let i = 1; i < steps.length; i++) {
          const before = steps[i - 1];
          const now = steps[i];
          if (before?.settled !== true || now === undefined || now.settled !== false) continue;
          exercised += 1;
          const filtered = now.state.filteredPose;
          if (filtered === null) return false;
          const gap = dist(aimOf(before), projectPose(filtered));
          return dist(aimOf(now), aimOf(before)) <= 0.3 * gap + 1e-6;
        }
        return false; // the scenario must settle and then leave Settled
      }),
      FC,
    );
    expect(exercised).toBeGreaterThanOrEqual(FC.numRuns);
  });
});

// ---- 6. Purity / determinism ----------------------------------------------------------------------------------

describe('purity and determinism (Validates: R13.4, R13.10; Property 6)', () => {
  it('the same history gives deep-equal outputs, the history is not mutated, and the aim stays inside the stage', () => {
    // Feature: v3-T3, Property 6: purity, determinism, bounds
    fc.assert(
      fc.property(segmentHistory(true), (history) => {
        const frozen = freeze(history);
        const a = fold(frozen, SETTLE);
        const b = fold(frozen, SETTLE);
        const inside = a.every(
          (step) =>
            step.aim === null
            || (step.aim.x >= 0 && step.aim.x <= STAGE.width && step.aim.y >= 0 && step.aim.y <= STAGE.height),
        );
        return inside && JSON.stringify(a) === JSON.stringify(b);
      }),
      FC,
    );
  });

  it('stepSettle is pure: equal arguments give equal results and the input state is not mutated', () => {
    const arb = fc.record({
      yaw: fc.double({ min: -20, max: 20, noNaN: true }),
      pitch: fc.double({ min: -20, max: 20, noNaN: true }),
      vyaw: fc.double({ min: -20, max: 20, noNaN: true }),
      vpitch: fc.double({ min: -20, max: 20, noNaN: true }),
      amp: fc.double({ min: 0, max: 0.2, noNaN: true }),
    });
    fc.assert(
      fc.property(arb, ({ yaw, pitch, vyaw, vpitch, amp }) => {
        const prior = settledAt({ yawDeg: 1, pitchDeg: 1 }, amp);
        const frozenState: SettleState = Object.freeze({ ...prior.state });
        const args = [{ yawDeg: yaw + amp, pitchDeg: pitch }, { yawDeg: yaw, pitchDeg: pitch }, { yawDeg: vyaw, pitchDeg: vpitch }] as const;
        const t = ms(prior.tMs + 33);
        const a = stepSettle(frozenState, args[0], args[1], args[2], t, SP);
        const b = stepSettle(frozenState, args[0], args[1], args[2], t, SP);
        return JSON.stringify(a) === JSON.stringify(b);
      }),
      FC,
    );
  });
});

// ---- 7. Amended leash (R13.12) --------------------------------------------------------------------------------

describe('amended leash: applies while not Settled (Validates: R13.12 as amended by A3; Property 7)', () => {
  it('while settled is false the aim is within leashPx of the target after each update, except in the glide window', () => {
    // Feature: v3-T3, Property 7: leash while Moving
    // Target = projection of the filtered pose (state.filteredPose). Frames inside the glide window (state.settle.glideUntilMs
    // not null) are skipped because the glided target is internal to head.ts.
    // IMPLEMENTATION? if this fails: the leash is bypassed outside the glide window.
    const arb = fc.record({ history: segmentHistory(false), leashPx: fc.integer({ min: 0, max: 10 }) });
    fc.assert(
      fc.property(arb, ({ history, leashPx }) => {
        const steps = fold(history, { ...SETTLE, leashPx });
        return steps.every((step) => {
          if (step.settled !== false || step.aim === null) return true;
          if (step.state.settle?.glideUntilMs !== null && step.state.settle?.glideUntilMs !== undefined) return true;
          const filtered = step.state.filteredPose;
          if (filtered === null) return false;
          return dist(step.aim, projectPose(filtered, { ...SETTLE, leashPx })) <= leashPx + 1e-6;
        });
      }),
      FC,
    );
  });
});

// ---- 8. Constants ---------------------------------------------------------------------------------------------

describe('SETTLE_* constants (Validates: R23 tunables; Property 8)', () => {
  const NAMES = [
    'SETTLE_SPEED_IN_DPS',
    'SETTLE_SPEED_OUT_DPS',
    'SETTLE_MS',
    'SETTLE_RADIUS_MIN_DEG',
    'SETTLE_SIGMA_K',
    'SETTLE_JITTER_ALPHA',
    'SETTLE_JITTER_INIT_DEG',
    'SETTLE_GLIDE_MS',
  ] as const;

  it('every SETTLE_* constant exists in CONSTANTS.head as a finite positive number with tier T3', () => {
    for (const name of NAMES) {
      const value: unknown = H[name];
      expect(typeof value, name).toBe('number');
      expect(Number.isFinite(value as number), name).toBe(true);
      expect(value as number, name).toBeGreaterThan(0);
      expect(TUNING_STEP[name], name).toBe('T3');
    }
  });

  it('CONSTANTS.head has no SETTLE_* constant outside the expected list', () => {
    const found = Object.keys(H).filter((key) => key.startsWith('SETTLE_')).sort();
    expect(found).toEqual([...NAMES].sort());
  });

  it('hysteresis is ordered (speedIn < speedOut) and DEFAULT_SETTLE_PARAMS reads the constants', () => {
    expect(H.SETTLE_SPEED_IN_DPS).toBeLessThan(H.SETTLE_SPEED_OUT_DPS);
    expect(DEFAULT_SETTLE_PARAMS).toEqual({
      speedInDps: H.SETTLE_SPEED_IN_DPS,
      speedOutDps: H.SETTLE_SPEED_OUT_DPS,
      settleMs: H.SETTLE_MS,
      radiusMinDeg: H.SETTLE_RADIUS_MIN_DEG,
      sigmaK: H.SETTLE_SIGMA_K,
      jitterAlpha: H.SETTLE_JITTER_ALPHA,
      jitterInitDeg: H.SETTLE_JITTER_INIT_DEG,
      glideMs: H.SETTLE_GLIDE_MS,
    });
  });
});
