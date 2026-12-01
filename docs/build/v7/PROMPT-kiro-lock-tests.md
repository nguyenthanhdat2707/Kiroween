You are the vj-test-builder for the v7 lock fix. Read AGENTS.md, .kiro/steering/structure.md,
docs/INTERACTION-FROZEN.md, docs/build/v7/TASK-lock-fix.md and docs/build/v7/REPORT-lock-fix.md, and the implementation
packages/vj-vision/src/eyes.ts. Edit ONLY packages/vj-vision/test/eyes.test.ts (you may add a new test file under
packages/vj-vision/test/). Do not edit implementation files.
1. The two properties named in the report (P-eye-long-close near line 355, P-eye-lock-progress near line 503) encode
   the old bug (lock / progress counted while one eye is already open). Update their fixtures/expectations to the new
   required behaviour: the lock timer runs only while BOTH eyes are continuously closed. Explain each change in a
   comment citing TASK-lock-fix.md.
2. Add regression tests for the synthetic sequences 1-10 listed in REPORT-lock-fix.md (deterministic examples, plus a
   property: a left-eye hold with any right-eye blip <= WINK_BLIP_MAX_MS never produces 'long-close').
3. Run: npx vitest run packages/vj-vision/test/eyes.test.ts packages/vj-vision/test/eyeSides.test.ts — at most 2 runs.
   If an implementation bug is revealed, do not fix it: write it to docs/build/v7/REPORT-lock-tests.md.
Write a short summary (tests added, results) to docs/build/v7/REPORT-lock-tests.md. Do not commit.
