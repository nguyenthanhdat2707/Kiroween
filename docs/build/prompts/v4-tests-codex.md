# Test task v4-T9 (sonnet): regression tests for the six Codex v4 findings (no src edits)
Read docs/evidence/reviews/codex-v4-review.md (the findings and their repro sequences) and the fix commit
`git show bee7050` (session.ts finishPreview/spoken stale gate/availability Rest recovery, pipeline.ts neutral shift on
reanchor, eyes.ts other-eye check). Owns (new file): `apps/web/e2e/unit/codexV4Regression.test.ts`, and you may add
cases to `packages/vj-vision/test/eyes.test.ts`.
One test per finding, written as the repro Codex describes, asserting the FIXED behaviour:
1. "giữ" → availability Rest (face lost) → availability live: pointer Tracking again; shapes and "thả" work.
2. Pipeline (harness like apps/web/e2e/unit/pipelineLock.test.ts, stage 1200 wide): lock at x=900, head to the pose
   mapping to x=600, reanchor → cursor stays at 900; afterwards turning the head far enough reaches x≈0 and x≈1200
   (no permanently unreachable band).
3. Freehand: "vẽ tự do", stroke-points before and AFTER the "xong" onset; "xong" (onsetMs between them) commits only
   points up to the onset.
4. Preview open; a wink-style confirm (onset T1) acts; then a "hủy" result with onset T0 < T1 arrives → no undo, no
   cancel, one 'info' feedback "bỏ qua".
5. Preview open; "giữ" (Held); "xong" / "chốt" / confirm → one operation committed at the held point.
6. eyes: (0,0)@0 → (0.9,0)@100 → (0,0.9)@250 → (0,0)@400 never emits a wink.
Run only the changed files, at most 2 times. Mark `// IMPLEMENTATION?` with the counterexample if a fix is incomplete.
