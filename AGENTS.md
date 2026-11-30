# AGENTS.md — Vocal Joystick Web (Kiroween 2026)

Shared instructions for every coding agent in this repo (Kiro, Claude Code, Codex, Gemini/agy). The single source of project context is `.kiro/steering/` — read `product.md`, `tech.md`, `structure.md` before working, and `evidence.md` before writing specs, reviews or reports. `kiroween-research/AGENTS.md` applies only inside `kiroween-research/` (research archive, read-only for build work).

## Work loop
1. Take one task from `.kiro/specs/<feature>/tasks.md`; note its requirement IDs.
2. Edit only the paths your role owns (`structure.md`). Implementers never edit tests; test builders never edit implementation.
3. Run `scripts/gate.sh <task-id>`. The task is done only when the verdict is `READY`. Report the verdict file path from `docs/evidence/gates/`.
4. If the spec is wrong or ambiguous, stop and write a proposal in `docs/spec-debate/` — do not silently diverge from the spec.

## Hard rules
- No network calls carrying audio-derived data; no new runtime dependency without justification; no AWS services.
- Do not read credential paths (`~/.ssh`, `~/.aws`, `~/.kiro`, `~/.claude*`, `~/.codex`, `~/.gemini`, `~/.config`, `.env*`) or print environment variables.
- `git commit`, `git push`, merges and deploys are done by the human owner.
- Write in English in code and specs; user-facing reports to the owner may be Vietnamese.
