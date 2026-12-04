# Task: implement v10 (Kiro implementer)

Repo: /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen (current worktree and branch; do NOT commit or push).
Read first: `AGENTS.md`, `.kiro/steering/{product,tech,structure}.md`, `docs/INTERACTION-FROZEN.md`,
`docs/spec-debate/v10/PROPOSAL-edge-reach-teach-nav-speed.md` (the spec: implement sections A, B, C).
v9 is already implemented in the working tree (see `docs/spec-debate/v9/`); do not undo it.

Rules:
- Edit only `apps/web/src/**` (and `packages/*/src` ONLY if the pointer gain lives there and cannot be done in apps/web). Never edit any test file
  (`*.test.ts`, `apps/web/e2e/**`, `packages/*/test`) and never edit `docs/`. If an existing test breaks, list it in your report; a test agent fixes it.
- No new dependency, no network calls, no env/credential reads. All user-visible strings in English.
- If the spec is ambiguous or wrong, write `docs/spec-debate/v10/QUESTION-<topic>.md` and stop on that item; do not guess.
- Checks: `npx tsc --noEmit -p apps/web` and `npm run typecheck --workspace @vj/web`; at most 2 targeted `npx vitest run <file>` runs. No full suite.

Done when typecheck passes. Report via worker_done: changed files, exported constants, what you found for B.3 (why teaching never completed) and A.2
(whether unlock already recentres), and which existing tests now fail.
