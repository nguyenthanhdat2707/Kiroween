# Test task v4-T8 (haiku): two fixture/assertion fixes (no src edits)
Owns: `apps/web/e2e/unit/spokenController.test.ts`, `apps/web/e2e/unit/freehandSession.test.ts`.
1. spokenController "after loud speech, the engine receives the block scaled up and clipped": the gain now starts only
   after speech is heard and only raises speech quieter than about −22 dBFS RMS (max ×8); −6 dBFS speech is not
   scaled. Use a quiet-speech fixture instead (e.g. constant 0.03 ≈ −30 dBFS after a few quiet blocks at 0.001):
   expect values > 0.03 and ≤ 1. Keep "quiet-only input is fed unscaled" (it passes now; remove its IMPLEMENTATION?
   marker and update its comment).
2. freehandSession "P-free-short": the lift point is no longer appended when it equals the last recorded point, so a
   start point plus ONE appended point refuses on "xong" (feedback bad, phase stays Preview Free); start + two points
   commits. Update the assertion and remove the IMPLEMENTATION? marker.
Run only these two files, at most 2 times. Report counts.
