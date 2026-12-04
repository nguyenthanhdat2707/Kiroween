Task R3-native: design the extension "native mode" (drive excalidraw.com's own UI hands-free).

Context: docs/spec-debate/excalidraw-ext/DECISION-poc.md, poc/README.md, poc/extension/content.js (current PoC,
which overlays our app's own button rows and pastes committed shapes). The owner, after using it, says the UI is not
good and wants Excalidraw's own components. Proposal: the overlay shows only our head cursor + eye-hold bar; an eye
click clicks the real Excalidraw element under the cursor; drawing uses Excalidraw's native tools with the frozen
rhythm "pick tool → click = pointerdown → move head = pointermove → click = pointerup"; left eye = Excalidraw Undo;
calibration/eye check still use our app screens during setup only. Our app's own default mode stays unchanged.

Produce a concrete design, reading the live https://excalidraw.com bundle / DOM (curl or a Playwright probe in
docs/experiments/excalidraw-ext/spike/ is allowed; at most 2 probe runs):
1. Stable selectors for every control a user needs: tool buttons (data-testid?), stroke colour swatches, background,
   stroke width, undo/redo, zoom, Share → Start session, main menu, properties panel open/close. Note which only
   exist after a tool is picked.
2. Event recipe per action (synthetic click vs pointerdown/up; which target; pacing for pointermove so freedraw keeps
   samples — R1 measured 80 ms spacing kept samples, unpaced collapsed).
3. Magnet/dwell on Excalidraw controls: control sizes in px, how the content script sends their rects to the app
   iframe so the existing magnet + dock zoom can target them; Fitts risk with ~36 px targets.
4. What breaks or is lost versus the current PoC (auto-correct, confinement, stamps, voice commands mapping to
   aria-labels), and which frozen gestures map 1:1.
5. Minimal implementation plan (files, message schema changes) and Playwright acceptance checks.
Write docs/spec-debate/excalidraw-ext/r3-native.md (≤ 80 lines, English, evidence tags). Do not edit app or
extension code. No commit, no credential paths, no printing env vars. ~15 minutes. worker_done.
