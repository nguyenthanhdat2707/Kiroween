# Decision — Excalidraw live-collab PoC (coordinator, 2026-12-02, from r1/r2 of Codex and Antigravity)

## Chosen direction

Chrome MV3 extension that puts **the existing app** (apps/web build, unchanged gestures and layout) as a
full-viewport, transparent, `pointer-events: none` iframe over https://excalidraw.com, served from the extension
origin. The app runs camera, MediaPipe, eye clicks and (optionally) voice exactly as today. In an explicit
**Excalidraw mode** the app does not keep committed shapes on its own canvas; it posts each committed
`DrawOperation` and each Undo/Redo to the content script, which pastes into Excalidraw. Collaborators see shapes
through Excalidraw's own collab sync.

Why: maximum reuse (owner bar: "works like the current app"), one screen for the user, no hand gesture to start
(content script auto-injects; `sidePanel.open()` needs a gesture and is rejected), media and models stay on the
extension origin.

Fallback, only if the app cannot run as an extension page (e.g. extension CSP blocks Vosk's blob worker or
MediaPipe wasm, measured): same adapter, but the app runs in its own window from `npm run dev` and a content script
on that origin relays over `chrome.runtime` to the Excalidraw tab (route (c) in r2-codex). Voice may be dropped in
the fallback if it is the blocker ("indirect" route = head/eye only).

## Measured primitives to reuse (r1/r2-codex, r2-agy)

- Commit: focus `.excalidraw` container, synthetic `pointermove` on `canvas.excalidraw__canvas.interactive` at the
  shape centre (client px), then bubbling cancelable `ClipboardEvent("paste")` whose DataTransfer `text/plain` is
  `{"type":"excalidraw/clipboard","elements":[{type,x,y,width,height,strokeColor,strokeWidth,points?}]}`.
  Batch centre lands on the pointer. Scale width/height/points/strokeWidth by `1/zoom`.
- Zoom: `button[data-testid="zoom-menu-trigger"]` aria-label `Zoom: 110%`. If unreadable, do not commit; show a
  status message. Never read localStorage (paused during collab).
- Undo/Redo: `KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true,bubbles:true})` on `document`
  (measured), or click `[data-testid="button-undo"]` / `button-redo` (read in source). Never emit Escape/Ctrl+A.
- Cursor: throttled (~33 ms) synthetic `pointermove` → collaborators see the cursor.
- Room: synthetic `.click()` on Live collaboration → Start session works (isTrusted false).
- Overlay must not be returned by `document.elementFromPoint` at the paste point (paste gate).
- Widths: keep exact 3/8/16/32 px (custom strokeWidth survives); freedraw at 0.5×.

## Constraints

- Hands-free daily use. One-time helper setup (install unpacked extension, grant camera/mic) is allowed.
  Frozen "Stop = mouse only" stays; in the PoC the helper may stop by closing the tab (documented gap).
- `docs/INTERACTION-FROZEN.md`: no gesture or button-layout changes. Excalidraw mode adds no new buttons.
- Privacy: audio, MFCC, transcripts and voice models never cross the bridge; only geometry, colour, width, cursor
  and undo/redo messages. Whether voice-triggered shapes may sync to peers is an OPEN owner decision: in Excalidraw
  mode voice is OFF by default behind a clearly named flag; head/eye work regardless.
- **Owner decision 2026-12-04:** the PoC must work on Excalidraw with eyes AND voice today. Voice is ON in
  Excalidraw mode. Shapes, colours, widths, cursor and undo/redo produced after local recognition may sync to room
  peers through Excalidraw; audio, MFCC frames, transcripts and voice models still never leave the browser.
  Fork is deferred (r3-fork.md). Native mode (r3-native.md) comes only after eyes + voice are stable.
- Out of PoC: stamps/Curve, erasers, Fill, Edit, two-step raw-stroke undo, room-link sharing UI, zoom/pan controls,
  permission persistence across a real browser restart.

## Owner change 2026-12-04: Lock = double blink (Excalidraw mode)

Applied in hosted mode only (`?host=excalidraw`; default app keeps `docs/INTERACTION-FROZEN.md` unchanged):
- **Lock / Release gesture**: Double blink of both eyes (`stepHostedMultiBlink` / `flushHostedMultiBlink` in `apps/web/src/core/excalidrawPort.ts` wired from `apps/web/src/app.ts`, two both-eye closures lasting `250 ms`–`SETTINGS_BLINK_MAX_MS` (`900 ms`) within `gapMs` (`1200 ms`), `refractoryMs` `1500 ms`) toggles cursor `Hold`/`Release` with the existing beep tone (`780 Hz` / `520 Hz`) and status notice. Lock decides only after waiting the `1200 ms` inter-blink window following the 2nd blink without starting a 3rd blink, so a triple blink never also toggles Lock.
- **Long both-eyes closure disabled**: `LOCK_TOGGLE_MS` / `longCloseHoldMs` is set to `Infinity` and `holdBar` + `long-close` handling skip lock progress/toggle when `hosted` is true, so resting or blinking slowly does nothing.
- **Settings**: Blinking both eyes **three times** in a row (3 valid closures within `gapMs` = `1200 ms`) opens/closes Settings immediately upon opening the 3rd blink (Settings button click/dwell and voice `"mở cài đặt"` / `"open settings"` also still work).
- **Single-eye holds unchanged**: Left/right one-eye holds (`500 ms`) for Click and Back stay unchanged.
- **Hosted labels**: Lock button subtitle reads `"2 blinks"`, Settings button subtitle reads `"3 blinks"`, and Guide copy reads `"Lock: blink both eyes twice"`.
