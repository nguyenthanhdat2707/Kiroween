// Task 7.3: vendor output hash check against the frozen SHA256SUMS manifest.
// Validates: R16.2 (the vendored runtime is the reviewed, patched one: any changed,
//            added or missing file is caught),
//            R16.5 (the check runs on emitted output and fails the build).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_IGNORE, main, parseManifest, readTree, sha256Hex, verifyHashes } from '../check-vendor-hashes.mjs';

const SCRIPT = fileURLToPath(new URL('../check-vendor-hashes.mjs', import.meta.url));
const FC = { numRuns: 100, seed: 20261129 };
const tmpDirs = [];

const bytes = (s) => Buffer.from(s, 'utf8');

function manifestFor(files) {
  return [...files].map(([p, b]) => `${sha256Hex(b)}  ${p}`).join('\n') + '\n';
}

function makeDir(files) {
  const root = mkdtempSync(join(tmpdir(), 'vj-hash-'));
  tmpDirs.push(root);
  for (const [rel, content] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}

function runCli(args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

afterEach(() => {
  while (tmpDirs.length > 0) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

describe('sha256Hex', () => {
  it('matches the published SHA-256 test vectors', () => {
    expect(sha256Hex(bytes(''))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex(bytes('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('parseManifest (R16.2)', () => {
  const H1 = 'a'.repeat(64);
  const H2 = 'B'.repeat(64);

  it('parses sha256sum lines, text and binary markers, ./ prefixes, comments and blank lines', () => {
    const { entries, errors } = parseManifest(`# frozen 2026-11-30\n\n${H1}  vision_bundle.mjs\n${H2} *wasm/a.wasm\n${H1}  ./model/face.task\n`);
    expect(errors).toEqual([]);
    expect([...entries.keys()]).toEqual(['vision_bundle.mjs', 'wasm/a.wasm', 'model/face.task']);
    expect(entries.get('wasm/a.wasm')).toBe('b'.repeat(64));
  });

  it('reports a malformed line with its line number', () => {
    const { errors } = parseManifest(`${H1}  ok.js\nnot-a-hash  bad.js\n`);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ kind: 'manifest-syntax', line: 2 });
  });

  it('rejects a 63-character hash', () => {
    const { errors } = parseManifest(`${'a'.repeat(63)}  short.js\n`);
    expect(errors.map((e) => e.kind)).toEqual(['manifest-syntax']);
  });

  it('reports a path listed twice', () => {
    const { entries, errors } = parseManifest(`${H1}  a.js\n${H2}  a.js\n`);
    expect(errors.map((e) => e.kind)).toEqual(['manifest-duplicate']);
    expect(entries.get('a.js')).toBe(H1);
  });
});

describe('verifyHashes (R16.2)', () => {
  const files = () =>
    new Map([
      ['vision_bundle.mjs', bytes('export const patched = true;')],
      ['wasm/vision_wasm_internal.wasm', Buffer.from([0, 97, 115, 109, 1, 0, 0, 0])],
      ['model/face_landmarker.task', Buffer.from([1, 2, 3, 4, 5])],
    ]);

  it('passes when every file matches and none is extra', () => {
    const f = files();
    const r = verifyHashes({ files: f, manifestText: manifestFor(f) });
    expect(r.ok).toBe(true);
    expect(r.checked).toBe(3);
    expect(r.errors).toEqual([]);
  });

  it('negative control: one changed byte is a mismatch that names the path and both hashes', () => {
    const f = files();
    const manifestText = manifestFor(f);
    const tampered = Buffer.from(f.get('wasm/vision_wasm_internal.wasm'));
    tampered[3] ^= 0x01;
    f.set('wasm/vision_wasm_internal.wasm', tampered);
    const r = verifyHashes({ files: f, manifestText });
    expect(r.ok).toBe(false);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({
      kind: 'mismatch',
      path: 'wasm/vision_wasm_internal.wasm',
      actual: sha256Hex(tampered),
    });
    expect(r.errors[0].expected).not.toBe(r.errors[0].actual);
  });

  it('the unpatched upstream bundle is rejected (patched content hashes differ)', () => {
    const patched = bytes('/* VJ-PATCH */ flush() { this.queue = []; }');
    const upstream = bytes('setInterval(() => flush(), 60000); fetch("https://odml.pa.googleapis.com/v1/log")');
    const manifestText = manifestFor(new Map([['vision_bundle.mjs', patched]]));
    const r = verifyHashes({ files: new Map([['vision_bundle.mjs', upstream]]), manifestText });
    expect(r.errors.map((e) => e.kind)).toEqual(['mismatch']);
  });

  it('flags a file that is not in the manifest as unexpected-file', () => {
    const f = files();
    const manifestText = manifestFor(f);
    f.set('extra/analytics.js', bytes('track()'));
    const r = verifyHashes({ files: f, manifestText });
    expect(r.ok).toBe(false);
    expect(r.errors.map((e) => `${e.kind}:${e.path}`)).toEqual(['unexpected-file:extra/analytics.js']);
  });

  it('flags a listed file that is absent as missing-file', () => {
    const f = files();
    const manifestText = manifestFor(f);
    f.delete('model/face_landmarker.task');
    const r = verifyHashes({ files: f, manifestText });
    expect(r.errors.map((e) => `${e.kind}:${e.path}`)).toEqual(['missing-file:model/face_landmarker.task']);
  });

  it('ignores SHA256SUMS and PROVENANCE.md at any depth but nothing else', () => {
    expect(DEFAULT_IGNORE).toEqual(expect.arrayContaining(['SHA256SUMS', 'PROVENANCE.md']));
    const f = files();
    const manifestText = manifestFor(f);
    f.set('SHA256SUMS', bytes(manifestText));
    f.set('mediapipe/PROVENANCE.md', bytes('docs'));
    expect(verifyHashes({ files: f, manifestText }).ok).toBe(true);
    f.set('README.md', bytes('not ignored'));
    expect(verifyHashes({ files: f, manifestText }).errors.map((e) => e.path)).toEqual(['README.md']);
  });

  it('an empty manifest fails even for an empty tree', () => {
    const r = verifyHashes({ files: new Map(), manifestText: '# nothing\n' });
    expect(r.ok).toBe(false);
    expect(r.errors.map((e) => e.kind)).toContain('manifest-empty');
  });

  it('a malformed manifest fails the check', () => {
    const f = files();
    const r = verifyHashes({ files: f, manifestText: `${manifestFor(f)}garbage line\n` });
    expect(r.ok).toBe(false);
    expect(r.errors.map((e) => e.kind)).toContain('manifest-syntax');
  });

  // Feature: vocal-joystick, Property ?-vendor-hash: a manifest built from the bytes verifies; any single bit flip fails
  it('property: a manifest of the files passes and flipping any one bit fails (R16.2)', () => {
    fc.assert(
      fc.property(
        fc.uint8Array({ minLength: 1, maxLength: 256 }),
        fc.nat(),
        fc.integer({ min: 0, max: 7 }),
        (content, posSeed, bit) => {
          const original = Buffer.from(content);
          const manifestText = manifestFor(new Map([['f.bin', original]]));
          const ok = verifyHashes({ files: new Map([['f.bin', original]]), manifestText }).ok;
          const flipped = Buffer.from(content);
          flipped[posSeed % flipped.length] ^= 1 << bit;
          const bad = verifyHashes({ files: new Map([['f.bin', flipped]]), manifestText });
          return ok && !bad.ok && bad.errors.length === 1 && bad.errors[0].kind === 'mismatch';
        },
      ),
      FC,
    );
  });
});

describe('readTree', () => {
  it('returns posix relative paths for nested files', () => {
    const root = makeDir({ 'a.js': 'a', 'wasm/b.wasm': 'b', 'x/y/z.txt': 'z' });
    const tree = readTree(root);
    expect([...tree.keys()].sort()).toEqual(['a.js', 'wasm/b.wasm', 'x/y/z.txt']);
    expect(tree.get('x/y/z.txt').toString()).toBe('z');
  });
});

describe('CLI exit codes (R16.5: the build step fails on a bad hash)', () => {
  const content = { 'vision_bundle.mjs': 'patched', 'wasm/v.wasm': 'wasm-bytes' };

  function setup(extra = {}) {
    const root = makeDir({ ...content, ...extra });
    const manifestDir = makeDir({
      SHA256SUMS: manifestFor(new Map(Object.entries(content).map(([p, c]) => [p, bytes(c)]))),
    });
    return { root, manifest: join(manifestDir, 'SHA256SUMS') };
  }

  it('exits 0 when output matches the manifest', () => {
    const { root, manifest } = setup();
    const r = runCli(['--root', root, '--manifest', manifest]);
    expect(r.code).toBe(0);
    expect(r.stdout).toMatch(/OK/);
  });

  it('exits 1 and names the path when a file changed', () => {
    const { root, manifest } = setup();
    writeFileSync(join(root, 'vision_bundle.mjs'), 'tampered');
    const r = runCli(['--root', root, '--manifest', manifest]);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/hash mismatch: vision_bundle\.mjs/);
  });

  it('exits 1 when an unlisted file appears', () => {
    const { root, manifest } = setup({ 'extra.js': 'x' });
    const r = runCli(['--root', root, '--manifest', manifest]);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/unexpected file not in manifest: extra\.js/);
  });

  it('exits 2 for a missing root, a missing manifest, or bad arguments', () => {
    const { root, manifest } = setup();
    const gone = join(tmpdir(), 'vj-hash-does-not-exist-20261129');
    expect(runCli(['--root', gone, '--manifest', manifest]).code).toBe(2);
    expect(runCli(['--root', root, '--manifest', gone]).code).toBe(2);
    expect(runCli(['--bogus']).code).toBe(2);
    expect(runCli(['--root']).code).toBe(2);
  });

  it('main() returns the same codes without spawning a process', () => {
    const { root, manifest } = setup();
    const sink = { out: () => {}, err: () => {} };
    expect(main(['--root', root, '--manifest', manifest], sink)).toBe(0);
    writeFileSync(join(root, 'wasm/v.wasm'), 'changed');
    expect(main(['--root', root, '--manifest', manifest], sink)).toBe(1);
  });
});
