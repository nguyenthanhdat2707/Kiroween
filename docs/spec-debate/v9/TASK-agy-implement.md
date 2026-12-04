# Task: implement v9 (agy implementer)

Repo: /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen (worktree: current, branch: current — do NOT commit or push).

Read first: `AGENTS.md`, `.kiro/steering/{product,tech,structure}.md`, `docs/INTERACTION-FROZEN.md`,
`docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md` (the spec for this task — implement sections A, B, C, D).

Hints from the coordinator's inspection (verify, do not trust blindly):
- Pen-down: `apps/web/src/core/session.ts` (`place`, `spokenAct` case `freehand`, `selectTool`), `draw/model/operations.ts`.
- Settings window + item list: `apps/web/src/ui/screens.ts` (settings modal, `SettingsItem`); head-tilt scroll: `apps/web/src/app.ts`
  `settingsTiltTick` (~line 863); settings open/close: `onSettingsToggle` (~line 588).
- Teach panel: `apps/web/src/ui/teachPanel.ts`, teach logic in `app.ts` (~330-520, ~616). Voice intents: `model/voiceIntent.ts`.
- Click bar overlay: `apps/web/src/ui/overlay.ts`.

Rules:
- Edit only `apps/web/src/**`. Do NOT edit any test file (`packages/*/test`, `apps/web/e2e`, `*.test.ts`) and do not edit docs/.
  If an existing test breaks because a visible string changed, list it in your report; Kiro test builder will fix tests.
- No new dependency, no network calls, no env/credential reads. Interaction not listed in the proposal stays unchanged.
- One simple shell command per call; no `rm -rf`.
- Run only: `npx tsc --noEmit -p apps/web` (or the workspace typecheck script in package.json) and `npx vitest run <file>`
  for files you touched, at most 2 test runs. Do not run the full suite.
- If the spec is ambiguous or wrong, stop and write `docs/spec-debate/v9/QUESTION-<topic>.md` instead of guessing.

Done when: typecheck passes; report (via worker_done) lists changed files, the constants added
(PEN_DOWN_DELAY_MS, HEAD_REPEAT_MS), which existing tests need updating (strings), and anything not implemented.
