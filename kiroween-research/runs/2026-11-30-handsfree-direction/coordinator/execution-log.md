# Execution log — Hands-free direction (30/11/2026)

Trigger: owner after H1/H2 (hoarse after ~5 min; dwell-on-silence 3 ok / 10 accidental): pure voice control rejected; head+pop judged "not new enough". Owner asked for one research round to pick a direction; approved plan "Chạy như đề xuất" (4 agents, ~50 min, prompt-only isolation).

Orca run: run_6757633113be.

| Worker | Route / model | Why | Dispatch / terminal | Scope |
|---|---|---|---|---|
| M1 | Claude via Orca `--agent claude`, claude-sonnet-5-5 medium | scanning + evidence on fatigue | ctx_ff5142cade5e / task_232bf05e8c28 / term_a08a0ae1 | modalities, fatigue, users, competitors |
| M2 | agy Pro route `env -u GEMINI_API_KEY agy --model gemini-4-hydrogen-high` (log: keyring, Hydrogen High ✓) | owner rule for agy Pro; other model family | ctx_88d8abdc6980 / task_67ea3932c95d / term_ece37894 | Resurrection angle, same-contest rivals, demo story, vs K3 |
| K3 | Kiro `handsfree-k3` (claude-sonnet-5.5), `--agent-engine v3 --trust-workspace`, log `coordinator/k3-run.log` + `K3_EXIT=` marker | browser feasibility needs careful reading; Kiro Claude-only rule | term_f1b0e5cf | MediaPipe/WebGazer/audio-click feasibility, 3-day plan, 30-min spike |
| R2 | Codex gpt-6.2-sol medium (planned) | selection/screening = Codex role | — | cross-review + pick |

Incident: first M2 `terminal create` output was not parsed (pretty JSON) and was re-run → 2 agy terminals; duplicate term_727395bb closed before dispatch. `--worktree active` is not accepted by `worker-start` (selector_not_found); omitted.

## Added at owner request (~10:25): "thêm agent anti account pro, claude phân tích cái đau họng mỏi đầu" + "chạy song song"
| F1 | agy Pro Hydrogen High (keyring ✓) | fatigue physiology & strain budget | ctx_90b07ab8d18f / task_3a3a7d2ca4a0 / term_2192f538 | 30 min |
| F2 | Claude sonnet-5-5 medium | low-strain interaction designs + fatigue test protocol | ctx_7138a5c8aa8f / task_0843c4132583 / term_4d74959c | 30 min |

- M1 worker_done (msg_2ee376022762, ~15 min): top1 head/nose pointing + non-phonated pop or mouth-open pen toggle, dwell off. Phonation dose ~17 min continuous (PMC3158591, worker says verified); CameraMouse fatigue 2.67/5; webcam gaze 3.7–4° error (cannot draw); Gameface archived 2024-08. Gaps: no 2025–26 first-person evidence; non-voiced fatigue = inference.
- F2 worker_done (msg_b6172e351dd4): top1 'Nod & Chomp' = head point + jawOpen click (0 s phonation, no dwell, no mic); B head + pop; C head + short vowel nudge. M2 signal: 2025 Overall 1st InteractionKit already used MediaPipe face/head → Innovation weak. Gaps: no jaw-fatigue data, no 2025–26 first-person evidence.
- K3 Kiro exit 0: top1 head pointer + short pop/'ch' pen toggle (C2, conditional on spike), jawOpen = fallback (talking/yawn false triggers), 4 short vowels for tool choice = MAYBE; WebGazer NO (GPLv3 + accuracy). MediaPipe Face Landmarker 3.76 MB Apache-2.0 verified; laptop FPS unknown; CSP connect-src must become 'self'. Innovation 2–3/5.
- M2 worker_done (msg_5878ab48a6d4): ranks K3/Synergy 17/25 GO over "Camera Canvas + EyeDraw 2-Point Web" 16/25 MAYBE; mouth-sound/scanning NO (Tokk). Coordinator verified (30/11 ~10:50):
  - Tokk: GitHub subniin/tokk created 2026-11-20, pushed 2026-11-26, 0★; README: browser AudioWorklet sound-event engine (claps, knocks, tongue clicks, lip pops), MCP server + Kiro power, apps Click Talk ("a tongue click moves, a lip pop chooses") and Shoo!; Devpost /software/tokk HTTP 200 ✓ → function overlap with any pop/click input layer.
  - InteractionKit Devpost page: contains "1st Place", "Overall", "MediaPipe", "Holo-Board", "head tracking" ✓.
- F1 worker_done (msg_ec37103952be): sustained vowels exceed vocal vibration limits quickly; whispering → supraglottic hyperfunction in 69% of patients; webcam gaze fails; safest mix = 'Acoustic-Head Hybrid' (medial-canthi head position + 1-Euro + sigmoid gain + non-phonated pop/click + 2-point EyeDraw anchors), needs 30-min owner kill test.
- R2 Codex gpt-6.2-sol medium launched: ctx_af97ce47c0aa / task_3c21ebfc51e4 / term_a0ffd961, prompt prompts/r2-select.md, 20 min.
- R2 Codex worker_done (msg_4d23ea009ec8): pick K3/Synergy 16/25 conditional on 30-min gate (bundle ≤35 MB, ready ≤15 s at 25 Mb/s, RSS +≤500 MB, 4/4 behaviours ×3 cold loads, graph ≤3 s); hands-free variants 14–15/25 NO for this contest; Tokk licence MIT verified. Coordinator spot-check: NecroCore Devpost = "Bring dead programs back as WebAssembly, then prove they still behave." (Kiroween 2026) → concept-level rival to K3; HyperCrypt page lists "Kiroween 2026 (Best Resurrection)" as submitted-to. Terminals of all workers closed.
