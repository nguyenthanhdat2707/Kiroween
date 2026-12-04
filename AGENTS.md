# AGENTS.md — Vocal Joystick Web (Kiroween 2026)

Shared instructions for every coding agent in this repo (Kiro, Claude Code, Codex, Gemini/agy). The single source of project context is `.kiro/steering/` — read `product.md`, `tech.md`, `structure.md` before working, and `evidence.md` before writing specs, reviews or reports. `kiroween-research/AGENTS.md` applies only inside `kiroween-research/` (research archive, read-only for build work).

## Work loop
1. Take one task from `.kiro/specs/<feature>/tasks.md`; note its requirement IDs.
2. Edit only the paths your role owns (`structure.md`). Implementers never edit tests; test builders never edit implementation.
3. Run `scripts/gate.sh <task-id>`. The task is done only when the verdict is `READY`. Report the verdict file path from `docs/evidence/gates/`.
4. If the spec is wrong or ambiguous, stop and write a proposal in `docs/spec-debate/` — do not silently diverge from the spec.

## Token budget (owner decision 2026-11-30)
- Use the cheapest model that can do the job. Strong models (e.g. `claude-sonnet-5.5` and above) are for spec writing, design decisions and final review only. Writing repetitive tests, fixes and mechanical edits uses a smaller model.
- Run at most 2 headless agents at the same time. Start another only when one has finished. Do not fan out "4 at once".
- Every headless run has a time limit (target 10 minutes) and a retry limit: run tests at most 2 times, then stop and write the reason to the output file instead of looping.
- Run only the tests for the files you changed (`npx vitest run <file>`), not the whole suite. The full suite belongs to `scripts/gate.sh` or CI.
- **Launch agents through the Orca CLI** (owner 2026-12-02): to delegate work use `orca orchestration worker-start --agent <id> [--model …]` or `orca agent launch`, not an agent command typed into a raw shell or terminal. Fall back to a terminal plus a typed command only when Orca has no way to do it, and state that before doing it. Use the CLI path from `$ORCA_CLI_COMMAND`, never bare `orca` on Linux.
- Anything deterministic (typecheck, lint, unit/property tests, build, Playwright smoke) runs as a script or CI job, not through an LLM agent. Use an agent only for work that needs judgement: writing new code or tests, and code review.

## Hard rules
- **Interaction is frozen** (owner 2026-12-01): `docs/INTERACTION-FROZEN.md` is final. Do not propose, debate or change a
  gesture, its meaning or the button layout unless the owner reports, after using the app, that it does not work.
  Only numbers may be tuned, and only from the owner's real use or recorded traces.
- No network calls carrying audio-derived data; no new runtime dependency without justification; no AWS services.
- Do not read credential paths (`~/.ssh`, `~/.aws`, `~/.kiro`, `~/.claude*`, `~/.codex`, `~/.gemini`, `~/.config`, `.env*`) or print environment variables.
- `git commit`, `git push`, merges and deploys are done by the human owner.
- Write in English in code and specs; user-facing reports to the owner may be Vietnamese.
