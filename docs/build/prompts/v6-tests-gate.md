# Test task v6-T3 (haiku): speaker gate fails closed (no src edits)
Read `git show HEAD -- apps/web/src/audio/spoken.ts`. With "Chỉ nghe giọng tôi" on, a clip with fewer than 2 voiced
frames is now ignored with gated = 'not-enough-voice' (fail closed). Update the 2 failing tests in
apps/web/e2e/unit/spokenGate.test.ts ("an unvoiced sound … is not gated" and the property "fewer than 2 voiced frames
is never gated") to assert this, and keep that speakerOnly OFF still lets such a clip through. Owns that file only.
Run only it, at most 2 times. Report.
