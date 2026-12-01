## Recommendation

Build a permanent docked palette made of ordinary rectangular targets, selected by the existing wink. Add dwell only on idempotent dock cells (colour, width, tool). Replace triple blink with a long both-eye closure. The same closure resumes from Rest, which is currently impossible hands-free. Cut the pie, the grid popup and brow raise. Disable the Menu and History buttons hands-free until they have cells to point at, because they currently lock the interface.

The pie saves nothing in this codebase. It opens from the toolbar Menu button, so the first head travel is the same as reaching a dock. It also needs polar hit-testing in three places that today use rectangles.

Limits of this review: the shell was denied. I did not list the tests, and I did not read `pipeline/`, `camera/sample.ts`, `vj-vision/types.ts`, `statusDock.ts` or `model/`. I read the head of `vj-vision/test/eyes.test.ts`. Hours are my estimates (code + tests), not measured.

## Answers

### Menu cell model: reuse vs rebuild

| Piece | Verdict |
|---|---|
| Cell ids, `OverlayCell`, `parseOverlayTarget` (`commandTable.ts`) | Reuse |
| `activateCell`, `openMenu`, `closeOverlayOp`, `selectTool`, `selectDrawStyle` (`session.ts`, `operations.ts`) | Reuse |
| Native actions `select-colour`, `select-width`, `select-tool` | Reuse as-is for the dock. |
| `confirm()` rule that background targets are inert while an overlay is open | Reuse for a modal pie. It is wrong for a dock, which has no overlay. |
| Geometry: `layoutTargets` has no cell rectangles | Rebuild |
| Hit test: `hitTest` is rectangles only | Rebuild |
| Painting: `paintOverlay` has no menu code | Rebuild |
| Hover, dwell and idle close | Rebuild |

Dock cells must not reuse the `control:menu:` ids. `confirm()` returns `background-target` (nothing happens) for a cell of a closed overlay. New ids such as `control:dock:colour:#EA580C` fall through to `activate()`, so `commandTable.ts` and its totality tests stay untouched.

### Per-option cost

| Option | Files that change | Risk to existing tests | Hours (code+test) |
|---|---|---|---|
| Pie | `layout/index.ts` or a new `layout/pie.ts`; `session.ts` (`place()` and `command()` call `hitTest`, so both need an overlay-aware version); `ui/overlay.ts` (paint); `ui/screens.ts`; `app.ts` (hover, dwell, idle timer); `model/` (new `TimerKind`); `draw/model/state.ts` and constants if widths change | High: new `TimerKind`, and any change to the `layoutSnapshot` signature breaks layout tests. | 7+3 = 10. The proposal says 4.5 h for A. |
| Docked palette | `layout/index.ts` (cells in `layoutTargets`, canvas narrower); `ui/toolbar.ts` (`placeExtras` must ignore dock ids); `session.ts` (`activate()` parses dock ids); `app.ts` (`controlFaces`); `ui/screens.ts` (`ControlFace.swatch`, key includes swatch) | Medium. Layout property tests (R7.3, R8.8, canvas geometry) and the PNG export size change because the canvas narrows. | 5+2.5 = 7.5. Four widths add 1. |
| Dwell | `app.ts` frame loop (about 40 lines, state outside the session); `ui/overlay.ts` or CSS (progress arc); constants | Low. It dispatches the existing `native-action place`. | 2+1 = 3 (dock only) |
| Long closure | `vj-vision/eyes.ts` (new gesture kind, additive); `calibration/eyeCheck.ts` (new step, `longClose` field); `app.ts` `onEyes`; storage migration | Low if triple blink stays. `eyes.test.ts` (v4-T7) asserts triple blink, so deleting it forces a test rewrite. | 3+2 = 5 |
| Brow raise | `camera/sample.ts`; `vj-vision/types.ts`; a new detector or `eyes.ts`; `eyeCheck.ts`; `app.ts` | Low, but thresholds need data that does not exist yet. | 4+2 = 6, uncertain |
| Freehand by wink | Start and stop exist. Add a Free tool cell to the dock, plus a small `session.ts` change (below). | Low | 1+0.5 |

Dock layout at 1366×768, using 84 px cells and 6 px gaps (proposed):
- Left block, 2 columns × 6 rows = about 180 px wide and 540 px tall, from y = 150 to 690. The canvas top is 150 and its height is 608.
- The cells are 8 colours, 2 widths (or 4), and tool cells Line, Circle, Rect and Free. The 8 colours and 2 widths fill 5 of the 6 rows. The 4 tool cells need a fifth column or a second block, which is an open layout point.
- The canvas shrinks to about 1156 px wide.

### Q1. Primary click and fallback
- **Choice.** The wink is the primary click. It exists and latches at onset (`app.ts onEyes`).
- **Fallback.** Dwell on dock cells that are idempotent. Never dwell on Undo, Export, Pause, Stop or Recentre, because dwell would repeat them.
- **Where dwell is allowed.** Colour, width and tool cells only. After a dwell fires, the cursor must leave the cell before it re-arms.
- **Rejected.** Mouth open–close conflicts with speech. Brow raise has no data.
- **Risk.** A user who can wink neither side and has no dwell patience has only voice. `eyeCheck` already flags this.

### Q2. Tool layout
- **Choice.** A left docked palette.
- **Travel.** At the unmeasured 30 px/° estimate, a colour cell about 580 px from the canvas centre is about 19° of yaw. The eye gate drops gestures beyond 25° from neutral (`DEFAULT_EYE_PARAMS`). The screen edge is about 23° at that estimate, so there is only about 2° of margin. Calibrate neutral to the screen centre and keep the dock inside the leftmost 190 px.
- **Pie travel.** The pie centre is about 110 px from a colour sector, about 3.7°. But it opens from the toolbar Menu at y ≈ 45, so you travel there first. A pie opened at the cursor would need a new gesture.
- **Steps per colour.** Dock: point and wink, 2 steps. Pie: reach Menu, wink, point, wink, close (wink or dwell), 5 steps.
- **Magnet.** `magnetSnap` snaps to target centres within 24 px, so dock cells get it for free. Pie sectors get none.
- **Risk.** Each shape returns to Move (R9), so every shape costs a dock trip (about 3 winks). Dock-to-canvas travel dominates.

### Q3. Feature coverage by action

| Feature | Action path | Cost |
|---|---|---|
| Colour, width | Dock cell, wink or dwell | 0 beyond the dock |
| Line, Circle, Rect, Free | Dock tool cell, then wink on the canvas for A and B (`placeOnCanvas`: Armed → Preview → commit) | Confirmed |
| Undo | Toolbar Undo, wink | Exists |
| Redo | Native button only. There is no head target (Redo is a DOM button in the `placeExtras` run, not in `layoutTargets`). | 0.5 h if a dock cell is added |
| Lock | Long closure | Q5 |
| Export, Recentre | Toolbar targets, wink | Exist |
| Pause | Toolbar Pause, wink | Exists |
| Resume | Long closure when in Rest. This is new: `onEyes` returns unless `availability === 'live'`, and `place()` has no row for Rest. | 0.5 h |
| Cancel a draft | A dock "Hủy" cell mapped to the native `cancel`, enabled only outside Move. In Move, CANCEL means undo-one. | Part of item 4 |
| Spoken sizes | May stay voice-only. The action alternative is two-point drawing (Line and Circle). | Rect by two points needs `selectTool` to accept it, which I did not verify. |

Menu and History: `openMenu` sets the overlay but no cells exist. `confirm()` makes every non-cell target inert. A false wink on Menu leaves the user stuck hands-free, and only voice "hủy" or the mouse recovers it. The History overlay uses the same code path, so I expect the same lock-out, but I did not read `statusDock.ts`. Remove both from `EXTRA_ORDER` hands-free (0.5 h). `placeExtras` then shares the width among fewer buttons, and toolbar tests that expect four extras need a test-builder edit.

### Q4. Freehand without voice
- **Choice.** The Free tool cell arms it. A wink on the canvas is pen down. A wink is pen up. The dock "Hủy" cell cancels a draft; a wink-up followed by Undo also removes a finished stroke.
- **Stray ink.** `strokePoint` only records in `Preview`+`Free`, only inside the canvas, and only while `live`. `finishPreview` drops points after the wink onset, so closing the eye does not add ink.
- **Needed change.** In Preview, `spokenAct case 'place'` always calls `finishPreview`, which refuses a point off the canvas. A wink on a control (Undo, Hủy) in Preview therefore never reaches it. Route a wink on a control through `place()` when the latched point is not on the canvas. This is about 10 lines in `session.ts`, 1+0.5 h, and may break tests that assert the refusal.
- **Rejected.** Dwell for pen down: it would start strokes while aiming.

### Q5. Lock (clutch)
- **Choice.** Long closure of both eyes, 600–1500 ms (proposed), fired while the eyes are still closed. That needs a `fired` flag in the state, about 1 h more than firing on reopen.
- **What locks.** The cursor at the onset latch. `app.ts` already latches at `positionAt(cursorHistory, onsetMs - LATCH_LEAD_MS)`. Unlock uses the existing Reanchor path: the head must hold still, then the cursor resumes from the lock point.
- **False positive to guard.** A sloppy wink where the second eye closes late currently becomes `which === 'both'`, which is ignored. With long closure it could toggle the lock. Require both eyes closed within about 150 ms of each other (proposed), and measure the duration from the both-closed moment.
- **Rejected.** Dwell on the Lock button: it is not idempotent, so it flips the lock repeatedly.
- **Risk.** The eye gate drops the closure if |yaw| or |pitch| > 25°, speed > 40°/s, smile > 0.6 or jawOpen > 0.35. Head drift of more than 40°/s during a one-second closure is unlikely but untested.

### Q6. Tremor numbers (proposed until the owner's trace exists)
- Dock cells: 84 px square (≥ 70 `MIN_TARGET_PX`), 6 px gaps.
- Hover hysteresis: a hovered cell grows 12 px each side for hover and dwell only. `hitTest` stays stateless and session hit tests are unchanged.
- Dwell: 1000 ms, restarted on cell change, with a progress arc.
- Wink latch: onset minus `LATCH_LEAD_MS`, as today.
- Magnet: the existing `MAGNET_PX`, with a 24 px cap.
- Refractory: 600 ms, as today.

### Q7. Eye roles and other face signals
- **Choice.** No left/right roles. A wink on either verified side is PLACE.
- **Reason.** Users who can wink only one side lose a role bound to the other. Glasses and fatigue add false negatives.
- **Brow raise: cut.** Blendshapes would need extraction in `sample.ts`. Raising the brows also widens the eyes, which changes the blink scores that the wink and closure detectors use. There is no trace to tune it from.
- **Mouth: cut.** It conflicts with speech and the jaw gate.

### Q8. Errors and rest
- A false colour: pick another. A false shape: Undo.
- A false lock: long closure again, or a wink on the Lock button if the dock offers one.
- Pause by a wink on the toolbar Pause. Resume by a long closure while in Rest.
- A false Menu is removed (Q3).
- Wink on Stop stays refused (`onEyes`).

### Q9. Build order (about 19 h; the cut list leaves it as is)
1. Disable Menu and History hands-free: 0.5 h.
2. Dock: colours, widths, tool cells, Hủy: 7.5 h.
3. Long closure for lock, resume from Rest, triple blink kept as a fallback, eye-check step, profile migration: 5 h.
4. Wink on a control in Preview (Q4): 1.5 h.
5. Dwell on dock idempotent cells: 3 h.
6. Owner test script and tuning from the trace: 1.5 h.

Cut: pie, grid popup, brow raise, left/right roles, deleting triple blink, four widths (optional +1 h), Redo as a head target (+0.5 h if time allows).

## Evidence

- **Confirmed from code.**
  - `openMenu` sets the overlay with no cells, and `confirm()` makes every non-cell target inert while an overlay is open (`session.ts`, `commandTable.ts`).
  - `hitTest` is rectangle-only and controls win over the canvas (`layout/index.ts`).
  - `placeExtras` takes the maximum right edge and the minimum width of every non-Stop target (`toolbar.ts`), so dock ids must be filtered out.
  - At 1366 px the four extras fit, at 89 px each (arithmetic from `layoutTargets` and `placeExtras`).
  - The canvas top is 150 and its height is 608 at 768 (`layoutTargets`).
  - `placeOnCanvas`: Armed → Preview, Free commits at 3 or more points.
  - `strokePoint` and `finishPreview` behave as described in Q4.
  - The eye gates are in `DEFAULT_EYE_PARAMS`; the eye check records `winkLeft`, `winkRight`, `triple` and `swap` (`eyeCheck.ts`).
  - `onEyes` ignores gestures unless `availability === 'live'`.
  - `eyes.test.ts` asserts triple blink (header of the file).
- **Inference.**
  - The pipeline passes the layout to hover and magnet, so new target ids would flow without pipeline changes (I did not read `pipeline/`).
  - 30 px/° (seat 5; unmeasured) and the resulting ~19° and ~23° figures.
  - Which layout tests exist, and which break (I did not list them).
  - History overlay lock-out.
  - Hours.
- **Literature.** None used.

## Disagreements to watch

- Another seat may argue a pie (or an edge-free "mark" gesture at the cursor) is faster per colour change. True only if it opens at the cursor, which the proposal does not do.
- Another seat may want brow raise for undo or open-at-cursor. It has no data and a blink-score coupling, so keep it cut.
- A spec seat may object that a permanent dock narrows the canvas and changes PNG export size. A floating dock would avoid that but leaves a dead ink strip under it.
- A seat may want sticky tools (no return to Move after each shape). That changes R9 and D-18, and costs spec work I did not estimate.
- Someone may want triple blink removed. Removing it is a 1 h test rewrite for no user gain, and keeping it as a hidden fallback costs nothing.
