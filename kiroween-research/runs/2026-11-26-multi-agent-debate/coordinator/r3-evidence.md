# R3 evidence summary (Coordinator, 2026-11-27) — input for R4

Labels: **EXPERIMENT** = measured in R3 inside `run-isolated.sh`; **DESK** = reasoning over documents. Agreement among agents is not counted as evidence. Coordinator re-checks are marked ✔.

## V1 — Does the Synergy recipe generalise? (EXPERIMENT; started by D, completed by A after D's Codex quota ran out)
- Case: Kant TSI (Zenodo 22769366, CC-BY-4.0 record, source LICENSE MIT; **live** at urncts.eu, so not a retired app). Plain multi-entry PHP + PDO prepared statements + MySQL 8.0.45 dump, 9 tables, no views/triggers/procedures.
- Result (locked prereg by D, `agent-d/r3-v1-prereg.md`; report `agent-a/r3-v1-report.md`):
  - mysql2sqlite reused unchanged: 9/9 tables row-matched, no objects dropped.
  - Out of the box the E5 harness **failed 6/6** routes (HTTP 500): Synergy has one front controller; Kant has multiple entry scripts in subdirectories. Fixed by 2 **harness** changes (`php.chdir(scriptDir)`, `output_buffering=4096`), reusable for other PHP apps.
  - App changes: 1 config hunk (PDO DSN) + 1 code hunk (polyfill `str_contains`/`str_ends_with`; Kant uses PHP 8 APIs, runtime is 7.4).
  - Oracles: SQL-derived 6/6 pass, 3/3 runs. Live-derived 4/6 pass; #1 (text URNs 1,892 in dump vs 402 live) and #5 (firsturn) fail due to **Zenodo dump vs live data drift**. ✔ #5 re-checked: query `… text IS NOT NULL LIMIT 1` cannot return `…:1` from the dump because that row's `text` is NULL; live returns `…:1`, so live data differs. Residual: no `ORDER BY` → which child row is returned depends on engine row order (latent nondeterminism).
  - Weight: download 26.06 MB, cold start 429 ms, peak JS heap 26.4 MB, Chromium RSS 1,134 MB.
  - Step classification: reused unchanged (conversion, packages, server/driver scripts); reused with changes (DSN config, harness SAPI, evaluator semantics); new manual work (route selection, live ground truth, drift checks); **not automatable**: deciding which routes represent core value and whether a mismatch is drift or a conversion error.
  - Kant contains 3 other MySQL-specific queries outside the tested routes (untested).
- Bears on: generalisation hypothesis (all agents) → **supported for n = 2 at the "core mechanism" level**, with new harness work per app architecture. Not shown: other frameworks (WordPress/Laravel…), C extensions, writes/sessions, large DBs, a truly retired app, any user demand.
- Audit: all executions under `run-isolated.sh` (monitor 34 ok, 0 flagged); 0 extra live requests by A (D made ≈ 8); D's files untouched.

## V2 — Can Synergy ship within limits and licences? (EXPERIMENT + DESK, Agent C)
- No raw lossless variant < 100 MiB: VACUUM 210.4 MB; all secondary indexes dropped 137.2 MB (gene pages 20–30× slower).
- gzip at rest + in-browser DecompressionStream: **V2.gz 71.4 MB** (5 index drops, no slowdown, cold start +0.4 s) and V3.gz 54.6 MB both keep 9/10 locked oracles (only the known #3 spec error fails); unmodified DB gzip 76.5 MB (not browser-tested). ✔ sizes re-listed. **V2.gz was added post-hoc** (declared as deviation before measuring).
- ≤ 50 MB only via brotli (45.0 MB), browser decode untested. Peak RSS ≥ 1,342 MB in every variant.
- Claims: C-C14 "needs LFS/subset" **refuted** (limit real, gzip suffices); A-C18 "compression solves weight" **refuted** (bytes, not RAM); B-C18 subset **unresolved**.
- Licences (file inspection): app MIT; CodeIgniter system 168/168 files OSL-3.0 headers, 22 AFL-3.0 in application/, OSL text referenced but **absent**; @php-wasm GPL-2.0-or-later; mysql2sqlite MIT; data CC-BY-4.0. Distribution compatibility **CHƯA RÕ** (no legal conclusion).
- Audit: prereg written before the first measurement (only a schema read before) ✔; all executions sandboxed ✔.

## V4 — Value-First (E1+) vs Fidelity Ladder (E1) (DESK, Agent B)
- 18 cases (17 E3 + Synergy). Divergence 5/18 (final outcome 4/18). False success: E1 = 2 (Derrida: K3b loses Solr + IIIF; Synergy: MEME/size unresolved), E1+ = 0. E1+ routes AUTOTYP directly to K3b, requests missing artifacts for ECCE/TVOF. E1+ costs analysis on 12 hopeless cases unless retirement/rights/size gates run first.
- Caveats: value profiles built from READMEs/E5, not end-user evidence; profiles and evaluation written 7 s apart by the same model (weak blinding); B was already an E1+ proponent.
- Confirmation needs an experiment: operators/researchers choosing between Synergy K3a and K3b outputs (4–6 h).

## Not tested in R3 (carried to "next experiments")
- Wayback differential oracle for Synergy (V3; IA intermittently offline).
- Independent E2 restore of a Synergy package (all agents agree untested).
- AI vs deterministic ablation (patching, value identification, oracle writing).
- Real-network load times; brotli decode in browser; FK-preserving subset.
- User demand (H0) — no evidence in any round.

## Budget and incidents
- Tasks: 13 used (R1 5 incl. failed A launch, R2 4, R3 4 incl. D's interrupted V1 and A's takeover). R4 needs 4 → 17 total (user offered extra budget; takeover approved).
- D (Codex) hit the 5-hour quota at ~00:23 VN (resets 02:24 VN); the gpt-6-luna switch offer was not accepted. D's V1 dispatch remains open/unfinished.
