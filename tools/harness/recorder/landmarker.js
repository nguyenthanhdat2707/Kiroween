// Task 2.2 (test-owned). Records raw Face Landmarker results for a cleared-face y4m clip.
// Requirements: R13.1, R13.2 (camera result mapping inputs for task 7.2), R5.1 (recorded fixtures).
// Output JSON schema 1 is documented in apps/web/e2e/fixtures/README.md. No network call carries frame data:
// the y4m is read with File.slice, results are offered as a local download.
//
// Query parameters (defaults are guesses about the task 6.5 vendor layout and are UNVERIFIED):
//   module  ES module of @mediapipe/tasks-vision  default /app-public/vendor/tasks-vision/vision_bundle.mjs
//   wasm    directory with the wasm files          default /app-public/vendor/tasks-vision/wasm
//   model   face_landmarker.task                   default /app-public/vendor/face_landmarker.task
// Frames are converted YUV420 -> RGB with BT.601 limited range and passed as a canvas to detectForVideo with
// strictly increasing timestamps (round(i*1000/fps)+1). Chromium's own conversion of the same y4m may differ by a few
// levels, so the recorded values are regression evidence, not a bit-exact copy of the Playwright run.
const params = new URLSearchParams(location.search);
const MODULE_URL = params.get('module') ?? '/app-public/vendor/tasks-vision/vision_bundle.mjs';
const WASM_DIR = params.get('wasm') ?? '/app-public/vendor/tasks-vision/wasm';
const MODEL_URL = params.get('model') ?? '/app-public/vendor/face_landmarker.task';
const KEEP_LANDMARKS = [33, 263]; // outer eye corners used for inter-ocular distance (R13.13)

const $ = (id) => document.getElementById(id);
const say = (t) => { $('status').textContent = t; };

async function readHeader(file) {
  const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  const nl = head.indexOf(10);
  if (nl < 0) throw new Error('y4m header has no newline in the first 512 bytes');
  const text = new TextDecoder().decode(head.subarray(0, nl));
  const tokens = text.split(' ');
  if (tokens[0] !== 'YUV4MPEG2') throw new Error('not a y4m file');
  let width = 0, height = 0, fps = 0, chroma = '420';
  for (const t of tokens.slice(1)) {
    if (t[0] === 'W') width = Number(t.slice(1));
    else if (t[0] === 'H') height = Number(t.slice(1));
    else if (t[0] === 'F') { const [n, d] = t.slice(1).split(':').map(Number); fps = n / d; }
    else if (t[0] === 'C') chroma = t.slice(1);
  }
  if (!/^420/.test(chroma)) throw new Error(`unsupported chroma ${chroma}; expected 4:2:0`);
  if (!(width > 0 && height > 0 && fps > 0)) throw new Error(`bad y4m header: ${text}`);
  return { width, height, fps, headerBytes: nl + 1 };
}

function yuvToImageData(yuv, w, h, image) {
  const ySize = w * h, cSize = (w >> 1) * (h >> 1);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const y = yuv[j * w + i] - 16;
      const u = yuv[ySize + (j >> 1) * (w >> 1) + (i >> 1)] - 128;
      const v = yuv[ySize + cSize + (j >> 1) * (w >> 1) + (i >> 1)] - 128;
      const o = (j * w + i) * 4;
      const c = 1.164 * y;
      image.data[o] = Math.max(0, Math.min(255, c + 1.596 * v));
      image.data[o + 1] = Math.max(0, Math.min(255, c - 0.392 * u - 0.813 * v));
      image.data[o + 2] = Math.max(0, Math.min(255, c + 2.017 * u));
      image.data[o + 3] = 255;
    }
  }
}

function round(n) { return Math.round(n * 1e6) / 1e6; }

function summarise(result, tMs, w, h) {
  const lm = result.faceLandmarks && result.faceLandmarks[0];
  const bs = result.faceBlendshapes && result.faceBlendshapes[0];
  const mx = result.facialTransformationMatrixes && result.facialTransformationMatrixes[0];
  const landmarks = {};
  if (lm) for (const k of KEEP_LANDMARKS) if (lm[k]) landmarks[k] = { x: round(lm[k].x), y: round(lm[k].y), z: round(lm[k].z) };
  const blendshapes = {};
  if (bs) for (const c of bs.categories) blendshapes[c.categoryName] = round(c.score);
  return {
    tMs: round(tMs),
    imageWidth: w,
    imageHeight: h,
    faceCount: result.faceLandmarks ? result.faceLandmarks.length : 0,
    landmarkCount: lm ? lm.length : 0,
    landmarks: lm ? landmarks : null,
    blendshapes: bs ? blendshapes : null,
    matrix: mx ? Array.from(mx.data, round) : null,
    matrixRows: mx ? mx.rows : null,
    matrixColumns: mx ? mx.columns : null,
  };
}

async function run() {
  const file = $('file').files[0];
  if (!file) { say('Choose a y4m file first.'); return; }
  $('run').disabled = true;
  try {
    const { width, height, fps, headerBytes } = await readHeader(file);
    const frameBytes = (width * height * 3) / 2;
    const stride = 6 + frameBytes; // "FRAME\n" + planes
    const frameCount = Math.floor((file.size - headerBytes) / stride);
    say(`Loading vision runtime... (${frameCount} frames, ${width}x${height} @ ${fps} fps)`);
    const vision = await import(MODULE_URL);
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_DIR);
    const options = {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    };
    const landmarker = await vision.FaceLandmarker.createFromOptions(fileset, options);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d');
    const image = g.createImageData(width, height);
    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      const off = headerBytes + i * stride;
      const marker = new TextDecoder().decode(new Uint8Array(await file.slice(off, off + 6).arrayBuffer()));
      if (marker !== 'FRAME\n') throw new Error(`frame ${i}: expected "FRAME\\n" marker (frame parameters are unsupported)`);
      const yuv = new Uint8Array(await file.slice(off + 6, off + stride).arrayBuffer());
      yuvToImageData(yuv, width, height, image);
      g.putImageData(image, 0, 0);
      const tMs = (i * 1000) / fps;
      const result = landmarker.detectForVideo(canvas, Math.round(tMs) + 1);
      frames.push({ index: i, ...summarise(result, tMs, width, height) });
      if (i % 30 === 0) say(`Frame ${i + 1}/${frameCount}`);
    }
    landmarker.close();
    const json = {
      schema: 1,
      kind: 'landmarker-results',
      source: { file: file.name, width, height, fps, frameCount },
      runtime: { module: MODULE_URL, model: MODEL_URL, options },
      keptLandmarkIndices: KEEP_LANDMARKS,
      frames,
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`${JSON.stringify(json)}\n`], { type: 'application/json' }));
    a.download = 'landmarker-results.json';
    a.textContent = 'Save landmarker-results.json';
    $('out').replaceChildren(a);
    say(`Done: ${frames.length} frames, ${frames.filter((f) => f.faceCount > 0).length} with a face.`);
  } catch (err) {
    say(`Failed: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    $('run').disabled = false;
  }
}

$('run').addEventListener('click', () => { void run(); });
