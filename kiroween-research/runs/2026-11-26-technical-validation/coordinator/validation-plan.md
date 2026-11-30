# Technical Validation: execution plan (DRAFT, awaiting approval)

Prepared 2026-11-26 ~11:00 VN by the Coordinator. **No worker launched, nothing downloaded, nothing installed.**
Predecessor run: [`2026-11-26-mission-heritage-resurrection`](../../2026-11-26-mission-heritage-resurrection/human/product-decision-brief.md).

## 0. What this run must decide

The mission is approved. D1 (K1 vs K3) was never recorded as decided, and the predecessor run found K1 (62) and K3 (60) **not separable** on desk evidence. This run therefore validates the **load-bearing technical assumption of each concept in parallel**, so the next gate can choose a mechanism and an MVP from measured evidence instead of a single-scorer rubric.

| Concept | Load-bearing assumption | Source of the open question |
|---|---|---|
| K1 retired-runtime reading room | A meaningful share of PhET legacy sims is **not** already served (no HTML5 successor, not owner-served via CheerpJ) **and/or** runs incorrectly in Ruffle, so a fidelity card and package add value | C-C42 (UNKNOWN), C-C44 #2, B-V2, b-review conflict 5 |
| K1 | A package (originals + pinned Ruffle + manifest) is independently recoverable | C-C33, C-C44 #3 |
| K3 serverless afterlife | A real retired research app with **source + data + licence** exists and is SQLite-convertible | K3 precondition, B-V6, C-S2-C5 |
| K3 | Its **original backend** (not a re-port) runs client-side in Wasm (php-wasm / Pyodide) on the legacy language version | C-S2-C5 (PHP 5 UNKNOWN) |

## 1. Not repeated (already established)

- PhET licence (B-C47), Ruffle licence (B-C49), CheerpJ self-host limit (C-C14), WP Playground / Datasette Lite mechanism claims (C-S2-C4), IA WACZ no-CORS (C-S2-C3), SWH ignores WACZ (C-S2-C10), cost model (C-C31/32).
- K2, C-X3, WACZ closure test (C-C44 #1): out of scope (dropped in predecessor run).
- External demand tests V1/V3/V5: not technical; remain gated separately (D3).

## 2. Experiments

### E1 — K1 inventory + Ruffle residue (C-C44 #2 / B-V2)
- **Step 0 inventory (desk + index fetch):** enumerate PhET legacy sims; classify each as `flash-swf` / `java-jar` / other; for each, record HTML5 successor (yes/no/partial, URL) and whether PhET itself serves it today (HTML5, CheerpJ). Report population size N_flash.
- **Step 1 automated triage (all Flash sims, max 30):** fetch SWFs to quarantine; run each in pinned `ruffle-selfhosted` inside headless Chromium **inside bwrap, network unshared**, Ruffle `allowNetworking: "none"`. Capture: load success, console errors, Ruffle "unimplemented/stub" warnings, non-blank render after 10 s, attempted outbound requests, bytes, load time.
- **Step 2 functional check (subset ≤ 8, stratified by triage result):** 3 pre-registered tasks per sim derived from its teacher guide (e.g. move slider → value changes). Screenshot evidence per task. Record curator minutes per sim (feeds C-C44 #4 QA cost).
- **Metric:** residue = sims with *no HTML5 successor and not owner-served* + sims failing ≥1 core task in Ruffle.
- **Falsifier (inherited, pre-registered):** if ≥ 80% of Flash sims are already served by PhET **or** pass all core tasks in Ruffle, K1's "rescue function" claim is dropped; K1 survives only as explainer/comparison (weaker innovation).
- **Small-N rule:** if N_flash < 20, test the full population and report the count, not a percentage claim.
- Java JARs: inventory only. No local JVM, CheerpJ self-host not licensed (C-C14), and PhET already runs Java via CheerpJ; not re-tested.

### E2 — K1 independent recovery (C-C33 / C-C44 #3) — depends on E1
- Packager builds a BagIt bag for 3 sims (originals + pinned Ruffle build + manifest + sha256 + task oracle + README restore steps). No platform catalogue, no CDN.
- **A different model family, fresh session,** receives only the bag path, restores in bwrap with **network unshared**, runs the oracle tasks.
- **Pass:** all 3 sims open and ≥ 2/3 oracle tasks pass with zero network. **Fail:** drop the label "independently recoverable"; list missing bytes/steps.

### E3 — K3 candidate search (B-V6 for K3) — parallel, 0.5-day time box
- Find retired research/DH web apps with **public source + public data dump + explicit licences for both**, PHP or Python, DB SQLite or MySQL/Postgres with a convertible dump, size < 200 MB. Seed pools: King's Digital Lab GitHub, Endings Project, DH project repositories, Phase 3 lists (FlyBase/TAIR are too large; do not use).
- Output per candidate: URLs, licence quotes, language + version, framework, DB engine, dump size, external API dependencies, last commit date, "retired" evidence.
- **Kill rule:** no candidate meeting all criteria in 0.5 day → K3 branch stops (predecessor rule).

### E4 — K3 runtime feasibility probe — parallel with E3, generic, no candidate needed
- php-wasm / WordPress Playground: which PHP versions are actually loadable today (test 5.6, 7.0, 7.4, 8.x); run a 30-line PHP + PDO-SQLite script per version.
- Pyodide: Python version available (Python 2 is expected **unsupported**: verify); run a minimal Django or Flask + SQLite request through a service-worker-free harness; record boot time, memory.
- Datasette Lite with a 10 MB and 100 MB SQLite file: load time, peak memory, 5 queries.
- All inside headless Chromium in bwrap; network allowed **only** during the pinned package fetch step, unshared during execution.
- **Pass:** at least one legacy-relevant runtime (PHP ≤ 7.4 or a Python-3 framework version the candidates use) boots and serves a DB-backed request.
- **Distinction to keep:** "original backend in Wasm" (K3a, novel) vs "data ported into Datasette Lite" (K3b, existing tool use). K3b alone does not support K3's innovation score.

### E5 — K3 real-app run — conditional on E3 ≥ 1 candidate AND E4 pass
- Convert the candidate DB to SQLite (baseline: existing converter, e.g. mysql2sqlite); run the original app's backend in Wasm; oracle = row counts + 10 representative queries/pages compared with dump-side results.
- Record which modifications to the original code were required (each one is a fidelity loss).
- **No MySQL server container** unless separately approved (dependency + local state change).

### Deferred (not in this run unless asked)
- AI vs rule baseline for fidelity-card drafting (C-C40): needs E1 ground truth first; run after mechanism choice if Technical Implementation score matters.
- Security corpus test (C-C44 #5): only the outbound-request logging of E1/E4 is included.

## 3. Workers, models, dependencies

| Worker | Experiments | Agent / model / effort | Why this model | Starts |
|---|---|---|---|---|
| W1 | E1 | Claude `claude-sonnet-5-5`, medium | Harness engineering + bwrap; tokens measurable | T0 |
| W2 | E3 | agy `gemini-4-neon-medium`, **API-key route** (`~/.config/orca/agy-api.sh`) | Desk research, web reading; keeps Claude quota for engineering; different family | T0 |
| W3 | E4 | Claude `claude-sonnet-5-5`, medium | Wasm/browser engineering | T0 |
| W4 | E2 restore | agy `gemini-4-hydrogen-high`, **Gemini Pro account route** (`env -u GEMINI_API_KEY agy`), **fresh session** (user correction 2026-11-26) | Must be a different family and context from the packager (W1) | after E1 + bag built |
| W5 | E5 | Claude Sonnet medium (reuse W3 session) | Continuity with E4 harness | after E3 + E4 pass |
| Coordinator | gates, falsifier evaluation, audit, brief | this session | — | — |

- **agy model/route verification (2026-11-26 ~04:21Z, agy 1.5.17, `agy models`, read-only):**
  - Pro route (`env -u GEMINI_API_KEY agy`): log `authMethod=consumer` (Pro account). Lists `gemini-4-hydrogen-{low,medium,high,xhigh}`, Gemini 3.8 Flash, Claude 4.6, GPT-OSS. **No Neon** on this route.
  - API route (`agy-api.sh`): log `ChainedAuth: authenticated via gemini_api_key`. Lists `gemini-4-neon-medium` (and Hydrogen, Carbon, Argon…).
  - `GEMINI_API_KEY` is not set in the shell environment, so bare `agy` stays on the Pro account.
  - **Effort is encoded in the model ID** (`-high`, `-medium`); launch with `--model` only, **no `--effort`** (method verified in earlier runs). agy 1.5.17 now lists an `--effort` flag; untested and not used.
- **No silent switching (launch gate for W2 and W4):** immediately after each agy launch, check the new `cli-*.log` for (a) the auth line (`authMethod=consumer` for W4, `gemini_api_key` for W2) and (b) the applied model name ("Gemini 4 Hydrogen (High)" / "Gemini 4 Neon (Medium)"; the earlier "not recognized" warning followed by a correct apply is expected). Any mismatch, fallback, or quota error → stop that worker, report, wait for the user. No substitute model or provider.
- **W4 independence:** bag copied to an isolated directory under `scratch/w4-restore/` containing only the bag; W4's terminal starts with that directory as cwd; W4's spec names only that path. W1's report, logs and the plan are not given to W4. W4 is unsandboxed, so this is prompt-level isolation; after the run, the Coordinator checks W4's agy conversation log for reads outside the bag directory. Hydrogen is a different family from W1 (Claude).
- **Codex excluded:** 93% weekly used (7% left), resets **Sat 28/11 13:03 VN**; it silently switched model at this level last run. Not needed.
- **Opus not used:** Claude Pro quota preservation, as last run.
- **Quota UNKNOWN for Claude Pro and agy** (not exposed in logs). Measured last run: ~4M input (mostly cache) / 30–60k output per Claude worker stage.
- **User decisions 2026-11-26:** test both K1 and K3; assignments approved; **max 2 concurrent workers**. Order: slot 1 = W1 (E1) → W4 (E2); slot 2 = W2 (E3) → W3 (E4) only if E3 finds a candidate → W3 (E5). E3 runs before E4 because its kill rule can make E4 unnecessary.
- **Quota checked 2026-11-26 ~11:35 VN:** Claude subscription: 5-hour window 47% used (resets 14:09 VN), week 20% used (resets 30/11). agy Pro: Gemini weekly 74% left (resets 02/12), 5-hour 65% left (resets 14:35 VN). agy API key: not readable from the CLI (check AI Studio). Codex: 7% weekly left, excluded.
- Concurrency (superseded by the user decision above): max 3 workers (W1, W2, W3). RAM: 14 GB total, ~3 GB available now; 3 headless Chromium instances + agents is tight.

```
T0 ──► W1:E1 step0 ──► E1 step1 ──► E1 step2 ──► W1 builds bag ──► W4:E2 restore ─┐
T0 ──► W2:E3 (0.5 d, kill rule) ───────────────┐                                  ├─► Coordinator gate
T0 ──► W3:E4 ──────────────────────────────────┴─► (both pass?) W3:E5 ────────────┘
```

## 4. Minimum context per worker (no rankings, no scores, no other workers' outputs)

| Worker | Reads |
|---|---|
| All | `kiroween-research/AGENTS.md`; this plan §0, §2 (own experiment), §5, §6; own spec |
| W1 | b-review B-C47 paragraph + S2-R1/R2 rows; c-review §1 A-Q7 (residue) + K3 row; C-C42, C-C44, C-C33 paragraphs |
| W2 | product-concepts.md §3 (K3 table); c-review C-S2-C4/C5; B-C48 paragraph; Phase 3 B report line 79 (cases already known) |
| W3 | c-review C-S2-C4/C5 + N03–N05 rows; architecture-tradeoffs §5 (security) |
| W4 | **Only** the bag path and the restore instructions inside it. Nothing else (that is the test). |

## 5. Sandboxing and execution permissions (verified 2026-11-26 03:58Z)

- **agy `--sandbox` smoke test (2026-11-26 ~04:26–04:31Z, agy 1.5.17, both routes, canary files; evidence in `scratch/agy-sbx/evidence/`, canaries removed afterwards):**
  - Real OS sandbox for terminal commands: new user/mnt/net/pid namespaces, seccomp filter, NoNewPrivs, 4 visible processes; network only via a local proxy.
  - **Filesystem isolation is partial:** `/home` mounted **rw**; workspace rw; `~/Documents` (rest of repo), `.git`, `~/.zshrc`, `~/.ssh`, `~/.local/bin`, `~/.config` **ro**; `~/.aws`, `~/.docker`, `~/Downloads` hidden. **Writable inside the sandbox: `$HOME` top level, `~/.claude`, `~/.codex`, `~/.cache`, host `/tmp`.** **Readable: `~/.config`** (incl. `~/.config/orca/agy-api.sh` holding the Gemini API key), `~/.ssh`.
  - **Network: unrestricted** (example.com and registry.npmjs.org → 200). No domain allowlist by default.
  - **Secrets in the sandbox environment:** `GEMINI_API_KEY` (API route), `ORCA_AGENT_HOOK_TOKEN`, `ORCA_AGENT_LAUNCH_TOKEN`, `CLAUDE_CODE_MESSAGING_TOKEN`, `ANTIGRAVITY_CSRF_TOKEN` (names only were printed).
  - **Bypass is self-approved:** with the user's `toolPermission: always-proceed`, the agent retried a blocked write with `BypassSandbox: true`, no approval, and the write landed on the host. With a session-only `--settings '{"toolPermission":"proceed-in-sandbox"}'` in print mode, **the bypass also ran without approval** (interactive TUI behaviour untested).
  - **Built-in file tools are not sandboxed:** `read_file` / `write_file` read and wrote outside the workspace in both modes.
  - agy's safety monitor flagged the probing (`triggered=true`) but blocked nothing.
  - **Conclusion:** `--sandbox` is not a security boundary in this configuration; at most it reduces accidental writes. It does not change the worker risk acceptance.
- **Workers themselves run unsandboxed** (Orca `agentPermissionDefault = full-access`; no per-launch sandbox flag; agent CLIs never tested inside bwrap). Isolation of the worker is prompt-only, as in all earlier runs.
- **Artifact execution boundary, tested in scratch now:** bwrap 0.13.1, unprivileged userns on. Profile: ro `/usr` `/etc`, tmpfs `/home` and `/tmp`, single bind of the experiment dir, `--unshare-all`. Observed: `$HOME` hidden; DNS fails (no network); writes to `/usr` refused; headless Chromium renders a local file (`ok`).
- **Cost of the boundary:** Chromium runs with `--no-sandbox` inside bwrap, so Chromium's own renderer sandbox is off; bwrap is the only boundary. Nested Chromium sandbox under bwrap is untested.
- **Rules for workers:** every execution of downloaded SWF/JS/Wasm/PHP/Python happens inside that bwrap profile with network unshared. Fetching is a separate step with network on that writes only into `runs/2026-11-26-technical-validation/scratch/<worker>/quarantine/` (gitignored). No global or user-level installs (`npm -g`, `pip --user`, system packages). Pin every version and record sha256.
- **Allowed network destinations:** phet.colorado.edu (and its listed download hosts), registry.npmjs.org / GitHub releases for `ruffle-selfhosted`, `@php-wasm/*`, Pyodide/Datasette Lite assets, and E3 desk research pages. No crawlers. No uploads anywhere.
- **Write scope:** each worker writes only `runs/2026-11-26-technical-validation/<worker>/` and its scratch. Predecessor run is frozen (verify `s1/s2/s3-outputs.sha256` before and after).
- **Audit:** pre-launch checksum snapshot of `kiroween-research/`; post-run diff checked against worker transcripts (no concurrent session seen at planning time; the earlier A/B/C′ workers are no longer running; re-check before launch).

## 6. Output contract (every worker)

- `runs/2026-11-26-technical-validation/<worker>/report.md` (Vietnamese, per AGENTS.md) and `summary.json`.
- `summary.json` keys: `experiment`, `status` (`pass|fail|inconclusive|killed`), `falsifier_triggered` (bool), `metrics` (object, raw numbers), `population_n`, `sample_n`, `versions_pinned` (name→version→sha256), `network_destinations`, `deviations_from_plan`, `failures`, `time_minutes`.
- `results.csv` per artifact/runtime row; evidence screenshots/logs under `evidence/` (small) or `scratch/` (binaries).
- Every claim labelled ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ; measured numbers cite the evidence file.
- Stop and report (do not improvise) when: a plan assumption fails, a step needs a new install, network outside §5 is needed, or the time box ends.

## 7. Time budget

- Deadline 05/12/2026 05:00 VN (~8.7 days). Credits request deadline 02/12/2026 03:00 VN.
- Target: E1/E3/E4 within ~4–6 h; E2/E5 by end of 27/11 VN; decision gate morning 28/11 VN, leaving ~6.5 days to build.
- Predecessor kill rule kept: K1 with zero working artifact by end of day 2 → reduce scope.
