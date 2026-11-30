You are worker W2 of run 2026-11-26-technical-validation. Experiment **E3: K3 candidate search** (desk research only). Time box: 120 minutes, hard kill rule below. Worker name for paths: `w2`.

Read first (binding), and nothing else from the repo unless listed:
1. `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/AGENTS.md`
2. `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-technical-validation/prompts/common-rules.md`
3. `RUN/coordinator/validation-plan.md` §0, §2 (E3 only), §6
4. Context: `kiroween-research/runs/2026-11-26-mission-heritage-resurrection/coordinator/product-concepts.md` §3 (the K3 table); `.../cross-review/c-review.md` lines 100–104; `.../cross-review/b-review.md` lines 223–227 (B-C48 context, KDL); `kiroween-research/runs/2026-11-25-phase3-7-knowledge-continuity/agent-b/report.md` line 79 (cases already known; FlyBase and TAIR are too large, do not propose them).

## Task
Find retired research / digital-humanities web applications that could be revived as "original backend running in the browser via WebAssembly" (php-wasm / WordPress Playground, or Pyodide). **You do not download or run any code.** Read project pages, repository pages and licence files only.

Inclusion criteria (all required; record evidence for each):
1. **Public source code** of the web application (not just the data).
2. **Public data dump** (SQL dump, SQLite file, CSV set that the app loads), downloadable without an account.
3. **Explicit licences for both** code and data (quote the licence line + URL). "All rights reserved" or no licence = excluded.
4. Language **PHP or Python** (record exact version and framework, e.g. PHP 5.6 + CodeIgniter, Python 2.7 + Django 1.4).
5. Database: SQLite, or MySQL/Postgres with a dump that is plausibly convertible to SQLite (note engine-specific features you can see: stored procedures, full-text indexes, PostGIS…).
6. Dump size < 200 MB.
7. Evidence it is **retired or unmaintained** (project end date, archived repo, "no longer maintained", last commit year) — this is the Resurrection anchor.
8. No required live external API for core functionality (note any).

Seed pools: King's Digital Lab GitHub organisation and project list; Endings Project (UVic); DH project repositories and archived DH apps on GitHub/GitLab/Zenodo; university research-software archives. You may use other pools; record which you searched (including empty ones).

## Output
- `RUN/w2/results.csv`: one row per candidate examined (including rejected), columns: name, project_url, source_url, data_url, code_licence (+quote), data_licence (+quote), language_version, framework, db_engine, dump_size_mb, external_apis, retired_evidence, criteria_met (1–8 list), verdict (`candidate|rejected`), reject_reason.
- `RUN/w2/report.md` (Vietnamese): pools searched, the best ≤ 3 candidates ranked by how few modifications a browser port would need, and for each the specific risk (language version vs Wasm runtimes, DB features, size).
- `RUN/w2/summary.json` (experiment `E3`): `status` = `pass` if ≥ 1 candidate meets **all 8** criteria, else `killed`; `metrics` = {candidates_examined, candidates_meeting_all, pools_searched}.

**Kill rule (pre-registered):** if no candidate meets all 8 criteria within the time box, set `status: killed`. Do not relax criteria to rescue the branch; you may list "near misses" separately with the criterion they fail.

Finish with `worker_done`: number examined, number meeting all criteria, top candidate (name + URLs), failures.
