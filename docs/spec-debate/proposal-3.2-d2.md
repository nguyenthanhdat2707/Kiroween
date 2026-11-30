# Proposal 3.2-d2 — which frames enter the burst mean d²

**Conflict.** `packages/vj-dsp/test/command.test.ts` "labelling: a clear 10/12 majority for class 2 gives CANCEL" expects acceptance. R14.2 / design Property 26 say `unknown-d2` when "the mean Mahalanobis d² of its Voiced_Frames to the winning class" exceeds `D2_FACTOR` × p95. In the fixture the 2 minority frames are class-0 MFCCs (vec(0)) against the class-2 mean vec(-10), variance 1 → d² = 1200 each; mean over all 12 voiced frames = 200 > 1.5 × 4 = 6, so the spec-literal implementation rejects `unknown-d2`.

**Options.**
1. Spec change: mean d² over the frames that voted for the winning class (here 10 frames, d² = 0 → accepted). Matches the test; minority frames already "count against" the burst via `VOTE_FRACTION`. Risk: an off-model sound whose few confident frames happen to sit near a class mean passes more easily.
2. Test change: keep spec; make the minority frames' MFCC near the class-2 mean (only the classification differs), or expect `unknown-d2`.
3. Robust statistic: median d² over voiced frames (accepts here, still spec-like). Needs a spec wording change too.

**Recommendation:** option 1 (winner-voting frames) — coordinator to confirm (H4 reference behaviour not checked). Implementation in `command.ts` is a one-line filter once decided; not applied now.
