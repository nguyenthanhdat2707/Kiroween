Run the two existing files first to see what fails.
All three files pass on the second run: 3 files, 129 tests, 0 failures. The first run, before any edits, showed 24 failures: 21 in `eyes.test.ts` and 3 in `eyeCheck.test.ts`. I didn't run `scripts/gate.sh`, so v6-T5 has no gate verdict and I haven't marked it complete. I also didn't edit any implementation files.

**`packages/vj-vision/test/eyes.test.ts`**
- The lock hold is now 1500 ms. The first firing frame is index 46 (1518 ms), and 46 closed frames (1485 ms) fire nothing.
- `LOCK_FIRE_IDX` is now 46, and the literal frame counts, `/800` progress divisions and stagger cases are rewritten against it.
- Property ranges that had hard-coded maxima of 45 now go to 80.
- Two cases that used 1 s closures (the reopening test and the two-hold test) now use 1.8 s. The control cases in the "cut" tests use a tail of 47 frames (the first frame that fires), because a 30-frame tail is no longer a valid hold.
- I added a case that a 26-frame closure (825 ms, where the old 0.8 s hold fired) fires nothing.

**`apps/web/e2e/unit/eyeCheck.test.ts`**
- Measured cases assert `swapMeasured: true`. The flags property now expects `swapMeasured` to equal `canRight || canLeft`, and `swap` to be the measured side when measured, else `DEFAULT_EYE_SWAP`.
- The glare and "cannot hold either eye" cases now expect `swapMeasured: false` and `swap: true` (the default).
- New cases: no side held, contradictory side steps (right and left both held on the same channel) staying unmeasured, and one unambiguous side step overriding the default.

**`packages/vj-vision/test/eyeSides.test.ts`** (new)
- `DEFAULT_EYE_SWAP` is true.
- `resolveEyeProfile`:
  - It handles a null profile, measured straight, measured swapped, and unmeasured profiles (old profiles, `swapMeasured: false`, no `swap` field), with and without the manual flip.
  - A property checks that `swap` equals (measured ? stored : default) XOR flip.
  - A second property checks that ranges and wink flags swap only when the runtime swap differs from the stored one.
  - Other checks: it doesn't mutate its input, flipping twice matches resolving with the opposite flip, and each raw channel keeps its own range.
- `normaliseEyes(eyes, null, true)`:
  - It swaps channels and keeps `smile`.
  - It returns the same object when not asked to swap.
  - Swapping twice restores the channels.
  - It doesn't mutate its input.
  - With a profile, the third argument is ignored.
  - It composes with `resolveEyeProfile(null, …)`.

I used two runs, the maximum. I created no temporary files.
