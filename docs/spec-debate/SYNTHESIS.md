# Spec debate — synthesis (coordinator)

Inputs: draft spec `.kiro/specs/vocal-joystick/` (Kiro spec mode, claude-sonnet-5.5, 2026-11-29 19:17–19:42), automated review `review0.json` (Kiro `vj-spec-review`, haiku: verdict block, 4 block / 5 concern / 1 nit), and two debate rounds from five seats:

| Seat | Lens | Route | Round 1 | Round 2 |
|---|---|---|---|---|
| A | accessibility user advocate | Kiro `vj-debate-a11y`, grok-4.7 | 2 block, 5 concern | 5 ranked changes |
| B | DSP / measurement | Codex gpt-6.2-sol medium (Orca) | 2 block, 5 concern | 5 ranked changes |
| C | architecture / testability | Claude Sonnet 5.5 medium (Orca) | 3 block, 5 concern | 5 ranked changes |
| D | design / demo | agy Gemini 4 Hydrogen high (Orca) | 3 block, 4 concern | 5 ranked changes |
| E | Kiroween judge lens | Kiro `vj-debate-judge`, haiku | 1 block, 6 concern, 1 nit | 5 ranked changes |

Rule used: a change is **adopted** when ≥ 3 seats support it in round 2 and no seat holds a block against it; otherwise the coordinator decides with the reason stated, or it goes to the owner.

## Adopted changes (the revised spec must implement all of these)

| # | Change | Supported by | Replaces / fixes |
|---|---|---|---|
| S1 | **Accuracy is gated in Node** by deterministic PCM replay through the same DSP path (`calibrateFromSignal`, `evaluateFixture(wav, labels, profile)` in `vj-dsp`). Metric = correct voice-open frames / all voice-open frames inside labelled half-open segments after the 100 ms exclusion; empty eligible or voice-open sets FAIL; report per-class counts, motion abstention and wrong-motion fraction separately. Calibration, tuning and held-out takes are separate recordings. A separate **owner-acceptance** verdict is the only evidence for R5.6/R5.7; proxy fixtures are regression-only and labelled `proxy`. Browser harness gates latency, silence, smoke and privacy only. | B, C, D, E | review0 block 3; B-F1; C-F2; E-F4; P37 flakiness |
| S2 | **Contract-first design.** `FrameSource {start, stop, onFrame}` and `RawFrame {index, startSample, raw, emphasized, energyDb, mfcc, queueMs}`; factories `createMicFrameSource()`, `createArrayFrameSource(samples, blockSize)`, `createRuntimePipeline(source, profile, now)`, `createCalibrationController(source, now)`; a pure `AppMode` reducer `transition(mode, event)`; `DwellDetector.update → {progress, fired}`; settings API and `applyDrawFrame`. **Task 1 commits typed stubs of every signature** so [impl] and [test] start in the same wave. | C, B, D, E | review0 block 4; C-F3, C-F4 |
| S3 | **Truthful per-task gate.** Each [test] task is paired with its [impl] task in the same wave. An [impl] task is READY only when its paired test files exist and pass. `scripts/gate.sh <task-id>` runs per top-level task, scoped to the task's `Owns:` paths and `--base` (last commit); the Kiro review covers only that diff. | C, B, E | C-F1, C-F7 |
| S4 | **Keep the spike DSP.** Sample-continuous Float32 pre-emphasis for MFCC; **raw RMS** (not pre-emphasized) for voice gate and speed; pooled diagonal variance (equal-class average of within-class variances + epsilon) with equal-prior max-shift softmax, ties broken by class index — `vj-core.js` is the oracle. After any re-record, recompute **all six** pair distances; show the closest pair as an advisory; the warning threshold is chosen on tuning takes (no unsourced constant). | B, C, D | review0 block 1; B-F3, B-F5, B-F7 |
| S5 | **Defined latency.** Frames carry sample ranges; one documented audio→main clock mapping. The gated number is **p95 of per-frame totals from first sample to velocity commit**. Labelled onset-to-correct-motion with miss counts is reported as a diagnostic; WAV-marker alignment is P1. Pen lift happens on the gate-close update. | B, C, E | B-F2, C-F5, review0 concern R9.2 |
| S6 | **Thresholds tuned on real input.** Confidence threshold and speed range are swept on tuning takes, then frozen before held-out scoring; values in design.md are labelled "initial, to be tuned" until then. Both silence fixtures (digital and room) must produce zero motion. | B, A, review0 | review0 block 2; B-F4, B-F6 |
| S7 | **Hands-free Voice Studio.** Pen state is a dwell-toggled **Draw/Move** switch: pen down ⇔ Draw armed ∧ voice gate open; in Move the cursor travels without drawing. **Freeze, Undo, Clear, Export, Recalibrate** are dwell targets. All control targets ≥ **70 px** (`Min_Target_Px`), with a radial dwell-progress ring. Microphone start may use one pointer/switch gesture (browser requirement). | A, D, E, C (reducer events), B | A-F1, D-F2, D-F7, A-F5 |
| S8 | **Calibration without hands.** Auto-stepping wizard: silence, then each class with visible countdown; **capture ends at `Min_Voiced_Frames` (20) or 2.5 s, whichever comes first**, then ≥ 2 s rest not used for training; no Next button; retry once, then stop with a text reason. Prompts ask for "any steady, distinct sound" (ee/ah/oo/er only as suggestions). Live voiced-frame progress bar. | A, D, E, C, B (A round 2 merged 2 s / 2.5 s into this rule) | A-F2, D-F5, A-F6 |
| S9 | **Three screens, mic owned app-wide.** Calibrate & Check · Voice Studio (Move/Draw, replaces standalone Cursor_Mode) · Fitts Benchmark. Persistent Stop Mic. No mic restart between screens. | D, C, E, B | D-F4, R12.7 restart problem |
| S10 | **Theme split.** P0: Halloween tokens, AA contrast for text/cursor/targets/pen/mic indicator (checked by a Vitest unit test), and a **Resurrection header** ("revives the University of Washington Vocal Joystick, Bilmes et al. 2005–2011, in your browser, no install"). P1: decorative motion, reduced-motion handling, pumpkin trace stencil. Cut: build-time contrast script (R11.4), byte-identical fake-mic theme test (P37) → replaced by a static check that `theme/` imports nothing from the pipeline or `vj-dsp`. | D, E, C, A, B | D-F1, D-F3, E-F5, C-F6 |
| S11 | **Fitts stays P0** (only quantitative proof). Gated widths ≥ 70 px (drop 40 px); keep ≥ 2 widths × distances for ID spread. Show Harada et al. CHI 2009 (n=9, 10 sessions: 1.64 NMI / 1.17 MI bits/s) labelled by cohort and sessions, with "not a clinical result, not a comparison to either cohort". | C, D, E (B: defer only if it threatens VoiceDraw/owner verification) | A-F7, A-F5 |
| S12 | **Day-1 owner fixtures.** Task 0 [test]: a prompted recorder in `tools/harness` that writes WAV + Label_Track from prompt timing (boundaries then verified acoustically): calibration, tuning, held-out, digital silence, room ambient. Day-2 vertical slice mic → pipeline → cursor. | C, B, E, D | C-F8 |
| S13 | **Kiro evidence chain.** Already in repo (seat E did not see it): `.kiro/agents/vj-*`, `.kiro/hooks/` (`PostFileSave` typecheck, `SubagentStop` tests + ledger, `SessionStart`/`Stop` ledger), `docs/evidence/`. Added: `vj-test-builder` may run `scripts/gate.sh *`; the gate (not an agent) writes `docs/evidence/gates/*.json`; Kiro's native `tasks.meta.json` is left to Kiro (not written by scripts). One owner-session PNG is saved to `docs/evidence/demo/`. | E, C | E-F1, E-F2, E-F3, E-F8, E-F6 |
| S14 | **Cuts.** Fifth-sound clauses (R1.1-WHERE, R8.6), EdgeWrite, smoothing, adaptive noise tracking, speaker earcons (mic has AEC off), R2.6 scoped recompute (replaced by S4). | A, B, C | — |

## Coordinator decisions on contested points

| Point | Positions | Decision | Reason |
|---|---|---|---|
| Speed range | A: 6 dB fixed · B: tune, 6 dB may saturate · D: agrees with A | Initial 6 dB (majority, less vocal strain), tuned per S6 | No measurement supports either number; start low for vocal comfort, tuning takes decide. |
| Dwell for screen navigation | A/E: P0 · C: P1 (cost) | P0 for the 3 Voice Studio/Fitts in-screen controls and a single "next screen" target; full dwell navigation of every element P1 | Keeps the hands-free story true for the demo path at lower cost. |
| Calibration take length | A r1/E: 2 s · D: 2.5 s · A r2: 20 voiced frames or 2.5 s | 20 voiced frames or 2.5 s | A's round-2 rule satisfies both the cited 1–2 s per turn (CHI'09 P03) and D's data concern. |
| Voice-gate hysteresis | A, B r1: entry above release · B r2, C: defer until chatter measured | Adopt a simple two-level gate (entry = release + margin; release = zero-speed point), margin initial, tuned per S6 | One extra parameter and one property test; prevents split strokes that the demo would show. |
| Fitts priority | B: P1 if at risk · C/D/E: P0 | P0, first cut candidate after owner verification and VoiceDraw if day 3 slips | Judges' only number; scorer is pure and cheap. |
| SubagentStop runs full gate | E: yes · C: only if path-scoped | Hook keeps running fast tests + ledger; the orchestrator runs the scoped gate per task | The hook payload carries no task id (verified: keys `agent_id, agent_name, cwd, hook_event_name, last_assistant_message, session_id`). |

## Questions for the owner (only ones that change the spec)

1. **Demo environment:** which laptop/mic, room and browser define acceptance? (B)
2. **Day-1 recording session (~15 min):** can you record calibration, tuning, held-out, silence and room-ambient takes on day 1? Without them R5.6/R5.7 stay proxy-only. (C, B, E)
3. ~~Impact evidence~~ — already answered by the owner: the owner is the demo user and simulates hands-free use. Accepted risk: seat E scores Potential Impact ~4/10 without a second person; mitigation is honest framing (S11) and the Resurrection story (S10).
