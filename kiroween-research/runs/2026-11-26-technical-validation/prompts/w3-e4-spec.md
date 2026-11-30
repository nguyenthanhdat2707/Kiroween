You are worker W3 of run 2026-11-26-technical-validation. Experiment **E4: K3 browser-runtime feasibility**. Time box: 120 minutes. Worker name for paths: `w3`.

Read first (binding), and nothing else from the repo unless listed:
1. `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/AGENTS.md`
2. `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-technical-validation/prompts/common-rules.md`
3. `RUN/coordinator/validation-plan.md` §0, §2 (E4 only), §5, §6
4. `kiroween-research/runs/2026-11-26-mission-heritage-resurrection/cross-review/c-review.md` lines 100–104 and 232–236; `.../coordinator/architecture-tradeoffs.md` §5.
5. E3 result (candidate apps and their language versions): `RUN/w2/summary.json` and `RUN/w2/report.md`. TARGET RUNTIMES FROM E3: (1) PRIMARY — Synergy: PHP 5-era code (2014) on CodeIgniter 3.0-dev, MySQL (`mysqli`), uses `SQL_CALC_FOUND_ROWS`/`FOUND_ROWS()`/`CONCAT`. Source https://github.com/maehler/Synergy (MIT, archived), dump https://doi.org/10.5281/zenodo.4320979 (`synergy_db_20201214.sql.gz`, 42.8 MB gzip, CC-BY-4.0). (2) SECONDARY — NTS: Python 3.5–3.8, Pyramid + clld>=6.0 + SQLAlchemy (https://github.com/clld/nts, Apache-2.0); data licence CC-BY-NC(-ND) — runtime feasibility only, do not build a demo on its data. EXTRA MEASUREMENT (fetch step only, no execution): download the Synergy dump to quarantine, verify Zenodo's md5/size, and report the **uncompressed** size and table list (`zcat | grep -c 'CREATE TABLE'`, list table names, row-insert counts). This closes E3 criterion 6 (< 200 MB).

## Already verified (do not repeat)
- Artifact sandbox `RUN/coordinator/sandbox/run-isolated.sh` works with headless Chromium + a local `python3 -m http.server` on 127.0.0.1 inside it (see `RUN/scratch/quarantine/gate/gate.sh` for a working invocation). No network inside: fetch every package into `RUN/scratch/w3/quarantine/` first (`npm pack <pkg>@<exact>`, or `curl` of release archives).

## Questions (answer each with measurements)
1. **php-wasm:** which PHP versions are actually loadable in the browser today from published packages (`@php-wasm/web` / WordPress Playground builds, or other maintained php-wasm builds)? Test, at minimum, the oldest available and the version closest to the E3 target(s); report 5.6 / 7.0 / 7.4 / 8.x as available/unavailable with evidence (package listing or load result). For each loadable version run a ≤ 30-line PHP script that opens a SQLite DB via PDO, runs 3 queries and renders HTML.
2. **Pyodide:** which Python version is shipped; confirm whether Python 2 is unavailable (evidence). Serve one DB-backed request through a minimal Python-3 web framework of the kind E3 targets (e.g. Django or Flask, from Pyodide's package set or pure-Python wheels fetched to quarantine), over SQLite. Record boot time and peak JS heap (via `performance.memory` or CDP).
3. **Datasette Lite:** load a 10 MB and a 100 MB SQLite file you generate locally (synthetic, no personal data); record load time, peak memory, and timings for 5 queries.
4. Every measurement in headless Chromium inside `run-isolated.sh`; record Chromium version and package versions.

## Pass rule (pre-registered)
`status: pass` if at least one runtime matching an E3 target (same major language version, or a version the target app's code plausibly runs on — say which code changes that would require) boots **and** serves a DB-backed request in the browser. Otherwise `fail`. Keep the distinction explicit: "original backend in Wasm" (K3a) versus "data in Datasette Lite" (K3b).

Done means: report.md, summary.json (experiment `E4`), results.csv (one row per runtime × test), evidence/. `worker_done` gives: versions available, pass/fail per question, failures.
