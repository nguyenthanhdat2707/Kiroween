# BUILD ROOM — Vocal Joystick Web

**This is the single place the owner reads.** Every stage, every run (tool, model, prompt file, output, result) and every pending decision is listed here. The coordinator (Claude Code) updates it **before** launching a run and **after** it finishes. At the end of each stage the coordinator stops and waits for the owner's approval (⏸).

## Stage map

| # | Stage | Status | Gate (who approves) |
|---|---|---|---|
| S0 | Kiro capability spike (Spike A) | ✅ done 19:05 | owner approved integration plan |
| S1 | Repo restructure (B1): skeleton, steering, AGENTS.md, Kiro agents, hooks, gate script | ✅ done 19:14 | owner said "làm đi" |
| S2a | Spec draft by Kiro spec mode + automated review | ✅ done 19:44 | — (input to debate) |
| S2b | 5-seat debate, 2 rounds | ✅ done 19:51 | — |
| S2c | Synthesis (coordinator) | ✅ done 19:55 | ⏸ **owner reviews `docs/spec-debate/SYNTHESIS.md`** |
| S2d | Spec revision by Kiro spec mode + review | ✅ done 20:16 — review1 verdict **block** (3 block, 3 concern, 1 nit) | ⏸ **owner approves final spec** (paused; owner is rewriting requirements) |
| **C** | **Phase C — clarify product/UX, architecture/stack, observability** (Orca run `run_12f4983033ad`; task graph + gates G1–G4 in Orca; prompts in `docs/clarification/**/prompts/`) | 🔄 started 20:40 | ⏸ G1 concept · G2 stack · G3 observability · G4 standardize (deadline for decisions: 30/11 12:00) |
| **I** | **Phase I — interaction design research for VoiceDraw** (Orca run `run_d1f572f75626`; prompts `docs/interaction-research/prompts/`) | 🔄 started 00:10 30/11 | ⏸ owner approves interaction direction (gate on task I5) |
| **H** | **Main: H1–H3 experiments before spec freeze** (Orca run `run_2bcf48375a64`) | 🔄 01:10 30/11 — H1 server up (`127.0.0.1:8765`, tab "H1 mic test server"), owner to run live test; H2/H3 bench being built | ⏸ results decide spec (D-22) |
| **AI** | **Independent: AI-assisted drawing research** (Orca run `run_e39c212163e1`, `docs/ai-drawing-research/`) | ✅ 01:45 — conclusion: no NL integration before deadline | owner reviews when ready |
| S3 | Sprint plan (from final tasks.md) | ⏳ after G4 | ⏸ owner approves |
| S4 | Day-1 owner recordings + implementation sprints | ⏳ | ⏸ per sprint |

## Run log

| Time | Stage | Who / tool | Model | Prompt (file) | Writes to | Result |
|---|---|---|---|---|---|---|
| 18:54–19:05 | S0 | Kiro CLI (scratch, Orca tab "KIRO spike A") | sonnet-5.5 / haiku-5.5 | scratchpad `kiro-spike-a/run.sh` (copy of findings: `kiroween-research/runs/2026-11-29-research-driven/kiro-spike-a/REPORT.md`) | scratch only | spec mode + PBT work on CLI; hook names verified; reviewer finds real bugs |
| 19:08–19:14 | S1 | Claude Code (coordinator, direct file writes) | — | owner instruction | `.gitignore`, `.kiroignore`, `.kiro/steering/*`, `.kiro/agents/vj-*.json`, `.kiro/hooks/vj-*.json`, `scripts/gate.sh`, `scripts/hooks/*`, `AGENTS.md`, `CLAUDE.md`, `docs/evidence/*`, skeleton READMEs | `kiro-cli agent validate` rc=0 for all 5 agents; gate smoke run → NOT_READY (expected, nothing installed) |
| 19:17–19:42 | S2a | Kiro spec mode (Orca tab "KIRO vj-spec draft") | claude-sonnet-5.5 | `docs/spec-debate/BRIEF.md` + inline line in `docs/evidence/raw/spec/run-draft.sh` | `.kiro/specs/vocal-joystick/` (snapshot: `docs/evidence/raw/spec/draft-v0/`) | 12 requirements, 38 properties, 12 tasks; ~120 KB (bloated) |
| 19:42–19:44 | S2a | Kiro `vj-spec-review` | claude-haiku-5.5 | agent prompt `.kiro/agents/vj-spec-review.json` + line in `run-draft.sh` | `docs/spec-debate/review0.json` | verdict **block**: 4 block, 5 concern, 1 nit |
| 19:44–19:48 | S2b R1 | Seat A Kiro `vj-debate-a11y` (tab "DEBATE A") | grok-4.7 | `docs/spec-debate/RULES.md` + `seat-a/TASK.md` | `seat-a/round1.md` | 2 block, 5 concern |
| 19:44–19:46 | S2b R1 | Seat B Codex (Orca worker) | gpt-6.2-sol medium | `RULES.md` + `seat-b/TASK.md` + `seat-b/WORKER-R1.md` | `seat-b/round1.md` | 2 block, 5 concern |
| 19:44–19:47 | S2b R1 | Seat C Claude (Orca worker) | claude-sonnet-5.5 medium | `RULES.md` + `seat-c/TASK.md` + `seat-c/WORKER-R1.md` | `seat-c/round1.md` | 3 block, 5 concern |
| 19:44–19:47 | S2b R1 | Seat D agy (tab "DEBATE D") | gemini-4-hydrogen-high | `RULES.md` + `seat-d/TASK.md` + `seat-d/WORKER-R1.md` | `seat-d/round1.md` | 3 block, 4 concern |
| 19:44–19:46 | S2b R1 | Seat E Kiro `vj-debate-judge` (tab "DEBATE E") | claude-haiku-5.5 | `RULES.md` + `seat-e/TASK.md` | `seat-e/round1.md` | 1 block, 6 concern; scores Impact 4/10 |
| 19:47–19:51 | S2b R2 | all five seats (same routes) | same | `RULES.md` §Round 2 (Kiro: `docs/spec-debate/run-kiro-seat.sh`; workers: Orca message) | `seat-*/round2.md` | each gives ≤5 ranked changes |
| 19:51–19:55 | S2c | Claude Code (coordinator) | — | debate files | `docs/spec-debate/SYNTHESIS.md` | 14 adopted changes, 6 coordinator decisions, 2 owner questions |
| 19:52– | S2d | Kiro spec mode (tab "KIRO vj-spec revise") | claude-sonnet-5.5 | line in `docs/evidence/raw/spec/run-revise.sh` (implements SYNTHESIS + review0 blocks) | `.kiro/specs/vocal-joystick/` | exit 0 at 20:14; 12 requirements, 45 properties, 14 tasks; 144 KB total (larger than draft, despite the 'shorter' instruction) |
| 20:14–20:16 | S2d | Kiro `vj-spec-review` | claude-haiku-5.5 | agent prompt + line in `run-revise.sh` | `docs/spec-debate/review1.json` | verdict **block**: (1) Fitts throughput formula differs between R10.4 and design; (2) task 1 has no paired tests, so it cannot reach READY; (3) task 13 latency needs owner fixtures that do not exist yet |

| 20:40 | C | Coordinator | — | owner-approved Phase C plan | `docs/clarification/COMMON.md`, prompts, Kiro agents `vj-product-a11y`, `vj-product-judge`, `vj-arch-review`; Orca run + 11 tasks + 3 gates | created, all agents validated |
| 20:42– | C W1.1 | agy (Orca tab, worker) | gemini-4-hydrogen-high | `docs/clarification/product/prompts/concepts.md` | `docs/clarification/product/concepts.md` | done ~21:20: 3 concepts — C1 VoiceDraw & Fitts Lab (≈ current spec), C2 VocalDeck Workbench, C3 VocalHaunt Glide & Theremin |
| 20:42– | C W2.1 | Codex (Orca worker) | gpt-6.2-sol, high | `docs/clarification/architecture/prompts/stack.md` | `docs/clarification/architecture/STACK.md`, `adr/` | done ~21:35: native DOM/CSS, capture-only AudioWorklet, shared TS DSP, Node replay + Chromium fake-mic tests, **0 runtime deps**; 7 ADRs (Proposed) |
| 20:42– | C W3.2 | Claude (Orca worker) | claude-sonnet-5.5, medium | `docs/clarification/observability/prompts/plugin-spike.md` | `docs/clarification/observability/plugin-spike.md` (scratch in /tmp) | done: panel feasible read-mostly via CLI polling (no orchestration API in plugin host); 0.5 day read-only, 1.5–2 days full control |
| 20:42–21:00 | C W3.1 | Coordinator (this chat) | — | Phase C plan §W3 | `docs/clarification/observability/INVENTORY.md` | done: Orca models Run→Task→Gate→Dispatch with real state; gaps = Kiro outside worker model, tool calls/tokens only in raw logs, no sprint object, session search disabled |

| ~21:15 | C W3 | Coordinator | — | INVENTORY + plugin-spike | `docs/clarification/observability/PROPOSAL.md` | recommends option A (Orca-native discipline + generated report, ~1.5 h) now, plugin panel after submission → **G3 ready for owner** |

| ~21:22– | C W1.2 | Claude (Orca worker) + skill ui-ux-pro-max | claude-sonnet-5.5, medium | `docs/clarification/product/prompts/prototypes.md` | `docs/clarification/product/design-system/`, `prototypes/` | done: "Lantern" design system + 3 dependency-free prototypes; 27/27 headless journey checks pass |

| ~21:36– | C W2.2 | Kiro `vj-arch-review` (Orca tab "C W2.2 Kiro arch review"; Orca task updated by `docs/evidence/raw/clarification/run-w22.sh`) | claude-sonnet-5.5 | `docs/clarification/architecture/prompts/review.md` | `docs/clarification/architecture/review.json` | done 21:19: verdict block (1 block: latency field missing in RawFrame contract; 7 concern, 1 nit) |

| ~21:30– | C W1.3 | Kiro `vj-product-a11y` + `vj-product-judge` in parallel (Orca tab "C W1.3 Kiro critique", runner `docs/evidence/raw/clarification/run-w13.sh`) | a11y: grok-4.7 → **stopped after ~1 min, rerun on claude-sonnet-5.5** (owner rule 21:35) · judge: claude-haiku-5.5 | `docs/clarification/product/prompts/critique.md` | `docs/clarification/product/critique/{a11y,judge}.md` | done 21:28 (judge) / 21:32 (a11y sonnet rerun); both: build C1, drop C2 and C3 game; top fix = silence-gated dwell. **Coordinator did not notice completion until owner asked at 22:06 (no monitor on the rerun).** |
| ~21:30 | C | Coordinator | — | — | local server `127.0.0.1:8770` (Orca tab "Prototypes server") serving `docs/clarification/product/` | for owner review |

| 22:10 | C | Coordinator | — | all Phase C outputs | `docs/clarification/DECISIONS.md` | one-page summary for G1/G2/G3 → **waiting for owner** |

| 22:30–23:05 | Human spec | Coordinator | — | owner request (human-review spec, Vietnamese) | `docs/spec/00-README.md`, `docs/spec/02-yeu-cau/R04-…md` (sample card), `docs/spec/08-quyet-dinh.md` (D-00, D-01 full; D-02…D-16 listed); `docs/SPEC-HUMAN.md` marked superseded | **format sample → waiting for owner approval** |

| 23:10–00:00 | Human spec | Coordinator + skill better-writing | — | owner: "Technical Writing + Plain Language, start writing" | `docs/spec/01-san-pham.md`, `03-kien-truc.md`, `05-ui-ux.md`, `08-quyet-dinh.md` (D-00…D-17 full cards) | **waiting for owner review of D-00…D-17** |

| 00:10– | I1 | Claude (Orca worker) | sonnet-5.5 medium — literature scanning | `docs/interaction-research/prompts/i1-lineage.md` | `out/i1-lineage.md` | done: 7 primary PDFs read in full; key: VoiceDraw replaced loudness→speed with fixed-speed brushes + loudness→thickness; CHI09 users did well on fixed-speed tracing, badly on loudness control |
| 00:10– | I2 | agy (Orca tab) | gemini-4-hydrogen-high — owner rule for agy Pro route; different model family | `prompts/i2-assisted.md` | `out/i2-assisted.md` | done: 16 mechanisms; top = travel-safe pen lift, smoothing, draw-and-hold shape snap, flood fill, mirror symmetry, speed presets; terminal closed |
| 00:20– | I6 | agy **Gemini API route** (Orca worker via agy-api override) | gemini-4-neon-medium — broad scan, API route used sparingly per owner rule | `prompts/i6-transfer.md` | `out/i6-transfer.md` | done: top transfers = heading quantisation + direction stickiness, 2-point anchors, … |
| 00:40– | I3 | Kiro `vj-research-verify` (Orca tab "I3 Kiro verify", runner `docs/evidence/raw/interaction/run-i3.sh`) | claude-haiku-5.5 — cheap verification | `prompts/i3-verify.md` | `out/i3-verify.md` | done 23:28: 1/15 fully verified, 10 partly, 4 unchecked (ACM 403, PDFs unreadable for Kiro); coordinator re-checks the 2 decision-critical PDF claims |
| 00:45– | I4 | Codex (Orca worker) | gpt-6.2-sol medium — selection/critique | `prompts/i4-critique.md` | `out/i4-critique.md` | done 23:36: ship safe pen + whole-stroke Undo + 2-point Line/Circle, trial fixed speed; Codex re-read Harada 2009 / Bilmes 2005 / EyeDraw PDFs; quota 5 h window 15%, weekly 69% |
| 00:55 | I5 | Coordinator + skill better-writing | — | all Phase I outputs | `docs/interaction-research/BAO-CAO.md` (Vietnamese) | **waiting for owner approval (gate on I5)** |

| 01:05 | I5 | Coordinator | — | owner approval (4 points) | `docs/spec/08-quyet-dinh.md` D-04 ✏️, D-08 ✏️→D-18, D-16 🔒, D-18…D-22 🔒; Orca gate resolved | done |
| 01:10– | H2/H3 | Claude (Orca worker) | sonnet-5.5 **low** — throw-away test UI reusing spike DSP | `docs/experiments/h2h3/PROMPT.md` | `docs/experiments/h2h3/` | done 01:25: bench built, headless smoke OK, live voice untested; coordinator set shape-end commit to 1.2 s (breath vs commit conflict); served at 127.0.0.1:8771 |
| 01:10– | A1 | Claude (Orca worker) | sonnet-5.5 medium — literature | `docs/ai-drawing-research/prompts/a1-landscape.md` | `out/a1-landscape.md` | done 01:30: Put-that-there lineage, DrawTalking, SketchAgent, Aziz/Creed voice-positioning (n=30 + n=6 impaired) |
| 01:10– | A2 | agy API route (Orca worker) | gemini-4-neon-medium — feasibility scan | `prompts/a2-feasibility.md` | `out/a2-feasibility.md` | done 01:30: before 05/12 only an optional pure-TS command grammar + parametric shapes fits the architecture |
| 01:35– | A3 | Kiro `vj-ai-critique` (tab "A3 Kiro critique", runner `docs/evidence/raw/ai/run-a3.sh`, task-update now logged) | claude-sonnet-5.5 — critique (saves Codex weekly quota, 69% used) | `prompts/a3-critique.md` | `out/a3-critique.md` | done: **NO-GO for NL before 05/12**; post-hackathon roadmap; summary `docs/ai-drawing-research/BAO-CAO.md` |

| 02:05– | H1 | Owner + coordinator script (Orca tab "H1 LIVE TEST") | — | `docs/experiments/h1/run-h1.cjs` (Playwright, real mic, auto-permission) | `docs/experiments/h1/h1-*.json`, `h1.status` | waiting for owner to press Enter |

| 00:05– | P1 | Claude (Orca worker) | sonnet-5.5 medium — precise mapping | `docs/prep/p1-g4-deltas.md` | `docs/spec-debate/G4-DELTAS.md` | done 00:20: 45 deltas, draft EARS R13–R16, size plan 144 → ~59 KB; found: 08 card bodies out of sync, bench gate ≠ spec gate, steering stale → coordinator fixed all three (bench: uncertain voicing no longer counts as silence) |
| 00:05– | P2 | Claude (Orca worker) | sonnet-5.5 low — docs from template | `docs/prep/p2-human-spec.md` | `docs/spec/06-kiem-thu.md`, `09-rui-ro.md` | done 00:12; flagged: `scripts/gate.sh` does not yet match the spec (repo-wide tests, no paired-test check) → G4 item |
| 00:08–00:12 | P3 | Coordinator | haiku self-test ×2 | — | `scripts/run-kiro.sh` (+ `docs/evidence/runs.jsonl`) | works: Orca tab, run record, status file, loud task-update errors; task updates need `--run` **and** `--from <coordinator>`; `dispatched` not allowed without a worker |

| 09:16–09:19 30/11 | H1 | Owner + `run-h1.cjs` (patched: result read from page, close warning) | — | `docs/experiments/h1/run-h1.cjs` | `h1-quiet-2026-11-30T02-19-13-457Z.json` | **INVALID run** (script said KILL-zone): every frame −120 dB = digital silence; cause confirmed: default source `Digital Microphone` was **muted** in PipeWire (`pactl get-source-mute` = yes). Not a model result. Fix: unmute + level pre-check before the test |

| 30/11 (after invalid run) | H1 v2 | Coordinator (owner: test too tiring, wants right/wrong feedback and a live sound display) | — | owner request | `spikes/vj/live-test2.html` (new), `docs/experiments/h1/run-h1.cjs` → v2 page | mic check (detects muted mic / noisy floor), live level graph + 0–4 kHz spectrum, per-sound calibration progress with retry, 12 trials with live right/wrong + per-trial chips; same scoring rule as v1 (`feedback: true` recorded, so not strictly comparable to blind v1). Headless smoke: mute detection OK, full flow completes |

| 09:29–09:31 30/11 | H1 v2 | Owner (mic unmuted) | — | `run-h1.cjs` + `live-test2.html` | `docs/experiments/h1/h1-quiet-2026-11-30T02-31-01-897Z.json` | script verdict INCONCLUSIVE (rule: gated ≤20%). **When sound is present: 99.3% frame accuracy** (1121 voiced frames; confusions 8 total; rest false-voice 1.3%; p95 proc 0.6 ms). Gated 75%: trials 1–5 fully silent (median ≈ floor), trials 6–12 voiced only ~43% of the 4 s window; lowering the gate margin 12→6 dB only raises this to 46% → **not a gate problem: the sound was not held for the window**. Caveats: one speaker, one session, live feedback on, calibration minutes before. Implication: classification is not the risk; sustained-hold effort is (matches owner 'test này hơi cực') |

| 30/11 ~09:45 | H2/H3 | Coordinator (owner: 'chuyển sang h2 h3') | — | owner H1 feedback | `docs/experiments/h2h3/{app.js,index.html}` (backups `.bak`), new `run-h2h3.cjs` | added mute/noisy-floor check, calibration progress + retry (4 s/sound, ≥120 frames), big 'máy đang nghe' indicator (voiced / unsure / silent + dwell target), level graph with gate line, Vietnamese step guide; log auto-saved every 3 s. Headless smoke OK. Server tab 'H2H3 bench server' :8771, live tab 'H2H3 LIVE' |

| 09:33–09:37 30/11 | H2 (partial) | Owner, bench v2 | — | `run-h2h3.cjs` | `docs/experiments/h2h3/h2h3-log-live-2026-11-30T02-32-57-761Z.json` | only `dock-dwell` run (11 trials, 6 with real activity; H3 not run). **Intended 3, accidental 10** (pass rule 5/5 and 0) → **H2 dwell FAIL as built**. Pattern: wrong picks are the neighbour buttons (Circle×5, Freehand×5) while target was Move/Line; one FIXED trial 100 s, 8 accidental, effort 2. Likely causes (inferred, owner to confirm): pausing to think/breathe over a button selects it (Midas touch, dwell 0.6 s), and overshoot into adjacent 136 px buttons with 16 px gaps at 220 px/s |

| 30/11 ~10:00–12:30 | Direction | 2 research rounds (Orca run_6757633113be, run_62413843fb94): 3 Claude + 2 agy Pro + 4 Kiro + 2 Codex | mixed | `kiroween-research/runs/2026-11-30-{handsfree-direction,multimodal-vj}/` | `…/multimodal-vj/r2/final-design.md` | **Owner decision:** keep VJ, pure sustained vowels out; v1 = head absolute pointer + short voiced `ah` fused with jawOpen (place/confirm), `ee` menu, `oo` cancel/undo, Voice-Rest silent mouth mode, voice HUD. Owner approved spec update, H4 bench with webcam, MediaPipe self-host + telemetry patch (option b) |
| 30/11 ~11:22 | Vendor | Coordinator | — | owner approval | `docs/experiments/h4/vendor/mediapipe/` (+ PROVENANCE.md, SHA256SUMS) | `@mediapipe/tasks-vision@1.2.3` via `npm pack --ignore-scripts`, integrity verified; usage logger to odml.pa.googleapis.com patched out (`VJ-PATCH`, mediapipe#6407); face_landmarker.task float16/1 |
| 30/11 ~11:22– | S-MM | Kiro spec mode (tab "KIRO vj-spec multimodal revise") | claude-sonnet-5.5 | `docs/spec-debate/MULTIMODAL-BRIEF.md` | `.kiro/specs/vocal-joystick/` | running (Orca run_4d0bf9cef011 task_181941abe88a) |
| 30/11 ~11:30– | H4 | Kiro `vj-h4-builder` (tab "KIRO H4 bench build") | claude-sonnet-5.5 | `docs/experiments/h4/PROMPT.md` | `docs/experiments/h4/` | running (task_2aa4293b36b7) — owner test T1–T6 bench |

| 30/11 11:42 / 11:59 | H4 / S-MM | Kiro runs finished | — | — | `docs/experiments/h4/` · `.kiro/specs/vocal-joystick/` | H4 EXIT 0: constants match final-design §2 (checked by coordinator), `vj-core.js` unchanged copy, separate `tap-worklet.js` for CSP; coordinator headless smoke (fake cam/mic, 72 s): MediaPipe loads, 0 off-origin requests, no JS errors (only favicon 404). Spec EXIT 0 but **133.7 KB** (target ≤90 KB) → vj-spec-review (haiku) running |
| 30/11 ~12:10 | H4 owner test | Owner + `run-h4.cjs` (visible Chromium, real webcam+mic, auto-save every 5 s, logs off-origin requests) | — | `docs/experiments/h4/README.md` | `docs/experiments/h4/h4-log-*.json`, `h4.status` | waiting for owner |

| 30/11 12:00–12:02 | S-MM review | Kiro `vj-spec-review` | claude-haiku-5.5 | `docs/spec-debate/MULTIMODAL-REVIEW-PROMPT.md` | `docs/spec-debate/review-mm.json` | **block** (test-only probe hook in day-2 slice) + 11 concerns (constants incomplete, pitch-anchor arithmetic, T3 conditions dropped, Owns overlap, out-of-scope still listed, size unmeasured) + 1 nit; spec 133.7 KB |
| 30/11 ~12:40–13:40 | Filter tuning | 6 agents (Orca run_0de9bc4c42d4): Kiro kh/ka (sonnet-5.5), kv (haiku-5.5); Claude cl (sonnet, medium); Codex cx (gpt-6.2-sol, medium); agy ag (hydrogen-high, Pro) | see left | `kiroween-research/runs/2026-11-30-filter-tuning/prompts/` | `…/filter-tuning/*/findings.md` | trigger: owner live try (head too sensitive; audio needs filtering; raining; calibration skipped). Consensus: halve head gain (Tracky Mouse absolute default 60°/25°), One Euro 0.5/0.05, leash 4 px; layered audio gate = raw-PCM adaptive floor + YIN voicing + SFM + d² unknown + jaw gate. Bugs found by ag: level computed after pre-emphasis; face-lost timer before first frame. kv corrected coordinator's log description (54/89 candidates <400 ms) |
| 30/11 ~13:45– | H4 v2 | Kiro `vj-h4-builder` | claude-sonnet-5.5 | `docs/experiments/h4/PROMPT-v2.md` | `docs/experiments/h4/` (v1 backup in `v1-backup/`) | running |
| 30/11 ~13:50– | S-MM2 | Kiro spec mode | claude-sonnet-5.5 | `docs/spec-debate/MULTIMODAL-REVISE2.md` | `.kiro/specs/vocal-joystick/` (rev1 snapshot `docs/evidence/raw/spec/mm-rev1-snapshot`) | running |

| 30/11 13:12 | H4 v2 | Kiro build EXIT 0; coordinator checks | — | — | `docs/experiments/h4/{app.js,tests.js,voicing.js,README.md}` | constants match PROMPT-v2; `vj-core.js` + vendor checksums unchanged; no network APIs; synthetic YIN test: white noise and rain-like impulses 0/40 open, vowels 90–220 Hz 40/40 (SNR ≥10; 220 Hz at SNR 5 opens 0/40, holds 40/40); headless 30 s: 0 off-origin requests, no JS errors, "Chưa hiệu chỉnh" banner shown. Owner test tab "H4 v2 OWNER TEST" opened |

| 30/11 13:11 | S-MM2 | Kiro spec mode rev2 EXIT 0 | claude-sonnet-5.5 | `docs/spec-debate/MULTIMODAL-REVISE2.md` | `.kiro/specs/vocal-joystick/` | 115.5 KB (target ≤90 KB not met); review pending after architecture v2 |
| 30/11 13:15– | UI v3 | Kiro `vj-h4-builder` run 1 → only `style.css` (runner's "output file" read as scope); coordinator saved it as `style-v3-draft.css`, restored v2 CSS; run 2 launched with explicit full scope | claude-sonnet-5.5 | `docs/experiments/h4/PROMPT-v3-ui.md` (ui-ux-pro-max consulted; Lantern tokens kept) | `docs/experiments/h4/` | running |
| 30/11 13:20– | Arch v2 | Codex (Orca worker ctx_393a4254d4f3) | gpt-6.2-sol **high** (architecture selection per model policy) | `docs/clarification/architecture/prompts/arch-v2-multimodal.md` | `docs/clarification/architecture/ARCHITECTURE-v2.md` + ADR-008+ | owner: "thiết kế design pattern rồi logic code cho chuẩn, không code bừa" — hexagonal ports/adapters, typed streams, reducers, command+undo, config module, test strategy, migration from bench; running |

| 30/11 13:31 | Arch v2 | Codex gpt-6.2-sol **high** EXIT ok | — | `prompts/arch-v2-multimodal.md` | `ARCHITECTURE-v2.md` (47 KB) + ADR-008…014 | hexagonal: `@vj/dsp`, `@vj/vision`, `@vj/fusion` pure; adapters in apps/web; reducer, command+undo, config module |
| 30/11 13:35 | Arch review | Kiro `vj-arch-review` | claude-sonnet-5.5 | `prompts/review-arch-v2.md` | `docs/clarification/architecture/review-v2.json` | **block** ×2 (fusion package vs spec; unscoped gate) + 12 concerns (shared types home, open reducer, unnamed join thresholds, clock anchor, web import rules, no face e2e path, postinstall patch, not a thin slice, over-generic strategy/pub-sub, tuning overlay resets) |
| 30/11 13:38– | Arch revise | Codex (ctx_23a60c7aa1fb) | gpt-6.2-sol medium (revision, not selection) | `prompts/arch-v2-revise.md` (coordinator decisions: keep @vj/fusion, contracts home, thin slice Day 1, cut generic strategy/pub-sub, vendored patched MediaPipe) | same files | running |
| 30/11 13:39 | Gate | Coordinator | — | review-v2 block #2 | `scripts/gate.sh` + new `scripts/gate_scope.py` | gate now: scope check (changed files ⊆ sub-task `Owns:`), paired-test existence for [impl], vitest on paired tests only, Playwright only if apps/web touched, Kiro review limited to changed files. Dry run 3.2 → NOT_READY as expected. **Note:** most of the repo is untracked, so scope sees every file as changed until the owner commits the scaffold baseline |

| 30/11 13:47 | UI v3 | Kiro run 2 EXIT 0; coordinator checks | claude-sonnet-5.5 | `PROMPT-v3-ui.md` | `docs/experiments/h4/` | Excalidraw-like layout (top toolbar, left controls, listen card, right drawer with tabs, HUD chip); constants + voicing.js unchanged; no page overflow at 1366×768 and 1920×1080 (scrollH = innerH), no JS errors. Nits: voice-hint text under toolbar icons is clipped; at 1366 the drawer did not open with `D` in headless |
| 30/11 13:48 | Arch v2 rev | Codex medium EXIT ok | gpt-6.2-sol medium | `prompts/arch-v2-revise.md` | ARCHITECTURE-v2.md (44.7 KB) + ADR-008…014 | all 15 review findings addressed per coordinator; spec rev3 deferred until the clutch/undo design round ends (to avoid rework) |
| 30/11 ~13:55– | Clutch/undo | Orca run_f1c1862c4776: cc Claude sonnet medium · cd Codex gpt-6.2-sol medium · ga agy Pro hydrogen-high · kc Kiro sonnet-5.5 · kv Kiro haiku-5.5 | see left | `kiroween-research/runs/2026-11-30-clutch-undo/prompts/` | `…/clutch-undo/*/findings.md` | owner: lock cursor after turning head, look back, unlock; show which sound is heard; undo indicator + semantics (long undo). Coordinator log diagnosis of 'ah not recognised': sound teaching failed 0/5 twice (rain: floor −43 dB, gate open 54%, 37 forced closes, bursts >400 ms, room SFM 0.6–0.8 > 0.5 veto); voicing itself worked (max 0.99) |

| 30/11 ~14:35 | Clutch/undo done | cc, cd, ga, kc, kv, km (Kiro sonnet, mouth) | see run log | `kiroween-research/runs/2026-11-30-clutch-undo/` | findings + challenges | **Owner decision (AskUserQuestion): `ee` = lock/release** (Codex proposal; menu becomes a toolbar button). Clutch = Held → Reanchor → continue from held point without jump (Tracky/Gameface resume pattern). Undo = two stacks, one entry per shape, history strip, "về mốc này" batch, redo. Rain fix: voiced-run segmentation, room-relative SFM, teaching uses same path. Mouth: personal nearest-centroid on geometry + blendshapes with negative classes. Spec rev3 waits for v4 owner test |
| 30/11 next | H4 v4 | Kiro `vj-h4-builder` (after v3b theme) | claude-sonnet-5.5 | `docs/experiments/h4/PROMPT-v4.md` | `docs/experiments/h4/` | queued |

| 30/11 14:53 | H4 v4 | Kiro run 2 EXIT 0 (task update now works) | claude-sonnet-5.5 | `PROMPT-v4.md` | `docs/experiments/h4/` (+ `mouth.js`, `history.js`) | coordinator smoke (1366×768, fake cam + WAV vowels 20 s): no JS errors, 0 off-origin, no overflow; voiced-run segmentation produces candidates (voiced ≤0.37, gate ≤0.42), all rejected `not-calibrated-sound` as expected; toolbar Khoá/Menu/Lịch sử, history strip with Hoàn tác/Làm lại, listen card with per-class bars and reason ticker. Kiro did not re-read V4 test stage/mouth.js/history.js in run 2 → owner test is the real check. Owner test tab opened |
| 30/11 ~14:55– | S-MM3 | Kiro spec mode | claude-sonnet-5.5 | `docs/spec-debate/MULTIMODAL-REVISE3.md` | `.kiro/specs/vocal-joystick/` (rev2 snapshot `docs/evidence/raw/spec/mm-rev2-snapshot`) | running in parallel with the owner test (owner: "chạy song song") |

| 30/11 ~15:00 | Parallel (owner cannot speak now) | Kiro `vj-code-review` (claude-sonnet-5.5) · agy Pro hydrogen-high (ctx_f6365865899f) · coordinator | — | `docs/experiments/h4/REVIEW-v4-PROMPT.md` · `docs/submission/PROMPT-draft.md` | `docs/experiments/h4/review-v4.json` · `docs/submission/*.md` · `.gitignore` + `docs/prep/COMMIT-BASELINE.md` | static review of v4 instead of voice test; Devpost/Kiro-usage/video-script drafts from evidence; baseline commit prepared (secret + e-mail scan clean) |

Raw logs (git-ignored): `docs/evidence/raw/spec/*.jsonl|txt|err`. Kiro hook ledger: `docs/evidence/kiro-ledger.jsonl`.

## Model policy (owner, 21:35)

- **Kiro uses Claude models only** (no grok), tiered by task difficulty: hard → claude-sonnet-5.5 (or opus-5.5 if truly needed, ask first); simple/review/gate → claude-haiku-5.5.
- Workers: FE/UI implementation from an approved spec → Haiku 5.5 or Sonnet low; DSP/timing/hard property tests → Sonnet medium or Codex medium; architecture selection → Codex high (rare). Every launch records model + effort + reason in the run log before it starts.

## Incidents / deviations

- 14:45 30/11 **Kiro H4 v4 run 1 died mid-run** (no status line, tab exited) — cause: the coordinator edited `scripts/run-kiro.sh` (coordinator handle fix) while bash was executing it from that file. Partial files kept; run 2 launched 14:52 with "continue from current files". Rule: never edit a script while a runner is executing it; copy first or wait.
- 14:40 30/11 Owner: Kiro runs not observable in Orca. Cause: `run-kiro.sh` task-update used the old coordinator handle → every update failed silently (`stable_pane_required`), all Kiro tasks stayed `ready`. Fixed: 9 tasks marked completed from the coordinator; runner now passes the current coordinator handle. Verified Kiro can run as a supervised Orca worker (interactive TUI + `worker-start --terminal`, dispatch ctx_7d286d665654 succeeded) — needs shell + `--trust-all-tools`; owner decision pending.

- 23:52 29/11 The H1 server on :8765 was terminated (`zsh: terminated`), most likely by the H2/H3 worker's cleanup after its smoke test; owner found it down at ~02:00. Restarted. Workers must not kill processes they did not start (add to AGENTS.md at G4).
- 02:00 Orca computer use is **unsupported on this Linux host** (`accessibility: unsupported`, `screenshots: unsupported`, no apps listed). H1 is driven instead by a Playwright script with a visible Chromium and the real microphone (`docs/experiments/h1/run-h1.cjs`).

- 00:45 30/11 The Kiro runner `run-i3.sh` did not update its Orca task (stayed `ready`; output of `task-update` was discarded to /dev/null), which blocked I4. Coordinator updated it by hand. **Cause confirmed 01:40:** a plain `terminal create` shell has no bound Orca Run, so `task-update` fails with `run_required` unless `--run <run_id>` is passed. Fix for `scripts/run-kiro.sh`: always pass `--run`, log the result, fail loudly.

- 22:20 Owner: ~45 kept-open terminals wasted resources and cluttered Orca. Closed 41 finished agent terminals (outputs already on disk); kept coordinator, "Prototypes server", and "Phân tích cơ chế bookmark" (not created by this coordinator). Rule from now: same worktree, no `--keep-open`, close each terminal when its run is recorded; child worktrees only when truly needed.

- 21:32–22:06 W1.3 finished but the coordinator reported nothing for ~35 min (no completion watch on the a11y rerun). Fix: every launch gets a completion watch at launch time.

- 19:47 Seat A round 2 was launched while the seat-A round-1 process was still finishing (its file already existed). Both ran together for ~1 min and rewrote the files; the final content is consistent. Fix: wait for the process exit marker, not the file.
- Spec revision grew to 144 KB (draft ~120 KB) although the prompt asked to make it shorter. To be handled at the S2d gate.
- 20:06 Owner paused the process to restate requirements (observability/control). Nothing launched after the S2d run.
- Earlier answer said "1.17 bits/s after 10 sessions" without the cohort: 1.17 is motor-impaired, 1.64 non-motor-impaired (Harada et al. CHI 2009, n=9). Corrected in steering and brief.

## Pending decisions for the owner

1. Review `docs/spec-debate/SYNTHESIS.md` (what the five seats agreed and the coordinator's calls on contested points).
2. Demo environment: which laptop/mic, room, browser.
3. Day-1 recording session (~15 min) for owner fixtures.
4. Review granularity: is "stop at every stage gate + this file" enough, or should the coordinator also stop before each individual run?
