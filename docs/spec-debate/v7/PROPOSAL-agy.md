# v7 Proposal (Antigravity) — Dot Grid & Live Stroke Prediction / Completion

Evidence tags: **Confirmed** (read in repo), **Inferred** (derived from repo code/geometry), **Unknown** (unmeasured on real hardware until tested).

---

## 0. Challenges to Coordinator's Starting Position

1. **CSS dot grid vs. `#gb-ink` erasure and tile drift.** Currently `body` paints a 24 px stage dot grid (`apps/web/src/ui/screens.ts:173`) while `#gb-ink` fills the canvas with opaque `--vj-bg: #FFFFFF` (`screens.ts:238`). Painting dots onto `#gb-ink` would be erased by `ErasePen` (`destination-out`, `apps/web/src/draw/render/index.ts:89`), while CSS `radial-gradient` at `37.795 px` (`96/2.54`) drifts by up to ~7 px across 1366 px from subpixel tile rounding. **Proposal:** add a `#gb-grid` canvas below a transparent `#gb-ink`, redrawn only on resize, DPR, theme, or toggle change (**Confirmed** architecture; **Inferred** tile drift).
2. **2-sided `L` → Rectangle.** Do **not** complete an `L` (2 sides, ~50% perimeter) into a Rectangle. Users draw intentional corners, stairs, roofs, and letters; `Chữ nhật` already places rectangles from 2 corners. Require **3 sides (2 corners + 3rd leg ≥ 35% of leg 1)** before ghosting `Rect`/`Square`.
3. **Partial strokes must survive pen-up.** Today `recognizeStroke` (`apps/web/src/draw/model/assist.ts:152-228`) requires `dist(first, last) <= 0.20 * size` (`ASSIST.closure = 0.20`, `:7`). If a ghost appears at 65% of a circle and the user closes their right eye to accept, `placeOnCanvas` (`apps/web/src/draw/model/operations.ts:54`) would reject it unless pen-up commits the **active live prediction** (`preview === commit`).

---

## 1. Dot Grid

- **Spacing & origin:** `GRID_SPACING_PX = PX_PER_CM` (`96 / 2.54 ≈ 37.795 px`, `apps/web/src/draw/model/voiceShapes.ts:10`, **Confirmed**), matching spoken `cm` units. Origin fixed at canvas-local `(0, 0)`; dots exist and snap for integers `k, m >= 1` inside `[2, canvas.width - 2] × [2, canvas.height - 2]` (`confineToCanvas`, `apps/web/src/layout/index.ts:184-192`, **Confirmed**).
- **Look (both themes):** Only `light` theme exists today (`screens.ts:373`, `apps/web/src/ui/overlay.ts:13`, **Confirmed**; dark theme tokens are unimplemented).
  - *Light (`#FFFFFF`):* `1.25 px` radius (`2.5 px` diameter), `rgba(24, 24, 28, 0.18)` (`--vj-text` at 18%), or `0.30` under `prefers-contrast:more` (`screens.ts:170`).
  - *Dark (when `data-theme="dark"` is added):* `1.25 px` radius, `rgba(255, 255, 255, 0.20)`.
  - When snapped, `paintOverlay` (`overlay.ts:357`) highlights the active dot with a `5 px` `#2563EB` ring.
- **Layering, visibility & export:**
  - `#gb-grid` (`z-index: 1`, `pointer-events: none`) sits beneath transparent `#gb-ink` (`z-index: 2`) in `screens.ts:592`. `renderDotGrid` in `draw/render/index.ts` is injected via `Painters.grid` (`screens.ts:50`), preserving import rules (`apps/web/e2e/unit/imports.test.ts:205-206`, **Confirmed**).
  - Shown in `Voice Studio` when `dotGrid` is ON and `overlay.kind !== 'Shapes'`.
  - **Export:** `exportInk` (`apps/web/src/app.ts:1281-1297`) calls `renderOperations` onto `#FFFFFF` (**Confirmed**) — grid dots never appear in PNGs.
- **Toggle:** `Lưới chấm` in `Cài đặt ▾` (`screens.ts:438,444`), default **ON**, stored in `'vj-dot-grid'` (`localStorage`), mirroring `Tự chỉnh hình` (`app.ts:253,455`).
- **Resize / Zoom:** No zoom exists (`layout/index.ts`, **Confirmed**). On resize (`app.ts:1392`), `#gb-grid` redraws to `canvas`; `(0, 0)` origin keeps existing shapes aligned to dots (**Inferred**).
- **Snap priority (`assist.ts:55-83`):**
  - `GRID_SNAP_PX = 10 px` (~22% area capture; larger than `SETTLE_RADIUS_MIN_DEG = 0.2° ≈ 6.2 px` at `YAW_RANGE_DEG = 22°`, `packages/vj-dsp/src/constants.ts:89,119`, **Inferred**).
  - Active only when **both** `shapeAssist` and `dotGrid` are ON (no hidden snapping; preserves `DECISION-assist.md` B.4).
  - Priority: **(1) Operation anchor (`ASSIST.anchorPx = 18 px`) > (2) Grid dot (`10 px`) > (3) Angle (`7°`) / Square (`10%`)**.
  - Snapped tools: `Armed` (`Line`, `Rect`, `Circle`, `Square`, `Curve`, stamps), `Preview` (`Line`, `Rect`, `Curve` `b` only). `Circle` `Preview` radius stays unsnapped (keeps `apps/web/e2e/unit/assist.test.ts:672`, **Confirmed**). `Free`/`ErasePen` points (`strokePoint`, `apps/web/src/core/session.ts:678-690`) are **never** grid-snapped.

---

## 2. Live Prediction, Completion & Smoothing

### Live Freehand Smoothing (`operations.ts:151-173`)
- Keep `stepHeadPointer` (`packages/vj-vision/src/head.ts:168-224`) unchanged. `smoothPath` already keeps `points[0]` and `points[last]` exact (**Confirmed**), giving **0 ms cursor-tip lag**.
- Upgrade `smoothPath` for `Free` only (`ErasePen` stays raw for exact erasing): drop consecutive micro-backtracks within `1.5 px` (preserving endpoints) before the 5-point moving average + 2 Chaikin passes (**Inferred**). Stored `rawStroke.points` stay unmodified (`operations.ts:149`).

### Shapes & Partial Strokes (`predictStrokeLive` in `draw/model/assist.ts`)
Input: `points` (`>= 6` for shapes, `>= 3` for lines, bbox `size >= 24 px`), `prev: LivePrediction | null`, `operations`, `grid`.
1. **Open Line:** `chord >= 24 px`, `fitError <= 0.012`, `length <= 1.12 * chord`, `< 2` chord crossings beyond `0.5 px` (`assist.ts:164-177`). Snap `a`, `b` via Anchor (`18 px`) > Grid (`10 px`) > `7°` angle from snapped `a`. Emit optional `rayToGrid` (`1.5 cm` faint dotted ray toward next dot along snapped angle) without moving commit `b`.
2. **Circle (partial arc or closed):** Kåsa/Taubin 3×3 algebraic fit on resampled points (`ASSIST.samples = 96`, `assist.ts:9`). Enter at monotonic sweep `>= 225°` (`62.5%` — clears `180°` arches) and radial RMS `err <= 0.035`. When `dist(first, last) <= 0.20 * size`, also score `Ellipse` (`|rx-ry|/size >= 0.12`). Snap **centre `a` only** (existing centre `18 px` > grid `10 px`); keep `r` continuous (preserves `assist.test.ts:225`).
3. **Square / Rect (3-sided partial or closed):** Simplify (RDP `0.04 * size`). If 2 corners are `90° ± 20°` and leg 3 `>= 35%` of leg 1 (returning parallel), project corner 4 and fit `Square` (`|w-h|/max < 0.12`) or `Rect` (`±15°`, `assist.ts:183`). If `|rot| <= 5°`, align to `0°` and snap corners (Anchor > Grid, keeping `w === h` for `Square`); if `5° < |rot| <= 15°`, snap `centre` only (no shear).
4. **Triangle (2 legs + closing start, or closed):** 2 corners + leg 3 `>= 35%` of closing chord aimed within `20°` of `start`, or closed 3-corner loop (`assist.ts:200-209`). Snap vertices (Anchor > Grid), reject if `area <= size² * 0.12`.

### Live Ghost Lifecycle & Hysteresis
- **State:** `LivePrediction` (`op`, `err`, `stableCount`) stored on `DrawPhase` (`kind: 'Preview'`, `apps/web/src/model/index.ts:62-68`), updated in `strokePoint` (`session.ts:689`).
- **Entry:** Candidate must pass entry thresholds for **3 consecutive `strokePoint` samples** (or `>= 12 px` travel).
- **Hold / Exit:** Active ghost stays locked while `err <= 1.45 * entryLimit` (`0.050` shapes, `0.018` lines) and completeness exceeds exit floor (`Circle >= 205°`, `Rect`/`Triangle` leg 3 `>= 25%`). Switching candidates (`Square ↔ Rect`) requires beating current `err` by `>= 0.008` for 3 samples. Exceeding exit bounds clears `prediction = null`.
- **Visual look (`renderPreview`, `draw/render/index.ts:119-147`):** Drawn behind live ink on `#gb-ov` (clipped to canvas, `screens.ts:944`): `globalAlpha = 0.38`, `setLineDash([6, 6])`, `lineWidth = Math.max(2, style.widthPx * 0.85)`, plus `3.5 px` `#2563EB` hollow dots on snapped anchors. `previewHint` (`overlay.ts:483`) shows `“Gợi ý: <tên> — chốt để xong”`.
- **Eye-hold freeze:** While `winkProgress(eyeState) >= 0.1` (`app.ts:824`) or `dwell.progress > 0` (`app.ts:1012`), freeze `LivePrediction` candidate switching so head drift during the `0.5 s` hold cannot swap the ghost before `onsetMs`.
- **Acceptance & Rejection (`docs/INTERACTION-FROZEN.md` gestures only):**
  - *Accept:* Right-eye hold (`0.5 s`) / `"xong"` / `"chốt"` / dwell (`1.2 s`) commits `prediction.op` (with `rawStroke`) via `placeOnCanvas` (`operations.ts:54`); `session.ts:107` shows `"Đã chỉnh thành <hình> — Hủy để giữ nét tay"`.
  - *Reject:* Keep drawing past exit bounds (ghost clears), or **left-eye hold / `"hủy"` / `"hoàn tác"`** drops draft or restores exact `rawStroke` (`apps/web/src/core/history.ts:84-89`, **Confirmed**).

---

## 3. Failure Modes & Escapes (Motor-Impaired Head-Pointer User)

| Failure Mode | Guard | Escape (Existing Gestures) |
|---|---|---|
| **False completion** (`230°` arch → `Circle`) | `225°` threshold + ghost preview warns before pen-up | Keep drawing past `1.45×` error, or **left-eye hold / `"hủy"`** restores `rawStroke` (`history.ts:85`); left-eye-only/dwell users hit `Hoàn tác` or say `"hoàn tác"`. |
| **Cursor fighting** (pulled freehand) | `Free`/`ErasePen` samples never grid-snap; `10 px` snap on anchors only | Turn off `Tự chỉnh hình` or `Lưới chấm` in `Cài đặt ▾` (`screens.ts:438`), or move `> 10 px` past dot. |
| **Surprise at pen-up** (ghost flips during 0.5 s hold) | `onsetMs` trim (`session.ts:664`) + freeze at `winkProgress >= 0.1` + `0.008` switch margin | Committed shape matches ghost at closure onset; `Hủy`/`Hoàn tác` restores `rawStroke`. |

---

## 4. Test Plan for Kiro (`apps/web/e2e/unit/`)

Pure deterministic tests (seed 42, `wobble` fixtures from `assist.test.ts:32`):
1. **Grid (`gridSnap`, `gridPoints`):** spacing `96/2.54`; dots inside `[2, w-2] × [2, h-2]`; origin invariant on resize; boundary `9.9 px` snaps vs `10.1 px` untouched; property: anchor (`<= 18 px`) > grid (`<= 10 px`) > angle (`7°`); off when `dotGrid=false` or `shapeAssist=false`.
2. **Prediction & Hysteresis (`predictStrokeLive`):** arcs `225°..350°` (`2 px` noise) → `Circle`; `90°..205°`, S-curves, spirals, zigzags → `null`; 3-sided Rect/Square (`leg3 >= 0.35 * leg1`, `±15°`, 5% wander) → `Rect`/`Square`; 2-sided `L` → `null`; 2 legs + `>= 35%` closing leg → `Triangle`; open `V` → `null`; property: `±1 px` boundary jitter never oscillates within 3 samples, and `placeOnCanvas` matches `LivePrediction.op`.
3. **Smoothing, Undo & Export:** `smoothPath` preserves endpoints; `ErasePen` unsmoothed; `undo` restores raw partial stroke; `exportInk` has zero grid dots.

---

## 5. What I Would NOT Build (and Why)

1. **ML / Sketch-RNN predictor:** violates `tech.md:11-12` (bundle size, nondeterminism, unaware of `1 cm` grid).
2. **Point-by-point grid snap on `Free` / `ErasePen`:** produces stair-steps and fights `stepSettle` / `leash(4 px)` (`head.ts:145`).
3. **Auto-commit on pause/dwell during `Free`:** head users pause via `stepSettle` (`150 ms`); auto-committing steals control.
4. **`L` (2-side) → Rectangle:** 50% missing geometry triggers false boxes on corners/letters.
5. **Top-row button or new gesture:** forbidden by `docs/INTERACTION-FROZEN.md`; setting lives in `Cài đặt ▾`.
6. **Circle radius snapping or sheared rotated-rect corners:** breaks `assist.test.ts:225` and distorts `5°–15°` rectangles.
