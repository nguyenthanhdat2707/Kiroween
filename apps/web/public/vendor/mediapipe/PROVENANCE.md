# MediaPipe runtime

- `@mediapipe/tasks-vision@1.2.3`, Apache-2.0. The upstream tarball is https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.2.3.tgz. Its npm integrity is `sha512-sxJyfhbN+EamexhaaCmUlw7v8vWWMum7VDsORe6d4c8Dk/xlI4qiIgoSw9cE9hpvYhVRRVLIA8y605FbqWkNeQ==`.
- `face_landmarker.task` is the float16/1 model from https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task.
- The bundle, classic WASM loader and binary, and model match the H4 checksums in `docs/experiments/h4/vendor/mediapipe/SHA256SUMS`. This directory includes the Apache 2.0 license text.
- `VJ-PATCH` disables the usage logger's interval and stops it from queuing or sending events. The upstream issue is `google-ai-edge/mediapipe#6407`. The owner approved the H4 patch on November 30, 2026. `tools/vision-patch/apply-usage-logger-patch.mjs` reproduces the patched bundle from the original H4 bundle.
