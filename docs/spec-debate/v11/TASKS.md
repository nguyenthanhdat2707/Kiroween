# v11 task list (parts) — owner starts each in Orca

Common rules for every task: repo /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen, current worktree, do NOT commit or push, English strings, no new dependency,
no network calls (except T6 which is design only), `AGENTS.md` and `docs/INTERACTION-FROZEN.md` apply. Implementation edits only `apps/web/src/**`; tests only in
`apps/web/e2e/**`. Whoever writes code does not write its tests. Run only touched test files (max 2 runs), one full `npx vitest run` in apps/web at the end of a test task.

## T1 (Kiro test) — fix 3 teach tests after round 4
Update `apps/web/e2e/unit/v10Seams.test.ts` to the permissive teaching: onset 6 dB (was 12), TEACH_MIN_SOUND_MS 120, TEACH_LOUD_FRAME_DB 6, TEACH_MIN_UNVOICED_PEAK_DB 10,
TEACH_MIN_ONSET_PEAK_DB 3, TEACH_MAX_REJECT_THRESHOLD 15, similarity gate removed (takeSpread informational only). Failing now: constants test (20 dB / 6 dB),
'loud but stationary flat noise is rejected', 'a quiet unvoiced sound is rejected even when peaked'. Rewrite to the new rules, add: a quiet voice (8 dB above floor) is accepted;
three different words are all accepted; pure silence and flat stationary noise (peak < 10 dB) are rejected with a reason; Teach live line shows 'Hearing a sound… keep going'
while speaking and the verdict for 3 s after a take. Tests only. Report totals via worker_done.

## T2 (Kiro code) — implement v11 A, B, C
Spec: `docs/spec-debate/v11/PROPOSAL-hold-drift-face-grace.md`. Edit apps/web/src only. Typecheck must pass. Report constants, changed files, failing tests.

## T3 (Codex review, read-only; depends on T2)
Review the v11 diff against the proposal. Focus: drift never triggers while the head moves (precision), speed/stop continuity (no jump), stroke continuity across face loss and
return, no double points, cursor never leaves the canvas, no interaction with Settings/Teach/Rest/pen-down countdown, frozen interaction unchanged. No edits. Rank findings with file:line.

## T4 (Kiro test; depends on T3 and the fixes from it)
Write tests for driftStep (trigger needs offset AND stillness 400 ms, smooth ramp, hysteresis, stop, edge, frame-rate independence), face grace (stroke stays open 3000 ms, returns
without jump, expiry gives Rest), angle readout toggle. Then one full `npx vitest run`.
Review fixes already in the code, test them too: click onset / voice commit / hold bar / dwell stop the drift within 150 ms; drift state resets on suppression, lock, Rest, face loss, tool change and
a fresh 400 ms hold is needed; drift also works in Move, Fill, EraseShape, shapes (only with the cursor on the canvas, clamped); step-size independence (10/16/33/100 ms agree within 3%, about 0.085 canvas
widths for 1000 ms at offset 0.8); grace deadline = lastFaceMs + 3000.
Also fix the 8 currently failing tests: 5 old face-rest tests (agyV4Regression x4, completionSession x1) expect an immediate stroke lift: rewrite them to the 3000 ms face grace (stroke stays open,
resumes on face return, Rest and lift only after expiry). 3 tests in v10Seams.test.ts (assessTakeQuality constants/flat-noise/quiet-unvoiced) were left over from teaching round 4 (T1 was dropped by the
owner): update them to the permissive teaching rules in T1 above (onset 6 dB, min sound 120 ms, loud frame 6 dB, unvoiced peak 10 dB, onset-peak 3 dB, reject threshold cap 15; similarity gate removed).

## T5 (Kiro test) — reproduce "pencil lost / stroke split after Lock then unlock"
Code reading: hold does not lift the pen. Write a session-level test that arms Pencil, draws, locks (CLUTCH), moves the head, unlocks, continues, and asserts ONE operation.
If it fails, write `docs/spec-debate/v11/BUG-lock-split.md` with the exact event sequence and leave it failing. If it passes, report that the cause is elsewhere (face loss) and list
which transitions in `core/session.ts` / app.ts can lift a stroke. Tests only.

## T6 (design only, read-only, any strong agent) — cloud voice assistant (owner approved the idea; the "no audio over network" rule will be changed by the owner if the benefit is large)
Write `docs/spec-debate/v11/DESIGN-cloud-voice.md`: opt-in push-to-talk assistant for choosing colour/width/tool and for re-teaching sounds, with spoken replies
(browser speechSynthesis or API TTS). Compare 2-3 concrete options (speech-to-text API + intent mapping; speech-capable model API; on-device only with TTS prompts): accuracy for a
non-native speaker, latency budget (target < 1.5 s), cost per session, key handling (server-side proxy such as a Vercel function, never a key in the browser; no AWS), privacy
UX (clear indicator, nothing sent without a button press, no storage), failure mode (offline falls back to the current on-device mode), hackathon demo risk.
Include the exact amended text for the `AGENTS.md` hard rule and an intent schema (JSON) limited to existing commands. Recommend one option. No code, no network calls, no edits outside that file.

## Not tasks (coordinator, after the owner uses the app)
Update `docs/INTERACTION-FROZEN.md` (pen-down delay, Settings head navigation, lock 1 s, Settings blink 250-900 ms, edge gain, drift, face grace, teach). Playwright smoke run.
