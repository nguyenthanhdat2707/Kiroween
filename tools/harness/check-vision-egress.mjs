#!/usr/bin/env node
// Static egress check for the vendored vision runtime (R16.2, R16.5; ADR-013).
// Fails when the emitted vendor output contains the MediaPipe usage-logger host
// (odml.pa.googleapis.com) or any other off-origin absolute URL.
//
// Usage: node tools/harness/check-vision-egress.mjs [--allow <url-prefix>]... [dir ...]
//   dir defaults to apps/web/dist/vendor. Exit 0 = clean, 1 = findings, 2 = usage or I/O error.
// This is a best-effort static scan: it cannot see URLs assembled at run time.
// The browser egress suite (task 19.2) covers actual requests.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FORBIDDEN_HOSTS = Object.freeze(['odml.pa.googleapis.com']);
export const DEFAULT_SCAN_DIRS = Object.freeze(['apps/web/dist/vendor']);

// Absolute URLs with a network scheme. Bytes outside printable ASCII end a match so
// binary assets (wasm, .task) do not produce long junk matches.
// eslint-disable-next-line no-control-regex
const URL_PATTERN = /\b(?:https?|wss?|ftp):\/\/[^\s"'`<>()\\^{}|\x00-\x1f\x7f-\xff]+/gi;

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAllowed(url, allow) {
  return allow.some((a) => url === a || url.startsWith(a));
}

/**
 * Scan one text for forbidden hosts and off-origin URLs.
 * A forbidden host is always a finding, even if an allow entry would match it.
 * @param {string} text
 * @param {{ file?: string, allow?: readonly string[] }} [opts]
 * @returns {{ file: string, line: number, offset: number, kind: 'forbidden-host' | 'off-origin-url', match: string }[]}
 */
export function scanText(text, { file = '<text>', allow = [] } = {}) {
  const findings = [];
  const lineAt = (offset) => {
    let line = 1;
    for (let i = 0; i < offset; i += 1) {
      if (text.charCodeAt(i) === 10) line += 1;
    }
    return line;
  };

  for (const host of FORBIDDEN_HOSTS) {
    const re = new RegExp(escapeRegExp(host), 'gi');
    for (const m of text.matchAll(re)) {
      findings.push({ file, line: lineAt(m.index), offset: m.index, kind: 'forbidden-host', match: m[0] });
    }
  }

  for (const m of text.matchAll(URL_PATTERN)) {
    const url = m[0].replace(/[.,;:!?]+$/, '');
    const lower = url.toLowerCase();
    if (FORBIDDEN_HOSTS.some((h) => lower.includes(h))) continue; // already reported above
    if (isAllowed(url, allow)) continue;
    findings.push({ file, line: lineAt(m.index), offset: m.index, kind: 'off-origin-url', match: url });
  }

  return findings.sort((a, b) => a.offset - b.offset);
}

function walkFiles(dir) {
  const out = [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/**
 * Scan every file under `dir` (read as latin1 so binary assets are scanned too).
 * An empty or missing tree is a failure, so a wrong path cannot pass.
 * @param {string} dir
 * @param {{ allow?: readonly string[] }} [opts]
 */
export function scanDirectory(dir, { allow = [] } = {}) {
  if (!existsSync(dir)) throw new Error(`directory not found: ${dir}`);
  const files = walkFiles(dir);
  const findings = [];
  for (const full of files) {
    const rel = relative(dir, full).split(sep).join('/');
    const text = readFileSync(full).toString('latin1');
    findings.push(...scanText(text, { file: rel, allow }));
  }
  const errors = files.length === 0 ? [`no files found under ${dir}`] : [];
  return { ok: findings.length === 0 && errors.length === 0, scanned: files.length, findings, errors };
}

export function main(argv, io = { out: console.log, err: console.error }) {
  const allow = [];
  const dirs = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--allow') {
      const v = argv[i + 1];
      if (v === undefined) {
        io.err('--allow needs a value');
        return 2;
      }
      allow.push(v);
      i += 1;
    } else if (a.startsWith('--')) {
      io.err(`unknown option ${a}`);
      return 2;
    } else {
      dirs.push(a);
    }
  }
  const targets = dirs.length > 0 ? dirs : [...DEFAULT_SCAN_DIRS];

  let failed = false;
  for (const dir of targets) {
    let result;
    try {
      result = scanDirectory(resolve(dir), { allow });
    } catch (e) {
      io.err(e instanceof Error ? e.message : String(e));
      return 2;
    }
    for (const err of result.errors) {
      io.err(`FAIL ${err}`);
      failed = true;
    }
    for (const f of result.findings) {
      io.err(`FAIL ${f.kind} ${f.file}:${f.line} ${f.match}`);
      failed = true;
    }
    if (result.ok) io.out(`OK ${dir}: ${result.scanned} files, no off-origin URL`);
  }
  return failed ? 1 : 0;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) process.exitCode = main(process.argv.slice(2));
