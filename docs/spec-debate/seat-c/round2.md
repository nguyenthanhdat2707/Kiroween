# Seat C — Round 2 (architecture and testability)

## 1. Responses

**Seat A**
- A-F1 (Freeze, pen toggle, dwell controls): **modify**. These become events in the pure `AppMode` reducer (my F4), which is unit-testable. Dwell screen navigation goes to P1, because 6 h on the critical path is too much.
- A-F2 (≤ 2 s auto-advancing calibration): **agree**. No UI events between steps means the controller can be tested with an injected `FrameSource` and clock.
- A-F4 (dwell progress): **agree**. `DwellDetector.update` returns `{progress, fired}`. Add the property "progress is monotone while hovered and resets on exit".
- A-F5 (`Min_Target_Px` 70): **agree**. It also simplifies P31.

**Seat B**
- B1 (accuracy definition, fail on empty sets, separate takes): **agree**. It pairs with my Node `evaluateFixture`.
- B2 (sample tagging, common timebase, onset): **modify**. Tagging and the timebase match my F5. Onset is reported as a diagnostic, and WAV marker alignment becomes P1.
- B3 (keep the spike's pooled variance): **agree**. The spike's evidence transfers and `vj-core.js` becomes the trainer's oracle.
- B5 (gate on raw RMS): **agree**. `RawFrame` carries both `raw` and `emphasized`.
- B6 (hysteresis): P1, only if chatter is observed.
- B7: **agree**. It is the same as my cut.
- B's "Fitts to P1": **disagree**. Fitts is the only quantitative proof for judges, and its scorer is pure and already contracted.

**Seat D**
- D1 (theme tokens and contrast P0): **agree**. I concede "theme last".
- D2 (Draw/Move): **agree**. It is one `penArmed` field, and P26 becomes "pen down ⇔ armed ∧ voice gate open".
- D4 (three screens, mic owned app-wide): **agree**. It shrinks `AppMode` and removes the R12.7 restart problem.
- D5: **modify**. Use A-F2's ≤ 2 s instead.
- D7 `clear()`: **agree**. It is testable as "clear = n undos". The stencil goes to P1.

**Seat E**
- E1 (ledger): **modify**. `gate.sh` writes `tasks.meta.json` itself, so the ledger cannot claim a run that did not happen.
- E2 (test builder may run only `gate.sh`): **agree**. It closes my F1 gap.
- E4 (12.8 fails on proxy): **modify**. That rule makes nothing READY before owner data exists. Instead, add a separate `owner-acceptance` verdict, which is the only one citable for R5.6/R5.7.
- E5, E7: **agree**.
- E8 (SubagentStop runs the gate): **agree**, only if the gate is path-scoped (my F7).

## 2. Final position (ranked)

1. **Contract-first design.md:**
   - `FrameSource` and `RawFrame` (`index`, `startSample`, `raw`, `emphasized`, `energyDb`, `mfcc`, `queueMs`).
   - Injectable `now` in `createRuntimePipeline` and `createCalibrationController`.
   - A pure `AppMode` reducer (three screens, Freeze, Draw/Move, dwell Undo/Clear/Export).
   - `DwellDetector` progress.
   - Task 1 commits typed stubs of all of these.
2. **Truthful gate.** Each [test] task runs in the same wave as its [impl] task. [impl] is READY only when its paired tests exist and pass. One gate per top-level task, scoped to `Owns:` paths. The gate writes the ledger.
3. **Accuracy in Node** with B1's definition. The browser gates latency, silence, smoke and privacy. A separate `owner-acceptance` verdict covers R5.6/R5.7.
4. **Defined latency.** Sample-tagged frames in one timebase. Replace P37 with an import check.
5. **Day-1 owner fixtures** from a prompted recorder (WAV plus Label_Track), then a day-2 vertical slice.

**Concessions:** theme tokens move to P0 (D1); pooled variance (B3); calibration timing goes to A and D; browser onset alignment is P1, not cut.
