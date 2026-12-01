# Test task v5-T4 (haiku): align eyeCheck tests with commit HEAD (no src edits)

Read `git show HEAD -- apps/web/src/calibration/eyeCheck.ts` and docs/spec-debate/v5/DECISION.md §7. Five tests in
apps/web/e2e/unit/eyeCheck.test.ts assert the previous thresholds. Update them to the current implementation:
WINK_CHECK_MS = 120, LONG_CLOSE_CHECK_MS = 600, LONG_CLOSE_CHECK_MAX_MS = 1500 (use the exported constants, not
literals, and recompute the boundary samples), and a wink needs BOTH eyes usable (span > 0.15): glare on one eye now
gives winkLeft = winkRight = longClose = false (the user gets dwell), with the camera message. Keep the property tests.
Owns: apps/web/e2e/unit/eyeCheck.test.ts only. Run only that file, at most 2 times. Report to stdout.
