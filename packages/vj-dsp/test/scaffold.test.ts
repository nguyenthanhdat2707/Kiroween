// Task 2.1 [test] - @vj/dsp scaffold: module files, public surface, stubs throw NotImplemented.
// Validates: R12.1 (workspace layout), R14.8 (DSP_Library surface), R6.3 (constants module exists),
//            tasks.md 1.3 (constants/types/credits) and 1.4 (typed stubs, bodies throw `NotImplemented`).
// Interface source: ARCHITECTURE-v2 section 4 "Module map and public seams", design.md "Components and Interfaces".
//
// Stub rule: a function whose source still mentions NotImplemented must throw an error named NotImplemented when
// called without arguments (a sync throw or a rejected promise). A function that no longer mentions it counts as
// implemented, so this file keeps passing as tasks 3.x land; their behaviour is covered by their paired tests.

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = new URL('../src/', import.meta.url);

// tasks.md 1.3 + 1.4 `Owns:` lines.
const MODULE_FILES = [
  'index', 'constants', 'types', 'credits',
  'framer', 'mfcc', 'energy', 'voicing', 'gaussian', 'gates', 'command', 'noiseFloor',
  'calibration', 'profile', 'separability', 'wav', 'labelTrack', 'evaluation', 'verdict', 'sweep',
] as const;

// ARCHITECTURE-v2 section 4 DSP row, tasks.md 3.1-3.3 and 18.1 names.
const REQUIRED_FUNCTIONS = [
  'createStreamingFramer', 'frameWholeSignal', 'stepNoiseFloor', 'stepVoiceGate', 'classify', 'createBurstTracker',
  'createCaptureTracker', 'trainGaussianModel', 'pairwiseSeparability', 'evaluateFixture',
  'yinVoicing', 'spectralFlatness', 'mahalanobisD2', 'calibrateFromSignal', 'parseProfile', 'serializeProfile',
  'decodeWav', 'ownerAcceptanceVerdict', 'deriveSeparabilityThreshold',
] as const;
const REQUIRED_VALUES = ['CONSTANTS', 'TUNABLES', 'TUNING_STEP', 'REJECTION_ORDER', 'CREDITED_FUNCTIONS'] as const;
// Values defined by the constants/credits tasks (1.3), not stubs.
const NOT_STUBS = new Set<string>(REQUIRED_VALUES);

type Verdict = 'stub-throws' | 'stub-wrong-error' | 'stub-returns' | 'implemented';

function isNotImplemented(e: unknown): boolean {
  return (
    e instanceof Error &&
    (e.name === 'NotImplemented' || e.constructor.name === 'NotImplemented' || /not.?implemented/i.test(e.message))
  );
}

async function judge(fn: unknown): Promise<Verdict> {
  const source = Function.prototype.toString.call(fn);
  if (!/not.?implemented/i.test(source)) return 'implemented';
  try {
    const result = (fn as () => unknown)();
    if (result instanceof Promise) {
      try {
        await result;
        return 'stub-returns';
      } catch (e) {
        return isNotImplemented(e) ? 'stub-throws' : 'stub-wrong-error';
      }
    }
    return 'stub-returns';
  } catch (e) {
    return isNotImplemented(e) ? 'stub-throws' : 'stub-wrong-error';
  }
}

const INDEX_MODULE = '../src/index.js';
const loaded = await import(/* @vite-ignore */ INDEX_MODULE).then(
  (m: unknown) => ({ ok: true as const, exports: m as Record<string, unknown> }),
  (e: unknown) => ({ ok: false as const, error: e }),
);
const exportsOrThrow = (): Record<string, unknown> => {
  if (!loaded.ok) throw new Error(`packages/vj-dsp/src/index.ts failed to load (Task 1.4 not landed?): ${String(loaded.error)}`);
  return loaded.exports;
};

describe('@vj/dsp scaffold (Validates: R12.1, R14.8, R6.3)', () => {
  it.each(MODULE_FILES)('module file src/%s.ts exists (tasks.md 1.3/1.4)', (name) => {
    const file = fileURLToPath(new URL(`${name}.ts`, SRC));
    expect(existsSync(file), file).toBe(true);
  });

  it('src/index.ts loads without throwing at import time', () => {
    expect(exportsOrThrow()).toBeTypeOf('object');
  });

  it.each(REQUIRED_FUNCTIONS)('exports function %s (ARCHITECTURE-v2 section 4)', (name) => {
    expect(typeof exportsOrThrow()[name], name).toBe('function');
  });

  it.each(REQUIRED_VALUES)('exports value %s', (name) => {
    expect(exportsOrThrow()[name], name).toBeDefined();
  });

  it('every exported function either is implemented or throws NotImplemented when called (stubs throw)', async () => {
    const bad: string[] = [];
    const seen = { stubs: 0, implemented: 0 };
    for (const [name, value] of Object.entries(exportsOrThrow())) {
      if (typeof value !== 'function' || NOT_STUBS.has(name)) continue;
      const src = Function.prototype.toString.call(value);
      if (/^class\b/.test(src) || (value as { prototype?: unknown }).prototype instanceof Error || name === 'NotImplemented') continue;
      const v = await judge(value);
      if (v === 'implemented') seen.implemented += 1;
      else if (v === 'stub-throws') seen.stubs += 1;
      else bad.push(`${name}: ${v}`);
    }
    expect(bad).toEqual([]);
    expect(seen.stubs + seen.implemented, 'no exported functions found').toBeGreaterThan(0);
  });
});

describe('stub judge negative controls (Validates: tasks.md 1.4 "bodies throw NotImplemented")', () => {
  class NotImplemented extends Error {
    constructor(what: string) {
      super(what);
      this.name = 'NotImplemented';
    }
  }

  it('accepts a function that throws NotImplemented', async () => {
    const stub = (): never => {
      throw new NotImplemented('stub');
    };
    expect(await judge(stub)).toBe('stub-throws');
  });

  it('accepts an async stub that rejects with NotImplemented', async () => {
    const stub = async (): Promise<never> => {
      throw new NotImplemented('stub');
    };
    expect(await judge(stub)).toBe('stub-throws');
  });

  it('rejects a stub that returns the error instead of throwing it', async () => {
    const lying = (): Error => new NotImplemented('lying');
    expect(await judge(lying)).toBe('stub-returns');
  });

  it('rejects a stub that returns a placeholder value', async () => {
    const placeholder = (): number => {
      const NotImplementedYet = 0;
      return NotImplementedYet;
    };
    expect(await judge(placeholder)).toBe('stub-returns');
  });

  it('rejects a stub that throws an unrelated error', async () => {
    const wrong = (): never => {
      const NotImplementedMarker = 'marker';
      throw new TypeError(NotImplementedMarker);
    };
    expect(await judge(wrong)).toBe('stub-wrong-error');
  });

  it('treats a function that no longer mentions NotImplemented as implemented', async () => {
    const real = (): number => 1;
    expect(await judge(real)).toBe('implemented');
  });
});
