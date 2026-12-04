# Brief — Vocal Joystick inside Excalidraw live collaboration

Owner request (2026-12-02): find a way to use this project (head pointer + eye click + optional voice commands,
see `docs/INTERACTION-FROZEN.md`) directly inside an Excalidraw **live collaboration** room on excalidraw.com,
e.g. as a browser extension. Debate the direction, then build a proof of concept (PoC).

## Facts already checked by the coordinator (re-verify if your conclusion depends on them)

1. excalidraw.com production exposes no scene API. `window.h` is only set when `isTestEnv() || isDevEnv()`
   (`packages/excalidraw/components/App.tsx`, `createTestHook`).
2. Excalidraw parses paste events whose text is JSON `{ "type": "excalidraw/clipboard", "elements": [...] }`
   (`packages/excalidraw/clipboard.ts`, `parseClipboard`, `clipboardContainsElements`). Excalidraw itself builds
   synthetic paste events with `new ClipboardEvent("paste", { clipboardData: new DataTransfer() })`
   (`createPasteEvent`). Not yet tested on the live site.
3. Our committed shape type is `DrawOperation` in `apps/web/src/model/index.ts:114` (`tool`, `a`, `b`, `points`,
   `vertices`, `control`, fill `spans`). Packages `@vj/dsp`, `@vj/vision`, `@vj/fusion` are pure TS with no DOM.
4. The npm `@excalidraw/excalidraw` component has a full API but no collaboration server; collab needs
   `excalidraw-room` (a backend), which the project forbids.

## Coordinator's initial proposal (challenge it)

- Chrome MV3 extension over excalidraw.com: a Shadow-DOM overlay draws the head cursor, eye-hold bar, tool rows
  and two-point previews (frozen interaction unchanged). Excalidraw only receives committed shapes.
- Commit = convert `DrawOperation` to Excalidraw element JSON, move a synthetic pointer to the shape centre,
  dispatch a synthetic paste. Synthetic `pointermove` stream so collaborators see the cursor live. Undo = Ctrl+Z.
- Camera/mic/MediaPipe either in the content script (CSP of excalidraw.com unknown) or in an offscreen document
  (`chrome.offscreen`, reason `USER_MEDIA`) with messages carrying cursor coordinates.
- Known gaps: zoom ≠ 100 % changes scene units; raster fill has no Excalidraw equivalent; erasers.

## Constraints (hard)

- **Hands-free (owner 2026-12-02, highest priority):** the user cannot use their hands. Any step of daily use that
  needs a mouse, keyboard or touch is rejected. This includes: opening the extension UI (e.g. `chrome.sidePanel.open()`
  needs a user gesture; clicking the toolbar icon is a hand action), answering permission prompts every session,
  starting/joining an Excalidraw live session, copying/sharing the room link, Excalidraw's own toolbar and dialogs,
  zoom/pan, and recalibration. These must be reachable by head + eye (and optional voice) through our overlay, or
  happen automatically. Assumption to confirm with the owner: a ONE-TIME setup by a helper (install the extension,
  grant camera/mic once, persisted) is acceptable; the frozen "Stop = mouse only" row stays as is.

- `docs/INTERACTION-FROZEN.md` is final: no gesture or layout changes.
- No backend, no AWS. No network call carrying audio-derived data (`.kiro/steering/privacy.md`). Open question for
  the owner: do shapes drawn via voice commands, synced through Excalidraw's encrypted WebSocket, count?
- Do not read credential paths (`~/.ssh`, `~/.aws`, `~/.kiro`, `~/.claude*`, `~/.codex`, `~/.gemini`, `~/.config`,
  `.env*`) or print environment variables. No `git commit`/`push`.
- Hackathon deadline 2026-12-05 05:00 (UTC+7). This extension is not part of the submission unless the owner says so.
