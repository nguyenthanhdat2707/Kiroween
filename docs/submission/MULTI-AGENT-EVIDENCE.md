# Unbound: how Kiro and a multi-agent team built it (evidence report)

Purpose: the long-form answer behind the Devpost field "Explain how your project meets the main technology requirement". Every claim cites a file in this repository. Three labels are used throughout: **done** (ran and left evidence), **proposed** (written down, not built), **limit** (known weakness). Numbers come from the files named next to them. The process log is `docs/BUILD-ROOM.md`; the machine records are `docs/evidence/runs.jsonl` and `docs/evidence/kiro-ledger.jsonl`.

Counts below were taken on 2026-12-04 from the branch `docs/specs-evidence-submission`.

---

## 1. Who did what

| Actor | Models and effort as logged | Role in the project |
|---|---|---|
| **The owner (human)** | n/a | Approved every stage gate (⏸ in BUILD-ROOM), ran the live tests (H1, H2, H4), owns all commits and merges. Overrode agents when use disagreed with them. |
| **Orca** (orchestrator) | n/a | Runs, tasks, gates and workers; each launch recorded with model, effort and reason before it started. |
| **Claude Code** (coordinator) | n/a | Wrote `BUILD-ROOM.md`, prompts, debate syntheses and the gate script; made the calls the owner approved. |
| **Kiro CLI** (`kiro-cli 3.7.1`) | `claude-sonnet-5.5` (hard work), `claude-haiku-5.5` (reviews, verification) | Spec mode, 33 custom agents, 3 hooks, steering, the quality-gate code review, test writing, throw-away benches, and an independent auditor. See section 3. |
| **Codex** | `gpt-6.2-sol`, medium; high for architecture selection | `ARCHITECTURE-v2.md` and ADR-008..014, DSP and vision packages, scaffold, code review and fix verification. |
| **Claude workers** | `claude-sonnet-5.5` medium/low; `claude-opus-5.5` high once | Literature scans, prototypes, UI and calibration code; Opus acted as red-team judge in the v4 debate. |
| **agy (Antigravity)** | `gemini-4-hydrogen-high`, `gemini-4-neon-high/medium` | Concept generation, assisted-drawing scan, two red teams, a seven-journey flow review. A different model family on purpose. |
| **Other models** | `grok-4.7`, `gpt-5.6-terra` | Early research lanes; spec-debate seat A (replaced by Claude under the owner's 21:35 rule); `verifier-gpt` inside the Kiro auditor. |

`runs.jsonl` holds **56** headless Kiro runs between 2026-11-30 00:09 and 2026-12-02 13:30: `vj-test-builder` 36, `spec` 8, `vj-h4-builder` 7, `vj-spec-review` 3, `vj-arch-review` 1, `vj-code-review` 1. Exit codes: 53 × 0, 2 × 2, 1 × 124 (timeout). The hook ledger holds **423** events (243 Stop, 143 SessionStart, 37 SubagentStop) across 153 session ids from 2026-11-29 to 2026-12-04.

---

## 2. The pipeline, stage by stage

### 2.1 Research and idea selection (2026-11-21 to 11-29)
- **Done.** Eight broad and eighteen focused research cycles, with a hypothesis ledger of 41 hypotheses, 31 rejected, 10 "needs evidence", 0 strong as of 25/11 (`kiroween-research/progress/current-state.md`).
- **Done.** A multi-agent debate on 26-27/11 returned NO-GO 4/4 on an AI-pipeline hypothesis. An Opportunity Room on 27/11 listed 21 candidates, criticised by four agents from other model families: none good enough.
- **Done.** The final discovery run (`research-driven`, 29/11) built a catalog of **470 works** (26 fields, 6 languages, expired patents, grey literature) plus 23 summary cards. Three raters from different model families cut 319 items to 42 to 18 cards: **0 STRONG, 6 CONDITIONAL**, with Vocal Joystick on the web first (`runs/2026-11-29-research-driven/research-room.md`). A DSP spike and a Codex re-rank followed (36/50, condition: live test of real voice at or above 85%).
- **Cross-check that changed a decision.** In the Kindle deep-research run, five research agents agreed Kindle was not an opportunity. Then a Kiro auditor (Sonnet 5.5 parent, two parallel sub-agents on `gpt-5.6-terra` and `claude-haiku-5.5` that could not see each other) checked 9 claims in about 6 minutes, rejected the absolute form of one claim, and found a source gap another agent missed (`kindle-deep-research/kindle-room.md`, `k2/audit.md`, `verifier-gpt.md`, `verifier-haiku.md`).

### 2.2 Specification (Kiro spec mode) and the five-seat debate
- **Done.** `.kiro/specs/vocal-joystick` (`specId 91ae9ec8…`, workflow `requirements-first`). Draft v0: 12 requirements, 38 correctness properties, 12 tasks, about 120 KB. Kiro's own `vj-spec-review` (haiku) blocked it at once: 4 blocks, 5 concerns, 1 nit (`docs/spec-debate/review0.json`).
- **Done.** A five-seat debate, two rounds, five different routes: seat A accessibility advocate (Kiro `vj-debate-a11y`), B DSP (Codex), C architecture (Claude Sonnet), D design (agy Gemini), E Kiroween-judge lens (Kiro `vj-debate-judge`, haiku). Round 1 blocks: 2, 2, 3, 3, 1. Rule: a change is adopted only when **three or more seats** back it in round 2 and none blocks it. Result: **14 adopted changes (S1-S14), 6 coordinator decisions, 2 owner questions** (`docs/spec-debate/SYNTHESIS.md`).
- **Done.** Kiro spec mode revised the spec to 12 requirements, 45 properties, 14 tasks (144 KB). The reviewer blocked again: 3 blocks, 3 concerns (`review1.json`).
- **Done.** After the owner's live tests (section 4), spec mode ran three more times for the multimodal pivot (S-MM, S-MM2, S-MM3). The current spec holds 25 requirements, 59 distinct property references and 22 tasks.

### 2.3 Clarify, design and interaction research (11-29 to 11-30)
- **Done.** Phase C ran parallel tracks: agy produced three product concepts; Codex wrote a stack proposal and seven ADRs; a Claude worker built three prototypes (27/27 headless journey checks); Kiro `vj-arch-review` and `vj-product-a11y` / `vj-product-judge` critiqued them.
- **Done.** Phase I (interaction research) used Claude for lineage reading (7 primary PDFs), agy for assisted-drawing mechanisms (16 found), Kiro `vj-research-verify` for checking, and Codex for critique. Kiro could fully verify only **1 of 15** claims (10 partly, 4 unchecked) because it could not read PDFs and hit an HTTP 403; the coordinator re-checked the two decision-critical claims itself (BUILD-ROOM, I3).
- **Done.** Two direction rounds, then filter-tuning (6 agents) and clutch/undo (6 agents) rounds, mixing Claude, Codex, agy and Kiro. Output: `final-design.md`. The owner chose Codex's proposal that `ee` locks the cursor.
- **Done.** `ARCHITECTURE-v2.md` (Codex, high) went to Kiro `vj-arch-review`, which blocked it twice and added 12 concerns (15 findings in all, `docs/clarification/architecture/review-v2.json`). Codex revised against all 15.

### 2.4 Build and test
- **Done.** Rule in `.kiro/steering/structure.md`: **whoever writes the implementation does not write its tests.** The Day-1 build waves ran Codex and Claude workers in parallel with disjoint file ownership (`docs/build/prompts/`, BUILD-ROOM 30/11). The Kiro `vj-test-builder` agent wrote the tests (36 of 56 recorded runs).
- **Done.** `scripts/gate.sh` checks scope (changed files inside the task's `Owns:`), paired tests, typecheck, tests, a browser run, then a Kiro `vj-code-review`. Verdicts: `docs/evidence/gates/` (36 files).
- **Done.** The repository now has 108 test and spec files (Vitest, fast-check, Playwright).
- **Done, last two days.** The final features (Telegram sender, Excalidraw export, pop-up, voice "send drawing", favicon) were written in a Kiro CLI session on `claude-sonnet-5.5`, with `vj-test-builder` writing their tests (hook ledger up to 2026-12-04 19:35).

---

## 3. What Kiro did, and what it gave us

| Kiro feature | Evidence it ran | Concrete value |
|---|---|---|
| **Spec mode** | `.kiro/specs/vocal-joystick/` (requirements 77 KB, design 96 KB, tasks 52 KB); 8 spec runs in `runs.jsonl` | Let us change direction several times (voice-only, then multimodal head and voice, then eye control) without losing track of why. 59 correctness properties became test targets. |
| **Steering (5 files)** | `.kiro/steering/{product,tech,structure,privacy,evidence}.md`; `AGENTS.md` | One context for Kiro, Codex, Claude and agy. `structure.md` enforced the implementer/tester split. `privacy.md` kept audio and camera data on the device. `evidence.md` forced every number to cite a source. |
| **Custom agents (33)** | `.kiro/agents/*.json`, least-privilege tool and path limits | Reviewers could not edit code; the test builder could not edit `src`. Separate agents for spec review, architecture review, code review, debate seats, verification, benches. |
| **Hooks (3)** | `.kiro/hooks/`; 423 ledger events | An audit trail of every Kiro session and sub-agent stop, plus a TypeScript check on save. We probed 14 trigger names on the CLI; 7 fire, and our three hook files use four of them (SessionStart, Stop, SubagentStop, PostFileSave). |
| **Code review in the gate** | `docs/evidence/reviews/` (9 JSON) | See section 4: it found a real bug that the tests did not. |
| **Property-based tests** | `packages/*/test`, `apps/web/e2e/unit` | Properties from the spec became fast-check tests with fixed seeds. |
| **Independent auditor** | `kindle-room.md`, `k2/` | Two sub-agents from different model families checked each other's blind spots. |

**Proposed or not used:** MCP servers and Powers are not part of the project's workflow. Kiro's native `tasks.meta.json` task tracker was never produced (the `[x]` boxes in `tasks.md` are empty: we tracked "done" in the gate files instead). We used Kiro CLI, not the IDE.

---

## 4. Where agents disagreed, and what changed

1. **The first test killed our own plan (human beats agent).** The DSP spike promised 98.6% accuracy offline on 93 speakers (and 93.6% / 43 ms in a headless browser). Live on the owner's laptop, `H1 v2` showed 99.3% on voiced frames (1,121) but 74.7% of 4,432 frames gated out, and the owner's throat was hoarse in about five minutes. `H2` dwell clicking produced 3 intended and 10 accidental selections in 11 trials. We scrapped voice-only steering and ran the multimodal redesign (`docs/BUILD-ROOM.md`, `docs/experiments/h1/`, `h2h3/`).
2. **Five seats, different answers.** Speed range: seat A wanted 6 dB fixed, seat B wanted it tuned. Fitts benchmark: B said P1, C/D/E said P0. Dwell navigation: A and E P0, C P1. The coordinator decided each with a written reason (`SYNTHESIS.md`). Seat E (judge lens) scored Potential Impact about 4/10 without a second user; the answer was honest framing, not hiding it.
3. **A reviewer overruled four seats by reading the code.** In the v4 debate (`docs/spec-debate/v4/TOM-TAT.md`), seat 5 (Claude Opus 5.5 high) read the other four answers against the source and marked three claims false: that Voice-Rest was a no-voice fallback (the app recognised no jaw gesture), that lock paused strokes (lock was not wired), and that the eraser broke undo (strokes are redrawn from a list). It also went against all four on blinking and found three bugs in the lock.
4. **Blinking: rejected, then adopted, then frozen.** The v3 debate rejected eye-blink commands because natural blinking is 10-20 times per minute (`TOM-TAT-DEBATE-V3.md`). The owner then proposed a deliberate-blink confirm (`proposal-blink-confirm.md`). Debate v5 made a wink the click; use made it a **held** closure with a bar (0.5 s), left eye for undo (`docs/INTERACTION-FROZEN.md`).
5. **Kiro review caught a real bug the tests missed.** Gate review of task 4.2 blocked `packages/vj-fusion/src/fusion.ts`: the factory never received the mouth profile, so every `ah` would be rejected as "no mouth". The tests had covered only the inner function. Fix by Codex plus a factory-level test by Kiro (`docs/evidence/reviews/20261130T154935-4.2.json`, then `T155932`). Across the nine review files, **five ended in a block and four in a pass**. Other blocks were process findings (files changed outside the task's `Owns:`). Two blocks in the 4.1/4.2 run were our own mistake (a wrong `GATE_HEAD` range), not defects in the code (BUILD-ROOM, 30/11 16:30).
6. **Kiro blocked Codex's architecture.** Review of `ARCHITECTURE-v2.md` found the fusion package contradicted the spec, the gate was unscoped, and `RawFrame` lacked a receipt timestamp that would have hidden most DSP time. Codex revised all 15 findings; the coordinator rewrote the gate (`scripts/gate_scope.py`).
7. **Three models reviewed and verified one another's code.** Codex's v4 review reproduced **3 blocks and 3 concerns** with read-only probes (a dead pointer after face loss, a lost canvas range after unlock, speech-induced stroke tails). Fixes followed. Codex's verification: **5 fixed, 1 partial, 1 new concern** (unlock could jump after a clamped aim). agy's seven-journey review of the same build found **24 findings (6 block, 13 concern, 5 nit)**, including a soft-lock in Words mode (`docs/evidence/reviews/`).
8. **An implementer refused to diverge.** The Codex DSP worker filed two spec proposals instead of changing behaviour; the coordinator decided (`DECISION-dsp-day1.md`) and Kiro amended the spec.
9. **Research cross-checks killed ideas.** The Kindle auditor narrowed a claim; an earlier technical check showed a "rescue" claim false because Ruffle ran all 27 simulations; the independent AI-drawing critique returned **NO-GO for natural-language drawing before the deadline** (`docs/ai-drawing-research/BAO-CAO.md`). We shipped a closed command grammar instead.
10. **Human live use overruled agents again, late.** The owner's v5 decision overrode the seat-5 schedule cuts. On 2026-12-04 the owner's live test showed "command not supported" for the new spoken "send drawing" command: an agent had inserted the handler into the wrong branch. Fixed in the same session; the fix was typechecked and the intent parse unit-tested, but not re-run on a live microphone when this was written.
11. **A spec conflict was raised, not buried.** Sending a picture to Telegram needs one new host in the Content-Security-Policy, which contradicts requirement R16.3. The change was written up in `docs/spec-debate/TELEGRAM-SEND.md` for the owner to decide, as `AGENTS.md` requires.
12. **Tests blocked an agent's edit.** A new voice hint made an existing `wordsCard` test fail; the edit was reverted rather than the test changed. A new storage test failed on invalid stored JSON; the implementation was fixed.

---

## 5. Limits, stated plainly

- **Gate coverage is thin.** Of 36 recorded gate runs, **1** ended READY (task 22.1) and 35 NOT_READY. The first (task 3.2) was a dry run proving the gate fails when files are missing. After the first two days the owner drove changes by live testing, typecheck and unit tests; most late features were not run through the full gate.
- **Kiro was not the main implementer of the early code.** The Day-1 waves were Codex and Claude workers launched through Orca; later days followed the same ownership rule in `structure.md`. We did not measure each tool's share of lines. Kiro's weight is spec, review, tests, benches and auditing, plus the final two days of features.
- **Spec bloat.** Spec mode missed the size target every time: about 120, 144, 133.7, 115.5 and 121 KB against a 90 KB target. We accepted it.
- **Observability gaps.** Orca could not see Kiro runs for a while (silent task-update failures). A runner script edited while running killed one run. A first test-builder run wrote no files because its runner trusted no shell.
- **Limited debate independence.** The v3 debate says its five perspectives came from one agent; only the red-team part was independent. v1 and v4 used separate agents.
- **Hooks.** Only 7 of 14 candidate hook names fire on the CLI, so we could not hook task-level events.
- **Evidence limits.** `runs.jsonl` counts only runs launched through our runner (from 2026-11-30 00:08), not interactive sessions. Accuracy numbers are from recorded speech and a headless browser; no field study with real users has been done.
- **Proposed, not done:** the Orca plugin observability panel (post-submission), natural-language drawing (roadmap), AWS hosting (S3 + CloudFront, planned for later and not built), and a Fitts-law benchmark comparison (listed P1, not claimed).
