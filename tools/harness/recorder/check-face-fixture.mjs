#!/usr/bin/env node
// Task 2.2 (test-owned). Validates the real-face Playwright fixture before any assertion relies on it
// (ARCHITECTURE-v2 §5: "validate fixture alignment before assertions"). Requirements: R5.1, R13.1.
//   node tools/harness/recorder/check-face-fixture.mjs [dir]     default apps/web/e2e/fixtures/face
// Checks: cleared-face.y4m is 640x480 4:2:0 at 30 fps with whole frames; cleared-face.wav is 16 kHz mono 16-bit;
// the two durations differ by at most one video frame; cue-sheet.json parses, cues sit inside the clip and include
// both an aligned 'jaw-open+ah' cue and a 'jaw-closed+ah' negative cue. Exit 0 = valid, 1 = invalid or missing.
import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const dir = resolve(process.argv[2] ?? join(ROOT, 'apps', 'web', 'e2e', 'fixtures', 'face'));
const KINDS = new Set(['neutral', 'aim', 'jaw-open+ah', 'jaw-closed+ah']);
const errors = [];
const fail = (m) => errors.push(m);

function readBytes(path, n) {
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(n);
    const got = readSync(fd, buf, 0, n, 0);
    return { buf: buf.subarray(0, got), size: fstatSync(fd).size };
  } finally {
    closeSync(fd);
  }
}

function checkY4m(path) {
  const { buf, size } = readBytes(path, 512);
  const nl = buf.indexOf(10);
  if (nl < 0) return fail('y4m: no header newline in first 512 bytes'), null;
  const tokens = buf.subarray(0, nl).toString('ascii').split(' ');
  if (tokens[0] !== 'YUV4MPEG2') return fail('y4m: missing YUV4MPEG2 signature'), null;
  let w = 0, h = 0, fps = 0, chroma = '420';
  for (const t of tokens.slice(1)) {
    if (t[0] === 'W') w = Number(t.slice(1));
    else if (t[0] === 'H') h = Number(t.slice(1));
    else if (t[0] === 'F') { const [n, d] = t.slice(1).split(':').map(Number); fps = n / d; }
    else if (t[0] === 'C') chroma = t.slice(1);
  }
  if (w !== 640 || h !== 480) fail(`y4m: size ${w}x${h}, expected 640x480 (CAMERA_WIDTH x CAMERA_HEIGHT)`);
  if (fps !== 30) fail(`y4m: ${fps} fps, expected 30 (CAMERA_FPS)`);
  if (!/^420/.test(chroma)) fail(`y4m: chroma ${chroma}, expected 4:2:0`);
  const stride = 6 + (w * h * 3) / 2;
  const frames = (size - (nl + 1)) / stride;
  if (!Number.isInteger(frames) || frames <= 0) fail(`y4m: body is not a whole number of "FRAME\\n"+planes records (${frames})`);
  return { frames, fps, durationMs: (frames / fps) * 1000 };
}

function checkWav(path) {
  const data = readFileSync(path);
  if (data.length < 44 || data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE') return fail('wav: not RIFF/WAVE'), null;
  let pos = 12, fmt = null, dataBytes = null;
  while (pos + 8 <= data.length) {
    const id = data.toString('ascii', pos, pos + 4);
    const len = data.readUInt32LE(pos + 4);
    if (id === 'fmt ') fmt = { format: data.readUInt16LE(pos + 8), channels: data.readUInt16LE(pos + 10), rate: data.readUInt32LE(pos + 12), bits: data.readUInt16LE(pos + 22) };
    if (id === 'data') { dataBytes = Math.min(len, data.length - pos - 8); break; }
    pos += 8 + len + (len & 1);
  }
  if (!fmt || dataBytes === null) return fail('wav: missing fmt or data chunk'), null;
  if (fmt.format !== 1 || fmt.channels !== 1 || fmt.rate !== 16000 || fmt.bits !== 16) fail(`wav: ${JSON.stringify(fmt)}, expected PCM mono 16000 Hz 16-bit`);
  return { durationMs: (dataBytes / 2 / fmt.rate) * 1000 };
}

function checkCues(path, durationMs) {
  let sheet;
  try { sheet = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { return fail(`cue-sheet: invalid JSON (${e.message})`); }
  if (!sheet || !Array.isArray(sheet.cues) || sheet.cues.length === 0) return fail('cue-sheet: "cues" must be a non-empty array');
  let last = -1;
  const seen = new Set();
  sheet.cues.forEach((c, i) => {
    if (!c || typeof c.tMs !== 'number' || !Number.isFinite(c.tMs) || c.tMs < 0) fail(`cue-sheet: cue ${i} has no valid tMs`);
    else if (durationMs !== null && c.tMs > durationMs) fail(`cue-sheet: cue ${i} at ${c.tMs} ms is past the clip end ${durationMs.toFixed(0)} ms`);
    else if (c.tMs < last) fail(`cue-sheet: cue ${i} is out of order`);
    else last = c.tMs;
    if (!c || !KINDS.has(c.kind)) fail(`cue-sheet: cue ${i} kind ${c && c.kind} not in ${[...KINDS].join(', ')}`);
    else seen.add(c.kind);
  });
  for (const k of ['jaw-open+ah', 'jaw-closed+ah']) if (!seen.has(k)) fail(`cue-sheet: no "${k}" cue`);
}

const files = { y4m: join(dir, 'cleared-face.y4m'), wav: join(dir, 'cleared-face.wav'), cues: join(dir, 'cue-sheet.json') };
for (const [k, p] of Object.entries(files)) if (!existsSync(p)) fail(`missing ${k}: ${p}`);
if (errors.length === 0) {
  const v = checkY4m(files.y4m);
  const a = checkWav(files.wav);
  if (v && a && Math.abs(v.durationMs - a.durationMs) > 1000 / v.fps) {
    fail(`alignment: video ${v.durationMs.toFixed(1)} ms vs audio ${a.durationMs.toFixed(1)} ms differ by more than one frame`);
  }
  checkCues(files.cues, v ? v.durationMs : null);
}
if (errors.length > 0) {
  console.error(`INVALID face fixture in ${dir}:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`OK: face fixture in ${dir}`);
