# v7 critique (Kiro red team): dot grid and stroke completion

Every file:line below was opened in `apps/web/src` (working tree). Nothing was run. "Unknown" means it needs a measurement.

## 1. Factual errors

**Codex**
- "Ellipse is emitted but the renderer's last branch draws a circle, so ellipse painting is a prerequisite" (`render/index.ts:78-81`). **Refuted.** `Ellipse` is a stamp (`stamps.ts:37`). `strokeShape` takes the stamp branch first (`render/index.ts:41-47`), and `stampBounds` reads `b` as the two radii (`stamps.ts:80-85`). `assist.test.ts:182` already asserts this. No prerequisite.
- Smoothing already runs live and committed (`render:58-61`, `operations.ts:147-172`). Confirmed. This also refutes the brief's "no smoothing".
- Recognition only at commit (`operations.ts:45-55`, `assist.ts:162`); left-eye Back drops the whole draft (`session.ts:238-243`); cm is a CSS unit (`voiceShapes.ts:9-10`). Confirmed.

**Agy**
- "`placeOnCanvas` would reject a 65% arc at pen-up." **Refuted as worded.** It rejects nothing; `recognizeStroke` returns null and the raw stroke is kept (`operations.ts:54`). The need to commit the prediction is real.
- "Dots painted on `#gb-ink` are erased by ErasePen (`render:89`)." **Partly refuted.** True for the bitmap only. `#gb-ink` is a `<canvas>` with a CSS `background` under the bitmap (`screens.ts:241`). A CSS dot background on it is never erased and shares the bitmap origin. Agy did not consider this.
- "A 37.795 px CSS tile drifts up to ~7 px over 1366 px." **Unknown.** Needs a pixel scan.
- Snapped Curve and stamp previews: `assist.ts:60` exempts Curve today, so this is new behaviour that Agy does not flag.
- "10 px snap > 6.2 px settle radius" assumes a 1366 px stage (`constants.ts:89,119`): Inferred.
- `Free`/`ErasePen` never grid-snap (`assist.ts:60`, `session.ts:678-690`); Circle preview radius unsnapped (`assist.test.ts:672`). Confirmed.

**Both:** `#gb-ink` has a 1 px border and a bitmap stretched into the content box (`screens.ts:241`). A separate grid canvas, or page dots, will sit 1–2 px off the snap coordinates unless they use that same box. Inferred; needs a Playwright check.

## 2. Agreement and conflict

**Agree:** no ML; origin at canvas (0,0); no dots or ghost in PNG (`app.ts:1278-1297`); settings in Cài đặt; never snap pencil samples; no L→rectangle; shown ghost = committed shape; raw restored by Hủy after commit; circle radius never snapped.

| Topic | Codex | Agy | Evidence favours |
|---|---|---|---|
| Spacing / snap | 0.5 cm (18.9 px), min(9, s/2) | 1 cm (37.8 px), 10 px | Codex. Agy's snap disc covers ~22% of a cell, so snaps feel random; Codex ~70%. Codex needs hysteresis (§3). |
| Circle entry | ≥270° (ellipse ≥300°) | ≥225° | Codex. A wrong ghost costs more than a missing one; 225° catches "C" and "U". All numbers Unknown until replayed on owner traces. |
| Rectangle / triangle | 3 sides + ≥10% of the 4th; no open triangle | 2 corners + leg3 ≥35%; open triangle | Codex (stricter). |
| Hysteresis | 200 ms same family, landmarks ≤0.1 cell | 3 samples or 12 px, 1.45× hold | Codex. `strokePoint` drops points <2 px apart (`session.ts:684`), so sample counts depend on head speed. `pointTimes` exists (`model/index.ts:68`). |
| Grid gate | not stated for Tự chỉnh hình | needs both toggles | Agy. Off must mean "as drawn" (DECISION-assist B.4). |
| Smoothing | unchanged | micro-backtrack removal | Codex. `smoothPath` is shared with hit-testing; no evidence of need. |
| Snapping a fit | translate whole fit | per-corner when rotation ≤5° | Codex (no shear). |

## 3. Unhandled risks for a head-pointer user

1. **Dwell accepts the ghost.** Canvas dwell fires after 1.2 s still (`app.ts:971`). A new ghost invites a pause to look, and the pause commits it. Moving 20 px to refuse just extends the stroke.
2. **Snap flicker.** Dots 18.9 px apart and ~6 px head jitter make the preview jump between dots at cell edges. `snapDrawPoint` has no memory.
3. **Cursor ≠ snap.** The cursor is drawn raw but the committed point is the dot. Only Agy shows a ring.
4. **Ghost hidden by ink.** A 2 px dashed ghost at 55% opacity sits on an 8 px line, and the fit error is ≤3.5% of size.
5. **No "keep raw" with the pen down.** Left-eye Back drops the stroke (Agy's table implies it restores raw; that is only true after commit).
6. **Blink drift.** Closing the right eye moves landmarks and can swap the candidate during the 0.5 s hold. Agy freezes at 10% progress; Codex snapshots at onset. Use both.
7. **Voice finish trims the tail** (`session.ts:656-668`), so the committed fit can differ from the ghost.
8. **Edge pinning.** Confinement clamps to a 2 px inset, creating flat runs that look like rectangle sides. Only Codex rejects out-of-inset fits.
9. **ErasePen** is a path pen (`isPathPen`); neither turns ghosts off for it. Only Codex clears the ghost on lock or tracking loss.

## 4. Frozen-table check

No new gesture, button or top-row item in either proposal. Adding grid targets to two-point snapping extends row B's snap list; the owner's request covers it, but record it. Drop Agy's `rayToGrid`: it shows a point that is never committed.

## 5. Testability

**Pure, property-testable:** `snapDrawPoint` with grid (priority anchor > grid > angle, ±0.1 px boundary, hysteresis, off when toggles off); `gridPoints`; `fitPartialStroke` on noisy synthetic strokes (`wobble`, `assist.test.ts:32`; both windings, any start, uneven sampling) plus negatives (C, L, U, S, spiral, wave); `stepCandidate` (no oscillation under ±1 px noise, contradiction clears at once, deterministic, ghost op equals committed op, no input mutation, finite output).

**Not pure:** ghost visibility and contrast, dot alignment (border, DPR, resize), eye/voice onset races on the real clock, dwell, tracking loss. These need Playwright or owner replay. Thresholds can be tuned only on recorded owner strokes (AGENTS.md).

## 6. Recommended merged design (item 4 first)

**Completion (4)**
- Pure `fitPartialStroke(points, ops, grid)` and `stepCandidate(prev, cand, pointTimes)` in `assist.ts`. Candidate state lives in `DrawPhase.Preview` and updates inside `strokePoint` from the event `tMs`, not from an `app.ts` timer.
- Families: existing straight line; circle/ellipse from an arc ≥270°/300°; rectangle/square from 3 sides + ≥10% of the 4th. No triangle, no L, no open-curve guesses. Off for ErasePen, Held, Rest and after tracking loss.
- Show the ghost after 200 ms in one family. Hide it on contradiction. Switch family only when 25% better for 200 ms.
- Look: blue 2 px dashed line with a 1 px white halo, plus the label "Chốt để hoàn thiện: hình tròn". The label and halo carry the cue without colour.
- Accept = existing finish (right eye, "xong"/"chốt", dwell). At finish, re-run the fit on the onset-trimmed stroke. Commit it only if its family equals the ghost shown at onset; otherwise commit the raw stroke through today's `recognizeStroke`. Keep `rawStroke` so Hủy → raw → remove works unchanged.
- Dwell with a visible ghost commits the ghost. Keep the "Hủy để giữ nét tay" note on screen for 3 s.
- A second Cài đặt toggle, "Gợi ý hoàn thiện" (default ON), separate from "Tự chỉnh hình". Both off = as drawn.

**Grid (3)**
- Dots every 0.5 cm (18.9 px), 0.8 px radius, `#64748B` at 30%. Use a CSS background on `#gb-ink` first. Add Agy's `#gb-grid` canvas only if the pixel test shows drift. Not in PNG.
- Snap only anchors and fitted shapes. Priority: anchor (18 px) > grid (min(9, s/2) px) > angle/square. Translate whole fits. Hysteresis: keep the previous dot until the cursor is >13 px away. Ring on the active dot. Gate on both "Lưới chấm" and "Tự chỉnh hình". Freehand, eraser points and circle radius stay raw.
