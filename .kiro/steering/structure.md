---
inclusion: always
---
# Structure and ownership

| Path | Content | Who may edit |
|---|---|---|
| `.kiro/specs/` | requirements / design / tasks | Kiro `vj-spec` only (others propose changes in `docs/spec-debate/`) |
| `.kiro/steering/`, `AGENTS.md` | shared context | Coordinator (Claude Code) after user approval |
| `packages/vj-dsp/src/`, `apps/web/src/` | app code | implementers (Claude Code / Codex workers via Orca) |
| `packages/*/test/`, `apps/web/e2e/`, `tools/harness/` | property tests, unit tests, browser harness, Fitts scorer | Kiro `vj-test-builder` only |
| `scripts/gate.sh` | local quality gate | Coordinator |
| `docs/evidence/` | review JSON, gate verdicts, Kiro session ledger | written by gate/review runs; never hand-edited |
| `infra/` | Vercel config notes, future AWS IaC | Coordinator |
| `kiroween-research/` | research archive (read-only reference) | nobody |

Rule: **whoever writes the implementation does not write or edit its tests.** A task is done only when `scripts/gate.sh` returns READY.
