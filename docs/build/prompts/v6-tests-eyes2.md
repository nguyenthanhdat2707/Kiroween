# Test task v6-T4 (sonnet): eye detector after the owner's real-use report (no src edits)
Read docs/INTERACTION-FROZEN.md (rows Click, Back, Lock) and `git diff HEAD -- packages/vj-vision/src/eyes.ts`.
Behaviour now: (1) both eyes closed together (stagger ≤ CLOSE_STAGGER_MS counts from the first eye) fire ONE
'long-close' when held longCloseHoldMs = 800 ms, WHILE STILL CLOSED; holding longer fires nothing more; reopening fires
nothing; < 800 ms (blinks) fires nothing; onsetMs = first closing eye; `lockProgress(state)` gives 0..1 during the hold,
null otherwise or after firing. longCloseMinMs/MaxMs are no longer used for firing. (2) a one-eye hold counts the other
eye as open below otherOpenBelow = 0.5 (was 0.35); winkProgress is null while the other eye reads ≥ 0.5.
Update packages/vj-vision/test/eyes.test.ts (the 16 failing tests: long-close window, rest > 1500 ms, boundaries,
refractory interplay, stagger, winkProgress threshold) to this behaviour; add lockProgress tests and "rest 3 s locks
once at 800 ms". Owns that file only. Run only it, at most 2 times. Report.
