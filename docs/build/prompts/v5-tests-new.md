# Test task v5-T2 (sonnet): new tests for the debate-v5 hands-free dock (no src edits)

Read docs/spec-debate/v5/DECISION.md first. Implementation (do not edit): apps/web/src/layout/index.ts (CONTROL,
STUDIO_TOOLBAR, layoutTargets with `palette`, `hit` areas, hitTest, stickyHit, parseDockTarget, colourTarget,
widthTarget), apps/web/src/core/session.ts (PALETTE, activate: dock cells, tools, undoOrCancel, liftPen on a control
while the pen is down, 'lift-pen' action, native 'place' in Rest only on CONTROL.pause, pause/faceRest restKind, the
availability rule for a manual Pause, spoken 'rest'/'resume' and the four width intents, spoken commands ignored in
Rest except "tiếp tục"), apps/web/src/model/voiceIntent.ts (new phrases), apps/web/src/app.ts `controlFaces` (pure,
exported).

Owns (new files only): apps/web/e2e/unit/dockLayout.test.ts, apps/web/e2e/unit/dockSession.test.ts,
apps/web/e2e/unit/controlFaces.test.ts. Use the rig style of apps/web/e2e/unit/freehandSession.test.ts.

Cover (fast-check where natural, seed 42, stage 1366×768 and random stages ≥ 1366×768):
- layout: top row order = STUDIO_TOOLBAR then Stop; every target ≥ MIN_TARGET_PX; Stop ≥ MIN_TARGET_PX from every other
  target's drawn rect; with PALETTE a bottom row of 8 colours + 4 widths below the canvas; canvas one MIN_TARGET_PX
  below the top row and not overlapping either row; hit areas of the top row reach y = 0 and of the bottom row reach
  y = stage.height, neighbours' hit areas do not overlap, Stop's hit area equals its rect; property: any point in a
  row's hit area hits that cell, any point inside the canvas rect hits 'canvas'; no palette → no bottom row (Calibrate
  unchanged); stickyHit keeps the previous control within exitPx outside its hit area and falls back to hitTest beyond.
- session: native place on each colour/width cell sets the ink (keeps point A of a two-point draft, R9.6); tool cells
  arm Line/Circle/Rect/Free and Move clears; wink-equivalent sequence Free → canvas point → stroke-points → place on a
  colour cell commits the stroke (pen lifted, kept) then changes colour; the Undo control with a draft drops only the
  draft (operations unchanged), in Move it undoes one; 'lift-pen' keeps a stroke of ≥ 3 points and returns to Move for
  a shorter one; manual Pause: 'locked'/'live'/'waiting' availability events do not end it, 'Rest' then 'live' does,
  native place on CONTROL.pause resumes, place anywhere else in Rest changes nothing; spoken "tạm nghỉ" pauses,
  "tiếp tục" resumes, any other spoken command in Rest changes nothing; four width words set 3/8/16/32.
- controlFaces: every STUDIO_TOOLBAR id, Stop and every palette cell has a face; exactly one colour and one width cell
  pressed (the current ink); the active tool pressed; Undo face label is "Hủy" iff a draft exists; Lock face shows
  "Mở khoá" while Held; Pause face is "Tiếp tục" in Rest.
Run only the new files, at most 2 times. Mark `// IMPLEMENTATION?` with the counterexample if src looks wrong.
Report to stdout.
