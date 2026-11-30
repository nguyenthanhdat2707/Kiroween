# Seat E round 2: Kiroween judge lens

## 1. Responses to other seats

**Seat A F1 (block, hands-free control): agree, modify.** Judges will ask whether the product works for the stated user. Undo, Freeze and Export must be reachable without a hand. I accept dwell-only for those controls. Microphone start stays a single helper or switch action, since browsers require a user gesture.

**Seat A F2 (block, 5 s calibration takes): agree.** Shorter takes also cut dead air in the 3-minute video. I adopt A's 2 s capture per class with rest, not D's 2.5 s, because A cites P03's 1–2 s per turn (`chi-09.03.pdf` p.355, via `w1/findings.md`).

**Seat A F5 (40 px targets): agree.** Drop 40 px from the gated Fitts block. Use D's dwell ring on 70 px targets.

**Seat B F1 (block, accuracy denominator): agree.** A judge who reads `fixtureSource` or accuracy numbers will check the denominator first. The fix belongs in the spec, and it costs 2–3 h.

**Seat B F2 (block, latency timebase): agree.** The judge value is the p95 and the onset figure with misses. I keep my round 1 proposal to show the labelled onset and misses, and move the rest to P1 with C's F5.

**Seat C F1 (block, gate and test waves): agree.** The gate verdict is the only machine-written evidence I can cite, so per-task gate runs must work. Adopt C's per-top-level-task gate, with `<task-id>` mapped to test paths.

**Seat C F2 (block, browser accuracy): agree.** Move accuracy to Node. Keep the browser run for latency, silence and privacy, which a judge can watch.

**Seat C F3 (block, `FrameSource`): agree.** Stubs and a `FrameSource` interface let the test builder and the implementer work in parallel. Both are visible Kiro workflow steps.

**Seat D F1 (block, theme in P1): agree, modify.** Move R11.1, R11.2, R11.3 and R11.7 to P0. Keep the contrast check as a Vitest unit test, not a build script. Keep the decorative motion in P1, as D proposes.

**Seat D F2 (block, Draw/Move): agree, modify.** This is the same fix as A's F1 pen toggle. Use one dwell-activated Pen up/down toggle, with Voice_Gate alone driving velocity. Do not keep R9.1 as written.

**Seat D F3 (block, Resurrection header): agree.** It is a 0.5 h text change, and the judge reads it in the first 30 seconds.

**Seat D F4 (concern, three screens): agree.** C's `AppMode` state machine is the basis for it. Keep a persistent Stop Mic control.

**Seat D F5 (concern, 2.5 s): disagree.** Use A's 2 s. See above.

**Seat D F6 (concern, dwell ring and compass): agree.** Dwell progress on targets is also the feedback A asks for (A F4).

**Seat D F7 (concern, Clear and stencil): modify.** `clear()` is a cheap P0 addition. The Halloween stencil is P1, since it adds a feature to test and the judge sees it only if the core already works.

## 2. Final position

Ranked changes the spec must adopt:

1. **Kiro evidence chain.** A SubagentStop hook runs `scripts/gate.sh <task-id>` per top-level task and writes `tasks.meta.json`. Add `.kiro/agents/vj-test-builder.json` and `.kiro/hooks/` to `structure.md`. Cost about 3 h. Evidence: `kiro-spike-a/REPORT.md` T2; my round 1 findings 1, 3, 8.
2. **Dwell-only operation.** Every control after microphone start works by dwell: Freeze, Undo, Clear, Export, Recalibrate, Pen toggle, and mode switches. Target size is 70 px. Cost about 6 h (A F1, D F2).
3. **Theme split.** Halloween tokens, the Resurrection header, and text contrast are P0. The contrast check is a unit test. Decorative motion and the stencil are P1 (D F1, D F3, my round 1 finding 5).
4. **Three-screen flow and calibration.** Calibrate and Check, Voice Studio, Fitts Benchmark. Calibration uses 2 s capture per class with a visible countdown (C F4, D F4, A F2).
5. **Accuracy in Node, labelled honestly.** Score voice-open frames only. Report `fixtureSource` as owner or proxy, and produce one owner-session PNG for `docs/evidence/demo/` (B F1, C F2, my round 1 finding 6).

**What I concede:** the build-time contrast script (my finding 5), 2.5 s takes (D F5), and 40 px targets (A F5).

**Still open for the owner:** whether `.kiro/agents/` and `.kiro/hooks/` may join the ownership table. Changes 1 and 2 depend on it.
