# Fix the Codex v10 review findings (same rules as the original v10 task: apps/web/src only, no tests, no docs, no commit)

Verify each finding in the code first; if one is wrong, say why in worker_done instead of changing it.

1. [P1] `app.ts:71` EYE_PARAMS lock 1000 ms vs Settings double-close. The vision lib backdates the lock timer up to CLOSE_STAGGER_MS (100 ms) to the first eye
   closing, while Settings measures from both eyes closed. A 960 ms both-eye closure that is a valid first Settings blink can also fire Lock at 1000.
   Fix: make Lock count strictly from BOTH eyes closed, and remove the overlap with the Settings blink: the Settings double-close window becomes 250-900 ms
   (was 250-1000), Lock needs >= 1000 ms with both eyes closed. Keep the frozen gestures otherwise unchanged. (Do not edit packages unless unavoidable; say so.)
2. [P1] `app.ts:440,463`: with onsetMinVoicedFrames = 0 and no quality check, three similar unvoiced noise bursts pass and are saved as a command, and normal DTW can
   then match ambient noise. Add a take quality check before storing: reject ambient noise (e.g. flat, low-dynamic stationary noise: energy stays near the floor
   or the spectrum is noise-like with no onset peak), but keep intentional clicks (short, impulsive, strong onset) and hums/voiced sounds. Show a concrete reason
   ("That sounds like background noise — make a clear sound"). Keep the speaker-enrollment data separately validated (voiced frames only).
3. [P2] `app.ts:435,483` with `audio/spoken.ts:274`: teaching accepts ~1500 ms sounds, but normal recognition returns null for any DTW segment with frameCount > 140,
   so a long taught sound saves but never fires. Make the normal-mode duration guard consistent with TEACH_MAX_MS (2000 ms) for TAUGHT templates only; built-in
   grammar/ASR limits unchanged. Keep timeout/quality rejection.
4. [P2] `app.ts:457-459`: the ignored-tail return runs before `timedOut` updates the exclusion window; a continuous ~5 s sound produces a later tail accepted as a take.
   Suppress the whole utterance until end silence is actually observed, not a fixed 150 ms onset window.
5. [P2] `pipeline/pipeline.ts:396,430,560`: edge-assist is only active when drawGain !== 1, so the Normal preset (gain 1.0) never gets the outward ramp to EDGE_GAIN.
   Anchor and integrate in every fine-mode preset including 1.0; keep neutral-shift continuity when changing mode/preset (no cursor jump).
6. [P2] `ui/teachPanel.ts:271-283` and `app.ts:1735`: the Heard element is inside recBox, hidden when recording is null, and ASR is only enabled when teachCmd is null.
   So ASR text in Teach is never visible and the last take's notice is hidden at once. Move Heard outside the recording-only container, update it independently of
   recording state, keep it ~1500 ms (HEARD_HOLD_MS), and make sure the "Heard: your voice (take n/3)" notice of the final take is still shown after the take completes.

Run `npx tsc --noEmit -p apps/web` and `npm run typecheck --workspace @vj/web`; at most 2 targeted vitest runs. Report via worker_done: changed files and what you
decided for each item.
