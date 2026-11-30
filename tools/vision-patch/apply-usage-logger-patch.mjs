// Usage: node tools/vision-patch/apply-usage-logger-patch.mjs <upstream vision_bundle.mjs>
// Writes the H4 patch result to stdout after checking both digests.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

function requireHash(source, expected, label) {
  const actual = createHash('sha256').update(source).digest('hex');
  if (actual !== expected) throw new Error(`${label} SHA-256 mismatch: ${actual}`);
}

const input = process.argv[2];
if (!input) throw new Error('Pass the upstream MediaPipe 1.2.3 vision_bundle.mjs as input');
const original = readFileSync(input, 'utf8');
requireHash(original, 'fb0c02c296f44ce0cc324ba16bd646d8773eb4a7847db4019cc4d0430db7a9b5', 'Upstream bundle');

const patched = original
  .replace('setInterval(()=>{this.flush()},6e4)', 'void 0/*VJ-PATCH: usage logger disabled (mediapipe#6407)*/')
  .replace(/flush\(t,e\)\{if\(this\.error\).*?(?=\};class Rh)/, 'flush(t,e){this.i=[],t?.()}')
  .replace('(t=t.m).error||t.i.push(e)', '(t=t.m)/*VJ-PATCH: no usage events queued*/');

requireHash(patched, '6e37507e2c4f7f2157d9c27241c62b4903b4ec46b0006e03647e4351cdae46e6', 'Patched bundle');
process.stdout.write(patched);
