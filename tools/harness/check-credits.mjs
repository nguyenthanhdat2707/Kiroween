#!/usr/bin/env node
// Credit check (R6.7; design.md "Reused ideas: re-implemented, credited").
// Every function named in CREDITED_FUNCTIONS (packages/vj-dsp/src/credits.ts) must carry
//   // credit: <repo> (<licence>) <path>, re-implemented, credited
// either in the comment block directly above its declaration or in the first three
// indented lines of its body.
//
// Usage: node tools/harness/check-credits.mjs [--credits <file>] [--src <dir>]...
//   --credits defaults to packages/vj-dsp/src/credits.ts
//   --src     defaults to packages/*/src and apps/web/src (*.ts, not *.d.ts)
// Exit 0 = all credited, 1 = findings, 2 = usage or I/O error.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const DEFAULT_CREDITS_FILE = 'packages/vj-dsp/src/credits.ts';
export const CREDIT_FORMAT = /\/\/\s*credit:\s*\S.*\([^)\s][^)]*\)\s+\S.*,\s*re-implemented,\s*credited\s*$/;
const CREDIT_MARK = /\/\/\s*credit:/;

/** Extract the names listed in the CREDITED_FUNCTIONS array literal. */
export function parseCreditedFunctions(text) {
  const m = /CREDITED_FUNCTIONS[^=]*=[^[]*\[([\s\S]*?)\]/.exec(text);
  if (!m) return [];
  return [...m[1].matchAll(/'([A-Za-z_$][\w$]*)'|"([A-Za-z_$][\w$]*)"/g)].map((x) => x[1] ?? x[2]);
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Zero-based line indexes where `name` is declared as a function or const. */
export function findDeclarations(source, name) {
  const re = new RegExp(`^\\s*(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:function\\s*\\*?\\s+${escapeRegExp(name)}\\b|const\\s+${escapeRegExp(name)}\\s*[=:])`);
  const out = [];
  source.split(/\r?\n/).forEach((line, i) => {
    if (re.test(line)) out.push(i);
  });
  return out;
}

function creditLinesFor(lines, declIndex) {
  const found = [];
  // Contiguous comment block directly above the declaration (no blank line, no code).
  for (let j = declIndex - 1; j >= 0; j -= 1) {
    const t = lines[j].trim();
    if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) {
      if (CREDIT_MARK.test(t)) found.push(t);
    } else {
      break;
    }
  }
  // Trailing comment on the declaration line, then the first three indented body lines.
  if (CREDIT_MARK.test(lines[declIndex])) found.push(lines[declIndex].slice(lines[declIndex].search(CREDIT_MARK)).trim());
  for (let k = declIndex + 1; k <= declIndex + 3 && k < lines.length; k += 1) {
    if (!/^\s+\S/.test(lines[k])) break;
    if (CREDIT_MARK.test(lines[k])) found.push(lines[k].trim());
  }
  return found;
}

/**
 * @param {{ creditedFunctions: readonly string[], sources: Map<string, string> | Record<string, string> }} input
 * @returns {{ ok: boolean, findings: { kind: 'missing-declaration' | 'missing-credit' | 'malformed-credit', name: string, file?: string, line?: number, message: string }[] }}
 */
export function checkCredits({ creditedFunctions, sources }) {
  const entries = sources instanceof Map ? [...sources] : Object.entries(sources);
  const findings = [];
  if (creditedFunctions.length === 0) {
    findings.push({ kind: 'missing-declaration', name: '(none)', message: 'CREDITED_FUNCTIONS is empty or could not be parsed' });
  }
  for (const name of creditedFunctions) {
    let declared = 0;
    for (const [file, text] of entries) {
      const lines = text.split(/\r?\n/);
      for (const idx of findDeclarations(text, name)) {
        declared += 1;
        const credits = creditLinesFor(lines, idx);
        if (credits.length === 0) {
          findings.push({ kind: 'missing-credit', name, file, line: idx + 1, message: `${name} has no "// credit:" comment (${file}:${idx + 1})` });
        } else if (!credits.some((c) => CREDIT_FORMAT.test(c))) {
          findings.push({ kind: 'malformed-credit', name, file, line: idx + 1, message: `${name} credit does not match "// credit: <repo> (<licence>) <path>, re-implemented, credited" (${file}:${idx + 1}): ${credits[0]}` });
        }
      }
    }
    if (declared === 0) {
      findings.push({ kind: 'missing-declaration', name, message: `${name} is credited but no declaration was found` });
    }
  }
  return { ok: findings.length === 0, findings };
}

function walkTs(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkTs(full, out);
    else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

/** Default source roots: packages/<name>/src and apps/web/src under `cwd`. */
export function defaultSourceDirs(cwd) {
  const dirs = [];
  const pkgs = join(cwd, 'packages');
  if (existsSync(pkgs)) {
    for (const e of readdirSync(pkgs, { withFileTypes: true })) {
      if (e.isDirectory() && existsSync(join(pkgs, e.name, 'src'))) dirs.push(join(pkgs, e.name, 'src'));
    }
  }
  if (existsSync(join(cwd, 'apps/web/src'))) dirs.push(join(cwd, 'apps/web/src'));
  return dirs;
}

export function main(argv, io = { out: console.log, err: console.error }) {
  let credits = DEFAULT_CREDITS_FILE;
  const srcDirs = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--credits' || a === '--src') {
      const v = argv[i + 1];
      if (v === undefined) {
        io.err(`${a} needs a value`);
        return 2;
      }
      if (a === '--credits') credits = v;
      else srcDirs.push(v);
      i += 1;
    } else {
      io.err(`unknown argument ${a}`);
      return 2;
    }
  }
  const creditsAbs = resolve(credits);
  if (!existsSync(creditsAbs)) {
    io.err(`credits file not found: ${credits}`);
    return 2;
  }
  const dirs = srcDirs.length > 0 ? srcDirs.map((d) => resolve(d)) : defaultSourceDirs(process.cwd());
  for (const d of dirs) {
    if (!existsSync(d)) {
      io.err(`source directory not found: ${d}`);
      return 2;
    }
  }
  const sources = new Map();
  for (const d of dirs) {
    for (const f of walkTs(d)) sources.set(relative(process.cwd(), f).split(sep).join('/'), readFileSync(f, 'utf8'));
  }
  const creditedFunctions = parseCreditedFunctions(readFileSync(creditsAbs, 'utf8'));
  const result = checkCredits({ creditedFunctions, sources });
  for (const f of result.findings) io.err(`FAIL ${f.kind} ${f.message}`);
  if (result.ok) io.out(`OK ${creditedFunctions.length} credited functions carry a credit comment`);
  return result.ok ? 0 : 1;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) process.exitCode = main(process.argv.slice(2));
