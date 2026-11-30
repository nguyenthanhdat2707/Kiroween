// JS (vj-core.js) vs Python (offline.py) MFCC parity on testkit/<spk>_cal.wav
const fs = require('fs'), VJ = require('./vj-core.js');
const spk = process.argv[2] || 'm01';
const b = fs.readFileSync(`testkit/${spk}_cal.wav`); const n = (b.length - 44) / 2; const x = new Float32Array(n);
for (let i = 0; i < n; i++) x[i] = b.readInt16LE(44 + 2 * i) / 32768;
const ref = JSON.parse(fs.readFileSync('testkit/parity_ref.json'));
const t0 = performance.now(); const js = VJ.featuresOf(x); const ms = performance.now() - t0;
let maxd = 0; for (let i = 0; i < ref.length; i++) for (let j = 0; j < 13; j++) maxd = Math.max(maxd, Math.abs(ref[i][j] - js[i].c[j]));
console.log(JSON.stringify({ frames_py: ref.length, frames_js: js.length, max_abs_diff: maxd, node_ms_per_frame: ms / js.length }));
