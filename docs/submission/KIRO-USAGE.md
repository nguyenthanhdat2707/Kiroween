# How We Used Kiro — Vocal Joystick Web

> **Evidence boundary:** Every Kiro feature, agent, hook, run count, and failure below is taken directly from files on disk as of **2026-11-30 ~14:58+07:00**: `.kiro/`, `docs/BUILD-ROOM.md`, `docs/evidence/runs.jsonl`, `docs/evidence/kiro-ledger.jsonl`, `docs/evidence/kiro-sessions.md`, `docs/evidence/gates/`, and `docs/spec-debate/review*.json`. Note: `.kiro/specs/vocal-joystick/tasks.meta.json` does **not** exist on disk yet because production task execution (`tasks.md` 1–14) has not started at this snapshot.

---

## 1. Summary of Kiro Surfaces Used

We used **Kiro CLI (`kiro-cli 3.7.1`, engine v3)** in headless/CLI workflows orchestrated alongside our workspace (`docs/evidence/kiro-sessions.md`, `kiroween-research/runs/2026-11-29-research-driven/kiro-spike-a/REPORT.md`), using Claude models (`claude-sonnet-5.5` for specs/design/building, `claude-haiku-5.5` for cheap structured reviews and verification, per the owner model policy in `docs/BUILD-ROOM.md` line 128).

Specifically, we exercised five Kiro capabilities:
1. **Spec Mode (`--mode spec`)** — iterative EARS requirements, correctness properties, design contracts, and dependency-graphed task plans.
2. **Steering Files (`.kiro/steering/*.md`)** — shared project context read by both Kiro and non-Kiro agents (`AGENTS.md`).
3. **Custom Agents (`.kiro/agents/*.json`)** — **32** specialized JSON agent definitions with least-privilege tool/path permissions.
4. **Lifecycle Hooks (`.kiro/hooks/*.json`)** — automated session/task ledgering, sub-agent test execution, and TypeScript checking on save.
5. **Automated Quality Gate (`scripts/gate.sh`)** — embeds `kiro-cli --agent vj-code-review` as a mandatory step before any task can be marked `READY`.

---

## 2. Spec Mode: Drafts, Reviews, and Pivots

Kiro's `spec` mode (`requirements-first` workflow, `.kiro/specs/vocal-joystick/.config.kiro`, `specId: 91ae9ec8-5a48-4436-ba52-18316067e577`) drove all specification evolution:

| Stage / Run | Model | Outcome & Artifacts | Evidence |
|---|---|---|---|
| **Spike A T1** (2026-11-29) | `claude-sonnet-5.5` | Verified CLI `--mode spec` + property-based testing derivation ("Prework") worked without Kiro IDE; produced 20 properties in scratch (`sample-spec/`). | `kiro-spike-a/REPORT.md`, `docs/evidence/kiro-sessions.md` |
| **S2a Draft v0** (19:17–19:42) | `claude-sonnet-5.5` | Generated 12 requirements, **38 correctness properties**, 12 tasks (~120 KB; snapshot in `docs/evidence/raw/spec/draft-v0/`). | `docs/BUILD-ROOM.md` line 28 |
| **S2d Revise** (19:52–20:14) | `claude-sonnet-5.5` | Incorporated 5-seat debate synthesis (`docs/spec-debate/SYNTHESIS.md`) + `review0.json`; grew to 12 requirements, **45 properties**, 14 tasks (144 KB). | `docs/BUILD-ROOM.md` line 37 |
| **S-MM Multimodal Revise 1** (30/11 11:22–11:59) | `claude-sonnet-5.5` | Pivoted entire spec from voice-only to head-pointer + fused `ah`/`ee`/`oo` + Voice-Rest (`docs/spec-debate/MULTIMODAL-BRIEF.md`); 19 requirements, 38 properties, 14 tasks (133.7 KB). | `docs/evidence/runs.jsonl` #4, `docs/BUILD-ROOM.md` line 95 |
| **S-MM2 Multimodal Revise 2** (30/11 12:56–13:11) | `claude-sonnet-5.5` | Applied `review-mm.json` fixes + filter-tuning constants (`PROMPT-v2.md`); trimmed to **115,497 bytes** (`requirements.md` 45,044 B, `design.md` 42,482 B, `tasks.md` 27,971 B; snapshot `mm-rev1-snapshot`). | `docs/evidence/runs.jsonl` #6, `docs/BUILD-ROOM.md` line 105 |
| **S-MM3 Multimodal Revise 3** (30/11 14:53–in progress) | `claude-sonnet-5.5` | Launched in parallel to align spec with `ARCHITECTURE-v2.md` (`@vj/contracts`, `@vj/fusion`) and `clutch-undo/cd/findings.md`, targeting `≤ 90 KB` (`mm-rev2-snapshot`). | `docs/BUILD-ROOM.md` line 122, `docs/spec-debate/MULTIMODAL-REVISE3.md` |

---

## 3. Steering Files (`.kiro/steering/`)

Five steering files provide modular, conditional context across all Kiro sessions and non-Kiro workers (`AGENTS.md`):
- `product.md` (`inclusion: always`) — Resurrection framing, MVP scope, non-clinical disclaimer, spike baselines, deadline.
- `tech.md` (`inclusion: always`) — Strict TypeScript, Node 26, DSP parameters, Vite + Vitest + fast-check + Playwright fake-mic rules, no AWS / no audio egress.
- `structure.md` (`inclusion: always`) — Strict role-ownership matrix separating implementers (`src/`), Kiro `vj-test-builder` (`test/`, `e2e/`, `tools/harness/`), Kiro `vj-spec` (`.kiro/specs/`), and coordinator (`scripts/gate.sh`).
- `evidence.md` (`inclusion: auto`, `name: evidence`) — Requires every number to cite its source, enforces `location/evidence/trigger/consequence` on `block` findings, and forbids claiming Kiro features that did not run.
- `privacy.md` (`inclusion: fileMatch`, `fileMatchPattern: ["apps/**", "packages/**"]`) — Enforces in-browser-only audio/MFCC/profile handling whenever source files are touched.

---

## 4. Custom Agents (`.kiro/agents/` — 32 Defined)

We defined **32** custom Kiro agents in `.kiro/agents/*.json` with explicit permission deny/allow rules (blocking credential paths and restricting `fs_write` to each agent's owned directory):

### Build, Spec, Review & Test Agents (`vj-*`)
| Agent | Model | Role & Tools |
|---|---|---|
| `vj-spec-review` | `claude-haiku-5.5` | Read-only (`read`) reviewer of Kiro specs for testability, traceability, contradictions, and scope. |
| `vj-arch-review` | `claude-sonnet-5.5` | Read-only (`read`) Phase C architecture consistency reviewer (`ARCHITECTURE-v2.md` & `STACK.md`). |
| `vj-code-review` | `claude-haiku-5.5` | Read-only (`read`, `shell`) reviewer of git diffs against specs & steering inside `scripts/gate.sh`. |
| `vj-test-builder` | `claude-sonnet-5.5` | (`read`, `write`, `shell`) Owns property tests, unit tests, Playwright fake-mic harness, and Fitts/eval harnesses; forbidden from editing `src/`. |
| `vj-h4-builder` | `claude-sonnet-5.5` | (`read`, `write`) Built and iterated the throw-away `H4` multimodal test bench (`docs/experiments/h4/`) across v1, v2, v3, v3b, and v4. |
| `vj-debate-a11y` | `claude-sonnet-5.5` *(ran S2b on `grok-4.7`)* | (`read`, `write`, `web`) Spec debate Seat A: accessibility user advocate. |
| `vj-debate-judge` | `claude-haiku-5.5` | (`read`, `write`) Spec debate Seat E: Kiroween judge lens. |
| `vj-product-a11y` | `claude-sonnet-5.5` | (`read`, `write`) Phase C W1.3 product prototype critique (accessibility advocate). |
| `vj-product-judge` | `claude-haiku-5.5` | (`read`, `write`) Phase C W1.3 product prototype critique (Kiroween judge lens). |
| `vj-research-verify` | `claude-haiku-5.5` | (`read`, `write`, `web`) Phase I source verifier. |
| `vj-ai-critique` | `claude-sonnet-5.5` | (`read`, `write`, `web`) Independent AI-drawing research critic (`NO-GO` for NL drawing before deadline). |

### Research & Verification Agents (21 files in `.kiro/agents/`)
- **Kiro scouting & evidence audit (4):** `kiro-scout-k0` (`claude-sonnet-5.5`), `evidence-auditor-k2` (`claude-sonnet-5.5`, invokes `subagent/verifier-gpt` and `subagent/verifier-haiku`), `verifier-gpt` (`gpt-5.6-terra`), `verifier-haiku` (`claude-haiku-5.5`).
- **Filter-tuning & clutch/undo research (6):** `ft-kh`, `ft-ka` (`claude-sonnet-5.5`), `ft-kv` (`claude-haiku-5.5`); `cu-kc`, `cu-km` (`claude-sonnet-5.5`), `cu-kv` (`claude-haiku-5.5`).
- **Multimodal & earlier ideation rounds (11):** `mmvj-k1`, `mmvj-k2` (`claude-sonnet-5.5`), `mmvj-k3` (`claude-haiku-5.5`); `handsfree-k3` (`claude-sonnet-5.5`); `retriage-k4` (`claude-sonnet-5.5`); `research-k3` (`claude-sonnet-5.5`); `kindle-k1`, `research-e4`, `research-k1`, `research-r3`, `research-s3k` (`grok-4.7`).

---

## 5. Hooks (`.kiro/hooks/`) & Ledger Evidence

In Spike A (`kiro-spike-a/REPORT.md`), we probed 14 candidate trigger names on `kiro-cli 3.7.1` and confirmed 7 that fire (`UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `PostFileSave`, `SubagentStop`, `Stop`, `SessionStart`) while 7 others (`FileSave`, `PreTaskExecution`, `PostTaskExecution`, etc.) do not fire on CLI. Based on that evidence, we configured 3 hook files:

1. `vj-ledger.json` (`SessionStart`, `Stop` → `python3 scripts/hooks/ledger.py`) — Appends one JSON record per Kiro session start/stop to `docs/evidence/kiro-ledger.jsonl`.
2. `vj-task-tests-on-subagent-stop.json` (`SubagentStop` → `bash scripts/hooks/subagent-stop.sh`) — Runs fast tests after a Kiro sub-agent stops and logs to `kiro-ledger.jsonl`.
3. `vj-typecheck-on-save.json` (`PostFileSave`, matcher `\.(ts|tsx)$` → `bash scripts/hooks/typecheck.sh`) — Runs TypeScript check on Kiro `.ts`/`.tsx` edits.

**Verified ledger counts (`docs/evidence/kiro-ledger.jsonl`):** **91** logged events total — **36** `SessionStart`, **38** `Stop`, and **17** `SubagentStop` (all 17 on `feature-requirements-first-workflow`, recording `"note": "tests-skipped-no-install"` because `node_modules` is not installed yet).

---

## 6. Kiro Review Agents & Gate Script Verdicts

Every major spec, architecture, and prototype artifact went through read-only Kiro review agents returning structured `block | concern | nit` JSON (`docs/evidence/evidence.md`):

- `docs/spec-debate/review0.json` (`vj-spec-review`, `claude-haiku-5.5`): **verdict `block`** — 4 blocks, 5 concerns, 1 nit. Caught unsourced `Separability_Threshold`/`Confidence_Threshold`, proxy-passing R5.6/R5.7, and tasks inventing functions missing from `design.md`.
- `docs/spec-debate/review1.json` (`vj-spec-review`, `claude-haiku-5.5`): **verdict `block`** — 3 blocks, 3 concerns, 1 nit. Caught contradictory Fitts throughput formulas between `R10.4` and `design.md`, missing paired tests on Task 1, and unreachable Task 13 latency gate without owner fixtures.
- `docs/spec-debate/review-mm.json` (`vj-spec-review`, `claude-haiku-5.5`): **verdict `block`** — 1 block, 11 concerns, 1 nit. Caught a test-only `window.__vjProbe.replayHead` hook leaking into Day-2 slice acceptance, wrong arithmetic on "downward anchor" (neutral pitch `0°` was above vertical centre at `8/20` height), and misattributed parameter sources.
- `docs/clarification/architecture/review.json` (`vj-arch-review`, `claude-sonnet-5.5`): **verdict `block`** — 1 block, 7 concerns, 1 nit. Caught that `RawFrame` lacked a receipt timestamp before framing/MFCC, which would silently omit dominant DSP time from `processingMs`.
- `docs/clarification/architecture/review-v2.json` (`vj-arch-review`, `claude-sonnet-5.5`): **verdict `block`** — 2 blocks, 12 concerns, 1 nit. Caught package mismatch (`@vj/fusion` vs spec's `vj-vision`), unscoped `gate.sh` blocking Day-1 `READY`, and an unclosed session reducer. Both blocks drove immediate coordinator fixes (`ARCHITECTURE-v2.md` §3–5 and `scripts/gate_scope.py`).
- `docs/clarification/product/critique/{a11y,judge}.md` (`vj-product-a11y`, `vj-product-judge`): recommended building Concept 1 (VoiceDraw) and dropping Concept 2/3, flagging silence-gated dwell as top risk before `H2` even ran.
- `docs/evidence/gates/20261130T133900-3.2.json` (`scripts/gate.sh 3.2`): dry-run verdict **`NOT_READY`** (`scope: fail`, `paired_tests: fail`, `typecheck/unit_property: skipped`) — verifies the scoped gate fails cleanly when files and paired tests do not exist yet.

---

## 7. Run Counts (`docs/evidence/runs.jsonl` & `docs/BUILD-ROOM.md`)

`scripts/run-kiro.sh` tracks headless Kiro runs in `docs/evidence/runs.jsonl` (**12 completed runs**, all `exit: 0`, as of 2026-11-30 14:53):
- **`vj-h4-builder` (`claude-sonnet-5.5`):** **6** runs (`H4` bench v1, v2, v3 UI run 1, v3 UI run 2, v3b light theme, v4 run 2).
- **`vj-spec-review` (`claude-haiku-5.5`):** **3** runs (2 `P3` runner selftests, 1 multimodal spec review).
- **`spec` (`--mode spec`, `claude-sonnet-5.5`):** **2** runs (multimodal spec rev1 and rev2; rev3 `S-MM3` started at 14:53 and is not yet in `runs.jsonl`).
- **`vj-arch-review` (`claude-sonnet-5.5`):** **1** run (`review-v2.json`).

Prior to `scripts/run-kiro.sh` (introduced 2026-11-30 00:08), `docs/BUILD-ROOM.md` and `docs/evidence/kiro-sessions.md` also log **11+ Kiro sessions** across Spike A (3), spec draft/debate/revise (5), Phase C critiques/review (4, incl. 1 rerun), Phase I verification (`I3`), Phase AI critique (`A3`), plus **6** research runs (`ft-*`, `cu-*`).

---

## 8. What Did NOT Work (Honest Friction & Failures)

1. **Runner scope misunderstanding (`H4 v3` UI run 1, `docs/BUILD-ROOM.md` line 106):** Passing `--output docs/experiments/h4/style.css` caused `vj-h4-builder` to rewrite *only* `style.css`, leaving `index.html`/`app.js` unmatched. Fixed by explicitly clarifying in `PROMPT-v3-ui.md` that the runner's output path is only for reporting and launching run 2.
2. **Mid-run runner interruption (`H4 v4` run 1, `docs/BUILD-ROOM.md` line 133):** Editing `scripts/run-kiro.sh` while bash was executing it killed `H4 v4` run 1 mid-run (leaving partial edits in `app.js`/`mouth.js`/`history.js`); recovered cleanly with run 2 continuing from current files.
3. **Spec bloat despite explicit size limits:** Spec mode ignored target size constraints across three iterations — `120 KB` draft → `144 KB` rev1 (despite "shorter" instruction) → `133.7 KB` multimodal rev1 → `115.5 KB` multimodal rev2 vs `≤ 90 KB` target (`docs/BUILD-ROOM.md` lines 28, 37, 95, 105).
4. **Silent Orca task-update failures (`run-i3.sh`, `run-kiro.sh`):** Plain `orca terminal create` tabs lacked a bound Run (`run_required`), and an outdated coordinator handle caused `consumer_fenced` / `stable_pane_required` errors silently discarded to `/dev/null` (`BUILD-ROOM.md` lines 134, 139). Fixed by passing `--run` and `--from <current_coordinator>` and logging `TASK_UPDATE_FAILED`.
5. **Model & tool mismatch in research/critique:** `grok-4.7` was stopped after ~1 minute in `W1.3` (`vj-product-a11y`) and replaced by `claude-sonnet-5.5` (`BUILD-ROOM.md` line 52, owner rule restricting Kiro to Claude models); in `I3`, `vj-research-verify` (`claude-haiku-5.5`) could only fully verify **1/15** claims because Kiro could not read PDFs and hit ACM HTTP 403 (`BUILD-ROOM.md` line 64).
6. **Headless `vj-h4-builder` without shell (`H4 v4`):** Because `vj-h4-builder` had `tools: ["read", "write"]` only, it could not run Chromium or JS typechecks itself (`h4/README.md` "Chưa kiểm"), leaving runtime verification to the coordinator's Playwright smoke test and the owner's live test.
