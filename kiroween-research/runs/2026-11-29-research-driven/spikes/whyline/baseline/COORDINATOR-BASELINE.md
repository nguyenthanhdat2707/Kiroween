# Coordinator — Codex agent baseline for spike whyline (29/11/2026)

- Agent: Codex `gpt-6.2-sol`, `model_reasoning_effort=medium`, `codex exec --sandbox read-only --skip-git-repo-check`, one fresh session per case, cwd = isolated copy of `app/` in the coordinator scratchpad (ground truth, tracer, build and results not reachable). No browser/devtools MCP. Runner: `raw-codex/run.py`; raw outputs `raw-codex/raw-case-*.txt`.
- Inputs: `prompts/case-1..7.md` unchanged except `{{APP_DIR}}` → isolated path and the default-path hint removed.
- Score (`python3 -I score_baseline.py`): **bugs 5/5 correct (exact line), controls 2/2 correct (no false cause)**, median 38.3 s per case (20.5–45.0 s), no tool-call count recorded.
- **Pre-set rule:** Whyline keeps its place only if the agent gets ≤ 3/5 or needs clearly more steps/time → agent got 5/5 in < 1 minute from code + symptom alone → **Q2 FAIL: on a small app, Whyline's advantage is UI/time only.** Combined with the worker's out-of-sample probe (tracer 0/3 on unseen bug types), Web Whyline does not survive the spike.
