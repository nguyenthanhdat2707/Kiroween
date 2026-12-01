You are the implementer. Read AGENTS.md (hard rules; Interaction is frozen except what the owner decided),
.kiro/steering/{product,tech,structure,privacy}.md, docs/INTERACTION-FROZEN.md, and docs/spec-debate/v5/
DECISION-assist.md (build exactly A and B).
Rules: edit only apps/web/src/**, packages/*/src/** and docs/HUONG-DAN.md + docs/INTERACTION-FROZEN.md (add rows for
A and B). Do NOT edit or add tests (Kiro owns tests and reviews your work). No dependency, no network, no git
commit/push. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print
environment variables. Keep apps/web/e2e/unit/imports.test.ts rules. Keep pure modules pure (put recognition and
snapping in draw/model as pure functions with clear inputs/outputs so they can be unit-tested).
Code map: apps/web/src/app.ts (pointer sink: cursor, hovered, cursorHistory, stroke points, offCanvasSince lift; actAt;
stepDwell; status band callbacks), apps/web/src/core/session.ts (strokePoint, finishPreview, liftPen, placeDraw paths,
undoOrCancel, back), apps/web/src/core/history.ts + draw/model/history.ts (undo/redo entries; add a way for the first
undo after a correction to restore the raw stroke), apps/web/src/draw/model/{operations,stamps,state}.ts,
apps/web/src/draw/render/index.ts (preview), apps/web/src/layout/index.ts (canvas rect), apps/web/src/ui/screens.ts
(band toggle next to "Đảo chiều"), packages/vj-vision/src/head.ts (do not move confinement there unless needed).
When done: `npm run typecheck` clean; `cd apps/web && npx vitest run e2e/unit` once and `npm run build`; list tests that
fail only because of these intended changes (with reason) and fix anything else. At most 3 test runs. Final report
to stdout: files, design (thresholds), expected failures, limits.
