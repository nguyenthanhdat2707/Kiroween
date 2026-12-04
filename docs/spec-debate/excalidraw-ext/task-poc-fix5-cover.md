Task POC-fix5: "cover" UI — our own big controls on white panels over Excalidraw's chrome.

Owner feedback 2026-12-04 after using fix4 (screenshot: our rings on Excalidraw's 36 px toolbar, too small, UX not good):
- Our buttons may be BIGGER than Excalidraw's. Cover Excalidraw's UI with opaque white panels (Excalidraw island
  look) and put OUR buttons on them. A fully custom UI/UX is fine.
- No click may ever run an Excalidraw function, except Excalidraw's Share / Live collaboration (keep it usable,
  including its dialog: Start session, copy link, close).
- Keep the white drawing area as unobstructed as possible: the goal is to see what other people draw.
- In the owner's screenshot an Excalidraw diamond appeared while our Circle slot was highlighted. Check whether
  fix4's capture-phase interception let a click through to Excalidraw's diamond/ellipse tool or whether it is the
  assisted shape; report the cause.

Same allowed paths and rules as task-poc-fix3-eye-voice.md (hosted-mode-only; default app unchanged; keep eyes and
voice working; no tests/harness/deps/commit/credentials).

Do:
1. content.js: inject white cover panels (pointer-events:auto so a helper's mouse also cannot reach Excalidraw
   controls) over: top toolbar + lock + library/sidebar/Excalidraw+ promo, main-menu button, bottom-left
   zoom/undo/redo, bottom-right help/shield, and the conditional properties panel (re-cover when it mounts). Leave a
   hole only for the Share / collab button and for `.ShareDialog` / modal dialogs while open. Re-measure with
   ResizeObserver/MutationObserver (collab toolbar shift, viewport resize).
2. App hosted layout (replaces the fix4 slot mapping; remove dead slot code if it is only used there): our controls
   on those panels, using the app's normal default control sizes (not 36 px), compact along the top edge and a short
   left column (colours + widths), system group (Căn giữa, Khoá, Nghỉ, Hướng dẫn, Cài đặt, Stop) in the top bar.
   Guide panel and camera preview: smaller, at an edge, never over the canvas centre; status line one row at the
   bottom edge. Report the % of viewport left as free canvas at 1280×900 and 1920×1080 (target ≥ 75 %).
3. Our eye click / dwell on the Share button or inside the Share dialog performs a native `.click()` on that
   Excalidraw element (only exception). Everything else = our function only.
4. Paste gate: shape centres must avoid all cover panels (reuse fix4 nudge).
5. Playwright (extend check-poc.mjs, ≤ 2 attempts): screenshots at both sizes; assert every Excalidraw control except
   Share is covered (elementFromPoint at its centre is our cover); a mouse click on a covered Excalidraw tool does not
   change Excalidraw's active tool; Share → Start session still works by our click path; a–f still pass.
6. Rebuild extension, update README with screenshots. Time box ~50 minutes. worker_done with pass/fail per item,
   free-canvas %, the diamond cause, and reasons for anything not done.
