Waiting for `apps/web` unit tests (`npx vitest run e2e/unit`) to finish.
Implemented the requested changes for left-eye Back, horizontal head-direction detection/inversion, and the two bottom-row erasers (**Tẩy hình** and **Tẩy nét**), along with updates to [HUONG-DAN.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/HUONG-DAN.md).

### Files Changed

- **Vision (`packages/vj-vision/src/`)**
  - [types.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/types.ts#L16-L19): Added optional `invertX?: boolean` to `HeadPointerParams`.
  - [head.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/head.ts#L21-L27): Applied `invertX` in `project()` (`yaw = params.invertX ? -pose.yawDeg : pose.yawDeg`).
- **Pipeline (`apps/web/src/pipeline/`)**
  - [params.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/pipeline/params.ts#L35-L47): Added `invertX = false` parameter to `headParams`.
  - [types.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/pipeline/types.ts#L83-L105): Added `invertX?: boolean` to `PipelineOptions` and `setInvertX?(invert: boolean): void` to `RuntimePipeline`.
  - [pipeline.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/pipeline/pipeline.ts#L60-L438): Threaded `invertX` into `stepHeadPointer`, adjusted `lockAim` reanchor neutral inversion for `invertX`, and added `setInvertX(invert)` (resetting `headState` on flip).
- **Models & Layout (`apps/web/src/model/`, `apps/web/src/layout/`)**
  - [index.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/index.ts#L58-L115): Added `'EraseShape' | 'ErasePen'` to `DrawTool` and `{ kind: 'back'; onsetMs?: MonoMs }` to `UiAction`.
  - [voiceIntent.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L20-L97): Added `'erase-shape' | 'erase-pen'` to `SimpleIntentKind` and `'tẩy hình'` / `'tẩy nét'` to `SIMPLE`.
  - [index.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/layout/index.ts#L20-L109): Added `CONTROL.eraseShape` and `CONTROL.erasePen` and appended them after the width cells in the bottom row (`14` cells -> `86 px` wide at `1366 px`, `>= MIN_TARGET_PX`).
- **Draw Model & Renderer (`apps/web/src/draw/`)**
  - [operations.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/operations.ts#L9-L237): Shared `smoothPath`, added `isPathPen`, `ERASE_HIT_TOLERANCE_PX` (`12`), `ERASE_PEN_MIN_WIDTH_PX` (`16`), `ErasePen` commit/preview/bounds support (width `>= 16 px`), `distanceToOperation`, and `topmostOperationAt`.
  - [history.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/history.ts#L85-L92): Added `removeAt(h, index)` to remove a deleted operation and push it onto `redo`.
  - [index.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/render/index.ts#L5-L152): Added optional `globalCompositeOperation` to `Canvas2DLike`, rendered `ErasePen` with `destination-out` (resetting to `source-over` cleanly so PNG export compositing over `#FFFFFF` stays intact), and painted an eraser preview trail in `renderPreview`.
- **Session & Core History (`apps/web/src/core/`)**
  - [history.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/history.ts#L90-L95): Added `eraseShapeOp(mode, index)`.
  - [session.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L163-L650): Routed `{ kind: 'back', onsetMs }` via `undoOrCancel` (ordered by `onsetMs`, never in `Rest`/`stopped`/`SafetyHold`/`Reanchor`), wired `EraseShape` hit-deletion on canvas click and `ErasePen` stroke/lift/voice handling, and added spoken `'erase-shape'` / `'erase-pen'` execution.
- **Calibration, UI, Shell & Docs**
  - [eyeCheck.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/calibration/eyeCheck.ts#L122-L134): Updated `summarise()` text with eye role summary (right=chốt, left=hủy/hoàn tác, or left-only=chốt without eye Back).
  - [overlay.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts#L42-L360): Added `'Hủy…'` / `'Hủy ✓'` bar labels for `action: 'back'`, custom `centre.label`, `eraseHover` dashed red bounding box + `#index` tag, and eraser cursor tips.
  - [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L20-L750): Added `eraseShape`/`erasePen` icons and the **Đảo chiều** button in `#gb-band` (status band, outside head-target rows) wired to `onToggleInvertX`.
  - [wordsCard.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/wordsCard.ts#L122-L226): Updated `describeIntent`, the **Cách dùng** table, and voice examples.
  - [statusDock.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/statusDock.ts#L135): Rendered `'⌫'` on history chips for `ErasePen`.
  - [app.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L70-L1155): Implemented `eyeRole`, left-eye Back dispatch & `holdBar` `"Hủy"` state, `vj-invert-x` persistence, two-phase centring (`centre` 1 s → `right` 1.5 s `"Quay đầu sang PHẢI"` with `shouldFlipInvertX`), `eraseHover` calculation, `CONTROL.eraseShape`/`CONTROL.erasePen` faces/help/handlers, and updated guide texts.
  - [HUONG-DAN.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/HUONG-DAN.md): Documented left-eye Back, left-eye-only fallback, right-turn centring + **Đảo chiều**, **Tẩy hình**, **Tẩy nét**, and spoken commands.

### Design Notes

- **Left-eye Back vs. Left-eye-only users**: `eyeRole(side, eyeProfile)` maps `right → 'click'` and `left → 'back'` when `eyeProfile` is absent or `winkRight` is true; when `eyeProfile.winkLeft && !eyeProfile.winkRight`, `left → 'click'` and `right → null` (no eye Back). Because `normaliseEyes` already applies `profile.swap`, all `side` checks operate on the user's own left/right eye.
- **Head direction detection**: After measuring the 1 s neutral `pose` in Stage 1, `onFaceForCentre` immediately sets `pipeline.setNeutral(pose)` and enters a 1.5 s `'right'` check (`shouldFlipInvertX`). Using the median of the top 25% yaw excursions from `pose`, if the current horizontal mapping moved the cursor left by `>= 20 px`, `invertX` is flipped and persisted under `vj-invert-x`. Reanchoring from `Held` in `pipeline.ts` also flips its inverse yaw sign when `invertX` is true so unlocking does not jump.
- **Tẩy hình history (`removeAt`)**: `HistoryState` in [history.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/history.ts) models live shapes as `entries` (`operations`) and removed batches as `redo`. `Tẩy hình` deletes the matched `HistoryEntry` via `removeAt(h, index)` and pushes `[entry]` onto `redo` (preserving `inSync(h, operations)` and enabling **Làm lại** to restore it directly, as specified). Note that pressing **Hoàn tác** right after **Tẩy hình** undoes the newest remaining shape rather than reversing the deletion; **Làm lại** is what restores the shape deleted by **Tẩy hình**.

### Verification

- **Typecheck** (passed):
  - `npx tsc --noEmit -p apps/web` — exit 0
  - `npx tsc --noEmit -p packages/vj-vision` — exit 0
- **Unit tests**:
  - `packages/vj-vision`: `npx vitest run` — **7 passed (7), 199 passed (199)**.
  - `apps/web`: `npx vitest run e2e/unit` — **31 passed, 2 failed (33 files); 1033 passed, 4 failed, 1 skipped (1038 tests)**.
- **Expected failures (only from the intended spec changes)**:
  1. [dockLayout.test.ts:122](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/e2e/unit/dockLayout.test.ts#L122) — expects `27` studio targets (`BOTTOM_IDS` = 8 colours + 4 widths), got `29` because the 2 new bottom-row eraser targets (`control:tool:EraseShape`, `control:tool:ErasePen`) were added after the widths.
  2. [dockLayout.test.ts:159](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/e2e/unit/dockLayout.test.ts#L159) — expects the last element of `BOTTOM_IDS` (`control:width:32`) to reach `stage.width + 1` (`1367`), got `1157` because `EraseShape` and `ErasePen` now sit to the right of `control:width:32`.
  3. [dockLayout.test.ts:171](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/e2e/unit/dockLayout.test.ts#L171) — expects `hitTest` at `(stage.width, stage.height)` to hit `'control:width:32'`, got `'control:tool:ErasePen'` (now the rightmost bottom-row cell).
  4. [wordsCard.test.ts:176](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/e2e/unit/wordsCard.test.ts#L176) — expects the `"Chốt"` row in `"Cách dùng"` to contain `'Nhắm giữ MỘT mắt'`, whereas it now teaches `'Nhắm giữ mắt PHẢI ... Nếu chỉ nhắm được mắt trái thì dùng mắt trái'`.
