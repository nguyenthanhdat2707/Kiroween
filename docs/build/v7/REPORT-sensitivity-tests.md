# Report — v7 draw-sensitivity tests

Author: Kiro `vj-test-builder`. Only test files were added; no implementation file was edited. Nothing was committed.
Source of cases: `docs/build/v7/REPORT-draw-sensitivity.md` section 6, items 1 and 2.

## 1. Files

| File | Tests | Covers |
|---|---|---|
| `packages/vj-vision/test/drawGain.test.ts` | 26 | `applyDrawGain`, `projectPose`, `neutralForPoint`, `HeadPointerParams.gain` in `stepHeadPointer` |
| `apps/web/e2e/unit/drawGain.test.ts` | 46 | presets in `pipeline/gain.ts`, `setFineMode`, `setDrawGain`, `setLock` and `setNeutral` interplay in `createRuntimePipeline` |

Both files name the requirement or REPORT bullet they validate in their header and at each `describe`. fast-check seed is fixed at `20261201`. The pipeline file uses a fake clock and the identity projector (same style as `pipelineLock.test.ts`).

## 2. Run result (measured)

Command, from the repo root (1 of the 2 allowed runs):
`npx vitest run packages/vj-vision/test/drawGain.test.ts apps/web/e2e/unit/drawGain.test.ts --testTimeout=60000`

```
✓ packages/vj-vision/test/drawGain.test.ts (26 tests) 303ms
✓ apps/web/e2e/unit/drawGain.test.ts (46 tests) 291ms
Test Files  2 passed (2)
Tests       72 passed (72)
```

Neither file touched `draw/**`, `core/session.ts` or `ui/**`, so Codex's concurrent work did not affect this run.

Extra check: a throwaway `tsc` run with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` reported no errors in the two new files. The project tsconfigs do not include test files, so this was done with a temporary config outside the repo, since deleted.

## 3. Coverage against REPORT section 6

### Item 1 — pure gain and neutral-shift (vision file)

| REPORT bullet | Test ids |
|---|---|
| `applyDrawGain(anchorNormal, …)` = `anchorCursor` | DG1 (any finite factor, −5..5) |
| displacement = `f × (p − anchorNormal)` for 0.35, 0.5, 1.0 | DG2, DG2b (identity at 1.0), DG2c (additive) |
| `projectPose(pose, neutralForPoint(…)) = target`, `invertX` false and true | DG3, DG3b (checked against `stepHeadPointer.raw`/`aim` as an independent re-projection), DG4 (result does not depend on the old neutral), DG4b (translation), DG4c (zero-size bounds, no NaN), DG0/DG0b (mapping formula, mirror, unclamped) |
| no premature clip before the gain | DG6 (normal x = 1500 > 1366, expects raw/aim x = 700, not the 633 a clamp-first order gives), DG6b (aim stays inside the stage) |
| `gain` formula inside `stepHeadPointer` | DG5, DG5b (zero jump through the filter), DG7 (factor 1 on an identity anchor equals no gain), DG10 (monotonicity, incl. `invertX`) |
| filters, settle, work zone keep their numbers (TASK item 5) | DG8 (filtered pose, velocity, settle state, `settled`, `eligible`, `faceState`, `outsideZoneSinceMs` equal with and without gain), DG9 (leash measured in post-gain px), DG9b (unleashed target moves half as far at 0.5) |
| drift on exit | "exit drift" property: neutral moves by `(1 − f) ×` head displacement since entry; factor 1.0 gives zero drift |
| `nextDrawGainId`, `parseDrawGainId` | pipeline file, `gain presets` block (cycle, 3-cycle identity, junk → `medium`, re-exports are the `@vj/vision` functions) |

### Item 2 — pipeline (pipeline file)

| REPORT bullet | Tests |
|---|---|
| No entry jump | `fine mode: no jump on entry`: unit for 0.35 and 0.5, no-cursor-argument entry, property over pose and entry cursor, second `setFineMode(true)` ignored |
| Scaled motion for 0.35 / 0.5 / 1.0 | `fine mode: scaled motion`: per-preset displacement (6° yaw, −1.5° pitch), ordering and ratios, property over ±6° / ±3°, fine mode off = 1.0×, `options.drawGain` and invalid values fall back to 0.5 |
| No exit jump and neutral sink | `no jump on exit`: same pose keeps C1, 1.0× afterwards, `sinks.neutral` called once on exit (never on entry, never twice), shifted neutral maps the pose to C1, explicit exit cursor, gain 1.0 bypass (no sink call) |
| Held / Reanchor during fine mode | `Held and Reanchor during fine mode`: aim pinned while Held, Reanchor resumes at C1 then moves at `g × normal`, `sinks.lock` carries a neutral that maps the pose to C1, leaving fine mode after reanchor, entering fine mode while Held |
| Exit while Held | exit keeps C1, no neutral call, later Reanchor resumes at 1.0×; also exit while a Reanchor is pending |
| `setNeutral` reset | after drift accumulates, straight-ahead pose maps to `(W/2, 10/24·H)`; with fine mode active, the stale anchor is dropped and later motion is scaled again; three strokes of +4° shift the neutral by about 6° and Recentre clears it |
| `setDrawGain` mid-stroke | all six transitions between 0.35 / 0.5 / 1.0: no jump, next turn uses the new gain; switch to 1.0 shifts the neutral once; change with fine mode off moves nothing; change while Held applies at the reanchor |
| Extra: model property | random sequences of enter / exit / gain changes at settled head poses never move the cursor (≤ 1e-3 px); Held→Reanchor inside fine mode keeps the cursor at the held point |

Tolerances: 8 px for scaled motion at 0.35/0.5, 12 px at 1.0× (settle freeze up to 0.2° ≈ 6 px, leash 4 px). The three presets differ by ≥ 28 px for a 6° turn, so the tolerances still tell them apart.

## 4. Implementation findings

No test failed, so I have no confirmed implementation bug. Two observations from reading `pipeline.ts`, not covered by a test:

1. **Concern: `setProfile` and `setGeneration` clear `fineActive`** (`pipeline.ts:414-416`, `457-459`), but the shell only calls `setFineMode` on a `confined` transition (`app.ts:600, 696, 702`). If either fires while the cursor is confined mid-stroke, fine mode stays off until the next confinement change. Trigger: a profile reload or a new generation during a stroke. Consequence: sensitivity silently returns to 1.0× for the rest of that stroke. I did not write a test, because the intended behaviour is not in the task. Needs an owner decision on whether the pipeline should keep `fineActive` here.
2. **Nit: `nextDrawGainId` with an unknown id returns `'medium'`** instead of advancing (`gain.ts:26`). Harmless while the stored id is passed through `parseDrawGainId` first.

## 5. Limits of this evidence

- Only one of the two allowed runs was used. No mutation run (breaking the implementation to see the tests fail) was done, because I may not edit implementation files. The discriminating power rests on the margins above and on the oracle-based checks (DG3b, DG5, DG6), not on an observed red run.
- Behaviour in a real browser with a real face tracker is not covered; the pipeline tests feed constant poses and rely on the settle stage converging within 3 s (`SETTLE_FRAMES = 3 × 31` frames at 33 ms).
- The audit items of TASK section 5 (dwell radius 20 px, stroke min distance 2 px in `core/session.ts`) belong to `app.ts` and `core/session.ts` and are not tested here.

## 6. Playwright work still open (item 3)

For `apps/web/e2e/` (needs the Chromium fake-mic flags used by the existing specs):

1. In "Cài đặt ▾", clicking "Độ nhạy khi vẽ: Vừa" cycles Vừa → Như thường → Thấp → Vừa (label text per `ScreenView.drawSensitivityLabel`).
2. The chosen preset persists across a page reload via `localStorage['vj-draw-sensitivity']`; an invalid stored value shows "Vừa".
3. Optional, if a fake face source exists in the harness: with a tool armed and the cursor inside the canvas, the same head turn moves the cursor about 0.5× as far as outside the canvas, and leaving the canvas does not jump the cursor.
