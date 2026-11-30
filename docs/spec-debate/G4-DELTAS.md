# G4 — consolidated spec delta list for `.kiro/specs/vocal-joystick/`

| | |
|---|---|
| Date | 2026-11-30 |
| Task | Orca `task_ad0c63daf16f` (P1) |
| Purpose | One complete change list for the single Kiro spec-mode revision after the owner's H1–H3 runs |
| Inputs | `docs/spec/08-quyet-dinh.md` (catalog statuses), `docs/interaction-research/BAO-CAO.md`, `docs/spec-debate/review1.json`, `docs/clarification/architecture/review.json`, `docs/clarification/DECISIONS.md`, `docs/clarification/product/critique/{a11y,judge}.md`, `docs/experiments/h2h3/{app.js,README.md}`, current `requirements.md` / `design.md` / `tasks.md` |
| Status legend | 🔒 approved · ✏️ changed · ⏸ pending, copied from the **catalog table** of 08. "—" = no D-id; the change comes from a review finding or from this list. |
| Do not apply | Rows whose status is ⏸ until the owner decides (section 5). Rows marked "H1/H2/H3" keep the parameter as `initial` until the experiment result is recorded. |

**Source conflicts the coordinator should know about (Confirmed, read in the files):**

1. In `08-quyet-dinh.md` the catalog and the cards disagree. D-04 is ✏️ in the catalog, but its card still says ⏸ and argues for the loudness ramp. D-08 is ✏️ (replaced by D-18) in the catalog, but its card says ⏸. D-16 is 🔒 in the catalog, but its card says ⏸ and gives the old cut order (Fitts only). This list follows the catalog.
2. The H2/H3 bench does not run the spec's gates. `app.js` uses one silence gate at `p90 + 12 dB` (spec: two levels, D-02), a confidence rule of "2 of the last 3 frames agree" (spec: top-1 posterior ≥ 0.7, D-03), and calibration with 5 s per sound (spec: 2.5 s Capture_Window). H2/H3 results therefore validate timings and speed mode **under the bench gates**. They do not validate the spec's gate values. See G4-33 and G4-34.
3. `docs/experiments/h1/h1.status` contains `H1_ERROR page.waitForSelector: Target page, context or browser has been closed`. H1 has no recorded pass yet (Confirmed). Every H1-dependent row stays `initial`.
4. `.kiro/steering/product.md` line 10 still says "speed from loudness, pen up/down by silence or a 5th sound; 2D Fitts test" as P0. That file is outside the spec, but it conflicts with D-04, D-16 and D-18. The steering update in G4 step 1 (DECISIONS.md "After approval") must happen before or with the spec revision.

---

## 1. Delta table

Current text is quoted from the spec files and shortened with "…".

### 1a. Interaction model (Phase I decisions)

| id | source | status | spec location | current text | required change | H-dep |
|---|---|---|---|---|---|---|
| G4-01 | D-05, D-16 | ⏸ / 🔒 | requirements Introduction §2–§4. design Overview ¶1 | "The app has three screens: Calibrate & Check, Voice Studio, and Fitts Benchmark." / "uses loudness for speed" / "the Fitts Benchmark (R10) is the first cut candidate" | P0 has **two** Screens: Calibrate & Check and Voice Studio. Fitts becomes an optional P1 "Fitts Lab" Screen. Cut order if the schedule slips: Fitts → second line width → Circle (D-16). Overview: "direction from the sound class at a fixed speed". Drop "uses loudness for speed". | — |
| G4-02 | D-04 | ✏️ | Glossary `Velocity`, `Speed_Range`, `Max_Speed`. R4.5. R4.8. design Voice gate ¶ last sentence, Design parameters rows `Speed_Range_dB` and `Max_Speed`, Threshold tuning bullet `Speed_Range_dB`, derivation-table row `Speed_Range_dB`. `RuntimeParams.speedRangeDb`/`maxSpeed`. `speedFromEnergy`. Property 19. Tasks 3.2, 4.2, 14.1 | R4.5: "the Velocity speed SHALL equal zero at or below the Release_Level, SHALL not decrease as Frame_Energy increases, SHALL reach Max_Speed at the Release_Level plus the Speed_Range…" | New R4.5: "WHILE both gates are open, THE Velocity speed SHALL equal Fixed_Speed." Rename `Max_Speed` to `Fixed_Speed` (initial, set by H3). Remove `Speed_Range` from the Glossary, from R4.8 and from the tuning sweep. Property 19 becomes "speed is `Fixed_Speed` when both gates are open, else 0". **If H3 fails:** keep the current R4.5 text, Property 19 and the sweep unchanged, and set `Fixed_Speed` aside. Do **not** ship both modes in P0. | **H3** (mode + `FIXED_PX_S`) |
| G4-03 | D-01 | ⏸ | R8.1, R8.2, R8.5. Glossary `Dwell_Time`, `Dwell_Detector`. design "Dwell is the only click" ¶. `DwellDetector.update(hoveredTargetId, nowMs)`. Property 24. Assumption 6. Tasks 9.1, 10.1 (example "599 ms versus 600 ms") | R8.1: "raise one Selection_Event after the cursor stays inside one target for Dwell_Time" | R8.1: dwell progress accrues only on Frames whose committed Velocity is zero (Voice_Gate or Motion_Gate closed) while the cursor is inside the target. R8.2 (new clause): a Frame with non-zero Velocity resets the progress to 0, as the bench does (`S.dwellMs = 0` on voiced frames). Signature: `update(hoveredTargetId, velocityIsZero, nowMs)`. Property 24 gains: "for any update sequence where every Frame inside the target has non-zero velocity, `fired` is never true". Assumption 6 and R10.9: movement time includes the stop. | **H2** (`DWELL_MS`; reset vs pause semantics) |
| G4-04 | D-07 | ⏸ | R8.7. R12.7. R12.9. Glossary `Control_Target`. design Design parameters (new row). `layoutTargets`. Property 23 | R8.7: "every Screen SHALL provide a Stop Mic Control_Target and a next-screen Control_Target" | Add `Stop_Dwell_Time` (initial 1500 ms). The Stop Mic target is placed alone in one corner of the viewport, with no other Control_Target within one `Min_Target_Px` of it, and never next to next-screen. Property 23 asserts the placement and checks `fired` only at `Stop_Dwell_Time`. | **H2** (`STOP_DWELL_MS`) |
| G4-05 | D-06 | ⏸ | R7 (new criteria). design Design parameters row "Stage … supported minimum 960 × 540 px". `layoutTargets`. Property 23. Task 9.1 "stages of at least 960 × 540" | "Stage: logical size equals the stage area; supported minimum 960 × 540 px" | Supported minimum viewport 1366 × 768. Every Screen fits `100dvh` with no scrollbar. At most 5 dwell targets are visible at once, and the others sit behind one "More" target that opens a fixed button page. Property 23 runs at 1366 × 768 and asserts `visibleTargets ≤ 5` per page. A Playwright check verifies no scroll at 1366 × 768 (task 13.4). | — |
| G4-06 | D-18 | 🔒 (H2 confirms parameter) | Glossary `Pen_Mode`, `Stroke`. R9.1, R9.2, R9.5, R9.10, R9.13. `PenMode`, `AppMode.penMode`, `TargetId 'pen-mode'`, `applyDrawFrame(state, voiceGateOpen, point, drawArmed?)`. Properties 27, 28, 30. Tasks 9.2, 10.2 | R9.1: "WHILE Pen_Mode is Draw and the Voice_Gate is open, THE VoiceDraw SHALL hold the pen down…" R9.10: "toggle Pen_Mode between Draw and Move" | Replace `Pen_Mode` with `Tool ∈ {move, freehand, line, circle}` and `DrawPhase ∈ {idle, armed, inking, preview}` (new R13, section 3). Delete R9.10 and the `pen-mode` target. `applyDrawFrame` becomes `stepStudio(state, frame: {velocityIsZero, point, onCanvas, nowMs}, params)`. Property 28 → "ink is laid only in phase `inking` and only on frames with non-zero velocity". Property 30 → "a freehand operation is committed at the first frame where the silence run reaches `Freehand_End_Ms`, if it has a non-zero segment". | **H2** (`FREEHAND_END_MS`) |
| G4-07 | D-18 (replaces D-08) | 🔒 | R9.2. design "Latency definition" last sentence ("Pen lift is applied in the same `applyDrawFrame` call…"). Testing Strategy INTEGRATION "9.2 (p95 over pen-lift events…)". Task 13.2 "p95 pen-lift latency over gate-close events (R9.2)" | R9.2: "WHEN the Voice_Gate closes on a Frame, THE VoiceDraw SHALL lift the pen in the update for that same Frame, and the 95th percentile … SHALL be at most 100 ms" | Delete the pen-lift latency criterion. Ink already stops when Velocity is zero, so R3.8 covers it. Replace it with a deterministic criterion in R13 (commit at the silence-run threshold), tested by property in Node. Remove the pen-lift spec from 13.2. | **H2** |
| G4-08 | D-18 (Undo per operation) | 🔒 | Glossary `Stroke`. R9.5–R9.9. `Stroke`, `DrawState`, `undo`, `clear`. Property 31. R9.12 (PNG) | R9.6: "remove the most recent Stroke and redraw the remaining Strokes" | Introduce `Operation = {kind: 'freehand', points} | {kind: 'line' | 'circle', a, b}` plus `color` and `width`. `DrawState.operations` replaces `strokes`. Undo removes the last Operation. The n-undo property applies to Operations. The PNG (R9.12) renders every committed Operation with its color and width, and never the preview or the cursor. | — |
| G4-09 | D-19 | 🔒 | none (new) | — | New R14 (section 3). New design `shapes.ts` (pure: `lineOp`, `circleOp`, radius = ‖b − a‖), preview layer separate from the ink layer. New Properties: two-point commit, cancel on leaving the canvas, minimum distance, preview never in PNG. New tasks (section 1d). | **H2** (`SHAPE_COMMIT_MS`, `Shape_Min_Px`) |
| G4-10 | D-20 | 🔒 | R11.3 ("default pen color against the canvas"). `CONTRAST_PAIRS`. Settings store. Task 11.1 | R11.3: "…default pen color against the canvas…" | New R15 (section 3). R11.3 and `CONTRAST_PAIRS`: **every** palette color against the canvas ≥ 3:1. Palette and width live on the fixed button page behind "More" (G4-05). | — |
| G4-11 | — (follows D-01 + D-18) | — | R9.11. Glossary `Freeze_Duration`. `AppMode.freezeUntilMs`, `freezeRemainingMs`, `TargetId 'freeze'`. Property 27. Design parameter `Freeze_Duration`. Assumption 10 | R9.11: "hold Velocity at zero and the pen up for Freeze_Duration" | **Proposed:** delete Freeze from P0. With dwell that counts only in silence and Move as the default, a pause no longer clicks or inks, so Freeze has no job left, and removing it frees one of the ≤ 5 slots. The a11y critique's "Rest" mode (P1, D-10) covers a longer pause. Needs owner confirmation (P-01). | — |
| G4-12 | — (D-06 slot budget) | — | R9.9. `TargetId 'clear'`. Property 31 (clear half). R8.7 list | R8.7: "Pen_Mode switch, Freeze, Undo, Clear, Export and Recalibrate" | New R8.7 target set for Voice Studio, main row (≤ 5): Move, Freehand, Line, Circle, Undo (the bench dock). Stop Mic sits in its corner (counted separately, D-07). The "More" page holds Colors, Widths, Clear, Export, Recalibrate, next-screen. Clear needs a confirm step, or goes to P1 (P-02). | **H2** (dock usability) |
| G4-13 | D-16, D-05 | 🔒 / ⏸ | R7.1. R8.8. `Screen`, `nextScreen`. Properties 25, 26. R12.2 ("full session (calibration, Voice_Studio with export, and Fitts_Test)"). Task 13.3, 13.4 | R8.8: "cyclic order Calibrate & Check, Voice Studio, Fitts Benchmark, and back…" | P0 cycle: Calibrate & Check ↔ Voice Studio. `'fitts'` is added to the cycle only when the P1 Fitts tasks are built. R12.2 full session = calibration + Studio with one operation of each kind + export. | — |

### 1b. Fitts (now P1) and D-17 review blocks

| id | source | status | spec location | current text | required change | H-dep |
|---|---|---|---|---|---|---|
| G4-14 | D-16 | 🔒 | R10 header "Priority: P0". Glossary `Fitts_Test`, `Trial`, `Fitts Block`, `Throughput`, `Harada_Reference`. R8.6. `fitts.ts`, Fitts controller contract. Properties 39–44. Tasks 5.3, 6.3, 9.3, 10.3, 13.4 (Fitts half) | "**Priority:** P0" | R10 → P1. Tasks 5.3, 6.3, 9.3, 10.3 → optional `*`. Split 13.4 into a P0 screens spec and a P1 `*` Fitts spec. Properties 39–44 tagged P1. Move the full R10 text, the Fitts contract and Properties 39–44 to an appendix (section 6). | — |
| G4-15 | D-17 #1, review1 block 1 | ⏸ | R10.4 vs design `computeThroughput` doc comment. Property 41. Task 6.3 | R10.4: "De is the mean actual distance between successive selection points along the task axis"; design: "De = mean \|projection of (selection − start) on the start-to-center axis\|" | Use one definition. **Recommended:** change R10.4 to the design's start-to-selection projection, which is the per-trial effective-amplitude convention of ISO 9241-9 as Soukoreff & MacKenzie apply it (Inferred, from the cited convention; not re-read for this list). Property 41's reference implementation then follows R10.4. Fix it even as P1, so the P1 tasks are not born blocked. | — |
| G4-16 | D-09 | ⏸ | R10.8, R10.9. `FittsReport`. Task 9.3, 10.3 | R10.9: "…SHALL state that the movement time includes Dwell_Time" | Report two Throughput values, with and without the dwell-plus-silence time. Label each value `measured` or `proxy`. Show no number that was not measured. P1 with R10. | — |
| G4-17 | D-17 #2, review1 block 2 | ⏸ | tasks.md task 1 (no paired [test]). Task 11.2, 11.3 pairing | "Done: `scripts/gate.sh 1` returns READY." with no [test] in waves 0–1 | Add task **1.4 [test]**, wave 1: stub-shape tests (every exported name exists and throws `NotImplemented`), the workspace builds, and `tsc --noEmit` is clean. Pair 11.2 and 11.3 with named test files in wave 5 (12.2 [test]: screen-render unit tests; probe inert without `?probe=1`). | — |
| G4-18 | D-17 #3, review1 block 3 | ⏸ | R3.8. Task 13.2 and the Done line of task 13. Testing Strategy INTEGRATION 3.8 | R3.8: "WHEN the browser harness processes the owner's Fixtures … p95 … at most 100 ms" | R3.8: the latency gate for READY runs on Proxy_Fixtures. The owner-fixture result is a separate acceptance record, written PENDING while no owner Fixture exists. Task 13.2 gets the same PENDING branch it already has for room-ambient silence. | **H1** (gives the first real-mic p95) |

### 1c. Review findings without a D-id (review1 concerns, architecture review)

| id | source | status | spec location | current text | required change | H-dep |
|---|---|---|---|---|---|---|
| G4-19 | review1 concern (R4.7) | — | R4.7. Assumption 5 | "SHALL produce zero non-zero Velocity updates … for each Fixture" | Append: "The room-ambient half applies WHEN the room-ambient Fixture exists; until then its result is PENDING." | — |
| G4-20 | review1 concern (calibration timing) | — | design `CALIBRATION_SCHEDULE` (`leadInMs: 2000`), `calibrationMaxDurationMs` comment "2000 + 4*(2500+2000) = 20000". R1.7. Task 6.1 | `leadInMs: 2000` vs the 20 s formula | Remove `leadInMs`. The 2 s rest already contains the 1 s countdown, and the first countdown runs in the last 1 s of the silence segment. Total stays 20 s. If H1 shows that 2.5 s windows are too short (the bench used 5 s), change the cap, the formula and R1.7 together. | **H1** (Capture_Window length) |
| G4-21 | review1 concern (SYNTHESIS S12) | — | tasks.md (no task) | — | Add a [test] checkpoint after wave 4: proxy WAV → array FrameSource → pipeline → cursor moves in the labelled direction, and silence → zero displacement. This is the day-2 vertical slice. | — |
| G4-22 | review1 nit | — | `.kiro/specs/vocal-joystick/tasks.meta.json` absent | — | Kiro generates it in the G4 spec run. Otherwise the evidence index notes it as pending. | — |
| G4-23 | D-14, arch block | ⏸ | `RawFrame` interface. Latency definition ¶ ("`processingMs` is `now()` at commit minus `now()` at receipt"). Property 2 ("all `RawFrame` fields except `queueMs`") | `RawFrame` has `queueMs` but no receipt time | Add `readonly receivedAtMs: number` (main-thread `performance.now()` at block receipt, **before** framing and MFCC). `processingMs = commitNow − receivedAtMs`. Property 2 excludes `queueMs` and `receivedAtMs` from equality. New unit test: a fake clock that advances during MFCC, asserting that `processingMs` includes that advance. | — |
| G4-24 | arch concern (queueMs) | — | Latency definition ¶ (queueMs formula) | no rule for values < 0 | `queueMs < 0` is clamped to 0, and the count of clamped frames is reported in the latency report. Spec 13.2 asserts the clamp rate and reports the 8 ms render-quantum quantisation bound. | — |
| G4-25 | arch concern (gate concurrency) | — | Testing Strategy "Gate" ¶. Task 13 Done line | — | One sentence: browser timing specs run only through `scripts/gate.sh`, which holds a machine-wide lock (`flock`, Coordinator-owned) around the Playwright step. Spec change only; the script change is the Coordinator's. | — |
| G4-26 | arch concern (probe build flag) | — | design `harness/probe.ts` comment. Task 11.3 | "active only with ?probe=1" (no build flag stated; STACK proposes one) | State that there is one build, and that the probe is in-memory and inert without `?probe=1`. Add a privacy spec that runs against `vite preview` of the production build (task 13.3). | — |
| G4-27 | arch concern (Vercel Node 26) | — | Task 1.1 | engines = Node 26 | Task 1.1 adds a day-1 check: record the Node versions Vercel supports. If 26 is not supported, set `engines` to a range Vercel accepts (e.g. `>=24`) and keep Node 26 locally. The infra build command builds `@vj/dsp` first if the `dist` fallback is used. | — |
| G4-28 | arch concern (fixture licence/privacy) | — | Glossary `Parity_Fixture` ("A committed WAV file…"). Task 2.2 ("commits `m01_cal.wav` and `m01_cal.mfcc.json`") | parity WAV = Hillenbrand copy | Parity_Fixture = a **generated** PCM signal (deterministic synthetic vowel-like tones), with its reference MFCC produced by the Spike_Reference. Owner and proxy WAVs are never committed. The `.gitignore` entries for `tools/harness/fixtures/{owner,proxy}/` are a Coordinator action outside the spec. | — |
| G4-29 | arch concern (no `any`) | — | Testing Strategy "Gate" ¶ | — | Add a deterministic gate step: `grep -rnE '(:\|as\|<)\s*any\b'` over the task's owned `src` paths fails the gate. No new dependency. Style rules (quotes, commas) are advisory only. | — |

### 1d. Design-system and critique findings (D-10, judge)

| id | source | status | spec location | current text | required change | H-dep |
|---|---|---|---|---|---|---|
| G4-30 | D-10 (a11y "ring < 3:1", "ring invisible when toggled") | ⏸ | R8.5. R11.3. `CONTRAST_PAIRS`. Task 11.1, 12.1 | R11.3 lists "cursor, targets, focus indicators, default pen color…, Mic_Indicator" | Add the pairs dwell-ring progress vs ring track ≥ 3:1, and pressed-state ring vs pressed background ≥ 3:1. Measured problems: `#FF8A3D` on `#6E6884` ≈ 2.25:1; pressed ≈ 1.04:1 (a11y critique). | — |
| G4-31 | D-10 (16 px state text) | ⏸ | R11 (new criterion). R4.9. R9.13 | — | New R11 criterion: text that carries state (gate, class, tool/phase, mic, dwell) is at least 16 px. The cursor tag flips side within 1 tag-width of the viewport edge. | — |
| G4-32 | D-10 (announcement flood) | ⏸ | R4.9 ("updated on every Frame, with the state also stated in text") | — | Keep the visual update per Frame. Add: "the `aria-live` region announces only on a change of gate state, tool/phase, calibration phase or mic state". | — |
| G4-35 | D-10, judge (success states) | ⏸ | R9.12. Error Handling row "PNG export fails" | — | After a successful export the Studio shows a visible "Saved <filename>" confirmation for ≥ 3 s, in addition to the live region. | — |
| G4-36 | D-10, judge (no decoration layer), D-21 | ⏸ / 🔒 (tạm) | R11.1. R11.7 [P1] pumpkin stencil. Task 11.4, 13.6 | R11.7: "offer a pumpkin trace stencil" | Delete R11.7, since D-21 replaces the pumpkin trace with a Halloween card. Add to R11.1: a decorative Halloween layer (`vj-decor`) present on every Screen, `aria-hidden`, and excluded from the contrast pairs and from the PNG. | — |

### 1e. Gate and bench alignment (needs an owner decision; see section 5)

| id | source | status | spec location | current text | required change | H-dep |
|---|---|---|---|---|---|---|
| G4-33 | D-03 vs bench | ⏸ | R4.3. Glossary `Confidence_Threshold`, `Motion_Gate`. Property 17. Tuning sweep | top-1 posterior ≥ `Confidence_Threshold` (initial 0.7) | **No change unless the owner decides otherwise.** The bench (`app.js` "gate 2") uses majority-of-3-frames agreement instead. If H1/H2 pass only with majority smoothing, either (a) add it to the spec as a second motion condition (`Smoothing_Window` 3, `Smoothing_Min` 2), which costs 20 ms of extra lag and a property, or (b) re-run H2 with the top-1 rule. Record which. | **H1/H2** |
| G4-34 | D-02 vs bench | ⏸ | Glossary `Voice_Gate`. Design params `Release_Headroom_dB` 6, `Gate_Margin_dB` 6 | two-level gate | No text change. Note in the design that H1–H3 ran with a single-level gate at p90 + 12 dB, which equals the spec's entry level (6 + 6) but has no hysteresis. Bench results do not validate `Release_Headroom_dB`. That value stays `initial` until the tuning sweep (14.3). | **H1** |

### 1f. New and changed tasks (`tasks.md`)

| id | source | change |
|---|---|---|
| G4-37 | D-18, D-19, D-20 | Task 9.2 is rewritten as "Studio state machine, operations, shapes, palette/width and export" [impl]. Task 10.2 is rewritten with the new properties (section 3) [test]. Add 13.x [test] Playwright: one Freehand, one Line, one Circle, Undo ×1, export, using a scripted proxy WAV. |
| G4-38 | D-01, D-07 | Task 9.1/10.1: silence-gated dwell, `Stop_Dwell_Time`, corner placement. Replace the 599/600 ms example with: "600 ms of silence inside → fires; 600 ms voicing inside → never fires; 300 ms silence + 1 voiced frame + 300 ms silence → does not fire". |
| G4-39 | D-06 | Task 9.1 layout at 1366 × 768. Task 13.4: no-scroll check at 1366 × 768 and ≤ 5 visible targets per page. |
| G4-40 | D-04 | Task 3.2: remove `speedFromEnergy` (or keep it only if H3 fails). Task 4.2: Property 19 rewritten. Task 14.1: remove the Speed_Range sweep. |
| G4-41 | D-00 | ⏸. If approved: add a Coordinator task to write `scripts/spec-sync.py` and run it in the gate. The design Decision log carries D-ids (G4-44). |
| G4-42 | cut order D-16 | Notes "Cut order": P1 sub-tasks → Fitts (`*` already) → second width → Circle (R14 Circle criteria and their tasks are marked as cut candidates, not P1). |

### 1g. Bookkeeping

| id | source | change |
|---|---|---|
| G4-43 | design Decision log "Open items" 1–5 | #1 (Target_Voiced_Frames) is decided by H1 (G4-20). #2 (R4.6 closed-start wording): add "from the initial closed state" to R4.6. #3: resolved by G4-13. #4 (`apps/web/test/`): Coordinator decision, still open (P-07). #5: unchanged. |
| G4-44 | D-00 (⏸), sync rule in 08 header | Replace the S1–S14 "Decision log" table with a D-id table (`D-xx` → sections changed). The S1–S14 history already lives in `docs/spec-debate/SYNTHESIS.md`. |
| G4-45 | D-16, D-04, D-18 | requirements "Traceability" and "Numbers and Sources": delete Fitts rows from the P0 table, delete Speed_Range, add `Fixed_Speed`, `Freehand_End_Ms`, `Shape_Commit_Ms`, `Stop_Dwell_Time` as `initial` with the source `docs/experiments/h2h3/app.js` and the H-result file once it exists. |

---

## 2. Removals

| What | Where | Action | Reason |
|---|---|---|---|
| Loudness → speed as the default | R4.5, Glossary `Speed_Range`/`Max_Speed`, Property 19, tuning sweep `Speed_Range_dB`, derivation-table row, `speedFromEnergy`, `RuntimeParams.speedRangeDb`, task 3.2/4.2/14.1 parts | Replace with fixed speed (G4-02). Keep the old text in the appendix as "fallback if H3 fails". | D-04 ✏️ |
| Standalone Draw/Move toggle | R9.10, Glossary `Pen_Mode`, `PenMode`, `AppMode.penMode`, `TargetId 'pen-mode'`, Property 27 (pen-mode half), the `drawArmed` parameter | Delete | D-18 🔒 |
| "Pen down iff Draw and gate open" | R9.1, Property 28, `applyDrawFrame` doc comment | Replace with R13 | D-18 🔒 |
| Pen-lift latency gate | R9.2 (latency half), Testing Strategy INTEGRATION 9.2, task 13.2 pen-lift item | Delete | D-18; ink stops when Velocity = 0 (R4.2) |
| Stroke-only Undo/Clear model | R9.5–R9.9 wording, `Stroke`, `DrawState.strokes`, Property 30–31 wording | Rewrite to Operations (G4-08) | D-18 🔒 |
| Freeze | R9.11, `Freeze_Duration`, `freezeUntilMs`, `freezeRemainingMs`, `'freeze'` target, Property 27 (Freeze half), Assumption 10 | Delete (proposed, P-01) | G4-11 |
| Fitts Benchmark as P0 | R10 (all), R8.6, Glossary Fitts terms, Harada_Reference, `fitts.ts`, Fitts controller contract, Properties 39–44, tasks 5.3, 6.3, 9.3, 10.3, Fitts half of 13.4, FITTS rows in Design parameters | Move to P1 and to the appendix (section 6). Keep the Harada reference text only in the appendix. | D-16 🔒 |
| R10.10 stretch 0.8 bits/s | R10.10, Numbers table row, steering product.md | Move with R10 to P1. It is not a P0 claim. | D-16 |
| Pumpkin trace stencil | R11.7 [P1], tasks 11.4 (stencil half), 13.6 (stencil half) | Delete | D-21 🔒 (tạm) |
| Fitts in the full privacy session | R12.2 "(calibration, Voice_Studio with export, and Fitts_Test)" | Remove `Fitts_Test` from the P0 session | D-16 |
| Third Screen in the P0 cycle | R7.1, R8.8, Property 26 cycle | Two-Screen cycle (G4-13) | D-16 |
| `leadInMs` | `CALIBRATION_SCHEDULE` | Delete (G4-20) | review1 |
| Hillenbrand copy as the Parity_Fixture | Task 2.2, Glossary | Replace with a generated signal (G4-28) | arch review |
| Spec-history prose | design "Decision log" S1–S14 rows, "Review0 findings resolved", "Coordinator decisions" ¶. requirements "Traceability" | Delete; already in `SYNTHESIS.md` and `review0.json` | size (section 6) |

---

## 3. New requirements (draft EARS)

Proposed numbering continues after R12. Parameter names are design parameters (section 4). Draft text only: Kiro spec mode may reword it, but must keep it testable.

### R13 — Stroke model: "moving never inks, inking is intentional" (D-18 🔒) — P0

1. WHEN a Profile is loaded and Voice Studio opens, THE Voice_Studio SHALL select the Tool `move` with phase `idle`.
2. WHILE the Tool is `move`, THE VoiceDraw SHALL lay no ink, regardless of the Voice_Gate state.
3. WHEN the Selection_Event of the Freehand target occurs, THE Voice_Studio SHALL set the Tool to `freehand` and the phase to `armed`, and SHALL show the Tool and phase as text.
4. WHILE the phase is `armed` and the cursor is on the canvas, WHEN a canvas dwell of `Dwell_Time` completes (R8.1 rule: zero-velocity Frames only), THE VoiceDraw SHALL set the phase to `inking` with the cursor position as the first point.
5. WHILE the phase is `inking`, THE VoiceDraw SHALL add a segment for every Frame whose cursor position differs from the previous point, and SHALL add nothing for a zero-velocity Frame.
6. WHILE the phase is `inking`, WHEN the run of consecutive zero-velocity Frames reaches `Freehand_End_Ms`, THE VoiceDraw SHALL commit the operation in that Frame's update and SHALL return to Tool `move`, phase `idle`.
7. WHILE the phase is `inking`, a run of zero-velocity Frames shorter than `Freehand_End_Ms` SHALL NOT end the operation (one breath = one operation).
8. IF the cursor leaves the canvas while the phase is `inking`, THEN THE VoiceDraw SHALL commit the operation and return to `move`/`idle`.
9. WHEN any Control_Target is selected while the phase is `inking`, THE VoiceDraw SHALL commit the operation before acting on the target.
10. An operation with no segment of non-zero length SHALL NOT be recorded.
11. WHEN the Selection_Event of Undo occurs and at least one operation exists, THE VoiceDraw SHALL remove the most recent operation (freehand, line or circle) and redraw the rest. FOR ALL sequences of n committed operations followed by n undos, the canvas SHALL equal the blank canvas.

Properties (new or replacing 28, 30, 31): ink only in `inking` on non-zero velocity · commit exactly at the `Freehand_End_Ms` boundary (generator biased to `Freehand_End_Ms ± 10 ms`) · leaving the canvas commits · n-undo returns blank.

### R14 — Two-point Line and Circle with preview (D-19 🔒) — P0 (Circle = cut candidate #2 after width)

1. WHEN the Selection_Event of the Line or Circle target occurs, THE Voice_Studio SHALL set that Tool with phase `armed`.
2. WHILE the phase is `armed` and the cursor is on the canvas, WHEN a canvas dwell of `Dwell_Time` completes, THE VoiceDraw SHALL fix point A (the start for Line, the centre for Circle) and set the phase to `preview`.
3. WHILE the phase is `preview`, THE VoiceDraw SHALL draw a preview from A to the cursor (Line) or a circle of radius ‖cursor − A‖ (Circle) on a layer separate from the ink, updated every Frame.
4. WHILE the phase is `preview`, a zero-velocity run shorter than `Shape_Commit_Ms` SHALL NOT commit the shape (breaths allowed).
5. WHILE the phase is `preview`, WHEN a zero-velocity run of `Shape_Commit_Ms` completes with the cursor at least `Shape_Min_Px` from A, THE VoiceDraw SHALL commit the shape with B = the cursor position, clear the preview, and return to `move`/`idle`.
6. WHILE the phase is `preview` and the cursor is within `Shape_Min_Px` of A, THE VoiceDraw SHALL NOT commit, and SHALL keep waiting.
7. IF the cursor leaves the canvas, or the Move target or any other Control_Target is selected, while the phase is `preview`, THEN THE VoiceDraw SHALL discard the shape and return to `move`/`idle`.
8. THE exported PNG SHALL contain committed shapes and SHALL NOT contain the preview layer.

Properties: commit iff silence run ≥ `Shape_Commit_Ms` ∧ ‖B − A‖ ≥ `Shape_Min_Px` · cancel on leaving the canvas · preview never in the operation list · circle radius = ‖B − A‖.

### R15 — Preset palette and line width (D-20 🔒) — P0 (second width = cut candidate #1 after Fitts)

1. THE Voice_Studio SHALL offer `Palette_Size` preset colors and `Width_Count` preset widths as Control_Targets on the fixed "More" page; no color wheel and no free value entry.
2. WHEN the Selection_Event of a color or width target occurs, THE Voice_Studio SHALL apply it to every operation committed afterwards, SHALL NOT change committed operations, and SHALL show the current color and width as text.
3. Every palette color SHALL have a contrast ratio of at least 3:1 against the canvas background (extends R11.3; Vitest check in task 12.1).
4. THE Profile_Store settings SHALL persist the current color and width, and SHALL store no drawing (R12.11 unchanged).

### R8 changes — dwell only in silence (D-01 ⏸) — P0

- R8.1 (replace): THE Dwell_Detector SHALL accrue dwell progress for the hovered target only on Frames whose committed Velocity is zero, and SHALL raise one Selection_Event when the accrued time reaches the target's dwell time; it SHALL raise no second event until the cursor has left the target.
- R8.2 (extend): WHEN a Frame with non-zero Velocity occurs while a target is hovered, THE Dwell_Detector SHALL reset that target's progress to 0. *(Bench semantics. "Pause instead of reset" is the alternative, P-04.)*
- R8.10 (new): FOR ALL Frame sequences in which every Frame inside a target has non-zero Velocity, THE Dwell_Detector SHALL raise no Selection_Event (pass-over property).

### R16 — Stop Mic isolation (D-07 ⏸) — P0

1. THE Stop Mic Control_Target SHALL require `Stop_Dwell_Time` of silent dwell (R8.1 rule) instead of `Dwell_Time`.
2. THE Stop Mic Control_Target SHALL be placed in a viewport corner, alone, with no other Control_Target within `Min_Target_Px` of its bounds, and never adjacent to the next-screen target.
3. WHEN the microphone is stopped, THE Web_App SHALL show one large Start Mic control with a plain-text line for a helper, stating that restarting needs one pointer, key or switch gesture (browser rule, R12.5).

### R7 additions — layout (D-06 ⏸) — P0

- R7.9: THE Web_App SHALL fit every Screen in a 1366 × 768 viewport (`100dvh`) without scrolling.
- R7.10: THE Web_App SHALL show at most 5 dwell Control_Targets at once, excluding Stop Mic, and SHALL place the rest on a "More" page reachable by one dwell target, with a "Back" target on that page.
- R7.11: Every Control_Target SHALL keep its width and height ≥ `Min_Target_Px` at 1366 × 768 (Property 23 runs at that size).

---

## 4. Parameters awaiting H1–H3

Initial values come from `docs/experiments/h2h3/app.js` line 5 unless noted otherwise. The spec labels each value `initial` until the experiment's result file is cited.

| Spec parameter (proposed name) | Current spec value | Bench value (`app.js`) | Set by | Decision rule from BAO-CAO §6 / bench README |
|---|---|---|---|---|
| Speed mode (fixed vs loudness) | loudness ramp (R4.5) | `speedMode = 'FIXED'` default, toggle per trial | **H3** | Fixed wins if endpoint error ≤ 20 px, fewer correction bursts, not slower, effort lower; otherwise keep loudness. |
| `Fixed_Speed` (was `Max_Speed`) | 480 px/s (initial) | `FIXED_PX_S = 220` px/s | **H3** | Value used in the winning H3 trials. |
| Loudness ramp (fallback only) | 0 → 480 px/s over `Speed_Range_dB` 6 dB | `min(6, 1 + (dB − gate)/6)` px per 10 ms, i.e. 100–600 px/s | **H3** | Used only if H3 fails. |
| `Dwell_Time` | 600 ms | `DWELL_MS = 600` | **H2** | 5/5 intended selections and 0 accidental selections over 5 passes. |
| `Stop_Dwell_Time` (new) | — | `STOP_DWELL_MS = 1500` | **H2** | Same, and no accidental Stop Mic. |
| `Freehand_End_Ms` (new) | — (D-08 said 500 ms) | `FREEHAND_END_MS = 500` | **H2** | "Undo after a breath removes exactly 1 stroke"; 0 extra ink after 3 moves. |
| `Shape_Commit_Ms` (new) | — | `SHAPE_COMMIT_MS = 1200` (Coordinator change 30/11) | **H2** | Record whether 1.2 s feels slow, and whether a long breath still commits a shape (README "Known conflict"). |
| `Shape_Min_Px` (new) | — | hard-coded `6` px in `canvasDwell()` | **H2/H3** | No accidental zero-size shapes in H3 line/circle trials. |
| Dwell reset vs pause on voicing | not specified | reset (`S.dwellMs = 0` when voiced) | **H2** | Keep reset if H2 passes. |
| Voice gate entry level | `Release_Headroom_dB` 6 + `Gate_Margin_dB` 6 (two-level) | single level `p90 + 12 dB` | **H1** (then the tuning sweep 14.3) | 10 s of silence gives no displacement; ≤ 20% of frames dropped. |
| Motion/confidence gate | top-1 ≥ 0.7 | 2-of-last-3 frames agree | **H1/H2** | See G4-33; needs a decision. |
| Capture_Window / calibration per sound | 2.5 s cap, 20 voiced frames | 5 s per sound (spike) | **H1** | ≥ 85% voiced-frame accuracy; if 2.5 s is untested, the spec cap stays `initial`. |
| `Min_Target_Px` | 70 px | dock 136 × 72 px; README "all targets ≥ 72 px" | D-10 (⏸), H2 | Align to 72 if Lantern is approved (P-06). |
| Stage / canvas | stage ≥ 960 × 540 | stage 980 × 700, canvas 800 × 560, dock in one row of 5 | D-06 (⏸), H2 | The final layout is 1366 × 768. The bench geometry is not the product layout. |
| p95 latency, silence | ≤ 100 ms; 0 px over 10 s | — | **H1** | p95 ≤ 100 ms; 0 displacement over 10 s silence. |

---

## 5. Pending decisions that block parts of G4

The status is taken from the 08 catalog (all ⏸). Next to each: what the revision cannot finalise without it, and the default this list assumes if the owner says "go with the recommendation".

| D-id | Decision | Blocks (G4 rows) | Default assumed if approved as proposed |
|---|---|---|---|
| D-00 | Human Review ↔ spec sync mechanism | G4-41, G4-44 | Option B: D-ids in the design Decision log, `spec-sync.py` in the gate |
| D-01 | Dwell only when silent | G4-03, R8 changes, G4-38, R13.4, R14.2 | Approve. **The whole D-18/D-19 model depends on it.** Canvas dwell for the start point is the same rule. |
| D-02 | Two-level gate | G4-34 | Keep the spec as is |
| D-03 | Top-1 confidence gate | G4-33 | Keep top-1. Re-check against the bench's majority rule (P-03). |
| D-05 | Concept C1 | G4-01 | C1 reframed as "intentional drawing"; Fitts is the P1 lab |
| D-06 | 1366 × 768, ≤ 5 targets + More | G4-05, G4-12, R7 additions, G4-39, R15.1 | Approve. The owner's demo screen size is still unanswered in 08. |
| D-07 | Stop Mic corner, 1.5 s | G4-04, R16 | Approve |
| D-09 | Two Fitts numbers | G4-16 (P1 only) | Approve; does not block P0 |
| D-10 | Lantern + contrast fixes | G4-30, G4-31, G4-32, G4-35, G4-36, `Min_Target_Px` | Approve with the fixes |
| D-11 | Stack TS/DOM/0 runtime deps | design module layout (no G4 row changes it) | Approve; the spec already encodes it |
| D-12 | AudioWorklet capture + TS port | `FrameSource`, G4-23 | Approve; the spec already encodes it |
| D-13 | Accuracy in Node replay | R5.11 (already encoded) | Approve; no text change |
| D-14 | `receivedAtMs` in `RawFrame` | G4-23 | Approve: field option, not callback |
| D-15 | Observability | none in the spec | Not a spec item |
| D-17 | Three review1 blocks | G4-15, G4-17, G4-18 | Approve all three. For G4-15, choose the design's projection definition. |

**Items with no D-id that need an owner answer (raised by this list):**

| # | Question | Rows | Recommendation |
|---|---|---|---|
| P-01 | Remove Freeze from P0? | G4-11 | Yes; Rest mode stays P1 (D-10) |
| P-02 | Clear: keep on the More page with a confirm dwell, or move to P1? | G4-12 | More page plus confirm. Without a confirm, Clear is the costliest misfire after Stop Mic. |
| P-03 | Motion gate: top-1 (spec) or 2-of-3 majority (bench)? | G4-33 | Decide after H1/H2. If H2 passes only with the majority rule, add it to the spec. |
| P-04 | On voicing inside a target: reset dwell or pause it? | R8.2 | Reset (bench behaviour), if H2 passes |
| P-05 | Fitts Lab: keep the screen code in the repo as P1, or move R10 to a separate later spec? | G4-14, section 6 | Appendix in the same spec (lowest edit cost) |
| P-06 | `Min_Target_Px` 70 (spec) vs 72 (Lantern, bench)? | G4-05, R7.11 | 72 |
| P-07 | App unit tests in `apps/web/test/` or `apps/web/e2e/unit/`? | G4-43 #4 | `apps/web/test/` (`structure.md` edit, Coordinator) |
| P-08 | Fix the 08 card bodies of D-04, D-08 and D-16 to match the catalog? | conflict #1 above | Yes, before Kiro reads 08 |

---

## 6. Size budget: from ~144 KB to ≤ 60 KB

Measured now (`wc -c`): `requirements.md` 44,446 B, `design.md` 70,303 B, `tasks.md` 29,680 B, total 144,429 B. Largest sections, measured with `awk` over `##` headings: design Components and Interfaces 27.6 KB (`vj-dsp` 14.6, `apps/web/src` 10.3), requirements criteria 29.4 KB, tasks list 26.2 KB, design Correctness Properties 15.0 KB, design Architecture 12.3 KB, requirements Glossary 7.8 KB.

Target split: requirements ≤ 22 KB, design ≤ 28 KB, tasks ≤ 10 KB. The appendix lives **outside** `.kiro/specs/` (proposed `docs/spec/appendix/vocal-joystick-p1.md`), so Kiro does not load it by default.

| # | Action | File | Est. saving |
|---|---|---|---:|
| 1 | Move R10 (Fitts), the Fitts Glossary terms, the Harada reference, the `fitts.ts` + Fitts controller contract, Properties 39–44, FITTS parameter rows and the Fitts task text to the P1 appendix. Leave a one-line pointer. | all three | 12 KB |
| 2 | Interfaces: keep only **cross-task contracts** (`RawFrame`, `FrameDecision`, `RuntimeParams`, `FrameSource`, `Profile`, `AppMode`/`AppEvent`, `DwellDetector`, studio `Operation`/`StudioState`/`stepStudio`, `LabelTrack`, verdict types). Module-internal helpers (percentile, window/mel builders, WAV codec, tuning internals, calibration controller internals) become one line each in a module table. Task 1 stubs then cover the listed contracts; the rest are written by the owning task. | design | 15 KB |
| 3 | Correctness Properties: one or two sentences each. Merge 11+12 (metric), 13+14 (pairs/recompute), 17+18 (gates → velocity), 29+30 (segments/commit), 32+33 (label track), 35+44 (determinism). Delete 19 if fixed speed wins. About 45 → 30 properties in P0. | design | 6 KB |
| 4 | Tasks: list property numbers once per [test] task ("Properties 4, 5, 11–13, 16–20") instead of the 45 "Property N / Validates" line pairs. Cut task prose that restates design signatures. Keep Owns / Done / Requirements. | tasks | 14 KB |
| 5 | Glossary: delete terms used in only one criterion and terms that restate a design value (`Audio_Block`, `Frame` details, `Profile_Serializer`/`Parser`, `Label_Parser`/`Serializer`, `Fixture_Recorder`, `Evaluator` prose, `Processing_Latency` duplicate, `Theme`, `Resurrection_Header`). Define them inline where they are used. | requirements | 4 KB |
| 6 | Delete requirements "Traceability" (renumbering history) and merge "Numbers and Sources" into the single design parameter table (one source of numbers). Strip spike-baseline parentheticals from R1.7, R3.8, R5.6, R5.7, R5.9 (they stay in the parameter table). | requirements | 4 KB |
| 7 | Delete design "Spike facts" table (cite `vj-core.js` and `REPORT.md` once) and the Decision log history (S1–S14, review0 resolutions, coordinator ¶). Replace them with a D-id table of ≤ 25 lines (G4-44). | design | 6 KB |
| 8 | Delete the Speed_Range sweep, derivation row and loudness prose (if H3 → fixed). Delete the pen-lift latency definition text, Freeze and Pen_Mode. | design, requirements | 3 KB |
| 9 | Testing Strategy: replace the EXAMPLE/EDGE/SMOKE criterion-id lists with one rule ("every criterion not covered by a property has one example test in the owning [test] task"). Error Handling: drop rows that restate a criterion verbatim. | design | 3 KB |
| 10 | Add new R13–R16 and the new properties and tasks (section 3) | all | −8 KB |
| | **Net** | | **≈ 59 KB** (−85 KB) |

**Risk of cutting.** Actions 2 and 4 remove context that implementers currently get from the spec. The mitigation is that task 1's stubs become the contract source for module-internal signatures; this needs the Coordinator's agreement, because design.md currently says "an interface change is made in this document first". If that rule must stay for every signature, skip action 2. The total is then about 75 KB, and the ≤ 60 KB target needs either the appendix to also take the evaluation/tuning internals, or the target raised.

**Check after the revision:** `wc -c .kiro/specs/vocal-joystick/*.md` ≤ 61,440 B, every `R13–R16` criterion appears in at least one task's `_Requirements_`, every remaining property number appears in exactly one [test] task, and no occurrence of `Pen_Mode`, `Freeze`, `Speed_Range` (if H3 → fixed) or `pumpkin` is left.
