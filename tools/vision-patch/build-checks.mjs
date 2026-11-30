import { relative, resolve } from 'node:path';
import { defaultSourceDirs, main as checkCredits } from '../harness/check-credits.mjs';
import { scanDirectory, scanText } from '../harness/check-vision-egress.mjs';
import { main as checkHashes } from '../harness/check-vendor-hashes.mjs';

// These exact strings occur in comments, diagnostic messages and license/provenance text.
// Scope each exception to its known file. Build hooks verify hashes before applying exceptions.
const documentationUrls = new Map([
  // vosk-browser 0.0.8 (interaction v3 Words mode): license headers, comments and one error message; never fetched.
  ['vosk/vosk.js', new Set([
    'https://github.com/uuidjs/uuid#getrandomvalues-not-supported',
    'https://github.com/uuidjs/uuid/pull/434',
    'https://github.com/blueimp/JavaScript-MD5',
    'https://blueimp.net',
    'https://opensource.org/licenses/MIT',
    'http://pajhome.org.uk/crypt/md5',
    'http://www.movable-type.co.uk/scripts/sha1.html',
  ])],
  ['mediapipe/LICENSE', new Set([
    'http://www.apache.org/licenses/',
    'http://www.apache.org/licenses/LICENSE-2.0',
  ])],
  ['mediapipe/PROVENANCE.md', new Set([
    'https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.2.3.tgz',
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  ])],
  ['mediapipe/wasm/vision_wasm_internal.js', new Set([
    'https://github.com/github/fetch/pull/92#issuecomment-140665932',
    'http://kripken.github.io/emscripten-site/docs/api_reference/preamble.js.html',
    'https://github.com/google/closure-compiler/pull/3913',
    'https://github.com/google/closure-compiler/issues/3193',
    'https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen',
    'https://github.com/emscripten-core/emscripten/pull/8236',
    'https://github.com/libsdl-org/SDL/pull/6304',
    'http://unicode.org/faq/utf_bom.html#utf16-3',
    'http://en.wikipedia.org/wiki/UTF-8#Description',
    'https://www.ietf.org/rfc/rfc2279.txt',
    'https://tools.ietf.org/html/rfc3629',
    'https://github.com/nodejs/help/issues/2136#issuecomment-523649904',
    'https://github.com/emscripten-core/emscripten/issues/23697',
    'http://pubs.opengroup.org/onlinepubs/009695399/functions/tzset.html',
    'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getTimezoneOffset',
    'http://server.com:4324:12',
    'https://webkit.org/b/222758',
    'https://github.com/emscripten-core/emscripten/issues/13295',
    'https://bugzil.la/1328882',
    'https://www.khronos.org/registry/webgl/specs/latest/2.0/#5.15',
  ])],
  ['mediapipe/wasm/vision_wasm_internal.wasm', new Set([
    'https://www.tensorflow.org/lite/guide/ops_select',
    'https://github.com/opencv/opencv/issues/16739',
    'http://go/lsc_proto3_utf8',
    'http://goto/weakfields',
    'https://www.tensorflow.org/lite/guide/ops_custom',
  ])],
]);

function requireCleanEgress(findings, errors = []) {
  const messages = findings.map(({ kind, file, line, match }) => `${kind} ${file}:${line} ${match}`);
  if (errors.length || messages.length) throw new Error([...errors, ...messages].join('\n'));
}

export function verifyVendorHashes(root, manifest) {
  if (checkHashes(['--root', root, '--manifest', manifest]) !== 0) {
    throw new Error('MediaPipe vendor SHA-256 verification failed');
  }
}

export function verifyVisionChunk(code, file) {
  requireCleanEgress(scanText(code, { file }));
}

export function verifyBuildOutput(root, manifest, repoRoot) {
  verifyVendorHashes(root, manifest);
  const { findings, errors } = scanDirectory(root);
  requireCleanEgress(findings.filter(({ kind, file, match }) => (
    kind !== 'off-origin-url' || !documentationUrls.get(file)?.has(match)
  )), errors);
  console.log(`OK ${relative(repoRoot, root)}: no vendor egress targets`);

  if (checkCredits([
    '--credits', resolve(repoRoot, 'packages/vj-dsp/src/credits.ts'),
    ...defaultSourceDirs(repoRoot).flatMap((dir) => ['--src', dir]),
  ]) !== 0) throw new Error('Source credit verification failed');
}
