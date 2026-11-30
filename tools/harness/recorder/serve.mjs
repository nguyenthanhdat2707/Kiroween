#!/usr/bin/env node
// Task 2.2 (test-owned). Static server for the Fixture_Recorder pages. Binds 127.0.0.1 only; GET only; no uploads.
// The recorder pages never send audio anywhere: takes are saved with browser downloads (blob URLs).
//   node tools/harness/recorder/serve.mjs [port]      default 8765
//   /                     -> tools/harness/recorder/
//   /app-public/*         -> apps/web/public/        (vendored vision runtime for landmarker.html)
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..', '..');
const MOUNTS = [
  { prefix: '/app-public/', dir: join(ROOT, 'apps', 'web', 'public') },
  { prefix: '/', dir: HERE },
];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
};
const port = Number(process.argv[2] ?? 8765);

function resolveFile(urlPath) {
  for (const { prefix, dir } of MOUNTS) {
    if (!urlPath.startsWith(prefix)) continue;
    const rel = normalize(decodeURIComponent(urlPath.slice(prefix.length)) || 'index.html');
    const full = resolve(dir, rel === '.' || rel === '' ? 'index.html' : rel);
    if (full !== dir && !full.startsWith(dir + sep)) return null; // path traversal guard
    return full;
  }
  return null;
}

createServer((req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405).end();
    return;
  }
  let file;
  try {
    file = resolveFile(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  try {
    if (file === null || !statSync(file).isFile()) throw new Error('not a file');
  } catch {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => {
  console.log(`Fixture_Recorder: http://127.0.0.1:${port}/  (recorder)  and  /landmarker.html`);
});
