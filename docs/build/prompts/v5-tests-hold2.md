# Test task v5-T9 (haiku): refractory no longer blocks a one-eye hold (no src edits)

Read `git diff HEAD -- packages/vj-vision/src/eyes.ts`. A one-eye hold now fires at winkHoldMs (500 ms) of a clean hold
whenever the other eye is clearly open (< openBelow), regardless of quietUntilMs (a hold already needs the eye to
reopen first); `winkProgress` returns null while the other eye is not clearly open (closure.otherOpen === false).
Long-close still sets the refractory. Update the 3 failing tests in packages/vj-vision/test/eyes.test.ts
("refractory: a hold click … after a long-close…", "P-eye-refractory…", "unit: a second hold whose eye opens before…")
to: a second clean hold fires at its own 500 ms even right after a click; and add one test that winkProgress is null
while the other eye reads 0.40. Owns: that file only. Run only it, at most 2 times. Report.
