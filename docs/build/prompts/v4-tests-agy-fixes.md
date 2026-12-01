# Test task v4-T10 (sonnet): tests for the agy flow-review and Codex verify fixes (no src edits)
Read `git show 2e63783` (the fix commit), docs/evidence/reviews/agy-v4-flows.md (findings 1-9, 15, 17) and
docs/evidence/reviews/codex-v4-verify.md (the "new defect"). You own test files only:
`apps/web/e2e/unit/codexV4Regression.test.ts` (update) and a new `apps/web/e2e/unit/agyV4Regression.test.ts`.
Never edit anything under `src/`.

1. UPDATE codexV4Regression #1: the owner-approved behaviour changed. "giữ" → availability Rest → live: the pointer
   stays Held at the held position (lock survives face loss); "thả" then gives Reanchor. A pointer that was Reanchor
   when the face was lost comes back Held.
2. Face loss keeps drafts: "hình tròn" + "chốt" (point A, Preview) → Rest → live: still Preview with the same A, and
   "chốt" then commits one Circle. Freehand "vẽ tự do" with ≥ 3 points → Rest: one Free operation committed, phase
   back to Move; with < 3 points → no operation, no Preview left.
3. stroke-point is ignored while availability is 'locked' or 'Rest'.
4. Spoken "hủy" in Move with no overlay and pointer Tracking: no undo (ops unchanged), one 'info' feedback containing
   "hoàn tác". "hủy" with a Preview open still clears the draft; "hoàn tác" still undoes.
5. "căn giữa" parses to { kind: 'recentre' } and, in Voice Studio, emits a 'measure-centre' effect.
6. spoken controller (harness like apps/web/e2e/unit/spokenController.test.ts):
   a. an energy onset older than MAX_ONSET_AGE_MS before the first partial is not used (onset = first partial time −
      PARTIAL_LAG_MS); a recent one is used;
   b. a partial containing "[unk]" (e.g. "[unk] hủy") never fast-fires; the clean "hủy" does after FAST_QUIET_MS.
7. Pipeline (harness like apps/web/e2e/unit/pipelineLock.test.ts, stage 1200 wide): Codex verify repro — held x=900,
   release with the head at a yaw beyond the stage edge (e.g. 26° with neutral 0 and range 22°): after the reanchor a
   further 0.5° turn moves the cursor by about 0.5° × (1200 / 44) ≈ 14 px (assert < 40 px), not ~120 px. The lock sink
   receives a `neutral` pose on 'reanchored'.

Run only the two files, at most 2 times. If a fix looks incomplete, keep the test asserting the intended behaviour,
mark it `// IMPLEMENTATION?` with the counterexample, and say so in your final message.
