# Pending: add v3 tasks to tasks.md (Kiro spec run blocked)

Status 2026-11-30 22:55: requirements.md (R22–R24, amendments) and design.md ("Interaction v3") were applied by
Kiro spec mode (run v3-S1, haiku). Adding the tasks to tasks.md failed twice (v3-S2, v3-S2b): run 1 tried a shell
write and was denied; run 2 reported "no file write or edit tool" in its session, although v3-S1 wrote files with the
same flags. Retry limit (2) reached — stopped per AGENTS.md.

Content to add (proposal-v3 §C; placement per Kiro: blocks 22–23 after 21.5 and before "15. Checkpoint", 9.9a under
task 9 after 9.1; dependency graph: 22.2, 22.3 ← 22.1; 22.4 ← 22.3; 23.3 ← 22.4, 23.2):
- [x] 22.1 Parser + validator — R22.2–22.6, R22.10 — owns apps/web/src/model/voiceIntent.ts, draw/model/voiceShapes.ts
- [x] 22.2 Session `spoken` event + voice-feedback — R22.4–22.8, R24.3 — core/session.ts
- [x] 22.3 Spoken controller, latch, fast path — R22.7, R22.11, R22.12 — audio/spoken.ts
- [x] 22.4 Vosk adapter, fetch + CSP patch, hashes — R16.1 (A4), R22.9, R22.13 — audio/asrVosk.ts, scripts/fetch-vosk.sh, scripts/patch-vosk.py
- [x] 23.1 Settle stage — R23.1–23.3, R13.12 (A3) — packages/vj-vision/src/head.ts
- [ ] 23.2 Head trace recorder (impl done, owner run pending) — R23.4 — apps/web/src/app.ts
- [ ] 23.3 Owner tests T-head, T-asr, T-comfort — R23.4, R22.8, R22.11 — docs/build/OWNER-TEST-V3.md
- [x] 9.9a Eight preset colours in tests — R9.9 (A1)

Next try: run Kiro spec interactively (`kiro-cli chat --agent-engine v3 --mode spec`) or with the custom spec agent
that has fs_write on `.kiro/specs/**`.
