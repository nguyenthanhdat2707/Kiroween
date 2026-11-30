# W3 — Observability & control: proposal (coordinator)

Based on `INVENTORY.md` (W3.1) and `plugin-spike.md` (W3.2). Decision needed at gate G3.

## Findings that drive the choice
- Orca already holds the real workflow state: **Run → Task (deps, status) → Gate (pending/resolved) → Dispatch (agent/model, liveness, activity) → Terminal** — OBSERVED tonight.
- The plugin host API has **no orchestration API or events**; a panel would be a full-trust worker that polls the Orca CLI JSON — MEASURED in the spike (renders 11 tasks / 3 gates locally), in-app behaviour UNKNOWN. Estimated 1.5–2 days for a full control view; 0.5 day read-only.
- Kiro runs are plain terminals outside Orca's worker model; tool calls and tokens live in four raw log formats (Claude, Codex, agy, Kiro stream-json).
- Orca session search supports all four agents but is **disabled**.
- Orca has built-in task/board views (`view.tasks`, `workspace.openBoard` command ids seen in the typings) — whether they show orchestration Runs/Tasks/Gates is UNKNOWN; the owner can check in 2 minutes.

## Options

| Option | What | Cost | Covers | Risk |
|---|---|---|---|---|
| **A. Orca-native discipline + generated report** | (1) One Orca Run per phase/sprint; every worker launched with `--task`; every approval is an Orca gate. (2) `scripts/run-kiro.sh` wraps every Kiro run: creates/updates its Orca task, runs in a named Orca tab, writes `docs/evidence/runs.jsonl`. (3) `scripts/build-room.py` regenerates `docs/BUILD-ROOM.md` from Orca CLI JSON (tasks, gates, workers) + `runs.jsonl` + log summaries (tool-call counts, tokens), each value labelled OBSERVED / REPORTED / UNKNOWN. (4) Owner enables Orca session search. | ~1.5 h | Phase, task, deps, gates, sessions, model, prompt file, status, artifacts, tokens (where logs have them); control via Orca UI/CLI | Report is a snapshot (regenerated on demand / each stage), not live |
| B. A + read-only Orca plugin panel | Spike code → panel inside Orca showing the same data live (polling) | +0.5 day | Live view inside Orca | In-app env/identity unknown; competes with product time |
| C. A + full control panel | gate-resolve, stop/retry buttons, tool-call capture via hooks | +1.5–2 days | Everything in the owner's list | Too expensive before the deadline |
| D. Separate local dashboard | Own web UI | ~1–1.5 days | Same as B | Duplicates Orca; another thing to maintain |

## Recommendation
**A now; B after submission** (and reusable for future multi-agent projects). A answers the owner's control questions with real data at ~1.5 h, keeps Orca as the single execution/orchestration layer, and does not slow Vocal Joystick. Live panel work (B/C) waits until after 05/12 unless A proves insufficient during sprint 1.

## Owner actions (2–5 min)
1. Open Orca's task/board view and check whether Run `run_12f4983033ad` tasks and gates appear — if yes, that is the live view.
2. Enable Orca session search (setting) so all agent sessions are searchable.
3. Check Kiro credits: `! kiro-cli chat` then `/usage`.
