# H2/H3 experiment prototype (Claude, effort low) — throw-away, not product code

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Write **only** inside `docs/experiments/h2h3/`. No installs, no git, no edits elsewhere. Never read credential paths or print environment variables.

Read: `docs/interaction-research/BAO-CAO.md` §5–6 (approved interaction model and hypotheses H2, H3), `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js` and `vj.html` (working real-mic DSP: AudioWorklet, MFCC, Gaussian, calibration), `docs/clarification/product/design-system/tokens.css` (reuse tokens).

Build `docs/experiments/h2h3/index.html` (+ `app.js`, copy `vj-core.js` next to it unchanged) — a **real-microphone** test bench, static, no dependencies:
1. Start Mic button → calibration exactly as the spike does (silence + 4 sounds), reuse spike code.
2. Cursor: 4 classes → 4 directions; both gates (silence, confidence) as in the spike. **Speed mode toggle: FIXED (one speed, e.g. 220 px/s) vs LOUDNESS (spike ramp)** — selectable on the page and recorded in logs.
3. Dwell selection only while silent (D-01): 600 ms normal targets, Stop Mic 1.5 s in its own corner. Targets ≥ 72 px. ≤ 5 dock buttons: `Move`, `Freehand`, `Line`, `Circle`, `Undo`.
4. Stroke model (D-18/D-19): canvas default Move (no ink). Freehand: dwell at start point, voicing inks, silence ≥ 500 ms ends the stroke and returns to Move; leaving the canvas ends it. Line/Circle: dwell start, live preview while moving (breaths allowed), dwell end commits; leaving canvas cancels. Undo removes one operation.
5. Test routines for H2/H3 (buttons on a side panel, operable by mouse — these are for the experimenter): (a) "dock test": 5 prompted dwell selections + 5 prompted voiced passes over a button; (b) "route test": draw a given line A→B and a given circle (targets shown), and a route to a dock button. Alternate FIXED/LOUDNESS when the experimenter clicks "next trial".
6. Logging: per trial — mode, task, start/end time, endpoint error (px), number of correction bursts (voiced segments after the first), accidental selections, extra ink pixels during travel, undo count. "Download log" button → JSON. Owner's self-rated effort 1–5 field per trial.
7. Serve locally with `python3 -m http.server --bind 127.0.0.1` and check it loads without console errors in headless Chromium (fake mic flags are fine for a smoke test). Write `docs/experiments/h2h3/README.md`: how to run, what each test measures, pass criteria copied from BAO-CAO §6.
Time box 60 minutes. Finish with Orca `worker_done` naming the files.
