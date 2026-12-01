# v7 task — implement DECISION-v7 (stroke completion first, then dot grid)

Owner approved `docs/spec-debate/v7/DECISION-v7.md` as written on 2026-12-01, including both open points:
(1) canvas dwell with a visible ghost commits the ghost, with the "Giữ yên sẽ chốt hình" notice and existing progress;
(2) to keep the raw stroke: finish, then Undo. Owner note after use: "curves are hard to draw now, but a curve must be
what I intend, not an artistic guess" → keep completion conservative exactly as decided (no open-curve guessing).

Implementer: Codex. Read first: AGENTS.md, `.kiro/steering/structure.md`, `docs/INTERACTION-FROZEN.md`,
`docs/spec-debate/v7/DECISION-v7.md` (the spec), `CRITIQUE-kiro.md`, `docs/spec-debate/v5/DECISION-assist.md`.

## Order
1. Item 4: pure `fitPartialStroke`, `stepCandidate`, snapshot validation in `apps/web/src/draw/model/assist.ts`;
   candidate state in the session (`DrawPhase` Preview / `core/session.ts`), event-time driven; one acceptance path
   for eye / voice / dwell / mouse; ghost rendering in overlay/render; "Gợi ý hoàn thiện" toggle in Cài đặt ▾.
2. Item 3: new `apps/web/src/draw/model/grid.ts` (grid points, stateful snap step with hysteresis); integrate into
   `snapDrawPoint` priority (anchor 18 px > grid min(9, s/2) > angle/square); CSS dot background on `#gb-ink` aligned
   with the canvas content box; target ring + connector; "Lưới chấm" toggle; nothing in PNG.
All new numbers are provisional named constants in one place.

## Constraints
- Do NOT edit tests (`apps/web/e2e/**`, `packages/*/test/**`) — Kiro writes them. Do not commit.
- Concurrent work: another agent (Antigravity) is adding a drawing-sensitivity mode in `apps/web/src/pipeline/**`,
  plus small targeted edits in `apps/web/src/app.ts` (the `confined` → pipeline wiring) and one settings button in
  `apps/web/src/ui/screens.ts`. Do not touch `pipeline/**`. In `app.ts` and `screens.ts` use small targeted edits and
  never rewrite or reformat whole files; re-read a file right before editing it.
- No new dependency; no gesture or row change.
- Run only tests for files you touch (`npx vitest run <files>`), at most 2 runs, and
  `npm run typecheck --workspace @vj/web`.
- Report: `docs/build/v7/REPORT-completion-grid.md` — what was built vs DECISION (any deviation with reason),
  constants, file:line, test/typecheck output, and a concrete list of tests for Kiro (pure fixtures + session flows).
