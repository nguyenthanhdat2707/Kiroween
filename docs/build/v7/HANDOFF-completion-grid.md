# Handoff: Codex → Antigravity — finish TASK-completion-grid

Codex hit its usage limit mid-task (2026-12-01 ~21:00). You take over in the same working tree, branch
`feat/v7-completion-grid`. The spec is `docs/build/v7/TASK-completion-grid.md` → `docs/spec-debate/v7/DECISION-v7.md`
(owner-approved). Read both, plus AGENTS.md, `.kiro/steering/structure.md`, `docs/INTERACTION-FROZEN.md`,
`docs/spec-debate/v7/CRITIQUE-kiro.md`.

## What Codex reported before stopping (its own progress notes, not verified)
1. Completion model drafted in `apps/web/src/draw/model/assist.ts` (+328 lines): fits observed geometry, coverage and
   error guards, displayed candidates immutable.
2. Session wiring (`apps/web/src/core/session.ts` +163, `apps/web/src/model/index.ts` +53): onset snapshots; eye and
   voice finishes validate the shown ghost against the trimmed stroke.
3. Both settings toggles added ("Gợi ý hoàn thiện", "Lưới chấm") in `ui/screens.ts` / `app.ts`.
4. Grid: `apps/web/src/draw/model/grid.ts` (new, 56 lines), rendering (`draw/render/index.ts`, `ui/overlay.ts`).
   Codex replaced the canvas border with an outline so dots, ink, overlay and snap share the content-box origin.
5. `apps/web/src/model/guideConstants.ts` (new) — check what it is and whether it is needed / respects import rules.
6. First scoped test run found two bugs; Codex says it fixed both: (a) the live-tracking guard blocked raw stroke
   recording in `waiting` fixtures — prediction eligibility now separated from recording; (b) rectangle coverage
   counted the start corner as evidence for the missing 4th side — now 0–9.9 % rejects, 10 % accepts.
7. It had NOT yet done: the second test run, final typecheck, a self-review, the report.

## Known issue to check first
- `apps/web/e2e/unit/imports.test.ts` flagged `apps/web/src/model/index.ts:6 [web-edge] model/ may not import
  draw/model/ (../draw/model/assist.ts)` (seen by the sensitivity implementer during Codex's work). Fix it by moving
  the type to `model/` or importing in the allowed direction — do not edit the test.

## Your job
1. `git diff` the files above; read the new code against DECISION-v7.md section by section (item 4 risks 1–10, item 3
   spacing/snap priority/hysteresis/ring/toggles/PNG exclusion). List any gap and implement it.
2. Do not touch `apps/web/src/pipeline/**`, `packages/vj-vision/src/head.ts`/`types.ts` (sensitivity mode, done by you
   earlier and under test by Kiro). Do NOT edit tests. Do not commit. No new dependency.
3. Verify: `npm run typecheck --workspace @vj/web`; tests via `npm run test --workspace @vj/web -- <files>` or
   `npx vitest run <files> --testTimeout=60000` for assist, draw, confine, session, v6Session, history,
   historySession, imports, symmetry tests — at most 2 runs.
4. Write `docs/build/v7/REPORT-completion-grid.md`: built vs DECISION (deviations + reasons), constants, file:line,
   outputs, and a concrete Kiro test list (pure fixtures + session flows + Playwright items).
