# Round 3 — Evidence verification (rules for V1, V2, V4)

`RUN/prompts/common-rules.md` still binds you. This file **adds** the rules for Round 3 and overrides rule 3 (no execution) only as stated here. Approved by the user on 2026-11-27.

`TV` = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-technical-validation` (earlier run; **read-only** for you).

## Execution boundary (V1, V2 only)
1. Every execution of downloaded or historical code or data tooling (php-wasm, Chromium, node scripts loading packages, the app's PHP, `sqlite3` on downloaded/converted DBs, mysql2sqlite/awk on dumps) runs **only** through:
   `RUN/coordinator/run-isolated.sh <your_work_dir> <command> [args]`
   - Verified by the Coordinator on 2026-11-27: no network (only `lo`), `/home` is an empty tmpfs except the work dir, no `~/.ssh`, `~/.claude`, `docker.sock`, cleared env, CapEff = 0. Writes outside the work dir land in a throwaway tmpfs.
   - Chromium inside needs `--no-sandbox --headless=new --user-data-dir=/tmp/h/chrome`. Start local HTTP servers inside the sandbox on 127.0.0.1.
   - Your work dir is `RUN/scratch/agent-<you>/<task>/`. Never pass a broad directory.
   - Do not edit `run-isolated.sh`.
2. Host-side steps allowed: `curl`/`wget` downloads into `RUN/scratch/agent-<you>/quarantine/`, `sha256sum`, `cp` from `TV/scratch/...` into your work dir, `tar`/`unzip`/`gunzip` **into a new directory**, reading files. No `eval`/`exec` of fetched content on the host, no `npm install`, no `pip`, no Docker, no package scripts.
3. Never modify anything under `TV/`. Work only on copies.
4. Do not contact authors or site owners. No form posts, no accounts.

## Evidence discipline
- **Pre-register** before measuring: write `RUN/agent-<you>/r3-<task>-prereg.md` (method, inputs with hashes, oracles/criteria, pass/fail rules) **before** the first measurement it governs. Do not edit it afterwards; append a dated "Deviation" section instead.
- Label every result **EXPERIMENT** (measured by you in this round, cite the evidence file) or **DESK** (reasoning over existing documents). Within each, keep the ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ labels.
- Agreement among agents is **not** evidence. Do not cite another agent's claim as support unless you re-checked it.
- Keep failures as failures. If the time box ends, stop and report what was measured.

## Output contract (in `RUN/agent-<you>/`)
- `r3-<task>-prereg.md`, `r3-<task>-report.md` (Vietnamese), `r3-<task>-summary.json`:
  `{task, status: "pass"|"fail"|"partial"|"inconclusive", evidence_type: "experiment"|"desk"|"mixed", metrics, claims_tested: [{claim_id, result: "supported"|"refuted"|"unresolved", evidence}], versions_pinned, network_destinations, deviations, failures, time_minutes}`.
- Small evidence (≤ 300 KB each) under `RUN/agent-<you>/r3-evidence/`; large files stay in `RUN/scratch/agent-<you>/`.
- Finish with `worker_done`: status, the one result that most changes the decision, and failures.
