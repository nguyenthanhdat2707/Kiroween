#!/usr/bin/env node
// Task 2.2 (test-owned). Builds the MFCC Parity_Fixture for Property 16 (Requirement R6.1, max abs error <= 1e-5).
//
// Input  : deterministic generated PCM (seeded, int16-quantised so the stored PCM is the frozen artefact).
// Oracle : the spike reference `VJ.featuresOf` in
//          kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js (read-only; required, never edited).
// Output : packages/vj-dsp/test/fixtures/parity-fixture.json  (see README.md next to it for the schema).
//
// The oracle output is frozen: the script refuses to overwrite an existing fixture unless --force is given.
//   node tools/harness/make-parity-fixture.mjs            write (refuses to overwrite)
//   node tools/harness/make-parity-fixture.mjs --force    overwrite on purpose (then review the diff)
//   node tools/harness/make-parity-fixture.mjs --check    regenerate in memory and compare to disk, exit 1 on mismatch
// Note: the PCM is stored, so tests never depend on regenerating it. Math.sin/cos may differ in the last bit between
// V8 versions, so --check compares the stored PCM digest first and reports a PCM-only drift separately from an oracle drift.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REFERENCE_REL = 'kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js';
const OUT_REL = 'packages/vj-dsp/test/fixtures/parity-fixture.json';
const SEED = 20261129;
const SR = 16000;
const FL = 400;
const HOP = 160;
const SAMPLE_COUNT = 32000; // 2.0 s; (32000-400)/160 = 197.5, so 198 frames and an 80-sample partial tail.

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Additive vowel-like segments: [startMs, endMs, formants[[Hz,bandwidthHz]...], f0StartHz, f0EndHz, gain].
const SEGMENTS = [
  [300, 800, [[730, 90], [1090, 110], [2440, 160]], 120, 110, 1.0], // "ah"
  [1000, 1500, [[270, 60], [2290, 200], [3010, 250]], 130, 140, 1.0], // "ee"
  [1700, 2000, [[300, 70], [870, 100], [2240, 200]], 125, 125, 1.0], // "oo"
];

function generateFloat() {
  const rand = mulberry32(SEED);
  const x = new Float64Array(SAMPLE_COUNT);
  for (let i = 0; i < SAMPLE_COUNT; i++) x[i] = 0.002 * (rand() + rand() + rand() - 1.5); // low noise floor everywhere
  for (const [s0, s1, formants, f0a, f0b, gain] of SEGMENTS) {
    const i0 = Math.round((s0 * SR) / 1000);
    const i1 = Math.min(Math.round((s1 * SR) / 1000), SAMPLE_COUNT);
    const n = i1 - i0;
    const fade = Math.round(0.015 * SR);
    let phase = 0;
    for (let k = 0; k < n; k++) {
      const f0 = f0a + ((f0b - f0a) * k) / n;
      phase += (2 * Math.PI * f0) / SR;
      let v = 0;
      for (let h = 1; h * f0 < 4000; h++) {
        const fh = h * f0;
        let g = 0;
        for (const [fc, bw] of formants) g += 1 / (1 + ((fh - fc) / bw) ** 2);
        v += (g / h) * Math.sin(h * phase);
      }
      const env = Math.min(1, k / fade, (n - 1 - k) / fade);
      x[i0 + k] += gain * env * v * 0.35;
    }
  }
  let peak = 0;
  for (let i = 0; i < SAMPLE_COUNT; i++) peak = Math.max(peak, Math.abs(x[i]));
  const scale = 0.5 / peak;
  const pcm = new Int16Array(SAMPLE_COUNT);
  for (let i = 0; i < SAMPLE_COUNT; i++) pcm[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * scale * 32767)));
  return pcm;
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function build() {
  const refPath = resolve(ROOT, REFERENCE_REL);
  const require = createRequire(import.meta.url);
  const VJ = require(refPath);
  const pcm = generateFloat();
  const pcmBytes = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const input = new Float32Array(SAMPLE_COUNT);
  for (let i = 0; i < SAMPLE_COUNT; i++) input[i] = pcm[i] / 32768;
  const feats = VJ.featuresOf(input);
  const expectedFrames = Math.floor((SAMPLE_COUNT - FL) / HOP) + 1;
  if (feats.length !== expectedFrames) {
    throw new Error(`reference produced ${feats.length} frames, expected ${expectedFrames}`);
  }
  const frames = feats.map((f, index) => {
    if (f.c.length !== 13) throw new Error(`frame ${index}: reference returned ${f.c.length} coefficients, expected 13`);
    return { index, mfcc: Array.from(f.c) };
  });
  return {
    schema: 1,
    kind: 'mfcc-parity',
    requirement: 'R6.1',
    property: 'P16',
    sampleRateHz: SR,
    frameLength: FL,
    hopLength: HOP,
    generator: { script: 'tools/harness/make-parity-fixture.mjs', seed: SEED, segments: SEGMENTS.length },
    reference: { path: REFERENCE_REL, sha256: sha256(readFileSync(refPath)), entry: 'VJ.featuresOf' },
    pcm: {
      encoding: 'int16le-base64',
      decode: 'Float32Array[i] = int16[i] / 32768',
      sampleCount: SAMPLE_COUNT,
      sha256: sha256(pcmBytes),
      data: pcmBytes.toString('base64'),
    },
    frameCount: frames.length,
    coefficients: 'mfcc[0..12] = c0..c12 from the reference; classification and parity compare c1..c12 (c0 is dropped).',
    frames,
  };
}

function serialize(fixture) {
  const { frames, ...rest } = fixture;
  const head = JSON.stringify(rest, null, 2).replace(/\n}$/, '');
  const body = frames.map((f) => `    ${JSON.stringify(f)}`).join(',\n');
  return `${head},\n  "frames": [\n${body}\n  ]\n}\n`;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const outPath = resolve(ROOT, OUT_REL);
  const text = serialize(build());
  JSON.parse(text); // self-check: the output is valid JSON
  if (args.has('--check')) {
    if (!existsSync(outPath)) {
      console.error(`FAIL: ${OUT_REL} does not exist`);
      process.exit(1);
    }
    const onDisk = readFileSync(outPath, 'utf8');
    if (onDisk === text) {
      console.log(`OK: ${OUT_REL} matches regenerated output`);
      return;
    }
    const a = JSON.parse(onDisk);
    const b = JSON.parse(text);
    if (a.pcm.sha256 !== b.pcm.sha256) console.error('FAIL: generated PCM differs from the stored PCM (platform Math drift or generator change)');
    else console.error('FAIL: oracle output differs from the stored frames (reference changed?)');
    process.exit(1);
  }
  if (existsSync(outPath) && !args.has('--force')) {
    console.error(`REFUSED: ${OUT_REL} exists and the oracle output is frozen. Use --force to overwrite deliberately.`);
    process.exit(1);
  }
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, text);
  console.log(`wrote ${OUT_REL}`);
}

main();
