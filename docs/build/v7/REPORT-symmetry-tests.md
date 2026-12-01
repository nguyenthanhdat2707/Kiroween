# v7 symmetry + lock C1: test report (vj-test-builder)

Inputs: `AGENTS.md`, `structure.md`, `docs/INTERACTION-FROZEN.md`, `docs/build/v7/TASK-icon-symmetry.md`, `REPORT-icon-symmetry.md`, `REPORT-lock-tests.md`.
Edited: new `apps/web/e2e/unit/symmetry.test.ts`; appended one `describe` to `packages/vj-vision/test/eyesLock.test.ts`.
No implementation file was edited. Nothing committed. No gate task was marked done (`scripts/gate.sh` not run; these v7 tasks are not registered in `tasks.md`).

## Results (measured)

Command: `npx vitest run apps/web/e2e/unit/symmetry.test.ts packages/vj-vision/test/eyesLock.test.ts`

- Run 1: 5 failed, 147 passed. All 5 were mistakes in my tests, none an implementation bug:
  a default-parameter bug in my `commitTool` helper (`undefined` axis became the default), a closed-path multiset comparison for Square, a wrong undo-count expectation in a pure test, and two tests that expected voice "hủy" to delete a finished pair.
- Run 2 (after fixing only my tests): **2 files, 152 tests, all passed.** This is the second and last run; no further runs were made.
- Typecheck: `npx tsc -p apps/web/tsconfig.json --noEmit | grep symmetry.test` printed nothing. I did not confirm that tsconfig includes `e2e/unit`, so this is weak evidence.
- Not run: full suite, `scripts/gate.sh`, Playwright. The C1 tests were not mutation-checked against the pre-fix `eyes.ts` (that would need editing or reverting an implementation file).

## 1. `symmetry.test.ts` (new, 123 tests counting `it.each` expansions, fast-check seed 42)

| REPORT "What Kiro Should Test" item |
|---|
| `mirrorPoint`: x' = 2·axis − x, y kept, involution, fixed point on the axis |
| `mirrorOperation`: involution for all 20 tools, y unchanged, colour and width kept (also arbitrary colour strings), no mutation, `rawStroke` mirrored recursively with `assistName`/`pairId` kept |
| `flipX` on asymmetric stamps: set on every stamp without vertices, cleared by a second mirror, not set for recognised polygons (stamp tool + vertices) nor for Line/Circle/Rect/Square/Free/ErasePen/Curve |
| `mirrorPreview`: equals the mirrored operation geometry, involution, no colour/width |
| `nextPairId`, `withPairId` (also on `rawStroke`), `commitWithSymmetry` OFF / no axis (undefined, NaN, ±Infinity) / ON |
| Commit pairs per tool through the real `placeOnCanvas`: Line, Circle, Rect, Square, Free, ErasePen, Curve and all 13 preset stamps give `[primary, twin]`, shared `pairId`, same colour/width, twin = `mirrorOperation(primary)`; fresh pairIds in sequence; OFF and "unset" give one op with no `pairId`/`flipX` |
| Render: the twin's drawn path is the geometric mirror of the primary's for every tool (same style, same composite mode; arc start point and closed-path start vertex ignored); Arrow twin points the other way (flipX honoured by the renderer); `renderPreview` draws shape + mirror for arrays (also Free and ErasePen), one for a single shape, none for `null`/`[]` |
| Axis never in `renderOperations`/PNG: empty drawing with `symmetry: true` strokes nothing; same ops render identically with symmetry on or off, all strokes solid, one per op; `exportCanvasPng` encodes the layer only |
| Default OFF: initial pure states, started session, `set-symmetry` toggles the flag without touching operations, voice "đối xứng" / "tắt đối xứng" |
| Session commits pairs through clicks: Line, Circle, Rect; freehand path mirrored; Arrow (flipX) and ErasePen; voice-sized "hình vuông bốn phân"; axis = `canvas.width / 2` |
| Undo/redo of pairs: native undo/redo, Back + voice "hoàn tác", newest pair only (mixed with a single shape), symmetry toggled off mid-session, new pair clears Redo, property n pairs / n undos / n redos, pure `undo` |
| Shape assist + symmetry: loop → one Circle recognised on the original stroke, then mirrored, both with `rawStroke` and a shared `pairId`; first undo restores BOTH raw strokes, redo restores both corrected; second undo removes both, redo → raw pair, redo → corrected pair; voice "hủy" restores both raw strokes and never deletes; assist OFF; pure `undo` |
| Tẩy hình: clicking the primary leaves the twin; clicking the twin leaves the primary; the remaining shape undoes alone and redoes alone; Redo restores the erased shape in place (pair whole again); a half-erased pair does not make the next Undo take a neighbour's shape; hit-testing honours `flipX` on a mirrored stamp |

Decisions to note:
- Voice "hủy" only restores raw strokes and never deletes a finished shape (`session.ts` `case 'cancel'`, `confine.test.ts` B.2). My first draft expected it to remove a pair; I corrected the test, the implementation is consistent with the existing rule. Voice "hoàn tác" is the explicit pair undo.
- The render mirror test compares unique rounded vertex sets, not ordered paths: a mirrored Square or Circle starts at a different vertex/arc origin although the shape is identical.

## 2. `eyesLock.test.ts` C1 regression (5 tests added, 29 in the file, all pass)

`describe('v7 lock fix: C1 regression ...')`, validates `REPORT-lock-tests.md` C1 and the INTERACTION-FROZEN "Lock" row:
- left 0.9 from 0; right 0.9 at 100 then 0.4 from 110 to 3000 ms: no `long-close`, and `lockProgress` is null from 111 to 3000 (mirrored side too).
- Same shape with the right eye resting at 0.55, 0.549, 0.35, 0.351: never locks, both sides.
- A single above-threshold spike at 800 ms then resting at 0.45: never locks.
- A closure that STARTS with both eyes closed keeps hysteresis: 0.9/0.9 then right 0.4 at 500 still locks exactly at 1500 ms (both sides). The existing seq 7 test near line 185 is unchanged and still passes.
- Property `P-eye-lock-fix-strict-both`: left hold, right spike 1..30 ms at any start 0..1200, then any rest score in [0.35, 0.55], either side: never `long-close`.

I did not change the old note in the seq 7 test (it still describes C1 as open); it asserts only `not.toContain('wink')`, which remains true. The coordinator may want to update that comment.

## 3. Task A (gentle lock icon): not tested here, Playwright work

`paintOverlay` takes a full `CanvasRenderingContext2D` (`strokeRect`, `arc`, `fillText`, `setLineDash`, `globalAlpha`, ...). No existing unit test calls it, and the suite's only fake context (`Canvas2DLike` recorder in `draw.test.ts`) lacks those methods. Per instructions I did not build a new fake. Playwright work (use `apps/web/e2e/*.spec.ts` style with fake mic, screenshot or canvas pixel probes):
1. `Held` with `neckWarn` false: one ring, centre dot, no crosshair, no `C.warn` pixels; label "Đang giữ" (11.5 px, no border). With `neckWarn` true: `C.warn` colour and "Đang giữ · cổ quay gần hết mức". Head vector visible in both.
2. `Reanchor`: centre dot, progress arc, head vector.
3. Toolbar Lock button pressed state (`control:clutch`, `aria-pressed="true"`) uses `--vj-focus`/`--vj-focus-soft`.
4. Symmetry: dashed vertical axis at `canvas.x + canvas.width / 2` appears only while "Vẽ đối xứng" is on in Voice Studio, is absent from the exported PNG, and the "Cài đặt ▾" toggle defaults to OFF and persists under `vj-symmetry` after reload (localStorage is DOM, not unit-testable here).

## Implementation findings

No `block` finding. Observations (all `nit`/`concern`, not fixed, not asserted):
- **concern (voice wiring):** `REPORT-icon-symmetry.md` says `symmetry-on/off` is handled in `session.ts` `spokenAct` and also wired in `app.ts` (`ensureSpoken`). The session test passes (flag toggles via `say`), but I did not check whether the two paths can both fire for one utterance in the real app. The toggle is idempotent, so the visible effect would be a duplicate feedback message at worst. Needs the Playwright/app-level run.
- **nit (stale comment):** the old C1 note in `eyesLock.test.ts` seq 7 (see above) predates the `strictBoth` fix.
- **not covered:** symmetry for stamps the recogniser turns into vertices keeps `flipX` unset by design (tested); I did not test Curve/Rect hit-testing of a twin beyond Line and Arrow.
