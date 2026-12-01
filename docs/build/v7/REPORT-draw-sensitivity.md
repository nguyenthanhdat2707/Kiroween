# Report — v7 lower head sensitivity while drawing

Implementer: Antigravity (branch `feat/v7-completion-grid`).

## 1. What was built

1. **Pure gain mapping & neutral-shift primitives (`packages/vj-vision/src/head.ts`, `packages/vj-vision/src/types.ts`):**
   - `DrawGainAnchor` (`factor`, `anchorNormal`, `anchorCursor`) added as an optional `gain` field on `HeadPointerParams` (`packages/vj-vision/src/types.ts:9-28`).
   - `projectPose(pose, neutral, bounds, params)` (`packages/vj-vision/src/head.ts:34-41`): unclamped projection of a pose relative to `neutral` into stage coordinates.
   - `applyDrawGain(normalPoint, anchorNormal, anchorCursor, factor)` (`packages/vj-vision/src/head.ts:44-54`): computes `anchorCursor + factor * (normalPoint - anchorNormal)`.
   - `neutralForPoint(pose, target, neutral, bounds, params)` (`packages/vj-vision/src/head.ts:57-73`): exact inverse of `projectPose`, shifting `neutral` so `pose` projects to `target` at normal `1.0×` gain without clamping.
   - In `stepHeadPointer` (`packages/vj-vision/src/head.ts:241-261`), `applyDrawGain` is applied **before** `clampToStage`, `glide`, and `leash`, so entering near a canvas edge does not prematurely clip reachable canvas coordinates at stage boundaries before scaling. `inWorkZone` remains anchored on `neutral` and `params.yawRangeDeg`.

2. **Fine-drawing presets & pipeline state (`apps/web/src/pipeline/gain.ts`, `apps/web/src/pipeline/{types,pipeline,index}.ts`):**
   - `DRAW_GAIN = 0.5` and `DRAW_GAIN_PRESETS` (`low` / `'Thấp'` = `0.35`, `medium` / `'Vừa'` = `0.5`, `normal` / `'Như thường'` = `1.0`), plus pure `drawGainPreset`, `nextDrawGainId`, `parseDrawGainId`, and re-exports of `applyDrawGain`, `neutralForPoint`, `projectPose` (`apps/web/src/pipeline/gain.ts:1-28`).
   - `RuntimePipeline` gains `setDrawGain(gain)` and `setFineMode(active, cursor?)`, `PipelineOptions.drawGain`, and `PipelineSinks.neutral` (`apps/web/src/pipeline/types.ts:76-111`).
   - **Entry (`setFineMode(true, cursor)`):** anchors `{ anchorNormal, anchorCursor }` at the current settled/filtered head pose and entry cursor, and sets `headState.aim` to `cursor` so entry has zero jump (`apps/web/src/pipeline/pipeline.ts:84-94, 503-513`). When `drawGain === 1.0`, scaling and neutral-shift are bypassed so `'Như thường'` preserves pre-v7 behavior with zero drift.
   - **Exit (`setFineMode(false)`):** when `lock.kind === 'tracking'` and `fineAnchor !== null`, shifts `neutral` via `neutralForPoint` so the current settled/filtered pose maps to the current confined cursor (`lastCursor`), resets `headState.aim` to `lastCursor`, and notifies `sinks.neutral` so eye gestures' frontal gate (`neutralPose`) stays aligned (`apps/web/src/pipeline/pipeline.ts:95-103, 514-521`).
   - **Held & Reanchor coherence:** while `Held`, `lockAim` returns `lock.position` as before; when `reanchored` fires (`apps/web/src/pipeline/pipeline.ts:126-139`), `neutral` shifts so the settled pose maps to `lock.position` and, if `fineActive && drawGain !== 1`, `anchorFineAt(at)` re-anchors fine mode to `lock.position`. Exiting fine mode while `Held`/`Reanchor` clears `fineActive`/`fineAnchor` without shifting `neutral` prematurely, so a subsequent `reanchored` resumes at normal `1.0×` from `lock.position`.
   - **Reset:** `setNeutral` (`apps/web/src/pipeline/pipeline.ts:420-426`), `setProfile`, `setGeneration`, and `setInvertX` clear `fineAnchor` and `lastCursor`.
   - **Mid-stroke preset switch (`setDrawGain`):** if fine mode is active in `'tracking'` state, switching to `1.0` shifts `neutral` to `lastCursor` first; switching between `0.35` and `0.5` re-anchors at `lastCursor` without jumping (`apps/web/src/pipeline/pipeline.ts:484-501`).

3. **Settings & shell wiring (`apps/web/src/ui/screens.ts`, `apps/web/src/app.ts`):**
   - Cycle button `"Độ nhạy khi vẽ: Thấp / Vừa / Như thường"` in `"Cài đặt ▾"` (`apps/web/src/ui/screens.ts:449-451, 470, 806-808`), driven by `ScreenView.drawSensitivityLabel` and `ScreenCallbacks.onCycleDrawSensitivity` (`apps/web/src/ui/screens.ts:109, 136`).
   - Stored locally under `DRAW_GAIN_KEY = 'vj-draw-sensitivity'`, defaulting to `'medium'` (`Vừa`, `0.5`) (`apps/web/src/app.ts:267-268, 486-492, 1712`).
   - `confined` transitions wired to `pipeline.setFineMode` both in `dispatch` on exit (`apps/web/src/app.ts:597-600`) and in `project` on entry/exit (`apps/web/src/app.ts:694-704`), plus `sinks.neutral` updating `neutralPose` (`apps/web/src/app.ts:684`).
   - Voice hook skipped (would require modifying `core/voiceIntent.ts` outside owned paths).

## 2. Constants

| Name | Value | Location |
|---|---|---|
| `DRAW_GAIN` | `0.5` | `apps/web/src/pipeline/gain.ts:6` |
| `DRAW_GAIN_PRESETS` | `low` (`Thấp`, `0.35`), `medium` (`Vừa`, `0.5`), `normal` (`Như thường`, `1.0`) | `apps/web/src/pipeline/gain.ts:8-12` |
| `DRAW_GAIN_KEY` | `'vj-draw-sensitivity'` | `apps/web/src/app.ts:267` |

## 3. Drift trade-off & how Căn giữa (Recentre) resets it

- While drawing in fine mode (`gain = 0.5` or `0.35`), moving the cursor by $\Delta C$ on screen rotates the head by $\Delta\theta = \Delta\theta_{\text{normal}} / \text{gain}$ (twice as far at `0.5`, ~2.86× at `0.35`).
- Leaving fine mode (`confined: true → false`) shifts `neutral` by $(1 - \text{gain}) \cdot (\text{pose} - \text{pose}_{\text{entry}})$ (plus any confinement clamp difference at the canvas edge) so the cursor does not jump when normal `1.0×` sensitivity resumes.
- **Trade-off:** Repeated strokes drawn with net head displacement in one direction (or bumping the canvas border and finishing) accumulate neutral drift across strokes: the user's comfortable straight-ahead head pose slowly shifts away from screen center, and `inWorkZone` (`±28°` around `neutral`) shifts with it. Additionally, reaching across a full `1366 px` canvas in one continuous stroke at `0.5×` gain takes `~88°` of yaw, so users crossing the whole canvas in a single stroke will use `Giữ trỏ` (`Held` + `Reanchor`) or a larger gain (`Như thường`).
- **Reset:** `Căn giữa` (`Recentre` → `pipeline.setNeutral(pose)` at `apps/web/src/pipeline/pipeline.ts:420-426`) replaces `neutral` with the user's measured straight-ahead pose and clears `fineAnchor`, `lastCursor`, `headState`, and `offset`, restoring the absolute straight-ahead mapping.

## 4. Pixel-based threshold audit at half gain (unchanged)

All filter, settle, leash, dwell, and stroke constants were kept unchanged:

- **One Euro filter (`ONE_EURO_MIN_CUTOFF_HZ = 0.5`, `ONE_EURO_BETA = 0.05`, `ONE_EURO_DCUTOFF_HZ = 1`):** Operates in **degrees** and **deg/s** (`packages/vj-vision/src/head.ts:83-125`). Angular behavior is unchanged; residual filtered ripple in screen pixels scales down by `gain` (0.5× at `Vừa`, 0.35× at `Thấp`).
- **Adaptive settle (`SETTLE_SPEED_IN_DPS = 2`, `SETTLE_SPEED_OUT_DPS = 5`, `SETTLE_MS = 150`, `SETTLE_RADIUS_MIN_DEG = 0.2`, `SETTLE_SIGMA_K = 3`, `SETTLE_GLIDE_MS = 120`):** Operates in **degrees** (`packages/vj-vision/src/head.ts:144-183`). Freeze/unfreeze timing and angular exit threshold are unchanged; in screen pixels on a `1366×768` stage, `0.2°` drops from `~6.2 px` to `~3.1 px` at `0.5×` (`~2.2 px` at `0.35×`), and `glideMs = 120 ms` smooths a correspondingly smaller pixel gap.
- **Leash (`LEASH_PX = 4`):** Applied in **post-gain stage pixels** (`packages/vj-vision/src/head.ts:261`). At `0.5×` gain, overcoming the `4 px` visual deadband requires **2× the head angle** (`~0.258°` yaw / `~0.250°` pitch vs `~0.129°` / `~0.125°` at `1.0×`; `~0.368°` at `0.35×`), slightly above `SETTLE_RADIUS_MIN_DEG = 0.2°`. This keeps the on-screen pixel deadband steady and suppresses micro-tremor during curves, at the cost of a small extra angular lag (`~0.13°`) on direction reversals — worth watching in owner testing before any retune.
- **Dwell still radius (`DWELL_CANVAS_PX = 20` in `apps/web/src/app.ts`):** Operates in **screen pixels**. At `0.5×` gain, a `20 px` radius spans `±1.29°` yaw / `±1.25°` pitch (2× the angular tolerance of `±0.64°` at `1.0×`; `±1.84°` at `0.35×`). This makes holding still for a canvas dwell click easier, though slow freehand drawing (`Bút chì`) for `> 1.2 s` inside a `20 px` circle could trigger dwell pen-up slightly more readily for dwell-only users.
- **Stroke point min distance (`< 2` px in `apps/web/src/core/session.ts:707`):** Operates in **canvas pixels**. Vertices remain spaced at `≥ 2 px` on screen (requiring `~0.129°` head turn per vertex at `0.5×` vs `~0.064°` at `1.0×`), yielding the same on-screen polyline resolution with fewer redundant jitter points per second.

## 5. Typecheck & test outputs

### Typecheck (final, after all edits)
Command: `npm run typecheck --workspace @vj/vision && npm run typecheck --workspace @vj/web`
Result: **exit code 0** (`tsc -p tsconfig.json` in `@vj/vision`, `tsc -p tsconfig.json && tsc -p tsconfig.pure.json` in `@vj/web` all clean).

### Vitest runs (2 runs, per task limit; no test files edited)

1. **Run 1** — `npx vitest run packages/vj-vision/test/head.test.ts packages/vj-vision/test/headInvert.test.ts packages/vj-vision/test/settle.test.ts apps/web/e2e/unit/pipeline.test.ts apps/web/e2e/unit/pipelineLock.test.ts apps/web/e2e/unit/imports.test.ts apps/web/e2e/unit/confine.test.ts` (exit code 1):
   - `packages/vj-vision/test/headInvert.test.ts`: **8/8 passed**
   - `packages/vj-vision/test/head.test.ts`: **37/37 passed**
   - `packages/vj-vision/test/settle.test.ts`: **15/15 passed**
   - `apps/web/e2e/unit/pipelineLock.test.ts`: **10/10 passed**
   - `apps/web/e2e/unit/confine.test.ts`: 23 passed / 14 failed — all 12 `confineToCanvas` tests passed; the 14 failures are in `session` / `assist` (`apps/web/src/core/session.ts` and `apps/web/src/draw/model/assist.ts`, concurrently being modified by Codex).
   - `apps/web/e2e/unit/imports.test.ts`: 41 passed / 1 failed — 0 violations in our files; the sole violation is `apps/web/src/model/index.ts:6 [web-edge] model/ may not import draw/model/ (../draw/model/assist.ts)` from concurrent Codex WIP.
   - `apps/web/e2e/unit/pipeline.test.ts`: 5 passed / 2 timed out at 5000 ms (`voiced bursts...` and `broadband room noise...`).

2. **Run 2** — `npx vitest run apps/web/e2e/unit/pipeline.test.ts` (exit code 1):
   - 5 passed / 2 failed on the same 5000 ms default Vitest timeout (`voiced bursts...` 10350 ms, `broadband room noise...` 8156 ms).
   - Cause observed in `apps/web/vitest.config.ts:7-8`: running `npx vitest run` from the repo root uses Vitest's 5000 ms default timeout instead of `apps/web/vitest.config.ts`'s `testTimeout: 60_000` (`npm run test --workspace @vj/web`).

## 6. Tests for Kiro to write

1. **Pure gain & neutral-shift unit/property tests (`packages/vj-vision/test/` and/or `apps/web/e2e/unit/`):**
   - `applyDrawGain(anchorNormal, anchorNormal, anchorCursor, f)` equals `anchorCursor` for all finite `f` (zero jump on entry).
   - `applyDrawGain(p, anchorNormal, anchorCursor, f) - anchorCursor === f * (p - anchorNormal)` for arbitrary points and `f ∈ {0.35, 0.5, 1.0}`.
   - `projectPose(pose, neutralForPoint(pose, target, neutral, bounds, params), bounds, params)` equals `target` (for both `invertX: false` and `invertX: true`).
   - `stepHeadPointer` with `gain`: moving `pose` such that `projectPose(pose, neutral)` is outside `[0, bounds.width] × [0, bounds.height]` while `applyDrawGain(...)` is inside `bounds` must NOT clip prematurely at the pre-gain stage border.
   - `nextDrawGainId` cycles `low -> medium -> normal -> low`; `parseDrawGainId` defaults unknown/null values to `'medium'` (`DRAW_GAIN = 0.5`).
2. **Pipeline integration tests (`apps/web/e2e/unit/`):**
   - **No entry jump:** feed face frames until settled at `C0`, call `setFineMode(true, C0)`, feed same pose -> `aim` stays at `C0`.
   - **Scaled motion:** after `setFineMode(true, C0)`, turn head by `Δyaw` -> displacement from `C0` equals `DRAW_GAIN * Δnormal` (checked for `0.35`, `0.5`, and `1.0`).
   - **No exit jump & neutral shift:** move in fine mode from `C0` to `C1`, call `setFineMode(false)`, feed same pose -> `aim` stays at `C1` (within float tolerance), and `sinks.neutral` receives the shifted `neutral`.
   - **`Held` + `Reanchor` during fine mode:** enter `setFineMode(true, C0)`, move to `C1`, `setLock({ kind: 'held', position: C1 })`, move head to new pose `P2`, `setLock({ kind: 'reanchor', position: C1 })`, hold still for `REANCHOR_STABLE_MS` -> `'reanchored'` fires at `C1`, subsequent turn from `P2` moves at `DRAW_GAIN × normal` relative to `C1`.
   - **Exit while `Held`:** enter `setFineMode(true, C0)`, `setLock({ kind: 'held', position: C1 })`, `setFineMode(false)` -> cursor remains at `C1`; subsequent `Reanchor` resumes at `1.0×` from `C1`.
   - **`setNeutral` (Căn giữa) reset:** after multiple fine-mode entry/exit cycles accumulate neutral drift, `setNeutral(straightPose)` resets straight-ahead mapping to `(width / 2, (10 / 24) * height)` and clears any active `fineAnchor`.
   - **`setDrawGain` mid-stroke:** calling `setDrawGain(0.35)` or `setDrawGain(1.0)` while `fineActive` is true keeps the cursor at its current position with zero jump on the next frame.
3. **Browser / UI wiring (`apps/web/e2e/`):**
   - Clicking `"Độ nhạy khi vẽ: Vừa"` in `"Cài đặt ▾"` cycles `Vừa -> Như thường -> Thấp -> Vừa` and persists across reload via `localStorage['vj-draw-sensitivity']`.
