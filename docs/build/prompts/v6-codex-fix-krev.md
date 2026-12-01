You are the implementer. Fix the 4 concerns in docs/build/v5/out-krev.md (Kiro review of commit 3ff9382), using the
fix each finding proposes unless you have a better one that keeps docs/spec-debate/v5/DECISION-assist.md:
1. wavy strokes must stay freehand (tighten line error ~.012 and/or reject when the deviation from the chord changes
   sign at least twice);
2. voice "hủy" after a correction only restores the raw stroke, never deletes the finished one;
3. the history panel's single-step confirm restores the raw stroke first, like Undo;
4. snapping anchors only at visible points (no centre for Free/Curve).
Also fix the status band overflow seen at 1366 px (buttons cut off at the right): keep chips, language switch and
messages visible, and move helper-only settings (Xem lại hướng dẫn, Dạy giọng, Chỉ nghe giọng tôi, Đảo chiều, Tự chỉnh
hình, Đổi mắt T/P, Recalibrate, Delete profile) into one "Cài đặt ▾" menu button in the band (mouse/keyboard; a small
popover list with the same toggles and pressed states). Rules: edit only apps/web/src/** and docs/HUONG-DAN.md; do NOT
edit tests (Kiro is editing tests now); no dependency, no network, no git; do not read ~/.ssh, ~/.aws, ~/.kiro,
~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables; CSSOM styles only.
When done: `npm run typecheck`, `npm run build`, and only `cd apps/web && npx vitest run e2e/unit/imports.test.ts`
(the full suite is run by the coordinator). Report to stdout: per item what changed.
