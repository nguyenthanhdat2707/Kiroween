# Round 4 (implementer): voice teaching is still too hard and shows nothing while the owner speaks

Owner (2026-12-02, after using v10): "5 tries, all failed", "no recognition display while I am pronouncing", "accuracy does not need to be high".
Edit apps/web/src only, no tests, no docs, no commit. Typecheck + at most 2 targeted vitest runs.

1. **Live indicator while recording (the main gap).** While a take is recording, ASR is off, so no text can appear and the "Heard" line only shows after a take
   already succeeded. Add a live line in the Teach panel driven by the segmenter state, updated every frame: "Listening…" (silence), "Hearing a sound… keep going"
   (speaking), "Too quiet — speak closer / louder" (level near the floor for >0.5 s), plus the level bar already there. When a take ends show the verdict at once:
   "Got take n/3" or the concrete reason. The owner must always see that the app hears them.
2. **Much easier acceptance.** Remove the "three takes must be similar" gate as a blocker: accept every take that passes a minimal check (at least ~120 ms of
   sound >= 6 dB above the floor, not longer than TEACH_MAX_MS). Keep `takeSpread` only as an informational score ("your 3 takes are similar / quite different — still saved").
   Loosen or remove the background-noise rejection (20 dB / flatness 0.5 / 6 dB) so a normal quiet room never trips it; keep it only for obvious stationary noise
   (energy never rises above the floor). Never reject a take for lack of pitch. If a threshold is uncertain, choose the permissive side.
3. After saving a command, matching in normal mode must still be reasonably selective: raise nothing, but make sure a taught word does not fire on silence/typing
   (existing guards). Say in your report what protects against false triggers now that acceptance is loose.
4. Explain in the report, from the code, the most likely reason 5 takes failed in v10 (which check rejected them), and what you changed.

Report changed files, the new thresholds, and which existing tests now fail (the test builder will fix them).
