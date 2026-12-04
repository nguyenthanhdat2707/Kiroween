Task R1-codex: empirical spike + position on "Vocal Joystick inside Excalidraw live collab".

Read first: docs/spec-debate/excalidraw-ext/00-brief.md (constraints are hard), docs/INTERACTION-FROZEN.md (skim).

Your angle: prove or disprove, on the LIVE https://excalidraw.com, that a page-level script (what a content script
can do) can inject shapes and that they reach a second collaborator.

Do, with Playwright (installed in node_modules, Chromium in ~/.cache/ms-playwright), a throw-away Node script at
docs/experiments/excalidraw-ext/spike/inject-spike.mjs:
1. Browser context A opens excalidraw.com and starts a live collaboration session (UI: "Live collaboration" /
   "Share" → "Start session"); read the room URL (it contains `#room=...`). Context B opens that URL.
   If starting a session is impossible headless, say why and fall back to testing injection in one context only.
2. In A, test injection methods and record for each whether the element appears in A and in B (count canvas
   elements via exported scene: e.g. Ctrl+A then check selection, or localStorage `excalidraw` key, or screenshot):
   a. synthetic `paste` ClipboardEvent with DataTransfer text `{"type":"excalidraw/clipboard","elements":[...]}`
      containing one rectangle, one ellipse, one line, one freedraw element with explicit strokeColor/strokeWidth.
      Note where the pasted elements land (relative to last pointer position) and the minimal element fields needed.
   b. keyboard tool shortcut + synthetic PointerEvent down/move/up on the interactive canvas (freedraw and rectangle).
   c. synthetic Ctrl+Z after (a): does it undo only our paste?
   d. Does B see A's cursor when A dispatches synthetic pointermove?
   e. Read current zoom/scroll from the page if possible (DOM zoom label, localStorage appState).
3. Save screenshots + a JSON result to docs/experiments/excalidraw-ext/spike/results-codex.json.

Then write docs/spec-debate/excalidraw-ext/r1-codex.md (≤ 120 lines, English): measured results table (method ×
appears-in-A × appears-in-B × notes), your recommended direction, what you reject and why, risks, and the minimal PoC
scope you would build. Mark every claim as measured / read-in-source / assumed.

Rules: edit only docs/experiments/excalidraw-ext/spike/ and that r1 file. No repo app code edits, no new package.json
dependency, no git commit. Do not read credential paths or print env vars. Time box ~15 minutes; run the spike at
most 3 times; if blocked, write what blocked you in r1-codex.md. A failed injection is a valid result, not a task
failure. Finish with worker_done summarising the table.
