# Test task v6-T1 (sonnet): tests for commit 151f8f9 (no src edits)

Read docs/INTERACTION-FROZEN.md (final) and `git show 151f8f9 -- apps/web/src packages/vj-vision/src`
(report: docs/build/v5/out-agy6a.md). Implementation must NOT be edited.
1. Update the 4 failing tests to the new behaviour: apps/web/e2e/unit/dockLayout.test.ts (bottom row now ends with
   control:tool:EraseShape, control:tool:ErasePen; 14 cells ≥ MIN_TARGET_PX at 1366 px; the last cell reaches
   stage.width + 1) and apps/web/e2e/unit/wordsCard.test.ts ("Cách dùng" rows: Chốt = mắt PHẢI, Hủy / Hoàn tác = mắt
   TRÁI, "Giữ con trỏ").
2. New file apps/web/e2e/unit/v6Session.test.ts covering: native 'back' action (with onsetMs) drops a draft, else
   undoes one, never in Rest, ordered by onset like eye clicks; Tẩy hình: arm, place on a shape outline (≤ 12 px)
   deletes the topmost such shape, elsewhere nothing, Làm lại restores it; Tẩy nét: down / stroke points / up commits
   one ErasePen op with width ≥ 16, off-canvas lift, Hủy drops it; voice "tẩy hình" / "tẩy nét"; controlFaces labels
   "Giữ trỏ" / "Thả trỏ" and the two eraser faces; the head mapping with invertX mirrors x around the centre (pure
   function in packages/vj-vision head.ts) — put that one in packages/vj-vision/test/headInvert.test.ts.
Owns: those files. Run only them, at most 2 times. Mark `// IMPLEMENTATION?` with a counterexample if src looks
wrong. Report to stdout.
