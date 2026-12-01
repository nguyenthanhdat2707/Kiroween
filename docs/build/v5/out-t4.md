The current `eyeCheck.ts` makes usability an AND over both eyes and uses the new constants. I'll update the five assertions that depend on the old values, then run the file.
The privacy rule doesn't change this task. Next I'll update the glare tests, the constants test, and the window-boundary test.
Edits are in. Running the file now (first of two allowed runs).
All 27 tests pass. Two comments in the review-fix block still describe the old per-eye usability, so I'll correct them and do the second and final run.
`apps/web/e2e/unit/eyeCheck.test.ts` now matches commit HEAD. All 27 tests pass, in two runs of that file only. I changed no source files.

Five tests asserted the old thresholds or the old per-eye usability, and I updated them:

- **Long-closure boundary (min):** the test now uses 600 ms. Samples 18 → 594 ms is false, and 19 → 627 ms is true.
- **Constants test:** now expects WINK_CHECK_MS = 120, LONG_CLOSE_CHECK_MS = 600, LONG_CLOSE_CHECK_MAX_MS = 1500.
- **Glare property (kept as a property test):** glare on one eye now gives no winks, `longClose` false, `swap` false, and the camera message.
- **Glare on a mirrored user:** now expects `swap` false, no winks, `longClose` false, and the camera message. The swap cannot be inferred from one usable eye.
- **Max-window boundary:** 1485 ms (45 samples) counts, 1518 ms (46 samples) does not.

I also updated the file header, the helper comments, and the review-fix block title and comments so they describe the both-eye rule. The other property tests needed no changes.
