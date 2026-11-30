# e2e fixtures (task 2.2)

Owner: `vj-test-builder`. Requirements: R3.5, R5.1, R5.7, R6.1. Everything here is regression evidence; none of it changes `Owner_Acceptance_Verdict` (R5.9).

## Status

| Item | State |
|---|---|
| `face/cleared-face.y4m`, `face/cleared-face.wav`, `face/cue-sheet.json` | **Absent. Needs owner data** (a real, locally cleared face clip). Not fabricated. |
| `face/landmarker-results.json` | **Absent.** Produced from the y4m with `tools/harness/recorder/landmarker.html`. |
| Playwright config | `playwright.config.ts` (written, not yet run). |

Specs that need the face fixture must carry `@face` in their title. They run in project `chromium-face`; all other specs run in `chromium-fake-mic`. A missing fixture file is not skipped: Chromium is pointed at the path, so the spec fails (task 7.5: "a missing component fails").

## Making the face fixture

1. Record a short clip (head neutral, then aiming, with matched jaw-open plus "ah" cues and a closed-jaw "ah" cue) on your own machine. Keep the face private: the clip stays local unless you decide to commit a cleared version.
2. Cut both streams with the same `-ss`/`-t` so they stay aligned:
   ```
   ffmpeg -i clip.mkv -ss <start> -t <dur> -vf "scale=640:480,fps=30" -pix_fmt yuv420p face/cleared-face.y4m
   ffmpeg -i clip.mkv -ss <start> -t <dur> -ac 1 -ar 16000 -sample_fmt s16 face/cleared-face.wav
   ```
3. Write `face/cue-sheet.json` (proposed schema, the owner may amend it before task 7.5 relies on it):
   ```json
   { "fps": 30, "cues": [ { "tMs": 4000, "kind": "neutral" }, { "tMs": 9000, "kind": "jaw-open+ah" }, { "tMs": 15000, "kind": "jaw-closed+ah" } ] }
   ```
   `kind` is one of `neutral`, `aim`, `jaw-open+ah`, `jaw-closed+ah`. `tMs` is clip time, ascending.
4. Validate alignment: `node tools/harness/recorder/check-face-fixture.mjs` (exit 1 on any problem).
5. Record landmarker results: `node tools/harness/recorder/serve.mjs`, open `http://127.0.0.1:8765/landmarker.html`, pick the y4m, save `face/landmarker-results.json`. This needs the vendored runtime from task 6.5; the default vendor paths in the page are unverified guesses and can be overridden with `?module=&wasm=&model=`.

Chromium decodes the y4m itself under `--use-file-for-fake-video-capture`; the recorder converts YUV to RGB in JavaScript, so recorded values can differ slightly from a live run.

## `landmarker-results.json` (schema 1)

```
{ schema: 1, kind: 'landmarker-results',
  source: { file, width, height, fps, frameCount },
  runtime: { module, model, options },
  keptLandmarkIndices: [33, 263],
  frames: [ { index, tMs, imageWidth, imageHeight, faceCount, landmarkCount,
              landmarks: { "33": {x,y,z}, "263": {x,y,z} } | null,   // normalised image coordinates, only the kept indices
              blendshapes: { <categoryName>: score } | null,
              matrix: number[16] | null, matrixRows, matrixColumns } ] }
```

Only landmarks 33 and 263 are kept (inter-ocular distance, R13.13) to keep the file small. Task 7.2 must rebuild a sparse `faceLandmarks` array of length `landmarkCount` if it feeds the mapper a MediaPipe-shaped result.

## Fake-device flags

`playwright.config.ts` passes `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`, `--use-file-for-fake-audio-capture=<wav>` and, for `@face`, `--use-file-for-fake-video-capture=<y4m>`. Environment overrides: `VJ_FAKE_AUDIO_WAV` (audio for the faceless project), `VJ_FAKE_AUDIO_NOLOOP=1` (append `%noloop`), `VJ_E2E_SERVER_COMMAND` (default `npm run preview --workspace apps/web -- --host 127.0.0.1 --port 4173 --strictPort`; the preview script and the production build belong to tasks 1.1 and 6.5).
