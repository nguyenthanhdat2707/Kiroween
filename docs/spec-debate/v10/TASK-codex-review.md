# Task: review v10 implementation (Codex, READ-ONLY)

Repo: /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen, uncommitted working tree. v9 changes are also in the tree; review ONLY v10 (see below).
Spec: `docs/spec-debate/v10/PROPOSAL-edge-reach-teach-nav-speed.md` and `ADDENDUM-heard-in-teach.md`. Rules: `AGENTS.md`, `docs/INTERACTION-FROZEN.md`.
Files changed for v10: apps/web/src/{app.ts, pipeline/gain.ts, pipeline/pipeline.ts, audio/voiceSegmenter.ts, model/voiceTeach.ts, ui/teachPanel.ts, ui/wordsCard.ts}.

Review for correctness bugs. Focus:
1. Edge-assist gain (pipeline/gain.ts, pipeline.ts): continuity (no cursor jump when entering/leaving the band or switching fine mode / reanchor / lock),
   outward-only boost, moving inward uses the preset gain, the cursor never leaves the canvas, per-axis integration drift or windup, behaviour at gain preset 1.0,
   interaction with settle/leash and with lock + unlock recentre.
2. Lock toggle 1000 ms via the EYE_PARAMS override: no accidental toggle during a normal double blink or the Settings double close (250 ms-1 s twice),
   every hint string updated (no leftover "1.5 s").
3. Voice teaching (app.ts teach segmenter, audio/voiceSegmenter.ts, model/voiceTeach.ts): the floor following both ways cannot make noise count as speech;
   not resetting between takes cannot merge two takes or double count; any-sound acceptance with TEACH_MAX_TAKE_DISTANCE = 10 cannot accept silence/noise, cannot
   corrupt the speaker profile, and cannot make a taught template fire on chatter in normal mode more than before; failure messages are correct.
   Check that the live "Heard" line exists in BOTH normal mode and the Teach panel, shows ~1.5 s, and never sends audio-derived data off the device.
4. Head navigation: HEAD_REPEAT_MS 1500 and NAV_FIRST_STEP_MS 350 behave as specified; nothing else in the frozen interaction changed.

Do NOT edit any file and do not run the full suite. You may run `npx tsc --noEmit -p apps/web` once.
Report via worker_done: findings ranked by severity, each with file:line, failure scenario, suggested fix; "no findings" if none.
Known and out of scope: failing/missing tests (a Kiro test agent handles them).
