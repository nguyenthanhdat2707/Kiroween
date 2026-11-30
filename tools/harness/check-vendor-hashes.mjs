#!/usr/bin/env node
// Vendor output hash check (R16.2, R16.5; ADR-013).
// Compares emitted vendor files with a frozen SHA256SUMS manifest. Fails on a changed
// file, a file the manifest does not list, or a listed file that is missing.
//
// Manifest format (sha256sum): "<64 hex>  <path relative to --root>", one per line,
// '#' comments and blank lines allowed.
// Usage: node tools/harness/check-vendor-hashes.mjs [--root <dir>] [--manifest <file>]
//   --root     defaults to apps/web/dist/vendor
//   --manifest defaults to apps/web/public/vendor/SHA256SUMS
// Exit 0 = match, 1 = mismatch, 2 = usage or I/O error.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

// Documentation files that travel with the vendor folder but are not runtime assets.
export const DEFAULT_IGNORE = Object.freeze(['SHA256SUMS', 'PROVENANCE.md']);
export const DEFAULT_ROOT = 'apps/web/dist/vendor';
export const DEFAULT_MANIFEST = 'apps/web/public/vendor/SHA256SUMS';

export function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function normalizePath(p) {
  return p.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
}

/**
 * @param {string} text
 * @returns {{ entries: Map<string, string>, errors: { kind: string, line: number, message: string }[] }}
 */
export function parseManifest(text) {
  const entries = new Map();
  const errors = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const m = /^([0-9a-fA-F]{64})\s+\*?(.+)$/.exec(line);
    if (!m) {
      errors.push({ kind: 'manifest-syntax', line: i + 1, message: `manifest line ${i + 1} is not "<sha256>  <path>": ${raw}` });
      return;
    }
    const path = normalizePath(m[2]);
    if (entries.has(path)) {
      errors.push({ kind: 'manifest-duplicate', line: i + 1, message: `manifest line ${i + 1} repeats ${path}` });
      return;
    }
    entries.set(path, m[1].toLowerCase());
  });
  return { entries, errors };
}

function isIgnored(path, ignore) {
  const base = path.slice(path.lastIndexOf('/') + 1);
  return ignore.includes(path) || ignore.includes(base);
}

/**
 * @param {{ files: Map<string, Uint8Array>, manifestText: string, ignore?: readonly string[] }} input
 * @returns {{ ok: boolean, checked: number, errors: { kind: string, path?: string, expected?: string, actual?: string, message: string }[] }}
 */
export function verifyHashes({ files, manifestText, ignore = DEFAULT_IGNORE }) {
  const { entries, errors: parseErrors } = parseManifest(manifestText);
  const errors = [...parseErrors];
  if (entries.size === 0 && parseErrors.length === 0) {
    errors.push({ kind: 'manifest-empty', message: 'manifest lists no files' });
  }

  const present = new Map();
  for (const [p, bytes] of files) {
    const norm = normalizePath(p);
    if (!isIgnored(norm, ignore)) present.set(norm, bytes);
  }

  let checked = 0;
  for (const [path, expected] of entries) {
    const bytes = present.get(path);
    if (bytes === undefined) {
      errors.push({ kind: 'missing-file', path, expected, message: `missing file: ${path} (manifest ${expected})` });
      continue;
    }
    checked += 1;
    const actual = sha256Hex(bytes);
    if (actual !== expected) {
      errors.push({ kind: 'mismatch', path, expected, actual, message: `hash mismatch: ${path} expected ${expected} actual ${actual}` });
    }
  }
  for (const path of present.keys()) {
    if (!entries.has(path)) {
      errors.push({ kind: 'unexpected-file', path, actual: sha256Hex(present.get(path)), message: `unexpected file not in manifest: ${path}` });
    }
  }
  return { ok: errors.length === 0, checked, errors };
}

/** Read every file under `root` into a Map keyed by posix relative path. */
export function readTree(root) {
  const out = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.set(relative(root, full).split(sep).join('/'), readFileSync(full));
    }
  };
  walk(root);
  return out;
}

export function main(argv, io = { out: console.log, err: console.error }) {
  let root = DEFAULT_ROOT;
  let manifest = DEFAULT_MANIFEST;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root' || a === '--manifest') {
      const v = argv[i + 1];
      if (v === undefined) {
        io.err(`${a} needs a value`);
        return 2;
      }
      if (a === '--root') root = v;
      else manifest = v;
      i += 1;
    } else {
      io.err(`unknown argument ${a}`);
      return 2;
    }
  }
  const rootAbs = resolve(root);
  const manifestAbs = resolve(manifest);
  if (!existsSync(rootAbs)) {
    io.err(`vendor root not found: ${root}`);
    return 2;
  }
  if (!existsSync(manifestAbs)) {
    io.err(`manifest not found: ${manifest}`);
    return 2;
  }
  const result = verifyHashes({ files: readTree(rootAbs), manifestText: readFileSync(manifestAbs, 'utf8') });
  for (const e of result.errors) io.err(`FAIL ${e.message}`);
  if (result.ok) io.out(`OK ${root}: ${result.checked} files match ${manifest}`);
  return result.ok ? 0 : 1;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) process.exitCode = main(process.argv.slice(2));
