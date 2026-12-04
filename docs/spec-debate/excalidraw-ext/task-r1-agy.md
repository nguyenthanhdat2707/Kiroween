Task R1-agy: architecture position on "Vocal Joystick inside Excalidraw live collab".

Read first: docs/spec-debate/excalidraw-ext/00-brief.md (constraints are hard), docs/INTERACTION-FROZEN.md (skim),
.kiro/steering/tech.md, apps/web/src/camera/landmarker.ts, apps/web/src/audio/mic.ts, apps/web/src/model/index.ts
(DrawOperation). Another agent (Codex) is testing shape injection on the live site in parallel; you do NOT need to
test injection. Your angle is how the whole thing should be packaged and where each part runs.

Answer with evidence:
1. Packaging options compared: Chrome MV3 extension (content script only / content script + offscreen document /
   side panel), userscript, bookmarklet, a separate "remote control" tab talking to the Excalidraw tab, or anything
   better you find. Include Excalidraw's own options (e.g. plugins, embeddable API, excalidraw.com "Excalidraw+"
   features) if any expose a real API.
2. excalidraw.com's real CSP: fetch the response headers / meta tags (curl is fine) and state whether a content
   script can load MediaPipe wasm + model and an AudioWorklet from chrome-extension:// URLs, and whether
   getUserMedia in a content script prompts for the excalidraw.com origin. Cite Chrome docs for MV3 rules
   (offscreen USER_MEDIA, web_accessible_resources, wasm-unsafe-eval).
3. Coordinate mapping: how to turn overlay pixels into Excalidraw scene coordinates (zoom, scroll) without an API.
4. Mapping of every frozen action/tool (Line, Circle, Rect, Pencil, preset shapes, colours, widths, Undo/Redo,
   erasers, Fill, Edit) to Excalidraw: native equivalent or "not in PoC".
5. Privacy rule interpretation (shapes synced over Excalidraw's E2E-encrypted socket) — give an argument both ways
   and a recommended wording for the owner to decide.
6. Your recommended direction, what you reject, and the PoC scope (smallest thing that demonstrates head-pointer
   shapes appearing for a collaborator).

Write docs/spec-debate/excalidraw-ext/r1-agy.md (≤ 120 lines, English). Mark every claim as measured /
read-in-source / cited-doc (with URL) / assumed.

Rules: edit only that file. No code edits, no git commit. Do not read credential paths or print env vars.
Time box ~15 minutes. Finish with worker_done summarising your recommendation.
