I'll start by reading the decision doc, the review findings, and the commit diff.
All 7 stale tests are updated to the decided behaviour and the new tests are added. The five changed test files pass: 130 tests in the four `apps/web/e2e/unit` files and 49 in `packages/vj-vision/test/eyes.test.ts`. I used two runs: a baseline of 7 failures, then this passing run.

I edited no files under `src`. The `src` files are under `packages/*/src` and `apps/web/src`. The test files aren't covered by any tsconfig, so I did not typecheck them. The `git status` entries for `docs/build/` and `docs/evidence/` were already there before I started.

I wrote no `// IMPLEMENTATION?` markers, because I found no counterexample in `src` that looked wrong.

I haven't confirmed that the new tests fail against the pre-fix `src`. A third run was over the limit and mutating `src` is not allowed. So I only know they pass on the current code.

**Updated tests**
- **`codexV4Regression.test.ts`:**
  - A manual Pause now releases a Held lock, so the pointer is Tracking.
  - The availability events `live`, `waiting`, `locked`, `Rest`, `live`, `locked` and `live` all leave it in Rest.
  - Only the `resume` action ends it.
- **`dockSession.test.ts`:**
  - The "`Rest` event then `live`" test now expects the session to stay in Rest.
  - The availability property now includes `Rest`.
  - I added a test that the `resume` action ends the Pause.
- **`dockLayout.test.ts`:** The bottom-row hit areas must reach `stage.height + 1`, and the last cell `stage.width + 1`. I also added a test that `hitTest` at the clamped corner points hits the bottom cells.
- **`eyeCheck.test.ts`:**
  - The `winkPhase` helper now uses 5-sample closures (132 ms). The old 4-sample closures span 99 ms and no longer count as winks.
  - This fixed the three failing tests.
  - I added a `bothClosures` helper for the long-closure tests.

**New tests**
- **`dockSession.test.ts`:**
  - Held + place on `CONTROL.lock` gives Reanchor.
  - Held + place on another control activates it.
  - Held + place on the canvas or on empty stage changes nothing.
  - Dock Lock locks at the activation point.
  - A native place with `onsetMs` older than `lastCommandOnsetMs` is dropped. A newer one acts and becomes the latest. An equal one is accepted.
  - An older spoken Undo arriving after a dock Undo is dropped (the Codex #4 repro).
  - After `lift-pen`, a place on Undo with `onsetMs` at or before `draftEndedMs` changes nothing. A later one undoes. The Codex #2 repro is covered.
  - Manual Pause from Held or Reanchor gives Tracking.
- **`eyes.test.ts`:**
  - Close-stagger tests:
    - One eye closed 500 ms, then both 100 ms, fires nothing.
    - A stagger of 100 ms or less fires with onset at the first eye.
    - A 99 ms versus 132 ms boundary is checked.
  - Cut-closure (`needOpen`) tests:
    - A 2500 ms closure cut by an invalid frame fires nothing.
    - After a cut, a new closure fires only once both eyes were seen open.
    - Half-open eyes, or one eye still closed, do not count as seen open.
    - A lost frame while the eyes are open does not block the next closure.
- **`eyeCheck.test.ts`:**
  - **Glare:** Glare on one eye keeps the other eye's wink and gives longClose false. It also covers a mirrored user and glare on both eyes (Camera message).
  - **Wink holding:**
    - A single-frame wink does not count.
    - The 99 ms versus 132 ms boundary is checked.
    - Winks are timed by `tMs`, and three frames are needed without `tMs`.
    - A lone closed frame between real winks doesn't break detection.
  - **Margins:** The 0.65/0.35 margins are checked.
  - **Long-closure window:**
    - A 2000 ms rest closure alone gives longClose false, and adding a 700 ms closure gives true.
    - The 1683 ms versus 1716 ms boundary is checked.
    - A property check covers lengths from 2 to 80 samples.

Each test names its requirement or review finding in a `// Validates:` comment.
