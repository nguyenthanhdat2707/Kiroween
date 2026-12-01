You are the vj-test-builder for v7. Read AGENTS.md, .kiro/steering/structure.md, docs/INTERACTION-FROZEN.md,
docs/build/v7/TASK-icon-symmetry.md, docs/build/v7/REPORT-icon-symmetry.md, docs/build/v7/REPORT-lock-tests.md.
Edit ONLY test files (apps/web/e2e/unit/*.test.ts, packages/vj-vision/test/*.test.ts); never implementation.
1. Symmetry: write apps/web/e2e/unit/symmetry.test.ts covering the "What Kiro Should Test" list for Task B in
   REPORT-icon-symmetry.md (pure mirror functions + properties: involution, y unchanged, colour/width kept, flipX on
   asymmetric stamps; commit pairs per tool with shared pairId; shape assist + symmetry + undo/redo: first undo
   restores BOTH raw strokes, redo restores both corrected, second undo removes both; Tẩy hình deletes only the
   clicked shape; default OFF; mirror axis never in renderOperations/PNG).
2. Lock C1 regression (coordinator fixed it in packages/vj-vision/src/eyes.ts, `strictBoth`): add to
   packages/vj-vision/test/eyesLock.test.ts: left held 0.9 from 0; right 0.9 at 100 then 0.4 from 110 to 3000 ms →
   no 'long-close'. Mirror for the right side. Also: a closure that STARTS with both eyes closed keeps hysteresis
   (existing test near line 185 must still pass unchanged).
3. Task A (gentle lock icon) only if paintOverlay can be tested with a fake 2D context already used in the suite;
   otherwise list it as Playwright work in your report.
Run only your files (npx vitest run <files>), at most 2 runs. If you find an implementation bug, do not fix it; report
it. Write docs/build/v7/REPORT-symmetry-tests.md. Do not commit.
