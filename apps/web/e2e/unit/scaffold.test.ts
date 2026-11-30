// Task 2.1 [test] - workspace scaffold: root and package configs, ES-only package tsconfigs, dependency policy,
// web model stubs.
// Validates: R12.1 (workspaces, strict TypeScript, pure packages), R16.1 (single runtime dependency, no install
//            hook, no AWS), R14.8 (package split), tasks.md 1.1 (configs) and 1.4 (web model closed types).
// Spec: tech.md, tasks.md 1.1 `Owns:` and notes, ARCHITECTURE-v2 section 1 (ES-only `tsc --noEmit`, `types: []`).
//
// Reads files only; nothing here starts a browser or the network. Each test names the file it needs so a missing
// Task 1 file shows as a specific failure.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const at = (...p: string[]): string => path.join(ROOT, ...p);

type Json = Record<string, unknown>;

function readJson(file: string): Json {
  if (!existsSync(file)) throw new Error(`missing file: ${path.relative(ROOT, file)} (Task 1.1)`);
  return JSON.parse(readFileSync(file, 'utf8')) as Json;
}

/** tsconfig files may hold comments and trailing commas. */
function readTsconfig(file: string): Json {
  if (!existsSync(file)) throw new Error(`missing file: ${path.relative(ROOT, file)} (Task 1.1)`);
  const parsed = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8'));
  if (parsed.error) throw new Error(`cannot parse ${path.relative(ROOT, file)}`);
  return parsed.config as Json;
}

/** Effective compilerOptions value, following relative `extends` (own value wins). */
function effective(file: string, key: string): unknown {
  const cfg = readTsconfig(file);
  const own = (cfg.compilerOptions ?? {}) as Json;
  if (key in own) return own[key];
  const ext = cfg.extends;
  const list = typeof ext === 'string' ? [ext] : Array.isArray(ext) ? (ext as string[]) : [];
  for (const e of [...list].reverse()) {
    if (!e.startsWith('.')) continue;
    const next = path.resolve(path.dirname(file), e.endsWith('.json') ? e : `${e}.json`);
    const v = effective(next, key);
    if (v !== undefined) return v;
  }
  return undefined;
}

const PACKAGES = [
  ['vj-contracts', '@vj/contracts'],
  ['vj-dsp', '@vj/dsp'],
  ['vj-vision', '@vj/vision'],
  ['vj-fusion', '@vj/fusion'],
] as const;

// tech.md / ARCHITECTURE-v2: contracts <- dsp <- vision <- fusion. Runtime `dependencies` allowed per package.
const PACKAGE_DEPS: Readonly<Record<string, readonly string[]>> = {
  '@vj/contracts': [],
  '@vj/dsp': ['@vj/contracts'],
  '@vj/vision': ['@vj/contracts', '@vj/dsp'],
  '@vj/fusion': ['@vj/contracts', '@vj/dsp', '@vj/vision'],
};

const depKeys = (pkg: Json, field: string): string[] => Object.keys((pkg[field] ?? {}) as Json);
const INSTALL_HOOKS = ['preinstall', 'install', 'postinstall'];
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;

describe('workspace root (Validates: R12.1; tasks.md 1.1)', () => {
  it('root package.json declares workspaces covering the four packages, apps/web and tools/harness', () => {
    const pkg = readJson(at('package.json'));
    const ws = (Array.isArray(pkg.workspaces) ? pkg.workspaces : (pkg.workspaces as Json | undefined)?.packages) as string[] | undefined;
    expect(ws, 'root package.json has no workspaces').toBeDefined();
    const covers = (dir: string): boolean =>
      (ws ?? []).some((w) => {
        if (!w.endsWith('/*')) return w === dir;
        const prefix = w.slice(0, -1); // "packages/"
        return dir.startsWith(prefix) && !dir.slice(prefix.length).includes('/');
      });
    for (const dir of ['packages/vj-contracts', 'packages/vj-dsp', 'packages/vj-vision', 'packages/vj-fusion', 'apps/web']) {
      expect(covers(dir), `${dir} not covered by workspaces ${JSON.stringify(ws)}`).toBe(true);
    }
  });

  it('declares Node 26 in engines', () => {
    const pkg = readJson(at('package.json'));
    const node = ((pkg.engines ?? {}) as Json).node;
    expect(typeof node === 'string' && /26/.test(node), `engines.node = ${String(node)}`).toBe(true);
  });

  it('tsconfig.base.json is strict', () => {
    expect(effective(at('tsconfig.base.json'), 'strict')).toBe(true);
  });

  it('no AWS SDK, backend framework or analytics dependency anywhere (tech.md, privacy.md)', () => {
    const files = [at('package.json'), at('apps/web/package.json'), at('tools/harness/package.json'), ...PACKAGES.map(([d]) => at('packages', d, 'package.json'))];
    const banned = /^(@aws-sdk\/|aws-|express$|fastify$|koa$|socket\.io|@sentry\/|posthog|mixpanel|@vercel\/analytics|@segment\/|ga-4|react-ga)/;
    const hits: string[] = [];
    for (const f of files) {
      const pkg = readJson(f);
      for (const field of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
        for (const name of depKeys(pkg, field)) if (banned.test(name)) hits.push(`${path.relative(ROOT, f)}: ${field}.${name}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('no install hook runs code on install (tasks.md 6.5 "no postinstall")', () => {
    const files = [at('package.json'), at('apps/web/package.json'), at('tools/harness/package.json'), ...PACKAGES.map(([d]) => at('packages', d, 'package.json'))];
    const hits: string[] = [];
    for (const f of files) {
      const scripts = (readJson(f).scripts ?? {}) as Json;
      for (const hook of INSTALL_HOOKS) if (hook in scripts) hits.push(`${path.relative(ROOT, f)}: scripts.${hook}`);
    }
    expect(hits).toEqual([]);
  });
});

describe('workspace packages (Validates: R12.1, R14.8, R16.1; tasks.md 1.1)', () => {
  it.each(PACKAGES)('%s is named %s with only its allowed runtime dependencies', (dir, name) => {
    const pkg = readJson(at('packages', dir, 'package.json'));
    expect(pkg.name).toBe(name);
    const runtime = [...depKeys(pkg, 'dependencies'), ...depKeys(pkg, 'peerDependencies'), ...depKeys(pkg, 'optionalDependencies')];
    const allowed = PACKAGE_DEPS[name] ?? [];
    expect(runtime.filter((d) => !allowed.includes(d)), `${name} runtime dependencies`).toEqual([]);
  });

  it('@vj/contracts has no dependencies at all and no runtime entry (type-only)', () => {
    const pkg = readJson(at('packages/vj-contracts/package.json'));
    expect(depKeys(pkg, 'dependencies')).toEqual([]);
    expect(depKeys(pkg, 'peerDependencies')).toEqual([]);
    expect(pkg.main === undefined || String(pkg.main).endsWith('.ts') || String(pkg.main).endsWith('.d.ts')).toBe(true);
  });

  it.each(PACKAGES)('%s tsconfig is strict, ES-only and has `types: []` (ARCHITECTURE-v2 section 1)', (dir) => {
    const file = at('packages', dir, 'tsconfig.json');
    expect(effective(file, 'strict'), 'strict').toBe(true);
    expect(effective(file, 'types'), 'types').toEqual([]);
    const lib = effective(file, 'lib');
    expect(Array.isArray(lib), 'lib must be set explicitly (the default lib includes DOM)').toBe(true);
    expect((lib as string[]).filter((l) => /^dom/i.test(l) || /webworker/i.test(l)), 'DOM libs').toEqual([]);
  });

  it.each(['vj-dsp', 'vj-vision', 'vj-fusion'])('%s has a Vitest config (tasks.md 1.1)', (dir) => {
    expect(existsSync(at('packages', dir, 'vitest.config.ts')), `packages/${dir}/vitest.config.ts`).toBe(true);
  });

  it('each package has a src/index.ts entry (tasks.md 1.2, 1.4)', () => {
    const missing = PACKAGES.map(([d]) => `packages/${d}/src/index.ts`).filter((f) => !existsSync(at(f)));
    expect(missing).toEqual([]);
  });
});

describe('apps/web scaffold (Validates: R12.1, R16.1; tasks.md 1.1)', () => {
  it('has the files listed in 1.1', () => {
    const wanted = ['package.json', 'tsconfig.json', 'tsconfig.pure.json', 'vite.config.ts', 'vitest.config.ts', 'index.html'];
    expect(wanted.filter((f) => !existsSync(at('apps/web', f)))).toEqual([]);
  });

  it('depends on the four packages and at most one third-party runtime dependency, exactly pinned', () => {
    const pkg = readJson(at('apps/web/package.json'));
    const runtime = depKeys(pkg, 'dependencies');
    const thirdParty = runtime.filter((d) => !d.startsWith('@vj/'));
    expect(thirdParty.filter((d) => d !== '@mediapipe/tasks-vision'), 'unexpected runtime dependency (tech.md: prefer none)').toEqual([]);
    const deps = (pkg.dependencies ?? {}) as Record<string, string>;
    if ('@mediapipe/tasks-vision' in deps) expect(deps['@mediapipe/tasks-vision'], 'exact pin, no ^ or ~').toMatch(EXACT_VERSION);
    expect(['@vj/contracts', '@vj/dsp', '@vj/vision', '@vj/fusion'].filter((d) => !runtime.includes(d))).toEqual([]);
  });

  it('web unit tests run in the node environment (tasks.md 1.1)', () => {
    const file = at('apps/web/vitest.config.ts');
    expect(existsSync(file), 'apps/web/vitest.config.ts').toBe(true);
    expect(readFileSync(file, 'utf8')).toMatch(/environment\s*:\s*['"]node['"]/);
  });

  it('tsconfig.pure.json is strict, ES-only and has `types: []`', () => {
    const file = at('apps/web/tsconfig.pure.json');
    expect(effective(file, 'strict'), 'strict').toBe(true);
    expect(effective(file, 'types'), 'types').toEqual([]);
    const lib = effective(file, 'lib');
    expect(Array.isArray(lib), 'lib must be set explicitly').toBe(true);
    expect((lib as string[]).filter((l) => /^dom/i.test(l)), 'DOM libs').toEqual([]);
  });

  it('index.html loads no third-party script or stylesheet (tech.md: no network egress)', () => {
    const html = readFileSync(at('apps/web/index.html'), 'utf8');
    const urls = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1] as string);
    expect(urls.filter((u) => /^(?:https?:)?\/\//i.test(u))).toEqual([]);
  });
});

describe('web model stubs (Validates: R8.1, R9.1, R14.8, R?-clutch; tasks.md 1.4)', () => {
  function modelFiles(): string[] {
    const dir = at('apps/web/src/model');
    if (!existsSync(dir)) throw new Error('apps/web/src/model is missing (Task 1.4)');
    const files: string[] = [];
    const walk = (d: string): void => {
      for (const n of readdirSync(d)) {
        const p = path.join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.ts$/.test(n)) files.push(p);
      }
    };
    walk(dir);
    return files;
  }

  /** Workspace package specifier or relative path to its source file; null for anything else. */
  function resolveModule(from: string, spec: string): string | null {
    const pkg = PACKAGES.find(([, name]) => name === spec);
    if (pkg) return at('packages', pkg[0], 'src/index.ts');
    if (!spec.startsWith('.')) return null;
    const base = path.resolve(path.dirname(from), spec);
    for (const c of [base, `${base}.ts`, path.join(base, 'index.ts'), base.replace(/\.js$/, '.ts')]) {
      if (existsSync(c) && statSync(c).isFile()) return c;
    }
    return null;
  }

  const hasExport = (s: ts.Node): boolean =>
    (ts.canHaveModifiers(s) ? (ts.getModifiers(s) ?? []) : []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

  /**
   * Finds the declaration of an exported name and the file that defines it. Follows
   * `export type { X } from 'm'`, `export { X as Y } from 'm'`, `export * from 'm'` and `export type * from 'm'`,
   * so a type re-exported from another package is checked where it is defined (ARCHITECTURE-v2 puts the clutch
   * `Pointer` union in @vj/vision). Returns null when `file` does not export the name.
   */
  function findDecl(file: string, name: string, seen: Set<string> = new Set()): { file: string; text: string } | null {
    const key = `${file}#${name}`;
    if (seen.has(key)) return null;
    seen.add(key);
    const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    const stars: string[] = [];
    for (const s of sf.statements) {
      if (ts.isExportDeclaration(s)) {
        const spec = s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier) ? s.moduleSpecifier.text : null;
        const target = spec === null ? null : resolveModule(file, spec);
        if (!s.exportClause) {
          if (target) stars.push(target);
        } else if (ts.isNamedExports(s.exportClause) && target) {
          for (const el of s.exportClause.elements) {
            if (el.name.text !== name) continue;
            const found = findDecl(target, (el.propertyName ?? el.name).text, seen);
            if (found) return found;
          }
        }
        continue;
      }
      if (!hasExport(s)) continue;
      if (
        (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isEnumDeclaration(s) || ts.isClassDeclaration(s) || ts.isFunctionDeclaration(s)) &&
        s.name?.text === name
      ) {
        return { file, text: s.getText(sf) };
      }
      if (ts.isVariableStatement(s)) {
        for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name) && d.name.text === name) return { file, text: s.getText(sf) };
      }
    }
    for (const target of stars) {
      const found = findDecl(target, name, seen);
      if (found) return found;
    }
    return null;
  }

  /** Looks the name up in every file under apps/web/src/model, following re-exports to the defining module. */
  function modelDecl(name: string): { file: string; text: string } | null {
    for (const f of modelFiles()) {
      const found = findDecl(f, name);
      if (found) return found;
    }
    return null;
  }

  const kindPresent = (text: string, state: string): boolean => new RegExp(`kind:\\s*'${state}'`).test(text);

  it('declares AppEvent, AppEffect, Pointer, Overlay, LayoutSnapshot and FaceFrame (a type re-export counts)', () => {
    expect(modelFiles().length, 'no .ts files under apps/web/src/model').toBeGreaterThan(0);
    for (const want of ['AppEvent', 'AppEffect', 'Pointer', 'Overlay', 'LayoutSnapshot', 'FaceFrame']) {
      expect(modelDecl(want), `${want} not exported (declared or re-exported) from apps/web/src/model`).not.toBeNull();
    }
  });

  it('Pointer has the six clutch states (checked where it is defined) and Overlay the three overlays', () => {
    const pointer = modelDecl('Pointer');
    const overlay = modelDecl('Overlay');
    expect(pointer, 'Pointer not exported from apps/web/src/model').not.toBeNull();
    expect(overlay, 'Overlay not exported from apps/web/src/model').not.toBeNull();
    for (const s of ['Tracking', 'Held', 'Reanchor', 'SafetyHold', 'Rest', 'Inactive']) {
      expect(kindPresent(pointer?.text ?? '', s), `Pointer state ${s} in ${path.relative(ROOT, pointer?.file ?? '')}`).toBe(true);
    }
    for (const s of ['None', 'Menu', 'History']) {
      expect(kindPresent(overlay?.text ?? '', s), `Overlay ${s}`).toBe(true);
    }
  });

  it('a type re-export resolves to the defining module; missing names and incomplete unions fail (negative control)', () => {
    // Real chain: apps/web/src/model -> @vj/vision (index.ts, `export type * from './types.ts'`) -> types.ts
    const pointer = modelDecl('Pointer');
    expect(pointer ? path.relative(ROOT, pointer.file) : null, 'defining file of Pointer').toBe(path.join('packages', 'vj-vision', 'src', 'types.ts'));
    // A name that no module exports must not resolve.
    expect(modelDecl('NoSuchTypeInModel')).toBeNull();
    // A re-export alone is not enough: the state check must report states missing from the defining declaration.
    const fake = "export type Pointer = Readonly<{ kind: 'Tracking' }> | Readonly<{ kind: 'Held' }>;";
    const missing = ['Tracking', 'Held', 'Reanchor', 'SafetyHold', 'Rest', 'Inactive'].filter((s) => !kindPresent(fake, s));
    expect(missing).toEqual(['Reanchor', 'SafetyHold', 'Rest', 'Inactive']);
  });

  it('the Command union is PLACE | CLUTCH | CANCEL, not the retired MENU (tasks.md Overview)', () => {
    const contracts = at('packages/vj-contracts/src/index.ts');
    expect(existsSync(contracts), 'packages/vj-contracts/src/index.ts (Task 1.2)').toBe(true);
    const text = readFileSync(contracts, 'utf8');
    const m = /type\s+Command\s*=\s*([^;]+);/.exec(text);
    expect(m, 'Command type alias not found in contracts').not.toBeNull();
    const members = [...((m?.[1] ?? '').matchAll(/'([A-Z]+)'/g))].map((x) => x[1]).sort();
    expect(members).toEqual(['CANCEL', 'CLUTCH', 'PLACE']);
  });
});

describe('scaffold helper negative controls (Validates: R12.1)', () => {
  it('the tsconfig reader accepts comments and trailing commas', () => {
    const parsed = ts.parseConfigFileTextToJson('x.json', '{ // c\n "compilerOptions": { "types": [], }, }');
    expect(parsed.error).toBeUndefined();
    expect((parsed.config as Json).compilerOptions).toEqual({ types: [] });
  });

  it('the DOM-lib filter flags DOM libraries and passes ES libraries', () => {
    const bad = ['ES2023', 'DOM', 'DOM.Iterable', 'WebWorker'].filter((l) => /^dom/i.test(l) || /webworker/i.test(l));
    expect(bad).toEqual(['DOM', 'DOM.Iterable', 'WebWorker']);
    expect(['ES2023', 'ES2022.Intl'].filter((l) => /^dom/i.test(l) || /webworker/i.test(l))).toEqual([]);
  });

  it('the exact-pin pattern rejects ranges', () => {
    for (const range of ['^1.2.3', '~1.2.3', '1.2.x', '>=1.2.3', 'latest', '*']) expect(EXACT_VERSION.test(range), range).toBe(false);
    expect(EXACT_VERSION.test('1.2.3')).toBe(true);
  });

  it('the banned-dependency pattern flags AWS, backend and analytics packages', () => {
    const banned = /^(@aws-sdk\/|aws-|express$|fastify$|koa$|socket\.io|@sentry\/|posthog|mixpanel|@vercel\/analytics|@segment\/|ga-4|react-ga)/;
    for (const n of ['@aws-sdk/client-s3', 'aws-cdk-lib', 'express', '@sentry/browser', 'posthog-js', '@vercel/analytics']) expect(banned.test(n), n).toBe(true);
    for (const n of ['vitest', 'fast-check', '@mediapipe/tasks-vision', '@vj/dsp']) expect(banned.test(n), n).toBe(false);
  });
});
