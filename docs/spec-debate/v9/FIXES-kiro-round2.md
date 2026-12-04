# Round 2: the full `npx vitest run` in apps/web still has 9 failing tests in 3 files you did not touch

Same rules as before (tests only, no implementation edits, no commit, at most 2 runs per file).

- `apps/web/e2e/unit/draw.test.ts`: "R9.9 (debate v5): the presets are exactly eight colours and four widths" expects ['Mảnh','Vừa','Đậm','Rất đậm']; now ['Thin','Medium','Thick','Extra thick'] (check the exact last name in `model/index.ts`).
- `apps/web/e2e/unit/session.test.ts`: same R9.9 test (initial state).
- `apps/web/e2e/unit/shapesPanel.test.ts` (6 failures): Vietnamese labels ('Hủy', 'Hình mẫu', 'Đường cong', 'Đóng') are now English
  ('Cancel', 'Shapes', 'Curve', 'Close'; read the real values from the source); and two pencil tests ("lifts an open pencil stroke…", "a stroke too short…") start a
  stroke with an instant pen-down: advance the session clock past PEN_DOWN_DELAY_MS (1000 ms) before expecting phase 'Preview'.

If a failure is not explained by these two causes, do not edit the test: write `docs/spec-debate/v9/BUG-<topic>.md`.
Then run `npx vitest run` ONCE in apps/web at the end and report the totals via worker_done.
