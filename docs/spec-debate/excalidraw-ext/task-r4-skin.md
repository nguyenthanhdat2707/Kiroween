Task R4-skin (design only, read-only for app/extension code): "our functions on Excalidraw's buttons".

Owner 2026-12-04: in Excalidraw mode, do not draw our own button rows. Use Excalidraw's existing buttons as the
visual slots: each of our controls sits exactly on top of one Excalidraw button and runs OUR function (e.g. an
Excalidraw button whose own job is delete may carry our "Undo"); the Excalidraw function itself is never triggered.
Goal: stable, clean UI/UX that looks like Excalidraw. Gestures stay frozen (eye click / dwell / Back / lock).
Another agent is editing app.ts, excalidrawPort.ts and poc/extension/* right now: you must NOT edit them.

Using a Playwright probe in docs/experiments/excalidraw-ext/spike/ (≤ 2 runs, live excalidraw.com, 1280×900 and
1920×1080) and r3-native.md:
1. List STABLE Excalidraw slots (always mounted in an empty or drawing scene, not conditional like the properties
   panel): toolbar buttons, lock, undo/redo, zoom pill, main menu, library/sidebar toggle, help, share button, etc.
   Give rect, size and selector at both viewport sizes.
2. Our hosted-mode controls (from apps/web/src/layout/index.ts CONTROL ids and docs/INTERACTION-FROZEN.md "Tools"
   and "Colour / width" rows, minus tools unsupported in Excalidraw mode): propose a mapping table control → slot,
   preferring semantic matches (our Rect on Excalidraw's rectangle, our Circle on ellipse, our Line on line, our
   Pencil on freedraw, our Undo/Redo on undo/redo, Move on hand/selection), and say where the rest go (colours and
   widths: a compact always-visible island styled like Excalidraw's properties panel at its usual left position;
   Căn giữa / Khoá / Nghỉ / Hướng dẫn / Cài đặt / Stop: a small group using Excalidraw's own class names/CSS vars).
3. Hit size: Excalidraw slots are 36 px (swatches 22 px). Our hit area may be larger than the visual slot without
   overlapping a neighbour's hit area; propose per-slot hit rects and magnet numbers that do not trap neighbours.
4. Visual feedback: how we show hover/selected/armed tool on top of Excalidraw's button (outline ring in
   --color-primary, our hold bar) given Excalidraw's own active-tool highlight will NOT change.
5. Data flow: content script measures slot rects (ResizeObserver/MutationObserver) and posts
   `{kind:'slots', revision, viewport, slots:[{id, rect}]}` into the app; app builds its layout from it; fallback
   when a slot is missing. Paste gate: committed-shape centres must avoid slot rects.
Write docs/spec-debate/excalidraw-ext/r4-skin.md (≤ 80 lines, English, evidence tags) with the mapping table.
No commit, no credential paths, no printing env vars. ~15 minutes. worker_done.
