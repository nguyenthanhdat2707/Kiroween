# Evidence

Machine-written records of how the product was specified, built, reviewed and verified. Do not hand-edit.

| Path | Written by | Content |
|---|---|---|
| `gates/*.json` | `scripts/gate.sh` | verdict READY/NOT_READY, per-step status and timing, git head, review counts |
| `reviews/*.json` | Kiro `vj-code-review` / `vj-spec-review` | findings (block/concern/nit with location, evidence, trigger, consequence) |
| `kiro-ledger.jsonl` | Kiro hooks (`SessionStart`, `Stop`, `SubagentStop`) | one line per Kiro session event, incl. test result after each task |
| `kiro-sessions.md` | coordinator | table of Kiro runs: agent, model, purpose, output, outcome |
| `raw/` | gate / runs | raw logs — **git-ignored** (large, contains machine paths) |

Also native to Kiro: `.kiro/specs/*/tasks.meta.json` (task execution history and property-test results).
