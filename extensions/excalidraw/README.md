# Unbound for Excalidraw (PoC): hands-free live collaboration

## Install & Reload
1. Build the extension app (also extracts Vosk's inline worker to `app/vendor/vosk/vosk-worker.js`):
   `node extensions/excalidraw/build.mjs`
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** (or **Reload** after rebuilding), and select `extensions/excalidraw/`.
3. On first install, `worker.js` opens `setup.html` (`chrome-extension://<id>/setup.html`): click **Allow** once for camera and microphone.
4. Open `https://excalidraw.com` (or a `#room=` collab link). Close the tab (or click the mouse-only `Stop` button) to stop tracking.

## Cover UI Architecture (`POC-fix5`)
- **Opaque white Excalidraw-style cover panels (`content.js`)**: `.vj-cover-panel` elements (`pointer-events: auto`) cover Excalidraw's own chrome — main menu (`main-menu-trigger`), top toolbar + lock + extra menu (`.App-toolbar-container`), `Excalidraw+` promo (`a.plus-banner`), collaborator badge (`.UserList`), `Library` button, bottom-left zoom/minimap/undo/redo (`.layer-ui__wrapper__footer-left`), bottom-right shield/help (`.layer-ui__wrapper__footer-right`, `a.encrypted-icon`), and the conditional properties panel (`.App-menu__left`, re-covered via `MutationObserver`/`ResizeObserver` whenever shapes mount it). Defense-in-depth capture listeners also block clicks on any non-Share Excalidraw chrome button.
- **Only Excalidraw exception — Share / Live Collaboration**: `subtractHoleX()` cuts a hole around `button.collab-button` (and suppresses chrome covers overlapping `.Modal__content` / `.ShareDialog` while open at `z-index: 50`). Eye clicks or dwell on the Share button or open `.ShareDialog` buttons dispatch `{ kind: 'host-click', targetId }`, which calls `.click()` on the native Excalidraw button (`Start session`, `Copy link`, `Stop session`, `Close`); left-eye hold inside `.ShareDialog` closes it (`host:modal:close`).
- **Normal-sized Unbound controls on cover panels (`excalidrawPort.ts`, `app.ts`)**: Replaces `fix4`'s 36 px skin slots with Unbound's own `#gb-targets`:
  - **Compact top bar** (`72×70` px buttons, adaptive down to `54 px` on narrower screens): `Move`, `Line`, `Circle`, `Rectangle`, `Pencil`, `Undo`/`Cancel`, `Redo` + system group (`Recenter`, `Lock`, `Rest`, `Guide`, `Settings`) + `20 px` guard + mouse-only `Stop`.
  - **Short left column** (`62×48` px cells): `2×4` colour swatches + `2×2` stroke widths.
  - **Eye gestures in hosted mode (`POC-fix6`, owner change 2026-12-04)**:
  - **Lock / Release (`2 blinks`)**: Blink both eyes twice in a row (`250 ms`–`900 ms` closed each, within `1200 ms`). Wait **`1.2 s`** (`gapMs = 1200 ms`) after the 2nd blink without starting a 3rd blink before Lock/Release activates — this inter-blink window ensures a triple blink never accidentally toggles Lock first.
  - **Settings (`3 blinks`)**: Blink both eyes three times in a row (opens/closes Settings immediately upon opening the 3rd blink; Settings button and voice `"open settings"` / `"mở cài đặt"` also work).
  - **Long both-eyes closure disabled**: Holding both eyes closed (`LOCK_TOGGLE_MS` / `longCloseHoldMs`) does nothing in hosted mode (no progress bar, no Lock), so slow natural blinks or resting your eyes never trigger commands.
  - **Single-eye holds unchanged**: Right eye `0.5 s` = Click, left eye `0.5 s` = Back/Cancel/Undo.
- **Edges clear of canvas center**: One-row status bar (`#gb-band`) centered at bottom edge (`bottom: 12 px`, `36 px` tall), smaller Guide line (`#gb-guide` at `left: 162 px, top: 96 px`), compact Words card (`#gb-words` `220 px` at top-right), and `136 px` camera preview at bottom-right.
- **Free canvas area**: Covers + floating Unbound HUD occupy only the perimeter:
  - **`1280×900`:** **`77.8%`** free canvas (`>= 75%` target).
  - **`1920×1080`:** **`85.8%`** free canvas (`>= 75%` target).
- **Paste gate nudge**: `pickSafePastePoint()` avoids all cover panels, UI panels, Share button, and open modals (`±4 px` pad), nudging covered shape centers onto the nearest open canvas pixel inside the bbox or refusing cleanly.

## Root Cause of Excalidraw Diamond in Fix4 Report
- Verified in source (`apps/web/src/core/excalidrawPort.ts`, `apps/web/src/draw/model/assist.ts`): Unbound never creates or sends an Excalidraw `diamond` (`SUPPORTED` only permits `Line`, `Circle`, `Rect`, `Square`, `Free`, `Ellipse`, `Triangle`; `CONTROL.shapes` is blocked in `hostEventAllowed()`; `recognizeStroke()` never produces a diamond; `convert()` emits only `line`, `freedraw`, `ellipse`, or axis-aligned `rectangle` with `angle: 0`). Thus the diamond was **not** an assisted Unbound shape.
- Verified in `fix4`'s `content.js` & live Excalidraw DOM: `fix4` only attached capture-phase click blockers to selectors listed in `EXCALIDRAW_SLOTS` (where `Circle` mapped to `button[data-testid="toolbar-ellipse"]` at `x=582, y=20`). Immediately beside `toolbar-ellipse` sat unmapped `button[data-testid="toolbar-diamond"]` (`x=542..578`, with `Circle`'s `-10 px` hit padding overlapping `x=572..578`), which had **no click blocker**. Any mouse click landing on `toolbar-diamond` (or pressing `d`/`3` while `#vj-excalidraw-overlay` had `pointer-events: none`) switched Excalidraw to Diamond so canvas drags drew an Excalidraw diamond while Unbound's `Circle` highlight stayed on `toolbar-ellipse`. In `POC-fix5`, `pointer-events: auto` cover panels physically block clicks across the entire Excalidraw toolbar (including Diamond).

## Visual Previews

### Startup `1280×900` (`startup-A.png`)
![Startup 1280x900 showing white cover panels, large Unbound controls, uncovered green Share button, edge-docked HUD, and 77.8% free canvas](../../docs/evidence/excalidraw-ext-poc/startup-A.png)

### Startup `1920×1080` (`startup-1920.png`)
![Startup 1920x1080 showing white cover panels including collaborator pill, uncovered green Share button, and 85.8% free canvas](../../docs/evidence/excalidraw-ext-poc/startup-1920.png)

### Six Shapes Synced on Canvas (`four-shapes-A.png`)
![Six shapes drawn and synced across peers while conditional Excalidraw properties panel is covered](../../docs/evidence/excalidraw-ext-poc/four-shapes-A.png)

### Peer B Named Remote Cursor (`cursor-B.png`)
![Peer B showing synced shapes and named remote cursor at (950, 500)](../../docs/evidence/excalidraw-ext-poc/cursor-B.png)

## Verification Summary (`results-poc.json`, `verification.json`)
- **Typecheck & Unit Suites**: **PASS** — `npm run typecheck` and 5 targeted Vitest suites (`194` tests: `imports.test.ts`, `controlFaces.test.ts`, `v6Session.test.ts`, `session.test.ts`, `magnetDock.test.ts`) pass. Default app without `?host=excalidraw` is untouched (`criteria.f`: **PASS**).
- **Playwright Chromium 1243 (`check-poc.mjs`, two `#room=` peers)**:
  - **`a` (Zero-click media & Vosk)**: **PASS** — camera & mic tracks live, Vosk model loaded cleanly, zero non-XNNPACK console errors.
  - **`b` (6 shapes A↔B sync + freedraw width)**: **PASS**.
  - **`c` (Refused paste Undo skip + Undo/Redo A↔B)**: **PASS**.
  - **`d` (Remote cursor screenshot `cursor-B.png`)**: **PASS** (visual check confirms `"Determined Reindeer"` at `(950, 500)`).
  - **`e` (`pointer-events: none` canvas passthrough)**: **PASS**.
  - **`f` (Default app untouched + typecheck/unit checks)**: **PASS**.
  - **`cover` (Covers, big controls, click isolation, conditional properties panel, >= 75% free canvas)**: **PASS** (`22/22` Excalidraw controls covered except `Share` at both `1280×900` and `1920×1080`; `77.8%` and `85.8%` free canvas; clicking covered Excalidraw Diamond leaves Excalidraw on Selection; clicking Unbound `Circle` arms `Circle`; `.App-menu__left` `16,76,195×610` covered when mounted).
  - **`pasteGateNudge`**: **PASS** (`6 → 7` elements when shape centered over left cover panel).
  - **`shareClickPath` (`Share -> Start session`)**: **PASS** (modal buttons uncovered & clicked via `host-click`, `#room=` restarted and closed cleanly).

## What the Owner Should Test by Hand
1. Reload the unpacked extension (`extensions/excalidraw/`), open `https://excalidraw.com`, and verify at desktop size & fullscreen:
   - Excalidraw chrome is completely covered by clean white panels except the green **Share** button; no duplicate toolbars or controls bleed through, even when a shape is selected on canvas.
   - Top bar (`72×70`) and left column (`62×48`) Unbound controls feel comfortable for head pointing + right-eye/dwell clicking and left-eye Back/Cancel, and `Stop` stays mouse-only.
   - Aim/click/dwell on **Share**, then click **Start session**, **Copy link**, and close the Share dialog hands-free (including left-eye hold to close).
   - Try clicking with a physical mouse over the covered toolbar / zoom / undo area: Excalidraw must never switch tools (e.g. never draw an Excalidraw diamond) or open its panels; mouse clicks on Unbound buttons over the cover panel trigger Unbound tools cleanly.
   - Test voice commands (`"circle"`, `"rectangle"`, `"color blue"`, `"width sixteen"`, `"undo"`, `"settings"`, `"recenter"`) alongside head/eye pointing.
