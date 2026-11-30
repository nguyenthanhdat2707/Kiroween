// Task 2.1 [test] - @vj/vision scaffold: module files, public surface, stubs throw NotImplemented.
// Validates: R12.1 (workspace layout), R14.8 (Vision_Library: pure geometry and Head_Pointer),
//            tasks.md 1.4 (typed stubs, bodies throw `NotImplemented`).
// Interface source: ARCHITECTURE-v2 section 4 Vision row; section 2 HeadSample/HeadStep.
//
// Stub rule: a function whose source still mentions NotImplemented must throw an error named NotImplemented when
// called without arguments (a sync throw or a rejected promise). A function that no longer mentions it counts as
// implemented, so this file keeps passing as tasks 4.1, 10.1 and 11.1 land; their behaviour is tested elsewhere.

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = new URL('../src/', import.meta.url);

// tasks.md 1.4 `Owns:` line (vision part).
const MODULE_FILES = ['index', 'types', 'geometry', 'head', 'clutch', 'mouth'] as const;

// ARCHITECTURE-v2 section 4: matrixToYawPitch, blendshapesToMouth, stepHeadPointer, faceLostState.
const REQUIRED_FUNCTIONS = ['matrixToYawPitch', 'blendshapesToMouth', 'stepHeadPointer', 'faceLostState'] as const;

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
  if (!loaded.ok) throw new Error(`packages/vj-vision/src/index.ts failed to load (Task 1.4 not landed?): ${String(loaded.error)}`);
  return loaded.exports;
};

describe('@vj/vision scaffold (Validates: R12.1, R14.8)', () => {
  it.each(MODULE_FILES)('module file src/%s.ts exists (tasks.md 1.4)', (name) => {
    const file = fileURLToPath(new URL(`${name}.ts`, SRC));
    expect(existsSync(file), file).toBe(true);
  });

  it('src/index.ts loads without throwing at import time', () => {
    expect(exportsOrThrow()).toBeTypeOf('object');
  });

  it.each(REQUIRED_FUNCTIONS)('exports function %s (ARCHITECTURE-v2 section 4)', (name) => {
    expect(typeof exportsOrThrow()[name], name).toBe('function');
  });

  it('every exported function either is implemented or throws NotImplemented when called (stubs throw)', async () => {
    const bad: string[] = [];
    const seen = { stubs: 0, implemented: 0 };
    for (const [name, value] of Object.entries(exportsOrThrow())) {
      if (typeof value !== 'function') continue;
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

  it('does not re-export the DSP or Fusion APIs (Vision owns geometry and the pointer only)', () => {
    const names = Object.keys(exportsOrThrow());
    const foreign = names.filter((n) => /^(createBurstTracker|createStreamingFramer|classify|fuseCandidate|createFusion|latchAt|CONSTANTS|TUNABLES)$/.test(n));
    expect(foreign).toEqual([]);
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
