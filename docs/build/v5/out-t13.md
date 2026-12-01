I updated `packages/vj-vision/test/eyes.test.ts` to the new eye behaviour. All 78 tests in it now pass (64 before, 16 of them failing). I ran only that file, once, with `npx vitest run packages/vj-vision/test/eyes.test.ts`. I did not run `scripts/gate.sh` or typecheck. I did not edit any `src` file and created no temp files. This task is not in a `tasks.md` and I marked nothing complete.

**What changed**
- **Params:** the old 600/1500 ms window assertions are replaced by `longCloseHoldMs = 800` and `otherOpenBelow = 0.5`, with the refractory still 600 ms. I added `lockProgress` to the imports and a short header comment pointing at the "Lock" row of `INTERACTION-FROZEN.md`.
- **Lock timing:** the lock now fires at the 26th closed frame (825 ms), while the eyes are still closed. The old closure window is gone. The rewritten tests cover:
  - one lock per closure, with `onsetMs` at the first closing eye, and nothing more when the hold continues or the eyes reopen;
  - blinks under 800 ms firing nothing, and the old 627 ms minimum now being silent;
  - the 99 ms vs 132 ms stagger boundary, and a one-eye lead longer than the stagger not counting toward the 800 ms;
  - custom params;
  - two separate holds toggling twice, which is the natural lock-then-unlock use.
- **Rest 3 s:** closing the eyes for 3 s locks exactly once, 825 ms in, and the reopening fires nothing.
- **Refractory interplay:**
  - A hold click that comes 594 ms after a lock still fires.
  - A hold click followed by a lock still fires both.
  - A lock after a click already fired in the same closure does not fire.
- **Cut by tracking loss:** a cut before the toggle suppresses the rest of the closure. A cut after the toggle adds nothing. Cuts are covered by a Codex #10 repro and a property test.
- **`lockProgress`:** new tests cover:
  - null when idle, during a one-eye hold, after firing and after a cut;
  - `(t − from) / 800`, within 0..1 and rising, reaching 0.99 on the last frame before the toggle;
  - the stagger rule, with a 99 ms stagger counting from the first eye and a 165 ms stagger from the second;
  - custom params.
- **Other eye threshold:** readings of 0.40 and 0.49 now fire a click and show a bar, while 0.5 and above do not. The click property test now draws the other eye up to 0.49. `winkProgress` has a new test that the bar hides when the other eye reads 0.5.

I kept one claim out of the tests. `stepEyes` does not check the refractory period when it fires a lock, so a lock can follow another lock immediately after a reopen. I tested only the lock-unlock case that follows from that. I did not assert that refractory blocks a lock, because the source doesn't do that.
