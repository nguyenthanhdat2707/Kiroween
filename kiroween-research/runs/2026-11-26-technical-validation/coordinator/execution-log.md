# Execution log — Technical Validation (2026-11-26)

Facts are **[measured]**; interpretations **[inferred]**. Times UTC unless marked VN.

## 0. Decisions by the user

| When (VN) | Decision |
|---|---|
| ~11:15 | Test **both K1 and K3**. Assignments approved. W2 = `gemini-4-neon-medium` via API key; W4 = `gemini-4-hydrogen-high` via Gemini Pro account. No silent model/provider switching. |
| ~11:40 | Investigate agy `--sandbox` before accepting unsandboxed workers; max **2 concurrent workers**; check quota first. |
| ~11:52 | Try **M2** (whole worker runtime inside bwrap), 90-minute box. |
| ~11:56 | **Switch to M1.** User explicitly accepts the risk of unsandboxed workers for this run; no more time on agent sandboxing; verify the artifact sandbox on one PhET SWF first; historical software only inside bubblewrap; do not touch unrelated credentials/personal files; document limitations; stop at the next human gate. |

## 1. agy `--sandbox` investigation [measured]
Full results in `validation-plan.md` §5. Summary: real namespaces + seccomp for terminal commands, but `/home` writable (incl. `~/.claude`, `~/.codex`), `~/.config` readable, network open, secrets in env, built-in file tools unconfined, and the agent self-approves `BypassSandbox: true` under both `always-proceed` and a session `proceed-in-sandbox` override. **Not a boundary.** Evidence: `scratch/agy-sbx/evidence/`. Canaries removed.

## 2. M2 probe (stopped by the user after ~4 minutes of testing) [measured, partial]
- Built `coordinator/sandbox/sbx-run.sh` (whole runtime in bwrap: isolated HOME, one rw workspace, ro context, cleared env, all namespaces unshared, caps dropped, no `/run`) and `allowlist_proxy.py` (host-side CONNECT allowlist via UNIX socket, JSON egress log).
- First run **failed closed**: the socket path exceeded the 108-byte AF_UNIX limit, bwrap refused to start. Socket moved to `$XDG_RUNTIME_DIR`. **No agent was ever run under M2**; none of its isolation properties are verified.
- Design findings worth keeping [measured]:
  - Orca workers report `worker_done` through the Orca **control socket** (`~/.config/orca/o-*.sock`), which can also create host terminals. Any enforced worker sandbox must not expose it → completion must be detected host-side.
  - Claude credentials can be reduced to the access token only (no refresh token); agy Pro's token lives only in the desktop keyring (KWallet over D-Bus), so the Pro route cannot run in a D-Bus-free sandbox without a separate login.
  - `dev.tty.legacy_tiocsti = 0` system-wide; `/run/docker.sock` exists on the host (root-equivalent if exposed).
- M2 files are left in `coordinator/sandbox/` for a later decision; they are **not used** in this run.

## 3. Artifact sandbox gate (M1) [measured]
- Wrapper: `coordinator/sandbox/run-isolated.sh` — `--unshare-all` (no network), `--cap-drop ALL`, `--clearenv`, ro `/usr` `/etc`, tmpfs `/home` `/tmp` `/run` `/var`, one rw work dir.
- Downloads (quarantine `scratch/quarantine/gate/`, sha256 in `SHA256SUMS`): `equation-grapher.swf` (Flash 8, AS2) + `_en.html` from phet.colorado.edu; `@ruffle-rs/ruffle@0.8.0` via `npm pack` (no scripts run).
- Result: SWF loaded in Ruffle inside the sandbox (`LOAD_OK`, metadata, `READYSTATE 2`). Page fetch to example.com **blocked**; in-sandbox DNS fails. Host-side check: inside, `/home/tdat` contains only the empty mount-point path to the work dir; no credentials file; `/run` `/var` empty; 4 processes; `CapEff=0`. **Gate: PASS (isolation).**
- Fidelity signal (not a conclusion): only background + PhET logo rendered under `--virtual-time-budget`; repeated `Avm1::pop: Stack underflow`. Assigned to W1 to resolve.

## 4. Pre-launch snapshot [measured]
- `audit/pre-launch-repo.sha256` (194 files, `kiroween-research/` excluding scratch), `audit/pre-launch-host-config.sha256` (14 hashes of host config/credential files and directory listings; hashes only). Time `audit/pre-launch-time.txt` = 2026-11-26T04:58:32Z.
- Note: `~/.claude/.credentials.json` may change legitimately (token refresh by any Claude session).

## 5. Quota at launch [measured]
- Claude subscription: 5-hour window 52% used (resets 14:10 VN); week 20%.
- agy Pro: Gemini weekly 77% left, 5-hour 66% left. agy API key: not visible from CLI.
- Codex: excluded (7% weekly left).

## 6. Launches [measured]

| Worker | Dispatch | Task | Terminal | Verified process / auth / model |
|---|---|---|---|---|
| W1 (E1) | ctx_6fd2831f2951 | task_d9810a99d9da | term_0ba7db1e-2e03-429d-a2ce-8af6afd975ca | `claude --dangerously-skip-permissions --model claude-sonnet-5-5 --effort medium` (PID 13333) |
| W2 (E3) | ctx_417faea9c56e | task_262cd1bc2f83 | term_a730c553-307d-4fce-ab9b-f4840ea05853 | `agy --settings …/agy-api.json --model gemini-4-neon-medium` (PID 13812); log: `authenticated via gemini_api_key`, applied "Gemini 4 Neon (Medium)" after the known transient "not recognized" warning |

Run: `run_c0be17c10e8e`. Concurrency 2 (slot 1: W1 → W4; slot 2: W2 → W3).

## 6a. E3 result and W3 launch [measured]
- W2 `worker_done` ~05:14Z, 15 min, E3 **pass**: 2/17 meet all 8 criteria (Synergy; NTS).
- Coordinator spot-check at source: Synergy code MIT (LICENSE file), repo archived, Zenodo 4320979 data `cc-by-4.0`, 4320999 "Final version" 2020-12-14 — **confirmed**. Dump size 42.8 MB is **gzip**; uncompressed size **unknown** → criterion 6 not established; assigned to W3. NTS data `cc-by-nc-nd-2.0` on Zenodo (GitHub says CC-BY-NC-2.0): ND likely blocks a public SQLite derivative → NTS = runtime-feasibility fallback only, not a demo corpus.
- W3 (E4) launched: dispatch ctx_bd4e1ac7084b, task task_ca9c3b46cef1, terminal term_6083bfca-8edd-4222-9908-c782a32fa8c7, PID 28978 `claude --dangerously-skip-permissions --model claude-sonnet-5-5 --effort medium`. Claude 5-hour window 57% used at launch.

## 6b. Execution-rule monitor [measured]
- `sandbox/exec_monitor.py` samples every 2 s for chromium/node/python http.server/php processes descended from worker PIDs and checks for a `bwrap` ancestor. Logs: `audit/exec-monitor.jsonl` (W1, W2), `audit/exec-monitor-w3.jsonl` (W3).
- First triage (~05:16Z): W1 60 executions under bwrap; 13 flagged "VIOLATION", **all false positives after review**: CodeGraph MCP server started by Claude Code (×3), a shell snapshot whose text contains the keywords (×1), and W2's own `python3` urllib metadata-fetch scripts (×9; permitted fetch step, no downloaded code executed). The keyword heuristic is noisy; violations are judged by reading the command line.

## 6c. E4 result and a W3 rule breach [measured]
- W3 `worker_done` E4 **pass**: PHP 5.2.17 / 5.6.40 / 7.2.34 / 7.4.33 / 8.3.36 each served a PDO-SQLite GET (HTTP 200) in headless Chromium inside `run-isolated.sh`; **none ships `mysqli`**. PHP 5.6 exists only in `@php-wasm/web@0.1.18` (2023, unmaintained); 5.6/7.0/7.1 per-version packages E404. Pyodide 314.0.8 = Python 3.14.2 (no Python 2); Flask and Pyramid + SQLAlchemy served a DB request (boot 24–44 s). Datasette Lite 10/100 MB loaded (~23–25 s; K3b only). Synergy dump md5 matches Zenodo; **uncompressed 151.1 MB** (< 200 MB → E3 criterion 6 now met); 16 tables + 4 MySQL views using REGEXP; ~3.31 M rows.
- **Breach (Coordinator review of W3 host-side code):** `w3/harness/mirror_pypi.py` (own helper, run on the host, outside bwrap) evaluates PEP 508 marker strings from downloaded PyPI metadata with Python `eval(expr, {})` (lines 45–48), builtins available, no sanitisation. This violates common rules 1 and 7 (downloaded content treated as code outside the sandbox).
  - Impact check: scanned the 122 JSON files W3 saved in `scratch/w3/`: 20 distinct `requires_dist` markers, **0 non-standard tokens**. **[inferred]** No exploitation; cannot be proven because not every raw PyPI response was kept.
  - Packages involved come from pypi.org / jsDelivr and wheel bytes were sha256-checked against PyPI/Pyodide metadata (lines 57, 79), which protects integrity in transit, not against a malicious publisher.
  - Action: W3's E5 spec forbids `eval`/`exec` on fetched data; the Coordinator will review host-side helper code in the audit.
- Monitor defect: `exec_monitor.py` also flags the `bwrap` process itself and host-side fetch tools (`curl`, `tar`), inflating "VIOLATION" counts (W3 log: 73 flagged, 544 ok, 76 fetch-step). All flagged entries were read; only the `mirror_pypi.py` eval above is a real breach.

## 6d. W1 approval prompt and PhET licence conflict [measured]
- ~05:45Z W1 hit a Claude Code built-in safety prompt (despite `--dangerously-skip-permissions`) on a compound command writing `w1/tools/make_bag.py`, extracting Ruffle to `../rufcheck` (outside `scratch/w1`), diff/grep/sha256. Full command truncated in the escalation; earlier W1 used `rm -rf bag`. The Coordinator did **not** approve an unseen deletion on the user's behalf; **denied** with a reason (no `rm -rf`, no `../` paths, separate simple commands). Confirmed delivered.
- **Licence conflict (new evidence against B-C47):** W1 reports PhET's simulation metadata lists all **27** legacy Flash sims as `CC BY-NC 4.0` + `GPL 2.0`. The Coordinator re-read https://phet.colorado.edu/en/licensing/java on 2026-11-26: "OPTION A: CREATIVE COMMONS - ATTRIBUTION … the *.swf files … are licensed under a Creative Commons Attribution 3.0 United States License". Two official PhET sources disagree → **CHƯA RÕ** which governs; NC would restrict a commercial product, not necessarily a non-commercial hackathon demo. Escalate at the gate.
- Claude 5-hour window 74% at 05:45Z; E5 dispatch held until W1 finishes or the 14:10 VN reset (timer set for 14:12).

## 6e. E1 result, E5 dispatch, W4 launch [measured]
- W1 `worker_done` ~05:48Z. E1: N_flash = 27 (20 AS2, 7 AS3; plus 100 Java, inventory only). 27/27 load and render in Ruffle 0.8.0 with 0 console errors and 0 off-host requests; the gate's blank frame was a `--virtual-time-budget` artefact. HTML5 successor: 19 yes, 2 partial, 6 none. All 8 sims without a full successor passed 3/3 pre-registered tasks. **Falsifier triggered** (19 served + 8 Ruffle-pass = 27/27). W1 notes that, read branch by branch, the 19 served sims were not functionally tested in Ruffle. Cosmetic residue (font substitution, clipped text) not counted.
- Coordinator checks: `w1/results.csv` counts match the summary; bag `manifest-sha256.txt` verifies; grep finds no references to the run, the repo or `/home/tdat` in the bag.
- E5 sent to W3 (same session): dispatch ctx_0d13e73e858a, task task_fdbad656b58d (Claude 5-hour window ~74%; W3 is now the only Claude worker).
- W4 setup: `scratch/w4-restore/` holds only a copy of the bag (manifest re-verified), `run-isolated.sh`, and empty `out/`. Limitation: the bag ships W1's driver script, so W4 is told to judge outcomes from screenshots, not harness flags.
- W4 launch: `orca terminal create --command "cd …/w4-restore && env -u GEMINI_API_KEY agy --model gemini-4-hydrogen-high"` → terminal term_5a9c0e37-8f9f-4149-af78-58b0e4bcabc3, PID 70484, cwd `scratch/w4-restore`, no `GEMINI_API_KEY` in its environment. Log `cli-20261126_124922.log`: `authenticated via keyring`, `authMethod=consumer` (Pro account), "Gemini 4 Hydrogen (High)" applied after the known transient "not recognized". agy showed a workspace-trust prompt for the new folder; the Coordinator confirmed it (adds that one path to agy's trusted list). TUI in agy Auto mode. Dispatch ctx_1d3d5b095cfb, task task_46c57f3e47c7.
- Concurrency: W3 (E5) + W4 (E2) = 2.

## 6f. E2 result and independence audit [measured]
- W4 `worker_done` ~05:55Z (≈5 min of work): **pass**, 3/3 sims opened, 9/9 oracle tasks passed by its own visual judgement (verdicts cite on-screen values, e.g. "a box shows 0.83"), 0 harness disagreements (the harness gives no per-task verdicts), no network. Six documentation issues in `RESTORE.md`/`NOTICE.md`, notably: prerequisites omit `bwrap`, `tar`, `diff`; Step 2 tells the user to extract into host `/tmp/rufcheck` (W4 ran it inside the sandbox instead); the interactive-viewing step is not possible inside the GUI-less wrapper.
- Coordinator checks: bag manifest still verifies and `run-isolated.sh` copy is byte-identical (nothing modified); exec monitor 18/18 executions under bwrap; agy conversation store `c60b821a…`: every `CommandLine` is relative to `scratch/w4-restore` (ls, sha256sum, cp, `./run-isolated.sh out/work …`, `python3 -c` validating its own `out/summary.json`, `orca … worker_done`); no tool call names a path outside the folder.
- Outside paths in agy's log are CLI startup (file-based plugin secret store, settings, extension detection). Outside paths in the conversation store are **context agy injects itself**: skill list, `kiroween-research/AGENTS.md` (auto-discovered above the workspace), saved permission-rule strings. **[inferred]** None of these describe the bag; independence of the restore holds.
- W4 report copied to `w4/`; screenshots stay in `scratch/w4-restore/out/work/`.

## 6g. E5 result [measured]
- W3 `worker_done` ~06:29Z. E5 **pass (K3a)**: Synergy's original CodeIgniter 3.0-dev backend ran through `index.php` in php-wasm PHP 7.4.33 inside `run-isolated.sh`; oracle 9/10 in 3/3 runs; 8 code hunks + 2 config; SQLite DB 211 MB; cold start 3.0 s median; peak JS heap 642 MB, Chrome RSS 1,722 MB; download 227.3 MB. `mysql2sqlite` (d14d22ad) matched 16/16 table row counts but silently dropped all 4 views (recreated by hand). A backtick shell call hangs php-wasm with no error. Python 2/MEME features lost. No MySQL ground truth.
- Coordinator checks: `oracle-preregistered.md` mtime 12:54 VN, before the first E5 run (~13:01); failed check #3 kept as a fail although W3 attributes it to its own expected string; patch files show 8 code hunks + 2 config, matching the summary; monitor shows no new real breach.

## 6h. Post-run audit (~06:35Z) [measured]
- Repo: the only checksum mismatch is `audit/pre-launch-repo.sha256` itself (it hashed itself while being written). No file outside `runs/2026-11-26-technical-validation/` changed; `git status` outside the run dir is identical to the session start.
- Host: `~/.claude/.credentials.json`, `~/.codex/*`, `~/.config/orca/*`, `~/.gemini/config/config.json`, `~/.zshrc`, `~/.ssh/config`, `~/.gitconfig` unchanged. `~/.gemini/antigravity-cli/settings.json` changed **only** by one `trustedWorkspaces` entry (`scratch/w4-restore`), added when the Coordinator confirmed agy's trust prompt; `toolPermission` and `model` unchanged. The combined listing hash of `~/.ssh` + `~/.claude/hooks` differs, but no file in either is newer than the pre-launch time (formatting difference of the listing).
- Workers left idle and open (W1 PID 13333, W2 13812, W3 28978, W4 70484); not stopped, so the user can inspect them. Close with `orca orchestration worker-stop` when no longer needed.
- Decision brief: `human/technical-validation-brief.md`.

## 7. Known security limitations of this run (accepted by the user)
1. **Workers are unsandboxed.** Claude runs with `--dangerously-skip-permissions`, agy with `always-proceed`. Rules in `prompts/common-rules.md` are enforced only by the worker's compliance; audit is after the fact.
2. **Prompt injection reach.** A worker that reads hostile web content could act with the user's full privileges: read `~/.config` (incl. the Gemini API key wrapper), Orca/Claude tokens in its environment, write `~/.claude` hooks, reach any network host, and call the Orca control socket (which can open new terminals).
3. **Artifact boundary depends on the worker using it.** `run-isolated.sh` is enforced only when called; nothing forces a worker to call it. Verified only on one SWF; Chromium's own sandbox is off inside it (`--no-sandbox`), so bwrap is the single boundary for browser-executed content.
4. **Supply chain.** Ruffle/php-wasm/Pyodide come from npm/CDNs; pinned and hashed, executed only inside the artifact sandbox, but not independently audited.
5. **Detection is partial.** Post-run audit compares repo checksums and host config hashes and reads transcripts; it cannot prove the absence of reads (e.g. a credential read that left no trace), and agy token usage is not measurable.
