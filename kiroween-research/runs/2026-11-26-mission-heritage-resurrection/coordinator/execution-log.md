# Engineering Execution Log — Mission: Digital Heritage & Resurrection Platform

Measured facts are labelled **[measured]**; interpretations are labelled **[inferred]**. Plan: [`workflow-plan.md`](workflow-plan.md).

## 0. Stage 1 pre-launch

### Runtime and security re-check (2026-11-26, before launch) [measured]

- Orca 1.4.272. Settings read in read-only mode:
  - `agentPermissionDefault = full-access`;
  - `agentPermissionOverrides = {antigravity: own}`;
  - `agentCmdOverrides`: antigravity → `agy-api.sh`, claude → `claude-pro.sh`.

  **Unchanged since Phase 3.**
- Workers would run as Claude `--dangerously-skip-permissions`, Codex `--dangerously-bypass-approvals-and-sandbox` and agy `always-proceed`. No per-launch sandbox flag exists.
- No Phase 3 worker processes are still alive, so fresh sessions are guaranteed.
- **Model availability:** all three model and effort combinations were launched successfully in earlier phases:
  - C at high: Phase 1;
  - B at medium: Phase 3;
  - A as `gemini-4-neon-medium`: Phase 3, with a startup "not recognized" warning followed by "Gemini 4 Neon (Medium)" being applied.

  Availability is re-confirmed from /proc and logs after launch.
- **Unresolved risk (same as Phase 3):** a worker can read and write anything the user account can, reach the network, and use your credentials. Isolation is enforced by instructions plus a post-run audit. The audit cannot detect reads, network actions, or changes outside `kiroween-research/`.
- **New risk in this mission:** Agent C researches the replay and execution of untrusted historical content. The brief forbids running captures, crawlers, emulators or historical software in Stage 1, but that ban is enforced only by instructions.

### Safety gate decision

- **User decision: "Accept risk, scoped"** for Stage 1 only. The alternatives offered were: build a bwrap boundary first, or don't launch.

### Context selection [measured]

- See `workflow-plan.md` and `brief-stage1.md` §2: a shared core plus per-role prior research; earlier scores withheld.

## 1. Stage 1 launch

- Orca run `run_952206765e94`, launched 2026-11-26T02:38:41Z. Fresh workers, `--worktree current`, `--keep-open`. Raw launch responses are in `launch-{a,b,c}.json`.

| Agent | PID | Runtime args (from /proc) [measured] | Dispatch | Task | Terminal |
|---|---|---|---|---|---|
| A | 21339 | `agy --settings ~/.config/orca/agy-api.json --model gemini-4-neon-medium` | ctx_cd06952b65d6 | task_e6b460f1407b | term_b3fb2503-cdb6-4424-bfc1-3ab13e533ae7 |
| B | 21336 | `claude --dangerously-skip-permissions --model claude-sonnet-5-5 --effort medium` | ctx_4c6480b8d180 | task_7aaba427bd22 | term_60b9b6fb-148d-4fa7-8bc6-cc6f799be4c6 |
| C | 21372 | `codex --dangerously-bypass-approvals-and-sandbox -m gpt-6.1-sol -c model_reasoning_effort=high` | ctx_91ced28ce1a8 | task_bcdde0974e11 | term_b9b1e957-f2fb-4080-8b54-9339dd1a50a8 |

- C runs at high for the whole stage, because effort cannot change within a process. No Astra model and no extra-high effort.

## 2. Stage 1 failures and anomalies

- **Agent A model resolution [measured].** The startup sequence matches Phase 3: first `failed to apply model override: … not recognized`, then `Propagating selected model override … "Gemini 4 Neon (Medium)"`. A's JSON self-reports "Gemini 4 Neon (Medium)".
- **Fetch failures (self-reported):**
  - softwareheritage.org would not open for C (TLS error and timeout), so the seed is scored 0 and not evaluated; B could not open it either;
  - other failures: perma.cc, opencollective, Trove, UKWA, UNESCO, rhizome ArtBase, bbc.com, EaaSI and LoC pages;
  - oldweb.today returned an empty single-page-app shell.
- **Obsidian:** `../.obsidian/workspace.json` changed at 09:59:14 local time. The Obsidian app (pid 12104) is running on the vault, and no worker transcript or log mentions `.obsidian`. **[inferred]** The app wrote the file, not a worker.

## 3. Stage 1 results [measured]

| Agent | Wall time | Input tokens: total (cached / uncached) | Output tokens | Report words | Deliverables | Claims V/I/H/U | Refs: direct / snippet |
|---|---|---|---|---|---|---|---|
| A (agy, Neon medium) | ~11 min (02:38:41Z – done message 02:49:56Z) | not measurable | not measurable | 12,467 | A-E1..E3 | 14/4/0/0 | 29 / 6 |
| B (claude, medium) | 8 min 25 s (02:38:43Z – 02:47:08Z) | 4,857,983 (4,669,538 cache read + 188,369 cache write / 76 uncached) | 57,674 | 11,948 | B-M1..M5 | 19/24/2/1 | 26 / 19 |
| C (codex, **high**) | 20 min 30 s (02:38:47Z – 02:59:17Z) | 4,405,019 (4,226,432 cached / 178,587 uncached) | 52,103 (20,217 reasoning) | 12,040 | C-X1..X3, 3 Mermaid diagrams | 23/16/10/3 | 41 / 0 |

- **Integrity audit:**
  - the only pre-launch file that changed is this log;
  - no new files outside the agent folders except coordinator files;
  - no peer-folder path of this run appears in B's transcript, C's rollout or A's agy data;
  - C's scratch holds documentation fetch scripts and a finalize script, with no capture, crawler or emulator invocation (searched for `subprocess`, `os.system`, docker, qemu, warcio and browsertrix: none).
- Outputs frozen by hash in `s1-outputs.sha256`. All required headings and all four closing sections are present in every report.
- **Escalation:** none.

### Duplication check (mission §10) [measured, with limits]

- URL overlap in Stage 1, specialized:
  - pairwise 3 (A–B), 1 (A–C) and 1 (B–C) of about 42–45 URLs each;
  - one URL shared by all three: the DPC Handbook seed.
- Phase 3 baseline, identical briefs: pairwise 4, 3 and 2 of 37–48; two URLs shared by all three.
- **[inferred] URL overlap was already low in Phase 3**, so this metric **cannot** show that specialization reduced duplication. Phase 3 duplication was at the **case** level (Cohost, Mukurtu, PKP PN in all three), which URL counts do not capture. In Stage 1, the clear case-level overlap is Conifer's shutdown, cited independently by A and B. No claim is made that specialization caused lower duplication.

### Seed reference scores (calibration signal) [measured]

| Seed | A | B | C |
|---|---|---|---|
| DPC Handbook | 93 | 68 | 85 |
| Smithies et al. 2019 | 93 | 82 | — |
| WACZ spec | — | — | 95 |
| Software Heritage | — | not fetched | 0 (not opened) |
| Kiroween rules | — | 74 | — |

- **[inferred]** On the same source (DPC), the spread is 25 points. The direction (A highest) matches every earlier phase.

### Early convergence across domains [inferred, before cross-review]

- **All three:** the core storage and replay infrastructure exists (Wayback, WACZ/ReplayWeb, Ruffle, Flashpoint, EaaSI, IA software collection). Long-term cost is human labour, not bytes. A Resurrection anchor requires a specific retired technology at the centre of the demo.
- **B:** explorer demand is demonstrated only in general and already served by large free providers. The only reason not yet refuted for a new platform is **curated context and past-vs-present comparison built on existing archives** (B-C37, a hypothesis). Payers exist only on the capture side.
- **C cost model** (assumptions, not measurements; C-C31):
  - monthly totals for 100 artifacts are about USD 233 (X1), 287 (X2) and 410 (X3), against about USD 7,953 for continuously hosting 100 apps as dedicated tasks;
  - labour dominates (C-C32);
  - the continuous-hosting baseline assumes one dedicated task per app, and C notes that shared hosting would narrow the gap.
- **A:** users come to web archives mainly for targeted lookups and nostalgia play, not museum-style browsing. That is A's own counterevidence to A-E1.

## 4. Stage 2 launch

- **User decision: "Accept risk, scoped"** for Stage 2. Stage 1 outputs are frozen (`s1-outputs.sha256`).
- Sent 2026-11-26T03:01:28Z as follow-up dispatches on the same sessions. Effort is unchanged: A medium, B medium, C high.

| Agent | Follow-up dispatch | Task | Note |
|---|---|---|---|
| A | ctx_e0ef54021afe | task_4f0cd0b7287e | ready |
| B | ctx_d6e85f930c57 | task_aeaa2d102a5b | ready |
| C | ctx_4b87acd3e5cf | task_ed231237e23e | Orca returned `outcome_unknown` with `turn_start_unobserved` ("task typed in; don't resend"). Not resent. |

## 5. Stage 2 incident: Agent C (Codex) replaced by Claude [measured]

- **03:01:43Z:** 15 s after Orca typed C's Stage 2 brief, C's rollout shows `thread_settings_applied` with model `gpt-6-luna`, effort medium. Before that, the only `turn_context` was `gpt-6.1-sol` / high, so **Stage 1 ran on gpt-6.1-sol at high (confirmed)**.
- The brief was never submitted (prompt empty; Orca escalation `turn_start_unobserved`). The Codex footer showed "weekly limit: 7% left · resets 28 Nov 13:03".
- **[inferred, unconfirmed]** A near-quota model-switch prompt in the Codex TUI was accepted by the Enter that Orca sent.
- **User decision:** "using claude instead of codex, codex is going to done with quota".
- Actions:
  - `worker-stop --dispatch ctx_4b87acd3e5cf`; Orca closed C's Codex terminal (PTY killed);
  - launched a **fresh** Claude worker as Agent C's successor reviewer at 2026-11-26T03:05:54Z: dispatch `ctx_2a91e00b1caa`, task `task_ce940d7f95ac`, terminal `term_bf763e12-0f6f-435d-8d8c-eac133761ed1`, PID 55883, `claude --dangerously-skip-permissions --model claude-sonnet-5-5 --effort high`;
  - spec: `prompts/agent-c2-s2-crossreview-spec.md`, a successor framing in which changes to C's Stage 1 claims must be attributed.
- **Consequences for the learning objectives [inferred]:**
  - C's Stage 2 review is written by a different model and session than C's Stage 1 report. No context continuity, and the original author cannot defend its own positions.
  - Model diversity in Stage 2 drops to two families (Gemini, Claude ×2).
  - Model choice: `claude-sonnet-5-5` at high, keeping the mission's effort level for C. Opus was not used, to stay within the Claude Pro quota; this is the Coordinator's choice and was not asked.
  - Security scope: covered by the user's Stage 2 "Accept risk, scoped" approval. It is the same stage and the same constraints, with one replacement worker.

## 6. Concurrent session in the workspace [measured]

- PID 44088, `claude --dangerously-skip-permissions --model claude-sonnet-5-5`, started 09:57:15 local time from an Orca terminal shell. **Not launched by this Coordinator.** Its first prompt (02:58:29Z) is a user request about pushing the project to GitHub.
- The workspace root is now a git repository (`.git`, `.gitignore`, `LICENSE`, branch `main`, up to date with `origin/main`).
- **Audit impact:** file changes made by that session inside `kiroween-research/` would show up in this run's integrity audit and could not be attributed by checksum alone. The audit will check each changed file against both sessions' transcripts.

## 7. Stage 2 results [measured]

| Agent | Session | Wall time | Input tokens: total (cached / uncached) | Output | Questions answered | Conflicts raised (each with resolution) | Claims challenged | Own labels changed | Deliverables |
|---|---|---|---|---|---|---|---|---|---|
| A | same (agy, Neon medium) | ~4 min (03:01:28Z – files written 03:05) | not measurable | — | 7/7 | 6 | 4 (B-C20, B-C37, B-C39, C-C51) | 2 VERIFIED→INFERENCE (A-C12, A-C16) | A-E1 revised (by B), A-E2 revised (by C), **A-E3 withdrawn** (by B) |
| B | same (claude, medium) | 3 min 42 s (03:01:34Z – 03:05:16Z) | 3,810,844 (3,703,448 cache read + 107,367 cache write / 29) | 28,309 | 9/9 | 8 | 6 (A-C16, A-C9, A-C10, A-C15, C-C45, C-C31) | 1 INFERENCE→VERIFIED (B-C20) | M1–M3 kept; M4, M5 revised |
| C′ | **fresh** (claude, **high**), successor | 6 min 20 s (03:05:57Z – 03:12:17Z) | 4,130,825 (3,931,991 + 198,781 / 53) | 47,366 | 8/9 (A-Q7 partial: no Ruffle/CheerpJ compatibility rate exists) | 10 | 4 (A-C12, A-C9, B-C33, B-C36) | 0 (cost arithmetic rechecked) | X1, X2, X3 revised; X3 narrowed and out of hackathon scope |

- **Audit:**
  - Stage 1 outputs intact (`s1-outputs.sha256`);
  - the only pre-launch file that changed is this log;
  - new files outside `cross-review/` are coordinator files only;
  - no worker transcript contains a read of a peer's `cross-review/` file (C′ mentions them only to say it did not read them);
  - C′ made one HTTP `Range: bytes=0-99` header request to an archive.org WACZ file (N07). It describes this as a header check, not a capture. Allowed under the brief, which bans captures, crawlers and emulators.
- Outputs frozen in `s2-outputs.sha256`.

### Did cross-review produce meaningful improvements? [measured facts, inferred interpretation]

- **New evidence that changes options [measured]:**
  - B found that PhET's legacy SWF/JAR simulations are licensed CC BY 3.0 US (B-C47, opened directly), a lawful corpus of retired-runtime artifacts with HTML5 successors;
  - C′ found browser-side WebAssembly backends (WordPress Playground, Datasette Lite) that Stage 1 missed;
  - C′ found that Software Heritage does not ingest WACZ;
  - C′ found that the archive.org WACZ response has no CORS header, so a platform cannot replay directly from IA without its own copy or a proxy.
- **Scope reductions:** A-E3 withdrawn; C-X3 out of hackathon scope; C's continuous-hosting baseline demoted below KDL's shared static-host figure.
- **Label corrections:** A −2 VERIFIED, B +1 VERIFIED, C′ none.
- **Convergence without forcing:** all three independently list **A-E2 + B-M5/M3 + C-X2** and **A-E1 + B-M5/M3 + C-X1**. B and C′ add A-E3 + M3/M5 + X1, which A itself withdrew.
- **[inferred] Comparison with earlier phases:** A's self-correction is much smaller here (2 labels) than in Task B (24/27). A had fewer VERIFIED labels to defend (14), and its reviewers were from other domains, so they were less able to check A's heritage sources. **Specialization may weaken label-checking**, because nobody re-reads a domain's sources as closely as a same-domain peer. This is one observation, not a measured effect.

## 8. Stage 3: product convergence (Coordinator) [measured]

- Outputs:
  - `product-concepts.md`: K1, K2, K3, each with the 15 required fields;
  - `architecture-tradeoffs.md`;
  - `analysis/concept_scores.py` → `concept-scores.json`;
  - `human/product-decision-brief.md`: 1,817 words, written with better-writing.

  All claim IDs cited in the coordinator documents were checked against the agent files (0 missing), and all links resolve.
- **Rubric (single scorer, the Coordinator):** K1 62.0, K3 60.0, K2 52.0. All three pass the theme gate, K2 narrowly.
  - One-at-a-time weight swings: K1 leads in 15 of 16; K3 leads when theme is ×0.5.
  - Dirichlet (α = 40, N = 20,000, seed 20261126): K1 68%, K3 32%.
  - Perturbing low-confidence scores by ±1: K1 71%, K3 29%.
  - **[inferred]** K1 and K3 are not separable on the current evidence.
- **`progress/` updated**, as the mission requires: one entry appended to each of the three files, nothing deleted, backups in the session scratchpad.
- Escalation: none in this mission.

## 9. AI-engineering lessons from this mission

| Question (mission §10) | Answer | Basis |
|---|---|---|
| Why specialization | Requested by you. Phase 3 showed case-level duplication across identical briefs. | workflow-plan |
| Did specialization reduce duplication? | **Not shown.** URL overlap was already low in Phase 3 (2–4 shared), and here it was 1–3. Case-level overlap fell from three cases shared by all agents (Phase 3) to one (Conifer), but the topics differ, so this is not attributable. | §3 |
| Did cross-review improve the results? | **Yes [measured]:** new decisive evidence (PhET licence, browser-side backends, no CORS on IA WACZ), the 7,953 USD baseline demoted, and 1 experience plus 1 architecture taken out of scope. K1 and K3 exist because of Stage 2. | §7 |
| Agent disagreements | DPC seed scored 93/68/85; T2-like operating risk (M5 alone vs M5 + M3); C-X3's scope; A's "Authentic/Cấp 0" label (C′ K2). Resolved by proposals, with no forced consensus. | §3, cross-review §2 |
| Model and effort | C at high was used only in Stage 1 (20.5 min, 20k reasoning tokens). Stage 2's C′ was a Claude Sonnet successor at high effort because the Codex quota ran out. No evidence was collected on whether high effort improved C's quality; no medium baseline exists for this task. | §1, §5 |
| Tokens [measured] | Stage 1: B 4.86M input / 58k output; C 4.41M / 52k. Stage 2: B 3.81M / 28k; C′ 4.13M / 47k. A not measurable. Uncached input was below 200k for all measurable workers. | §3, §7 |
| Runtime security | Instructions-only isolation, approved per stage. Audits clean. A concurrent user session in the same workspace shows that checksum audits cannot attribute changes without transcripts. | §0, §6 |
| Harness improvements | (1) Check the provider quota before a dispatch: Codex silently switched model at 7% quota, and Orca's Enter probably accepted the switch. (2) agy should log the model per request. (3) A successor worker needs its own spec. (4) Specialized domains need a same-domain label check, because cross-domain reviewers re-check fewer sources. | §2, §5, §7 |

## 10. Exit

- **Stopped at the human decision gate.** No implementation, no commit, no push.
- Open decisions D1–D5 are in `human/product-decision-brief.md`.
- Kept open and idle: A (agy), B (claude) and C′ (claude). The Codex terminal was closed by `worker-stop`.
