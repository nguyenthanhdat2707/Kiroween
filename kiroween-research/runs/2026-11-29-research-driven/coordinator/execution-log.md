# Execution log — Research-driven run (29/11/2026)

## P0
- Run dir, common rules, 5 lane prompts, research-room.md created.
- Codex quota before run: 5h 58%, weekly 59% (latest rollout rate_limits).
- Awaiting user approval for P1 worker isolation (approval does not carry over from earlier runs).

## P1 launch (Orca run_ec2776684abd), ~11:17 VN
User approval (29/11): lineup approved; "codex dùng vừa phải đừng cao quá mức cần thiết" → Codex medium.
| Worker | Route | Dispatch | Terminal | Verified |
|---|---|---|---|---|
| W1 | agy Pro, Gemini 4 Hydrogen (High) | ctx_f0e099cfdc07 | term_89ca043a | log cli-20261129_111723: keyring + Hydrogen High |
| W2 | Codex gpt-6.2-sol medium | ctx_543ac92732dc | term_110bbdbe | process args `-m gpt-6.2-sol -c model_reasoning_effort=medium` |
| W3 | agy API, Gemini 4 Neon (Medium) | ctx_1e6882a5a990 | term_da759e86 | log cli-20261129_111712: gemini_api_key + Neon Medium |
| W4 | Claude Sonnet 5.5 high | ctx_5d57547cd7a3 | term_1fbe1edd | process 106326; 0 ANTHROPIC_* names in env → subscription route |
| K1 | kiro-cli V3 headless, agent research-k1 (grok-4.7), no trust flag | — | term_75d4d2aa | log coordinator/k1-run.log, exit marker K1_EXIT= |
- ~11:18: user stopped W2 and re-ran it in the same session on **gpt-6.1-sol medium** (rollout 01a22585… thread_settings_applied model gpt-6.1-sol, reasoning_effort medium; Orca worker-list shows codex/gpt-6.1-sol). Process args still show the launch flag 6.2-sol; the rollout is authoritative. Same dispatch ctx_543ac92732dc.
- ~11:22 W2 worker_done (outcome failed, self-reported early close): 3 cards (InkSight, Olli, UVDoc), none strong; UVDoc absorbed by PaddleOCR. Coordinator: lane under-sampled (one cluster), sent COORD-W2-1 (msg-w2-coord1.md) for a second pass ≥10 leads in ≥4 areas + debate.
- ~11:24 W4 worker_done (succeeded): 3 cards — O1 CI-guard (self-administered Cognitive Interview with no-new-facts guard), O2 Keller PSI + LLM proctor, O3 interleaving (reject). Sent COORD-W4-1 (msg-w4-coord1.md) for a short 2nd pass on uninvestigated items + Resurrection fit of O1. Sent COORD-W1-1 reminder: W1 signals.md still missing.
- ~11:25 W4 pass 2 done: no new cards; O1 CI-guard fails G1 (competitor Spot since 2018, AICI, Truleo; resurrected tech = none). W4-O2 Keller PSI = only honest-G1 candidate in L4 (medium). Pass-2 numbers snippet-level.
- ~11:26 K1 (Kiro grok-4.7) exit 0: 4 cards — O1 CoScripter (IBM CHI 2008, editable natural-language web scripts), O2 Debugger Canvas/Code Bubbles (CHI 2010, ICSE 2012), O3 SenseCam, O4 Aardvark; rejected Many Eyes, Ubiquity, Pipes, Fusion Tables, Reader (Kiroween 2025 precedent), Photosynth. Accepted W2 challenge on CoScripter number labels.
- Coordinator notes for P2 (not yet checked): CoScripter competitor set misses LLM-era record→deterministic-replay tools (e.g. browser-use "workflow-use", Playwright codegen) and earlier killed A-P2 rivals (pointr, PageGuide); Debugger Canvas competitor set misses VS Code Debug Visualizer-type extensions.
- ~11:29 W2 pass 2 done: 12 leads in 5 areas, cards O4 Classic Mac Type/Creator identification (iPRES 2024; rival What the .SIT!?), O5 Tyche (already on Marketplace, reject), O6 Accountable JS (deep blocker). W1 signals.md finally written 11:29: Whyline, Vocal Joystick/VoiceDraw, EdgeWrite, BUGGY, PLUMB/AudioGraf.
- ~11:31 W3 worker_done: 7-domain sweep; cards O1 Robust Links + Memento content-drift healer (35/40), O2 BlissAdapt (W3C WAI-Adapt Symbols + Blissymbolics 1949, karlnorling/bci-av, 34/40), O3 Contract-Revive (DbC + PBT), O4 Parsons Studio, O5 N-of-1 (not for Kiroween). Dropped diff mutation testing after W2/W4 counterexamples.
- Coordinator flag for P2: W3-O1 overlaps previously killed O1-B / A-P4 dead-link ideas and same-contest rivals (Necrolink, Deadlink, Echo's of the Dead Web; see 2026-11-29-rejected-retriage). Must be checked against that record before ranking.
- ~11:41 W1 worker_done: 5 cards (Vocal Joystick/VoiceDraw, Web Whyline, SUPPLE++, EdgeWrite controllers, Mermaid sonification), 12 rejected. All P1 workers done.
- Coordinator longlist (13) + scores under both rubrics written to research-room.md. Asked user to approve P2.

## P1b broad discovery (user decision ~12:05)
User did NOT approve P2: discovery narrowed too early; asked for a broad, diverse Research Catalog first, P1 results kept as part of the catalog but not as the default focus; orchestrator designs method, allocates agents, proposes stop criteria and reports covered/uncovered areas.
Design: coverage grid = OpenAlex 26 fields (4 domains); 4 field-based cataloguers in FRESH sessions (no P1 context, told not to read P1 files) + 1 channel-based Kiro sweep for overlap-based completeness check. Prompts: prompts/catalog-rules.md, d1–d4.md, k3.md.
| Agent | Fields | Route | Dispatch / terminal | Verified |
|---|---|---|---|---|
| D1 | Health (5) + Neuroscience + Pharmacology | agy Pro Hydrogen High | ctx_3a261dbb9fb2 / term_d8e4555e | log cli-20261129_120952 keyring + Hydrogen High |
| D2 | Computer Science (by ACM CCS areas), Mathematics, Decision Sciences | Codex gpt-6.1-sol medium | ctx_349501c369d9 / term_17be339f | rollout model gpt-6.1-sol, effort medium |
| D3 | 11 physical/earth/environmental/life fields | agy API Neon Medium | ctx_d67e23630a71 / term_964c62d4 | log cli-20261129_120940 gemini_api_key + Neon Medium |
| D4 | Psychology, Social Sciences, Arts & Humanities, Business, Economics | Claude Sonnet 5.5 medium | ctx_f47069644980 / term_e4f178fe | pid 140193, 0 ANTHROPIC_* env names |
| K3 | channel sweep: test-of-time awards + ended public programs | Kiro research-k3, claude-haiku-5.5, no trust flag | term_a3117d48 | log coordinator/k3-run.log, marker K3_EXIT= |
- ~12:13 K3 r1 exit 0: 20 rows (10% XM), 16 from USENIX ToT; many channels 404 from guessed URLs; Kiro saw an OpenAlex page instructing agents to POST for an API key — ignored. K3 r2 launched with claude-sonnet-5.5 (agent model switched from haiku: failure was URL guessing/early stop) + prompts/k3-r2.md; log coordinator/k3-r2.log, marker K3R2_EXIT=.
- ~12:15 D4 worker_done: 89 rows, 73 XM (via OpenAlex records/abstracts, no full-text PDFs), 47 practice ≤M3. Caveat: 16 SN rows carry numbers from model memory → treat those numbers as UNVERIFIED in merge.
- ~12:19 D3 worker_done: 66 rows (6 per field ×11), 50 XM, 42 practice ≤M3; self-corrected 6 snippet-DOI mismatches via OpenAlex.
- Coordinator spot-check D3: 3/3 sampled DOIs (D3-066 OpenCyto, D3-003 OpenSees, D3-004 RADIANCE) resolve to the claimed titles/years on OpenAlex.
- ~12:19 D2 worker_done: 50 rows (24 CS across 12 ACM CCS areas, 11 Math, 15 Decision Sciences), 48 XM, 30 practice ≤M3; publisher access failures documented.
- ~12:20 K3 r2 exit 0: 50 rows total (30 new), 16 XM (32%), 18 new non-CS rows; channels IEEE VIS ToT, UIST/ICSE/SIGIR via news pages, NASA catalog, CORDIS, Europe PMC API (PMC web 403).
- ~12:26 D1 worker_done: 55 rows (7–9 per field ×7), 36 XM (PMC XML full texts), 47 practice ≤M3; self-reported "minor search-snippet metadata hallucinations" corrected/logged in coverage.md.
- ~12:30 Merge: 309 unique works (310 rows), 26/26 fields ≥5, XM 72%, practice ≤M3 65%. Coordinator spot-check 7/7 DOIs OK. C4 work-level overlap 0/50 → re-defined at pattern level: 47/49 K3 rows in existing patterns (catalog/pattern-overlap.md). Results + uncovered areas written to research-room.md. Awaiting user decision on P2.

## P1c non-English / patents / grey literature (user choice ~12:28)
User chose "one extra round of non-English sources" before screening. Prompts: prompts/e-common.md, e1–e4.md. Codex rested (quota).
| Agent | Scope | Route | Dispatch / terminal | Verified |
|---|---|---|---|---|
| E1 | Chinese, Japanese (KAKEN), Korean | agy Pro Hydrogen High | ctx_deaab00a47b8 / term_3671e4cc | log 12:29:20 keyring + Hydrogen High |
| E2 | Vietnamese (≥20) + SEA | Claude Sonnet 5.5 medium | ctx_0dca004af238 / term_b1ffe16c | pid 155949, 0 ANTHROPIC_* env names |
| E3 | es/pt/fr/de/ru | agy API Neon Medium | ctx_f22d24e59e5c / term_a13fec68 | log 12:29:14 gemini_api_key + Neon Medium |
| E4 | expired patents + grey literature | Kiro research-e4, claude-sonnet-5.5, no trust flag | term_91c1d5b6 | log coordinator/e4-run.log, marker E4_EXIT= |
- ~12:33 User: "đừng để codex đi quét nữa, để dành cho brainstorm/chọn/sàng lọc; thay bằng Claude khác; Kiro dùng Grok model cao cho nhiều góc nhìn". E4 Sonnet run stopped after ~3 min (no files, exit 143, log renamed e4-run-sonnet-aborted.log); research-e4 model → grok-4.7 (highest Grok in kiro-cli list-models, 2.7x credits); relaunched, log coordinator/e4-run.log.
- ~12:37 E2 worker_done: 40 rows (27 vi, 13 SEA), 16 XM (40%), 32 practice ≤M3; patterns: Vietnamese validated screening scores, salinity/dengue models never tooled, old-script OCR (Nôm, Jawi, Baybayin, Aksara Jawa). Gaps: no education rows, NAFOSTED/IP Vietnam not queried; several sites blocked bots. Coordinator spot-check: E2-001 PDF 200 application/pdf; E2-005 VJOL page 200 (content check below).
  - E2-005 VJOL page content confirms SARIMAX dengue An Giang paper ✓.
- ~12:38 E4 (Kiro grok-4.7) exit 0: 35 rows (15 patents, 20 grey: OSTI 14, DTIC/NIST/NTRS/JRC, 2 theses), all labelled XM, 25 practice ≤M3; 10 AB (English product exists). Coordinator spot-check 3/3 OK: US5920536A, US3716071A titles + expiry status match; OSTI 5911627 title matches. Note: most patents M0 (no demonstrated embodiment) and many are hardware → mostly EXP for screening.
- ~12:42 E3 worker_done: 42 rows (es/pt 11, fr 11, de 10, ru 10) via Crossref/HAL/Fraunhofer Publica/OpenAIRE/DataCite APIs, all XM, 36 practice ≤M3, 12 fields (max 19% Medicine); SciELO/BVS/GEPRIS/CyberLeninka blocked bots. Coordinator spot-check: e3-003, e3-038 DOIs resolve on Crossref with matching titles/years ✓; e3-025 Fraunhofer page behind anti-bot (not checkable by coordinator).
- ~12:50 E1 worker_done: 44 rows (ja KAKEN/J-STAGE, ko KOASAS/DBpia, zh JOS/AAS), all XM, 9 fields (max 22.7%), 90.9% practice M1–M3; many KR/CN portals blocked (WAF/403/JS). Coordinator spot-check: E1-002 KAKEN report page title + text match ✓; E1-030 JOS DOI resolves (chndoi 200) and OpenAlex title/year match ✓. P1c all done.

## P2 (user approved ~12:55: S1→S2→S3, stop before S4)
- S1 script: 471 rows → 319 (drop 174 rows coded only AB/NR/SE/EXP/INST/UNK; D3-050 duplicate) incl. 23 P1 cards → p2/s1-input.md.
- S2 raters (independent, prompts/p2-gates.md):
| Rater | Route | Dispatch / terminal |
|---|---|---|
| r1 | Codex gpt-6.1-sol medium | ctx_91197a1511aa / term_a6e52554 |
| r2 | Claude Sonnet 5.5 medium | ctx_c6e0c2d8945c / term_960229cf |
| r3 | Kiro research-r3 grok-4.7, no trust flag | term_1dae609f, log coordinator/r3-run.log, marker R3_EXIT= |
- Codex quota at launch: 5h window 87% used, weekly 63% → risk of exhaustion mid-task; fallback per user rule: replace with Claude.
- ~13:01 r2 (Claude) worker_done: 319 rows judged, ~50 pass G1+G2; Top: Vocal Joystick, Bliss+WAI-Adapt, Debugger Canvas, Whyline, Jigsaw+LLM; cluster "dead accessibility-input methods". No web checks. Coordinator note: r2 top-5 is 4/5 P1 cards — possible richer-row bias (P1 cards have full findings), check vs r1/r3.
- ~13:03 r1 (Codex) worker_done: 319 rows, 36 pass G1+G2; 27 rows G1 "?". Self-reported: at bootstrap read skill files under ~/.codex (using-superpowers, orca-cli) and printed Orca discovery env vars only — same known Codex bootstrap pattern as earlier runs; no credentials. No web fetches.
- ~13:05 r3 (Kiro grok-4.7) exit 0: 319 rows; 3 web checks flipped G1 to F (EndeavorRx still sold, HydroColor in stores, NoiseCapture covers noise mapping). No shell → no worker_done (expected).
- S2 merge (p2/survivors.json): G1 pass r1 59 / r2 73 / r3 91; G1+G2 pass 36 / 44 / 61. Pairwise G1 agreement r1–r2 280/319 (88%), r1–r3 276/319 (87%), r2–r3 286/319 (90%). Survivors (≥2/3 pass G1+G2, G3≠F): 42; unanimous 23. P1 cards = 12/42 survivors (29%) vs 23/319 input (7%) → P1 over-represented (richer evidence or richer-text bias; unresolved).
- Codex quota before S3: 5h window 94% used (resets ~80 min) → per user rule S3 Codex share given to a second Claude.
- S3 launched (prompts/p2-s3-cards.md, assignments p2/s3*/assignment.md, 18 cards in 3×6):
| Writer | Route | Dispatch / terminal | Items |
|---|---|---|---|
| s3a | Claude Sonnet 5.5 medium | ctx_c84d9061975c / term_4aa754dd | Taverna, OpenCFU, IRAF(+QIIME1, RasMol), Whyline, Debugger Canvas(+Pip), CoScripter |
| s3b | Claude Sonnet 5.5 medium | ctx_24e5cf76f2fe / term_03068e89 | Vocal Joystick, SUPPLE++, EdgeWrite(+Bell glove patent), PLUMB, Kinect rehab→webcam(+D1-018/019), MYCIN(+Keller PSI) |
| s3k | Kiro research-s3k grok-4.7 | term_34b107d8, log coordinator/s3k-run.log | Nôm OCR(+Kim Hán Nôm), Baybayin(+Jawi), Bliss+WAI-Adapt, Classic Mac, Quake-Catcher(+NoiseTube), Pad++(+Many Eyes) |
- Selection for S3 by coordinator: 42 survivors grouped into 9 clusters; picked highest votes × interest per cluster, merging near-duplicates into one card; dropped from S3 (kept in survivors): Dedalus, iRRAM, ASCEND, TokenX, Korean gesture CNN, Hinoki, prediction markets, voice actuator, Korean conducting, Robust Links (overlap with killed dead-link ideas), SenseCam, Keller (merged), Jigsaw.
- ~13:09 s3k (Kiro grok) exit 0: Hán-Nôm OCR DEAD (public system with app already does it), Baybayin/Jawi WEAK (Kraken Jawi model public, CER 3.7%), Bliss+WAI-Adapt CONDITIONAL (bci-av released 2026-11-23; BCI licence CC BY 4.0; test LLM WSD vs first-match on 50 sentences), Classic Mac CONDITIONAL (stop if What the .SIT!? shows Type/Creator), QCN/NoiseTube DEAD (MyShake, NoiseCapture), Pad++/Many Eyes DEAD. No same-contest rivals found on pages opened.
- ~13:09 s3a (Claude) done: Whyline CONDITIONAL (beat coding agent + chrome-devtools-mcp on 5 seeded bugs, ~1h test); Code Bubbles WEAK (commit 2026-11-20, not dead), OpenCFU WEAK (WeCFU), Taverna WEAK (dead SOAP services), CoScripter WEAK (EasyAgent, Browser Autopilot), IRAF DEAD (v2.18.2 2026-09-09).
- ~13:09 s3b (Claude) done: Vocal Joystick CONDITIONAL (Gameface archived 2024; Parrot.PY discrete only; spike ≥85% 4-direction vowel classification on laptop mic), PLUMB→Mermaid sonification CONDITIONAL, EdgeWrite gamepad CONDITIONAL-weak, SUPPLE++ WEAK (Google NAI 2026, overlay backlash), Kinect/Wii WEAK, MYCIN WEAK (ELIZA EXHUMED won Kiroween 2025), Keller PSI DEAD. s3a/s3b reused W1/K1 numbers without reopening PDFs.
- Scores computed by coordinator from card score lines (both rubrics) → research-room.md.
- P2 stopped before S4 as approved.

## S4 spikes (user approved ~13:25: "Tiến hành spike ngay cho Vocal Joystick, Whyline và Bliss"; no more discovery/multi-agent rerank; final rerank on experimental evidence + official Kiroween rubric; evaluate VJ+EdgeWrite without assuming combination is better; agents may propose better directions; then implementation)
- Scope: code runs only in RUN/spikes/<name>/; public data downloads as data; local-only npm/uv installs listed per task (playwright-core, numpy/scipy); system chromium headless; no AI CLI spawned by workers — Coordinator runs LLM baselines (Whyline agent baseline, Bliss LLM disambiguation). Prompts: prompts/spike-common.md, spike-vj.md, spike-whyline.md, spike-bliss.md. Thresholds fixed in prompts before launch.
| Spike | Route | Dispatch / terminal |
|---|---|---|
| vj | Claude Sonnet 5.5 high | ctx_7cccb99e7bd9 / term_f0e8c0b8 |
| whyline | Claude Sonnet 5.5 high | ctx_5db27e9329d9 / term_19a52373 |
| bliss | Claude Sonnet 5.5 medium | ctx_63c11f56fe3c / term_5202d893 |
- ~13:30 User: Codex 5h quota is full again; use Codex with model/effort matched to the task. Last rollout rate_limits snapshot (94%) predates resets_at 1795937041 < now → treated as reset. Plan: Codex gpt-6.2-sol medium = Whyline coding-agent baseline (strong, realistic baseline); Codex gpt-6.2-sol high = single final rerank (most consequential judgement). Bliss LLM step stays on a cheap model (Haiku via Kiro) because that is what a product would call.
- ~15:50 bliss spike done (Q2 gap confirmed: bci-av has no text→symbol/W3C feature; Q3 PASS: bci-av IDs = W3C registry IDs, 99.2% first-gloss match; licence conflict BY vs BY-SA). Coordinator ran blind LLM step: gpt-5.6-luna 98% and claude-haiku-5.5 98% vs first-match 48%, Lesk 60% → Q1 PASS (ceiling-type test; see spikes/bliss/COORDINATOR-LLM-STEP.md).
- ~15:57 vj spike done: real Hillenbrand 1995 (93 speakers, via Wayback). Offline per-speaker 4-class frame acc 93.0% for pre-declared {i,æ,ɑ,u}, 98.6% for {i,ɑ,u,ɝ} (chosen after results — flagged by worker). Browser end-to-end (headless Chromium fake mic, 8 speakers, 1913 frames) 93.6%, worst 87.3%; latency ~43 ms p95. 0 dB babble → 83.6% (INCONCLUSIVE). Verdict Q1 PASS (conditional on live test with user voice; testkit live-test.html). Q2 EdgeWrite: 4 directions cannot enter s,v,x,z; 5–11 WPM estimated → scope > value. Agent proposals: user-chosen 4 sounds + separability warning; 5th class for click; confidence gating. ~220 MB data/.venv/node_modules not to commit.
- ~15:58 whyline spike done: 143-line vanilla app, 5 bugs + 2 controls, ground truth sha256-frozen before tracer; Babel instrumenter + runtime tracer; Q1 PASS: 5/5 correct line in 2 actions, 0/2 confident-wrong, overhead ≤1.56× (v1 failed 2.89×; noise ≈ threshold). Caveat: same author wrote bugs and rules; out-of-sample probe 3 new bugs → 0/3 correct (0 confident-wrong) → tracer overfit risk. Q2 baseline: Coordinator runs Codex gpt-6.2-sol medium, codex exec --sandbox read-only, fresh session per case, cwd = isolated app copy in scratchpad (no ground truth reachable), runner scratchpad/wl-run/run.sh.
- ~16:10 Whyline Codex baseline (gpt-6.2-sol medium, read-only, isolated app copy, fresh session/case): 5/5 bugs + 2/2 controls, median 38.3 s → pre-set Q2 rule FAIL for Whyline (advantage UI/time only). First runner attempt failed on a shell quoting bug (no case ran); rerun via run.py. Details spikes/whyline/baseline/COORDINATOR-BASELINE.md.
- ~16:15 Final rerank: Codex gpt-6.2-sol high, codex exec read-only, 122 s, prompt prompts/final-rerank.md → final/rerank-codex.md. Ranking (official 5 criteria /50): VJ 36 (medium conf) > Bliss 32 > PLUMB/Mermaid 30 (desk) > EdgeWrite 27 > Whyline 26 > Classic Mac 24. Recommendation: VJ/VoiceDraw web conditional on live mic test; switch trigger to Bliss defined.
- User asked (~16:15) why they could not see Codex/Kiro/agy running: Bliss LLM step (kiro-cli), Whyline baseline and final rerank (codex exec) were run by the coordinator as background Bash commands, not in Orca terminals → invisible in Orca UI. Raw outputs saved in spikes/*/ and final/.
