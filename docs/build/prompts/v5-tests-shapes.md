# Test task v5-T8 (sonnet): tests for the preset shapes, curve and shapes panel (no src edits)

Read docs/spec-debate/v5/DECISION-shapes.md and docs/INTERACTION-FROZEN.md, then `git show 7162930 -- apps/web/src`
(draw/model/stamps.ts, draw/model/operations.ts, draw/model/voiceShapes.ts, draw/render/index.ts, model/voiceIntent.ts,
core/session.ts, core/commandTable.ts, layout/index.ts, app.ts controlFaces). Implementation must NOT be edited.

New files only: apps/web/e2e/unit/stamps.test.ts, apps/web/e2e/unit/shapesPanel.test.ts. Cover (fast-check, seed 42):
- stamps: 13 stamps with unique ids and Vietnamese names; every outline stays inside its unit box; aspect 'free' only
  for the ellipse; placing A (centre) then B commits one operation sized from |dx|,|dy| as specified (ellipse rx/ry;
  others keep aspect from max(|dx|,|dy|)); B closer than SHAPE_MIN_PX commits nothing; undo/redo remove/restore it;
  render draws without throwing on the minimal Canvas2DLike double and does not change lineWidth with size.
- curve: start → end → control commits one operation with the three points; Hủy at each step drops it.
- voice: every shape name (with and without "hình", plus "bầu dục", "quả bí ngô") parses; with a size draws at once
  centred at the latched point; without a size arms with A at the cursor; "hình mẫu" opens the panel.
- panel: layout while open has every cell ≥ 130×100 at 1366×768 and the Đóng cell; background targets are inert
  (native place on a top-row or bottom-row target changes nothing); a cell arms its tool and closes the panel; Đóng,
  "hủy", the Undo control and 'cancel' close it; Stop still works; opening lifts an open pencil stroke; the "Hình mẫu"
  face shows the armed stamp's name.
Run only the new files, at most 2 times. Mark `// IMPLEMENTATION?` with the counterexample if src looks wrong.
Report to stdout.
