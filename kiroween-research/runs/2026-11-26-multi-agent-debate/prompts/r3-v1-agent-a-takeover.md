# Debate Round 3 — V1 takeover (Agent A): does the Synergy recipe generalise? (time box 75 minutes)

You are **Agent A**. `RUN` = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-multi-agent-debate`. Read first (binding): `RUN/prompts/common-rules.md`, `RUN/prompts/r3-common.md`, and the original task `RUN/prompts/r3-v1-agent-d.md`.

## Why you
Agent D started V1 and stopped at ~00:23 VN when its model quota ran out. The user reassigned V1 to you. You continue D's experiment; you do not redesign it.

## What D already did (read, do not modify D's files)
- Pre-registration, **locked**: `RUN/agent-d/r3-v1-prereg.md` (written 00:20 VN, before any conversion or run). Its six live-derived oracles, patch policy and limits are binding for you. Do not change expected values.
- D's work dir: `RUN/scratch/agent-d/v1/` (source, converted DB, harness copied from E5, live captures in `live/`, first patched run in `results/`), downloads in `RUN/scratch/agent-d/quarantine/`.
- D's static finding: Kant uses PHP 8 functions (`str_contains`, `str_ends_with`) while the recipe runtime is php-wasm 7.4 → polyfill needed (allowed by D's patch policy as "polyfill API tương đương").

## Setup
1. `cp -a RUN/scratch/agent-d/v1 RUN/scratch/agent-a/v1` and work only in `RUN/scratch/agent-a/v1/` (your work dir for `run-isolated.sh`). Record sha256 of `db/kant.baseline.db` and the Zenodo files before you start; they must match D's prereg.
2. Write `RUN/agent-a/r3-v1-takeover.md` first: what you inherited, hashes checked, anything in D's partial results you will **not** reuse and why. Any deviation from D's prereg goes there as a dated "Deviation" section (D's file stays untouched).
3. Live site: D used about 8 of the 30 allowed requests. You may make **at most 10 more**, GET only, ≤ 1 request/second, only if an oracle capture is missing or unreadable. Prefer D's captures in `live/` and `quarantine/`.

## Then complete V1 exactly as specified in `r3-v1-agent-d.md`
Run in the sandbox, apply the minimum patches allowed by D's prereg, evaluate all six locked oracles (live-derived) and any SQL-derived checks D registered, count and classify hunks, and produce the step table (**REUSED unchanged / REUSED with changes / NEW manual work / NOT AUTOMATABLE**), timings, and the verdict on "the recipe generalises" including what n = 2 does not prove.

Outputs in `RUN/agent-a/`: `r3-v1-takeover.md`, `r3-v1-report.md`, `r3-v1-summary.json` (schema in `r3-common.md`; set `"executed_by": "A (takeover from D)"`), small evidence in `RUN/agent-a/r3-evidence/`. Finish with `worker_done`.
