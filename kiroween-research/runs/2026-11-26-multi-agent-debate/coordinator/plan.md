# Plan — Multi-Agent Debate (2026-11-26)

Request: `human/request.md`. Coordinator: Orca (`$ORCA_CLI_COMMAND`, 1.4.272) driven by Claude Code.

## Agents (models verified 2026-11-26, read-only)

| Agent | Route | Launch | Model check |
|---|---|---|---|
| A | agy API key | `worker-start --agent antigravity --model gemini-4-neon-high` (override `agy-api.sh`) | `agy-api.sh models` lists `gemini-4-neon-high`; log must show `authenticated via gemini_api_key` |
| B | agy Pro account | `terminal create --command "env -u GEMINI_API_KEY agy --model gemini-4-hydrogen-high"` → `worker-start --terminal` | Pro `agy models` lists `gemini-4-hydrogen-high`; log must show `authenticated via keyring` |
| C | Claude Code | `worker-start --agent claude --model claude-sonnet-5-5 --effort high` | process cmdline |
| D | Codex | `worker-start --agent codex --model gpt-6.1-sol --effort medium` | rollout `turn_context` / `thread_settings_applied` must show `gpt-6.1-sol`, `medium` |

No silent model substitution: if a launch shows another model, stop that agent and report.

Quota at planning: Claude week 28%; agy Pro Gemini week 95% left; Codex week 10% used (reset since last note); agy API key quota not visible.

## Rounds and task budget (hard cap 16 worker tasks incl. retries)

| Round | Tasks | Time box | Session |
|---|---|---|---|
| R1 independent | 4 | 60 min | new sessions |
| R2 cross-critique | 4 | 40 min | same sessions (`--terminal` reuse) |
| R3 verification | ≤ 4 | 60 min | same sessions; cross-family assignment |
| R4 re-evaluation | 4 | 30 min | same sessions |

4+4+4+4 = 16 → **no retry margin** unless R3 uses fewer tasks. Default (user did not choose explicitly): a retry is taken from the R3 allocation; if the cap is reached, record the gap and stop.

Families: Gemini = A, B; Claude = C; GPT = D. R3 verifier ≠ family of the claim's author where possible.

## Coordinator duties
- Before R2: audit independence (transcripts: no reads of other agents' dirs), extract claims → `coordinator/claims-ledger.md`.
- After R2: disagreement list; pick ≤ 4 decision-changing disagreements for R3; write R3 specs.
- Spot-check decisive sources myself.
- After R4: single report `human/debate-report.md`; execution trace `coordinator/execution-log.md`; token/cost table (Claude, Codex measurable; agy not).
- Update `progress/` files per `AGENTS.md`. No commit. Stop at Human Decision Gate.

## Security — NOT YET APPROVED (user: "wait for me signal")
- Workers unsandboxed (Orca full-access default), rules prompt-only (`prompts/common-rules.md`), as in the technical-validation run.
- R1/R2/R4: read + web research only, no code execution.
- R3: small experiments only if decisive; any downloaded/historical code runs only via `runs/2026-11-26-technical-validation/coordinator/sandbox/run-isolated.sh` (no network, no HOME), writes only under `scratch/agent-x/`.
- Post-run audit: repo checksum outside run dir, host config hashes, `git status` comparison.
