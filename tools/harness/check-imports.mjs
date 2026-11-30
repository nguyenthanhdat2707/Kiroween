#!/usr/bin/env node
// check-imports.mjs - static import-edge, type-only and explicit-`any` checker (task 2.1).
//
// Validates: R12.1 (workspace boundaries), R14.8 (Contracts / DSP / Vision / Fusion split),
//            R16.1 (no extra runtime dependency), ARCHITECTURE-v2 section 1 (web import table).
//
// Pure functions take (repo-relative path, source text) so negative controls need no disk access.
// Resolution is syntactic (TypeScript AST): static imports, `export ... from`, `import x = require()`,
// literal dynamic `import()`, literal `require()`, `import('x').T` type nodes, and tsconfig-style aliases.
// Clock / random / network / DOM scans are best-effort (ARCHITECTURE-v2 section 1).
//
// CLI: node tools/harness/check-imports.mjs [repoRoot] [--json]   exit 0 = clean, 1 = violations.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

/** DSP exports that count as "constants" for the Vision/Fusion/web rows that may import DSP constants only. */
export const DSP_CONSTANT_EXPORTS = Object.freeze([
  'CONSTANTS',
  'TUNABLES',
  'TUNING_STEP',
  'REJECTION_ORDER',
  'CREDITED_FUNCTIONS',
]);

const NAME_TO_DIR = Object.freeze({
  '@vj/contracts': 'vj-contracts',
  '@vj/dsp': 'vj-dsp',
  '@vj/vision': 'vj-vision',
  '@vj/fusion': 'vj-fusion',
});

// Mode: 'any' = values and types; 'constants' = types plus DSP_CONSTANT_EXPORTS; 'types' = type-only.
/** Package edges (ARCHITECTURE-v2: contracts <- dsp <- vision <- fusion; tech.md). */
export const PACKAGE_RULES = Object.freeze({
  'vj-contracts': Object.freeze({}),
  'vj-dsp': Object.freeze({ '@vj/contracts': 'any' }),
  'vj-vision': Object.freeze({ '@vj/contracts': 'any', '@vj/dsp': 'constants' }),
  'vj-fusion': Object.freeze({ '@vj/contracts': 'any', '@vj/dsp': 'constants', '@vj/vision': 'types' }),
});

const LOGIC_PKG = Object.freeze({ '@vj/contracts': 'any', '@vj/dsp': 'constants' });
const ADAPTER_PKG = Object.freeze({ '@vj/contracts': 'any', '@vj/dsp': 'any', '@vj/vision': 'any' });
const ALL_WEB_KEYS = Object.freeze([
  'model', 'theme', 'layout', 'draw/model', 'hud', 'log', 'tuning', 'robustness', 'core', 'pipeline',
  'camera/sample', 'audio', 'camera', 'storage', 'calibration', 'draw/render', 'ui', 'shell',
]);

/** Web import table (ARCHITECTURE-v2 section 1). Same-folder imports are always allowed. */
export const WEB_RULES = Object.freeze({
  model: { web: [], pkg: { '@vj/contracts': 'types', '@vj/dsp': 'types', '@vj/vision': 'types', '@vj/fusion': 'types' } },
  theme: { web: [], pkg: {} },
  layout: { web: ['model'], pkg: LOGIC_PKG },
  'draw/model': { web: ['model'], pkg: LOGIC_PKG },
  hud: { web: ['model'], pkg: LOGIC_PKG },
  log: { web: ['model'], pkg: LOGIC_PKG },
  tuning: { web: ['model'], pkg: LOGIC_PKG },
  robustness: { web: ['model'], pkg: LOGIC_PKG },
  core: { web: ['model', 'layout', 'draw/model'], pkg: LOGIC_PKG },
  pipeline: {
    web: ['model', 'layout'],
    pkg: { '@vj/contracts': 'any', '@vj/dsp': 'any', '@vj/vision': 'any', '@vj/fusion': 'any' },
  },
  'camera/sample': { web: ['model'], pkg: { '@vj/contracts': 'any', '@vj/dsp': 'constants', '@vj/vision': 'any' } },
  audio: { web: ['model'], pkg: ADAPTER_PKG },
  camera: { web: ['model', 'camera/sample'], pkg: ADAPTER_PKG },
  storage: { web: ['model'], pkg: ADAPTER_PKG },
  calibration: { web: ['model'], pkg: ADAPTER_PKG },
  'draw/render': { web: ['model', 'draw/model'], pkg: ADAPTER_PKG },
  ui: { web: ['model', 'theme'], pkg: ADAPTER_PKG },
  shell: {
    web: ALL_WEB_KEYS,
    pkg: { '@vj/contracts': 'any', '@vj/dsp': 'any', '@vj/vision': 'any', '@vj/fusion': 'any' },
  },
});

/** Web folders that must stay free of clock, random, network and DOM globals (best-effort scan). */
export const PURE_WEB_KEYS = Object.freeze([
  'model', 'theme', 'layout', 'draw/model', 'hud', 'log', 'tuning', 'robustness', 'core', 'camera/sample',
]);

/** Bare (non-@vj) specifiers allowed per web folder; the only runtime dependency (tech.md, ADR-013). */
export const WEB_BARE_ALLOWED = Object.freeze({
  camera: ['@mediapipe/tasks-vision'],
  shell: ['@mediapipe/tasks-vision'],
});

const FORBIDDEN_GLOBALS = new Set([
  'window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch', 'XMLHttpRequest',
  'WebSocket', 'EventSource', 'requestAnimationFrame', 'performance', 'AudioContext', 'globalThis', 'process',
]);

const NON_REFERENCE_PARENTS = new Set([
  ts.SyntaxKind.PropertyAccessExpression, ts.SyntaxKind.PropertyAssignment, ts.SyntaxKind.PropertyDeclaration,
  ts.SyntaxKind.PropertySignature, ts.SyntaxKind.MethodDeclaration, ts.SyntaxKind.MethodSignature,
  ts.SyntaxKind.VariableDeclaration, ts.SyntaxKind.Parameter, ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.ClassDeclaration, ts.SyntaxKind.InterfaceDeclaration, ts.SyntaxKind.TypeAliasDeclaration,
  ts.SyntaxKind.EnumMember, ts.SyntaxKind.GetAccessor, ts.SyntaxKind.SetAccessor, ts.SyntaxKind.ImportSpecifier,
  ts.SyntaxKind.ExportSpecifier, ts.SyntaxKind.BindingElement, ts.SyntaxKind.QualifiedName,
]);

// ---------------------------------------------------------------------------------------------
// Parsing and analysis

export function parseSource(fileName, text) {
  const kind = fileName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, kind);
}

function importedNames(elements) {
  return elements.map((e) => ({ name: (e.propertyName ?? e.name).text, typeOnly: Boolean(e.isTypeOnly) }));
}

function isReference(node) {
  const parent = node.parent;
  if (!parent) return true;
  if (NON_REFERENCE_PARENTS.has(parent.kind) && parent.name === node) return false;
  if (parent.kind === ts.SyntaxKind.BindingElement && parent.propertyName === node) return false;
  if (parent.kind === ts.SyntaxKind.QualifiedName) return false;
  return true;
}

/** One pass over the AST: import edges, non-literal imports, explicit `any`, and forbidden globals. */
export function analyseSource(fileName, text) {
  const sf = parseSource(fileName, text);
  const edges = [];
  const nonLiteral = [];
  const anys = [];
  const globals = [];
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;

  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.AnyKeyword) {
      anys.push({ line: lineOf(node) });
    } else if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const c = node.importClause;
      if (!c) {
        edges.push({ specifier: node.moduleSpecifier.text, kind: 'import', typeOnly: false, names: null,
          hasDefault: false, hasNamespace: false, line: lineOf(node) });
      } else {
        const named = c.namedBindings && ts.isNamedImports(c.namedBindings) ? importedNames(c.namedBindings.elements) : [];
        const hasNamespace = Boolean(c.namedBindings && ts.isNamespaceImport(c.namedBindings));
        const hasDefault = Boolean(c.name);
        const typeOnly = Boolean(c.isTypeOnly) ||
          (!hasDefault && !hasNamespace && named.length > 0 && named.every((n) => n.typeOnly));
        edges.push({ specifier: node.moduleSpecifier.text, kind: 'import', typeOnly, names: named, hasDefault,
          hasNamespace, line: lineOf(node) });
      }
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.exportClause;
      const named = clause && ts.isNamedExports(clause) ? importedNames(clause.elements) : null;
      const typeOnly = Boolean(node.isTypeOnly) || Boolean(named && named.length > 0 && named.every((n) => n.typeOnly));
      edges.push({ specifier: node.moduleSpecifier.text, kind: 'export', typeOnly, names: named, hasDefault: false,
        hasNamespace: !clause || ts.isNamespaceExport(clause), line: lineOf(node) });
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteral(node.moduleReference.expression)
    ) {
      edges.push({ specifier: node.moduleReference.expression.text, kind: 'import-equals', typeOnly: Boolean(node.isTypeOnly),
        names: null, hasDefault: false, hasNamespace: true, line: lineOf(node) });
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      const kind = node.expression.kind === ts.SyntaxKind.ImportKeyword ? 'dynamic' : 'require';
      const arg = node.arguments[0];
      if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) {
        edges.push({ specifier: arg.text, kind, typeOnly: false, names: null, hasDefault: false, hasNamespace: true,
          line: lineOf(node) });
      } else {
        nonLiteral.push({ kind, line: lineOf(node) });
      }
    } else if (ts.isImportTypeNode(node)) {
      const arg = node.argument;
      if (ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal)) {
        edges.push({ specifier: arg.literal.text, kind: 'import-type', typeOnly: true, names: [], hasDefault: false,
          hasNamespace: false, line: lineOf(node) });
      } else {
        nonLiteral.push({ kind: 'import-type', line: lineOf(node) });
      }
    } else if (ts.isIdentifier(node) && FORBIDDEN_GLOBALS.has(node.text) && isReference(node)) {
      globals.push({ name: node.text, line: lineOf(node) });
    } else if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      ((node.expression.text === 'Date' && node.name.text === 'now') ||
        (node.expression.text === 'Math' && node.name.text === 'random'))
    ) {
      globals.push({ name: `${node.expression.text}.${node.name.text}`, line: lineOf(node) });
    } else if (
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'Date' &&
      (!node.arguments || node.arguments.length === 0)
    ) {
      globals.push({ name: 'new Date()', line: lineOf(node) });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { sf, edges, nonLiteral, anys, globals };
}

/** Import edges of one file (every syntactic form). */
export function listImports(fileName, text) {
  return analyseSource(fileName, text).edges;
}

/** Lines holding an explicit `any` keyword type (comments, strings and property names are not flagged). */
export function findExplicitAny(fileName, text) {
  return analyseSource(fileName, text).anys.map((a) => a.line);
}

/** Contracts must be type-only: nothing in the module can emit runtime code. Returns violation details. */
export function findContractsRuntime(fileName, text) {
  const sf = parseSource(fileName, text);
  const problems = [];
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const hasDeclare = (stmt) =>
    (ts.canHaveModifiers(stmt) ? ts.getModifiers(stmt) ?? [] : []).some((m) => m.kind === ts.SyntaxKind.DeclareKeyword);
  for (const stmt of sf.statements) {
    if (ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt) || ts.isImportDeclaration(stmt)) continue;
    if (ts.isEmptyStatement(stmt)) continue;
    if (ts.isExportDeclaration(stmt)) continue; // edges are checked separately
    if (
      (ts.isVariableStatement(stmt) || ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt) ||
        ts.isEnumDeclaration(stmt) || ts.isModuleDeclaration(stmt)) &&
      hasDeclare(stmt)
    ) {
      continue;
    }
    problems.push({ line: lineOf(stmt), detail: `runtime statement: ${ts.SyntaxKind[stmt.kind]}` });
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------
// Edge evaluation

function resolveSpecifier(importer, specifier, aliases) {
  const scoped = /^@vj\/([^/]+)(\/.*)?$/.exec(specifier);
  if (scoped) return { kind: 'package', name: `@vj/${scoped[1]}`, subpath: scoped[2] ?? '' };
  for (const a of aliases) {
    if (specifier.startsWith(a.prefix)) return fileTarget(a.target + specifier.slice(a.prefix.length));
  }
  if (specifier.startsWith('.')) return fileTarget(path.posix.join(path.posix.dirname(importer), specifier));
  if (specifier.startsWith('/')) return { kind: 'escape', path: specifier };
  const bare = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
  return { kind: 'bare', name: bare };
}

function fileTarget(p) {
  const n = path.posix.normalize(p);
  return n.startsWith('..') ? { kind: 'escape', path: n } : { kind: 'file', path: n };
}

function modeProblem(mode, edge) {
  if (mode === 'any' || edge.typeOnly) return null;
  if (mode === 'types') return 'a value import where only `import type` is allowed';
  if (edge.names === null || edge.hasDefault || edge.hasNamespace) {
    return 'a default, namespace, star, side-effect, dynamic or require import where only named DSP constants are allowed';
  }
  const bad = edge.names.filter((n) => !n.typeOnly && !DSP_CONSTANT_EXPORTS.includes(n.name));
  return bad.length > 0
    ? `value import of ${bad.map((n) => n.name).join(', ')}; only ${DSP_CONSTANT_EXPORTS.join(', ')} (and \`type\` imports) are allowed`
    : null;
}

export function webKeyOf(rel) {
  const noExt = rel.replace(/\.d\.ts$/, '').replace(/\.[cm]?tsx?$/, '');
  const parts = noExt.split('/');
  if (parts.length === 1 && (parts[0] === 'app' || parts[0] === 'main')) return 'shell';
  if (parts[0] === 'draw') {
    if (parts[1] === 'model') return 'draw/model';
    if (parts[1] === 'render') return 'draw/render';
    return 'draw';
  }
  if (parts[0] === 'camera' && parts[1] === 'sample') return 'camera/sample';
  if (parts[0] !== 'shell' && Object.hasOwn(WEB_RULES, parts[0]) && !parts[0].includes('/')) return parts[0];
  return null;
}

function evaluateFile(file, text, options) {
  const aliases = options.aliases ?? [];
  const out = [];
  const add = (rule, line, detail, specifier) => out.push({ rule, file, line, specifier: specifier ?? null, detail });
  const pkgMatch = /^packages\/(vj-(?:contracts|dsp|vision|fusion))\/src\/(.+)$/.exec(file);
  const webMatch = /^apps\/web\/src\/(.+)$/.exec(file);
  if (!pkgMatch && !webMatch) return out;

  const a = analyseSource(file, text);
  for (const x of a.anys) add('any', x.line, 'explicit `any` is not allowed (strict, no `any`)');
  for (const n of a.nonLiteral) add('non-literal-import', n.line, `non-literal ${n.kind} cannot be checked`);

  if (pkgMatch) {
    const pkg = pkgMatch[1];
    const own = `packages/${pkg}/src/`;
    const rules = PACKAGE_RULES[pkg];
    if (pkg === 'vj-contracts') {
      for (const p of findContractsRuntime(file, text)) add('contracts-runtime', p.line, p.detail);
    }
    for (const g of a.globals) add('pure-global', g.line, `pure package uses \`${g.name}\` (clock, random, network or DOM)`);
    for (const e of a.edges) {
      const r = resolveSpecifier(file, e.specifier, aliases);
      if (r.kind === 'package') {
        if (!Object.hasOwn(NAME_TO_DIR, r.name)) add('unknown-package', e.line, `${r.name} is not a workspace package`, e.specifier);
        else if (r.subpath) add('deep-import', e.line, 'import the public package entry point only', e.specifier);
        else if (!Object.hasOwn(rules, r.name)) add('package-edge', e.line, `${pkg} may not import ${r.name}`, e.specifier);
        else {
          const problem = modeProblem(rules[r.name], e);
          if (problem) add('package-mode', e.line, `${pkg} -> ${r.name}: ${problem}`, e.specifier);
        }
      } else if (r.kind === 'file') {
        if (!r.path.startsWith(own)) add('cross-package-relative', e.line, `relative import leaves ${own}`, e.specifier);
      } else if (r.kind === 'escape') {
        add('cross-package-relative', e.line, `relative import leaves ${own}`, e.specifier);
      } else {
        add('external-import', e.line, `pure package imports external module ${r.name}`, e.specifier);
      }
    }
    return out;
  }

  const rel = webMatch[1];
  const key = webKeyOf(rel);
  if (key === null || key === 'draw') {
    if (a.edges.length > 0) add('unknown-folder', a.edges[0].line, `apps/web/src/${rel} is outside the ARCHITECTURE-v2 section 1 folder table`);
    return out;
  }
  const rule = WEB_RULES[key];
  if (PURE_WEB_KEYS.includes(key)) {
    for (const g of a.globals) add('pure-global', g.line, `pure web folder ${key}/ uses \`${g.name}\` (clock, random, network or DOM)`);
  }
  for (const e of a.edges) {
    const r = resolveSpecifier(file, e.specifier, aliases);
    if (r.kind === 'package') {
      if (!Object.hasOwn(NAME_TO_DIR, r.name)) add('unknown-package', e.line, `${r.name} is not a workspace package`, e.specifier);
      else if (r.subpath) add('deep-import', e.line, 'import the public package entry point only', e.specifier);
      else if (!Object.hasOwn(rule.pkg, r.name)) add('web-package-edge', e.line, `${key}/ may not import ${r.name}`, e.specifier);
      else {
        const problem = modeProblem(rule.pkg[r.name], e);
        if (problem) add('web-package-mode', e.line, `${key}/ -> ${r.name}: ${problem}`, e.specifier);
      }
    } else if (r.kind === 'file') {
      if (r.path.startsWith('packages/')) {
        add('cross-package-relative', e.line, 'web code must import packages by name, not by relative path', e.specifier);
      } else if (!r.path.startsWith('apps/web/src/')) {
        add('outside-src', e.line, 'relative import leaves apps/web/src', e.specifier);
      } else {
        const targetKey = webKeyOf(r.path.slice('apps/web/src/'.length));
        if (targetKey === 'draw') add('ambiguous-import', e.line, 'import draw/model or draw/render, not draw', e.specifier);
        else if (targetKey === null) add('unknown-folder', e.line, 'import target is outside the folder table', e.specifier);
        else if (targetKey !== key && !rule.web.includes(targetKey)) {
          add('web-edge', e.line, `${key}/ may not import ${targetKey}/`, e.specifier);
        }
      }
    } else if (r.kind === 'escape') {
      add('outside-src', e.line, 'relative import leaves apps/web/src', e.specifier);
    } else if (!(WEB_BARE_ALLOWED[key] ?? []).includes(r.name)) {
      add('external-import', e.line, `${key}/ may not import external module ${r.name}`, e.specifier);
    }
  }
  return out;
}

/**
 * @param {readonly { path: string; text: string }[]} sources repo-relative POSIX paths
 * @param {{ aliases?: readonly { prefix: string; target: string }[] }} [options]
 */
export function checkSources(sources, options = {}) {
  const violations = [];
  for (const s of sources) violations.push(...evaluateFile(s.path.split(path.sep).join('/'), s.text, options));
  return violations.sort((x, y) => (x.file === y.file ? x.line - y.line : x.file < y.file ? -1 : 1));
}

// ---------------------------------------------------------------------------------------------
// Repository walk

const SOURCE_EXT = /\.(?:[cm]?ts|tsx)$/;

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist') continue;
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (SOURCE_EXT.test(name)) out.push(full);
  }
}

export function aliasesFromTsconfig(root, tsconfigRel = 'apps/web/tsconfig.json') {
  try {
    const file = path.join(root, tsconfigRel);
    const read = ts.readConfigFile(file, ts.sys.readFile);
    const co = read.config?.compilerOptions ?? {};
    const baseDir = path.posix.join(path.posix.dirname(tsconfigRel), co.baseUrl ?? '.');
    const aliases = [];
    for (const [key, targets] of Object.entries(co.paths ?? {})) {
      if (key.startsWith('@vj/') || !key.endsWith('*') || !Array.isArray(targets) || targets.length === 0) continue;
      aliases.push({ prefix: key.slice(0, -1), target: path.posix.join(baseDir, String(targets[0]).replace(/\*$/, '')) });
    }
    return aliases;
  } catch {
    return [];
  }
}

export function collectRepoSources(root) {
  const files = [];
  const packagesDir = path.join(root, 'packages');
  if (existsSync(packagesDir)) {
    for (const d of readdirSync(packagesDir)) {
      const src = path.join(packagesDir, d, 'src');
      if (existsSync(src)) walk(src, files);
    }
  }
  const webSrc = path.join(root, 'apps/web/src');
  if (existsSync(webSrc)) walk(webSrc, files);
  return files.map((f) => ({
    path: path.relative(root, f).split(path.sep).join('/'),
    text: readFileSync(f, 'utf8'),
  }));
}

export const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function checkRepo(root = DEFAULT_ROOT) {
  const sources = collectRepoSources(root);
  const violations = checkSources(sources, { aliases: aliasesFromTsconfig(root) });
  return { root, filesChecked: sources.length, files: sources.map((s) => s.path), violations };
}

export function formatViolation(v) {
  return `${v.file}:${v.line} [${v.rule}] ${v.detail}${v.specifier ? ` (${v.specifier})` : ''}`;
}

function main(argv) {
  const json = argv.includes('--json');
  const positional = argv.filter((a) => !a.startsWith('--'));
  const result = checkRepo(positional[0] ? path.resolve(positional[0]) : DEFAULT_ROOT);
  if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  else {
    for (const v of result.violations) process.stdout.write(`${formatViolation(v)}\n`);
    process.stdout.write(`${result.filesChecked} files checked, ${result.violations.length} violation(s)\n`);
  }
  process.exitCode = result.filesChecked === 0 || result.violations.length > 0 ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
