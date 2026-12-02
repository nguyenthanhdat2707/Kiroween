# Implementation Plan: vocal-joystick (multimodal v1, revision 3)

## Overview

Implements `requirements.md` (R1–R19) and `design.md`; module map and thin slice from ARCHITECTURE-v2 (§4, §9). Packages `@vj/contracts` (types only), `@vj/dsp`, `@vj/vision`, `@vj/fusion` in `packages/vj-{contracts,dsp,vision,fusion}`; `apps/web` holds adapters, reducer, UI. Edges: contracts ← dsp ← vision ← fusion.

**Order.** Day 1 (1–8): camera → head pointer → voiced `ah` (energy + voicing + jaw gate) → Line A/B → Undo → PNG, minimal DSP. Day 2 (9–15, plus block 21): clutch, toolbar menu button, Voice-Rest, mouth classifier, undo/redo/history, rain-proof audio, "what is heard", sound enrollment. Day 3 (16–20): themes, log/tuning, evaluation, evidence.

**Amendment A1, sound enrollment (owner-approved, `docs/spec-debate/DESIGN-sound-enrollment.md`).** Block 21 (listed between 14 and checkpoint 15; numbered 21 so existing IDs stay stable) adds Chosen_Words, Enrollment, the distinctness check, the Verification_Round and the DTW template matcher, and extends earlier files only through the `(extends N.M)` paths in 21.1–21.3. Task 1.4 does not stub the three new dsp modules; 21.1 creates them. The Day-1 Gaussian path stays as the fallback for schema 2 Profiles.

**Commands (owner, 30/11).** `ee` = CLUTCH (lock/release), `ah` = PLACE (confirm), `oo` = CANCEL (undo), silent open–close = PLACE in Voice-Rest. The menu is a toolbar button, not voice. `Command = 'PLACE' | 'CLUTCH' | 'CANCEL'`.

**Rules**
- Each sub-task is tagged `[impl]` or `[test]`, cites requirement IDs, has one `Owns:` line; each `[impl]` has one `Paired:` test sub-task (several impl may share one). `[test]` sub-tasks own `packages/*/test/`, `apps/web/e2e/`, `tools/harness/`; impl never does.
- Sub-tasks of one wave never share an `Owns:` path. A later wave edits an earlier file only if `Owns:` says `(extends N.M)`. Task 1.4 creates every module as a typed stub.
- **Gate.** `scripts/gate.sh <sub-task>` checks changed files ⊆ `Owns:` and that the `Paired:` test files exist, runs scoped typecheck (no `any`) and tests, and writes READY or BLOCKED to `docs/evidence/gates/`. Vitest consumes paired `*.test.ts` files and Playwright consumes paired `*.spec.ts` files; a task with no paired browser spec keeps the full browser fallback. The optional `--browser-config PATH` runs Playwright with an existing system Chromium through a config override. Scope, typecheck and tests stay required in every case. `--no-review` is explicit and is recorded as not reviewed; neither its presence nor its absence is reported as an independent passing review, and no LLM review runs hidden inside the gate. An impl sub-task is gated after its paired test sub-task. PENDING only for absent owner data (R4.9, R5.3–R5.5, R6.6). Agents never commit, push or deploy.
- Property tests: Vitest + fast-check, `numRuns: 100, seed: 20261129`, tag `// Feature: vocal-joystick, Property N: <title>`. `P<n>` = design.md numbering at writing time; new ones `P?-<topic>`. Only P1 work carries `*`.
- `R?-<topic>` IDs are **pending requirements revision** (Traceability gaps). No audio-derived data leaves the device; only runtime dependency `@mediapipe/tasks-vision` (exact pin); no test-only hook in shipping code. Behaviour detail lives in design.md and the cd/km/ga findings.

## Tasks

- [ ] 1. Scaffold, contracts, constants, stubs
  - [ ] 1.1 Workspace and package configs [impl]
    - Owns: `package.json`, `tsconfig.base.json`, `apps/web/{package.json,tsconfig.json,tsconfig.pure.json,vite.config.ts,vitest.config.ts,index.html}`, `packages/{vj-contracts,vj-dsp,vj-vision,vj-fusion}/{package.json,tsconfig.json}`, `packages/{vj-dsp,vj-vision,vj-fusion}/vitest.config.ts`, `tools/harness/package.json`.
    - Workspaces, Node 26, strict; ES-only package tsconfigs (`types: []`); `tsconfig.pure.json` for pure web folders; web unit tests `environment: 'node'`.
    - Paired: 2.1. _Requirements: R12.1, R16.1_
  - [ ] 1.2 Contracts (types only) [impl]
    - Owns: `packages/vj-contracts/src/index.ts`.
    - Shared types and `CommandEvent`, `Rejection` (closed R14.10 set + typed `detail`) per ARCHITECTURE-v2 §2. A1: the set changes in 21.1 (`unknown-sound` replaces `unknown-d2`; `ambiguous` and `inconsistent-take` added).
    - Paired: 2.1. _Requirements: R14.8, R14.10, R5.8, R?-command-table_
  - [ ] 1.3 Constants module [impl]
    - Owns: `packages/vj-dsp/src/{constants,types,credits}.ts`.
    - The one module for every named constant: frozen `CONSTANTS`, `TUNABLES` ({initial,min,max}), `TUNING_STEP` (name → T1–T6 | R | V4 | fixed), values as in the Constants manifest; no other file declares a threshold. Also `REJECTION_ORDER`, `CREDITED_FUNCTIONS`.
    - A1: the manifest gains the enrollment/matcher group, `CAPTURE_TIMEOUT_MS` becomes 15000 and `TEACH_BURSTS` is removed; 21.1 makes those edits (extends 1.3), so this task's ownership is unchanged.
    - Paired: 2.1. _Requirements: R1.5, R6.3, R6.7, R14.10, R18.2, R20.9, R?-clutch, R?-rain-segmentation, R?-mouth-classifier_
  - [ ] 1.4 Typed stubs (dsp, vision, fusion, web model) [impl]
    - Owns: `packages/vj-dsp/src/{index,framer,mfcc,energy,voicing,gaussian,gates,command,noiseFloor,calibration,profile,separability,wav,labelTrack,evaluation,verdict,sweep}.ts`, `packages/vj-vision/src/{index,types,geometry,head,clutch,mouth}.ts`, `packages/vj-fusion/src/{index,types,history,fusion,jaw}.ts`, `apps/web/src/model/**`.
    - Signatures per ARCHITECTURE-v2 §2–§4, bodies throw `NotImplemented`. Web model: closed `AppEvent`/`AppEffect`, `Pointer` (Tracking, Held, Reanchor, SafetyHold, Rest, Inactive), `Overlay` (None, Menu, History), `LayoutSnapshot`, `FaceFrame`.
    - Paired: 2.1. _Requirements: R3.2, R3.3, R8.1, R9.1, R14.8, R?-clutch_

- [ ] 2. Scaffold tests and harness
  - [ ] 2.1 Scaffold, import-edge, constants tests [test]
    - Owns: `packages/{vj-dsp,vj-vision,vj-fusion}/test/scaffold*.test.ts`, `packages/vj-dsp/test/constants*.test.ts`, `apps/web/e2e/unit/{scaffold,imports}*.test.ts`, `tools/harness/check-imports.mjs`.
    - Constants equal the manifest and have steps; imports match the ARCHITECTURE-v2 §1 table; contracts type-only; `any` rejected; stubs throw; negative controls.
    - _Requirements: R6.3, R12.1, R14.8, R16.1_
  - [ ] 2.2 Harness, recorder, fixtures [test]
    - Owns: `apps/web/e2e/{playwright.config.ts,fixtures/README.md,fixtures/face/**}`, `tools/harness/{recorder/**,make-parity-fixture.mjs,make-proxy.mjs,fixtures/**}`, `packages/vj-dsp/test/fixtures/**`.
    - Chromium fake-device flags (tech.md); parity fixture from generated PCM with frozen oracle output; cleared-face y4m + aligned WAV; recorded landmarker JSON; take recorder.
    - `make-proxy.mjs` labels the second class `CLUTCH` (not `MENU`) and uses harmonic vowel-like signals, not only pure tones.
    - _Requirements: R3.5, R5.1, R5.7, R6.1_

- [ ] 3. Day 1: DSP (minimal)
  - [ ] 3.1 Signal path [impl]
    - Owns: `packages/vj-dsp/src/{framer,mfcc,energy,voicing,gaussian}.ts` (extends 1.4).
    - Framing, MFCC (≤1e-5 vs spike), raw-PCM energy, `yinVoicing`, `spectralFlatness`, trainer, `classify`, `mahalanobisD2`, credit comments.
    - Paired: 5.1. _Requirements: R1.8, R3.2, R3.3, R4.1, R6.1, R6.2, R6.7_
  - [ ] 3.2 Floor, voiced gate, first burst tracker [impl]
    - Owns: `packages/vj-dsp/src/{gates,command}.ts` (extends 1.4).
    - `stepNoiseFloor`, `stepVoiceGate` (energy + YIN open/hold), `createBurstTracker` with one reason per rejection. Day-1 segmentation; 12.1 replaces it.
    - Paired: 5.1. _Requirements: R4.2–R4.5, R4.7, R4.8, R14.1, R14.2, R14.10_
  - [ ] 3.3 Minimal calibration, profile, separability [impl]
    - Owns: `packages/vj-dsp/src/{calibration,profile,separability}.ts` (extends 1.4).
    - Capture tracker, `calibrateFromSignal`, schema-2 serialize/parse (never throws), pair metric; no Profile without all three classes; Day-1 bound 2 s + 3 × (7 s + 2 s) = 29 s. A1: this is the Gaussian_Fallback path only. R1.6 is now 55 s / 105 s, and 21.1 replaces the bound with `calibrationMaxDurationMs` (53 s / 104 s, `CAPTURE_TIMEOUT_MS` 15000) in the same file; the 29 s bound has no gate use after 21.4.
    - Paired: 5.2. _Requirements: R1.1–R1.10 (Day-1 path; reworked by 21.1), R2.2, R2.4 (A1: Gaussian_Fallback only; R2.1 moves to 21.1)_

- [ ] 4. Day 1: vision and fusion (minimal)
  - [ ] 4.1 Geometry and Head_Pointer [impl]
    - Owns: `packages/vj-vision/src/{types,geometry,head}.ts` (extends 1.4).
    - Pose/mouth mapping, IOD face-found, One Euro, `stepHeadPointer` (absolute mapping, leash, work zone on raw angles, face-lost timers).
    - Paired: 5.3. _Requirements: R13.3, R13.4, R13.6, R13.7, R13.10, R13.12–R13.14_
  - [ ] 4.2 Latch and PLACE fusion [impl]
    - Owns: `packages/vj-fusion/src/{types,history,fusion}.ts` (extends 1.4).
    - Rings, causal `latchAt`, `fuseCandidate` for `ah` (jawOpen ≥ `CHANNEL_MOTION_FRACTION` within `MOUTH_WINDOW_MS`), one `Decision` per candidate.
    - Paired: 5.3. _Requirements: R14.3–R14.7, R5.8_

- [ ] 5. Day 1: package tests
  - [ ] 5.1 DSP signal, gate, burst tests [test]
    - Owns: `packages/vj-dsp/test/{parity,framer,gaussian,voicing,gates,command,rejection}*.test.ts`.
    - Parity failure names frame, coefficient, both values; lengths 0/399/400; bursts 119/120/400/401 ms; every `RejectionReason` reachable.
    - **P1, P2, P3, P4, P9, P10, P11, P16, P26** — R1.8, R3.2, R3.3, R4.2–R4.8, R6.1, R6.2, R14.1, R14.2
  - [ ] 5.2 Calibration, profile, separability tests [test]
    - Owns: `packages/vj-dsp/test/{calibration,profile,separability}*.test.ts`.
    - Day-1 bound 29000 ms ≤ 30 s (A1: superseded by R1.6; 21.4 extends this file with 53000 / 104000 ms against 55 s / 105 s); second failed class gives no Profile; noisy-room warning.
    - **P5, P6, P7** — R1.5, R1.7, R1.10, R1.11, R2.2, R2.4 (A1: P5 moves to the Enrollment window in 21.4; P6 also covers schema 3; P7 is the Gaussian_Fallback only)
  - [ ] 5.3 Vision and fusion tests [test]
    - Owns: `packages/{vj-vision,vj-fusion}/test/{head,geometry,fusion,history}*.test.ts`.
    - Mapping monotonic, filter and leash tested apart; face gaps 119/120, 499/500 ms; latch sweep 0/100/150 ms; exactly once across resets.
    - **P27, P28, P29, P30, P31, P33** — R13.3, R13.4, R13.6, R13.7, R13.12–R13.14, R14.3–R14.7

- [ ] 6. Day 1: web slice
  - [ ] 6.1 Drawing model and renderer [impl]
    - Owns: `apps/web/src/draw/model/{state,operations}.ts`, `apps/web/src/draw/render/**`.
    - Pure `placeOnCanvas`, `previewGeometry`, `selectStyle`, single-stack `undo`; `renderOperations`, `exportCanvasPng`; four colours, two widths.
    - Paired: 7.1. _Requirements: R9.1–R9.11_
  - [ ] 6.2 Layout and session reducer [impl]
    - Owns: `apps/web/src/layout/**`, `apps/web/src/core/{session,cursor}.ts`.
    - `layoutTargets`, `hitTest`, `magnetSnap`; closed `transition` (tagged timers, context advance on layout change, Start/Stop/Pause/Recentre, PLACE routing); fixed Line/Undo/Export controls share the native operations.
    - Paired: 7.1. _Requirements: R7.2–R7.4, R8.1, R8.5–R8.8, R12.5, R13.5, R13.9_
  - [ ] 6.3 Runtime pipeline [impl]
    - Owns: `apps/web/src/pipeline/**`.
    - `createRuntimePipeline`: logged audio-clock anchor, `PointerSample` from `HeadStep` + layout, frames → gate → classify → burst → `fuseCandidate`, one decision per candidate, per-hop readings sink; no Profile, no commands.
    - Paired: 7.2. _Requirements: R1.14, R3.4, R3.6, R3.8, R4.11, R13.6, R13.7, R14.5–R14.7, R17.1_
  - [ ] 6.4 Mic and camera adapters [impl]
    - Owns: `apps/web/src/{audio,camera}/**`.
    - Mic (AEC/NS/AGC off, 16 kHz, capture-only worklet, stall watchdog), camera (640×480@30, newest frame wins), pure `resultToFaceFrame`, array sources; globals only inside `start()`; stop ends all tracks.
    - Paired: 7.2. _Requirements: R3.1, R3.8, R12.2–R12.6, R13.1, R13.2, R13.13_
  - [ ] 6.5 Vendored vision runtime and build [impl]
    - Owns: `apps/web/public/vendor/**`, `tools/vision-patch/**`, `apps/web/vite.config.ts` (extends 1.1).
    - Checked-in patched `@mediapipe/tasks-vision@1.2.3` and model (H4 provenance), no postinstall; `npm run build` verifies the pin manifest, runs Vite, then the 7.3 checks; CSP `connect-src 'self' blob:`, `script-src 'self' 'wasm-unsafe-eval'`.
    - Paired: 7.3. _Requirements: R16.1–R16.3_
  - [ ] 6.6 Hosting headers (Coordinator) [impl]
    - Owns: `apps/web/vercel.json`.
    - Same CSP headers, build command `npm run build`, analytics off.
    - Paired: 19.2. _Requirements: R16.3, R16.5_
  - [ ] 6.7 Minimal calibration flow and shell [impl]
    - Owns: `apps/web/src/calibration/{controller,silence}.ts`, `apps/web/src/storage/{profile,store}.ts`, `apps/web/src/ui/{screens,start}.ts`, `apps/web/src/{app,main}.ts`.
    - One start gesture, then calibration (silence, Neutral_Pose, three sounds, one retry, no skip, banner); validated Profile store; Voice Studio with cursor, fixed Line/Undo/Export, indicators, notice, 1366×768 without scroll. A1: word entry, the three Enrollments, the Distinctness_Check and the unverified/legacy banners replace the Day-1 three-sound step in 21.2 (extends this task).
    - Paired: 7.4. _Requirements: R1.2–R1.12, R1.14, R7.1, R12.2, R12.3, R12.7, R12.8_

- [ ] 7. Day 1: web tests and slice proof
  - [ ] 7.1 Drawing, layout, session tests [test]
    - Owns: `apps/web/e2e/unit/{draw,layout,session,cursor}*.test.ts`.
    - A–B distance at `SHAPE_MIN_PX ± 1`; stale tags ignored; equal-geometry resize is a no-op.
    - **P17, P18, P19, P20, P21, P22, P23** — R7.2, R7.3, R8.1–R8.8, R9.3–R9.10, R13.5
  - [ ] 7.2 Pipeline and adapter tests [test]
    - Owns: `apps/web/e2e/unit/{pipeline,clock,join,frameSource,cameraSource,resultToFaceFrame}*.test.ts`.
    - Clock gap, drift, backlog; no Profile gives zero events; no `getUserMedia` at load; recorded landmarker JSON (matrix direction, IOD 33/263, blendshape names, malformed face).
    - **P8, P28, P29, P32, P36** — R1.14, R3.1, R3.6, R3.8, R12.2, R12.4, R12.5, R13.1, R13.2, R14.5–R14.7
  - [ ] 7.3 Vendor-hash, egress, credit checks [test]
    - Owns: `tools/harness/{check-vision-egress.mjs,check-vendor-hashes.mjs,check-credits.mjs}`, `tools/harness/test/{egress,hash,credits}*.test.mjs`.
    - Fail on `odml.pa.googleapis.com` or any off-origin URL in vendor output, on unexpected hashes, on a credited function without `// credit:`; negative controls; runs in the Day-1 build.
    - _Requirements: R6.7, R16.2, R16.5_
  - [ ] 7.4 Calibration, store, screen tests [test]
    - Owns: `apps/web/e2e/unit/{calibrationController,stores,screens}*.test.ts`.
    - Silence first; face <80% saves no pose; one retry then no Profile; no raw samples kept; delete leaves none; no skip path. A1: Enrollment, word and verification cases are tested in 21.5 (extends this file's `calibrationController*` and `stores*`).
    - **P6** — R1.2–R1.12, R1.14, R12.7
  - [ ] 7.5 Day-1 slice proof [test]
    - Owns: `apps/web/e2e/unit/slice.test.ts`, `apps/web/e2e/{slice,png}.spec.ts`, `apps/web/e2e/fixtures/png-bench.html`.
    - Node: test Profile and array sources drive the real pipeline and session: `ah` at A and B commits a Line, Undo removes it, a second Line commits. Chromium: real-face fixture through the production camera adapter → head pointer → fused `ah` (and a closed-jaw negative); PNG pixels decoded and compared, also after Undo. A missing component fails.
    - _Requirements: R5.8, R8.1, R9.3, R9.5, R9.8, R9.10, R13.1, R14.5_

- [ ] 8. Checkpoint - Day 1 slice
  - Ensure all tests pass: `scripts/gate.sh` READY for 1.1–7.5. The owner's laptop run and T1 smoke are owner items (Notes).

- [ ] 9. Undo, redo, history
  - [ ] 9.1 History model [impl]
    - Owns: `apps/web/src/draw/model/history.ts`.
    - Two stacks, one entry per completed shape; `undoBatch(n, revision)` (stale revision changes nothing); `redo` restores the exact batch; a new shape clears redo; strip model, chain timer; highlight never in the PNG.
    - Paired: 14.1. _Requirements: R9.8, R?-undo-history_

- [ ] 10. Clutch and command table
  - [ ] 10.1 Pointer clutch machine [impl]
    - Owns: `packages/vj-vision/src/clutch.ts` (extends 1.4).
    - Pure step over Tracking/Held/Reanchor/SafetyHold/Rest/Inactive. Held freezes the point; Reanchor waits for a stable pose (`REANCHOR_*`), then continues from the held point with a new offset (zero first delta, filters reset); timeout returns to Held or Rest; neck-margin warning at `NECK_WARN_DEG`; Rest auto-return.
    - Paired: 14.2. _Requirements: R13.3, R13.6–R13.9, R?-clutch_
  - [ ] 10.2 CLUTCH and CANCEL fusion [impl]
    - Owns: `packages/vj-fusion/src/fusion.ts` (extends 4.2).
    - `ee`/`oo` need motion on any mouth channel; in Held a control command targets `ResumeClutch` without hit-test or latch; face, audio, context and lockout checks stay.
    - Paired: 14.2. _Requirements: R14.3, R14.4, R14.6, R14.7, R?-clutch, R?-command-table_
  - [ ] 10.3 Command table and routing [impl]
    - Owns: `apps/web/src/core/{commandTable,history}.ts`, `apps/web/src/core/session.ts` (extends 6.2).
    - Pure `resolve(state, command, source, target)` implementing the cd table (every state × `ah`, `ee`, `oo`, silent confirm); `oo` layers: Reanchor(Held) → Held, Held → Reanchor, overlay, preview, undo one. Held keeps A; Rest drops A, keeps ink. Native controls share the operations.
    - Paired: 14.1. _Requirements: R8.1–R8.4, R9.6, R10.7, R?-command-table, R?-clutch, R?-undo-history_
  - [ ] 10.4 Toolbar, overlays, history strip, listen card [impl]
    - Owns: `apps/web/src/ui/{toolbar,overlay,statusDock,listen}.ts`, `apps/web/src/ui/screens.ts` (extends 6.7).
    - Toolbar (Lock/Release, Menu, Undo, Redo, History, Export, Pause, Stop) ≥ `MIN_TARGET_PX`; Menu cells; History panel with one confirmed "back to mark"; anchor marker and head-direction ghost (not colour alone); listen card (label, per-class bars, ticker, dB/YIN/SFM), one paint per animation frame.
    - Paired: 14.4. _Requirements: R4.11, R8.5–R8.8, R11.4, R?-clutch, R?-undo-history, R?-heard-feedback_

- [ ] 11. Mouth classifier and Voice-Rest
  - [ ] 11.1 Personal mouth classifier [impl]
    - Owns: `packages/vj-vision/src/mouth.ts` (extends 1.4).
    - 11 features (geometry over IOD + 8 blendshapes); nearest centroid over rest, ah-shape, ee, oo, talk, smile; reject beyond `MOUTH_REJECT_FACTOR` × p95; filtered score with hysteresis, min open, rise limit, talk blocking, quality gates; post-training confusion check.
    - Paired: 14.2. _Requirements: R10.4, R14.3, R14.4, R?-mouth-classifier_
  - [ ] 11.2 Voice-Rest detector [impl]
    - Owns: `packages/vj-fusion/src/jaw.ts` (extends 1.4).
    - Silent open–close = PLACE (source mouth) with `ARM_FRACTION`, `JAW_*` timing; over-long stays rejected until closure; speech veto (`VETO_*`) as `locked-out`/`speech-veto`; audio gaps never settle; face loss or work-zone exit cancels.
    - Paired: 14.2. _Requirements: R10.2–R10.6, R14.3, R?-mouth-classifier_
  - [ ] 11.3 Wire mouth, Voice-Rest, mode [impl]
    - Owns: `apps/web/src/calibration/{mouth,voiceRest}.ts`, `apps/web/src/core/inputMode.ts`, `apps/web/src/camera/sample.ts` (extends 6.4), `apps/web/src/pipeline/**` (extends 6.3).
    - Mouth takes with progress and retry; composite Profile validates mouth model and Voice-Rest readiness; exactly one Input_Mode; history cleared on mode change or pause; mouth features ride an additive `FaceFrame` field, `HeadSample` JSON unchanged.
    - Paired: 14.4. _Requirements: R1.14, R10.1–R10.3, R10.7, R14.4, R?-mouth-classifier_

- [ ] 12. Rain-proof audio
  - [ ] 12.1 Voiced-run segmentation [impl]
    - Owns: `packages/vj-dsp/src/{gates,command}.ts` (extends 3.2).
    - `ONSET_HOPS` strong hops start a run, energy + YIN hold keep it, `END_CONFIRM_HOPS` end it; no force-close (past `BURST_MAX_HOPS`: reject once, quarantine until closure); features on held hops only; independent veto stream.
    - Paired: 14.3. _Requirements: R4.3–R4.8, R14.1, R14.2, R?-rain-segmentation_
  - [ ] 12.2 Room floor, relative SFM, teaching path [impl]
    - Owns: `packages/vj-dsp/src/{noiseFloor,calibration}.ts` (calibration extends 3.3).
    - Floor ring of idle hops (p70, EMA rise, immediate fall). Veto when M ≥ B − `SFM_REL_MARGIN` only if the background qualifies, else log `sfm-skipped`. Teaching runs the same segmenter and rules (model-free checks, no teaching-only thresholds) and shows specific reasons.
    - Replaces the Day-1 absolute `SFM_VETO` = 0.5 (250–3500 Hz) with the room-relative check and removes the `SFM_VETO` constant from the constants module and manifest.
    - A1: the same segmenter and rules serve Enrollment Takes (`createTakeSegmenter` in 21.1, R1.16).
    - Paired: 14.3. _Requirements: R1.4–R1.7, R1.15, R1.16, R4.2, R4.5, R?-rain-segmentation_

- [ ] 13. Live "what is heard"
  - [ ] 13.1 Heard model and HUD [impl]
    - Owns: `apps/web/src/hud/**`.
    - `heardStep`: tentative label (`HEARD_HOPS`, `HEARD_CONSENSUS_HOPS`), signal tier, per-class posteriors, result hold, `TICKER_ROWS` with an actionable reason per `Rejection`; independent of acceptance. `computeHud` (120 s Active_Time; warn above 10 commands/min or 10% open).
    - Paired: 14.4. _Requirements: R4.11, R15.1–R15.3, R?-heard-feedback_

- [ ] 14. Day 2 tests
  - [ ] 14.1 History and command-table tests [test]
    - Owns: `apps/web/e2e/unit/{history,commandTable,inputMode}*.test.ts`.
    - n commits then n undos is blank; redo restores the exact batch; new shape clears redo; stale revision; counts 5 → 5 → 4 → 4 → 1 → 4 → 3 → 4 (cd). Each table cell has one result; same ID twice acts once; layout change between onset and settle.
    - **P19, P22, P24, P?-history, P?-command-table** — R8.1–R8.4, R9.8, R10.2, R10.3, R10.7, R?-undo-history, R?-command-table
  - [ ] 14.2 Clutch, mouth, Voice-Rest tests [test]
    - Owns: `packages/{vj-vision,vj-fusion}/test/{clutch,mouth,jaw}*.test.ts`.
    - First displayed point after release equals the held point (≤1 CSS px); face loss while Held keeps A; Reanchor timeout 7000 ms; jaw 249/250/600/601 ms; veto lead 300 ms; negative mouth classes reject.
    - **P?-clutch-nojump, P?-mouth, P25, P27, P30, P33** — R10.2–R10.6, R13.3, R13.6–R13.9, R14.3, R14.4, R14.7, R?-clutch, R?-mouth-classifier
  - [ ] 14.3 Rain-proof audio tests [test]
    - Owns: `packages/vj-dsp/test/{segment,noiseFloor,sfm,teach}*.test.ts`.
    - 40 held hops + 6 rain hops without YIN: rejected once at hop 41; noise without two strong hops gives 0 bursts; B = 0.75 gives threshold 0.65; teaching in synthetic rain (floor −43 dB, gate open ≈54%) accepts 5/5 generated vowels as Takes (A1: segmentation only; Take consistency is tested in 21.4); silence and ambient give zero events.
    - **P?-segmentation, P?-sfm-relative** — R1.4–R1.7, R1.16, R4.2–R4.9, R14.1, R14.2
  - [ ] 14.4 Feedback and toolbar tests [test]
    - Owns: `apps/web/e2e/unit/{heard,hud}*.test.ts`, `apps/web/e2e/{clutch,listen}.spec.ts`.
    - Heard label independent of acceptance; a reason text for every `Rejection`; toolbar ≥70 px and keyboard operable without a camera; live region once per transition; one paint per frame.
    - **P35** — R4.11, R8.5–R8.8, R10.6, R15.1, R15.2, R?-heard-feedback

- [ ] 21. Sound enrollment (A1: Chosen_Words, DTW template matcher; owner-approved `docs/spec-debate/DESIGN-sound-enrollment.md`)
  - [ ] 21.1 Template matcher, enrollment logic, profile v3, constants [impl]
    - Owns: `packages/vj-dsp/src/{dtw,enrollment,templateMatcher}.ts`, `packages/vj-dsp/src/{constants,types,credits}.ts` (extends 1.3), `packages/vj-dsp/src/profile.ts` (extends 3.3), `packages/vj-dsp/src/calibration.ts` (extends 3.3, 12.2), `packages/vj-dsp/src/{gates,command}.ts` (extends 3.2, 12.1), `packages/vj-dsp/src/index.ts` (extends 1.4), `packages/vj-contracts/src/index.ts` (extends 1.2).
    - New files (not stubbed in 1.4): `dtw` (CMN, band-limited DTW_Distance with Euclidean cost, `commandDistance`); `enrollment` (`stepEnrollment` consistency and third-Take arbitration, `closeEnrollment`, `finalizeCommand`, intra and leave-one-out distances, `rejectBasis`/`rejectThreshold` credited, `distinctnessCheck`, `validateWords`, `createTakeSegmenter`, `enrollFromSignal`); `templateMatcher` (`commandDistances`, `matchCandidate`: `unknown-sound` then `ambiguous`, ties to the lowest index).
    - Extends: constants manifest (enrollment/matcher group, `CAPTURE_TIMEOUT_MS` 15000, `TEACH_BURSTS` removed, `TUNABLES`/`TUNING_STEP` entries), `REJECTION_ORDER` (`unknown-sound`, `ambiguous`; `inconsistent-take` outside it) and `CREDITED_FUNCTIONS`; closed `Rejection` set in contracts; Profile schema 3 (`ProfileV3`, `usesTemplates`, Chosen_Word in `classes[i].label`, `templates`, `verified`; parse total, schema 2 still read, never rewritten); `finalizeProfile` for Enrollment drafts, `calibrationMaxDurationMs` (53 s / 104 s); `effectiveBurstParams` (700 ms limit for schema 3) and `createBurstTracker` calling `matchCandidate` for schema 3, Gaussian path unchanged for schema 2.
    - Paired: 21.4. _Requirements: R1.1, R1.4–R1.11, R1.16–R1.21, R2.1, R2.5, R14.1, R14.2, R14.10, R18.2, R20.1–R20.10, R21.1–R21.5_
  - [ ] 21.2 Enrollment runner, verification round, enrollment UI, word entry [impl]
    - Owns: `apps/web/src/calibration/{enroll,verify}.ts`, `apps/web/src/ui/enroll.ts`, `apps/web/src/calibration/controller.ts` (extends 6.7), `apps/web/src/storage/{profile,store}.ts` (extends 6.7), `apps/web/src/ui/screens.ts` (extends 6.7, 10.4).
    - `createEnrollmentRunner` (Takes from `createTakeSegmenter`, Capture_Window per R1.5, countdown and rest), `planVerification`, `resolvePrompt`, `verificationVerdict`, `commandSourcesEnabled`, `createVerificationRound`; `wordEntryView`, `enrollView` (word ≥ 32 px), `rejectionMessage`, `distinctnessMessage`; controller runs word entry, three Enrollments (one restart, no Profile on a second failure), Distinctness_Check, saves schema 3 with `verified` false, `reenroll` of one Command, `verify`; store loads schema 2 and 3 without writing; screens show the word, progress, rejection text, the verification result and the unverified and legacy banners.
    - Paired: 21.5. _Requirements: R1.1, R1.4–R1.12, R1.14, R1.16–R1.21, R2.1, R2.5–R2.10, R8.7, R12.7, R21.4, R21.5_
  - [ ] 21.3 Pipeline uses the template matcher [impl]
    - Owns: `apps/web/src/pipeline/**` (extends 6.3, 11.3), `apps/web/src/core/session.ts` (extends 6.2, 10.3), `apps/web/src/hud/**` (extends 13.1), `apps/web/src/app.ts` (extends 6.7).
    - `createRuntimePipeline` takes the Profile and `allowUnverified`; schema 3 uses `matchCandidate` and `effectiveBurstParams`, schema 2 the Gaussian_Fallback, no Profile or unverified (outside verification) gives no command source; `PipelineEvent` rejection carries `heard` (`nearest`, `second`); `setTuning` accepts `D_REJECT_FACTOR` and `MARGIN_FACTOR`. `profileState` (none, unverified, verified, legacy) drives the session: Voice Studio closed while unverified. HUD ticker text from `rejectionMessage`. `app.ts` builds the verification pipeline with `allowUnverified`.
    - Paired: 21.5. _Requirements: R1.14, R2.6, R2.10, R8.7, R14.1, R14.2, R14.10, R18.2, R20.2–R20.7, R21.4_
  - [ ] 21.4 Enrollment, matcher, profile v3 tests [test]
    - Owns: `packages/vj-dsp/test/{dtw,enrollment,templateMatcher}*.test.ts`, `packages/vj-dsp/test/constants*.test.ts` (extends 2.1), `packages/vj-dsp/test/{command,rejection}*.test.ts` (extends 5.1), `packages/vj-dsp/test/{calibration,profile,separability}*.test.ts` (extends 5.2).
    - Synthetic words (smooth c1..c12 trajectories, 15–70 Frames; repeats within `CONSIST_ABS`/4 noise and ±20% stretch; different word kept only if far); boundaries at 699/700/701 ms, matcher equal-to-threshold and equal-to-margin, `rejectBasis` equal and just below the nearest distance. Constants test covers the new group; `rejection*` covers the new closed set and order; `calibration*` replaces 29000 ms by 53000 / 104000 ms (≤ 55 s / 105 s); `profile*` covers schema 3 and schema 2 unchanged.
    - **P39, P40, P41, P42, P43, P44, P45, P46, P47, P48, P49, P50, P51** — R1.1, R1.8, R1.17–R1.21, R2.1, R2.5, R20.1–R20.6, R20.10
    - **P55, P56, P57, P58** — R1.9–R1.11, R1.16, R14.1, R20.7, R21.1–R21.5
    - **Edited: P4, P5, P6, P7, P26** — R1.5, R1.6, R1.7, R1.8, R1.10, R1.11, R2.2, R2.4, R12.7, R14.1, R14.2
  - [ ] 21.5 Enroll, verify, pipeline, store tests [test]
    - Owns: `apps/web/e2e/unit/{enroll,verify}*.test.ts`, `apps/web/e2e/unit/pipeline*.test.ts` (extends 7.2), `apps/web/e2e/unit/{calibrationController,stores}*.test.ts` (extends 7.4), `apps/web/e2e/unit/slice.test.ts` (extends 7.5), `apps/web/e2e/unit/{heard,hud}*.test.ts` (extends 14.4).
    - Fake runner and sources: R1.7 restart then no Profile; a Take that fails the distance is never accepted whichever Command is prompted (R1.20, example level); R1.12 delete removes words and Templates; R2.5 re-enrollment then a repeat check; R2.7 tick or cross per prompt; pass rule 8/9 with 0 wrong; schema 3 unverified gives no command source outside verification; schema 2 loads with no write; pipeline rejects `unknown-sound` and `ambiguous` with a message naming a Chosen_Word; the slice builds its schema 3 Profile through `enrollFromSignal`, marked verified; heard/hud have a text for every `Rejection`, including the new ones.
    - **P52, P53, P54, P59** — R1.14, R1.18, R2.6, R2.8–R2.10, R8.7
    - **Edited: P28, P6** — R1.10, R1.11, R12.7, R14.5, R14.10

- [ ] 22. Project files (R25; owner-authorised 2026-12-01, `docs/spec-debate/v6/DECISION-project-files.md`; task number 22 is free, R22 is Words mode)
  - [ ] 22.1 Project document, store, load and autosave [impl]
    - Owns: `apps/web/src/storage/project.ts`, `apps/web/src/model/index.ts` (extends 1.4), `apps/web/src/core/session.ts` (extends 6.2, 10.3, 21.3), `apps/web/src/app.ts` (extends 6.7, 21.3), `apps/web/src/ui/screens.ts` (extends 6.7, 10.4, 21.2), `apps/web/src/draw/model/operations.ts` (extends 6.1), `apps/web/src/ui/overlay.ts` (extends 10.4), `scripts/gate.sh` (Coordinator-owned; supporting fix for runner selection), `apps/web/e2e/unit/projectFiles.test.ts`, `apps/web/e2e/projectFiles.spec.ts`.
    - Implements design "Project files (R25)": `ProjectDocument` with `draw: { ink: ProjectInk }`, `createProject`, `parseProject`, `serializeProject`, `createProjectStore` (with `discardUnreadable(): void`), keys `ghostbrush.project` and `ghostbrush.project.previous`, `PROJECT_LIMITS` (engineer-proposed guardrails), the `load-project` UiAction (`{ kind: 'load-project', draw: DrawState }`) and its reducer reset, the save, open, restore and autosave flows, the status texts and the settings-area controls. Amendments: `operations.ts` and `overlay.ts` compute bounds of large geometry by iteration (R25.6); Open Project is also wired in startup Settings and `load-project` has no screen precondition (R25.4, R25.12); autosave keeps failed work pending and re-arms it after a discard (R25.8, R25.10); the status panel wraps (R25.9). Limits are unchanged. The runner selection in the Rules section applies to this task. No sub-task is marked complete by this edit; the coordinator runs the gate. The reducer keeps imported Operations as the new undoable history. The UI never touches raw storage; it calls the store only. Owner-requested: the two test paths are listed in this Owns line only, so the gate sees the paired test change. Ownership of those paths stays with Kiro (`vj-test-builder`) under 22.2. Codex must never edit those two paths, and this implementation task must not edit them.
    - Paired: 22.2 (the gate runs 22.1 only after 22.2 passes, so 22.2 is in the later wave 22). _Requirements: R12.7, R25.1–R25.12_
  - [ ] 22.2 Project file tests [test]
    - Owns: `apps/web/e2e/unit/projectFiles.test.ts`, `apps/web/e2e/projectFiles.spec.ts`.
    - Acceptance conditions, each a test case:
      - Round trip: `parseProject(serializeProject(p))` equals `p`, and serializing again gives the same string (property, `numRuns: 100`, seed 20261129).
      - Parse totality: random strings and byte sequences never throw; each returns `ok` or an error naming a field (property).
      - Limits at the boundary: 10 485 760 bytes accepted and 10 485 761 rejected; 10 000 Operations accepted and 10 001 rejected; 200 000 points accepted and 200 001 rejected, raw strokes counted; raw depth 1 accepted and depth 2 rejected.
      - Rejected inputs with one named field each: `NaN`, `Infinity`, `1e400`, format other than `ghostbrush`, version 2, an unknown Operation kind, a colour outside R9.9, a width outside the presets.
      - Failed open (any check) leaves the draw, history, autosave value and recovery value unchanged (snapshot compare).
      - Open writes the recovery snapshot before `load-project`; a failing recovery write aborts the open.
      - `load-project` sets Tool and Phase to Move, empties history and redo, clears overlay and preview, and a command issued before the load (old context) changes nothing.
      - Imported coordinates equal the file's coordinates exactly; a canvas-size mismatch shows a warning naming both sizes.
      - Save and Open are disabled in Armed and Preview, and enabled after cancel; the draft is not discarded. Restore is disabled in the same phases.
      - Save shows "Download started" and never "Saved".
      - Fake storage throws `QuotaExceededError`: `save` throws `quota`, and the UI status is not "saved".
      - Unreadable stored value: `load` throws `unreadable`, the value is byte-for-byte unchanged, autosave writes nothing until `discardUnreadable()` runs after confirmation, and recovery is never written by autosave.
      - A read error (`getItem` throws) throws `denied` or `unavailable`, never `null`.
      - `load-project` with a document: one Undo removes the imported final shape; redo is empty; the imported Operations are the history after the load.
      - `load-project` works with the camera off: the test runs in availability `stopped` and `waiting` on Voice Studio and expects the imported drawing in both.
      - `load-project` keeps a pending `media` tag; it clears pending `centre` and `export`.
      - Autosave during a draft: a committed Operation followed by a started Armed or Preview draft saves only the committed ink with phase Move; the draft samples and point A are not in the stored value, and the draft is still live after the save.
      - A colour or width change during a draft keeps every completed Operation in the autosave and in the drawing.
      - Startup with storage `null`: `load` returns `null` and `save` throws `unavailable`.
      - Restore with no recovery value: nothing changes and the status is "No previous drawing".
      - Debounce: five changes within 500 ms cause one write; `pagehide` flushes synchronously.
      - Startup restore lands in Move with an empty redo.
      - Negative control: changing one point of a stored stroke makes the comparison fail.
      - Chromium spec: Save Project produces a download named `<name>.ghostbrush.json`; Open Project with a file restores the same Operations; reload restores the autosave; all controls reachable by keyboard without a camera; Fixed_Control labels and positions unchanged; zero non-same-origin requests during save and open.
    - Covers 22.1. _Requirements: R12.7, R25.1–R25.12_

- [ ] 15. Checkpoint - Day 2
  - Ensure all tests pass: `scripts/gate.sh` READY for 9.1–14.4 and 21.1–21.5; settings frozen before held-out scoring.

- [ ] 16. Themes
  - [ ] 16.1 Light default, dark option [impl]
    - Owns: `apps/web/src/theme/**`, `apps/web/src/storage/settings.ts`.
    - Tokens for both themes via `data-theme`, light default; `CONTRAST_PAIRS`, `contrastRatio`; Resurrection_Header; decorative layer `aria-hidden`, never in the PNG; settings hold only `theme` and `reducedMotion`; `theme/` imports nothing from packages or pipeline.
    - Paired: 19.1. _Requirements: R11.1–R11.6, R12.7, R16.6, R?-themes_

- [ ] 17. Log, tuning, panels
  - [ ] 17.1 Owner log and tuning logic [impl]
    - Owns: `apps/web/src/{log,tuning}/**`.
    - Finite local log (ordered events, decisions, clock provenance, scalars only, local JSON export). `applyTuning` clamps to `TUNABLES`, logs `{tMs,name,old,new}` per changed value, commits once on release or keyboard commit; reset restores defaults; nothing persisted.
    - Paired: 19.1. _Requirements: R17.1, R17.2, R18.2–R18.4_
  - [ ] 17.2 Tuning panel and mounts [impl]
    - Owns: `apps/web/src/ui/{tuningPanel,mounts}.ts`, `apps/web/src/ui/screens.ts` (extends 10.4).
    - Collapsed panel with the R18.2 sliders (relative-SFM margin replaces the toggle; A1 adds `D_REJECT_FACTOR` and `MARGIN_FACTOR`, ranges from `TUNABLES`), keyboard operable, not in the PNG, reset; Input_Mode control, theme switch, HUD switch offer, export-log control.
    - Paired: 19.2. _Requirements: R10.1, R15.2, R17.2, R18.1, R18.2, R18.5, R?-themes_
  - [ ]* 17.3 Robustness_Test screen (P1) [impl]
    - Owns: `apps/web/src/robustness/**`, `apps/web/src/ui/mounts.ts` (extends 17.2).
    - RT1–RT6 with counters, `scoreRobustnessStep`, PASS/FAIL, top three reasons.
    - Paired: 19.4. _Requirements: R19.1–R19.7_

- [ ] 18. Evaluation tools
  - [ ] 18.1 Fixtures, evaluator, verdict, sweeps [impl]
    - Owns: `packages/vj-dsp/src/{wav,labelTrack,evaluation,verdict,sweep}.ts` (extends 1.4).
    - `decodeWav`, label-track parse/serialize, deterministic `evaluateFixture`, take separation, `ownerAcceptanceVerdict` (PENDING without `owner` report), sweeps on Tuning_Takes only, `deriveSeparabilityThreshold`. A1: `sweepTemplateParams` (DTW_BAND, CONSIST_*, DISTINCT_FACTOR, D_REJECT_FACTOR, MARGIN_FACTOR, MATCH_K) over Tuning_Takes and the Speech_Negative_Fixture, using 21.1 (wave order: after it).
    - Paired: 19.1. _Requirements: R2.3, R4.9, R4.10, R5.1–R5.7, R5.9, R20.9_

- [ ] 19. Day 3 tests and evidence
  - [ ] 19.1 Theme, log, tuning, evaluation tests [test]
    - Owns: `apps/web/e2e/unit/{contrast,themeImports,ownerLog,tuning}*.test.ts`, `packages/vj-dsp/test/{labelTrack,evaluation,verdict,sweep}*.test.ts`, `tools/harness/check-theme-imports.mjs`.
    - Measured ratios of every declared pair in both themes with negative controls; theme isolation covers fusion and contracts; a slider drag applies once, including `D_REJECT_FACTOR` and `MARGIN_FACTOR` (A1, clamped to `TUNABLES`); `exportJson` makes no request; `sweepTemplateParams` is deterministic and only reads Tuning_Takes.
    - **P12, P13, P14, P15, P34, P37, P38** — R2.3, R5.1, R5.2, R5.7, R5.9, R11.2, R11.6, R12.7, R17.1, R17.2, R18.2, R18.3, R18.4, R20.9
  - [ ] 19.2 Browser specs [test]
    - Owns: `apps/web/e2e/{egress,screens,latency,silence}.spec.ts`.
    - Production `dist` with production headers, ≥60 s with fake devices, Stop, page close: zero off-origin or derived-payload requests, CSP asserted. Both themes fit 1366×768; p95 Processing_Latency ≤100 ms; silence and ambient zero events; T1 rates.
    - _Requirements: R3.5, R3.6, R4.9, R7.1, R11.3, R12.8, R13.11, R16.3, R16.4_
  - [ ] 19.3 Replay, owner-test, V4 tools [test]
    - Owns: `tools/harness/{headReplay.mjs,owner-verdict.mjs,tune.mjs,owner-tests.mjs,v4-score.mjs,check-evidence.mjs}`, `tools/harness/test/{replay,verdict,ownerTests,v4,evidence}*.test.mjs`.
    - Node replay of `HeadSample` JSON and owner logs at `LATCH_LEAD_MS` 0/100/150 on one trace, then a fresh take; T1–T6 and V4 scoring, PENDING only while owner data is absent; submission check PENDING while `docs/evidence/demo/` has no PNG.
    - _Requirements: R5.8, R6.4, R6.6, R14.9, R17.3, R?-clutch, R?-mouth-classifier_
  - [ ]* 19.4 Robustness tests (P1) [test]
    - Owns: `apps/web/e2e/unit/robustness*.test.ts`.
    - RT1–RT6 thresholds (0, 0, ≤1, ≥9/10, ≤3 px p95, ≥3/4) with boundary cases.
    - _Requirements: R19.2–R19.7_

- [ ] 20. Final checkpoint
  - Ensure all tests pass: `scripts/gate.sh` READY for 1.1–19.3 and 21.1–21.5, typecheck clean, Vitest, fast-check and Playwright green; report verdict paths.

## Constants manifest

Module `packages/vj-dsp/src/constants.ts` (task 1.3). Initial values, unmeasured on the combined build. Steps: T1 performance/egress, T2 command accuracy, T3 pointer and click, T4 spurious commands, T5 task time/voice load, T6 fatigue, R Robustness_Test, V4 clutch/undo/audio + mouth test. [a–b] = tunable range.

- fixed (R6.3): SAMPLE_RATE_HZ=16000, FRAME_LENGTH=400, HOP_LENGTH=160, PRE_EMPHASIS=0.97, FFT_SIZE=512, MEL_FILTER_COUNT=26, CEPSTRUM_COUNT=12, VARIANCE_FLOOR_EPSILON=1e-3, VOICING_WINDOW_SAMPLES=640, YIN_LAG_MIN=40, YIN_LAG_MAX=200, SFM_MIN_HZ=250, SFM_MAX_HZ=3500.
- gate (R, T4, V4): ENERGY_OPEN_DB=8 [4–14], ENERGY_HOLD_DB=5 [2–10], YIN_OPEN=0.82 [0.78–0.90], YIN_HOLD=0.72 [0.65–0.77], ONSET_HOPS=2, END_CONFIRM_HOPS=6, BURST_MIN_HOPS=12, BURST_MAX_HOPS=40 (A1: Gaussian_Fallback; Profiles with Templates use ENROLL_BURST_MAX_MS = 70 hops, R14.1), VOICED_FRAC_MIN=0.6 [0.3–0.9], PRE_SILENCE_MS=300; (R) SFM_VETO=0.5 (Day-1 absolute median flatness, 250–3500 Hz; removed by 12.2).
- floor, relative SFM (R, V4): NOISE_WINDOW_MS=2000, NOISE_UPDATE_MS=100, NOISE_MIN_SAMPLES=100, NOISE_RING_HOPS=200, FLOOR_SEED_PERCENTILE=0.70, FLOOR_RISE_MS=1000, NOISE_WARN_DBFS=−50, SFM_REL_MARGIN=0.10, SFM_BASE_MIN=0.55, SFM_BASE_MAD_MAX=0.15, SFM_COVERAGE_MIN=0.80, SFM_BASE_MIN_SAMPLES=100.
- classifier (T2, T4): LABEL_MAJORITY=0.6, MEAN_POSTERIOR_MIN=0.75, D2_FACTOR=1.5 [1–3], D2_PERCENTILE=0.95, CONFIDENCE_THRESHOLD=0.5, COMMAND_LOCKOUT_MS=400 (A1: LABEL_MAJORITY, MEAN_POSTERIOR_MIN, D2_FACTOR, D2_PERCENTILE and CONFIDENCE_THRESHOLD apply to the Gaussian_Fallback only; Profiles with Templates use the enrollment/matcher group); (T1) STALL_TIMEOUT_MS=500.
- teaching (T2, V4): TEACH_MIN_USABLE_HOPS=6, TEACH_MIN_HOPS_PER_CLASS=50, TEACH_SAME_FAILURE_N=3, SILENCE_MS=2000, COUNTDOWN_MS=1000, REST_MS=2000, CAPTURE_TIMEOUT_MS=15000 (A1; was 7000: a Capture_Window holds up to ENROLL_TAKES accepted plus ENROLL_MAX_RETRIES rejected Takes; R1.6 bound 53 s without restart, 104 s with one restart per Enrollment), FACE_FOUND_MIN=0.8, SEPARABILITY_THRESHOLD=0.3 (Gaussian_Fallback only; replaced by the Tuning_Take value, R2.3), CALIB_QUICK_MAX_MS=60000, CALIB_TOTAL_MAX_MS=90000.
- enrollment/matcher (A1; T2 command accuracy, T4 spurious commands, R = RT4 re-test; sweeps on Tuning_Takes, frozen before Held_Out_Takes, R20.9; not live except where marked slider): ENROLL_MIN_CONSISTENT=4 [3–5], ENROLL_MAX_RETRIES=3 [1–5], ENROLL_BURST_MAX_MS=700 [400–1000] (T2), DTW_BAND=0.2 [0.1–0.4], CONSIST_FACTOR=1.8 [1.2–3], CONSIST_ABS=0.8 per Frame [0.3–2] (reset from the first owner session), DISTINCT_FACTOR=1.5 [1–3], MATCH_K=1 [1 or 2] (T2); D_REJECT_FACTOR=1.5 [1–3] and MARGIN_FACTOR=1.2 [1–2] (T2, T4, R; also Tuning_Panel sliders, R18.2). fixed: ENROLL_TAKES=5, VERIFY_PROMPTS=9 (3 per Command), VERIFY_PASS=8 (owner-approved), VERIFY_PROMPT_TIMEOUT_MS=5000 (proposed), ENROLL_WORD_MIN_PX=32 (R1.5).
- silent veto (T3–T5, V4): VETO_DB_MARGIN=3, VETO_YIN=0.72, VETO_HOPS=3, VETO_LEAD_MS=300.
- head (T3, R): YAW_RANGE_DEG=22 [15–35], PITCH_UP_DEG=10, PITCH_DOWN_DEG=14, TURN_LOCK_DEG=28, YAW_LOCK_MARGIN_DEG=6, ONE_EURO_MIN_CUTOFF_HZ=0.5 [0.1–2], ONE_EURO_BETA=0.05 [0–0.2], ONE_EURO_DCUTOFF_HZ=1, LEASH_PX=4 [0–10], MAGNET_PX=24 [0–24], MIN_IOD_PX=36, FACE_LOCK_MS=120, FACE_REST_MS=500, WORK_ZONE_REST_MS=1000, RECENTRE_HOLD_MS=1000, RECENTRE_TIMEOUT_MS=7000, CENTRE_TOLERANCE_PX=24; (T1) CAMERA_WIDTH=640, CAMERA_HEIGHT=480, CAMERA_FPS=30.
- clutch (V4, T3): REANCHOR_STABLE_MS=250, REANCHOR_SWING_DEG=3, REANCHOR_MIN_SAMPLES=5, REANCHOR_TIMEOUT_MS=7000, REST_RETURN_STABLE_MS=1000, NECK_WARN_DEG=12.
- fusion, clock (T1, T3): LATCH_LEAD_MS=100 (swept 0/100/150), POSITION_HISTORY_MS=1000, LATCH_HOLD_MS=100, MOUTH_WINDOW_MS=200, CHANNEL_MOTION_FRACTION=0.25, POINTER_FRESH_MS=120, FACE_LOOKAHEAD_GRACE_MS=120, AUDIO_BACKLOG_MAX_MS=100, SAMPLE_GAP_TOLERANCE=0, WORKLET_BATCH_SAMPLES=160, AUDIO_ANCHOR_OBSERVATIONS=3, AUDIO_ANCHOR_BRACKET_MAX_MS=2, AUDIO_ANCHOR_REFRESH_MS=1000, AUDIO_ANCHOR_MAX_DELTA_MS=10; ring capacities derived (history × rate + 1).
- mouth (V4, T3): MOUTH_OPEN_S_ON=0.20 (2 frames), MOUTH_OPEN_S_OFF=0, MOUTH_OPEN_MIN_MS=100, MOUTH_RISE_MAX_MS=250, TALK_TOGGLES=3, TALK_WINDOW_MS=1500, TALK_BLOCK_MS=1000, HEAD_SPEED_MAX_DPS=90, MOUTH_MIN_IOD_PX=60, MOUTH_ANGLE_MAX_DEG=35, MOUTH_REJECT_FACTOR=1.5, MOUTH_MEDIAN_FRAMES=3, MOUTH_MIN_FRAMES_PER_CLASS=50, MOUTH_CONFUSION_MAX=0.10.
- Voice-Rest (T3–T5): ARM_FRACTION=0.5, RESET_FRACTION=0.25, JAW_MIN_MS=250, JAW_MAX_MS=600, JAW_RESET_HOLD_MS=100.
- history, feedback (V4, T5): UNDO_CHAIN_MS=3000, HISTORY_THUMBS=5, HEARD_HOPS=5, HEARD_CONSENSUS_HOPS=2, HEARD_RESULT_HOLD_MS=1500, TICKER_ROWS=3, TICKER_TTL_MS=12000.
- HUD (T5, T6): HUD_WINDOW_MS=120000, HUD_COMMANDS_PER_MIN=10, HUD_OPEN_FRACTION=0.10.
- UI, theme (T5): MIN_TARGET_PX=70, SHAPE_MIN_PX=40, STAGE_MIN=1366×768, PNG_SAVED_MS=3000, CONTRAST_TEXT=4.5, CONTRAST_LARGE=3, DEFAULT_THEME=light.
- Removed: ENERGY_HYST_DB (= open − hold) and BURST_STUCK_MS (replaced by 12.1). SFM_VETO=0.5 stays for Day 1 and is removed by 12.2. TEACH_BURSTS (replaced by ENROLL_TAKES, 21.1).

## Notes

- Owner items, not coding tasks: Day-1 laptop run; T1–T6 and V4 sessions (R5.3–R5.5, R13.11, R14.9 stay unproven until then; proxy fixtures are regression evidence only); owner PNG in `docs/evidence/demo/`; submission video. Cut order: requirements.md Introduction. Dropped for size: advanced range setup (R1.13), WAV-marker tool (R3.7).
- Open, needs an owner decision: R1.6 arithmetic omits `COUNTDOWN_MS` (3 × 1000 ms); adding it gives 56 s against the 55 s limit (design.md `calibrationMaxDurationMs`).
- Open, to confirm: schema 2 Profiles skip the Verification_Round and load on the Gaussian_Fallback with a banner (R2.10, R21.4).
- Open, to confirm: Profiles with Templates use a 700 ms maximum burst (`ENROLL_BURST_MAX_MS`) instead of 400 ms (R14.1).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["1.4", "2.2"] },
    { "id": 3, "tasks": ["2.1", "3.1", "4.1", "4.2", "6.1"] },
    { "id": 4, "tasks": ["3.2", "5.3", "6.2", "6.4", "6.5"] },
    { "id": 5, "tasks": ["3.3", "5.1", "6.3", "7.1", "7.3"] },
    { "id": 6, "tasks": ["5.2", "6.6", "6.7", "7.2"] },
    { "id": 7, "tasks": ["7.4", "7.5"] },
    { "id": 8, "tasks": ["8"] },
    { "id": 9, "tasks": ["9.1", "10.1", "10.2", "11.1", "12.1", "13.1"] },
    { "id": 10, "tasks": ["10.3", "11.2", "12.2"] },
    { "id": 11, "tasks": ["10.4", "11.3", "14.1", "14.2", "14.3", "21.1"] },
    { "id": 12, "tasks": ["14.4", "21.2", "21.4"] },
    { "id": 13, "tasks": ["21.3"] },
    { "id": 14, "tasks": ["21.5"] },
    { "id": 15, "tasks": ["15"] },
    { "id": 16, "tasks": ["16.1", "17.1", "18.1"] },
    { "id": 17, "tasks": ["17.2", "19.1", "19.3"] },
    { "id": 18, "tasks": ["17.3", "19.2"] },
    { "id": 19, "tasks": ["19.4"] },
    { "id": 20, "tasks": ["20"] },
    { "id": 21, "tasks": ["22.1"] },
    { "id": 22, "tasks": ["22.2"] }
  ]
}
```

## Traceability gaps

Pending requirements revision; the requirements run should add or map these.

- `R?-clutch`: Held, Reanchor, no-jump resume, neck-margin warning. Touches R13.3 (absolute mapping gains a re-anchor offset), R13.6–R13.8, glossary Rest_State.
- `R?-command-table`: `Command = PLACE | CLUTCH | CANCEL` (`ee` is no longer MENU), toolbar menu button, Voice-Rest confirm per row. Touches R8.2–R8.4, R10.7, R14.4, R14.8, glossary (Command, Contracts, Fusion_Library, Vision_Library).
- `R?-undo-history`: two stacks, redo, "back to mark", chain, strip. Extends R9.8.
- `R?-heard-feedback`: live label, bars, ticker with reasons, independent of acceptance. Extends R4.11.
- `R?-rain-segmentation`: voiced-run segmentation, relative SFM, teaching on the same path. Changes R4.2, R4.5, R4.6 (force-close removed), R14.1, R14.2, R18.2 (SFM toggle), R1.4–R1.7.
- `R?-mouth-classifier`: personal classifier with negative classes. Changes R1.6 (≤30 s becomes quick ≤60 s, total ≤90 s), R10.3, R14.3, R14.4.
- `R?-themes`: light default, dark option, measured contrast in both. Extends R11.2.
- design.md: new `P?-clutch-nojump`, `P?-history`, `P?-command-table`, `P?-segmentation`, `P?-sfm-relative`, `P?-mouth`; R18.3 (apply on commit), R3.6 (anchor), R16.1/R16.2 (vendored, no postinstall). To save bytes, design.md should point to the Constants manifest above instead of repeating its table.

## Decision log

| Change | Source |
|---|---|
| Four packages, `@vj/fusion` kept, contracts type-only, Owns per module map | BUILD-ROOM (owner 30/11); ARCHITECTURE-v2 §4, ADR-008; review-v2 #1, #4 |
| Thin slice first, waves, stubs before tests | ARCHITECTURE-v2 §9; review-v2 #12 |
| Gate: Owns ⊆ changed, paired tests exist; format parsed by `gate_scope.py` | ARCHITECTURE-v2 §5; review-v2 #2 |
| `ee` = CLUTCH, `oo` = CANCEL, `ah` = PLACE, menu button, silent confirm | BUILD-ROOM (owner 30/11); cd command table; PROMPT-v4 decision 1 |
| Clutch states, no-jump resume (absolute mapping + offset), neck margin | cd reducer; kc §3.1; PROMPT-v4 #2; ARCHITECTURE-v2 §3 |
| Two-stack undo, redo, history, back to mark, chain | cd undo section; kc §2; PROMPT-v4 #5; ga |
| Voiced-run segmentation, floor ring, relative SFM, teaching on same path | cd rain section; PROMPT-v4 #3; BUILD-ROOM rain diagnosis |
| Personal mouth classifier, negative classes | km; PROMPT-v4 #6 |
| "What is heard", listen card, toolbar | ga; cd; PROMPT-v4 #4 |
| Light default, dark option, measured contrast | BUILD-ROOM (owner 30/11); MULTIMODAL-REVISE3 |
| One constants module with steps; scheduling constants | ARCHITECTURE-v2 §2; review-mm #10; review-v2 #6; cd, km tables |
| Vendored patched MediaPipe, hash/egress checks, `vercel.json` | ARCHITECTURE-v2 §7, ADR-013; review-v2 #11 |
| Slice test without probe hook; Owns on every sub-task, disjoint per wave; checkpoints without questions | review-mm #1, #6, #7, #13; ARCHITECTURE-v2 §5 |
| Advanced range, WAV marker dropped | MULTIMODAL-REVISE3 size rule; cut order |
| Sound enrollment: block 21 (21.1–21.5) between 14 and checkpoint 15 to keep IDs stable; later edits to earlier files through `(extends N.M)` Owns; constants group, `CAPTURE_TIMEOUT_MS` 15000, `TEACH_BURSTS` removed; Day-1 29 s bound superseded | AMEND-enrollment.md; DESIGN-sound-enrollment.md; requirements R1.6, R20, R21; design.md |
| Project files: save as download, open with recovery snapshot, debounced local autosave; R25 (R22 taken by Words mode); block 22 | DECISION-project-files.md (owner 2026-12-01); requirements R12.7 exception |
| Final R25 sync: startup Open Project, load without media, pending autosave retry and re-arm, other-tab autosave kept paused, iterative bounds, wrapping status panel, gate browser config and `--no-review` wording | SPEC-SYNC-PROPOSAL (docs/spec-debate/v6); owner instruction to finish the spec sync |

**Sizes (estimates; the shell was unavailable, so nothing was measured).** tasks.md ≈ 36,000 bytes (±4,000, from line lengths; above the 30 KB aim because the constants manifest alone is ≈ 5 KB). requirements.md plus design.md ≈ 90,000 bytes (115,497 total in ARCHITECTURE-v2 minus the previous tasks.md, ≈ 25,000). Verify with `wc -c .kiro/specs/vocal-joystick/*.md`; the three files must total ≤ 90,000, so requirements.md and design.md must shrink to ≈ 54,000 together.
