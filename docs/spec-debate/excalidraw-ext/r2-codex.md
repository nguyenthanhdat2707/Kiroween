# R2 — Undo and view mapping resolved; hands-free startup remains a release gate

[measured] Document-targeted synthetic Ctrl+Z works without intervening selection/copy; paste placement also works after zoom and pan without reading scroll coordinates.
[assumed / decision] Prefer committed-shape paste. The new hands-free constraint rules out a daily side-panel-toolbar-click prerequisite; packaging is not yet proven end-to-end.

## Evidence and measured results

[measured] Artifacts: [JSON](../../experiments/excalidraw-ext/spike/results-codex-r2.json), [browser script](../../experiments/excalidraw-ext/spike/inject-spike-r2.mjs), [pixel checker](../../experiments/excalidraw-ext/spike/measure-pixels-r2.py); three live runs, two isolated contexts, installed Chromium 1243.
[measured] Run 1 completed undo tests then timed out on absent `.reset-zoom-button`; run 2 used the actual percentage button; run 3 additionally used synthetic collaboration-start clicks. Prior JSONs are retained with `run1-r2` and `run2-r2` suffixes.
[measured] An early pixel-analysis invocation ran before JSON existed; after coordinator-approved recovery, it was rerun after browser completion. Final run had no page errors.

| Test [measured] | A | B | Result |
|---|---|---|---|
| Paste, then document `keydown` Ctrl+Z | Paste removed; baseline remains | Same | First candidate succeeded; stopped candidate ladder as requested |
| A paste, B adds shape, A Ctrl+Z | A paste removed; B shape remains | Same | Local undo preserved the later independent remote addition |
| 110% zoom, pan, scaled paste | Centred, intended size | Same scene geometry received | View mapping works without stored scroll values |
| JS `.click()` on Live collaboration → Start session | Room URL created | Room joined and shapes synchronized | Both click events recorded `isTrusted:false` |

[measured] Undo event was exactly `new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true,bubbles:true})` dispatched on `document`; active element was the Excalidraw container DIV.
[measured] No Ctrl+A/C was issued between fresh paste and undo, including the concurrent test; screenshots confirmed pasted shapes before undo. Counts/scene exports were read afterward.
[measured] Window/focused-element/canvas candidates, Undo-button click, and Delete fallback were not attempted because the first candidate worked in both contexts.
[assumed] R1's failure is consistent with its intrusive selection/copy observation path; this does not isolate which intervening action caused failure. Do not use selection/copy as a production acknowledgement mechanism.
[assumed] Undo of concurrent edits to the SAME element, redo, long histories, and two-step raw-stroke correction remain untested; success here covers independent remote additions only.
[measured] [Before concurrent undo](../../experiments/excalidraw-ext/spike/concurrent-before-A-r2.png) and [after](../../experiments/excalidraw-ext/spike/concurrent-after-A-r2.png) show the local red shape disappearing while baseline green and remote blue survive.

## Zoom/pan: agree with the principle, correct the selector

[measured] Current zoom markup is `button[data-testid="zoom-menu-trigger"]`, class `zoom-menu-trigger`, aria-label `Zoom: 110%`; `.reset-zoom-button` is absent.
[measured] Green fixture pixel bounds shifted from [216,576,283,643] to [316,626,383,693], independently verifying the 100×50 px pan.
[measured] With DOM zoom 1.1, input rectangle width/height `100/1.1`, strokeWidth `2/1.1`, and synthetic pointermove (700,500), magenta pixel bounds were [649,449,750,550]: 102×102 outer pixels, centre (699.5,499.5).
[measured] The outer bounds include the 2 px stroke; geometric width/height are approximately 100 screen px. A/B exports agree on width/height 90.90909 scene units. See [screenshot](../../experiments/excalidraw-ext/spike/zoom-paste-A-r2.png).
[assumed] Agree with agy: translate by pointer placement and scale relative geometry by zoom; let Excalidraw resolve scroll. Scale relative offsets/points AND stroke width when preserving screen-space appearance.
[assumed] Reject silently defaulting zoom to 1 when the label is hidden/missing: suspend commits with accessible feedback, or recover the label through a validated route. Integer rounding can create scale error; this single 110% case does not validate every zoom or rotated geometry.

## Rebuttal: packaging, drawing, widths, privacy

[read-in-source] Chrome documents side panels as extension pages with Chrome APIs, but programmatic opening requires user interaction: [sidePanel documentation](https://developer.chrome.com/docs/extensions/reference/api/sidePanel).
[assumed] Agree that extension-origin media avoids the content-script loader/world problem described by agy; disagree that sidePanel is an acceptable daily bootstrap without demonstrating hands-free opening. A synthetic DOM click is not browser user activation.
[read-in-source] Offscreen documents cannot focus, support only the runtime extension API, and USER_MEDIA has no specified automatic lifetime timeout: [offscreen documentation](https://developer.chrome.com/docs/extensions/reference/api/offscreen).
[assumed / proposal, revised] For the owner’s current-app-level PoC, prefer the existing visible app as controller plus an extension bridge first; it reuses working calibration, camera, eye, voice, tools and feedback. Evaluate extension iframe capture next; offscreen remains an alternative requiring hidden-frame and permission tests.
[assumed] Keep the controller in a visible side-by-side window, not an inactive tab; bootstrap both windows automatically after the approved helper setup. Keep sidePanel optional, never a daily toolbar-click prerequisite.
[measured] R1 established both paste and native pointer drawing; paste preserved supplied geometry/style, while unpaced native freedraw lost intermediate samples.
[assumed] Agree with paste as the primary commit path and native pointermove for presence; use native pointer drawing only as an explicitly tested fallback.
[read-in-source] `apps/web/src/draw/model/state.ts:26` defines four CSS-pixel widths: 3, 8, 16, 32.
[measured] Pasted strokeWidth 3 (R1) and fractional 1.81818 (R2) survived export, so paste is not restricted to native toolbar presets.
[assumed] Reject agy's `3→1, 8→2, 16/32→4`: it collapses distinct frozen widths. Prefer `widthPx/zoom`, then validate all four visually, particularly freedraw's stroke rendering; 16/32 were not measured here.
[read-in-source] `.kiro/steering/privacy.md` forbids audio-derived network data and analytics; `00-brief.md` requires owner resolution for voice-derived collaborative geometry.
[assumed] The owner permits an indirect voice route if extension capture fails: local recognition in the existing app is that route, with only committed operations bridged. This does not itself settle the separate audio-derived-output network rule; optional voice remains off until that wording is resolved.
[assumed] Agy's reported host analytics also needs scope review; the extension cannot promise the host has no analytics merely because its own code has none.

## Hands-free audit
[owner-confirmed] One-time helper installation and permission setup are acceptable; the PoC target is existing-app-level head pointer, eye click, optional voice, line/circle/rectangle/pencil, colours, undo and visible collaboration, without polish.

Statuses below describe the proposed daily path; “assumed” means not demonstrated by an installed extension. Each current hand-dependent step has a proposed removal or an explicit remaining blocker.

| Session step | Status/evidence | Removal of hand dependency / remaining check |
|---|---|---|
| Install, camera/mic grants, startup configuration | One-time helper [owner-confirmed] | Persist grants for extension origin; verify restart; no repeated permission prompts |
| Power/login/open browser | Needs hands unless automated [assumed] | Helper-configured OS/browser autostart or existing assistive access; an extension cannot solve pre-browser login itself |
| Open Excalidraw and begin tracking | Hands-free proposed [assumed] | Auto-open controller + Excalidraw with paired content-script bridge; iframe/offscreen alternatives below; test startup lifecycle |
| Extension UI / calibration | Hands-free proposed [assumed] | Reuse the app’s frozen controls/calibration; auto-start accessible controller flow, no mandatory sidePanel.open |
| Create live room | Hands-free primitive measured | Synthetic welcome-screen Live collaboration and Start session clicks succeeded; wire through existing overlay interaction |
| Join a room | Hands-free proposed [assumed] | Restore a saved URL or accept it through a tested accessible invitation flow; browser navigation in this spike used Playwright |
| Share room URL with collaborator | Needs hands for ordinary copy/chat [assumed] | Render URL/QR for collaborator to retrieve, or integrate an explicitly authorized accessible existing messaging route; remote delivery is unproven |
| Excalidraw dialogs and tool controls | Hands-free proposed [assumed] | Head/eye DOM activation and focus management; test each required dialog, not just Start session |
| Zoom/pan and recalibration | Hands-free proposed [assumed] | Head/eye controls must invoke validated synthetic zoom/pan and existing recentre/calibration paths; this spike used native automated wheel/pan |
| Commit shape, remote cursor, undo | Hands-free primitives measured | Connect local head/eye state to tested paste/pointermove/Ctrl+Z; actual camera-to-collaborator integration still pending |
| Stop camera/mic | Needs hands by frozen exception [read-in-source] | Preserve owner-mandated mouse-only Stop; do not silently enable eye Stop |

### Capture/controller routes under the hands-free audit
| Route | Evidence and decision |
|---|---|
| (a) Visible extension iframe, `allow="camera; microphone"` | [measured] Real MV3 content script injected it over live Excalidraw; extension origin, secure context and both policy checks true; fake audio/video tracks live, 241 video callbacks during the initial observation and 75 after reload. No click was needed to inject/start. |
| (a) Permission persistence and Wasm | [measured] Same-profile restart WITHOUT fake permission UI returned camera/mic `prompt` and `NotAllowedError`; fake approval did not create durable grants. [assumed] Real helper-granted persistence remains unproven, not disproven; Wasm/MediaPipe was not run. Visible rVFC progress does not guarantee zero throttling or inference throughput. |
| (b) Offscreen `USER_MEDIA` | [read-in-source] Hidden extension-origin DOM, no focus, runtime messaging only. [assumed] Can bootstrap without side-panel activation; requires persistent grants and a measured capture/inference loop. Reuse camera code if its rVFC loop works; do not rewrite it pre-emptively. Not measured here. |
| (c) Existing app controller + extension on both origins | [assumed / preferred first PoC] Keep app visible, reuse its full input/state pipeline, add a committed-operation/undo/pointer adapter and route locally over runtime messaging to the selected Excalidraw tab. No audio, frames or transcripts need cross the bridge; existing app origin retains media ownership. Not implemented/measured here. |

[read-in-source] `app.ts:1005` already compares drawing operations around `session.dispatch`; `AppDeps`/`App` currently expose no commit callback. [assumed] Add an explicit adapter there, not canvas scraping; validate sender origin/tab, bind one controller/room, deduplicate operations, translate coordinates, and handle undo/correction transitions rather than blindly replaying whole scene snapshots.
[measured] Iframe artifacts: [results](../../experiments/excalidraw-ext/spike/results-iframe-codex-r2.json), [probe](../../experiments/excalidraw-ext/spike/iframe-spike-r2.mjs), [capture screenshot](../../experiments/excalidraw-ext/spike/iframe-fake-grant-r2.png); fake hardware/permission flags are recorded explicitly. No real camera/mic, recognition, or durable human grant was tested.
[assumed / acceptance] Demonstrate the stated basic tools, colour, undo and collaborator visibility through the reused head/eye pipeline first; optional voice may use the local controller. Do not rewrite the input engine or change frozen gestures/layout for this PoC. Room delivery, permission restart and hands-free recovery remain explicit gaps, not grounds to demand polish.
