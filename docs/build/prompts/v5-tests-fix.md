# Test task v5-T3 (sonnet): tests for the review fixes in d9b1e86 (no src edits)

Read docs/spec-debate/v5/DECISION.md (updated §2 and §6), docs/build/v5/out-codex.md and out-agy.md (the findings),
then `git show d9b1e86 -- apps/web/src packages/vj-vision/src`. Implementation must NOT be edited.

1. These 7 tests assert the pre-review behaviour; update them to the decided behaviour:
   - codexV4Regression.test.ts "debate v5: explicit Pause with a Held pointer is ended by face Rest then live…" and
     dockSession.test.ts "a 'Rest' event then 'live' ends a manual Pause": a manual Pause now releases the lock
     (pointer Tracking) and is ended ONLY by Resume (native place on CONTROL.pause, 'resume' action, "tiếp tục");
     every availability event ('Rest', 'live', 'locked', 'waiting') leaves it in Rest.
   - dockLayout.test.ts bottom-row hit areas: they now reach stage.height + 1 (and the last cell stage.width + 1) so
     the clamped edge point (y = height, x = width) is inside.
   - eyeCheck.test.ts (3 tests): winks must be held ≥ WINK_CHECK_MS (100 ms by tMs, or 3 frames without tMs) with
     mine ≥ 0.65 and other ≤ 0.35; usability is per eye (one unusable eye keeps the other's wink); longClose needs both
     eyes usable and one closure in [LONG_CLOSE_CHECK_MS, LONG_CLOSE_CHECK_MAX_MS] = [500, 1700] ms.
2. New tests (add to the same files; Owns = the files named here plus packages/vj-vision/test/eyes.test.ts):
   - session (dockSession.test.ts): Held + native place on CONTROL.lock → Reanchor; Held + place on another control
     activates it; Held + place on canvas via native place changes nothing; dock Lock locks at the activation point;
     a native place with onsetMs older than lastCommandOnsetMs is dropped and a newer one sets it; after 'lift-pen'
     (draftEndedMs set) a place on Undo with onsetMs ≤ draftEndedMs changes nothing, a later one undoes; manual Pause
     while Held gives Tracking.
   - eyes (eyes.test.ts): one eye closed 500 ms then both 100 ms → nothing; stagger ≤ CLOSE_STAGGER_MS (100 ms) still
     fires with onset at the first eye; a both-eye closure of 2500 ms cut by an invalid frame mid-way fires nothing
     (needOpen); after a cut, a new closure fires only once both eyes were seen open.
   - eyeCheck: glare on one eye (span < 0.15) keeps the other eye's wink, longClose false; a single-frame wink does
     not count; a 2000 ms rest closure alone gives longClose false, plus a 700 ms closure gives true.
Run only the changed files, at most 2 times. Mark `// IMPLEMENTATION?` with the counterexample if src looks wrong.
Report to stdout.
