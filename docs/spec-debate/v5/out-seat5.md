## Verdict
Seat status: all four seat files contain answers, and none is empty or an error. Seats 2 and 3 had no shell and only read files. I checked every claim the decisions depend on against the code myself. An earlier seat-5 run left `out-seat5-run1-summary.md`; I did not rely on it.

1. **No pie and no Menu overlay.** Use two fixed rows of head targets, all clicked by a wink. Their hit areas run to the stage edge, which works because the cursor is clamped (`packages/vj-vision/src/head.ts:28,204`).
2. **Top row, 10 buttons of 109×70:** Recentre · Move · Line · Circle · Free · Rect · Undo/Hủy · Redo · Export · Pause/Resume, then a 70 px guard, then Stop (Stop still ignores winks).
3. **Bottom row, 10 cells of 127×70:** 8 colours and 2 widths. The canvas becomes 1346×528, down from 608 px tall.
4. **Click:** a wink of either verified eye, as today. New: a wink that lands on a control acts on that control even while a shape or stroke is being drawn.
5. **Freehand:** wink on Free to arm it, wink on the canvas to put the pen down, wink again to lift it. If the cursor stays off the canvas for 300 ms, the pen lifts and the ink so far is kept.
6. **Lock:** stays triple blink. No new face gesture. Long closure, brow raise and mouth gestures are cut.
7. **Dwell** is turned on only when the eye check confirms no wink (or the check has not run). It works on the row buttons, and on the canvas only while a tool is armed.
8. **Rest:** wink on Pause. Resume by winking the same button, which is newly allowed in Rest, or by turning away and back (this already works).
9. **Steps that will still need a hand or voice:** opening the page and granting camera/mic permission, Stop (by design), lock for users who cannot triple blink, and retrying the eye check (dwell covers that user).

## Action map
| Feature | Action path (after build) | Voice alternative |
|---|---|---|
| Colour ×8 | Bottom row cell, wink (dwell 1000 ms if no wink) | “màu cam” … |
| Width ×2 | Bottom row cell, wink/dwell | “nét to” / “nét nhỏ” |
| Line / Circle / Rect | Top button → wink A → wink B (`placeOnCanvas`, `operations.ts:22-43`) | “đường thẳng”, “hình tròn”, “hình chữ nhật” (+ size) |
| Square | Rect, two points (not exact) | “hình vuông bốn phân” (exact size stays voice-only) |
| Freehand | Free → wink pen down → wink pen up; leaving the canvas for 300 ms lifts the pen | “vẽ tự do” … “xong” |
| Move (disarm) | Move button | “hủy” |
| Cancel draft | Undo button, which reads **Hủy** while Armed or Preview (CANCEL layering, `commandTable.ts:180-183`) | “hủy” |
| Undo / Redo | Undo / Redo buttons (Redo becomes a head target) | “hoàn tác” / “làm lại” |
| Lock / unlock | Triple blink (`eyes.ts:69-70`); F9 / mouse button | “giữ” / “thả” |
| Export PNG | Export button (dwell 1500 ms) | None exists. Voice needs aim + “chốt” |
| Pause / Resume | Pause → the button turns into Resume, wink it; or turn away and back | None (no rest/resume words, `voiceIntent.ts:65-78`) |
| Recentre | Button, with a 2 s look-at-centre countdown | “căn giữa” |
| Eye check retry | Not by action (dwell user is still served) | “kiểm tra mắt” |
| Stop | Mouse only (wink blocked, `app.ts:311`) | None |

**Walkthrough: a first-time user who never speaks makes a Halloween card**

| Step | Today | After build |
|---|---|---|
| 0. Open page, “Words only”, Start, camera/mic permission | Hand needed (a user gesture is required, `app.ts:590`) | **Still needs a hand.** A never-speaking user still has to take “Words only”, because the sound profile path needs voiced sounds |
| 1. Centre | Automatic (`app.ts:176-180`) | Same |
| 2. Eye check | Offered automatically once (`app.ts:677-678`); retry is voice only (`app.ts:284`) | Same; if it fails, dwell turns on |
| 3. Pick violet | **Voice only** | Bottom cell, 1 wink |
| 4. Circle | **Voice only** (no Circle button) | Circle → wink centre → wink radius |
| 5. Freehand stroke | **Voice only** to start | Free → wink → draw → wink |
| 6. Thick width | **Voice only** | Bottom cell, 1 wink |
| 7. Undo a mistake | Works in Move. During a stroke, a wink on Undo **commits** the stroke (`app.ts:316-317`, `session.ts:498-505`) | Hủy drops the draft; after a commit, Undo removes it |
| 8. Rest | Pause works. The Resume hint “aim + chốt” is false (`app.ts:68`): winks are dropped in Rest (`app.ts:303`) and PLACE in Rest does nothing (`commandTable.ts:171`). Only the undocumented turn-away-and-back resumes | Wink on Resume; the hint text is corrected |
| 9. Export | Works (wink on Export) | Same |

## Decisions
- **Q1 (click):** Wink, all seats agree. Non-winkers get dwell on row buttons plus armed-canvas dwell (1200 ms within 20 px), taking seat 4's canvas dwell. Without it a non-winker cannot place a single point, which breaks the owner principle. Dwell is off once a wink is confirmed (seat 1), to avoid Midas touch while a new user reads labels.
- **Q2 (layout):** Seats 1 and 2: top and bottom rows. Seats 3 and 4 wanted side docks; rejected because the screen edge maps to 22° of yaw (`constants.ts:89`) and eye gestures are suppressed above 25° (`eyes.ts:70`). An overshoot at a side dock silently drops the wink. Pitch leaves 11–15° of margin.
- **Q3 (coverage):** As in the Action map. Exact sizes stay voice-only, with two-point drawing as the action route. Fine mode is dropped from the debate because it does not exist.
- **Q4 (freehand):** Seats 2 and 3, plus my override: the pen lifts when the cursor stays off the canvas for 300 ms. Seat 4's freeze plus Finish/Cancel buttons is rejected because they would need extra row slots.
- **Q5 (lock):** Override of seats 1–3: keep triple blink. No card step needs a lock. Long closure costs about 5 h (detector, eye-check step, profile migration, rewriting the `eyes.test.ts` tests), and seat 4's recovery pointer costs about 6 h. Both go to after the deadline.
- **Q6 (tremor):** Proposed until the T-head trace exists. Rows 109×70 and 127×70 (3.5° and 4.1° wide); hit areas run to the stage edge vertically; 12 px hover-exit hysteresis; magnet 24 px (exists); wink latch at onset − 100 ms and 600 ms refractory (both exist); dwell 1000 ms, and 1500 ms on Undo, Export and Pause; dwell re-arms only after the cursor leaves the target.
- **Q7 (other signals):** All seats agree: no left/right roles, no brow raise, no mouth gesture.
- **Q8 (errors and rest):** Seats 2 and 3, corrected. Wrong colour: pick again. Wrong draft: Hủy. Wrong shape: Undo. Wrong Undo: Redo. False lock: triple blink again. Rest: Resume by wink, or by turning away and back.
- **Q9 (build):** Seat 1's total (~15 h) with my items. Seat 4's 32 h does not fit the deadline.

## Wrong claims
- **Brief, “voice-only today: rest/resume, fine mode”:** wrong. None of the three has a spoken word (`voiceIntent.ts:65-78`); they exist only as reserved type names (`:18`), and the session's default branch answers “chưa hỗ trợ” (`session.ts:483-484`). Fine mode does not exist anywhere in `apps/` or `packages/`.
- **Seats 1 and 2: the pie costs 3–4 winks through the toolbar Menu button.** Wrong mechanism. Menu, Lock, Redo and History are DOM buttons outside `layout.targets` (`toolbar.ts:2-5`, `screens.ts:450`), and hitTest only checks layout targets (`layout/index.ts:76-81`). A head wink cannot open the Menu at all. Seat 1 states this itself in its Evidence section, so it contradicts its own Q2.
- **Seat 3: “a false wink on Menu leaves the user stuck hands-free”:** this cannot happen, for the same reason. Only a mouse click opens it.
- **Seat 1 (Q8, “stranding”) and seat 3 (Q3, “currently impossible hands-free”):** both overstate it. A face-state change dispatches an availability update (`app.ts:181-186`) and the session takes the new state (`session.ts:546-557`), so turning away and back resumes. The real defects: this path is undocumented, the Resume hint is false (`app.ts:68`), and any face flicker ends a manual Pause.
- **Seat 1 (Q4, Q8): “cancel mid-stroke / wrong point A with a wink on Cancel/Move”:** fails today. A wink in Preview always confirms (`app.ts:316-317` → `session.ts:449-451`), and freehand commits wherever the cursor is (`session.ts:498-505`). Seats 3 and 4 found this.
- **Seat 1 (Q8)/seat 2 (Q3), Undo as recovery during Preview:** if it is routed as-is, Undo deletes the last *finished* shape (`history.ts:77-81`), not the draft. Seat 2's relabel to Hủy is the correct fix.
- **Seat 2: long closure as PLACE for non-winkers “needs no new detector”:** wrong. `eyes.ts:77-79` has only `wink` and `triple-blink`.
- **Seat 4: a “Fine” dock slot** (with “Move/Fine” in its Q3 table) assumes a feature that does not exist.
- **Seat 3: Rect by two points left as “unverified”:** it works. `selectTool` accepts any `DrawTool` (`operations.ts:71-73`, `model/index.ts:48`) and the renderer draws Rect (`draw/render/index.ts:71`).
- **Seats 1–4, travel estimates from “screen centre”:** approximate. Neutral pitch maps to y = 320, not 384 (`head.ts:24`, with 10° up and 14° down). The resolution of 31.05 px/° yaw and 32 px/° pitch is computed from constants, not measured.

## Build order
1. **Spec delta (1.5 h).** Update `requirements.md` for R7.3, R8.8 and R9.2 (head targets for tools and style, two rows, Hủy label, Resume by wink) and add the tasks to `tasks.md`. Under AGENTS.md this comes before any code.
2. **Wink routing (2 h, including tests).** In `onEyes`, a latched point on a control goes through `place` and not `confirm`. Undo during Armed or Preview becomes CANCEL. In Rest, a wink is allowed on the Resume target only. Correct the hint text.
3. **Two rows (6 h).** New ids `control:tool:*`, `control:colour:*`, `control:width:*` handled in `activate()`. Seat 3 is right that the `control:menu:` prefix must not be reused (`commandTable.ts:125`). Hit areas run to the stage edge, the selected state is drawn, and the Menu, Lock and History extras leave the row (F9 and voice still lock). Layout and PNG-size tests change.
4. **Freehand lift (1 h).** The pen lifts after 300 ms off the canvas, keeping the stroke so far. No ink is drawn across the trip to a button.
5. **Dwell fallback (4 h).** Gated on the eye profile. Row targets plus armed-canvas dwell, progress ring, 12 px hysteresis, re-arm after leaving, never on Stop, never on the canvas while in Move.
6. **Owner pass (2 h).** Record the T-head trace, run T1–T7 below, tune the numbers.

Total about 16.5 h. If behind schedule, cut item 5's canvas dwell first, and record that non-winkers then cannot draw by action.

**Cut list:** pie, Menu cells/grid, long closure, recovery pointer, 4 widths, brow raise, mouth gesture, left/right eye roles, Fine mode, History by head, exact sizes by action, the 12 px stroke guard, an eye-check retry button, relaxing the R8.8 guard.

## Owner tests
- **T1:** The Halloween card with the mic muted and no speech at all. Pass when only step 0 needs a hand. Record the time and the number of misfires.
- **T2:** 10 winks on each of the far-left top cell, far-right top cell, bottom-row centre, and a bottom-row end. Count dropped winks: yaw over 25° and the effect of looking down on eyeBlink scores are both untested.
- **T3:** Blink naturally and read labels for 2 minutes, with dwell off and then on. Count unintended actions.
- **T4:** Pause → Resume by wink. Pause → turn away and back. Pause → hold still 30 s: it must not resume by itself.
- **T5:** During a stroke: wink on Hủy (stroke dropped), wink on a colour (pen lifted, ink kept), wink on Undo after the commit.
- **T6:** Dwell mode with no wink (`eyeProfile` set to no wink): make the full card, then count accidental canvas points in Move. There must be none.
- **T7:** Press **T** to record the T-head trace (`app.ts:233-243`). Replay it to tune the hysteresis and dwell radius before the numbers stop being marked “proposed”.
