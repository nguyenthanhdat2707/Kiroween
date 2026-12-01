The privacy rule has no bearing on this test-only edit. Next I'll run the eyes test file once to confirm the three failing tests before editing.
All three tests fail as described. Next I'll update the first one, the "refractory: a hold click…" test. Its hold now fires at its own 500 ms right after the long-close.
Next, the property test and its describe header.
Last, I'll add the winkProgress test for an other eye that reads 0.40.
The three tests and the new winkProgress test are updated. Running the file for the second and last time.
The new winkProgress test fails on its first closed frame, and I'm leaving it failing rather than weakening it. Summary below.
v5-T9 is partly done. The three tests you named now pass, but my new winkProgress test fails on one frame, and I did not change the implementation.

**Result of the second and last run** (`npx vitest run test/eyes.test.ts`, run from `packages/vj-vision`): 63 passed, 1 failed, 64 total.

**Updated and passing:**
- **"refractory: a hold click … after a long-close…"** is now "a clean hold right after a long-close fires at its own 500 ms". The hold fires at its 500 ms frame, 561 ms after the long-close, and a hold held 3 frames longer fires at that same frame.
- **"P-eye-refractory…"** is now "a second clean hold fires iff its eye is still closed at its own 500 ms, regardless of the first click". The property has no refractory check and passes over 100 seeded runs.
- **"unit: a second hold whose eye opens before…"** is now "a second clean hold fires at its own 500 ms right after a click". A second hold with 1 open frame between fires at its own 500 ms. A hold of 15 closed frames (495 ms) fires nothing.

**Failing, as a finding:** the new test "winkProgress is null while the other eye reads 0.40, and a bar shows once it reads open" fails. On the first closed frame, `winkProgress` returns `{ side: 'left', progress: 0 }` instead of null. The start-of-closure branch in `stepEyes` creates the closure without setting `otherOpen`. The field is only set on later frames, so the check `otherOpen === false` does not apply yet. The fix belongs in `packages/vj-vision/src/eyes.ts`: set `otherOpen: eyes-other < openBelow` when the closure starts. I did not weaken the assertion to hide this. The owner or the implementer needs to decide the fix.

**Edited file:** `packages/vj-vision/test/eyes.test.ts` only. The `git diff --stat` line also counts earlier uncommitted edits to this file, which were there before this step. No other files changed, and I created no temporary files.
