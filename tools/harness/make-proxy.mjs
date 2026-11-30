#!/usr/bin/env node
// Task 2.2 (test-owned). Generates PROXY audio fixtures: synthetic vowel-like takes, silence, ambient noise and a
// speech-negative track, each with a Label_Track JSON (meta.source = 'proxy').
// Requirements: R5.1 (fixtures + label tracks), R5.7 (take sets with unique takeIds), R4.9 (silence/ambient give zero events).
//
// Proxy fixtures are regression evidence only. They never change Owner_Acceptance_Verdict (R5.9, Property 15).
// They are NOT recordings of a person; owner takes come from tools/harness/recorder/.
//
//   node tools/harness/make-proxy.mjs [--out <dir>]   write (default tools/harness/fixtures/proxy), refuses to overwrite
//   node tools/harness/make-proxy.mjs --force         overwrite
//   node tools/harness/make-proxy.mjs --check         regenerate in memory and compare bytes with disk, exit 1 on mismatch
//
// Take layout (all at 16 kHz, mono, 16-bit): 2000 ms leading silence, then labelled bursts of 180-320 ms
// (inside MIN/MAX burst 120-400 ms) preceded by 700-1100 ms of quiet (>= PRE_SILENCE_MS 300), then 700 ms of tail.
// Segments are half-open [startMs, endMs). Calibration takes are class-blocked (5 x PLACE, 5 x CLUTCH, 5 x CANCEL);
// tuning and held-out takes are shuffled with 5 bursts per class. Held-out uses a second synthetic "speaker".
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEFAULT_OUT = join(ROOT, 'tools', 'harness', 'fixtures', 'proxy');
const SR = 16000;
const SEED = 20261129;
const LEAD_SILENCE_MS = 2000;
const TAIL_MS = 700;

// Formants [centreHz, bandwidthHz]; classes follow the product default sounds: ah=PLACE, ee=CLUTCH, oo=CANCEL
// (DECISION-dsp-day1.md item 2). Every burst is a harmonic, glottal-source-like signal: a fundamental F0 inside
// [F0_MIN_HZ, F0_MAX_HZ] plus its harmonics shaped by the class formants (not a pure tone), so YIN voicing sees
// a periodic signal with a realistic harmonic structure.
const F0_MIN_HZ = 100;
const F0_MAX_HZ = 220;
const clampF0 = (f) => Math.min(F0_MAX_HZ, Math.max(F0_MIN_HZ, f));
const CLASSES = [
  { command: 'PLACE', sound: 'ah', formants: [[730, 90], [1090, 110], [2440, 160]] },
  { command: 'CLUTCH', sound: 'ee', formants: [[270, 60], [2290, 200], [3010, 250]] },
  { command: 'CANCEL', sound: 'oo', formants: [[300, 70], [870, 100], [2240, 200]] },
];
// Speech-negative: open-vowel-like syllables that are not the calibrated sounds, long and gliding.
const SPEECH_FORMANTS = [
  [[530, 80], [1840, 150], [2480, 200]],
  [[660, 90], [1720, 150], [2410, 200]],
  [[390, 70], [1990, 180], [2550, 220]],
];
const SPEAKERS = [
  { f0: 115, formantScale: 1.0 },
  { f0: 175, formantScale: 1.15 },
];

const TAKES = [
  { takeSet: 'calibration', takeId: 'c1', speaker: 0, order: 'blocked', seed: SEED + 1 },
  { takeSet: 'tuning', takeId: 't1', speaker: 0, order: 'shuffled', seed: SEED + 2 },
  { takeSet: 'heldout', takeId: 'h1', speaker: 1, order: 'shuffled', seed: SEED + 3 },
];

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

function shuffled(items, rand) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const msToSamples = (ms) => Math.round((ms * SR) / 1000);

/** Additive vowel-like burst into a new Float64Array, peak-normalised to `peak`. */
function synthBurst(durMs, formants, f0a, f0b, formantScale, peak, rand) {
  const n = msToSamples(durMs);
  const out = new Float64Array(n);
  const fade = msToSamples(15);
  let phase = 0;
  for (let k = 0; k < n; k++) {
    const f0 = clampF0(f0a + ((f0b - f0a) * k) / n);
    phase += (2 * Math.PI * f0) / SR;
    let v = 0;
    for (let h = 1; h * f0 < 4000; h++) {
      const fh = h * f0;
      let g = 0;
      for (const [fc, bw] of formants) g += 1 / (1 + ((fh - fc * formantScale) / (bw * formantScale)) ** 2);
      v += (g / h) * Math.sin(h * phase);
    }
    const env = Math.min(1, k / fade, (n - 1 - k) / fade);
    out[k] = env * (v + 0.02 * (rand() - 0.5));
  }
  let mx = 0;
  for (let k = 0; k < n; k++) mx = Math.max(mx, Math.abs(out[k]));
  if (mx > 0) for (let k = 0; k < n; k++) out[k] *= peak / mx;
  return out;
}

function lowNoise(n, rmsDbfs, rand, brown) {
  const x = new Float64Array(n);
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const w = rand() + rand() + rand() - 1.5; // approx. Gaussian
    if (brown) {
      acc = 0.995 * acc + w;
      x[i] = acc;
    } else x[i] = w;
  }
  let e = 0;
  for (let i = 0; i < n; i++) e += x[i] * x[i];
  const rms = Math.sqrt(e / n) || 1;
  const target = 10 ** (rmsDbfs / 20);
  for (let i = 0; i < n; i++) x[i] *= target / rms;
  return x;
}

function toWav(float) {
  const n = float.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(float[i] * 32767))), 44 + i * 2);
  return buf;
}

function labelTrack(takeSet, takeId, segments) {
  return {
    meta: { fixtureId: `${takeSet}-${takeId}`, source: 'proxy', takeSet, takeId },
    segments,
  };
}

function makeTake({ takeSet, takeId, speaker, order, seed }) {
  const rand = mulberry32(seed);
  const spk = SPEAKERS[speaker];
  const sequence = [];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) sequence.push(c);
  const plan = order === 'blocked' ? sequence : shuffled(sequence, rand);
  const bursts = [];
  let cursorMs = LEAD_SILENCE_MS;
  for (const c of plan) {
    const gapMs = Math.round(700 + rand() * 400);
    const durMs = Math.round(180 + rand() * 140);
    const startMs = cursorMs + gapMs;
    bursts.push({ c, startMs, durMs });
    cursorMs = startMs + durMs;
  }
  const totalMs = cursorMs + TAIL_MS;
  const x = lowNoise(msToSamples(totalMs), -70, rand, false);
  const segments = [{ startMs: 0, endMs: LEAD_SILENCE_MS, label: 'silence' }];
  for (const b of bursts) {
    const f0a = spk.f0 * (0.95 + 0.1 * rand());
    const burst = synthBurst(b.durMs, CLASSES[b.c].formants, f0a, f0a * (0.95 + 0.1 * rand()), spk.formantScale, 0.3, rand);
    const i0 = msToSamples(b.startMs);
    for (let k = 0; k < burst.length && i0 + k < x.length; k++) x[i0 + k] += burst[k];
    segments.push({ startMs: b.startMs, endMs: b.startMs + b.durMs, label: CLASSES[b.c].command });
  }
  return { base: `${takeSet}-${takeId}`, wav: toWav(x), labels: labelTrack(takeSet, takeId, segments) };
}

function makeSilence() {
  const rand = mulberry32(SEED + 10);
  const ms = 30000;
  return {
    base: 'silence-z1',
    wav: toWav(lowNoise(msToSamples(ms), -70, rand, false)),
    labels: labelTrack('silence', 'z1', [{ startMs: 0, endMs: ms, label: 'silence' }]),
  };
}

function makeAmbient() {
  const rand = mulberry32(SEED + 11);
  const ms = 30000;
  return {
    base: 'ambient-a1',
    wav: toWav(lowNoise(msToSamples(ms), -40, rand, true)),
    labels: labelTrack('ambient', 'a1', [{ startMs: 0, endMs: ms, label: 'silence' }]),
  };
}

function makeSpeechNegative() {
  const rand = mulberry32(SEED + 12);
  const lead = 2000;
  const utterances = [];
  let cursor = lead;
  for (let i = 0; i < 24; i++) {
    const gap = Math.round(100 + rand() * 300);
    const dur = Math.round(450 + rand() * 350);
    utterances.push({ start: cursor + gap, dur, v: i % SPEECH_FORMANTS.length });
    cursor += gap + dur;
  }
  const totalMs = cursor + TAIL_MS;
  const x = lowNoise(msToSamples(totalMs), -70, rand, false);
  const segments = [{ startMs: 0, endMs: lead, label: 'silence' }];
  for (const u of utterances) {
    const f0a = 120 + 20 * rand();
    const burst = synthBurst(u.dur, SPEECH_FORMANTS[u.v], f0a, f0a * (0.85 + 0.3 * rand()), 1.0, 0.25, rand);
    const i0 = msToSamples(u.start);
    for (let k = 0; k < burst.length && i0 + k < x.length; k++) x[i0 + k] += burst[k];
    segments.push({ startMs: u.start, endMs: u.start + u.dur, label: 'speech-negative' });
  }
  return { base: 'speech-negative-s1', wav: toWav(x), labels: labelTrack('speech-negative', 's1', segments) };
}

function buildAll() {
  const items = [...TAKES.map(makeTake), makeSilence(), makeAmbient(), makeSpeechNegative()];
  const files = new Map();
  for (const it of items) {
    files.set(`${it.base}.wav`, it.wav);
    files.set(`${it.base}.labels.json`, Buffer.from(`${JSON.stringify(it.labels, null, 2)}\n`, 'utf8'));
  }
  const manifest = {
    schema: 1,
    source: 'proxy',
    note: 'Synthetic regression fixtures. Not owner evidence (R5.9).',
    generator: { script: 'tools/harness/make-proxy.mjs', seed: SEED, sampleRateHz: SR },
    files: [...files.entries()].map(([name, buf]) => ({
      name,
      bytes: buf.length,
      sha256: createHash('sha256').update(buf).digest('hex'),
    })),
  };
  files.set('manifest.json', Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8'));
  return files;
}

function main() {
  const argv = process.argv.slice(2);
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const outIdx = argv.indexOf('--out');
  const out = outIdx >= 0 && argv[outIdx + 1] ? resolve(argv[outIdx + 1]) : DEFAULT_OUT;
  const files = buildAll();
  if (flags.has('--check')) {
    const bad = [];
    for (const [name, buf] of files) {
      const p = join(out, name);
      if (!existsSync(p)) bad.push(`${name}: missing`);
      else if (!readFileSync(p).equals(buf)) bad.push(`${name}: differs`);
    }
    if (bad.length > 0) {
      console.error(`FAIL:\n  ${bad.join('\n  ')}`);
      process.exit(1);
    }
    console.log(`OK: ${files.size} files match in ${out}`);
    return;
  }
  const existing = [...files.keys()].filter((n) => existsSync(join(out, n)));
  if (existing.length > 0 && !flags.has('--force')) {
    console.error(`REFUSED: ${existing.length} file(s) already exist in ${out}. Use --force to overwrite.`);
    process.exit(1);
  }
  mkdirSync(out, { recursive: true });
  for (const [name, buf] of files) writeFileSync(join(out, name), buf);
  console.log(`wrote ${files.size} files to ${out}`);
}

main();
