Task POC-fix1: apply the review findings to the Excalidraw PoC.

Read docs/spec-debate/excalidraw-ext/review-agyapi.md (findings 1–8). Same allowed paths and rules as
task-poc-agy.md (touch only `hosted`/host lines in app.ts; no tests, no harness, no deps, no commit, no credentials).

Fix:
- #1 undo desync when a paste is refused: content.js reports `status(ok:false, sequence)`; the app side must not
  emit a later `undo` for an operation that never reached Excalidraw (track per-op delivery by sequence; on failure
  roll the op back locally or mark it so its undo is not forwarded) and say a clear warning.
- #2 support assisted `Ellipse` (rx/ry from a,b) and `Triangle` (vertices) in excalidrawPort.ts and content.js.
- #4 line/freedraw: element x/y = first point, `points` relative to the first point (`points[0] = [0,0]`), pointer
  still placed at the bbox centre. Verify placement is still centred (paste centres the batch bbox on the pointer).
- #5 Undo/Redo: click `[data-testid="button-undo"]` / `button-redo`; fall back to keydown with `metaKey` on macOS
  else `ctrlKey`.
- #6 hostEventAllowed: resolve PLACE via the same hitTest as session.ts, reject erase-shape/erase-pen/fill and
  unsupported voice shapes; resolve worklet/Vosk URLs against `document.baseURI` only if that is a host-mode-only
  change (default app must not change; if not possible, leave a note).
- #7 type guards (colour string, object checks, contentWindow), latch the Share click and report a timeout status.
- #8 replace spread Math.min/max with a loop.
- Measured observation by the coordinator: in four-shapes-B.png the purple pencil stroke (expected 16 px) renders
  ~40 px wide. Excalidraw renders freedraw outlines much wider than `strokeWidth` (check
  `getFreeDrawSvgPath`/perfect-freehand `size` in Excalidraw source). Pick the factor so that on-screen width
  ≈ the app's width, and measure it from a screenshot.
Not in this fix: #3 (permission persistence on a real restart): the owner tests it by hand.

Extend check-poc.mjs fixtures with: an up-left Line, a right-to-left Pencil, an assisted Ellipse, a Triangle, a
refused paste followed by Undo (earlier shapes must survive), Redo. Verification as before (typecheck, imports.test
+ touched-file tests, check-poc.mjs, at most 2 attempts each). Update README results. ~40 minutes. worker_done
with pass/fail per item.
