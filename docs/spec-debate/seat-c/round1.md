# Seat C — Round 1 (architecture and testability)

**Verdict:** needs changes. DSP contracts are solid; the browser half and gate loop allow "done" without evidence.

## Findings

**F1 · block · tasks.md l.5 vs Dependency Graph waves 2–4; `scripts/gate.sh` l.26–28**
- Evidence: "Implementation and its tests … can proceed in parallel". But the waves put impl 2.x/4.x in waves 2–3 and their tests in wave 4. gate.sh runs whole-repo `npm test` and `playwright test` and ignores `<task-id>`.
- Trigger: `gate.sh 2.1` before any test exists.
- Consequence: READY with zero tests (vacuous), or, inference, NOT_READY on "no tests found". Later, any failing suite blocks unrelated tasks.
- Change: Task 1 commits typed stubs (`throw NotImplemented`) of every design.md signature. Each [test] task runs in the same wave as its [impl] task, against the stubs. Rule: "An [impl] task is READY only WHEN its paired [test] files exist and pass." gate.sh maps task → test paths.
- Cost: 2 h.

**F2 · block · R5.4/R5.6–5.8; tasks 12.1–12.2; `PipelineFrameEvent`**
- Evidence: 12.2 says "Calibrate from the calibration WAV, then evaluate the held-out WAV with the in-app pipeline". The event has no frame index or sample time. The fake-capture file loops from an unknown offset. The spike's alignment broke under CPU load (w10 70.4%, "a harness error", REPORT.md §3.2).
- Trigger: any browser accuracy run.
- Consequence: frames cannot be mapped to the Label_Track, so R5.4 is uncomputable. R5.8 (determinism) is false by construction.
- Change: gate accuracy in **Node**. Add `calibrateFromSignal(...)` and `evaluateFixture(wav, labels, profile)` in vj-dsp, built on `frameWholeSignal`. The browser harness covers only latency, silence, smoke and privacy, with the Profile injected via `addInitScript`. Add `frameIndex` and `startSample` to the event.
- Cost: −2 h net.

**F3 · block · design `createRuntimePipeline()`, `createCalibrationController()`; tasks 7.1/7.2/8.2**
- Evidence: neither factory takes a parameter. 7.2 adds "an optional injected frame source … noted in the task notes".
- Trigger: 10.4 and 10.6 are written in parallel with 7.2 and 6.2.
- Consequence: the tests target a nonexistent API, so work serializes. Calibration also needs raw energy and MFCC *before* a Profile exists, but the pipeline requires `start(profile)`.
- Change: design defines `FrameSource { start; stop; onFrame(cb: (RawFrame) => void) }` with `RawFrame = {index, startSample, samples, energyDb, mfcc, queueMs}`. Factories: `createMicFrameSource()`, `createArrayFrameSource(samples, blockSize)`, `createRuntimePipeline(source, profile, now)`, `createCalibrationController(source, now)`. Add the settings API and `applyDrawFrame` too.
- Cost: 1.5 h.

**F4 · concern · task 9.1; design has no state machine**
- Evidence: mode, mic ownership, stall and error handling are prose inside 9.1 (9 requirements, wave 9).
- Consequence: R12.7 and R3.10 transitions are testable only end-to-end, and the largest critical-path task blocks all e2e work.
- Change: add `AppMode = idle | micStarting | calibrating(step) | ready | running(cursor|draw|fitts) | stalled | error(cause)` with a pure `transition(mode, event)`. New property: mic active ⇔ mode ∈ {calibrating, running, stalled}. Move the 9.2 data-testid contract into design.md.
- Cost: 2 h.

**F5 · concern · R3.7–3.9; meta `{audioTimeSec, receivedPerfMs}`**
- Evidence: "worklet-to-main-thread queue delay". A Frame spans 3–4 blocks and the clocks differ. Inference: the AudioWorklet scope lacks `performance.now()`.
- Consequence: `queueMs` is implementation-defined, and test 10.6 only checks `total = sum`, which is tautological.
- Change: define `queueMs` as receive time of the frame's last block minus `anchorPerf + (sampleEnd − anchorSample)/16` ms. Onset latency becomes diagnostic only. Drop the R9.2 browser pen-up test, which duplicates pipeline latency.
- Cost: 1 h.

**F6 · concern · P37 / task 12.7**
- Evidence: "compare the full per-Frame sequences … (byte-identical)" across two fake-mic runs.
- Consequence: flaky by construction (F2).
- Change: replace with a static check that `theme/` imports nothing from `pipeline/` or `@vj/dsp`. Run P30 on an opaque background (alpha is fragile; inference).
- Cost: −1 h.

**F7 · concern · gate.sh l.37; ~40 sub-tasks**
- Evidence: `SCOPE="uncommitted changes: git diff HEAD"`. READY needs `verdict == "pass"`.
- Consequence: the reviewed diff grows to all of `apps/web`. A concern in one file blocks unrelated tasks, and about 40 reviews burn credits.
- Change: gate per top-level task (12 runs). Review only the task's `Owns:` paths, with `--base` set to the last commit.
- Cost: 1 h.

**F8 · concern · critical path**
- Evidence: owner-voice evidence first appears in 12.2 (wave 11). REPORT §3.4: "Giọng user trên micro laptop chưa được thử" ("the user's voice on a laptop mic has not been tested yet").
- Consequence: the biggest risk is found on day 4.
- Change: task 0 [test], a day-1 prompted recorder in `tools/harness` that emits the WAV plus a Label_Track generated from the prompt timing. Day-2 slice: mic → pipeline → cursor.
- Cost: 2 h.

## Cut list
- **P37:** replace with the import check (F6).
- **Browser accuracy and R5.8:** move to Node (F2).
- **R3.9 onset reporting and R9.2 browser latency:** move to P1.
- **R2.6 scoped recompute:** recompute all six pairs. Same result, simpler code.
- **R11.4 build script:** unit test only.
- **Fifth-sound clauses R1.1-WHERE and R8.6:** delete. Dwell was already chosen.

## Questions for the owner
1. Can you record calibration, held-out and room-ambient fixtures on day 1 (F8)? If not, R5.6/R5.7 stay proxy-only.
2. Do you accept that accuracy is gated in Node and the browser gates only latency, silence and privacy (F2)?
3. May gate.sh run per top-level task with path-scoped tests and review (F1, F7)?
