# Spike A — Kiro CLI capabilities (2026-11-29)

Environment: kiro-cli 3.7.1, engine v3, headless (`--no-interactive`), Free plan + 4,000 bonus credits, AWS Builder ID login, no API key, no Kiro IDE installed. Run in an isolated scratch workspace, visible Orca terminal "KIRO spike A".

| Test | Command (abridged) | Result |
|---|---|---|
| T1 spec mode | `kiro-cli chat --v3 --no-interactive --mode spec --model claude-sonnet-5.5 --trust-tools=read,write "<feature brief>"` | exit 0, ~10 min. `requirements.md` in EARS with glossary; `design.md` with 20 **correctness properties** each tagged `Validates: Requirements x.y` (a "Prework" tool derives them from acceptance criteria); `tasks.md` with property-test sub-tasks after each implementation sub-task. Asked for ≤10 tasks → 10 top-level tasks but 14 KB (bloat). Files in `sample-spec/`. |
| T2 task execution | same, `--model claude-haiku-5.5 "execute only the first task"` | exit 0. Built-in sub-agent `spec-task-execution` wrote scaffold files; `tasks.meta.json` recorded `executionHistory` + `pbtResults`. Shell not granted → it could not run tests and **left the task in progress**, saying so explicitly. |
| T3 custom read-only reviewer | `--agent spec-reviewer` (haiku, tools: read) | exit 0, valid JSON: 1 block, 9 concern, 2 nit, all with location/evidence/trigger/consequence (`t3-review.json`). The block is a real design gap: no runtime silence gating in the streaming pipeline. |
| Hook triggers | 14 probe hook files with candidate names | Fired: `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `PostFileSave`, `SubagentStop`, `Stop`, `SessionStart`. Did not fire: `FileSave`, `FileCreate`, `PreTaskExecution`, `PostTaskExecution`, `SessionEnd`, `PromptSubmit`, `AgentStop` (`hooks-fired.log`). |

Conclusions used for the build workflow:
- Property-based testing from EARS works in the **CLI** (docs table says IDE-only) → Kiro IDE not needed for the build.
- Per-task gate must hang on `SubagentStop`; file hooks only see Kiro's own edits → authoritative gate is the local `scripts/gate.sh`.
- Headless: permission `ask` = deny, so agent allow-lists define exactly what runs.
- Cheap reviewer (Haiku 0.06x) finds real defects → used for spec review and code review in the gate.
