# H4 multimodal bench — build prompt (Kiro, throw-away experiment, not product code)

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Write **only** inside `ROOT/docs/experiments/h4/` and **do not modify** anything under `docs/experiments/h4/vendor/`. No installs, no network calls from the page, no git. Never read credential paths.

## Goal
A static page the owner opens in Chromium (laptop webcam + mic) to run the **30-minute owner test T1–T6** of the decided design. Read first:
- `ROOT/kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md` — mapping table, **§2 fusion rules and initial numbers (implement them as named constants at the top of the file)**, **§3 test table T1–T6 with pass/fail thresholds**.
- `ROOT/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js` — working MFCC + diagonal Gaussian + mic AudioWorklet (`VJ.openMic`, `VJ.mfcc`, `VJ.fitGauss`, `VJ.classify`). **Copy it unchanged** to `h4/vj-core.js` and reuse it.
- `ROOT/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/live-test2.html` — the owner liked its UX: mic check, live level graph with gate line, spectrum bars, "máy đang nghe" box with green/red right/wrong feedback, calibration progress bars with retry. Reuse that style and code.
- `ROOT/docs/experiments/h2h3/{index.html,app.js}` — two-point Line/Circle state machine and dock, for reference.

## Files to create
- `h4/index.html` (+ `h4/app.js`, `h4/style.css` if you want). Plain ES modules, no build step, no dependencies other than the vendored MediaPipe.
- MediaPipe: `import { FilesetResolver, FaceLandmarker } from "./vendor/mediapipe/vision_bundle.mjs"`; `FilesetResolver.forVisionTasks("./vendor/mediapipe/wasm")`; model `./vendor/mediapipe/face_landmarker.task`; `runningMode: "VIDEO"`, `numFaces: 1`, `outputFaceBlendshapes: true`, `outputFacialTransformationMatrixes: true`. Process only the newest video frame per `requestAnimationFrame`.
- CSP meta tag: `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob:; img-src 'self' blob: data:; media-src 'self' blob: mediastream:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'`.
- `h4/README.md`: how to run (`python3 -m http.server 8772 --bind 127.0.0.1` in `h4/`), what each test does, thresholds copied from final-design §3.

## Page behaviour (Vietnamese UI text, big readable fonts, dark theme)
1. **Start** button → camera + mic permission (after user click). Live panels always visible: webcam preview (small, mirrored) with a face-detected indicator; head yaw/pitch readout; `jawOpen` bar; audio level graph with gate line; "máy đang nghe" box (voiced / unsure / silent + last command and why it was rejected).
2. **Calibration** (guided, with progress bars and retry like live-test2): 2 s silence (noise floor; fail fast if muted ≤ −115 dB or floor > −50 dB); head centre 2 s + four-direction range check; 3 short sounds `ah`, `ee`, `oo`, 5 soft ~250 ms each; jaw: 3 comfortable opens + closed baseline.
3. **Pointer**: absolute head pointer per §2.1 (yaw ±15°, pitch +8°/−12°, One Euro min cutoff 1 Hz, beta 0.02, clamp, 24 px magnet on targets). Recenter button.
4. **Fusion** per §2.2–§2.4: onset − 100 ms cursor latch (keep 1 s history), burst 120–400 ms, pre-silence 300 ms, label majority ≥60 % and mean posterior ≥0.75 (use a softmax over negative Mahalanobis distances from `VJ.classify` if needed), mouth-movement check in `[onset−200, onset+200] ms`, 400 ms lockout. **Voice-Rest mode** toggle: silent open-close per §2.4 with voice veto. Modes are exclusive. Rest when head turned >20° for 1 s; face lost >120 ms locks commands.
5. **Guided tests T1–T6**, one tab/step each, with on-screen instruction in Vietnamese, a timer, live counters, and an automatic PASS/FAIL per threshold of final-design §3:
   - T1 performance + network: 90 s, count camera results/s, audio frames/s, p95 video inference ms, stalls > 50 ms; show `performance.getEntriesByType('resource')` entries whose origin ≠ page origin (must be 0).
   - T2: 30 prompted commands (10 each of ah/ee/oo, random order, outside calibration) — score correct, one command per prompt, commit latency after burst offset.
   - T3: 12 clicks per mode on 24 px targets (4 centre, 4 low pitch, 4 high pitch) — hit rate, median commit error px, p95 raw shift during command vs latched point.
   - T4: 60 s read-aloud per mode while the canvas listens (a pre-drawn shape exposes false Undo) + 30 s instruction to play `ah` from a speaker with mouth closed + breathe/laugh/yawn/rest — count false clicks, false commands, false Undo.
   - T5: Halloween card task per mode (circle + 3 segments, one colour change, one Undo, export PNG): time to first completion, errors; voice HUD: voiced seconds/min and voice commands/min over the last 120 s.
   - T6: self-rating sliders 0–10 for throat, neck, jaw (before tests and right after T5) + a "+60 min throat" field the owner fills later.
6. **Drawing**: Move default; `ee` opens a large menu next to the cursor (Line, Circle, 4 colours, 2 sizes, Recenter); `ah`/silent-click confirms; A → preview → B commits one shape; `oo` closes menu / cancels preview / undoes one shape; PNG export via `canvas.toBlob` + download link.
7. **Logging**: keep everything in memory in `window.__h4` (calibration, constants, per-test results with PASS/FAIL, every candidate command with timestamps, raw and latched positions, rejection reasons, perf counters, ratings). A "Tải JSON" button downloads it. Nothing is sent anywhere.

## Verification you can do without running code
Re-read your code for: no `fetch`/XHR/WebSocket/`sendBeacon` calls, no external URLs, constants match final-design §2, every T-step shows its thresholds. List known gaps in `h4/README.md` under "Chưa kiểm".
