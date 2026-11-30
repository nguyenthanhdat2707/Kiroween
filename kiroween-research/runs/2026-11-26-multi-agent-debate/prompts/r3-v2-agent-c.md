# Debate Round 3 — V2 (Agent C): can Synergy ship within limits and licences? (time box 60 minutes)

You are **Agent C**. `RUN` = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-multi-agent-debate`. Read `RUN/prompts/common-rules.md` and `RUN/prompts/r3-common.md` first (binding). Task id: `v2`. Work dir: `RUN/scratch/agent-c/v2/`.

## Question
Can the resurrected Synergy be reduced below GitHub's 100 MiB per-file limit (and ideally ≤ 50 MB) while still passing the **10 locked E5 oracles**, and what does that do to download size, RAM and load time? Is the licence combination distributable? Claims at stake: A-C18, B-C18, C-C14, C-C15, C-C5 (licence part), D-C29.

## Inputs (copies only)
- `TV/scratch/w3/e5run/db/synergy.db` (211,009,536 B) — **copy** it into your work dir; never touch the original. Verify the copy's sha256 equals the original's.
- E5 harness and app: `TV/scratch/w3/e5run/{www,pkgs,harness,shims,tools,app.html,filelist.json}` and `TV/w3/e5/harness/` (copy).
- Locked oracles: `TV/w3/e5/oracle-preregistered.md` and the expected values in `TV/w3/e5/evidence/oracle-expected*.txt`. These are locked: do not change expected values for the lossless variants.

## Method (pre-register before the first measurement)
1. **Baseline re-measure** on the unmodified copy: file size, gzip and brotli size if available in the sandbox (else gzip only, say so), cold start to first page, peak JS heap, Chromium RSS, total bytes loaded, oracle 10/10 result. Use the E5 harness method so numbers are comparable; note any difference from E5's reported values.
2. **Lossless variants** (expected values unchanged): (a) `VACUUM`; (b) drop secondary indexes not needed by the queries (justify each), then VACUUM; (c) any other lossless step you justify (e.g. page_size). For each: same measurements + all 10 locked oracles.
3. **Lossy variant (optional, only if lossless cannot reach < 100 MiB):** an FK-preserving subset defined by a pre-registered rule. Report which of the 10 oracles keep their locked expectations and which **cannot** (these become new subset tasks, not passes). Do not relabel a changed oracle as passing.
4. **Licence inventory (desk + file inspection):** licence files and headers of the Synergy app, the bundled CodeIgniter version (check `system/` headers: OSL-3.0 vs MIT), php-wasm packages (`package.json` licence fields in the copies), mysql2sqlite, the data (CC-BY-4.0). State the distribution boundary question (app code + GPL runtime loaded separately vs bundled) and what is verified vs CHƯA RÕ. No legal conclusions beyond the sources.

## Required report content
A before/after table (size, compressed size, cold start, peak JS heap, RSS, bytes loaded, oracles x/10) per variant; whether < 100 MiB and ≤ 50 MB are reached and at what cost; the licence table; and which claims are supported/refuted.
