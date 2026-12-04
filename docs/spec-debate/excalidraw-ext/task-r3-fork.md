Task R3-fork: feasibility of "customize Excalidraw itself" (fork) for Vocal Joystick with live collaboration.

Context: docs/spec-debate/excalidraw-ext/00-brief.md, DECISION-poc.md, poc/README.md (current extension PoC works).
Measured by the coordinator: `https://oss-collab.excalidraw.com/socket.io/?EIO=4&transport=polling` returns 200 with
`Origin: https://excalidraw.com` and 403 with any other origin, so a fork cannot join excalidraw.com rooms.

Answer with evidence (read excalidraw/excalidraw master on GitHub; tags read-in-source / cited-doc / assumed):
1. How excalidraw-app wires collaboration (Collab.tsx, Portal, env VITE_APP_WS_SERVER_URL, Firebase for files/
   scene storage) and the minimum to self-host: excalidraw-room (socket.io relay) — what it stores (nothing? E2E
   encrypted payloads), cost/hosting options that support long-lived WebSockets (Vercel does not), and whether
   Firebase is required for basic live drawing.
2. How Vocal Joystick would integrate natively: excalidrawAPI (setActiveTool, updateScene with captureUpdate,
   history/undo, getAppState zoom/scroll, onPointerUpdate), UI slots (Sidebar, Footer, MainMenu, WelcomeScreen,
   renderTopRightUI, renderCustomStats), and whether the head cursor + eye click can drive Excalidraw's real tools
   (e.g. synthesize pointer events into the app, or create elements via API) while keeping
   docs/INTERACTION-FROZEN.md gestures.
3. Effort estimate in days for: (a) fork + self-hosted room + VJ integration at the current PoC level,
   (b) an upstream-friendly design (a small "external input" API or plugin that Excalidraw could accept).
4. Licence (MIT) and branding constraints for a public fork.
Write docs/spec-debate/excalidraw-ext/r3-fork.md (≤ 80 lines, English). Read-only: no code edits, no commit, no
credential paths, no printing env vars. ~15 minutes. worker_done with your recommendation.
