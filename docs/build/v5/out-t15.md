I'll start by reading the decision and the implementation report.
Now draw.test.ts edits.
All 16 failing tests are updated, and the two new test files are written. Every file I touched passes. I only ran the changed and new test files, not the full suite, and I didn't run `scripts/gate.sh`, so there's no READY verdict.

| File | Result |
|---|---|
| `draw.test.ts`, `dockSession.test.ts`, `freehandSession.test.ts`, `codexV4Regression.test.ts`, `agyV4Regression.test.ts` | 161 passed in one run |
| `assist.test.ts` (new) | 69 passed |
| `confine.test.ts` (new) | 36 passed |

`assist.test.ts` took two runs and the others took one. The first `assist.test.ts` run had one failure, a wrong fixture of mine, which I fixed. The new files also type-check (`tsc --noEmit`, using a temporary config in `/tmp` that I deleted).

**The 16 updated tests.**
- **Four session files:** `live()` now sends `set-shape-assist` with `enabled:false`. They test raw freehand and plain two-point behaviour, and a straight test stroke would otherwise become a Line.
- **`draw.test.ts`:** the generated states and `blank()` set `shapeAssist:false`, so snapping can't move B or refuse a commit.
- **R9.4 preview test:** it now previews through a DrawState with assist off. A bare Phase has no ink, so it always previews with assist on. I added a check that a bare Phase equals a DrawState with a fresh ink.

**New tests.**
- **`assist.test.ts`:**
  - Recognition covers lines, circles, ellipses, squares, rectangles, rotated rectangles, triangles, and a square with a wandering third side.
  - Signature, wavy, spiral, S-curve, zigzag, figure-8 and V strokes stay freehand.
  - Boundaries are pinned on both sides: closure 19/21 %, equal axes 11/13 %, minimum size, minimum side, 4/5 % bow, 15°/30° rotation, 7° angle, 18 px anchor, 10 % square snap.
  - Anchors, centre-only snapping for circles and stamps, and preview equals commit are covered. The model undo gives back the raw stroke once.
  - fast-check uses seed 42.
- **`confine.test.ts`:**
  - **Clamp rules:** it tests `confineToCanvas` (free until first entry, 2 px inset, idempotent, replay property) and checks that a clamped point always hits `canvas`, never a row.
  - **Release and escape hatch:** it checks that a finish, left-eye or button or voice Hủy, or the Move tool ends the draft, and that off-canvas stroke points don't lift the pen.
  - **Undo flow:** it runs the assisted-stroke flow at session level: note text, undo, redo, back and the Hủy button, and voice "hủy" three times.
  - **Assist switch:** it also covers assist off and back on.

**Not covered.** The `confined` flag lives in a closure in `app.ts` that needs a DOM. The wiring of that flag (start on canvas entry, release on Move or tool change) needs a Playwright spec. This is stated in the file header.

**Possible implementation issues (marked `// IMPLEMENTATION?` in the tests).**
1. A 200×120 rectangle drawn at 20° is still recognised, but the result is rotated 15°. One corner lands about 10 px from where it was drawn (vertex (316.9, 206.8) vs drawn (326.6, 209.4)). I only assert that the result never exceeds 15°.
2. `resampleStroke(points, count = ASSIST.samples)` is typed `count: 96`, so any other count is a type error. The fix is `count: number = ASSIST.samples`.
3. `previewGeometry(Phase)` can't know the assist is off and always previews with it on. This is harmless while the session passes a DrawState.
4. A single 12 % bulge on the third side is still corrected to a Square. I observed this and did not assert it either way.

**Unexpected changes in the workspace.** `git status` shows `apps/web/src/app.ts`, `ui/screens.ts` and `ui/wordsCard.ts` as modified. I did not touch them. They were not listed as modified when I started, so another process or agent changed them during the session.

I also ran throwaway Node probe scripts to calibrate the fixtures. They were not vitest runs, and I deleted them.
