// Task 7.3: static egress check for the vendored vision runtime.
// Validates: R16.2 (no vendor-logger or off-origin network target in vendor output),
//            R16.5 (the check runs on emitted output and fails the build).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';
import { FORBIDDEN_HOSTS, main, scanDirectory, scanText } from '../check-vision-egress.mjs';

const SCRIPT = fileURLToPath(new URL('../check-vision-egress.mjs', import.meta.url));
const FC = { numRuns: 100, seed: 20261129 };
const tmpDirs = [];

function makeTree(files) {
  const root = mkdtempSync(join(tmpdir(), 'vj-egress-'));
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

describe('scanText (R16.2)', () => {
  it('flags the MediaPipe usage-logger host as forbidden-host', () => {
    const text = 'fetch("https://odml.pa.googleapis.com/v1/log", { method: "POST" })';
    const findings = scanText(text, { file: 'vision_bundle.mjs' });
    expect(findings.some((f) => f.kind === 'forbidden-host' && f.file === 'vision_bundle.mjs')).toBe(true);
  });

  it('flags the forbidden host without a scheme and in any letter case', () => {
    const findings = scanText('const h = "ODML.PA.GoogleAPIs.com";');
    expect(findings.map((f) => f.kind)).toEqual(['forbidden-host']);
  });

  it('reports a forbidden-host URL once, not also as a generic off-origin URL', () => {
    const findings = scanText('x = "https://odml.pa.googleapis.com/v1/log";');
    expect(findings).toHaveLength(1);
    expect(findings[0].kind).toBe('forbidden-host');
  });

  it('keeps the forbidden host listed in FORBIDDEN_HOSTS', () => {
    expect(FORBIDDEN_HOSTS).toContain('odml.pa.googleapis.com');
  });

  it.each([
    ['https', 'https://example.com/collect'],
    ['http', 'http://example.com/collect'],
    ['wss', 'wss://example.com/socket'],
    ['storage host', 'https://storage.googleapis.com/mediapipe-models/face_landmarker.task'],
  ])('flags an off-origin %s URL', (_name, url) => {
    const findings = scanText(`const u = "${url}";`);
    expect(findings).toHaveLength(1);
    expect(findings[0].kind).toBe('off-origin-url');
    expect(findings[0].match).toBe(url);
  });

  it('negative control: same-origin, relative, blob and data references are clean', () => {
    const text = [
      'const wasm = "./vendor/mediapipe/wasm/vision_wasm_internal.wasm";',
      'const model = "/vendor/mediapipe/face_landmarker.task";',
      'const worker = new Worker(URL.createObjectURL(new Blob(["x"])));',
      'const img = "data:image/png;base64,AAAA";',
      'const b = "blob:https-not-a-url";',
    ].join('\n');
    expect(scanText(text)).toEqual([]);
  });

  it('reports the 1-based line number of each finding', () => {
    const text = 'a\nb\nconst u = "https://example.com/x";\nc';
    const [f] = scanText(text, { file: 'a.js' });
    expect(f.line).toBe(3);
    expect(f.file).toBe('a.js');
  });

  it('an allow entry silences a matching URL (explicit, per-prefix)', () => {
    const text = 'xmlns = "http://www.w3.org/2000/svg"';
    expect(scanText(text)).toHaveLength(1);
    expect(scanText(text, { allow: ['http://www.w3.org/2000/svg'] })).toEqual([]);
    expect(scanText(text, { allow: ['http://www.w3.org/'] })).toEqual([]);
  });

  it('an allow entry never silences the forbidden host', () => {
    const text = 'u = "https://odml.pa.googleapis.com/v1/log"';
    const findings = scanText(text, { allow: ['https://odml.pa.googleapis.com/'] });
    expect(findings.map((f) => f.kind)).toEqual(['forbidden-host']);
  });

  it('strips trailing sentence punctuation from the reported URL', () => {
    const [f] = scanText('see https://example.com/docs.');
    expect(f.match).toBe('https://example.com/docs');
  });

  // Feature: vocal-joystick, Property ?-egress-scan: any absolute http(s) URL is found; text without one is clean
  it('property: every generated absolute URL is flagged and URL-free text is not (R16.2)', () => {
    const label = fc
      .array(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')), { minLength: 1, maxLength: 20 })
      .map((a) => a.join(''));
    fc.assert(
      fc.property(label, fc.constantFrom('http', 'https', 'wss'), (host, scheme) => {
        const url = `${scheme}://${host}.example/path`;
        const findings = scanText(`var x = "${url}";`);
        return findings.length === 1 && findings[0].kind === 'off-origin-url' && findings[0].match === url;
      }),
      FC,
    );
    fc.assert(
      fc.property(
        fc.string({ maxLength: 200 }).filter((s) => !s.includes('://') && !/odml/i.test(s)),
        (s) => scanText(s).length === 0,
      ),
      FC,
    );
  });
});

describe('scanDirectory (R16.2, R16.5)', () => {
  it('passes a clean vendor tree and counts the files scanned', () => {
    const root = makeTree({
      'mediapipe/vision_bundle.mjs': 'export const x = "./wasm/vision_wasm_internal.wasm";',
      'mediapipe/wasm/loader.js': 'console.log("local only");',
    });
    const r = scanDirectory(root);
    expect(r.ok).toBe(true);
    expect(r.scanned).toBe(2);
    expect(r.findings).toEqual([]);
  });

  it('fails on the usage-logger host in a nested file and names the relative path', () => {
    const root = makeTree({
      'mediapipe/clean.js': 'ok',
      'mediapipe/deep/er/vision_bundle.mjs': 'const f = "https://odml.pa.googleapis.com/v1/log";',
    });
    const r = scanDirectory(root);
    expect(r.ok).toBe(false);
    expect(r.findings.map((f) => `${f.kind}:${f.file}`)).toEqual(['forbidden-host:mediapipe/deep/er/vision_bundle.mjs']);
  });

  it('negative control: adding an off-origin URL to a clean tree flips the result', () => {
    const files = { 'a.js': 'const a = 1;' };
    expect(scanDirectory(makeTree(files)).ok).toBe(true);
    expect(scanDirectory(makeTree({ ...files, 'b.js': 'fetch("https://example.org/t")' })).ok).toBe(false);
  });

  it('scans binary assets (a URL embedded in a wasm blob is found)', () => {
    const bytes = Buffer.concat([
      Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0xff, 0xfe]),
      Buffer.from('https://example.net/ping', 'latin1'),
      Buffer.from([0x00, 0x01]),
    ]);
    const root = makeTree({ 'wasm/vision.wasm': bytes });
    const r = scanDirectory(root);
    expect(r.ok).toBe(false);
    expect(r.findings[0]).toMatchObject({ kind: 'off-origin-url', file: 'wasm/vision.wasm', match: 'https://example.net/ping' });
  });

  it('fails on an empty tree so a wrong path cannot pass vacuously', () => {
    const root = makeTree({});
    const r = scanDirectory(root);
    expect(r.ok).toBe(false);
    expect(r.scanned).toBe(0);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it('throws for a directory that does not exist', () => {
    expect(() => scanDirectory(join(tmpdir(), 'vj-egress-does-not-exist-20261129'))).toThrow(/not found/);
  });

  it('passes allowed URLs through the allow list', () => {
    const root = makeTree({ 'a.js': 'ns = "http://www.w3.org/2000/svg"' });
    expect(scanDirectory(root).ok).toBe(false);
    expect(scanDirectory(root, { allow: ['http://www.w3.org/2000/svg'] }).ok).toBe(true);
  });
});

describe('CLI exit codes (R16.5: the build step fails on findings)', () => {
  it('exits 0 on a clean directory', () => {
    const root = makeTree({ 'a.js': 'const a = "./local.wasm";' });
    const r = runCli([root]);
    expect(r.code).toBe(0);
    expect(r.stdout).toMatch(/OK/);
  });

  it('exits 1 and prints the finding for the usage-logger host', () => {
    const root = makeTree({ 'vision_bundle.mjs': 'const u = "https://odml.pa.googleapis.com/v1/log";' });
    const r = runCli([root]);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/forbidden-host vision_bundle\.mjs:1/);
  });

  it('exits 1 for any off-origin URL, and 0 again when that URL prefix is allowed', () => {
    const root = makeTree({ 'a.js': 'x = "https://cdn.example.com/lib.js"' });
    expect(runCli([root]).code).toBe(1);
    expect(runCli(['--allow', 'https://cdn.example.com/', root]).code).toBe(0);
  });

  it('exits 1 on an empty directory', () => {
    expect(runCli([makeTree({})]).code).toBe(1);
  });

  it('exits 2 for a missing directory and for unknown options', () => {
    expect(runCli([join(tmpdir(), 'vj-egress-does-not-exist-20261129')]).code).toBe(2);
    expect(runCli(['--bogus']).code).toBe(2);
    expect(runCli(['--allow']).code).toBe(2);
  });

  it('main() returns the same codes without spawning a process', () => {
    const root = makeTree({ 'a.js': 'x = "https://example.com/"' });
    const sink = { out: () => {}, err: () => {} };
    expect(main([root], sink)).toBe(1);
    expect(main(['--bogus'], sink)).toBe(2);
  });
});
