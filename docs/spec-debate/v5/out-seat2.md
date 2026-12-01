Shell is unavailable; I'll use file reads.
## Recommendation

Replace the pie palette with a **docked two-row palette**. The top row holds tools and actions; the bottom row holds colours and widths. Every button is at least 99 × 70 px, and each hit area extends to the stage edge. **Either verified eye's wink is the click everywhere.** Dwell works only on dock buttons. A **long both-eye closure** (600–1500 ms) toggles the lock. Users who cannot wink get a remap: long closure becomes the click and the lock moves to a dock button. Freehand runs as arm → wink pen-down → wink pen-up, and the eyes-closed samples at both ends are trimmed. Every feature in the brief gets an action path, and every common task takes one trip to an edge. The pie is cut. Without voice, nothing opens it at the cursor, so it costs more winks than the dock, and opening it from the toolbar is broken by clamping (Q2).

## Answers

**Q1. Confirm/select.** Primary: a one-eye wink of a verified side, latched at onset − `LATCH_LEAD_MS`. This path exists already. I would add one change: latch the *hovered target* at onset, not only the point, so hysteresis decides the hit.
- **No wink:** if the eye check shows neither side, long closure becomes PLACE (same onset latch) and Lock becomes a dock button only. This needs no new detector.
- **Dwell:** allowed only on dock buttons, except Stop (never) and Export (2× dwell). Never on the canvas or in Preview, because of Midas touch (Jacob 1990). A tremoring cursor either never settles or settles too early.
- Rejected: brow raise and mouth open–close as primary. Both are untested, and mouth movement collides with Words-mode speech.
- Risk: the wink detector rejects winks over 800 ms and runs a 600 ms refractory period, so a slow winker loses some clicks. Tune from the owner trace.

**Q2. Layout: docked palette.** All counts below are inference. They assume 30 px/° (unmeasured) and a start point C = canvas centre (683, 409).

Proposed layout at 1366 × 768, pad 10, gap 8:
- **Top row** (y 10–80): `Move · Freehand · Line · Circle · Rect | Undo/Cancel · Redo | Lock · Pause · Recentre · Export`, then a 70 px guard, then Stop. That is 12 buttons, each (1346 − 70 − 88)/12 ≈ **99 × 70**.
- **Canvas:** y 150–668, 1346 × 518. Today it is 608 px tall, so this costs 15 %.
- **Bottom row** (y 688–758): 8 colours + 4 widths, each **104 × 70**.
- Hit areas run to the stage edge. If the cursor is clamped to the stage, the user cannot overshoot upward or downward (inference: clamping not verified).
- Put the most frequent items (Freehand, Line, Circle, Undo) in the middle third. Buttons at the far left and right sit about 620 px ≈ 20.7° of yaw from centre, close to the 25° suppression limit for eye gestures.

| Task (no voice) | Dock: winks / travel | Pie v4 via Menu button: winks / travel | Pie opened by voice at cursor |
|---|---|---|---|
| Change colour | **1 / ~800 px** (~27°) | 3 (open, select, dead-zone close) / ~935 px | 2 + speech / ~220 px |
| Colour + width | 2 / ~1100 px | 4 / ~1000 px | 3 + speech / ~330 px |
| Circle, r = 150 | 3 (tool, A, B) / ~1030 px | same as dock (pie has no tools) | same |
| Freehand stroke | 3 (arm, down, up) / ~880 px + stroke | same as dock | same |
| Undo twice | 2 winks ≥ 600 ms apart / ~880 px | same as dock | same |
| Export | 1 / ~440–880 px | same as dock | same |

How the pie behaves when opened from the toolbar today:
- The pie is clamped to the stage, so with the cursor at y 45 its centre lands at y 290.
- The cursor then sits at radius ≈ 245, inside a width sector, and dwell starts at once.
- The pie only beats the dock when it opens at the cursor. That needs voice or a spare face gesture, and there is no spare gesture.

Rejected:
- **Grid popup:** it has the pie's opening problem and no edge benefit.
- **Mix (dock + pie):** it adds a second model and 3 h of work with no gain for action-only users.

Risk: the canvas loses 90 px of height (Q-Disagreements).

**Q3. Coverage by action.** All paths are a wink, or dwell where allowed.

| Feature | Action path |
|---|---|
| Colour ×8, Width ×4 | Bottom-row swatch |
| Move, Line, Circle, Rect | Top-row button. Line, Circle and Rect use two points with live preview (D-19). |
| Freehand | See Q4 |
| Undo | Undo button. In Preview or Armed, it is relabelled **Cancel** (matches `oo` = CANCEL/undo in tech.md). |
| Redo | Redo button |
| Lock | Long closure at the cursor. The button is a fallback (Q5). |
| Pause / Resume | See Q8 |
| Export | Button |
| Recentre | Button, which **must start a 2 s "look at centre" countdown** before sampling neutral. Otherwise it records a pitched-up pose taken while looking at the top row (inference: recentre code not checked). |
| Stop | Mouse or voice only. Winks are already blocked on it. |
| History | Cut from the dock. Repeated Undo covers it. |

Voice-only by design:
- Spoken sizes ("hình vuông bốn phân"). Action alternative: two-point Rect or Circle.
- Fine mode. Action alternative: the onset latch plus target hysteresis.
- Colour or width by name.

**Q4. Freehand without voice.**
1. Wink on Freehand. The phase becomes Armed with pen up, and the cursor shows a hollow ring.
2. Aim with no ink.
3. Wink on the canvas puts the pen down at the onset-latched point.
4. Ink is recorded from eye-open. The gap from the latched point is joined with one straight segment.
5. Wink again puts the pen up. The stroke ends at the *onset* latch, and samples taken during the closure (≤ 800 ms + lead) are dropped, so there is no tail hook.

Safety rules:
- Face lost, or head speed > 40°/s while the pen is down, lifts the pen and keeps the ink so far.
- Undo/Cancel after pen-up removes the whole stroke. While Armed it cancels.
- Ink exists only between two deliberate winks, which is the guard against stray ink.

Rejected: dwell-to-start. The user aims by holding still, so dwell would fire on every pause.

Risk: a missed pen-up wink keeps drawing. That is visible, and the user can recover with one more wink plus Undo.

**Q5. Clutch.**
- Long both-eye closure, 600–1500 ms, toggles the lock. The lock point is the cursor at closure **onset**.
- After release, the mapping offset is reset so that the current head pose maps to the locked point. The cursor stays still until the adaptive settle completes (the existing Reanchor state).
- Winks still work while locked. They place at the frozen point, which gives a tremor-free click.
- Why not the dock button as primary: travelling to the button moves the cursor away from the point the user wants to hold, which defeats the clutch.
- Rejected: triple blink. It is slow and close to natural blink bursts. Keep it as a hidden profile fallback for one release.
- Risk: closing the eyes to think, or fatigue, causes a false lock. A false lock is harmless (no ink), and a "LOCKED" banner shows it.

**Q6. Tremor.** All values are proposed until the owner trace exists.
- Button size ≥ 99 × 70, with edge-extended hit areas.
- Entering hover needs 0 px; leaving needs 20 px past the inner edge or 12 px into a neighbour.
- Axis snap: inside a row band, y snaps to the row centre. The existing magnet is 24 px.
- Dwell is 1000 ms (Export 2000 ms) with a progress ring. It resets on hover change. After firing, the cursor must leave and re-enter before dwell can fire again.
- Wink: target latched at onset. Refractory 600 ms (exists).

**Q7. Left/right and other signals.**
- No side roles: either verified eye means PLACE.
- Brow raise: cut. It correlates with eye widening and surprise, and it shifts pitch.
- Mouth: cut, because it collides with speech. tech.md lists "silent open–close = PLACE in Voice-Rest", so it could be a later fallback.
- Risks:
  - One-side winkers are already handled by the eye check.
  - Glasses add glare and noise to blendshapes.
  - Looking down may raise eyeBlink scores (inference). Test 10 winks on the bottom row.

**Q8. Errors and rest.**

| Error or need | Recovery by action |
|---|---|
| Wrong colour or width | Re-select: 1 wink |
| Wrong Undo | Redo |
| Wrong point A | Cancel (the Undo slot) |
| False lock | Long closure again |
| Pause | Wink on Pause. All gestures are ignored except a **Resume** button of 300 × 200 at stage centre, triggered by wink, or dwell of 1500 ms for non-winkers. Natural blinks cannot resume. |

**Q9. Build order** (about 15 h: code + test).

| # | Item | Hours |
|---|---|---|
| 1 | Dock layout: two rows, edge-extended hits, hysteresis, wired to `selectTool` and `selectDrawStyle`; Undo↔Cancel label | 3 + 1.5 |
| 2 | Freehand arm / pen-down / pen-up by wink, with onset trimming | 2 + 1 |
| 3 | Long-closure lock with onset latch; triple blink kept as a profile fallback; eye-check step | 2 + 1 |
| 4 | No-wink remap: long closure = PLACE, Lock button | 1 + 0.5 |
| 5 | Dwell on dock only | 1.5 + 1 |
| 6 | Four widths `[3, 8, 16, 32]` | 0.5 + 0.5 |

**Cut list:** pie menu, grid Menu, brow raise, mouth gesture, side roles, canvas dwell, History by action, fine mode by action, sticky tools.

## Evidence

- **Confirmed from code:**
  - Toolbar today: 140 × 70 buttons at y 10, canvas from y 150 (`layout/index.ts` `layoutTargets`). Extras are 89 px wide (`ui/toolbar.ts` `placeExtras`). Only Line has a tool button; Circle and Rect have none.
  - Eye gestures: wink 120–800 ms, refractory 600 ms, yaw/pitch ≤ 25°, speed ≤ 40°/s (`packages/vj-vision/src/eyes.ts`, `DEFAULT_EYE_PARAMS` ~l.59).
  - Wink latched at onset, Stop blocks winks, a wink in Preview confirms (`apps/web/src/app.ts` ~l.262–319).
  - Menu cells: a tool cell closes the menu, colour and width cells keep it open (`core/session.ts` `activateCell` ~l.269). `overlayTarget` exists but nothing calls it (`core/commandTable.ts` ~l.55).
  - Eight colours and two widths (`draw/model/state.ts:14,26`).
- **Literature:** Midas touch (Jacob 1990). Pie menus (Callahan et al. 1988). Fitts 1954.
- **Inference:** every pixel and degree count; 30 px/° (unmeasured); cursor clamping and the edge benefit; the recentre-pose bug; the effect of downward gaze on eyeBlink scores; the dwell values.

## Disagreements to watch

- Someone may argue the pie's short travel wins. That only holds when voice opens it, which breaks the owner principle.
- Someone may argue the 15 % canvas loss matters for the demo card. The fix is to relax the R8.8 guard to a notch under Stop only, since Stop already ignores winks.
- Seat 5 of debate v4 may argue for cutting the dock again to protect the schedule. The answer is item 1 alone (4.5 h), because it closes the biggest no-voice gaps.
- Someone may push sticky Line/Circle tools to save one trip per shape. That conflicts with D-18/D-19 (per-stroke tool choice).
- The cost seat may push to keep triple blink.
