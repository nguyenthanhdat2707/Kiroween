# Execution log — Rejected Ideas Re-triage (29/11/2026)

User approvals (29/11): stop in-session subagents and use external workers via Orca; same prompt-only isolation as earlier runs; W2 may use Hydrogen instead of Neon when the task is not large; Codex model chosen by coordinator (gpt-6.2-sol medium). User: "ok rồi chạy đi tôi đồng ý".

Inputs: `RES/ideas/retriage-2026-11-29.md` (desk triage), `RES/ideas/cassette-deep-dive-2026-11-29.md`.

## R1 launch (Orca run_9ca12765e018, ~09:24–09:35)
| Worker | Route | Dispatch / task | Terminal | Scope |
|---|---|---|---|---|
| W1 | agy Pro, `env -u GEMINI_API_KEY agy --model gemini-4-hydrogen-high` | ctx_cd46f5452f13 / task_e4c2717fa35e | term_94e2903c | C02, C05, C06, C26, C28, C14–C17, C38, C39, C41, A-P2 |
| W2 | agy API route (Orca override), gemini-4-hydrogen-medium | ctx_995826d82450 / task_ad9916cda803 | term_f3a929c6 | C30–C32, A-P1, C-P1, multi-script legacy fonts |
| W3 | Codex gpt-6.2-sol medium | ctx_6efaadbb4374 / task_b1e438705efd | term_b0fdfccd | CS1, CS2, C10–C12, C34–C36 |
| K4 | kiro-cli 3.7.1, agent `retriage-k4` (claude-sonnet-5.5), headless, no tool-trust flag | — (Orca terminal only) | log `coordinator/k4-run4.log` | C20/C25, C21, C22, C24, C40, A-P4/O1-B |

Codex quota before launch: 5h window reset 06:03; weekly 50% (resets 03/12 13:22).

## Incident: Kiro agent not found (3 failed launches)
- `k4-run.log`, `k4-run2.log`, `k4-run3.log`: `Mode 'retriage-k4' not found`. Old agent `kiro-scout-k0` failed the same way → not a config error.
- Cause (verified by test): default chat engine is now **v2**; the agent files are v3 format. `--agent-engine v3` loads the agent (test reply "OK"). `--trust-workspace` was added too (loads workspace agents only; grants no tool trust).
- Working launch: `cd <repo> && kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent retriage-k4 '<prompt>'`.

## R1 progress
- ~09:35 W2 worker_done (≈10 of 50 min): 1 REVIVE (multi-script legacy-font PDF/document resurrection, from C32), C31 WEAK, C30/A-P1/C-P1 STAY DEAD.
- Coordinator check: pdf.js#19907 (2025-05-08) and xberg#2536 (2026-11-05) exist but are CLOSED; viparse 5★ pushed 2026-10-24; viparse-corpus 0★. W2 missed the render-to-image OCR counter-argument and gave unsourced "hàng tỷ tài liệu".
- Sent COORD-W2-1 (`coordinator/msg-w2-coord1.md`) as follow-up dispatch ctx_297716e52568.
- W2 after COORD-W2-1 (worker_done msg_10f6d9628592): pdf.js#19907 closed not_planned (kept as Q1), xberg#2536 fixed upstream (dropped); no 2025–2026 first-person user complaints found; render→OCR judged "good enough" for normal PDFs; multi-script C32 REVIVE → WEAK (2/4/3/3/3). W2 scope: 0 REVIVE. Coordinator note: W2's "VLM-OCR solves every script fully" is itself broad and lightly sourced; the downgrade does not depend on it (Q2 failure alone suffices). W2 terminal kept for R2.
- W1 worker_done (msg_6dc300dad346): 0 REVIVE; WEAK: A-P2 (verified-step + local PII guide; PageGuide/Pagewalk/Copilot Vision cover the core), C15 (merge into A-P4/O1-B), C02 (Briar maintenance mode 09/07/2026, no iOS; iOS sandbox blocks demo); 10 STAY DEAD (C05 Faxi, C26 BlueKai confirmed as Kiroween 2025 precedents).
- Coordinator spot-check (GitHub API): tinxai/pageguide 16★ pushed 2026-10-01 ✓; hamad501/pagewalk 7★ created 2026-04-13, last push 2026-04-21 (W1 wrote "cập nhật 25/09/2026" — minor mismatch, likely updated_at); briar/briar pushed 2026-11-27, not archived (consistent with maintenance mode; news page not re-opened by coordinator).
- W3 worker_done (msg_82a39c8bef71, ~48 min): 3 WEAK (CS1, C11, CS2), 5 STAY DEAD (C35, C12, C10, C34, C36). Key finding: audiojs `@audio/denoise-dewow` v0.3.1 (23/11/2026, MIT) is a free in-browser wow/flutter tool with hum/pilot reference and partial tracking — contradicts coordinator's earlier "no free browser tool found" (cassette-deep-dive). W3 also read WAIvePulse code (≤400-point hum curve), pyaudiorestoration code, verified RX 12 Advanced $1,399 and Capstan rent; own median-harmonic test failed the clean control (false correction 13.31 cents).
- W3 cost: Codex rollout 01a2251d… gpt-6.2-sol: input 36.2M (35.45M cached, 97.9%), output 66k (reasoning 9.4k). Quota after: 5h window 58%, weekly 59% (was 50% before launch).
- K4 finished ~09:33 (~6 min, one-shot; terminal auto-closed). Coordinator noticed only at 10:14: background watcher used `pgrep -f "agent retriage-k4"`, which matched its own shell → never exited. Watcher stopped. Lesson: watch the log file / exit marker, not pgrep on a string present in the watcher itself.
- K4 result: A-P4+O1-B "REVIVE có điều kiện (hẹp)" — Apple Support Community closed 20/11/2026; but soft-404/redirect-to-home detection already exists (Apify aiqlabs dead-link-checker, clearfetch, benhoyt/soft404); same-competition rivals Necrolink (Kiroween 2026), Deadlink (Devpost ~19/11/2026), Echo's of the Dead Web (Kiroween 2025). Innovation 2. C20/C25 WEAK (Convert-a-Card BL, Swedish pipeline do delta; new angle (c) "what the card has that the record lacks"; BPL CC0 ~410k cards). C21, C22, C24, C40 STAY DEAD.
- Coordinator check: luongs3/necrolink created 2026-11-04, README "Kiroween 2026 — Resurrection category. Dead tech = the broken hyperlink." ✓

## R2 cross-review (~10:15)
- W1 follow-up reopened by Orca on agy **API key** route with Hydrogen High (log cli-20261129_101503: "authenticated via gemini_api_key") → violates API-route frugality rule. Coordinator stopped ctx_f6049e115c4d and relaunched W1 on Pro route: terminal term_e58073a1 (`env -u GEMINI_API_KEY agy --model gemini-4-hydrogen-high`, log shows keyring + Hydrogen High), dispatch ctx_56ecd5e01bd5, target W3. Lesson: an Orca follow-up to a Pro-route (`--terminal`) worker reopens via the antigravity override = API route.
- W2 reopened on API route, Hydrogen Medium (as R1), dispatch ctx_7bbab4b75fc9, target K4. Done (msg_5a981fdddbcd): A-P4+O1-B downgraded to WEAK — extra same-contest rivals Séance, Lychgate, Gravekeeper (snippet-only; Necrolink verified by coordinator); C20/C25 WEAK agreed; combinations: (1) A-P4/O1-B + C15 for docs maintainers/moderators, (2) C31 + C32. Top 1 = none; backup A-P4+C15 if 50-link Apple Wayback test ≥80%.
- K4 R2 launched (Kiro, target W1), log `coordinator/k4-r2.log` with exit marker `K4_R2_EXIT=`.
- K4 R2 done 10:19 (exit 0; output `k4/r2-review.md`). Reviewed W1: A-P2 → STAY DEAD (edwin-luu/pointr, ShellHacks: patient pointer, re-looks after every action, never types passwords, 3 mock apps); C15 → STAY DEAD (SingleFile extension GUI, logged-in tabs, auto-save; withdrew merge into A-P4); C02 → STAY DEAD (bitchat/Bridgefy/Berty have iOS). Extra same-contest rivals: HyperCard/HyperTalk "For Kiroween 2026" (dev.to), HacKiroTube (snippet). Top 1: multi-script C32 conditional on ≤½-day test vs in-rolls/legacy_devanagari, viparse, Zawgyi/Limon converters. Coordinator note: K4 read W2's R1 table (REVIVE) — W2 itself downgraded C32 to WEAK after COORD-W2-1 (OCR counter-argument, no human Q2).
- W1 R2 done (msg_ee3ecdfc1a21, Pro route): reviewed W3. CS1 kept WEAK (half-day kill gate; Innovation 3→2, Presentation 5→4); C11 → STAY DEAD (Android blocks VOICE_CALL capture; Memora); CS2 → STAY DEAD (shred/tzxtools tzxwav/tzxcut/tzxmerge; W1 says v1.9.5 03/08/2026, GitHub mirror last push 2025-04-17, 119★ — release likely on Codeberg/PyPI). Same-contest cassette entries Ghost Deck and TapeBack (Kiroween 2026, Devpost opened by W1). Coordinator note: both are cassette-themed playback/voice-diary apps, not restoration — they overlap on theme/presentation, not on CS1's function. Combinations: C31+C32-VN; A-P2+C15 (both already killed by K4). Top 1: multi-script C32 (W1, K4 both) — but W2 downgraded it to WEAK after the OCR counter-argument.
- R2 complete. All workers idle.

## R3 synthesis (user: "chạy 1 đi")
- Claude Opus 5.5 high via Orca `--agent claude` (override claude-pro.sh), dispatch ctx_4250b661b11f, terminal term_f6dfa009. Process env has 0 of ANTHROPIC_API_KEY/AUTH_TOKEN/BASE_URL names → subscription route, not API key. Prompt `prompts/r3-synthesis.md`, output `synthesis/report.md`, time box 30 min.
- R3 done (msg_63f67d0a2769): `synthesis/report.md`. 0 REVIVE; WEAK ranking 1) C32 multi-script 2) A-P4 Apple threads 3) CS1 leaning dead. Resolved C32 conflict: W2's "OCR 0.990" was misread — viparse-corpus RESULTS: Tesseract 0.933 (ceiling 0.967), conversion 0.982 (coordinator re-checked via raw RESULTS.md ✓); Q2 failure stands. 7 synthesis spot-checks incl. curl 301 on discussions.apple.com.
- Progress files appended (current-state, research-log, next-steps item 23). Kiro credits 56.22/4000. Run finished; workers idle.
