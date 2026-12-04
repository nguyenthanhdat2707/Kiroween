# R3-fork — Feasibility of Forking Excalidraw for Vocal Joystick

**Recommendation:** Keep the working MV3 extension PoC (`poc/README.md`) for the 2026-12-05 deadline; pursue a rebranded fork + self-hosted `excalidraw-room` only **post-hackathon** (`00-brief.md:18,41` forbids a server now, and fork work needs ~3–5 dev-days).

## 1. Collaboration Architecture & Minimum Self-Hosting
- **`excalidraw-app` wiring `[read-in-source]`:** `excalidraw-app/App.tsx:380,1105-1107`
  mounts `<Collab>` when `!isRunningInIframe()`. `Collab.tsx:539-546` opens a
  `socket.io-client` (`["websocket","polling"]`) connection to `VITE_APP_WS_SERVER_URL`
  (`.env.production:15`: `https://oss-collab.excalidraw.com`; `.env.development:10`:
  `http://localhost:3002`) and pauses `LocalData` (`Collab.tsx:523`).
- **E2E payload & sync `[read-in-source]`:** `Portal.tsx:83-100,140-222` AES-GCM
  encrypts `SCENE_INIT`/`UPDATE`, cursor (`MOUSE_LOCATION`, throttled `33 ms` at
  `Collab.tsx:939-950`), idle state, and follow bounds with `#room=<id>,<key>`,
  emitting `(roomId, encryptedBuffer, iv)`. `App.tsx:728-730` calls `syncElements`.
- **`excalidraw-room` relay `[read-in-source]`:** `excalidraw-room/src/index.ts:1-153`
  is a stateless Express + Socket.IO v4 relay (`PORT`, `CORS_ORIGIN`, `Dockerfile`).
  It stores **nothing** on disk/DB—only active room/follow socket IDs in RAM—and
  broadcasts opaque `{encryptedBuffer, iv}` (`index.ts:72-88`).
- **Firebase role & requirement `[read-in-source]`:** `firebase.ts:39,144-275` saves
  encrypted room snapshots in Firestore (`Collab.tsx:574,741,1000`) and images in
  Storage (`Portal.tsx:102-138`). Basic vector + cursor live sync needs **no**
  Firebase in the protocol while >=1 peer stays connected, **but** unpatched
  `Collab.tsx:335-369` throws and pops `errors.collabSaveFailed` dialogs if
  `VITE_APP_FIREBASE_CONFIG` is `{}`; stub `saveCollabRoomToFirebase`/`loadFromFirebase`.
- **WebSocket hosting & cost `[cited-doc]`:** Vercel serverless/Fluid Compute drops
  long-lived WS at max-duration and lacks shared in-memory `io.in(roomID)` rooms
  without external Redis (`vercel.com/docs`). `excalidraw-room` needs a sticky Node
  host: **Railway** ($0/mo w/ $5 credit; active WS stays awake), **Render** (free
  sleeps after 15 min idle → ~1 min cold start; $7/mo always-on), **Fly.io** (paid
  per-second, no free tier), or a ~$4–5/mo VPS.

## 2. Native Integration (`excalidrawAPI`, UI Slots, Frozen Tools)
- **`excalidrawAPI` & `captureUpdate` `[read-in-source]`:** (`types.ts:1467-1574`,
  `App.tsx:734-778`): `setActiveTool` (`App.tsx:5704`) selects built-in or `"custom"`
  tools; `getAppState()` (`App.tsx:754`) directly exposes `zoom.value`, `scrollX`,
  `scrollY`, and `selectedElementIds` (no DOM zoom scraping); `updateScene({ elements,
  appState, collaborators, captureUpdate })` (`App.tsx:4899-4953`) commits elements
  (`CaptureUpdateAction.IMMEDIATELY` records local undo; `NEVER` skips it).
- **API gaps `[read-in-source]`:** `api.history` exposes only `{ clear }`
  (`App.tsx:746-748`, `types.ts:1481-1483`)—no `undo()`/`redo()` method exists
  (`actionHistory.tsx:71` is internal). Also `onPointerUpdate` (`App.tsx:11352`)
  fires only from canvas pointer handlers, so API-only drawing must drive
  `collabAPI.onPointerUpdate` directly or dispatch `pointermove`.
- **UI slots `[read-in-source]`:** `index.tsx:499-521` & `excalidraw-app/App.tsx:1023-1126`
  provide `Sidebar`, `Footer`, `MainMenu`, `WelcomeScreen`, `Region`, `renderTopRightUI`,
  `renderTopLeftUI`, and `renderCustomStats`. `children-components-intro.mdx:12` notes
  the main toolbar and properties panel cannot be swapped via public slots alone.
- **Real tools vs `INTERACTION-FROZEN.md` `[read-in-source]` / `[measured]`:**
  `App.tsx` has **0** `isTrusted` checks, and `interaction.enabled.tools.custom`
  (`types.ts:829-837`) supports custom tools. Still, driving Excalidraw's built-in
  tools via synthetic `pointerdown/move/up` breaks `INTERACTION-FROZEN.md`: Excalidraw uses press-drag-release (and corner-drag ellipses) vs frozen click-move-click / centre-radius Circle / 1 s Pencil countdown, drops unpaced freedraw samples (`r1-codex.md:32`), and lacks confinement, Tự chỉnh hình 2-step undo, Magnet + 1.3× dock zoom, Auto-centring, and mouse-only `Stop`. **Best fit `[assumed]`:** keep Ghostbrush's input pipeline + frozen UI above `<Excalidraw>`, commit via `updateScene(..., IMMEDIATELY)` (no paste gate/sidebar collision), stream `collabAPI.onPointerUpdate`, and expose `undo`/`redo` in the fork.

## 3. Effort Estimate `[assumed]`
- **(a) Fork + self-hosted `excalidraw-room` + PoC-level VJ: ~3–5 dev-days.**
  Day 1: deploy `excalidraw-room`, stub Firebase, strip Excalidraw+ branding.
  Days 2–3: mount `@vj/*` + session/draw core in React wrapper, commit via `updateScene`
  + `getAppState()`, stream cursors, expose `undo/redo`. Days 4–5: frozen overlay UI,
  single-origin cam/mic (eliminates extension iframe restart prompt), 2-peer tests.
- **(b) Upstream-friendly plugin/API design: ~8–15 dev-days (plus PR cycle).**
  Expose `api.history.undo()/redo()`, public `setCollaboratorPointer`, and toolbar/
  pointer-adapter extension points (`LayerUI.tsx` + `interaction`) with history tests.

## 4. MIT Licence & Branding Constraints `[read-in-source]` / `[cited-doc]`
- **MIT (`LICENSE:1-21`):** Permits forking, modification, self-hosting, and commercial
  distribution if Excalidraw's copyright and permission notices are preserved.
- **Branding / Trademarks `[cited-doc]`:** MIT excludes trademarks (`"Excalidraw"`,
  `"Excalidraw+"`, `ExcalLogo` at `App.tsx:43,918-955`, `AppMainMenu.tsx:44-62`). A
  public fork must rename the app/title, swap logos/icons, credit "Based on Excalidraw
  (MIT)", and remove `Excalidraw+` links, `VITE_APP_PLUS_*`, `.env.production:17`
  Firebase keys, and tracking (`App.tsx:402`).
