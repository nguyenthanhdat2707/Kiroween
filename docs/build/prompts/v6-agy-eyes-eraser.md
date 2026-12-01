You are the implementer for one change set in this repository. Read AGENTS.md (hard rules, incl. "Interaction is
frozen"), .kiro/steering/{product,tech,structure}.md and docs/INTERACTION-FROZEN.md — rows "Click", "Back", "Colour /
width / erasers" and "Head direction" were just changed by the owner; implement exactly them. Also read
docs/HUONG-DAN.md (user guide) and update it for these changes at the end.

Rules: edit only apps/web/src/**, packages/*/src/** and docs/HUONG-DAN.md. Do NOT edit or add tests
(apps/web/e2e/**, packages/*/test/**). No new dependency, no network, no git commit/push. Do not read ~/.ssh, ~/.aws,
~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables. Keep the import
rules of apps/web/e2e/unit/imports.test.ts. English in code/comments, Vietnamese in user-facing text.

Code map: packages/vj-vision/src/eyes.ts (stepEyes: one-eye hold fires 'wink' with side at winkHoldMs; winkProgress),
packages/vj-vision/src/head.ts (pose → cursor: x = width*(0.5 + yaw/(2*range)), line ~23),
apps/web/src/app.ts (onEyes, actAt, holdBar, guideLine, controlFaces, CONTROL_HELP, recentre/centre measurement
`onFaceForCentre`, eye profile storage `vj-eye-profile`, prefs storage), apps/web/src/core/session.ts (activate,
undoOrCancel, placeByAction, tools, spoken intents), apps/web/src/draw/model/{state,operations,stamps}.ts,
apps/web/src/draw/render/index.ts (Canvas2DLike, renderOperations), apps/web/src/layout/index.ts (rows, palette,
dock targets), apps/web/src/model/{index,voiceIntent}.ts, apps/web/src/ui/{screens,overlay,wordsCard}.ts,
apps/web/src/calibration/eyeCheck.ts, apps/web/src/pipeline/* (cursor from head pose).

Build:
1. LEFT eye hold (0.5 s, same bar) = Back: route it like the Undo/Hủy control (drop a draft if open, else undo one
   shape; ordered by onset like other eye clicks; never in Rest; the bar shows "Hủy" instead of "Chốt"). RIGHT eye hold
   = click as today. If the stored eye profile says only the left eye can hold (winkLeft && !winkRight), the left eye
   clicks and there is no eye Back. Map "left/right" to the USER's own eyes (the profile's swap already normalises).
   Update guide texts, the "Cách dùng" table and the eye-check summary text.
2. Head direction: the centring step (initial auto-centre and the Căn giữa button) ends with "Quay đầu sang PHẢI" for
   ~1.5 s; if the cursor x moved left, store a horizontal invert flag (local storage, one boolean) and apply it in the
   head → cursor mapping (pipeline/head params; keep pure functions pure, pass the flag in). Add a "Đảo chiều" control
   (mouse/keyboard; place it in the status band, not in the head-target rows) to flip it manually. Same for nothing
   vertical (only horizontal).
3. Erasers, two bottom-row cells after the widths (keep every cell ≥ MIN_TARGET_PX at 1366 px):
   - "Tẩy hình": arm, then a click on the canvas deletes the topmost Operation whose drawn outline is within ~12 px of
     the point (highlight that shape under the cursor while armed); one undo step; "Làm lại" restores it.
   - "Tẩy nét": like Bút chì (click = eraser down, move = erase, click = up, off-canvas lift) but stored as an erase
     Operation rendered with destination-out (width = current width, at least 16 px); PNG export (white background
     composited after) must still be correct; one undo step.
   Voice: "tẩy hình", "tẩy nét". Faces, CONTROL_HELP, guide line, card table.
When done: `npx tsc --noEmit -p apps/web` and `-p packages/vj-vision` clean; then `cd apps/web && npx vitest run
e2e/unit` once (and packages/vj-vision once). List tests that fail only because of the intended change, with reason;
fix anything else. At most 3 test runs. Final report to stdout: files changed, design notes, expected failures.
