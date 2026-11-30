// Task 7.3: credit-comment check for re-implemented third-party ideas.
// Validates: R6.7 (each credited function carries a "// credit:" comment naming repo,
//            licence and path), R16.5 (the check is part of the Day-1 build and fails it).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { CREDIT_FORMAT, checkCredits, findDeclarations, main, parseCreditedFunctions } from '../check-credits.mjs';

const SCRIPT = fileURLToPath(new URL('../check-credits.mjs', import.meta.url));
const REAL_CREDITS = fileURLToPath(new URL('../../../packages/vj-dsp/src/credits.ts', import.meta.url));
const CREDIT = '// credit: Tokk (MIT) core/continuous/pitch.ts, re-implemented, credited';
const tmpDirs = [];

function makeTree(files) {
  const root = mkdtempSync(join(tmpdir(), 'vj-credits-'));
  tmpDirs.push(root);
  for (const [rel, content] of Object.entries(files)) {
    const full = join(root, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}

function runCli(args, cwd) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

afterEach(() => {
  while (tmpDirs.length > 0) rmSync(tmpDirs.pop(), { recursive: true, force: true });
});

describe('parseCreditedFunctions (R6.7)', () => {
  it('reads the names from the CREDITED_FUNCTIONS array literal', () => {
    const text = "export const CREDITED_FUNCTIONS = Object.freeze(['a', \"b\", 'c_d'] as const);";
    expect(parseCreditedFunctions(text)).toEqual(['a', 'b', 'c_d']);
  });

  it('handles a type annotation and a multi-line array', () => {
    const text = 'export const CREDITED_FUNCTIONS: readonly string[] = [\n  \'x\',\n  \'y\',\n];\n';
    expect(parseCreditedFunctions(text)).toEqual(['x', 'y']);
  });

  it('returns an empty list when the constant is absent', () => {
    expect(parseCreditedFunctions('export const OTHER = [1, 2];')).toEqual([]);
  });

  it('reads the repository credits.ts and lists the six functions of the design.md credit table', () => {
    const names = parseCreditedFunctions(readFileSync(REAL_CREDITS, 'utf8'));
    expect(names).toEqual(
      expect.arrayContaining(['yinVoicing', 'stepNoiseFloor', 'mahalanobisD2', 'd2Rejected', 'spectralFlatness', 'stepHeadPointer']),
    );
  });
});

describe('CREDIT_FORMAT (R6.7)', () => {
  it.each([
    CREDIT,
    '// credit: Meyda (MIT) src/extractors/spectralFlatness.js, re-implemented, credited',
    '// credit: Tracky Mouse (MIT) src/head-tilt.js, re-implemented, credited',
  ])('accepts %s', (line) => {
    expect(CREDIT_FORMAT.test(line)).toBe(true);
  });

  it.each([
    ['no licence', '// credit: Tokk core/continuous/pitch.ts, re-implemented, credited'],
    ['empty licence', '// credit: Tokk () core/pitch.ts, re-implemented, credited'],
    ['no path', '// credit: Tokk (MIT)'],
    ['missing re-implemented', '// credit: Tokk (MIT) core/pitch.ts, credited'],
    ['missing credited', '// credit: Tokk (MIT) core/pitch.ts, re-implemented'],
    ['no repo', '// credit: (MIT) core/pitch.ts, re-implemented, credited'],
  ])('rejects %s', (_name, line) => {
    expect(CREDIT_FORMAT.test(line)).toBe(false);
  });
});

describe('findDeclarations', () => {
  it('finds function, exported function, async function and const declarations by exact name', () => {
    const src = [
      'function a() {}',
      'export function b() {}',
      'export async function c() {}',
      'export const d = () => 1;',
      'export const e: Fn = () => 1;',
      'export function aa() {}',
      'const x = a();',
    ].join('\n');
    expect(findDeclarations(src, 'a')).toEqual([0]);
    expect(findDeclarations(src, 'b')).toEqual([1]);
    expect(findDeclarations(src, 'c')).toEqual([2]);
    expect(findDeclarations(src, 'd')).toEqual([3]);
    expect(findDeclarations(src, 'e')).toEqual([4]);
  });
});

describe('checkCredits (R6.7)', () => {
  const check = (src, names = ['yinVoicing']) => checkCredits({ creditedFunctions: names, sources: { 'dsp/voicing.ts': src } });

  it('passes with the credit comment directly above the declaration', () => {
    const r = check(`${CREDIT}\nexport function yinVoicing(w: Float32Array): number { return 0; }\n`);
    expect(r.ok).toBe(true);
    expect(r.findings).toEqual([]);
  });

  it('passes with the credit inside a comment block that also holds other comment lines', () => {
    const src = ['/**', ' * Voicing score.', ' */', CREDIT, 'export function yinVoicing(w: Float32Array): number {', '  return 0;', '}'].join('\n');
    expect(check(src).ok).toBe(true);
  });

  it('passes for a const arrow declaration', () => {
    expect(check(`${CREDIT}\nexport const yinVoicing = (w: Float32Array): number => 0;\n`).ok).toBe(true);
  });

  it('passes with the credit as the first indented line of the body', () => {
    const src = ['export function yinVoicing(w: Float32Array): number {', `  ${CREDIT}`, '  return 0;', '}'].join('\n');
    expect(check(src).ok).toBe(true);
  });

  it('negative control: the same function without the comment fails with file and line', () => {
    const r = check('export function yinVoicing(w: Float32Array): number { return 0; }\n');
    expect(r.ok).toBe(false);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ kind: 'missing-credit', name: 'yinVoicing', file: 'dsp/voicing.ts', line: 1 });
  });

  it('a stub body that throws NotImplemented still needs the credit', () => {
    const r = check("export function yinVoicing(w: Float32Array): number {\n  throw new Error('NotImplemented');\n}\n");
    expect(r.findings.map((f) => f.kind)).toEqual(['missing-credit']);
  });

  it('a blank line between the comment and the declaration breaks the link', () => {
    const r = check(`${CREDIT}\n\nexport function yinVoicing(w: Float32Array): number { return 0; }\n`);
    expect(r.findings.map((f) => f.kind)).toEqual(['missing-credit']);
  });

  it('a credit on the neighbouring function is not borrowed (above or below)', () => {
    const src = [
      `${CREDIT}`,
      'export function other(): number { return 1; }',
      '',
      'export function yinVoicing(w: Float32Array): number { return 0; }',
      '',
      `${CREDIT}`,
      'export function another(): number { return 2; }',
    ].join('\n');
    const r = check(src);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]).toMatchObject({ kind: 'missing-credit', name: 'yinVoicing', line: 4 });
  });

  it('a credit after an unindented line does not count as body text', () => {
    const src = ['export function yinVoicing(w: Float32Array): number { return 0; }', CREDIT, 'export function other() {}'].join('\n');
    expect(check(src).findings.map((f) => f.kind)).toEqual(['missing-credit']);
  });

  it.each([
    ['no licence', '// credit: Tokk core/continuous/pitch.ts, re-implemented, credited'],
    ['no re-implemented, credited tail', '// credit: Tokk (MIT) core/continuous/pitch.ts'],
    ['block comment instead of line comment', '/* credit: Tokk (MIT) core/pitch.ts, re-implemented, credited */'],
  ])('flags a malformed or wrong-style credit: %s', (_name, line) => {
    const r = check(`${line}\nexport function yinVoicing(w: Float32Array): number { return 0; }\n`);
    expect(r.ok).toBe(false);
    expect(r.findings[0].name).toBe('yinVoicing');
    expect(['malformed-credit', 'missing-credit']).toContain(r.findings[0].kind);
  });

  it('fails for a credited function that is declared nowhere', () => {
    const r = check('export function somethingElse() {}\n');
    expect(r.ok).toBe(false);
    expect(r.findings.map((f) => `${f.kind}:${f.name}`)).toEqual(['missing-declaration:yinVoicing']);
  });

  it('fails when the credited list is empty so a parse error cannot pass', () => {
    const r = checkCredits({ creditedFunctions: [], sources: { 'a.ts': 'export const x = 1;' } });
    expect(r.ok).toBe(false);
  });

  it('checks every credited name and reports each missing one', () => {
    const src = `${CREDIT}\nexport function stepNoiseFloor() {}\nexport function mahalanobisD2() {}\n`;
    const r = checkCredits({
      creditedFunctions: ['stepNoiseFloor', 'mahalanobisD2', 'spectralFlatness'],
      sources: { 'dsp/a.ts': src },
    });
    expect(r.findings.map((f) => `${f.kind}:${f.name}`).sort()).toEqual(['missing-credit:mahalanobisD2', 'missing-declaration:spectralFlatness']);
  });

  it('accepts a Map of sources and finds a declaration in any file', () => {
    const sources = new Map([
      ['a.ts', 'export const unrelated = 1;'],
      ['b.ts', `${CREDIT}\nexport function yinVoicing() {}`],
    ]);
    expect(checkCredits({ creditedFunctions: ['yinVoicing'], sources }).ok).toBe(true);
  });

  it('every declaration of the name must be credited (a second, uncredited one fails)', () => {
    const sources = {
      'a.ts': `${CREDIT}\nexport function yinVoicing() {}`,
      'b.ts': 'export function yinVoicing() {}',
    };
    const r = checkCredits({ creditedFunctions: ['yinVoicing'], sources });
    expect(r.findings.map((f) => `${f.kind}:${f.file}`)).toEqual(['missing-credit:b.ts']);
  });
});

describe('CLI (R6.7, R16.5)', () => {
  const credits = "export const CREDITED_FUNCTIONS = Object.freeze(['yinVoicing', 'stepNoiseFloor'] as const);\n";

  it('exits 0 when every credited function carries a credit', () => {
    const root = makeTree({
      'credits.ts': credits,
      'src/a.ts': `${CREDIT}\nexport function yinVoicing() {}\n${CREDIT}\nexport function stepNoiseFloor() {}\n`,
    });
    const r = runCli(['--credits', join(root, 'credits.ts'), '--src', join(root, 'src')], root);
    expect(r.code).toBe(0);
    expect(r.stdout).toMatch(/OK 2 credited functions/);
  });

  it('exits 1 and names the function when one credit is missing', () => {
    const root = makeTree({
      'credits.ts': credits,
      'src/a.ts': `${CREDIT}\nexport function yinVoicing() {}\nexport function stepNoiseFloor() {}\n`,
    });
    const r = runCli(['--credits', join(root, 'credits.ts'), '--src', join(root, 'src')], root);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/FAIL missing-credit stepNoiseFloor/);
  });

  it('exits 1 when a credited function has no declaration', () => {
    const root = makeTree({ 'credits.ts': credits, 'src/a.ts': `${CREDIT}\nexport function yinVoicing() {}\n` });
    const r = runCli(['--credits', join(root, 'credits.ts'), '--src', join(root, 'src')], root);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/missing-declaration stepNoiseFloor/);
  });

  it('exits 2 for a missing credits file, a missing source directory or bad arguments', () => {
    const root = makeTree({ 'credits.ts': credits, 'src/a.ts': 'export {};\n' });
    expect(runCli(['--credits', join(root, 'nope.ts'), '--src', join(root, 'src')], root).code).toBe(2);
    expect(runCli(['--credits', join(root, 'credits.ts'), '--src', join(root, 'nope')], root).code).toBe(2);
    expect(runCli(['--bogus'], root).code).toBe(2);
    expect(runCli(['--src'], root).code).toBe(2);
  });

  it('ignores .d.ts files and node_modules when collecting sources', () => {
    const root = makeTree({
      'credits.ts': "export const CREDITED_FUNCTIONS = Object.freeze(['yinVoicing'] as const);\n",
      'src/a.ts': `${CREDIT}\nexport function yinVoicing() {}\n`,
      'src/a.d.ts': 'export function yinVoicing(): number;\n',
      'src/node_modules/dep/index.ts': 'export function yinVoicing() {}\n',
    });
    expect(runCli(['--credits', join(root, 'credits.ts'), '--src', join(root, 'src')], root).code).toBe(0);
  });

  it('main() returns the same codes without spawning a process', () => {
    const root = makeTree({ 'credits.ts': credits, 'src/a.ts': 'export function yinVoicing() {}\n' });
    const sink = { out: () => {}, err: () => {} };
    expect(main(['--credits', join(root, 'credits.ts'), '--src', join(root, 'src')], sink)).toBe(1);
    expect(main(['--bogus'], sink)).toBe(2);
  });
});
