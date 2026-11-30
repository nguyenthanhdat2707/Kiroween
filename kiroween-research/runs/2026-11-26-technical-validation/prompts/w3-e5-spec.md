Follow-up for W3 (same session). Experiment **E5: run Synergy's original backend in the browser**. Time box: 120 minutes. Outputs go to `RUN/w3/e5/` (report.md, summary.json with experiment `E5`, results.csv, evidence/) and binaries to `RUN/scratch/w3/`. `common-rules.md` still binds you, plus the new rule below.

## New rule (from the Coordinator's review of E4)
`w3/harness/mirror_pypi.py` ran Python `eval()` on marker strings from downloaded PyPI metadata, on the host. That broke common rules 1 and 7. From now on: **never `eval`/`exec`/`source`/`import` anything derived from fetched data on the host**. Host-side helpers may only download, hash, decompress and parse as data (json, csv, regex). Converters, PHP, SQL engines and anything from a downloaded archive run inside `run-isolated.sh`.

## Inputs
- Synergy source: Zenodo 4320999 (`maehler/Synergy-v1.0.0.zip`, MIT) — verify Zenodo checksum. Dump: already in your quarantine (md5 verified, 151.1 MB uncompressed, 16 tables + 4 views with REGEXP).
- Runtime from E4: prefer **PHP 7.4** (`@php-wasm/web-7-4@3.1.66`, maintained). Also try **PHP 5.6** (`@php-wasm/web@0.1.18`) only if 7.4 needs code changes that 5.6 would avoid. Record which.

## Method (pre-register before running)
1. **Write `e5/oracle-preregistered.md` first:** 10 representative Synergy pages/requests (gene lookup, network view, motif view, basket, home/search listing; skip MEME/Python-2 features and mark them `lost`). For each: request, expected observable result, and how the expected result is computed **independently of the app** (direct SQL on the converted SQLite DB inside the sandbox). Limitation to state: there is no MySQL ground truth (no MySQL server is approved).
2. **Convert the dump** MySQL → SQLite inside `run-isolated.sh`. Baseline = an existing converter (e.g. `mysql2sqlite` awk script at a pinned commit, fetched to quarantine). Record what the baseline gets wrong (views with REGEXP, engine options, escapes) and every manual fix. Verify: per-table row counts equal the dump's INSERT row counts.
3. **Run the original app** (CodeIgniter 3.0-dev) in php-wasm inside the sandbox with the SQLite DB. Keep the code changes minimal and record each as a unified diff in `e5/evidence/patches/` with a one-line reason: driver `mysqli`→`sqlite3`/`pdo`, `SQL_CALC_FOUND_ROWS`/`FOUND_ROWS()`, `CONCAT`, REGEXP (e.g. a SQLite user function), PHP-version fixes. **Each change is a fidelity loss**; count them.
4. Run the 10 oracle requests; save the HTML and a screenshot per request; compare with the expected results.
5. Measure: DB size after conversion, time to first page (cold), per-request time, browser memory (peak JS heap / Chrome RSS), total bytes the browser must download.

## Pass rule (pre-registered)
`pass` if ≥ 7/10 oracle requests return the expected result through the **original app code** (patched as recorded), with total patches ≤ 15 hunks outside config files. `fail` otherwise. Do not move features into new code to rescue a request. Report the K3a/K3b distinction: if the app cannot run but the data can be queried, say so; that is K3b, not a pass.

`worker_done`: pass/fail, oracle score, patch count, DB size, cold-start time, memory, failures.
