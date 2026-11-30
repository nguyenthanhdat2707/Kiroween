The verdict is ready. Plan mode only lets me write the plan file, so it's in `/home/tdat/.claude/plans/read-docs-spec-debate-v4-brief-enumerated-dream-of-d337bd5e-b98d-45a0-9d74-25aab2c731f3.md`. Once you approve, I'll copy it into the empty `docs/spec-debate/v4/out-seat5.md`.

**Your three problems, checked against the code:**

1. **Offset after "chốt": the point is probably taken too late, and the head also moves when you speak.**
   - When the fast path acts on a partial result, the point is taken at "first partial arrived − 250 ms − 100 ms" (`audio/spoken.ts:142,164`). The 250 ms is a guess that was never measured. For a short word like "chốt" the partial can arrive later than that, so the point falls inside the word.
   - About 1° of head movement shifts the cursor about 30 px, so a small nod or jaw-driven pose change while speaking is enough to explain "quite a lot".
   - **Fix:** take the point at the moment sound starts minus 200 ms, using the loudness check `spoken.ts` already does on every audio block. I rejected blink, dwell and freezing the cursor for placing points.
2. **The cursor lock is broken in three places.**
   - "giữ" locks the cursor at the screen centre. The session's own pointer position is set once when the camera starts and never updated (`session.ts:191-195,513-517`); only the app's local `cursor` variable follows the head (`app.ts:157`).
   - The pipeline has no notion of a lock (`pipeline.ts:295`), and freehand keeps recording while "locked".
   - "thả" puts the cursor in a re-anchor state that no code ever finishes, so it stays stuck and shapes are refused.
   - **Fix:** use the existing, tested `stepClutch` from `packages/vj-vision/src/clutch.ts`. After "thả", the cursor waits for a still head, then continues from the locked point with an offset instead of jumping. "căn giữa" (Recentre) clears the offset.
   - If this slips, remove "giữ"/"thả" from the grammar so nobody can fall into the trap.
3. **Recognition: keep vosk-model-small-vn-0.4 and harden it.**
   - The grammar today is a loose list of about 90 single words in any order (`voiceIntent.ts:104`). Passing whole phrases should cut confusion, but I haven't tested that it works in vosk-browser.
   - Final-result words with confidence below 0.5 are silently dropped as `[unk]`, so part of "quite bad" may be ignored words rather than misheard ones. Your test logs need to separate the two.
   - I rejected the large Vosk model (I believe large Vosk models can't use a runtime grammar; that needs checking), sherpa-onnx (a new dependency and about 2 days of work) and switching to English.

**Blink:** I overrode all four seats. A long blink with both eyes (400–1200 ms) toggles the lock and nothing else. It's off by default, built last and cut first. A false lock is visible, adds no ink and is undone by another blink. Triple blink and any mouth signal are rejected.

**Where the seats were wrong:**
- Seats 1 and 2 said Voice-Rest gives a silent fallback. Nothing in the app produces jaw input, so switching to it leaves the user with no commands at all.
- Seats 1, 2 and 3 said "giữ"/"thả" pauses a freehand stroke. It doesn't; see the lock bugs above.
- Seat 2 got the fast-path timing wrong and underestimated the fill toggle.
- Seat 1 said an eraser breaks undo. It doesn't, because every stroke is redrawn from the list.
- Seat 4's "one word draws a whole card" depends on on-screen targets that don't exist.

**Build order:** about 17.5 h of implementation plus about 5 h of tests, with scope frozen at 2026-12-04 05:00.
1. Take the point when speech starts (2.5 h).
2. Working lock and re-anchor (5 h).
3. Harden recognition (2.5 h).
4. Freehand fixes (2.5 h).
5. Show current colour and width at the cursor (1.5 h).
6. Opt-in blink lock (3.5 h).

The palette, menu, new brushes, delete-under-cursor and any model change are cut. Six tests only you can run are listed at the end of the file; the first one, a head trace while saying "chốt", is what sets the 200 ms lead.

I couldn't call ExitPlanMode because it isn't among my available tools, so please approve the plan in plain text.
