## Recommendation

Keep voice as the primary path. Add a small on-screen palette that is the Day-2 Menu wired with minimal changes, so every colour and width has a big pointable target (say it or point at it). Spend the effort on how drawing feels. Show the brush tip at the cursor (current colour and width). Smooth the stroke at render time. Cut the recognition-latency tail when "xong" lifts the pen. Add an eraser and a highlighter as extra freehand brushes. The eraser is an appended operation, so undo, redo, history and PNG export need no changes. Do not use blink or mouth signals. Do not build fill bucket, spray, move/resize, delete-under-cursor or eyedropper.

I could not run the shell, so I read only the files you listed plus `ui/screens.ts`, `layout/index.ts`, `core/history.ts` and `model/index.ts`. I cite function names instead of line numbers because the tool output has none. I did not read `draw/model/history.ts`, `packages/vision` or the `CONSTANTS.ui` values, so anything depending on them is marked inference.

## Answers

**Q1 Colour. Choice:** voice names (existing), plus a palette of the 8 existing presets, plus a colour swatch on the cursor. No eyedropper.
- **Why:** voice is one step. Pointing needs point, then "chốt", with 0.15–2.8 s of ASR delay each. The palette is only a memory aid and a fallback. The swatch tells the user the current colour without opening anything.
- **Rejected:** eyedropper (needs hit-testing ink and sampling pixels, ≥4 h, low value) and more than 8 colours (more Vosk grammar confusion and a bigger palette to aim at).
- **Files:**
  - Swatch: `ui/overlay.ts` (`OverlayView.ink`, drawn inside `paintOverlay` at `v.cursor`) and `ui/screens.ts` (pass `mode.draw.ink`). Cost 1 h, risk low, shared with Q3.
  - Palette: see "Day-2 wiring" below.

**Q2 Brushes. Choice:** pen (existing "vẽ tự do"), highlighter ("bút dạ quang": alpha 0.35, 18 px) and eraser ("cục tẩy": 20 px). The brush is chosen by the word that starts the stroke and is stored on the stroke.
- **Why:** each is the same pen-down flow, so no new state machine. The eraser is a `destination-out` stroke appended as a normal operation. `recordDraw` sees one appended op, so undo, redo, History and export keep working.
- **Rejected:** fill bucket (the model is a vector op list and a flood fill needs raster state and a new undo kind, 6 h or more). Spray (random per frame, not reproducible on redraw). Marker (it is the existing "nét to").
- **Files:**
  - `model/index.ts`: add `brush?: 'pen'|'highlighter'|'eraser'` to `DrawOperation` and to the `Preview` phase.
  - `draw/model/operations.ts`: `placeOnCanvas` copies the brush into the op.
  - `draw/render/index.ts`: add `globalAlpha` and `globalCompositeOperation` to `Canvas2DLike`, and set them in `drawOperation`.
    - In `renderPreview`, draw the eraser as a grey outline. Do not use destination-out on the shared overlay canvas.
  - `model/voiceIntent.ts`: two entries in `SIMPLE`.
    - Use full phrases only, per the anti-chatter rule. A bare "tẩy" is a one-word head and will be matched from chatter.
  - `core/session.ts`: the `'freehand'` case sets the brush.
  - Cost 3 h, risk medium.
    - Risk: the eraser punches transparent holes. That is fine because `exportInk` in `app.ts` composites onto white and the `#gb-ink` CSS background is white.
    - Risk: adding intents extends `VOICE_VOCABULARY`, so re-check the Vosk grammar confusion.

**Q3 Width. Choice:** 4 spoken presets, "nét mảnh" 2, "nét nhỏ" 3 (keep), "nét vừa" 5, "nét to" 8 (keep), plus "nét rất to" 14. Live preview is the brush-tip disc at the cursor (diameter = `widthPx`).
- **Why:** the parser already reads digits via `parseNumberAt`, but a numeric "nét năm" needs a new head that takes an argument. `strict()` rejects any argument on simple heads, and "năm" is a very common ASR hit. Presets are cheap and robust.
- **Rejected:** spoken numbers (parser change plus grammar risk, 3 h) and 2 presets (too coarse for a card with fine and thick strokes).
- **Files:**
  - `draw/model/state.ts`: `INK_WIDTHS_PX` (`isPresetWidth` follows automatically).
  - `model/voiceIntent.ts`: replace `width-thick`/`width-thin` in `SimpleIntentKind` with a `{kind:'width', widthPx}` intent, or add two kinds.
  - `core/session.ts`: the `width-*` case in `spoken` currently takes `Math.max`/`Math.min` of the presets, so it must change.
  - Cost 1.5 h, risk low.

**Q4 Freehand. Choice:** voice pen down and up (existing), with four changes.
1. **Render-time smoothing.**
   - Draw quadratic midpoint curves in `strokeShape` for `Free`. Add `quadraticCurveTo` to `Canvas2DLike`. Stored points stay raw, so there is no model or undo risk.
   - Raise the minimum point spacing in `strokePoint` from 2 to 3 px.
   - Cost 1 h.
2. **Tail trim on "xong".**
   - `spoken`'s `confirm` case lifts the pen at the last recorded point. Recognition takes 0.15–2.8 s, so everything drawn after speech onset is garbage.
   - `SpokenCommand.latchedPosition` is the pointer position at onset. Cut `points` after the last point within about 8 px of it.
   - The stroke needs no timestamps. If no point is within 8 px, keep all points.
   - Cost 1 h, risk medium (a self-crossing stroke can cut at the wrong crossing).
3. **No phantom first segment.** "vẽ tự do" puts `points=[start]` at the latched position. The next `stroke-point` is wherever the head is now, so a straight jump is drawn for up to the recognition latency.
   - Fix: on the first `strokePoint`, replace the single start point with that point.
   - Cost 0.3 h.
4. **Pause mid-stroke with the existing "giữ"/"thả".**
   - `strokePoint` does not check `pointer.kind`.
   - Whether the pipeline emits a position while `Held` is inference. If it emits the held point, spacing < 3 px filters it and the stroke resumes continuously. If it emits `null`, `app.ts` skips the dispatch.
   - Needs a one-line test before relying on it.
- **Rejected:**
  - Auto-correction (straighten, close circle): a heuristic with false-positive risk on a shaky head, and spoken shapes already give clean lines and circles (3 h plus tuning).
  - Dwell as pen up: conflicts with D-01 (dwell advances only while silent).
- **Controlled feel:** smoothing, no tail, no jump, and a visible tip.

**Q5 Editing. Choice:** keep undo, redo and "hủy" as they are. The eraser brush (Q2) is the "remove part of a drawing" tool.
- **Why:** `core/history.ts` keeps entries in sync with `ink.operations` by identity (`inSync`). Deleting a middle shape breaks `HistoryState` marks, `countAfter` and the redo batches, which means changing `draw/model/history.ts` (not read) and its property tests.
- **Rejected:**
  - Delete shape under cursor: about 4 h plus history and test rework.
  - Move/resize: needs shape selection, handles and a new op kind, 8 h or more.
- **Risk:** erased history is visible in History as an extra entry. That is acceptable and consistent.

**Q6 Memory load. Choice:** "say it or point at it". Minimum words for a simple card:
- "hình vuông" or "hình tròn", then "chốt".
- "màu đỏ".
- "hoàn tác".
- "vẽ tự do" and "xong" (optional).
- That is 5 words. The palette shows colours and widths for people who forget the rest.

**Q7 Blink and mouth. Choice:** do not use blink or mouth. A blink is also involuntary at 10–20 per minute, and glasses and fatigue add false positives. Voice is already reliable enough for pen up/down.
- **Cost if someone insists:** `HeadSample` and the camera adapter (`packages/vision`, not read) would need `eyeBlinkLeft/Right` and a fusion rule. That is about 6–8 h plus test-builder work, which is more than the whole drawing budget.
- **If tried anyway:** require both eyes closed ≥ 400 ms (a voluntary blink is far longer than the 100–150 ms involuntary one, inference). Calibrate per user.
- **Mouth:** `jawOpen` is already used for Voice-Rest "silent open–close = PLACE" (the `mouth` source in `commandTable.ts`). Do not add a second meaning.

**Q8 Order of work (≈ 14 h, then 3.5 days of buffer).**
1. Brush tip (colour + width) at the cursor: 1.5 h.
2. Freehand feel: render smoothing, tail trim, phantom jump: 2.5 h.
3. Four width presets: 1.5 h.
4. Eraser and highlighter brushes: 3 h.
5. Palette (Day-2 Menu, colour and width cells plus "bảng màu" to open): about 5.5 h.
6. Owner test on a real browser (head trace, ASR log with keys T and L), then fixes: 2 h or more.
- **Cut:** fill bucket, spray, eyedropper, spoken numbers, auto-correct shapes, delete-under-cursor, move/resize, blink/mouth, History overlay.
- **Tests:** estimates are implementation only. The test-builder owns tests and needs about +30%.

## Day-2 wiring: cheap versus rebuilt

**Already done and reusable (about 0 h):**
- `commandTable.ts`: `overlayTarget`, `parseOverlayTarget` and `resolve`.
  - `resolve` handles `confirm`, background targets being inert while an overlay is open, and CANCEL closing the overlay.
- `session.ts`: `activateCell`. Colour and width cells keep the overlay open, and a tool cell closes it.
- `history.ts`: `closeOverlayOp`.

**Missing, and the reason the Menu is unreachable today:**
- `layoutTargets` produces no overlay cells, so `hitTest` can never return a cell id and `activateCell` is unreachable by head or voice.
- `openMenu` returns `same(...)` without advancing the context or layout revision, so the pipeline would not know about the new targets.
- No painter exists for the Menu or History cells in `overlay.ts` or `screens.ts`.
- `app.ts` passes no `onAction`, so the extra buttons are disabled and `controlFaces` has no menu face.
- The extra buttons (Lock, Menu, Redo, History) are native DOM buttons that are not in `layout.targets`. The head cannot point at them, which is acceptable if voice opens the menu.
- `parseOverlayTarget` accepts the tool cell only for `Line|Circle|Move`.

**Cheap wiring (about 5.5 h):**
1. `layout/index.ts` (1.5 h)
   - `layoutTargets(..., overlay)` adds fixed-position cells (a 2-column block anchored to the canvas right edge, each cell ≥ `MIN_TARGET_PX`) for 8 colours and 4 widths.
   - Ignore `overlay.anchor`, so the geometry is deterministic.
2. `core/session.ts` (1 h)
   - Add a post-step in `transition()`. If `overlay.kind` changed, rebuild the layout with `revision+1` and `advanceContext`.
   - This single hook covers every open and close path (`pause`, `stop`, `activateCell`, `closeOverlayOp`).
   - Without it, each close path needs its own resync, which is error-prone.
3. `model/voiceIntent.ts` + `session.spoken` (0.7 h)
   - New intent `menu` ("bảng màu") that opens the palette through `openMenu`.
4. `ui/screens.ts` (1.5 h)
   - Render the cells as buttons (a copy of the `ensureButton` pattern, positions from `layout.targets`) and the colour swatches.
   - Show the current selection with a shape, not colour alone (WCAG 1.4.1, which `overlay.ts` already follows).
5. `app.ts` (0.3 h)
   - Wire `onAction` to `dispatch({type:'native-action', ...})`, so the mouse also works for sighted helpers.

**Rebuild (not recommended):**
- A separate palette in the DOM only: head pointing would not work, since only `layout.targets` are hit-tested.
- The History overlay: it needs its own cell layout and rendering, and the panel state is already complex.

## Evidence

- **Confirmed from code (function names; the tool gave no line numbers):**
  - `core/session.ts`: `spoken` handles freehand, shape, colour and width.
  - `core/session.ts`: `strokePoint` filters at 2 px and canvas-only, and has no pointer-state check.
  - `core/session.ts`: `openMenu` does not advance the context.
  - `core/session.ts`: `activateCell` handles the colour, width, tool, history, export and recentre cells.
  - `layout/index.ts`: `layoutTargets` has no overlay cells.
  - `ui/toolbar.ts`: the extras are not in `layout.targets`.
  - `app.ts`: `mountScreens` gets no `onAction`.
  - `draw/model/state.ts`: `INK_WIDTHS_PX = [3, 8]`.
  - `draw/model/operations.ts`: `selectStyle` ignores a non-preset width.
  - `draw/render/index.ts`: `renderPreview` and `drawOperation` use only `strokeStyle` and `lineWidth`.
  - `core/history.ts`: `recordDraw` treats exactly one appended op as a commit.
  - `core/history.ts`: `inSync` compares ops by identity, which is why deleting a middle shape breaks history.
  - `model/voiceIntent.ts`: `strict()` rejects any argument on simple heads.
  - `model/index.ts`: `SpokenCommand.latchedPosition` and `onsetMs` exist.
- **Inference:**
  - The tail-trim heuristic works for most strokes.
  - `Held` freehand pause depends on what the pipeline emits.
  - The blink thresholds.
  - Vosk grammar confusion grows with each added word.
  - All hour estimates.
- **Literature:** none cited. I did not look anything up, so there is no published threshold in this answer.

## Disagreements to watch

- **Accessibility seat:** may want the palette to be the main colour path. My view is that the 0.15–2.8 s ASR delay plus a pointing step makes it slower than speech, so it stays a fallback.
- **Product seat:** may push for fill bucket or auto-shape-correction for demo polish. The vector op model makes fill expensive. Spoken sized shapes already give clean shapes.
- **Voice seat:** may want spoken numeric width ("nét năm"). It costs a parser change and a grammar risk for no new ability that presets lack.
- **Another seat may propose blink as pen up/down.** The cost is above, and the false-trigger risk (involuntary blinks, glasses, fatigue) is high.
- **Someone may want delete-under-cursor instead of an eraser.** The index-based history makes it a rework of `draw/model/history.ts` and its tests.
- **Someone may say the palette must not use `openMenu`'s anchor.** I agree and drop the anchor on purpose.
