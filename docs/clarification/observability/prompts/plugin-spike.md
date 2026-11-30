# W3.2 — Orca plugin panel capability spike (Claude)

Read `docs/clarification/COMMON.md` (binding). Output: `docs/clarification/observability/plugin-spike.md`. Scratch work only in `/tmp/claude-1000/orca-plugin-spike/` (create it). **Do not install, enable or publish any plugin on the Orca host, do not change Orca settings**, do not run `orca open`.

Question: can an Orca plugin panel serve as the owner's central observability/control view for multi-agent work (Project → Phase → Sprint → Task → Session → Tool Call → Artifact)?
Use the Orca CLI resolved as `$ORCA_CLI_COMMAND` (never bare `orca`). Read `$ORCA_CLI_COMMAND skills list` / `skills get` for any plugin guide, `plugin create --help`, `plugin types`, `plugin validate/inspect/check --help`. Scaffold a minimal panel plugin in the scratch folder from a template and run `plugin validate` / `plugin check` (render locally). Read the generated typings to learn the panel API.
Report (MEASURED vs DOC vs UNKNOWN for each):
1. What a panel can display and how it refreshes (polling, events).
2. Which Orca data it can read: runs, tasks, task deps, gates, workers/dispatches, terminals, messages, artifacts, session search; and whether it can read local files (e.g. JSONL logs in the repo).
3. Which actions it can perform: resolve gates, stop/retry workers, send messages, open terminals.
4. Security model/sandbox and permissions.
5. Effort estimate to build a minimal "phase/task/worker/gate" panel; risks.
Time box 40 minutes.
