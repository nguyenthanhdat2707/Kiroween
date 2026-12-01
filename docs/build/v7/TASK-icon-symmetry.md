# v7 tasks for the Antigravity UI worker — do A, then B, in this order

Read first: `.kiro/steering/product.md`, `tech.md`, `structure.md`; `docs/INTERACTION-FROZEN.md` (gestures and button
layout are final: add no gesture, change no meaning, add nothing to the top or bottom rows).
Do NOT edit tests (`apps/web/e2e/**`, `packages/*/test/**`) — Kiro writes them. Do not commit. Another agent edits
`packages/vj-vision/src/eyes.ts` at the same time: do not touch that file. No new dependencies.
Run only the tests for files you changed (`npx vitest run <file>`), at most twice; then typecheck.
Write your report to `docs/build/v7/REPORT-icon-symmetry.md` (what changed, file:line, test/typecheck output,
what Kiro should test).

## A. Gentler lock icon (owner: "the lock icon is ugly, make it gentle and light")
Today, `apps/web/src/ui/overlay.ts`, `paintOverlay`, case `'Held'`: two warning-orange halo rings (one dashed), a
crosshair, a lock glyph and a bold "ĐANG GIỮ" tag with fill + border — five heavy layers.
Target:
- One thin ring (≈1.5 px, ≈50 % opacity) in a calm, neutral/soft accent colour from the existing palette `C`, not the
  warning orange; a small, thin-stroke lock glyph (rounded shackle); keep a tiny centre dot instead of the crosshair.
- Small label "Đang giữ" in normal weight, no border, soft fill, lower contrast; it may fade to lower opacity after
  ~2 s (only if the overlay already has a time source; do not add timers just for this).
- Keep the head-direction vector (`headVector`) — it proves the camera is live. Use the warning colour ONLY when
  `v.neckWarn` is true (label then "Đang giữ · cổ quay gần hết mức").
- Check both light and dark themes if the palette has them; keep contrast readable (WCAG non-text ≥ 3:1 for the ring
  against the canvas is enough). Make the toolbar Lock button's pressed state consistent if it uses the same glyph.
- Also soften `Reanchor` the same way only if it shares helpers; do not redesign other states.

## B. Symmetry drawing ("Vẽ đối xứng")
Owner asked for symmetry support. Design within these limits:
- An on/off setting in the existing "Cài đặt ▾" menu (`apps/web/src/ui/screens.ts:438`, next to how "Tự chỉnh hình" /
  `ASSIST_KEY` is stored in `apps/web/src/app.ts:254`): default OFF, stored locally. Voice is optional: if the voice
  command table has an easy hook ("đối xứng" / "tắt đối xứng"), add it; otherwise list it for later.
- Mirror axis: vertical line through the canvas centre. Draw the axis as a faint dashed line only while symmetry is on.
- While on, every committed operation from Pencil, Line, Circle, Rect/Square, preset shapes, and the eraser pen gets a
  mirrored twin (x' = 2·axisX − x), same colour/width. The live preview shows the mirror too.
- One undo (Hủy/Hoàn tác) removes the pair together; Làm lại brings back the pair. Shape assist (decision B in
  `docs/spec-debate/v5/DECISION-assist.md`) runs on the original stroke first, then the corrected shape is mirrored;
  "first undo restores the raw stroke" must restore both raw strokes.
- Model the mirror in pure functions in `apps/web/src/draw/model/` (e.g. `symmetry.ts`) so Kiro can test them;
  session/app only wire it. Keep `core/session.ts` changes minimal and explain them.
- Shape-erase (Tẩy hình) deletes one shape only (the one clicked), not its twin — state this in the report.
