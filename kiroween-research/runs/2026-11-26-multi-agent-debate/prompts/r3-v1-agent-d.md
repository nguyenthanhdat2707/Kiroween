# Debate Round 3 — V1 (Agent D): does the Synergy recipe generalise? (time box 90 minutes)

You are **Agent D**. `RUN` = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-multi-agent-debate`. Read `RUN/prompts/common-rules.md` and `RUN/prompts/r3-common.md` first (binding). Task id: `v1`. Work dir: `RUN/scratch/agent-d/v1/`.

## Question
Can the deterministic steps that resurrected Synergy (E5) resurrect a **second** PHP + MySQL application, Kant TSI, in the browser with php-wasm? Claims at stake: the shared "generalises beyond n = 1" hypothesis (A-C17, B-E1+, C-C24, D-E/D-C19), A-C13 and D-C25.

## Inputs
- Kant TSI on Zenodo record 22769366 (kant.sql ≈ 6 MB, src_package.zip ≈ 1.5 MB, CC-BY-4.0, per A-C17/C-C24). Verify the record, licence and file hashes yourself before use.
- The E5 recipe and evidence: `TV/w3/e5/report.md`, `TV/w3/e5/evidence/patches/README.md`, `TV/w3/e5/harness/`, `TV/scratch/w3/e5run/` (php-wasm packages in `pkgs/`, `tools/` incl. mysql2sqlite, `harness/`, `shims/`, `app.html`). Copy what you need into your work dir; never modify `TV/`.
- Runtime: the same `@php-wasm/web-7-4@3.1.66` as E5. Do not fetch a different runtime unless 7.4 is shown to be the blocker; then stop and report instead of switching.
- Live site urncts.eu as read-only ground truth: **≤ 30 page requests, ≤ 1 request/second, GET only, no forms, no logins.** Record every URL fetched.

## Method (pre-register before step 3)
1. Inventory the app: framework/version, PHP version hints, DB access layer, MySQL-specific SQL, shell calls (backtick/exec/popen/proc_open/system), external services, file writes. Static scan only (grep/read).
2. Pick ≤ 6 representative routes/pages; fetch their live versions (≤ 30 requests total) and pre-register observable oracles (strings, counts, row data) derived from the **live site**, plus SQL-derived expectations on the converted DB where the live data may differ (record any version drift between Zenodo dump and live data).
3. Convert the dump (sandbox) with the same mysql2sqlite; check row counts vs INSERT tuples; check views/triggers/procedures are not silently dropped.
4. Run the app in php-wasm 7.4 in headless Chromium (sandbox), apply the minimum patches, and evaluate the pre-registered oracles. Count patch hunks and classify each.

## Required report content
A table of **every step** with one of: **REUSED unchanged from Synergy**, **REUSED with changes** (say what), **NEW manual work**, **NOT AUTOMATABLE** (why). Also: patch hunks (count, category: mechanical SQL / shell / config / app-specific), time per step, oracle results (live-derived vs SQL-derived kept separate), and an explicit verdict: does this support or refute "the recipe generalises"? Also state what n = 2 does **not** prove.
