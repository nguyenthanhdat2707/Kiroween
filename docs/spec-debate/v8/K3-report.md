# K3 report: apps/web/e2e/unit/endpointClosing.test.ts

Scope: test file only. No edits under `apps/web/src` or `packages/*/src`.

## What changed

- The previous version drove the whole `createSession` flow. It never reached the pen-up closing code, so the tests built no operations.
- The file now calls the draw model directly:
  - `placeOnCanvas` (`apps/web/src/draw/model/operations.ts`) for the Free pen-up commit.
  - `undo` (same file) for the Hoàn tác history.
  - `initialVoiceDrawState` (`apps/web/src/draw/model/state.ts`) for the ink state.
- Pen-up commit path under test: `placeOnCanvas` → `closeFreehandEndpoints` (`apps/web/src/draw/model/assist.ts`) → `closeEndpoints` (`apps/web/src/draw/model/fillEngine.ts`). The committed operation keeps `rawStroke`, which `undo` restores.
- `closePx` is 14 px at the default width 3 px (`state.ts` `INK_WIDTHS_PX[0]`).
- The closure check accepts a closed `Free` path or a closed recognised shape (Square/Rect/Triangle/Circle/Ellipse). `recognizeStroke` (`assist.ts`) turns a closed loop like the test square into a shape with `rawStroke`. The check accepts both forms.

## Tests

| # | Test | Covers |
|---|---|---|
| 1 | a stroke ending near its own start is committed closed | snap radius (PROPOSAL leak prevention 2) |
| 2 | first undo restores the RAW open stroke, second removes it | undo contract |
| 3 | end outside the radius is not closed | radius bound |
| 4 | stroke shorter than the snap radius is never closed | minimum length (2×closePx path rule in `closeEndpoints`, length guard in `closeFreehandEndpoints`) |
| 5 | with Tự chỉnh hình OFF the geometry is kept as drawn | `shapeAssist === false` path |

The task listed 4 tests. The file has 5 because the "shorter than the snap radius" case was split out as its own test.

## Results

- Command: `cd apps/web && npx vitest run e2e/unit/endpointClosing.test.ts` (1 run).
- Result: 5 passed, 0 failed. Exit code 0.
- No implementation defects found. No `IMPLEMENTATION?` findings.

## Limits

- Only the unit tests were run. No typecheck (`tsc`) was run on the new file. The `as Phase` cast on the Preview phase object (which includes a `points` field) may need a type adjustment if the typecheck gate flags it.
- The test does not cover the `closeFreehandEndpoints` anchor-snap to other strokes' endpoints. That path is outside this prompt's four cases.
