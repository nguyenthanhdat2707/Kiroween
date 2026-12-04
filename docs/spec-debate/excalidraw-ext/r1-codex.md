# R1 — Live Excalidraw injection spike

[measured] Page-level synthetic events can create shapes that reach a second live collaborator.
[assumed / recommendation] Pursue a narrowly scoped extension adapter using canvas-targeted paste, but do not declare the frozen interaction supported until undo and view-coordinate tracking pass.

## Evidence and method

[measured] Evidence: [final JSON](../../experiments/excalidraw-ext/spike/results-codex.json), [run 1](../../experiments/excalidraw-ext/spike/results-codex-run1.json), [run 2](../../experiments/excalidraw-ext/spike/results-codex-run2.json), and [script](../../experiments/excalidraw-ext/spike/inject-spike.mjs).
[measured] Three completed runs on live https://excalidraw.com used separate Chromium contexts, 1280×900 viewports, and a real `#room=` session created through Live collaboration → Start session.
[measured] An earlier launch failed because Playwright expected absent headless-shell revision 1255; the coordinator approved installed Chromium 1243 via `executablePath`, without installation, and excluded that launch from the run limit.
[measured] Scene observations use native Ctrl+A/C and clipboard JSON, with Escape/V to select the scene; injection itself uses page JavaScript `dispatchEvent`.
[measured] Clipboard observations were initially racy; subsequent runs inserted delays between selection and copying. Screenshots alongside JSON are the final-run images.
[measured] The initial baseline rectangle arrived late in final-run B: counts were 1/0 initially, then converged to 13/13 by `paste-lean`. This experiment does not establish delivery latency or an acknowledgement mechanism.

## Results

All rows below are **measured**; A/B mean the effect of the named method, not total scene count.

| Method | Appears in A | Appears in B | Notes |
|---|---|---|---|
| Document-targeted synthetic paste, run 1 | No | No | Empty scene; target/focus conditions differ from later runs, so target alone is not proven causal |
| Canvas-targeted paste: rectangle, ellipse, line, freedraw | Yes, all four | Yes, all four | Explicit red/green/blue/purple stroke colours and width 3 preserved |
| Reduced-field paste | Yes, all four | Yes, all four | No supplied id, seed, version, opacity, angle, groupIds, etc. required in this fixture |
| Lean paste: common geometry/style + points only | Yes, all four | Yes, all four | No explicit line bindings or freedraw pressures/simulatePressure required |
| Synthetic R + pointer down/move/up | Yes | Yes | Rectangle at (400,600), 130×80 |
| Synthetic P + pointer down/move/up | Yes | Yes | Freedraw; 80 ms spacing retained intermediate samples |
| Synthetic Ctrl+Z after full paste | No undo | No undo | Full paste remained, including when A was foregrounded and keyCode/which supplied |
| Synthetic pointermove at (900,500) | Dispatched | Cursor visible | B screenshot shows named remote cursor near requested point |

[measured] Visual evidence: [paste A](../../experiments/excalidraw-ext/spike/paste-full-A.png), [paste B](../../experiments/excalidraw-ext/spike/paste-full-B.png), [undo A](../../experiments/excalidraw-ext/spike/undo-synthetic-A.png), [cursor B](../../experiments/excalidraw-ext/spike/cursor-B.png).
[measured] A DOM search for cursor/pointer classes returned no nodes despite the cursor being visible in the screenshot; DOM-node absence is not evidence of absent cursor transmission.
[measured] The immediate unpaced freedraw sequence in run 1 collapsed to endpoints; the final paced sequence retained all intermediate points in both exports.
[assumed] Event/frame scheduling likely explains that difference; exact scheduling behavior was not isolated.

## Payload and placement

[measured] The smallest successful payload tested per element was `type, x, y, width, height, strokeColor, strokeWidth`, plus `points` for line/freedraw, wrapped in `{type:"excalidraw/clipboard",elements:[...]}`.
[measured] This is a sufficient tested set, not an exhaustive proof that every field is necessary. The exact inputs and resulting normalized elements are in JSON.
[measured] A `DataTransfer` with `text/plain` and a bubbling, cancelable `ClipboardEvent("paste")` dispatched on `canvas.interactive` succeeded after a synthetic pointermove on that canvas.
[measured] At 100% zoom, input combined bounds (100,100)–(540,160) pasted to (480,420)–(920,480) after pointermove (700,450): the combined bounding-box centre landed on the pointer.
[measured] Moving the pointer to (800,350) moved the next batch centre there, preserving relative geometry and dimensions.
[assumed] The converter should position the pointer at the desired batch centre; absolute JSON x/y are not direct placement instructions.

## View state and undo limits

[measured] The DOM zoom label read 100%, then 110% after a Ctrl+wheel operation.
[measured] `localStorage["excalidraw-state"]` exposed `zoom.value=1, scrollX=0, scrollY=0`, but remained unchanged after zoom and attempted middle-button pan with two-second waits.
[measured] Therefore this storage snapshot was stale for zoom in a live room; pan displacement was not independently exported or quantified.
[measured] `window.h` was absent. No private React internals were used.
[assumed] Reliable current scroll coordinates remain unresolved; avoid shipping a transform based only on persisted state.
[measured] Neither tested synthetic undo variant removed the paste. The experiment's intervening selection/copy operations are a confound for undo semantics.
[assumed] The cause of failed undo remains unknown; it does not prove every synthetic undo route impossible. “Undo only our paste” is unproven, especially with concurrent collaborator edits.

## Direction, rejected approaches, risks

[assumed / recommendation] Prefer committed-shape paste plus a synthetic cursor stream: it preserves explicit geometry/style and avoids feeding each pencil point through Excalidraw's pointer scheduling.
[assumed / recommendation] Keep tool selection, drafts, two-point interaction, and feedback in the existing frozen interaction model; the adapter should receive committed operations.
[assumed / recommendation] Reject pointer replay as the primary shape converter: measured sampling differences and dependence on active tool/style add avoidable state coupling.
[assumed / recommendation] Reject production dependence on `window.h`, stale localStorage view transforms, and an unconditional synthetic Ctrl+Z promise on current evidence.
[read-in-source] The brief forbids a new backend/AWS and raises whether voice-derived shapes synced remotely violate the no-audio-derived-network-data constraint; this experiment used only hard-coded geometry, no camera/mic/voice data.
[assumed] Actual extension isolated-world behavior, CSP, camera/offscreen MediaPipe operation, focus interactions with an overlay, reconnects, and upstream UI changes still need testing; page.evaluate is not an installed MV3 extension.
[assumed] Fill, stroke erasure, correction history, and concurrent undo need explicit mappings before claiming full frozen-interaction compatibility.

## Minimal PoC scope

[assumed / proposal] Build an opt-in MV3 adapter on excalidraw.com with fixed synthetic fixtures first: the four tested shape types, explicit colour/width, and cursor updates; keep the frozen layout and gestures unchanged.
[assumed / proposal] Require two-browser checks for geometry at multiple zoom/pan states, an undo that removes only the intended local operation, and collaboration reconnect behavior before connecting real input.
[assumed / proposal] Then connect head/eye input while keeping voice disconnected until the owner resolves the audio-derived-data interpretation; do not silently weaken the privacy rule.
[assumed / proposal] Treat fill/erasers and correction history as unsupported acceptance gaps, not omitted product requirements; this is an injection PoC, not a completed replacement app.
[measured] No app files, dependencies, credentials, or Git history were changed; no implementation gate was run for this documentation-only empirical spike.
