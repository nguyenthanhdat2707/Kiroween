# W3.2 — Orca plugin panel capability spike

Task `task_ea224c85dc1e` · Orca CLI 1.4.272, host API 1.10 · 2026-11-29 · time-boxed to 40 minutes.

**Question:** can an Orca plugin panel be the owner's central observability and control view for Project → Phase → Sprint → Task → Session → Tool Call → Artifact?

**Short answer:** yes for a **read-mostly** dashboard, but only through a `trusted-worker` plugin that **calls the Orca CLI and reads files with Node**. Orca's plugin host API has **no orchestration methods**: no runs, tasks, gates, dispatches or messages. That makes the panel a thin wrapper around `orca orchestration … --json`, not a native integration. It was not tested inside the Orca app, because loading it needs `--approve`, which this task forbids.

## Method

| Step | Evidence |
|---|---|
| Read `skills get orca-plugin-authoring` plus the references `host-api`, `events`, `recipes`, `manifest`, `components`, `cli` | DOC (Orca's bundled skill matches this Orca build) |
| `plugin create obs-panel --template worker-panel`, then read the generated `.orca/types/*/index.d.ts` (1,741 lines) | MEASURED |
| Rewrote the worker to call `execFile($ORCA_CLI_COMMAND, ['orchestration','task-list'\|'gate-list'\|'worker-list', …, '--json'])` and `fs.readFile(<jsonl>)`. Rewrote the panel to show three `Table`s and a Refresh button | MEASURED |
| `plugin validate` → exit 0. `plugin inspect` → valid, `needsApproval: true` | MEASURED |
| `plugin test` → pass. The worker returned `{"tasks":11,"gates":3,"workers":100,"logLines":2,"errors":[]}` for `run_12f4983033ad` | MEASURED (local harness, unsandboxed) |
| `plugin check` → exit 0. Panel rendered `Table "Gates": 3 rows`, `Tasks: 11`, `Workers: 100`; issues `[]`, warnings `[]` | MEASURED (local harness, Node stand-in host) |
| `plugin dev load`, `open`, `shot`, `enable` | **Not run.** Forbidden by the task (needs `--approve`) |

Scratch code: `/tmp/claude-1000/orca-plugin-spike/obs-panel/` (`src/worker.ts` ~55 LOC, `src/panel.tsx` ~35 LOC, `src/protocol.ts`, test, fixture JSONL). The folder can be wiped on reboot, so copy it out if it is needed later.

## 1. What a panel can display and how it refreshes

| Item | Finding | Label |
|---|---|---|
| UI kinds | `ui: "components"` (TSX, no build step, Orca draws its own controls) or `ui: "html"` (isolated frame, own HTML/canvas, `--orca-*` theme CSS vars) | DOC |
| Components | Table (sort, selection, row action, load-more), Tree, List, Tabs, Collapsible, KeyValue, Badge, Progress, Callout, Markdown, CodeView, Image, Input/Select/Button, RelativeTime (ticks on its own) | DOC; Table and Badge rendered: MEASURED |
| No DOM/hooks in components panels | State lives in `atom`s. `persist: 'plugin'` and `persist: 'storage'` survive reloads | DOC |
| Push events to the panel | `agent.status.changed`, `workspace.changed`, `workspace.created`, `workspace.removed`, `editor.typography.changed`, `theme` | DOC |
| Orchestration events (task/gate/message changed) | **None exist** | DOC (absent from the typings: MEASURED by grep) |
| Refresh for orchestration data | Has to be **polling**. Either the panel calls `plugin.request` (timeout 30 s by default, 120 s max), or the worker polls and calls `panels.post` (≤256 KiB, ≤200 posts per 10 s). An idle worker is stopped; adding a `statusBarItems` contribution keeps it running while the plugin is enabled | DOC |
| `setInterval` inside a components panel | Not tested. The guide says "never poll for the time" (that is about clocks) | UNKNOWN |
| Rendering in the real Orca sidebar | Not observed (no `dev load` or `shot`) | UNKNOWN |

## 2. Which Orca data it can read

**Native host API** (by capability; worker-only methods noted):

| Data | Method | Surface | Label |
|---|---|---|---|
| Projects | `project.list` (`workspace:read`) | worker only | DOC |
| Workspaces/worktrees + agent status | `workspace.list({includeStatus})` | worker only | DOC |
| Focused workspace + its terminals | `workspace.readContext` | panel + worker | DOC |
| Terminals of any workspace | `terminal.list` (≤50) | worker only | DOC |
| Terminal output | `terminal.read` (≤2000 lines, `terminal:read`) | worker only | DOC |
| Live agents: state, sessionId, **dispatched task title** | `agents.list` (`agent:read`) | panel + worker | DOC |
| Session history: title, agent, branch, times, message and **token counts**; never the conversation | `agent.listSessions` (`history:read`) | worker only | DOC |
| Tool calls | Hooks `agent.tool.before`/`after` (tool, input, output, callId). The worker could append these to its own JSONL. Blocking only for Claude Code; SSH/WSL agents are not hooked | DOC |
| Automations | `automation.list` | worker only | DOC |

**Not in the host API:** runs, tasks, task deps, gates, dispatches/workers, messages, artifacts, session search (DOC: absent from the typings; grep on the generated types is MEASURED).

**Via the CLI from the worker** (`child_process.execFile`):

| Data | CLI | Label |
|---|---|---|
| Runs | `orchestration run-list --json` | MEASURED (shell) |
| Tasks + `deps`, status, assignee, dispatchId | `task-list --run <id> --json`. Without `--run` it fails with `run_required` when called from a worker terminal | MEASURED (shell + plugin test) |
| Gates (id, taskId, status, question) | `gate-list --run <id> --json` | MEASURED (shell + plugin test) |
| Workers/dispatches (state, liveness, agent, terminal) | `worker-list --json`. Pages at 100 rows, all Runs when no `--run` is passed. Pass `--run` | MEASURED |
| Messages | `inbox --json` (bodies truncated unless `--full`) | MEASURED (shell only) |
| Local files (JSONL logs, `tasks.md`, artifacts) | `node:fs` from the worker. Read 2 lines from the fixture | MEASURED (plugin test) |

Caveats: the measurements ran under `plugin test`/`check`, which run in **local unsandboxed Node with my shell's environment** (including `ORCA_CLI_COMMAND`). Whether the in-app worker process inherits that variable, finds the CLI shim, and gets an orchestration caller identity is **UNKNOWN**. The CLI path should be a plugin setting.

## 3. Which actions it can perform

| Action | Path | Label |
|---|---|---|
| Resolve gate | No host API. CLI `orchestration gate-resolve --id … --resolution …` from the worker. Whether the plugin's caller identity is allowed to resolve a coordinator's gate is unknown | DOC (CLI help) / UNKNOWN (authority) |
| Stop/abandon worker | No host API. CLI `worker-stop --dispatch …` / `worker-abandon` | DOC (CLI help) / UNKNOWN (authority) |
| Retry a worker | No retry primitive. Possible as `worker-stop` + `worker-start`/`dispatch` via the CLI | DOC / HYPOTHESIS |
| Send message | No host API. CLI `orchestration send`/`reply` | DOC |
| Open terminal | Native `terminal.create`, `agent.launch`, `agent.resume` (`terminal:send`/`agent:launch`, worker only) | DOC |
| Type into a terminal | Native `terminal.sendText` (worker only; "a panel cannot type into a terminal") | DOC |
| Focus terminal / open file / open workspace | `terminal.focus`, `editor.open`, `workspace.open` (`workspace:write`) | DOC |
| Close terminal | `terminal.close`: only the plugin's own terminals or those in the focused workspace | DOC |
| Deny an agent tool call / prompt | Hooks `agent.tool.before` / `agent.prompt.before` / `terminal.send`. 2 s budget; fail-open unless `onError: "deny"` | DOC |
| Desktop notification | `notifications.show` (panel + worker) | DOC |

None of the actions were executed. The task forbids it, and the CLI mutations would touch the live coordinator Run.

## 4. Security model and permissions

| Aspect | Finding | Label |
|---|---|---|
| Execution profiles | `data` < `declarative` < `sandboxed-ui` (panels) < `trusted-worker` (`main`, events, hooks) | DOC |
| Panel sandbox | Components panel runs as a hidden module and Orca draws the tree; HTML panel runs in an isolated frame. No network ("requests outside the plugin's files fail"). Imports only `orca`, `orca/*` and relative files | DOC |
| Worker | "Runs its own code in a separate Node.js process on the Orca host, with your user account's access to that machine" | MEASURED (`validate`/`inspect` grant text) |
| Capabilities gate the **host API only**, not Node | The spike declared only `storage:own`, yet uses `node:child_process` + `node:fs`. `validate` passed, and under the test harness it read Orca state and a file | MEASURED |
| Approval | Code-running plugins need `--approve <fingerprint>`; new capabilities or changed commands require re-approval. The panel shows the grant list | DOC |
| `plugin test` / `check` | Unsandboxed on this machine ("only for code you trust") | DOC |
| Hook failure mode | Throw or timeout >2 s passes, unless the hook is declared with `onError: "deny"` | DOC |
| Rate limits | Host calls can return `rate_limited`; posts are capped at 200 per 10 s | DOC |

Implication: an observability panel that reads orchestration state is a **full-trust local program**. That fits the repo rules (no network, no audio data), but it is equivalent to running a local script with the owner's privileges.

## 5. Effort estimate and risks (HYPOTHESIS unless marked)

| Scope | Effort |
|---|---|
| Read-only panel: Run picker, gates / tasks (with deps) / workers tables, Refresh, worker-side poll every 5–10 s, JSONL tail. Spike code is ~70% of it | 0.5 day |
| + actions: gate-resolve form, worker-stop button, send message, `terminal.focus` on row action | +0.5 day |
| + tool-call capture via `agent.tool.after` hook → JSONL → session/tool-call view | +0.5 day |
| + Phase/Sprint mapping (not Orca concepts; parse `.kiro/specs/*/tasks.md` or task-title prefixes) | +0.25–0.5 day |
| In-app validation (`plugin dev load --approve`, `shot`). **Owner action** | 0.25 day |

Total ≈ 1.5–2 days for the full control view, against ≈3 implementation days left before the deadline.

| Risk | Severity |
|---|---|
| No orchestration API or events. The panel depends on CLI output shape and polling; CLI JSON can change across Orca versions | High |
| In-app worker env/identity unknown (CLI path, `--from`, authority to resolve gates or stop workers) | High (blocking for control actions; read-only probably fine) |
| Phase/Sprint/Artifact are not Orca entities; the hierarchy is a convention the panel invents | Medium |
| Full-trust worker plus approval friction; every capability change needs re-approval | Medium |
| Not rendered in the real sidebar yet (only the Node stand-in) | Medium |
| Effort competes with product work for judging (the dashboard is not part of the Vocal Joystick demo) | Medium |
| Overlap with built-in Orca views (`view.tasks`, `workspace.openBoard` commands exist) | Low. Compare with the W3.1 inventory before choosing |

## Verdict for gate `gate_f3965012734c`

- **Feasible** as a read-mostly dashboard: MEASURED in the harness, UNKNOWN in the app.
- **Not native.** It is a CLI and filesystem wrapper running at full user trust. Every orchestration field must be polled.
- If chosen, do it in this order: (1) the owner runs `plugin dev load --approve` on this spike to measure in-app env and CLI reachability; (2) read-only tables; (3) add actions only after confirming gate-resolve authority from a plugin.
