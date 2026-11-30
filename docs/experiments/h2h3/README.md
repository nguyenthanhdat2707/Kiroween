# H2/H3 test bench (throw-away prototype, not product code)

Real-microphone bench for hypotheses H2 and H3 in `docs/interaction-research/BAO-CAO.md` §6. `vj-core.js` is an unchanged copy of the spike (`kiroween-research/runs/2026-11-29-research-driven/spikes/vj/`). `tokens.css` is copied from the design system.

## Run
```sh
cd docs/experiments/h2h3
python3 -m http.server 8000 --bind 127.0.0.1
# open http://127.0.0.1:8000/ in Chromium, use the laptop's built-in mic
```
1. **Start Mic + calibrate**: 2 s of silence, then 5 s each of ee ↑, ah ↓, oo ←, er →. This is the spike's procedure: gate = noise-floor p90 + 12 dB, diagonal Gaussian.
2. Choose a speed mode (**FIXED** 220 px/s or **LOUDNESS**, the spike's ramp `min(6, 1+(dB−gate)/6)` px per 10 ms) and a task. Then click **Begin trial**. **Next trial** ends the current trial, switches FIXED↔LOUDNESS and starts the same task again.
3. Set **Effort 1–5** after each trial. If you set it after the trial ends, it is written to the last trial. Use **Download log** to save the JSON.

The side panel is for the experimenter and is used with the mouse. The voice cursor operates only the stage on the left.

## Interaction model implemented
- Gates: below the calibrated dB gate counts as silence. A class is accepted only when at least 2 of the last 3 frames agree, otherwise it is treated as silence.
- Dwell (D-01) counts only during silence: 600 ms for normal targets, 1.5 s for Stop Mic (top-right corner). All targets are at least 72 px.
- Dock: `Move`, `Freehand`, `Line`, `Circle`, `Undo`.
- Move (default) leaves no ink.
- Freehand: select it, then dwell 600 ms on the canvas to put the pen down. Voicing inks. Silence of 500 ms or more ends the stroke and returns to Move. Leaving the canvas also ends the stroke.
- Line/Circle: select the tool, then dwell at the start point (the centre for a circle). A live preview follows the cursor and breaths are allowed. Dwell 600 ms at least 6 px from the start to commit. Leaving the canvas cancels.
- Undo removes one operation (a stroke or a shape).
- Known conflict, for the experimenter to judge: in Line/Circle a breath of 600 ms or more away from the start point *commits* the shape. The brief asks for "breaths allowed" and also for "dwell end commits", and these overlap. Record cases where this happens.

## Tests and what they measure
| Task | Hypothesis | What happens | Logged |
|---|---|---|---|
| `dock-dwell` | H2 | 5 prompted dwell selections (dashed outline) | `intended`, `accidental` (any other selection), time |
| `dock-pass` | H2 | 5 prompts to voice *across* a button without stopping. The experimenter clicks **Pass done** after each | `accidental` (any selection = an accidental click) |
| `line` | H3 | Draw a line from A to B (dashed guide) | `endpointErrPx` = worse endpoint error (either direction) |
| `circle` | H3 | Draw the shown circle | `centreErrPx`, `radiusErrPx`, `endpointErrPx` = max of the two |
| `route` | H3 | Start at the ring, travel to the prompted dock button and dwell | `endpointErrPx` = cursor distance to the button centre at selection |

Every trial also logs `mode`, `task`, `tStart`/`tEnd`/`durationS`, `correctionBursts` (voiced segments after the first), `extraInkPx` (freehand ink length laid during the trial; no task needs freehand, so it should be 0), `undo`, `travelPx`, `selections[]`, `effort`, and the target geometry.

H2 "Undo after a breath removes exactly 1 stroke" has no dedicated routine. Check it by hand: draw a Freehand stroke, pause briefly mid-stroke, end it, dwell Undo, and confirm the whole stroke disappears. The trial log counts the undo.

## Pass criteria (copied from BAO-CAO §6)
| # | Hypothesis | Pass when | If it fails |
|---|---|---|---|
| H2 | Stopping and moving are safe | 5/5 intended clicks succeed; 0 accidental clicks across 5 passes; 0 extra ink after 3 moves; Undo after a breath removes exactly 1 stroke | Tune the silence / dwell times |
| H3 | Fixed speed beats loudness speed | Start/end point error ≤ 20 px; fewer corrections; not slower; you feel less tired | Keep loudness-based speed |

(The original is in Vietnamese. "Đạt khi" = pass when, "Nếu trượt" = if it fails.)

## Verification done
A headless Chromium smoke test (`--use-fake-device-for-media-stream`) confirmed the page loads, the script builds the dock, and the render loop runs without console errors. Calibration and driving with a real voice have **not** been tested; that is the owner's live run.

## Coordinator change (30/11)

Line/Circle end point now commits after **1.2 s** of silence at the same spot (`SHAPE_COMMIT_MS`), while the start point and dock targets keep 0.6 s. A breath shorter than 1.2 s during a shape preview no longer commits it. H2 should check whether 1.2 s feels too slow or still commits on longer breaths.

## Coordinator change 2 (30/11, after the G4-delta review)

- **Uncertain voicing is not silence.** Previously a voiced frame that failed the confidence rule (no 2-of-3 majority) was treated as silence, so dwell could advance and strokes could end while the owner was still making a sound. Now only frames at or below the silence gate count as silence; uncertain voiced frames hold the cursor still and reset dwell progress.
- **What this bench does and does not validate.** It tests the stroke model (D-18/D-19), dwell-when-silent (D-01), shape-commit pause and FIXED vs LOUDNESS speed (H2, H3). It still uses the spike's single-level gate (floor p90 + 12 dB) and a 2-of-3 majority confidence rule, **not** the spec's two-level gate (D-02) and top-1 posterior threshold (D-03). Gate and confidence values are tuned later by Node replay on the owner's tuning takes (R4.8), not by this bench.
