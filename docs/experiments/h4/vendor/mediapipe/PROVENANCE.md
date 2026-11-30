# MediaPipe vendored for the H4 bench (30/11/2026)
- `@mediapipe/tasks-vision@1.2.3` (Apache-2.0), tarball https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.2.3.tgz, npm integrity sha512-sxJyfhbN… verified. Fetched with `npm pack --ignore-scripts`.
- `face_landmarker.task` (float16/1) from https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task.
- **Local patch** (`vision_bundle.mjs` vs `vision_bundle.orig.mjs`): the built-in usage logger posts to `https://odml.pa.googleapis.com/v1/log` every 60 s and on close (upstream issue google-ai-edge/mediapipe#6407, no off switch). Patched: no interval, `flush` drops the queue, events are not queued. Marked `VJ-PATCH`. Owner approved option (b) on 30/11.
- Checksums: `SHA256SUMS`.
