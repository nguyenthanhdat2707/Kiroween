Task POC-fix4: make our UI and Excalidraw's UI fit together ("skin" mode), per r4-skin.md.

Owner 2026-12-04: in Excalidraw mode our own two button rows must go away; our controls sit exactly on top of
Excalidraw's own buttons (the Excalidraw function is never triggered; our function runs), so the page looks like
one clean Excalidraw UI. Gestures stay frozen. Read docs/spec-debate/excalidraw-ext/r4-skin.md (measured slots,
mapping table, data flow) and DECISION-poc.md. Same allowed paths and rules as task-poc-fix3-eye-voice.md
(hosted-mode-only changes; default app unchanged; no tests/harness/deps/commit/credentials). Keep eyes + voice working.

Do:
1. content.js: observe Excalidraw slot rects (ResizeObserver + MutationObserver, re-measure on collab toolbar shift,
   resize, zoom of the browser) and post `{kind:'slots', revision, viewport, slots:[{id, rect}]}` to the app; inject
   the two small `.Island` groups from r4-skin.md (colours + widths island at the properties-panel position; system
   group for Căn giữa / Khoá / Nghỉ / Hướng dẫn / Cài đặt / Stop) using Excalidraw class names and CSS variables,
   visual only (pointer-events none), and report their rects as slots too.
2. App, hosted mode: build the layout from the slots (each control's visual rect = its slot); hide our own rows and
   our canvas frame; draw only cursor, hold bar, dwell ring, notices, previews and a `--color-primary` ring on the
   hovered / armed control. Fallback when a slot is missing: keep that control in the system island.
3. Hit areas (coordinator override of r4-skin's pull 14 / lock 4 / exit 3): hit rect = slot rect grown by up to
   half the gap to each neighbour (never overlapping a neighbour's hit rect; for Undo/Redo with a 0 px seam split at
   the seam); magnet acts on these hit rects with the existing frozen constants clamped so the lock zone never
   crosses into a neighbour's hit rect. Disable magnet pull while the pen is down. Put the numbers in one constant
   block with a comment "tune from owner use".
4. Paste gate: committed-shape centres must not fall on any slot or island rect; if they do, nudge the pointer to
   the nearest free canvas point inside the shape bbox, else refuse with the existing warning path.
5. Playwright check (extend check-poc.mjs, ≤ 2 attempts): slots received at 1280×900 and 1920×1080 and after
   entering a #room= (toolbar shift); every control's hit rect is inside the viewport and non-overlapping; a
   screenshot showing no app rows, only Excalidraw UI + islands; a-f still pass.
6. Rebuild the extension, update README with screenshots and what the owner should try.
Time box ~50 minutes. worker_done with pass/fail per item and the reason for anything not done.
