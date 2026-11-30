// Task 2.1 [test] - the constants module equals the tasks.md Constants manifest and every constant has a step.
// Validates: R6.3 (fixed DSP parameters), R6.1 (parity-relevant values), R14.10 (REJECTION_ORDER), R18.2 (tunables),
//            R?-clutch, R?-rain-segmentation, R?-mouth-classifier (manifest groups introduced by revision 3).
// Source of truth: .kiro/specs/vocal-joystick/tasks.md "Constants manifest" (revision 3), module owned by Task 1.3.
//
// The module may group CONSTANTS (dsp/gate/head/...) or keep it flat; both are accepted: the test flattens
// nested objects and compares by constant name. A name that appears in two groups is an error (one declaration).

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

const SEED = 20261129;

type Scalar = number | string;

interface ManifestGroup {
  readonly group: string;
  readonly requirement: string;
  readonly steps: readonly string[]; // allowed TUNING_STEP values for the group (manifest headers)
  readonly values: Readonly<Record<string, Scalar>>;
  readonly stepOverrides?: Readonly<Record<string, readonly string[]>>;
}

const MANIFEST: readonly ManifestGroup[] = [
  {
    group: 'fixed', requirement: 'R6.3', steps: ['fixed'],
    values: {
      SAMPLE_RATE_HZ: 16000, FRAME_LENGTH: 400, HOP_LENGTH: 160, PRE_EMPHASIS: 0.97, FFT_SIZE: 512,
      MEL_FILTER_COUNT: 26, CEPSTRUM_COUNT: 12, VARIANCE_FLOOR_EPSILON: 1e-3, VOICING_WINDOW_SAMPLES: 640,
      YIN_LAG_MIN: 40, YIN_LAG_MAX: 200, SFM_MIN_HZ: 250, SFM_MAX_HZ: 3500,
    },
  },
  {
    group: 'gate', requirement: 'R4.2-R4.8', steps: ['R', 'T4', 'V4'],
    values: {
      ENERGY_OPEN_DB: 8, ENERGY_HOLD_DB: 5, YIN_OPEN: 0.82, YIN_HOLD: 0.72, ONSET_HOPS: 2, END_CONFIRM_HOPS: 6,
      BURST_MIN_HOPS: 12, BURST_MAX_HOPS: 40, VOICED_FRAC_MIN: 0.6, PRE_SILENCE_MS: 300,
      // Day-1 absolute median flatness veto (250-3500 Hz); DECISION-dsp-day1.md item 3, tasks.md manifest gate line.
      // Removed by task 12.2 (then drop it here and add it back to REMOVED).
      SFM_VETO: 0.5,
    },
  },
  {
    group: 'floor, relative SFM', requirement: 'R?-rain-segmentation', steps: ['R', 'V4'],
    values: {
      NOISE_WINDOW_MS: 2000, NOISE_UPDATE_MS: 100, NOISE_MIN_SAMPLES: 100, NOISE_RING_HOPS: 200,
      FLOOR_SEED_PERCENTILE: 0.7, FLOOR_RISE_MS: 1000, NOISE_WARN_DBFS: -50, SFM_REL_MARGIN: 0.1,
      SFM_BASE_MIN: 0.55, SFM_BASE_MAD_MAX: 0.15, SFM_COVERAGE_MIN: 0.8, SFM_BASE_MIN_SAMPLES: 100,
    },
  },
  {
    group: 'classifier', requirement: 'R14.1-R14.2', steps: ['T2', 'T4'],
    values: {
      LABEL_MAJORITY: 0.6, MEAN_POSTERIOR_MIN: 0.75, D2_FACTOR: 1.5, D2_PERCENTILE: 0.95,
      CONFIDENCE_THRESHOLD: 0.5, COMMAND_LOCKOUT_MS: 400, STALL_TIMEOUT_MS: 500,
    },
    stepOverrides: { STALL_TIMEOUT_MS: ['T1'] },
  },
  {
    group: 'teaching', requirement: 'R1.4-R1.7', steps: ['T2', 'V4'],
    values: {
      TEACH_BURSTS: 5, TEACH_MIN_USABLE_HOPS: 6, TEACH_MIN_HOPS_PER_CLASS: 50, TEACH_SAME_FAILURE_N: 3,
      SILENCE_MS: 2000, COUNTDOWN_MS: 1000, REST_MS: 2000, CAPTURE_TIMEOUT_MS: 7000, FACE_FOUND_MIN: 0.8,
      SEPARABILITY_THRESHOLD: 0.3, CALIB_QUICK_MAX_MS: 60000, CALIB_TOTAL_MAX_MS: 90000,
    },
  },
  {
    group: 'silent veto', requirement: 'R10.5', steps: ['T3', 'T4', 'T5', 'V4'],
    values: { VETO_DB_MARGIN: 3, VETO_YIN: 0.72, VETO_HOPS: 3, VETO_LEAD_MS: 300 },
  },
  {
    group: 'head', requirement: 'R13.3-R13.14', steps: ['T3', 'R'],
    values: {
      YAW_RANGE_DEG: 22, PITCH_UP_DEG: 10, PITCH_DOWN_DEG: 14, TURN_LOCK_DEG: 28, YAW_LOCK_MARGIN_DEG: 6,
      ONE_EURO_MIN_CUTOFF_HZ: 0.5, ONE_EURO_BETA: 0.05, ONE_EURO_DCUTOFF_HZ: 1, LEASH_PX: 4, MAGNET_PX: 24,
      MIN_IOD_PX: 36, FACE_LOCK_MS: 120, FACE_REST_MS: 500, WORK_ZONE_REST_MS: 1000, RECENTRE_HOLD_MS: 1000,
      RECENTRE_TIMEOUT_MS: 7000, CENTRE_TOLERANCE_PX: 24,
      CAMERA_WIDTH: 640, CAMERA_HEIGHT: 480, CAMERA_FPS: 30,
    },
    stepOverrides: { CAMERA_WIDTH: ['T1'], CAMERA_HEIGHT: ['T1'], CAMERA_FPS: ['T1'] },
  },
  {
    group: 'clutch', requirement: 'R?-clutch', steps: ['V4', 'T3'],
    values: {
      REANCHOR_STABLE_MS: 250, REANCHOR_SWING_DEG: 3, REANCHOR_MIN_SAMPLES: 5, REANCHOR_TIMEOUT_MS: 7000,
      REST_RETURN_STABLE_MS: 1000, NECK_WARN_DEG: 12,
    },
  },
  {
    group: 'fusion, clock', requirement: 'R14.5-R14.7, R3.6', steps: ['T1', 'T3'],
    values: {
      LATCH_LEAD_MS: 100, POSITION_HISTORY_MS: 1000, LATCH_HOLD_MS: 100, MOUTH_WINDOW_MS: 200,
      CHANNEL_MOTION_FRACTION: 0.25, POINTER_FRESH_MS: 120, FACE_LOOKAHEAD_GRACE_MS: 120,
      AUDIO_BACKLOG_MAX_MS: 100, SAMPLE_GAP_TOLERANCE: 0, WORKLET_BATCH_SAMPLES: 160, AUDIO_ANCHOR_OBSERVATIONS: 3,
      AUDIO_ANCHOR_BRACKET_MAX_MS: 2, AUDIO_ANCHOR_REFRESH_MS: 1000, AUDIO_ANCHOR_MAX_DELTA_MS: 10,
    },
  },
  {
    group: 'mouth', requirement: 'R?-mouth-classifier', steps: ['V4', 'T3'],
    values: {
      MOUTH_OPEN_S_ON: 0.2, MOUTH_OPEN_S_OFF: 0, MOUTH_OPEN_MIN_MS: 100, MOUTH_RISE_MAX_MS: 250, TALK_TOGGLES: 3,
      TALK_WINDOW_MS: 1500, TALK_BLOCK_MS: 1000, HEAD_SPEED_MAX_DPS: 90, MOUTH_MIN_IOD_PX: 60,
      MOUTH_ANGLE_MAX_DEG: 35, MOUTH_REJECT_FACTOR: 1.5, MOUTH_MEDIAN_FRAMES: 3, MOUTH_MIN_FRAMES_PER_CLASS: 50,
      MOUTH_CONFUSION_MAX: 0.1,
    },
  },
  {
    group: 'Voice-Rest', requirement: 'R10.4', steps: ['T3', 'T4', 'T5'],
    values: { ARM_FRACTION: 0.5, RESET_FRACTION: 0.25, JAW_MIN_MS: 250, JAW_MAX_MS: 600, JAW_RESET_HOLD_MS: 100 },
  },
  {
    group: 'history, feedback', requirement: 'R?-undo-history, R?-heard-feedback', steps: ['V4', 'T5'],
    values: {
      UNDO_CHAIN_MS: 3000, HISTORY_THUMBS: 5, HEARD_HOPS: 5, HEARD_CONSENSUS_HOPS: 2, HEARD_RESULT_HOLD_MS: 1500,
      TICKER_ROWS: 3, TICKER_TTL_MS: 12000,
    },
  },
  {
    group: 'HUD', requirement: 'R15.1', steps: ['T5', 'T6'],
    values: { HUD_WINDOW_MS: 120000, HUD_COMMANDS_PER_MIN: 10, HUD_OPEN_FRACTION: 0.1 },
  },
  {
    group: 'UI, theme', requirement: 'R7, R11', steps: ['T5'],
    values: {
      MIN_TARGET_PX: 70, SHAPE_MIN_PX: 40, PNG_SAVED_MS: 3000, CONTRAST_TEXT: 4.5, CONTRAST_LARGE: 3,
      DEFAULT_THEME: 'light',
    },
  },
];

// Tunable ranges: the manifest's [a-b] brackets.
const RANGES: Readonly<Record<string, readonly [number, number]>> = {
  ENERGY_OPEN_DB: [4, 14], ENERGY_HOLD_DB: [2, 10], YIN_OPEN: [0.78, 0.9], YIN_HOLD: [0.65, 0.77],
  VOICED_FRAC_MIN: [0.3, 0.9], D2_FACTOR: [1, 3], YAW_RANGE_DEG: [15, 35], ONE_EURO_MIN_CUTOFF_HZ: [0.1, 2],
  ONE_EURO_BETA: [0, 0.2], LEASH_PX: [0, 10], MAGNET_PX: [0, 24],
};

// Manifest "Removed" line: ENERGY_HYST_DB (= open - hold) and BURST_STUCK_MS (replaced by 12.1).
// SFM_VETO stays for Day 1 (DECISION-dsp-day1.md item 3) and is removed by 12.2, so it is not listed here.
const REMOVED = ['ENERGY_HYST_DB', 'BURST_STUCK_MS'];
const ALL_STEPS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'R', 'V4', 'fixed'];

const MANIFEST_FLAT: Readonly<Record<string, Scalar>> = Object.assign({}, ...MANIFEST.map((g) => g.values)) as Record<string, Scalar>;

// ---------------------------------------------------------------------------------------------
// Helpers (with their own negative controls below)

function flatten(obj: unknown, into: Map<string, Scalar>, dups: string[], prefix = ''): void {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return;
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (k.startsWith('STAGE_MIN')) continue; // structured (1366 x 768), checked by its own test
    if (typeof v === 'number' || typeof v === 'string') {
      if (into.has(k)) dups.push(`${prefix}${k}`);
      into.set(k, v);
    } else if (v !== null && typeof v === 'object') {
      flatten(v, into, dups, `${prefix}${k}.`);
    }
  }
}

function isDeepFrozen(o: unknown): boolean {
  if (o === null || typeof o !== 'object') return true;
  if (!Object.isFrozen(o)) return false;
  return Object.values(o as Record<string, unknown>).every(isDeepFrozen);
}

/** Names whose value differs from the manifest, or are missing. */
function manifestDiff(actual: ReadonlyMap<string, Scalar>, expected: Readonly<Record<string, Scalar>>): string[] {
  const out: string[] = [];
  for (const [name, want] of Object.entries(expected)) {
    const got = actual.get(name);
    if (got === undefined) out.push(`${name}: missing (want ${want})`);
    else if (typeof want === 'number' && typeof got === 'number' ? !Object.is(got, want) && Math.abs(got - want) > 1e-12 : got !== want) {
      out.push(`${name}: got ${got}, want ${want}`);
    }
  }
  return out;
}

// Variable specifier keeps a missing module a readable per-test failure instead of a transform error.
const CONSTANTS_MODULE = '../src/constants.js';
const mod = await import(/* @vite-ignore */ CONSTANTS_MODULE).then(
  (m: unknown) => ({ ok: true as const, m: m as Record<string, unknown> }),
  (e: unknown) => ({ ok: false as const, error: e }),
);

function need(name: string): unknown {
  if (!mod.ok) throw new Error(`packages/vj-dsp/src/constants.ts failed to load (Task 1.3 not landed?): ${String(mod.error)}`);
  const v = mod.m[name];
  if (v === undefined) throw new Error(`constants.ts does not export ${name} (tasks.md 1.3)`);
  return v;
}

function constants(): Map<string, Scalar> {
  const flat = new Map<string, Scalar>();
  const dups: string[] = [];
  flatten(need('CONSTANTS'), flat, dups);
  if (dups.length > 0) throw new Error(`constants declared twice: ${dups.join(', ')}`);
  return flat;
}

// ---------------------------------------------------------------------------------------------

describe('constants module equals the tasks.md manifest (Validates: R6.3, R14.10, R18.2)', () => {
  it('exports CONSTANTS, TUNABLES, TUNING_STEP, REJECTION_ORDER and CREDITED_FUNCTIONS', () => {
    for (const name of ['CONSTANTS', 'TUNABLES', 'TUNING_STEP', 'REJECTION_ORDER', 'CREDITED_FUNCTIONS']) {
      expect(need(name), name).toBeDefined();
    }
  });

  for (const g of MANIFEST) {
    it(`group "${g.group}" values equal the manifest (Validates: ${g.requirement})`, () => {
      expect(manifestDiff(constants(), g.values)).toEqual([]);
    });
  }

  it('STAGE_MIN is 1366 x 768 in any shape (object, tuple or width/height pair) and has a step', () => {
    const found = collectPrefixed(need('CONSTANTS'), 'STAGE_MIN');
    expect(found.length, 'no STAGE_MIN constant').toBeGreaterThan(0);
    const nums: number[] = [];
    for (const [, v] of found) {
      if (typeof v === 'number') nums.push(v);
      else if (v !== null && typeof v === 'object') nums.push(...Object.values(v as Record<string, unknown>).filter((x): x is number => typeof x === 'number'));
    }
    expect(nums.sort((a, b) => a - b)).toEqual([768, 1366]);
    const steps = need('TUNING_STEP') as Record<string, unknown>;
    expect(Object.keys(steps).some((k) => k.startsWith('STAGE_MIN')), 'STAGE_MIN has no step').toBe(true);
  });

  it('removed constants are gone (ENERGY_HYST_DB, BURST_STUCK_MS); SFM_VETO is a Day-1 constant', () => {
    const flat = constants();
    expect(REMOVED.filter((n) => flat.has(n))).toEqual([]);
    expect(flat.get('SFM_VETO')).toBe(0.5);
  });

  it('declares no constant outside the manifest except derived ring capacities', () => {
    const extra = [...constants().keys()].filter((k) => !(k in MANIFEST_FLAT) && !/^(FACE|POINTER|GATE)_RING_CAPACITY$/.test(k));
    expect(extra).toEqual([]);
  });

  it('derived ring capacities, when exported, equal history x rate + 1 (ARCHITECTURE-v2 scheduling table)', () => {
    const flat = constants();
    const expected: Readonly<Record<string, number>> = {
      FACE_RING_CAPACITY: Math.ceil((1000 / 1000) * 30) + 1,
      POINTER_RING_CAPACITY: Math.ceil((1000 / 1000) * 30) + 1,
      GATE_RING_CAPACITY: Math.ceil((1000 / 1000) * (16000 / 160)) + 1,
    };
    const present = Object.entries(expected).filter(([k]) => flat.has(k));
    for (const [k, v] of present) expect(flat.get(k), k).toBe(v);
  });

  it('CONSTANTS is deeply frozen and rejects writes', () => {
    const c = need('CONSTANTS');
    expect(isDeepFrozen(c)).toBe(true);
    expect(() => {
      (c as Record<string, unknown>).SAMPLE_RATE_HZ = 8000;
    }).toThrow(TypeError);
  });

  it('derived relations hold: frame/hop/window lengths, calibration total, yaw lock margin, pitch anchor', () => {
    const f = constants();
    const n = (k: string): number => f.get(k) as number;
    expect(n('FRAME_LENGTH')).toBe((n('SAMPLE_RATE_HZ') * 25) / 1000);
    expect(n('HOP_LENGTH')).toBe((n('SAMPLE_RATE_HZ') * 10) / 1000);
    expect(n('VOICING_WINDOW_SAMPLES')).toBe((n('SAMPLE_RATE_HZ') * 40) / 1000);
    expect(n('FFT_SIZE')).toBeGreaterThanOrEqual(n('FRAME_LENGTH'));
    expect(n('TURN_LOCK_DEG') - n('YAW_RANGE_DEG')).toBe(n('YAW_LOCK_MARGIN_DEG'));
    // R1.6 / tasks 3.3: 2 s silence + 3 x (7 s capture + 2 s rest) = 29 s <= 30 s
    expect(n('SILENCE_MS') + 3 * (n('CAPTURE_TIMEOUT_MS') + n('REST_MS'))).toBe(29000);
    expect(n('PITCH_UP_DEG') / (n('PITCH_UP_DEG') + n('PITCH_DOWN_DEG'))).toBeCloseTo(10 / 24, 12);
    expect(n('YIN_OPEN') - n('YIN_HOLD')).toBeGreaterThanOrEqual(0.05 - 1e-12);
    expect(n('ENERGY_OPEN_DB')).toBeGreaterThan(n('ENERGY_HOLD_DB'));
    expect(n('BURST_MIN_HOPS')).toBeLessThan(n('BURST_MAX_HOPS'));
    expect(n('JAW_MIN_MS')).toBeLessThan(n('JAW_MAX_MS'));
    expect(n('RESET_FRACTION')).toBeLessThan(n('ARM_FRACTION'));
    expect(n('CONTRAST_LARGE')).toBeLessThan(n('CONTRAST_TEXT'));
  });
});

describe('every constant has a tuning step (Validates: R6.3, R18.2)', () => {
  it('TUNING_STEP covers every constant name, with no stray names, and uses only T1-T6 | R | V4 | fixed', () => {
    const flat = constants();
    const steps = need('TUNING_STEP') as Record<string, unknown>;
    const stepNames = Object.keys(steps);
    expect([...flat.keys()].filter((k) => !stepNames.includes(k))).toEqual([]);
    expect(stepNames.filter((k) => !flat.has(k) && !k.startsWith('STAGE_MIN'))).toEqual([]);
    for (const [name, step] of Object.entries(steps)) {
      const list = Array.isArray(step) ? step : [step];
      expect(list.length, `${name} has no step`).toBeGreaterThan(0);
      for (const s of list) expect(ALL_STEPS, `${name} -> ${String(s)}`).toContain(s);
    }
  });

  for (const g of MANIFEST) {
    it(`group "${g.group}" uses its manifest header steps (${g.steps.join(', ')}) (Validates: ${g.requirement})`, () => {
      const steps = need('TUNING_STEP') as Record<string, unknown>;
      const wrong: string[] = [];
      for (const name of Object.keys(g.values)) {
        const allowed = g.stepOverrides?.[name] ?? g.steps;
        const raw = steps[name];
        const list = Array.isArray(raw) ? raw : [raw];
        if (raw === undefined || !list.every((s) => typeof s === 'string' && allowed.includes(s))) {
          wrong.push(`${name}: ${JSON.stringify(raw)} not in [${allowed.join(',')}]`);
        }
      }
      expect(wrong).toEqual([]);
    });
  }

  it('the fixed DSP group has step "fixed" and nothing else does', () => {
    const steps = need('TUNING_STEP') as Record<string, unknown>;
    const fixedNames = Object.keys(MANIFEST[0]?.values ?? {});
    expect(fixedNames.filter((n) => steps[n] !== 'fixed')).toEqual([]);
    const others = Object.entries(steps).filter(([n, s]) => !fixedNames.includes(n) && s === 'fixed');
    expect(others).toEqual([]);
  });
});

describe('TUNABLES carry the manifest ranges (Validates: R18.2, R18.3)', () => {
  it('each ranged constant is tunable with {initial, min, max} equal to the manifest', () => {
    const tun = need('TUNABLES') as Record<string, { initial: number; min: number; max: number }>;
    const flat = constants();
    const wrong: string[] = [];
    for (const [name, [min, max]] of Object.entries(RANGES)) {
      const t = tun[name];
      if (!t) {
        wrong.push(`${name}: not tunable`);
        continue;
      }
      if (t.min !== min || t.max !== max) wrong.push(`${name}: range [${t.min}, ${t.max}] want [${min}, ${max}]`);
      if (t.initial !== flat.get(name)) wrong.push(`${name}: initial ${t.initial} != constant ${String(flat.get(name))}`);
    }
    expect(wrong).toEqual([]);
  });

  it('every tunable is a declared constant with min <= initial <= max and a step', () => {
    const tun = need('TUNABLES') as Record<string, { initial: number; min: number; max: number }>;
    const flat = constants();
    const steps = need('TUNING_STEP') as Record<string, unknown>;
    const wrong: string[] = [];
    for (const [name, t] of Object.entries(tun)) {
      if (!flat.has(name)) wrong.push(`${name}: not a constant`);
      else if (t.initial !== flat.get(name)) wrong.push(`${name}: initial differs from constant`);
      if (!(t.min <= t.initial && t.initial <= t.max)) wrong.push(`${name}: ${t.min} <= ${t.initial} <= ${t.max} fails`);
      if (steps[name] === undefined) wrong.push(`${name}: no step`);
    }
    expect(wrong).toEqual([]);
  });

  it('TUNABLES is deeply frozen', () => {
    expect(isDeepFrozen(need('TUNABLES'))).toBe(true);
    expect(isDeepFrozen(need('TUNING_STEP'))).toBe(true);
  });
});

describe('REJECTION_ORDER and CREDITED_FUNCTIONS (Validates: R14.10, R6.7)', () => {
  it('REJECTION_ORDER is the closed R14.10 set in precedence order', () => {
    // design.md "Rejection order": first failing check wins.
    const order = need('REJECTION_ORDER') as readonly string[];
    const want = [
      'low-energy', 'mode-changed', 'locked-out', 'pre-silence', 'too-long', 'too-short', 'unvoiced',
      'flat-spectrum', 'not-calibrated-sound', 'low-confidence', 'unknown-d2', 'face-invalid', 'no-mouth',
    ];
    expect([...order]).toEqual(want);
    expect(new Set(order).size).toBe(order.length);
    expect(Object.isFrozen(order)).toBe(true);
  });

  it('CREDITED_FUNCTIONS names the five credited ideas (design.md "Reused ideas")', () => {
    const credited = need('CREDITED_FUNCTIONS') as readonly string[] | Record<string, unknown>;
    const names = Array.isArray(credited) ? credited.map(String) : Object.keys(credited);
    for (const n of ['yinVoicing', 'stepNoiseFloor', 'mahalanobisD2', 'spectralFlatness', 'stepHeadPointer']) {
      expect(names, n).toContain(n);
    }
  });
});

describe('negative controls for the comparison helpers (Validates: R6.3)', () => {
  it('manifestDiff reports a changed, missing and string-mismatched value', () => {
    const actual = new Map<string, Scalar>([['A', 1], ['B', 'dark']]);
    expect(manifestDiff(actual, { A: 1, B: 'dark' })).toEqual([]);
    expect(manifestDiff(actual, { A: 2 })).toEqual(['A: got 1, want 2']);
    expect(manifestDiff(actual, { C: 3 })).toEqual(['C: missing (want 3)']);
    expect(manifestDiff(actual, { B: 'light' })).toEqual(['B: got dark, want light']);
  });

  it('flatten detects a constant declared in two groups', () => {
    const m = new Map<string, Scalar>();
    const dups: string[] = [];
    flatten({ gate: { X: 1 }, head: { X: 1 } }, m, dups);
    expect(dups).toEqual(['head.X']);
  });

  it('isDeepFrozen rejects a module whose nested group is mutable', () => {
    expect(isDeepFrozen(Object.freeze({ a: Object.freeze({ b: 1 }) }))).toBe(true);
    expect(isDeepFrozen(Object.freeze({ a: { b: 1 } }))).toBe(false);
  });

  // Feature: vocal-joystick, Property P?-constants-drift: any perturbation of any manifest value is detected
  it('property: perturbing any manifest value by any non-zero delta is reported', () => {
    const numeric = Object.entries(MANIFEST_FLAT).filter((e): e is [string, number] => typeof e[1] === 'number');
    fc.assert(
      fc.property(
        fc.nat({ max: numeric.length - 1 }),
        fc.oneof(fc.double({ min: 1e-6, max: 1e3, noNaN: true }), fc.double({ min: -1e3, max: -1e-6, noNaN: true })),
        (i, delta) => {
          const [name, value] = numeric[i] as [string, number];
          const actual = new Map<string, Scalar>(Object.entries(MANIFEST_FLAT));
          actual.set(name, value + delta);
          return manifestDiff(actual, MANIFEST_FLAT).length === 1;
        },
      ),
      { numRuns: 100, seed: SEED },
    );
  });
});

function collectPrefixed(obj: unknown, prefix: string): [string, unknown][] {
  const out: [string, unknown][] = [];
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (k.startsWith(prefix)) out.push([k, v]);
    else out.push(...collectPrefixed(v, prefix));
  }
  return out;
}
