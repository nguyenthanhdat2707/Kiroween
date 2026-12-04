import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../../../..');
const outDir = resolve(here, 'app');

// Build directly into the extension: no downloads, npm lifecycle scripts or app dist changes.
const result = spawnSync(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), 'build',
  '--base=./', '--outDir', outDir, '--emptyOutDir'], { cwd: resolve(root, 'apps/web'), stdio: 'inherit' });
if ((result.status ?? 1) !== 0) {
  process.exitCode = result.status ?? 1;
} else {
  // MV3 extension_pages CSP forbids blob: workers; extract Vosk's inline base64 worker to a 'self' file in app/.
  const voskDir = resolve(outDir, 'vendor/vosk');
  const voskJsPath = resolve(voskDir, 'vosk.js');
  const voskJs = readFileSync(voskJsPath, 'utf8');
  const pattern = /var WorkerFactory = createBase64WorkerFactory\('([^']+)', null, false\);/;
  const match = pattern.exec(voskJs);
  if (!match) {
    throw new Error('Could not locate createBase64WorkerFactory in built app/vendor/vosk/vosk.js');
  }
  const raw = Buffer.from(match[1], 'base64').toString('binary');
  const start = raw.indexOf('\n', 10) + 1;
  const workerBody = raw.substring(start);
  writeFileSync(resolve(voskDir, 'vosk-worker.js'), workerBody, 'binary');
  const replacement = "var WorkerFactory = (function () { var u = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) ? new URL('vosk-worker.js', document.currentScript.src).toString() : new URL('vendor/vosk/vosk-worker.js', document.baseURI).toString(); return function WorkerFactory(options) { return new Worker(u, options); }; })();";
  writeFileSync(voskJsPath, voskJs.replace(pattern, replacement), 'utf8');
  console.log(`Extracted Vosk worker to ${resolve(voskDir, 'vosk-worker.js')} (${workerBody.length} bytes).`);
}
