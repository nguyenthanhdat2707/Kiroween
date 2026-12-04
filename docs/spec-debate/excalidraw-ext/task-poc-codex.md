Task POC-codex: build the Excalidraw live-collab proof of concept.

Read docs/spec-debate/excalidraw-ext/DECISION-poc.md (the design; follow it) and the brief 00-brief.md. You already
know the spike results.

## Deliverables

1. **App adapter (apps/web/src, small, opt-in).** Excalidraw mode is enabled only by URL query
   `?host=excalidraw` (default behaviour of the app must not change at all). In that mode:
   - transparent page/canvas background so Excalidraw shows through (UI rows stay visible);
   - at the commit point (app.ts ~1005 compares drawing operations around `session.dispatch`) emit committed
     operations, Undo and Redo through a small typed port, e.g. `apps/web/src/host/excalidrawPort.ts`, using
     `window.parent.postMessage` with a fixed message schema and version; committed shapes are not kept on the
     app canvas (previews, cursor, hold bars still render);
   - map canvas-local points to viewport client px (iframe is full viewport at 0,0);
   - post the cursor position (throttled ~33 ms) so the content script can stream pointermove;
   - voice is off by default in this mode behind a named flag (e.g. `&voice=1`), see the privacy note;
   - unsupported tools in this mode (Fill, erasers, Edit, stamps, Curve) either do nothing or show the app's existing
     status text; do not add buttons.
   No `any`, strict TS, no new runtime dependency.
2. **Extension** at `docs/experiments/excalidraw-ext/poc/extension/` (MV3): manifest with host
   `https://excalidraw.com/*`, `extension_pages` CSP with `'wasm-unsafe-eval'`, `web_accessible_resources` scoped to
   excalidraw.com; content script that auto-injects the iframe (`allow="camera; microphone"`, full viewport,
   transparent, `pointer-events:none`, high z-index), validates `event.origin`/`event.source` of messages, converts
   `DrawOperation` → Excalidraw elements (line, ellipse from centre+radius, rectangle incl. assisted vertices if
   cheap, freedraw), applies zoom scaling, pastes, streams pointermove, performs Undo/Redo, and optionally
   auto-starts a live session when the URL has no `#room=` (flag in the content script). A build script
   (`npm`-free shell or node script in that folder) copies the `apps/web` vite build (base `./`) into the extension.
   If the app cannot run as an extension page, measure why and switch to the fallback in DECISION-poc.md.
3. **Automated check** `docs/experiments/excalidraw-ext/poc/check-poc.mjs` (Playwright, Chromium executablePath
   ~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome, `launchPersistentContext` + `--load-extension`,
   fake media flags; the repo's fake camera/face fixture if one exists under apps/web/e2e or tools/harness, else a
   test hook in the adapter is NOT allowed — drive input by posting the same messages the app would post, and state
   that clearly). Two collaborator contexts in one `#room=`. Pass criteria, each recorded in
   `docs/experiments/excalidraw-ext/poc/results-poc.json` with screenshots:
   a. zero clicks: opening excalidraw.com injects the iframe and the app starts (camera live);
   b. a line, a circle, a rectangle and a pencil stroke committed via the app path appear in A and B with the right
      colour and width;
   c. Undo removes only the last committed shape in A and B;
   d. B sees A's cursor;
   e. `elementFromPoint` at the paste point is the Excalidraw canvas while the iframe is mounted;
   f. default app (without `?host=excalidraw`) is unchanged: run `npm run typecheck` and
      `npx vitest run` for any existing test file that covers files you touched.
4. `docs/experiments/excalidraw-ext/poc/README.md` (≤ 60 lines, English): how a helper installs it once, what works,
   measured results, known gaps, the open privacy decision.

## Rules

- You may edit only: new files under `apps/web/src/host/`, the minimal hook lines in `apps/web/src/app.ts` /
  `main.ts` / style needed for the mode, and `docs/experiments/excalidraw-ext/poc/`. Do not edit tests under
  `apps/web/e2e/` or `packages/*/test/`. Do not change gestures, button layout or default behaviour.
- No git commit/push. No credential paths, no printing env vars. No network call carrying audio-derived data.
- Time box ~45 minutes. Run the PoC check at most 3 times; if blocked, stop and write what blocked you in the README
  and results JSON. A partially passing PoC with honest results is acceptable; do not fake passes.
- Finish with worker_done listing pass/fail per criterion a–f and the files changed.
