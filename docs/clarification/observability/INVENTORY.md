# W3.1 — Observability inventory (coordinator, 2026-11-29)

What can already be observed and controlled, with which source, before building anything. Labels: **OBSERVED** = read directly from a system (command run tonight) · **REPORTED** = written by an agent about itself · **INFERRED** · **UNKNOWN**. Plugin-panel capabilities are covered separately by W3.2 (`plugin-spike.md`).

## 1. Sources verified tonight

| Source | How | What it gives | Verified |
|---|---|---|---|
| Orca orchestration runs | `orchestration run-create / run-list / run-show --id` | Run = namespace with objective; one per phase works | OBSERVED (created `run_12f4983033ad`) |
| Orca tasks + deps | `task-create --deps`, `task-list --run`, `task-update --status` | Task graph with `ready/pending/dispatched/completed/failed/blocked`; deps gate readiness (W1.2 stays `pending` until W1.1) | OBSERVED |
| Orca decision gates | `gate-create --task --question [--options]`, `gate-list`, `gate-resolve` | Human approvals as first-class objects blocking a task | OBSERVED (3 pending gates) |
| Orca workers | `worker-start --task`, `worker-list --run`, `worker-show --dispatch` | per dispatch: agent/model, state, outcome, liveness, **activity (working/idle)**, lastActivity, terminal handle; effort is accepted at launch but not shown afterwards | OBSERVED |
| Orca worker output | `worker-read`, `terminal read` | bounded terminal text of a worker | OBSERVED (earlier runs) |
| Orca control | `worker-stop`, `worker-abandon`, `task-update --status failed`, `worker-start --retry-of`, `deny` | stop / cancel / retry / deny a permission prompt | DOC (`--help`); not exercised tonight |
| Orca messages | `check / inbox / send / reply` | worker_done reports (agent-written summaries), follow-up instructions | OBSERVED |
| Orca session search | `search --index-status` | full-text search over sessions of claude, codex, antigravity, **kiro**, gemini… | OBSERVED: supported but **disabled** (`enabled:false`) — owner setting |
| Orca artifacts | `artifacts share/list/update` | share HTML/MD files to the Orca account | DOC; not used (publishes outside the machine) |
| Kiro stream-json | `kiro-cli … --output-format stream-json` | every tool call (title, kind, path, status), sub-agent starts, hook runs, final text | OBSERVED (spec draft/revise logs) |
| Kiro hooks ledger | `.kiro/hooks/vj-*.json` → `docs/evidence/kiro-ledger.jsonl` | SessionStart/Stop/SubagentStop events with session id, agent name, test result | OBSERVED (SubagentStop with `agent_name: feature-requirements-first-workflow`) |
| Kiro task history | `.kiro/specs/*/tasks.meta.json` | executionHistory per task, pbtResults | OBSERVED (spike A) |
| Kiro credits | `kiro-cli chat` → `/usage` (interactive only) | credits used/left | DOC; not available headless → owner reads it |
| Claude sessions | `~/.claude/projects/*/*.jsonl` | prompts, tool calls, results, **token usage** per message | OBSERVED earlier in this project (memory note); credential-adjacent path — read only by coordinator, never by workers |
| Codex sessions | `~/.codex/sessions/**/rollout-*.jsonl` | turns, tool calls, `token_count`, effective model/effort (`turn_context`) | OBSERVED earlier (memory note) |
| agy sessions | `~/.gemini/antigravity-cli/brain/<conv>/.system_generated/logs/transcript.jsonl` | steps, tool calls, input/output tokens, model | OBSERVED earlier (agy ≥ 1.5.18, memory note) |
| Prompts | `docs/clarification/**/prompts/*.md`, `docs/spec-debate/*` | the exact prompt text of every Phase C run | OBSERVED (files) |
| Gate verdicts / reviews | `docs/evidence/gates/`, `docs/evidence/reviews/`, `docs/spec-debate/review*.json` | quality-gate results, structured findings | OBSERVED |

## 2. Owner's questions → can we answer them today?

| Level | Question | Source | Label | Gap |
|---|---|---|---|---|
| Project/Phase | Which phase are we in? | Orca run objective + `BUILD-ROOM.md` stage map | OBSERVED (run) / REPORTED (stage map, coordinator-written) | stage map is hand-maintained |
| Sprint | Sprint goal | not modelled in Orca (no sprint object) | — | use one Orca Run per sprint, or parent tasks |
| Task | running / done / blocked / awaiting approval | `task-list` + `gate-list` | OBSERVED | Kiro runs are not Orca workers → their tasks must be updated by the coordinator (REPORTED) |
| Task | dependencies | `task-list` deps | OBSERVED | no graph view in CLI (UI unknown) |
| Task | acceptance criteria / quality gates | task spec text; `scripts/gate.sh` verdicts | OBSERVED (files) | not linked to Orca task automatically |
| Milestones/deadline | — | none in Orca | — | lives in sprint plan doc |
| Session | how many sessions exist / active | `worker-list` (Orca workers); Kiro processes not listed | OBSERVED for Orca workers; Kiro = REPORTED via BUILD-ROOM | Kiro terminals are plain terminals |
| Session | agent, model, effort | `worker-list` agent/model; effort only in launch record | OBSERVED (model), launch log (effort) | Codex can silently switch model on quota (memory note) → check rollout `turn_context` |
| Session | goal / task | task title + spec | OBSERVED | — |
| Session | actual prompt | task spec = prompt file | OBSERVED | follow-up messages are in `inbox` |
| Session | context/resources | prompt references + Kiro agent `resources` | OBSERVED (config) | what the model actually read is only in session logs |
| Session | what it is doing now | `worker-show` activity + terminal | OBSERVED | coarse (working/idle) |
| Tool call | tool calls, results, errors | Claude/Codex/agy session JSONL; Kiro stream-json | OBSERVED in raw logs | no unified view; credential-adjacent paths for Claude/Codex/agy logs |
| Cost | tokens | Claude/Codex/agy logs | OBSERVED (raw) | not aggregated |
| Cost | Kiro credits | `/usage` interactive | UNKNOWN headless | owner checks manually |
| Artifact | files produced | `worker_done` filesModified (REPORTED) + git status (OBSERVED) | both | — |
| Relations | orchestrator ↔ workers ↔ sessions | Run → Task → Dispatch → Terminal in Orca | OBSERVED | Kiro sessions outside this tree |
| Control | stop / retry / reassign | `worker-stop`, `task-update`, `worker-start --retry-of` | DOC | not yet exercised |
| Control | approvals, phase transitions | Orca gates | OBSERVED (created) | resolution by owner in Orca UI or CLI (UI path UNKNOWN to coordinator) |
| Control | concurrency / budget | none native beyond choosing what to launch | — | policy in BUILD-ROOM + coordinator discipline |

## 3. Preliminary reading (final recommendation after W3.2)

1. Orca already models **Run → Task (deps) → Gate → Dispatch → Terminal** with real state. Using it consistently (one Run per phase/sprint, every worker launched with `--task`, every approval as a gate) answers most workflow and control questions **without new tooling**.
2. Biggest gaps: (a) **Kiro runs are outside Orca's worker model** (plain terminals); (b) **tool calls and tokens** exist only in four different raw log formats; (c) no sprint/milestone object; (d) session search is disabled.
3. Cheapest fixes: launch Kiro through a small wrapper that creates/updates its Orca task and writes a run record; enable Orca session search (owner setting); a generated summary (tokens, tool-call counts per session) from the raw logs, run by the coordinator, never by workers.
4. A panel or dashboard is justified only if W3.2 shows a plugin can read Orca's task/gate/worker state cheaply; otherwise a generated markdown/HTML report is enough for this project.
