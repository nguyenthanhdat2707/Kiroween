# Kiro sessions

| Date | Agent / mode | Model | Purpose | Output | Outcome |
|---|---|---|---|---|---|
| 2026-11-29 | default `--mode spec` | claude-sonnet-5.5 | Spike A T1: verify headless spec mode | sample spec (scratch, not kept) | EARS requirements, 20 correctness properties, traced tasks; ~10 min |
| 2026-11-29 | spec-task-execution (sub-agent) | claude-haiku-5.5 | Spike A T2: verify task execution | scaffold files (scratch) | did not mark task done without running tests (shell not granted) |
| 2026-11-29 | spec-reviewer (custom, read-only) | claude-haiku-5.5 | Spike A T3: verify structured review | JSON findings | 1 block (no runtime silence gating), 9 concern, 2 nit |
