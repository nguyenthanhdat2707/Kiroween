# .kiro

Kiro workspace configuration (required at the repo root by the Kiroween 2026 rules).

- `steering/` — shared project context (also referenced by the root `AGENTS.md` for non-Kiro agents)
- `specs/` — requirements / design / tasks, owned by the `vj-spec` agent
- `hooks/` — event hooks (CLI v3 trigger names verified in spike A: `PostFileSave`, `SubagentStop`, `Stop`, `PreToolUse`, `PostToolUse`, `UserPromptSubmit`, `SessionStart`)
- `agents/` — `vj-*` build agents; `research-*`, `kindle-*`, `verifier-*` etc. are kept from the research phase

How Kiro is used in this project, with evidence: `docs/kiro-usage.md`.
