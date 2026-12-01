# v7 Report — Gentler Lock Icon (A) & Symmetry Drawing (B)

## Task A — Gentler Lock Icon

### What changed
- Replaced the 5-layer warning-orange `Held` indicator in `paintOverlay` with a light, neutral single-ring lock indicator:
  - One thin ring (`1.5 px`, `55%` opacity in `C.text` `#18181C`, `r = 18`) — non-text contrast against `#FFFFFF` canvas is ~3.9:1 (≥ 3:1 WCAG AA).
  - Replaced `crosshair` with a tiny centre dot (`centreDot`, `r = 1.6 px`) at the anchor point.
  - Replaced the heavy filled `lockGlyph` rectangle with a small thin-stroke (`1.4 px`) outline lock with a rounded shackle and translucent white backing.
  - Kept `headVector` live; warning colour `C.warn` is used **only** when `v.neckWarn` is true (label `"Đang giữ · cổ quay gần hết mức"`).
  - Normal `"Đang giữ"` label uses normal weight (`400`), `11.5 px` font, no border (`border: null`), soft fill (`C.focusSoft`), and softer text (`C.closed`, ~6.0:1 contrast). No time fade was added because `OverlayView` has no timestamp source.
  - Light theme only exists in `screens.ts` (`dataset.theme = 'light'`) and `overlay.ts` (`C`).
- Softened `Reanchor` using the same shared `softRing`, `centreDot`, and borderless `tag` helpers while keeping its progress `arc` and `headVector`. No other states were redesigned.
- Updated the toolbar Lock button pressed CSS in `screens.ts` (`.gb-tgt[data-id="control:clutch"][aria-pressed="true"]` and `control:lock`) to use calm `--vj-focus-soft` / `--vj-focus` styling consistent with the gentle lock overlay.

### File & line references (Task A)
- `apps/web/src/ui/overlay.ts:71-125` — `TagOptions` and `tag()` supporting `weight`, `fontSize`, `alpha`, and `border: null`.
- `apps/web/src/ui/overlay.ts:137-151` — shared `softRing` and `centreDot` helpers.
- `apps/web/src/ui/overlay.ts:227-247` — thin-stroke rounded-shackle `lockGlyph`.
- `apps/web/src/ui/overlay.ts:427-461` — softened `Held` and `Reanchor` cases in `paintOverlay`.
- `apps/web/src/ui/screens.ts:204-206` — calm pressed state for toolbar Lock buttons (`control:clutch`, `control:lock`).

---

## Task B — Symmetry Drawing ("Vẽ đối xứng")

### What changed
1. **Pure mirror model (`apps/web/src/draw/model/symmetry.ts`)**:
   - `mirrorPoint(p, axisX)`: reflects `x' = 2 * axisX - p.x`, preserves `y`.
   - `mirrorOperation(op, axisX)` and `mirrorPreview(shape, axisX)`: reflect `a`, `b`, `control`, `points`, `vertices`, and recursively `rawStroke` (for shape assist), preserving `colour`, `widthPx`, `assistName`, and `pairId`. For preset stamps without `vertices` (e.g. `Arrow`, `Crescent`, `Apple`), toggles `flipX` so asymmetric stamps mirror horizontally across their own box.
   - `nextPairId`, `withPairId`, `commitWithSymmetry`: when symmetry is on, assigns a shared `pairId` to the primary operation (and its `rawStroke`) and appends `[primary, mirroredTwin]`.
2. **Assist, hit-testing, and rendering for mirrored stamps**:
   - `apps/web/src/model/index.ts`: added `flipX?: boolean` and `pairId?: number` to `DrawOperation`, `symmetry?: boolean` to `VoiceDrawState`, and `{ kind: 'set-symmetry'; enabled: boolean }` to `UiAction`.
   - `apps/web/src/draw/render/index.ts`: `strokeShape` honours `flipX` for stamps (`1 - nx`); `renderPreview` accepts `PreviewShape | readonly PreviewShape[] | null` so live preview draws both the primary shape and its mirrored twin.
   - `apps/web/src/draw/model/operations.ts`: `placeOnCanvas` and `placeDraw` accept optional `axisX` and commit via `commitWithSymmetry`; `distanceToOperation` honours `op.flipX` on stamps; `undo(s)` undoes pairs (and restores both `rawStroke`s first when assisted).
   - `apps/web/src/draw/model/assist.ts`: `operationAnchors` honours `op.flipX` for stamp corners.
3. **Paired Undo & Redo (`apps/web/src/draw/model/history.ts`, `apps/web/src/core/history.ts`, `apps/web/src/ui/statusDock.ts`)**:
   - `undoOne`: if the top two entries share the same `pairId`:
     - When either has `rawStroke`, replaces both entries with their respective `rawStroke`s and pushes a 2-item `replaceId` batch onto `redo` (so first undo restores both raw strokes, and `redo` restores both assisted shapes).
     - Otherwise removes both entries as one batch (`undoBatch(h, 2, ...)`), so one undo removes the pair and one redo restores the pair.
   - `redo`: generalized `replaceId` restoration from single entry to any batch whose entries all have `replaceId`.
   - `recordDraw` in `core/history.ts`: commits all newly appended operations (`ops.length > n`) instead of only `ops.length === n + 1`, so committing a 2-op symmetry pair preserves the history ids and redo behavior cleanly.
   - `statusDock.ts`: hovering `Undo` previews the last 2 shapes (`n - 2`) when they share `pairId`.
   - **Shape-erase (`Tẩy hình`)**: `session.ts` calls `eraseShapeOp(mode, idx)` → `removeAt(h, idx)`, which deletes **only the one shape clicked**, not its twin.
4. **Minimal `core/session.ts` changes**:
   - Added `canvasAxisX(mode)` (`mode.layout.canvas.width / 2`) helper.
   - Handled `{ kind: 'set-symmetry', enabled }` in `nativeAction` (same 1-line pattern as `set-shape-assist`).
   - Passed `canvasAxisX(mode)` through `liftPen`, `liftOrDiscard`, `activate` (`target === 'canvas'`), and `finishPreview` into `placeDraw`.
   - Wired `commitWithSymmetry` into `spokenAct` `case 'shape'` (for voice-sized shapes) and added `symmetry-on` / `symmetry-off` fallback handling in `spokenAct`.
5. **Settings menu, local storage, axis overlay, and optional voice hook**:
   - Added `"Vẽ đối xứng"` toggle button in the `"Cài đặt ▾"` menu (`apps/web/src/ui/screens.ts`), right after `"Tự chỉnh hình"`, default OFF (`vj-symmetry` in `localStorage`, persisted in `apps/web/src/app.ts`).
   - Added faint dashed vertical mirror axis at `canvas.x + canvas.width / 2` in `paintOverlay` (`apps/web/src/ui/overlay.ts`) shown only while symmetry is on in Voice Studio (and not on the PNG export layer).
   - Added optional voice commands in `apps/web/src/model/voiceIntent.ts` (`"đối xứng"` / `"bật đối xứng"` / `"vẽ đối xứng"` and `"tắt đối xứng"`; English `"symmetry on"` / `"mirror on"` / `"symmetry off"` / `"mirror off"`), described in `apps/web/src/ui/wordsCard.ts`, and wired in `apps/web/src/app.ts` (`ensureSpoken`).

### File & line references (Task B)
- `apps/web/src/draw/model/symmetry.ts:1-66` — pure symmetry functions (`mirrorPoint`, `mirrorOperation`, `mirrorPreview`, `nextPairId`, `withPairId`, `commitWithSymmetry`).
- `apps/web/src/model/index.ts:83-96,114` — `flipX`, `pairId`, `symmetry`, and `set-symmetry` action.
- `apps/web/src/draw/model/operations.ts:10,37-68,94-121,213` — `axisX` commit wiring, pair `undo`, `flipX` hit-test.
- `apps/web/src/draw/model/assist.ts:41-44` — `flipX` stamp anchors.
- `apps/web/src/draw/model/history.ts:83-135` — paired `undoOne` (including paired `rawStroke` restore) and paired `redo`.
- `apps/web/src/draw/render/index.ts:35-51,100,122-151` — `flipX` stamp rendering and multi-shape `renderPreview`.
- `apps/web/src/core/history.ts:59-70` — `recordDraw` committing all appended ops (`> n`).
- `apps/web/src/core/session.ts:15,161-193,309,353-374,435,460,596-605,648-692` — minimal `canvasAxisX` & `set-symmetry` wiring.
- `apps/web/src/ui/overlay.ts:67,397-413` — `symmetry` flag and `paintSymmetryAxis`.
- `apps/web/src/ui/screens.ts:104,128,431-433,452,782-783,983` — `"Vẽ đối xứng"` menu button and overlay wiring.
- `apps/web/src/ui/statusDock.ts:96-101` — pair-aware Undo hover preview.
- `apps/web/src/ui/wordsCard.ts:123-124,167-168` — intent descriptions for `symmetry-on`/`symmetry-off`.
- `apps/web/src/model/voiceIntent.ts:26,96-98,178-179` — optional voice commands.
- `apps/web/src/app.ts:20,256-257,464,505-507,519-525,1119-1124,1647` — `SYMMETRY_KEY`, `setSymmetry`, live preview mirror, voice hook.

---

## Verification Output

### Typecheck (`npm run typecheck --workspace @vj/web`)
```
> tsc -p tsconfig.json && tsc -p tsconfig.pure.json
(exited with code 0, no errors)
```

### Unit tests (1 run across the 12 test files covering changed modules)
Command:
```
npx --workspace @vj/web vitest run \
  e2e/unit/imports.test.ts e2e/unit/draw.test.ts e2e/unit/history.test.ts \
  e2e/unit/historySession.test.ts e2e/unit/assist.test.ts e2e/unit/stamps.test.ts \
  e2e/unit/session.test.ts e2e/unit/v6Session.test.ts e2e/unit/controlFaces.test.ts \
  e2e/unit/voiceIntent.test.ts e2e/unit/voiceEnglish.test.ts e2e/unit/wordsCard.test.ts
```
Result:
```
Test Files  12 passed (12)
     Tests  611 passed (611)
  Duration  7.87s
```

---

## What Kiro Should Test
1. **Task A (`overlay.ts`, `screens.ts`)**:
   - `paintOverlay` in `Held` state: renders 1 thin neutral ring (no warning orange unless `v.neckWarn` is true), tiny centre dot (no crosshair), thin-stroke lock glyph, `headVector` still drawn, label `"Đang giữ"` normally and `"Đang giữ · cổ quay gần hết mức"` with `C.warn` when `v.neckWarn === true`.
   - `Reanchor` state: centre dot (no crosshair), progress arc, `headVector` kept.
   - Toolbar Lock button pressed state styling (`control:clutch` / `control:lock` with `aria-pressed="true"`).
2. **Task B (`draw/model/symmetry.ts`, `operations.ts`, `history.ts`, `core/session.ts`, `render/index.ts`, `voiceIntent.ts`, `app.ts`)**:
   - Pure unit/property tests on `mirrorPoint`, `mirrorOperation`, `mirrorPreview`, `commitWithSymmetry`:
     - `x' = 2 * axisX - x`, `y' = y`, involution (`mirrorOperation(mirrorOperation(op, axisX), axisX)` equals `op`), same `colour` & `widthPx`, asymmetric stamps (`Arrow`, `Crescent`, etc.) toggle `flipX`.
   - Every tool (`Free`, `ErasePen`, `Line`, `Circle`, `Rect`, `Square`, `Curve`, preset `STAMPS`) commits `[primary, twin]` with shared `pairId` when `symmetry: true`, and `previewGeometry` + `mirrorPreview` render both in `renderPreview`.
   - **Shape assist + Symmetry + Undo/Redo**:
     - Pencil stroke with `shapeAssist: true` and `symmetry: true` recognizes on original stroke first, mirrors the corrected shape, first Undo restores **both** raw strokes, Redo restores **both** corrected shapes, second Undo removes **both** raw strokes, Redo brings **both** back.
   - **Tẩy hình (`EraseShape`)**:
     - Clicking one shape of a symmetry pair deletes **only that one shape**, leaving its twin on the canvas; subsequent Undo removes only the remaining shape.
   - **Mirror axis & settings**:
     - Vertical dashed axis at `canvas.x + canvas.width / 2` draws only when `symmetry` is on, and never appears in `renderOperations` / PNG export.
     - `"Vẽ đối xứng"` toggle in `"Cài đặt ▾"` defaults to OFF and persists under `vj-symmetry`.
     - Optional voice commands `"đối xứng"` / `"tắt đối xứng"` (`symmetry-on` / `symmetry-off`) parse in `VOICE_GRAMMAR` and toggle symmetry.
