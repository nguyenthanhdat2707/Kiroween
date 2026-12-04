# v10 — edge reach while drawing, easier voice teaching, slower head navigation (owner report 2026-12-02, after using v9)

Owner-reported failures, so rows in `docs/INTERACTION-FROZEN.md` may change. Only what is listed here changes.

## Evidence (coordinator, to be verified by the implementer)
- While a drawing tool is armed the cursor is "fine mode": `pipeline/gain.ts` `DRAW_GAIN = 0.5` (presets 0.35 / 0.5 / 1.0), applied from an anchor
  (`pipeline/pipeline.ts` `anchorFineAt`, `stepHeadPointer` gain). Gain 0.5 means the head must turn about twice as far to reach the same canvas
  point, so the canvas edges need an extreme yaw/pitch. Canvas confinement (`layout confineToCanvas`) then keeps the cursor inside.
- Lock/unlock: both eyes closed 1.5 s (`app.ts`, `INTERACTION-FROZEN.md`). The owner finds it too slow (0.8 s was once too easy to trigger by accident).

## A. Reaching the edges in fine mode
1. **Edge-assist gain.** In fine mode the effective gain depends on where the cursor is on the canvas and which way it moves:
   - interior: unchanged (the selected draw-gain preset, e.g. 0.5) for precision;
   - in the outer band (outer EDGE_BAND_FRACTION = 0.25 of canvas width/height, per axis) moving OUTWARD, the gain ramps smoothly
     (smoothstep, no jump) from the preset up to EDGE_GAIN = 2.0; moving inward uses the preset gain so there is no overshoot or snap-back;
   - the cursor must stay continuous (no teleport) and must never leave the canvas (2 px inset confinement stays).
   Put the pure function in `pipeline/gain.ts` (testable) and use it from the pipeline fine-mode step; keep the draw-gain setting working.
2. **Lock + recentre that work together.** Verify what the "Reanchor" pointer state does today. Required behaviour: lock near an edge
   (cursor stays), turn the face back to frontal, unlock; on unlock the head's current pose becomes the new neutral for that cursor position,
   so the cursor does not jump and the head is comfortable. If this is already the behaviour, say so in the report and change nothing.
3. **Faster lock toggle:** both eyes closed LOCK_TOGGLE_MS = 1000 (was 1500). Update bar, tone and every hint string that says 1.5 s.
4. Constants named and exported: EDGE_BAND_FRACTION, EDGE_GAIN, LOCK_TOGGLE_MS.

## B. Voice teaching must be easy and not about English
1. The user teaches ANY sound they like for each command (a word in any language, a click, a hum). Prompt text: "Say any short word you will remember for
   <meaning> — three times, about the same". The suggested phrase is only a hint.
2. A command is accepted when the 3 takes are mutually similar (reuse the existing distance/template machinery; choose a pass threshold
   so that three roughly alike takes pass and clearly different ones do not). It does NOT have to match any reference pronunciation.
3. When a take or a command fails, show the concrete reason and what to do (too short / too long / too quiet / too noisy / takes too different,
   with a number), never a silent retry. Keep the 1.6 s limit but make it 2.0 s. Shorten the initial noise measurement wait (0.5 s) if it is
   the cause of "nothing is ever recorded"; investigate `teachSegmenter` thresholds in `app.ts` (~380-470) and `audio/voiceSegmenter.ts`, and
   loosen only what the evidence supports; write what you found in the report.
4. **Live "heard" feedback** in normal drawing mode (not only in Teach): whenever a taught word is recognised, the HUD shows
   “Heard: <command> (your voice)” for ~1.5 s; whenever ASR hears a recognised command word it shows “Heard: <text>”. Reuse `hud/heard.ts`
   and the status dock; do not add network calls.
5. Taught words work for both languages' command sets as they do today. `Delete all samples` stays.

## C. Slower head navigation in Settings / Teach
HEAD_REPEAT_MS 900 → 1500. Also require the head to stay past the dead zone for NAV_FIRST_STEP_MS = 350 before the FIRST step (so a passing
glance does not move focus). Both constants exported from `app.ts` (or the nav module). Hint strings that quote a time are updated.

## Out of scope
Any other gesture; DSP changes; dependencies; network calls; tests (a separate Kiro test agent writes them).
