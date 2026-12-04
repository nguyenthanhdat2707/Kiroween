Task R2-codex: rebuttal + close the two measured gaps.

Read docs/spec-debate/excalidraw-ext/r1-agy.md (Antigravity's architecture position) and your own r1-codex.md.

1. Gap "undo" (your R1: synthetic Ctrl+Z did nothing; agy's R1 assumes native Ctrl+Z works). Re-run with the
   existing spike script pattern (live excalidraw.com, two contexts, Chromium executablePath
   ~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome), WITHOUT any Ctrl+A/C observation between paste and
   undo (count elements afterwards instead). Test in this order and stop at the first that works in A and B:
   a. synthetic KeyboardEvent keydown `{key:"z", code:"KeyZ", ctrlKey:true, bubbles:true}` dispatched on
      `document`, then on `window`, then on the focused element / canvas;
   b. synthetic click on Excalidraw's own Undo button (find its selector, e.g. aria-label/title "Undo");
   c. after paste the pasted elements are selected: synthetic `Delete`/`Backspace` keydown.
   Also check: after a collaborator B adds a shape, does A's undo remove only A's paste?
2. Gap "zoom/pan". At zoom 110 % (Ctrl+wheel) and after a pan, paste a 100×100 rectangle after pointermove at a known
   client point, dividing width/height/points by zoom read from the DOM `.reset-zoom-button` (agy's proposal).
   Measure: does the on-screen rectangle land centred on the pointer with ~100 px on-screen size? (screenshot +
   pixel or bounding-box check).
3. Read agy's r1 and write where you agree/disagree (packaging: sidePanel vs offscreen vs content script; paste vs
   native pointer path; width mapping; privacy wording).

Write docs/spec-debate/excalidraw-ext/r2-codex.md (≤ 80 lines) and results JSON/screenshots under
docs/experiments/excalidraw-ext/spike/ (suffix -r2). Same rules as R1: edit only those paths, no deps, no commit,
no credentials, at most 3 spike runs, ~15 minutes. Finish with worker_done.
