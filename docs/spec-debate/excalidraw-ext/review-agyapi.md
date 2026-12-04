# Review — Excalidraw Live-Collab PoC (REVIEW-agyapi)

Scope: read-only review of `content.js`, `manifest.json`, `worker.js`, `apps/web/src/core/excalidrawPort.ts` (and `app.ts` hooks).

## Findings (ordered by severity)

### 1. [block] Paste-gate failure desynchronizes Ghostbrush & Excalidraw undo
- **Location:** `docs/experiments/excalidraw-ext/poc/extension/content.js:73-78`; `apps/web/src/core/excalidrawPort.ts:120-129`; `apps/web/src/app.ts:302-305,1057`
- **Evidence:** `content.js:74` (`[read-in-source]`): `"if (document.elementFromPoint(center.x, center.y) !== canvas()) throw new Error('Paste point is covered by an Excalidraw control/dialog; shape was not sent.');"`. `four-shapes-A.png` (`[measured]`) shows Excalidraw's left property sidebar open over the canvas after paste, and `results-poc.json:14,163` (`[measured]`) hit this error under `.ShareDialog`; `app.ts:304` only calls `say(text, 'warn')`.
- **Trigger:** Commit any shape whose centre lands over Excalidraw's post-paste property sidebar, toolbar, zoom pill, or a modal.
- **Consequence:** Excalidraw drops the shape while `session` appends it; the next `Undo` removes the un-pasted local op and emits `kind: 'undo'` (`excalidrawPort.ts:122`), deleting an *earlier* pasted shape in Excalidraw.
- **Fix:** Track sent `sequence` in `excalidrawPort.ts`; on `status(ok:false, sequence)`, omit that un-pasted op from `undo` emission (or roll it back locally) and warn on covered areas.

### 2. [block] Shape-Assist `Ellipse` and `Triangle` commits are dropped and desync undo
- **Location:** `apps/web/src/core/excalidrawPort.ts:9,126`; `docs/experiments/excalidraw-ext/poc/extension/content.js:26,41-50`
- **Evidence:** `excalidrawPort.ts:9` (`[read-in-source]`): `"const SUPPORTED: ReadonlySet<DrawTool> = new Set(['Line', 'Circle', 'Rect', 'Square', 'Free']);"`; `excalidrawPort.ts:126`: `"if (!SUPPORTED.has(op.tool)) { status('This tool is not supported in Excalidraw mode.'); continue; }"`; `assist.ts:204,218-220` commits `'Triangle'` (`vertices`) and `'Ellipse'` (`a`=centre, `b`=`{cx+rx,cy+ry}`).
- **Trigger:** Draw an oval or triangle with supported Pencil (`Free`) while default `Auto-correct shapes = ON` (`screens.ts:1061`).
- **Consequence:** `excalidrawPort.ts:126` drops the shape from Excalidraw while `session` retains it; later `Undo` deletes the wrong Excalidraw element.
- **Fix:** Add `'Ellipse'` and `'Triangle'` to `SUPPORTED` (`excalidrawPort.ts:9`) and `validOperation` (`content.js:26`); in `content.js:41-44`, handle `Ellipse` with `rx = Math.abs(op.b.x - op.a.x)`, `ry = Math.abs(op.b.y - op.a.y)` (`Triangle` uses `op.vertices` at `content.js:38`).

### 3. [block] Camera/mic grant does not persist across real restart inside embedded iframe
- **Location:** `docs/experiments/excalidraw-ext/poc/extension/worker.js:1-2`; `docs/experiments/excalidraw-ext/poc/extension/content.js:11-13`
- **Evidence:** `worker.js:2` (`[read-in-source]`): `"chrome.runtime.onInstalled.addListener(() => {});"`; `content.js:13`: `pointer-events:none` on `#vj-excalidraw-overlay`. `r2-codex.md:74` / `results-iframe-codex-r2.json:92-100` (`[measured]`): restarting without `--use-fake-ui-for-media-stream` returns `camera: "prompt"` and `NotAllowedError`.
- **Trigger:** Restart Chrome normally without Playwright fake-UI flags and open `https://excalidraw.com`.
- **Consequence:** Camera fails inside the `pointer-events:none` iframe; a hands-free user cannot answer any prompt or recover.
- **Fix:** Open a setup tab on `onInstalled` in `worker.js` and verify persistent grants on real restart, or move capture to `chrome.offscreen` `USER_MEDIA` (`DECISION-poc.md:16-19`, `r2-agy.md:38`).

### 4. [concern] `line` / `freedraw` `points` use bbox `(minX, minY)` instead of `vertices[0]`
- **Location:** `docs/experiments/excalidraw-ext/poc/extension/content.js:38-40,51-58`
- **Evidence:** `[read-in-source]` `content.js:52,58` sets `x = minX; y = minY;`, `element.x = 0, element.y = 0`, and `points: vertices.map(p => [(p.x - x) / zoom, (p.y - y) / zoom])`.
- **Problem:** For any right-to-left/bottom-to-top `Line`, up/left `Free` stroke, `Triangle`, or rotated assisted `Rect`/`Square` (`assist.ts:191-196`), `points[0]` is non-zero, violating Excalidraw's `points[0] === [0, 0]` origin invariant (`[assumed]`; untested by down-right fixtures in `check-poc.mjs`).
- **Fix:** Offset `points` from `p0 = vertices[0]`: `[(p.x - p0.x) / zoom, (p.y - p0.y) / zoom]` while keeping bbox `center` for pointer placement.

### 5. [concern] Hardcoded `ctrlKey: true` breaks Undo/Redo on macOS and unfocused states
- **Location:** `docs/experiments/excalidraw-ext/poc/extension/content.js:64-66`
- **Evidence:** `[read-in-source]` `content.js:65-66` dispatches `KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, shiftKey: data.kind === 'redo', bubbles: true })`. `r2-agy.md:9-10` notes macOS uses `metaKey` (`keys.ts:44`) and `redo` was untested (`r2-codex.md:23`).
- **Fix:** Click `button[data-testid="button-undo"]` / `[data-testid="button-redo"]` (`DECISION-poc.md:30`), falling back to platform `metaKey`/`ctrlKey` only if absent.

### 6. [concern] `hostEventAllowed` misses voice & `command` `PLACE` bypasses; `&voice=1` URLs 404
- **Location:** `apps/web/src/core/excalidrawPort.ts:77-83` (`apps/web/src/audio/mic.ts:10`, `asrVosk.ts:23-25`)
- **Evidence:** `[read-in-source]` Line 77 checks `e.value.targetId` instead of `hitTest(e.latchedPosition, mode.layout)` used by `session.ts:631`; lines 78-83 check `'tool' in intent` (missing `intent.shape` in `voiceIntent.ts:14-20`) and allow `'erase-shape'`, `'erase-pen'`, and `'place'` on blocked buttons. Root-relative `/worklets/` & `/vendor/vosk/` resolve outside `/app/` in extension pages.
- **Fix:** Resolve `PLACE` via `hitTest` in `hostEventAllowed`; reject `erase-shape`, `erase-pen`, and non-basic `intent.shape` (`triangle`/`curve`/stamps); resolve worklet/Vosk paths against `document.baseURI`.

### 7. [concern] Weak message schema type guards & `AUTO_START_ROOM` / `Stop` hands-free gaps
- **Location:** `docs/experiments/excalidraw-ext/poc/extension/content.js:13,23,27,84,86,98-117`
- **Evidence:** `[read-in-source]` `line 27` lacks `typeof op.colour === 'string'` (so `["#112233"]` passes `RegExp.test`); `lines 23,86` skip `typeof ... === 'object'`; `lines 101-116` re-click `share` every 500 ms until `#room=` and exit silently at `attempts > 40` if `.ShareDialog` fails to close; `line 13` `pointer-events:none` blocks mouse-only `Stop` (`INTERACTION-FROZEN.md:25`; documented gap in `DECISION-poc.md:39`).
- **Fix:** Require `typeof op.colour === 'string'`, object checks on `d`/`point`, and `frame.contentWindow !== null`; latch `shareClicked` and emit `status(false, ...)` on dialog-close timeout.

### 8. [nit] Spread over large `Free` arrays risks stack pressure
- **Location:** `docs/experiments/excalidraw-ext/poc/extension/content.js:52-53`
- **Evidence:** `[read-in-source]` `Math.min(...vertices.map(...))` spreads up to 20,000 points; replace with a single `for` loop.

## Checklist Status
- **Geometry (`[read-in-source]` / `[measured]`):** `Circle` (`2r` at `a`), `Rect` (any drag via `min/abs`), `Square`, `1/zoom`, `freedraw 0.5x`, and pointer-centred paste match `DECISION-poc.md` (`results-poc.json:97-547`); `points[0]` (#4) and Assist `Ellipse`/`Triangle` (#2) fail.
- **Security (`[read-in-source]`):** `content.js:84` + `app.ts:302` validate exact `origin` and `source`, no `eval`/`innerHTML` from messages, `manifest.json:8-9` scopes `web_accessible_resources` to `excalidraw.com` and CSP keeps `'self' 'wasm-unsafe-eval'`; type guards need tightening (#7).
- **Paste gate (`[measured]` / `[read-in-source]`):** `pointer-events:none` excludes iframe (`results-poc.json:14`) and `focus()` targets `.excalidraw-container`, but Excalidraw's post-paste sidebar can block subsequent centres and desync undo (#1).
- **Hands-free (`[measured]` / `[read-in-source]`):** Auto-inject + auto-start + `AUTO_START_ROOM` pass fake-UI Playwright startup (`results-poc.json:5-11`), but restart grant persistence (#3), dialog/polling edge cases (#7), and mouse-only `Stop` remain open.
- **Privacy (`[read-in-source]`):** `excalidrawPort.ts:54-65` allowlists geometry/cursor/undo/redo only; `ENABLE_VOICE = false` keeps mic/Vosk off (`results-poc.json:9`); `&voice=1` peer-sync remains an open owner decision (`DECISION-poc.md:42`).
