// Task 2.1 [test] - import edges, type-only Contracts, explicit `any`, with negative controls.
// Validates: R12.1 (workspace boundaries), R14.8 (package split), R16.1 (only runtime dependency).
// Spec: ARCHITECTURE-v2 section 1 (web import table), tech.md (package order), tasks.md 2.1.
//
// The checker lives in tools/harness/check-imports.mjs (also owned by 2.1). Synthetic sources feed it
// directly; two tests then run it on the real tree and stay red until Task 1 stubs exist.

import * as fc from 'fast-check';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface Violation {
  readonly rule: string;
  readonly file: string;
  readonly line: number;
  readonly specifier: string | null;
  readonly detail: string;
}
interface Source {
  readonly path: string;
  readonly text: string;
}
interface Checker {
  checkSources(
    sources: readonly Source[],
    options?: { aliases?: readonly { prefix: string; target: string }[] },
  ): readonly Violation[];
  findExplicitAny(fileName: string, text: string): readonly number[];
  findContractsRuntime(fileName: string, text: string): readonly { line: number; detail: string }[];
  listImports(fileName: string, text: string): readonly { specifier: string; kind: string; typeOnly: boolean }[];
  checkRepo(root?: string): {
    filesChecked: number;
    files: readonly string[];
    violations: readonly Violation[];
  };
  formatViolation(v: Violation): string;
  DSP_CONSTANT_EXPORTS: readonly string[];
}

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const checkerUrl = new URL('../../../../tools/harness/check-imports.mjs', import.meta.url).href;
const checker = (await import(/* @vite-ignore */ checkerUrl)) as unknown as Checker;

const SEED = 20261129;
const rulesOf = (vs: readonly Violation[]): string[] => vs.map((v) => v.rule);
const one = (p: string, text: string, aliases?: { prefix: string; target: string }[]): readonly Violation[] =>
  checker.checkSources([{ path: p, text }], aliases ? { aliases } : {});

// ---------------------------------------------------------------------------------------------
// Package edges: contracts <- dsp <- vision <- fusion (tech.md, ARCHITECTURE-v2 section 1)

type Mode = 'any' | 'constants' | 'types';
type PkgDir = 'vj-contracts' | 'vj-dsp' | 'vj-vision' | 'vj-fusion';
const PKG_NAME: Readonly<Record<PkgDir, string>> = {
  'vj-contracts': '@vj/contracts',
  'vj-dsp': '@vj/dsp',
  'vj-vision': '@vj/vision',
  'vj-fusion': '@vj/fusion',
};
// Independent copy of the spec: contracts imports nothing; dsp imports contracts; vision imports contracts
// and DSP constants/types only; fusion imports contracts, DSP constants/types and vision types.
const PKG_EXPECT: Readonly<Record<PkgDir, Readonly<Record<string, Mode>>>> = {
  'vj-contracts': {},
  'vj-dsp': { '@vj/contracts': 'any' },
  'vj-vision': { '@vj/contracts': 'any', '@vj/dsp': 'constants' },
  'vj-fusion': { '@vj/contracts': 'any', '@vj/dsp': 'constants', '@vj/vision': 'types' },
};

type FormKind = 'type' | 'value' | 'constant';
const FORMS: readonly { readonly code: (s: string) => string; readonly kind: FormKind }[] = [
  { code: (s) => `import type { Foo } from '${s}';`, kind: 'type' },
  { code: (s) => `import { type Foo } from '${s}';`, kind: 'type' },
  { code: (s) => `export type { Foo } from '${s}';`, kind: 'type' },
  { code: (s) => `export type Bar = import('${s}').Foo;`, kind: 'type' },
  { code: (s) => `import { foo } from '${s}';`, kind: 'value' },
  { code: (s) => `import * as ns from '${s}';`, kind: 'value' },
  { code: (s) => `import def from '${s}';`, kind: 'value' },
  { code: (s) => `export * from '${s}';`, kind: 'value' },
  { code: (s) => `export { foo } from '${s}';`, kind: 'value' },
  { code: (s) => `export const m = await import('${s}');`, kind: 'value' },
  { code: (s) => `const r = require('${s}');`, kind: 'value' },
  { code: (s) => `import '${s}';`, kind: 'value' },
  { code: (s) => `import { CONSTANTS, type Foo } from '${s}';`, kind: 'constant' },
  { code: (s) => `export { TUNABLES } from '${s}';`, kind: 'constant' },
];
const accepted = (mode: Mode | undefined, kind: FormKind): boolean =>
  mode === undefined ? false : mode === 'any' ? true : kind === 'type' ? true : mode === 'constants' && kind === 'constant';

describe('package import edges (Validates: R12.1, R14.8; ARCHITECTURE-v2 section 1)', () => {
  it('every syntactic import form gets the same verdict for every package pair', () => {
    const wrong: string[] = [];
    for (const importer of Object.keys(PKG_EXPECT) as PkgDir[]) {
      for (const target of Object.keys(PKG_NAME) as PkgDir[]) {
        const spec = PKG_NAME[target];
        for (const form of FORMS) {
          const file = `packages/${importer}/src/probe.ts`;
          const vs = one(file, `${form.code(spec)}\n`).filter((v) => v.rule !== 'pure-global');
          const mode = PKG_EXPECT[importer][spec];
          const ok = accepted(mode, form.kind);
          if (ok !== (vs.length === 0)) {
            wrong.push(`${importer} -> ${spec} via ${form.code(spec)} expected ${ok ? 'accept' : 'reject'}, got [${rulesOf(vs)}]`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('control: the matrix above rejects at least the reverse edges and accepts the forward ones', () => {
    expect(one('packages/vj-dsp/src/a.ts', "import type { X } from '@vj/contracts';")).toEqual([]);
    expect(rulesOf(one('packages/vj-dsp/src/a.ts', "import type { X } from '@vj/vision';"))).toEqual(['package-edge']);
    expect(rulesOf(one('packages/vj-vision/src/a.ts', "import type { X } from '@vj/fusion';"))).toEqual(['package-edge']);
    expect(rulesOf(one('packages/vj-contracts/src/a.ts', "import type { X } from '@vj/dsp';"))).toEqual(['package-edge']);
  });

  it('vision may import DSP constants, not DSP functions; fusion may import vision types, not vision values', () => {
    expect(one('packages/vj-vision/src/a.ts', "import { CONSTANTS } from '@vj/dsp';")).toEqual([]);
    expect(rulesOf(one('packages/vj-vision/src/a.ts', "import { stepNoiseFloor } from '@vj/dsp';"))).toEqual(['package-mode']);
    expect(one('packages/vj-fusion/src/a.ts', "import type { HeadStep } from '@vj/vision';")).toEqual([]);
    expect(rulesOf(one('packages/vj-fusion/src/a.ts', "import { stepHeadPointer } from '@vj/vision';"))).toEqual(['package-mode']);
  });

  it('only public package entry points are importable (no deep imports)', () => {
    expect(rulesOf(one('packages/vj-vision/src/a.ts', "import { CONSTANTS } from '@vj/dsp/src/constants';"))).toEqual(['deep-import']);
    expect(rulesOf(one('apps/web/src/core/a.ts', "import type { X } from '@vj/contracts/src/index';"))).toEqual(['deep-import']);
  });

  it('relative imports cannot cross package boundaries', () => {
    expect(rulesOf(one('packages/vj-vision/src/a.ts', "import { x } from '../../vj-dsp/src/gates';"))).toEqual(['cross-package-relative']);
    expect(rulesOf(one('packages/vj-vision/src/a.ts', "import { x } from '../../../apps/web/src/model/x';"))).toEqual(['cross-package-relative']);
    expect(one('packages/vj-vision/src/head.ts', "import { x } from './geometry.js';")).toEqual([]);
  });

  it('pure packages import nothing external (no node builtins, no third-party)', () => {
    expect(rulesOf(one('packages/vj-dsp/src/a.ts', "import fs from 'node:fs';"))).toEqual(['external-import']);
    expect(rulesOf(one('packages/vj-fusion/src/a.ts', "import _ from 'lodash';"))).toEqual(['external-import']);
    expect(rulesOf(one('packages/vj-vision/src/a.ts', "import { FaceLandmarker } from '@mediapipe/tasks-vision';"))).toEqual(['external-import']);
  });

  it('a non-literal dynamic import or require is reported, not ignored', () => {
    expect(rulesOf(one('packages/vj-dsp/src/a.ts', 'const m = await import(name);'))).toEqual(['non-literal-import']);
    expect(rulesOf(one('packages/vj-dsp/src/a.ts', 'const m = require(name);'))).toEqual(['non-literal-import']);
  });

  it('pure packages reject clock, random, network and DOM globals; names inside strings, comments and property keys pass', () => {
    for (const bad of ['Date.now()', 'Math.random()', 'new Date()', 'performance.now()', 'window.innerWidth', 'fetch(u)', 'globalThis.x']) {
      expect(rulesOf(one('packages/vj-dsp/src/a.ts', `export const v = ${bad};`)), bad).toEqual(['pure-global']);
    }
    const clean = [
      "export const a = 'window fetch Date.now';",
      '// performance.now() Math.random()',
      'export const o = { performance: 1, fetch: 2 };',
      'export const p = o.performance + o.fetch;',
      'export const fetchCount = 3;',
      'export const d = new Date(0);',
    ].join('\n');
    expect(one('packages/vj-dsp/src/a.ts', clean)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Web folders (ARCHITECTURE-v2 section 1 table)

const WEB_SAMPLE: Readonly<Record<string, string>> = {
  model: 'apps/web/src/model/types.ts',
  theme: 'apps/web/src/theme/tokens.ts',
  layout: 'apps/web/src/layout/targets.ts',
  'draw/model': 'apps/web/src/draw/model/state.ts',
  hud: 'apps/web/src/hud/heard.ts',
  log: 'apps/web/src/log/log.ts',
  tuning: 'apps/web/src/tuning/apply.ts',
  robustness: 'apps/web/src/robustness/score.ts',
  core: 'apps/web/src/core/session.ts',
  pipeline: 'apps/web/src/pipeline/runtime.ts',
  'camera/sample': 'apps/web/src/camera/sample.ts',
  audio: 'apps/web/src/audio/mic.ts',
  camera: 'apps/web/src/camera/source.ts',
  storage: 'apps/web/src/storage/profile.ts',
  calibration: 'apps/web/src/calibration/controller.ts',
  'draw/render': 'apps/web/src/draw/render/canvas.ts',
  ui: 'apps/web/src/ui/screens.ts',
  shell: 'apps/web/src/app.ts',
};
const WEB_KEYS = Object.keys(WEB_SAMPLE);

// Independent copy of the table: rows 1-2 and the "core/pipeline/camera/..." rows; same folder always allowed.
const WEB_ALLOWED: Readonly<Record<string, readonly string[]>> = {
  model: [],
  theme: [],
  layout: ['model'],
  'draw/model': ['model'],
  hud: ['model'],
  log: ['model'],
  tuning: ['model'],
  robustness: ['model'],
  core: ['model', 'layout', 'draw/model'],
  pipeline: ['model', 'layout'],
  'camera/sample': ['model'],
  audio: ['model'],
  camera: ['model', 'camera/sample'],
  storage: ['model'],
  calibration: ['model'],
  'draw/render': ['model', 'draw/model'],
  ui: ['model', 'theme'],
  shell: WEB_KEYS,
};

function specifierBetween(from: string, to: string): string {
  const rel = path.posix.relative(path.posix.dirname(from), to.replace(/\.ts$/, ''));
  return rel.startsWith('.') ? rel : `./${rel}`;
}

describe('web import table (Validates: R12.1; ARCHITECTURE-v2 section 1)', () => {
  it('every folder pair matches the table', () => {
    const wrong: string[] = [];
    for (const from of WEB_KEYS) {
      for (const to of WEB_KEYS) {
        const spec = specifierBetween(WEB_SAMPLE[from] as string, WEB_SAMPLE[to] as string);
        const vs = one(WEB_SAMPLE[from] as string, `import { x } from '${spec}';\n`);
        const ok = from === to || (WEB_ALLOWED[from] as readonly string[]).includes(to);
        if (ok !== (vs.length === 0)) wrong.push(`${from} -> ${to} expected ${ok ? 'accept' : 'reject'}, got [${rulesOf(vs)}]`);
        if (!ok && vs.length > 0 && !rulesOf(vs).includes('web-edge')) wrong.push(`${from} -> ${to} rejected with ${rulesOf(vs)}, expected web-edge`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('the pure camera mapper cannot import the camera adapter, the adapter can import the mapper', () => {
    const mapper = 'apps/web/src/camera/sample.ts';
    expect(rulesOf(one(mapper, "import { createCameraSource } from './source';"))).toEqual(['web-edge']);
    expect(one('apps/web/src/camera/source.ts', "import { resultToFaceFrame } from './sample';")).toEqual([]);
  });

  it('draw must be addressed as draw/model or draw/render', () => {
    expect(rulesOf(one('apps/web/src/core/a.ts', "import { x } from '../draw';"))).toEqual(['ambiguous-import']);
    expect(rulesOf(one('apps/web/src/core/a.ts', "import { x } from '../draw/index';"))).toEqual(['ambiguous-import']);
  });

  it('aliases resolve to the same edges as relative paths', () => {
    const aliases = [{ prefix: '@/', target: 'apps/web/src/' }];
    expect(rulesOf(one('apps/web/src/model/a.ts', "import { x } from '@/core/session';", aliases))).toEqual(['web-edge']);
    expect(one('apps/web/src/core/a.ts', "import { x } from '@/model/types';", aliases)).toEqual([]);
  });

  it('web packages: theme imports nothing from packages, model only types, ui no fusion, core DSP constants only', () => {
    expect(rulesOf(one('apps/web/src/theme/a.ts', "import type { X } from '@vj/contracts';"))).toEqual(['web-package-edge']);
    expect(rulesOf(one('apps/web/src/theme/a.ts', "import type { X } from '@vj/fusion';"))).toEqual(['web-package-edge']);
    expect(one('apps/web/src/model/a.ts', "import type { X } from '@vj/fusion';")).toEqual([]);
    expect(rulesOf(one('apps/web/src/model/a.ts', "import { X } from '@vj/dsp';"))).toEqual(['web-package-mode']);
    expect(rulesOf(one('apps/web/src/ui/a.ts', "import type { X } from '@vj/fusion';"))).toEqual(['web-package-edge']);
    expect(one('apps/web/src/core/a.ts', "import { CONSTANTS } from '@vj/dsp';")).toEqual([]);
    expect(rulesOf(one('apps/web/src/core/a.ts', "import { classify } from '@vj/dsp';"))).toEqual(['web-package-mode']);
    expect(rulesOf(one('apps/web/src/core/a.ts', "import type { X } from '@vj/vision';"))).toEqual(['web-package-edge']);
    expect(one('apps/web/src/pipeline/a.ts', "import { createFusion } from '@vj/fusion';")).toEqual([]);
    expect(one('apps/web/src/app.ts', "import { createFusion } from '@vj/fusion';")).toEqual([]);
  });

  it('web code cannot reach into packages by relative path or leave src', () => {
    expect(rulesOf(one('apps/web/src/core/a.ts', "import { x } from '../../../../packages/vj-dsp/src/gates';"))).toEqual(['cross-package-relative']);
    expect(rulesOf(one('apps/web/src/core/a.ts', "import { x } from '../../e2e/fixtures/x';"))).toEqual(['outside-src']);
  });

  it('only the camera adapter and the shell may import @mediapipe/tasks-vision; other bare imports are rejected', () => {
    const imp = "import { FaceLandmarker } from '@mediapipe/tasks-vision';";
    expect(one('apps/web/src/camera/source.ts', imp)).toEqual([]);
    expect(one('apps/web/src/main.ts', imp)).toEqual([]);
    expect(rulesOf(one('apps/web/src/camera/sample.ts', imp))).toEqual(['external-import']);
    expect(rulesOf(one('apps/web/src/core/a.ts', imp))).toEqual(['external-import']);
    expect(rulesOf(one('apps/web/src/ui/a.ts', "import x from 'lodash';"))).toEqual(['external-import']);
  });

  it('files outside the folder table are reported when they import anything', () => {
    expect(rulesOf(one('apps/web/src/workers/a.ts', "import { x } from '../model/types';"))).toEqual(['unknown-folder']);
    expect(one('apps/web/src/workers/a.ts', 'export const x = 1;')).toEqual([]);
  });

  it('pure web folders reject clock/random/DOM globals; adapters may use them', () => {
    expect(rulesOf(one('apps/web/src/core/a.ts', 'export const t = performance.now();'))).toEqual(['pure-global']);
    expect(rulesOf(one('apps/web/src/log/a.ts', 'export const t = Date.now();'))).toEqual(['pure-global']);
    expect(one('apps/web/src/audio/a.ts', 'export const t = performance.now();')).toEqual([]);
    expect(one('apps/web/src/pipeline/a.ts', 'export const t = (now: () => number) => now();')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Contracts are type-only (R14.8)

describe('Contracts are type-only (Validates: R14.8, R12.1)', () => {
  const file = 'packages/vj-contracts/src/index.ts';
  it('accepts interfaces, type aliases, ambient declarations and type re-exports', () => {
    const ok = [
      "import type { Foo } from './other';",
      'declare const monoTime: unique symbol;',
      "export type MonoMs = number & { readonly [monoTime]: 'monotonic-ms' };",
      'export interface CommandEvent { readonly id: number }',
      "export type { Foo } from './other';",
      "export * from './other';",
      'export declare const brand: unique symbol;',
      'export declare function f(a: number): number;',
      'export declare enum E { A }',
      'export {};',
    ].join('\n');
    expect(checker.findContractsRuntime(file, ok)).toEqual([]);
    expect(one(file, ok)).toEqual([]);
  });

  it.each([
    ['const', 'export const X = 1;'],
    ['function', 'export function f(): number { return 1; }'],
    ['class', 'export class C {}'],
    ['enum', 'export enum E { A }'],
    ['namespace', 'export namespace N { export const x = 1; }'],
    ['default export', 'export default 1;'],
    ['expression statement', 'console.log(1);'],
    ['let', 'export let y: number;'],
  ])('rejects a runtime %s', (_label, text) => {
    expect(rulesOf(one(file, text))).toContain('contracts-runtime');
  });

  it('Contracts import nothing from other packages or third parties', () => {
    expect(rulesOf(one(file, "import type { X } from '@vj/dsp';"))).toEqual(['package-edge']);
    expect(rulesOf(one(file, "import type { X } from 'zod';"))).toEqual(['external-import']);
  });

  it('the real Contracts module exists and is type-only', () => {
    const real = path.join(ROOT, 'packages/vj-contracts/src/index.ts');
    expect(existsSync(real), `${real} must exist (Task 1.2)`).toBe(true);
    expect(checker.findContractsRuntime(real, readFileSync(real, 'utf8'))).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Explicit `any` is rejected (tech.md: strict, no `any`)

describe('explicit any is rejected (Validates: R12.1; tech.md strict TypeScript)', () => {
  it.each([
    ['annotation', 'export const x: any = 1;'],
    ['parameter', 'export function f(a: any): void {}'],
    ['assertion', 'export const y = z as any;'],
    ['generic argument', 'export type T = Array<any>;'],
    ['array', 'export type U = any[];'],
    ['arrow parameter', 'export const h = (v: any) => v;'],
    ['property', 'export interface I { p: any }'],
    ['return type', 'export function g(): any { return 1; }'],
  ])('flags `any` as %s', (_label, text) => {
    expect(rulesOf(one('packages/vj-dsp/src/a.ts', text))).toEqual(['any']);
    expect(rulesOf(one('apps/web/src/core/a.ts', text))).toEqual(['any']);
  });

  it('does not flag unknown, never, comments, strings or property names', () => {
    const clean = [
      'export const a: unknown = 1;',
      'export function f(): never { throw new Error("any"); }',
      '// any',
      '/* x: any */',
      "export const s = 'x: any';",
      'export const o = { any: 1 };',
      'export const p = o.any;',
      'export type T = Array<unknown>;',
    ].join('\n');
    expect(one('packages/vj-dsp/src/a.ts', clean)).toEqual([]);
  });

  // Feature: vocal-joystick, Property P?-any-gate: any use of `any` in a type position is rejected; decoys never are
  it('property: `any` in every type position is flagged; decoys with the same letters are not', () => {
    const positions: readonly ((t: string) => string)[] = [
      (t) => `export const x: ${t} = 1;`,
      (t) => `export function f(a: ${t}): void {}`,
      (t) => `export function g(): ${t}[] { return []; }`,
      (t) => `export const y = z as ${t};`,
      (t) => `export type T = Array<${t}>;`,
      (t) => `export interface I { p: ${t}; }`,
      (t) => `export const h = (v: ${t}) => v;`,
    ];
    const filler = fc
      .array(fc.constantFrom(...'abc xyz'.split('')), { maxLength: 12 })
      .map((a) => a.join(''));
    fc.assert(
      fc.property(fc.nat({ max: positions.length - 1 }), filler, fc.constantFrom('packages/vj-fusion/src/a.ts', 'apps/web/src/hud/a.ts'), (i, pad, file) => {
        const make = positions[i] as (t: string) => string;
        const bad = one(file, `// ${pad}\n${make('any')}\n`);
        const good = one(file, `// any ${pad}\nexport const s = "any ${pad}";\n${make('unknown')}\n`);
        return rulesOf(bad).join() === 'any' && good.length === 0;
      }),
      { numRuns: 100, seed: SEED },
    );
  });

  it('control: the checker reports the line of the offending token', () => {
    expect(checker.findExplicitAny('a.ts', 'export const a = 1;\nexport const b: any = 2;\n')).toEqual([2]);
  });
});

// ---------------------------------------------------------------------------------------------
// The real tree (red until Task 1 stubs land)

describe('real source tree (Validates: R12.1, R14.8, R16.1)', () => {
  it('has the package entry points and the web model from Task 1', () => {
    const wanted = [
      'packages/vj-contracts/src/index.ts',
      'packages/vj-dsp/src/index.ts',
      'packages/vj-vision/src/index.ts',
      'packages/vj-fusion/src/index.ts',
    ];
    const missing = wanted.filter((f) => !existsSync(path.join(ROOT, f)));
    expect(missing, 'Task 1.2/1.4 stubs missing').toEqual([]);
    expect(existsSync(path.join(ROOT, 'apps/web/src/model')), 'apps/web/src/model (Task 1.4)').toBe(true);
  });

  it('has no import-edge, type-only, any or purity violation', () => {
    const result = checker.checkRepo(ROOT);
    expect(result.filesChecked, 'no sources found: Task 1 not landed').toBeGreaterThan(0);
    expect(result.violations.map((v) => checker.formatViolation(v))).toEqual([]);
  });

  it('checks every package src and the web src (the scan is not vacuous)', () => {
    const result = checker.checkRepo(ROOT);
    for (const prefix of ['packages/vj-contracts/src/', 'packages/vj-dsp/src/', 'packages/vj-vision/src/', 'packages/vj-fusion/src/', 'apps/web/src/model/']) {
      expect(
        result.files.some((f) => f.startsWith(prefix)),
        `no scanned file under ${prefix}`,
      ).toBe(true);
    }
  });
});
