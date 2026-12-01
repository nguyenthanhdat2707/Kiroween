# Test task v6-T5 (sonnet): eye sides and 1.5 s lock (no src edits)
Read docs/INTERACTION-FROZEN.md (Eye sides, Lock rows) and `git show HEAD -- packages/vj-vision/src/eyes.ts
apps/web/src/calibration/eyeCheck.ts`. Now: longCloseHoldMs = 1500; DEFAULT_EYE_SWAP = true; summarise() sets
swapMeasured only when a side step is unambiguous, else swap = DEFAULT_EYE_SWAP; resolveEyeProfile(profile, flip)
returns the runtime profile (measured or default swap, XOR flip; ranges and wink flags swapped when it differs from the
stored swap); normaliseEyes(eyes, null, true) swaps channels without a profile.
Update the failing tests in packages/vj-vision/test/eyes.test.ts (lock timing now 1500 ms) and
apps/web/e2e/unit/eyeCheck.test.ts (undetermined swap → default true, swapMeasured flag), and add tests for
resolveEyeProfile and normaliseEyes' swapWithoutProfile (new file packages/vj-vision/test/eyeSides.test.ts).
Owns those three files. Run only them, at most 2 times. Report.
