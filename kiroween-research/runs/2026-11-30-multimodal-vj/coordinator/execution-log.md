# Execution log — Multimodal Vocal Joystick (30/11/2026)

Owner (30/11): keep Vocal Joystick; vowels stay but combined with head gestures / facial expressions / mouth shapes; owner's mapping ideas are examples only; agents analyse, debate and pick. Agents: 3 Claude, Kiro 2–3, others as usual. Orca run run_62413843fb94.

| Worker | Route / model | Scope | Handle |
|---|---|---|---|
| c1 | Claude sonnet-5-5 medium | multimodal fusion evidence | ctx_520abf7f48d3 / term_03530cfa |
| c2 | Claude sonnet-5-5 medium | concrete combined schemes + effort count | ctx_3792a2b719b7 / term_4ff53744 |
| c3 | Claude sonnet-5-5 medium | strain, usability, who needs it | ctx_ccabce985c39 / term_a57a840a |
| g1 | agy Pro gemini-4-hydrogen-high | rivals, novelty, demo story | ctx_0d5d6ed8576c / term_d8649a8e |
| k1 | Kiro mmvj-k1 claude-sonnet-5.5 | browser feasibility of fusion | term_4b9e3184, log coordinator/k1-run.log |
| k2 | Kiro mmvj-k2 claude-sonnet-5.5 | spec impact map | term_a07d5997, log coordinator/k2-run.log |
| k3 | Kiro mmvj-k3 claude-haiku-5.5 | verifier of decisive claims | term_81210ebc, log coordinator/k3-run.log |

Planned R2: Codex gpt-6.2-sol medium structured debate + selection.
Incident: zsh `${w^^}` bad substitution aborted the first Kiro launch loop (no terminals created); relaunched with plain marker `KIRO_EXIT=`.
- c3 worker_done (msg_df4900b5b375): short soft vowels ≤10/min and ≤5% phonation time; head = absolute pointer, high gain within ~±15° yaw biased downward, + recenter; evidence Li et al. 2025 neck EMG (summary only), Tracky Mouse issue #103 (2026). Gaps: no 2024–26 ALS/SCI first-person posts; onset evidence snippet-only; g1/k2/k3 had no files yet (terminal kept for a debate follow-up).
- c2 worker_done (msg_80081e33b72e): 3 schemes; recommend C 'Point·Mouth·Say' (head = position pointer; mouth-open 'ah', voiced optional, fused with jawOpen = place/confirm; short ee/oo only for menu/undo). Pumpkin: C ~6 vowels/~2 s phonation vs A (say-to-click) ~23/~7 s vs B (owner's literal head+ah=go) ~75–80/~23 s. jawOpen click-shift, talking false clicks, jaw fatigue unmeasured.
- c1 worker_done (msg_e5c56ddbe449): 3 fusion rules — head = position, voice = sparse commands; onset-anchored lookback (Kaur 2003: gaze leads speech onset by ~630 ms, ~95%); vowel + mouth-shape redundancy gate. Verified VJ 2005, Kaur 2003, Talon wiki, Meng 2022; Oviatt/MAGIC numbers snippet-only. Conceded rate-control toggle to c2/c3.
- ~11:55 owner: 'còn 8p nữa, tận dụng claude hết' → round-2 follow-ups sent to the 3 Claude workers (same dispatches): c1 PROPOSER (final merged design), c2 RED TEAM (attack consensus), c3 JUDGE (score all schemes + 30-min test). Output RUN/<w>/round2.md, 15 min. Delivery confirmed in c1 terminal.
- g1 worker_done (msg_b875dd4fe75b): VJ 2.0 distinct and competitive (16/25) only if it keeps user-taught 4 short vowel commands (≤300 ms) + MediaPipe head aiming + 2-point drawing; pop-click collides with Tokk; silent jawOpen-click overlaps Tracky Mouse (web). → direct challenge to c2's Point·Mouth·Say.
- Kiro k1/k2/k3 exit 0 (terminals closed).
  - k1: fusion feasible, +~26 agent-hours on top of an app with 0 code; main-thread contention risk (MediaPipe detectForVideo sync); short vowels never measured (H1 was sustained); cursor latch at onset; self-hosted bundle ≈18.8 MB; CSP needs 'self' + 'wasm-unsafe-eval'.
  - k2: additive spec change: 107/135 criteria and 40/45 properties kept; +26 criteria (R13 head, R14 command burst); +8 tasks (~29 h); 43 tasks all unticked; spec lacks D-18…D-21. **MediaPipe web usage telemetry** to odml.pa.googleapis.com conflicts with R12 privacy.
  - Coordinator verified: google-ai-edge/mediapipe issue #6407 (open, 2026-11-16): tasks-vision 1.2.2 posts usage stats every 60 s to odml.pa.googleapis.com/v1/log, no off switch; CSP blocking leaves console errors; reporters patch the logger out.
  - k3 verifier: WebGazer GPLv3, MediaPipe Apache-2.0, Gameface archived, Tokk MIT + tongue click/lip pop confirmed; 17-min dose and >15-min pilot unverifiable (403); M1's 0.65 bps not found in York paper; 2.67/5 fatigue confirmed.
- c3 R2 JUDGE (msg_c5b73a082746): G1 hybrid 28 = C2-A 28 > C1 26 > K1 25 > C2-C 24 > pop 21 > Turtle 17. Pick G1 hybrid: head absolute high-gain; voiced short 'ah' click gated by jawOpen with onset −100 ms lookback; ee/oo commands; strain HUD; Voice-Rest silent-mouth fallback. Verified Tracky Mouse ships open-mouth-to-click. T4 throat test (12 min voiced drawing, throat ≤1/10 now and +60 min) decides G vs C.
- c1 R2 PROPOSER (msg_f86681feb423): 'Point · Say-or-Mouth' — head absolute high-gain; one verb 'ah = do it here' via short voiced ah OR silent ah-shaped mouth hold (equal paths); ee = radial menu (tool/colour/size); oo = cancel/undo; head-away = rest; auto/dock recenter; 5 fusion rules (role split, onset−100 ms latch, burst rules, audio-visual gate, strain HUD budget). Dropped pop, low gain, head-still gate, rate control, 4-shape matching in v1.
- c2 R2 RED TEAM (msg_cdbad6b3fb8f): SURVIVE WITH CHANGES. Tracky Mouse issues #34/#73/#97/#106: jawOpen moves cursor, yawns click, mouth not detected when head tilts down (conflicts with c3 downward pitch bias). Default = voiced 'ah' fused with jawOpen + automatic silent voice-rest; upper-face pose; pitch-aware jaw threshold; eyes-closed click suppression; rebindable CommandSource; Classic 2005 vowel-direction mode for users without head control.
- R3 Codex gpt-6.2-sol medium arbiter launched: ctx_4691df052744 / term_d79f495e, prompts/r3-arbiter.md → r2/final-design.md. Claude terminals c1–c3 closed.
- R3 arbiter done (msg_416cd5258173): r2/final-design.md — GO conditional, 15/25. Final mapping + T1–T6 owner test + risks/cuts. Run finished; all worker terminals closed.
