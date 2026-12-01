# Test task v6-T6 (sonnet): tests for commit 3ff9382 (no src edits)
Read docs/spec-debate/v5/DECISION-assist.md and docs/build/v5/out-cxassist.md (lists 16 tests that now fail because of
the intended change, with reasons). Update those 16 tests (draw, dockSession, freehandSession, codexV4Regression,
agyV4Regression) to the new behaviour — keep their intent: where a test needs a raw freehand stroke, turn assist off or
draw a shape that is not recognised. Add new files apps/web/e2e/unit/assist.test.ts (pure recognition/snapping in
draw/model/assist.ts: lines, circles/ellipses, squares/rectangles incl. rotated ≤ 15°, triangles, a square with a
wandering third side becomes a square, signature/wavy/spiral stay freehand, thresholds at their boundaries, fast-check
seed 42) and apps/web/e2e/unit/confine.test.ts (confinement start/release rules at the session/app-pure level that is
testable; undo after correction restores raw once). Run only changed/new files, at most 2 times. Mark
`// IMPLEMENTATION?` with a counterexample if src looks wrong. Report.
