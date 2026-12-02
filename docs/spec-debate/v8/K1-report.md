# K1 report: tests for fill engine, endpoint closing, double blink, magnet and dock

Role: test builder. No file under `apps/web/src` or `packages/*/src` was edited. Prompt: `docs/spec-debate/v8/prompts/K1-engine-tests.md`.

## Runs (2 of 2 allowed)

| Run | Command (cwd) | Result |
|---|---|---|
| 1 | `npx vitest run e2e/unit/fillEngine.test.ts e2e/unit/magnetDock.test.ts` (`apps/web`) | 38 passed, 1 failed (39 tests) |
| 2 | `npx vitest run test/doubleBlink.test.ts` (`packages/vj-vision`) | 22 passed, 0 failed |

Total: 60 passed, 1 failed. Nothing was skipped. The full suite and `scripts/gate.sh` were not run, so no task is marked complete and there is no READY verdict.

## Files

| File | Tests | Result |
|---|---|---|
| `apps/web/e2e/unit/fillEngine.test.ts` | 21 | 20 pass, 1 fail |
| `packages/vj-vision/test/doubleBlink.test.ts` | 22 | 22 pass |
| `apps/web/e2e/unit/magnetDock.test.ts` | 18 | 18 pass |

All property tests use fast-check `seed: 42`. Each test has a `// Validates:` comment naming the proposal section, review finding or file header it checks.

### fillEngine.test.ts
- **Gap closing and leak:**
  - A 100x100 box with a 4 px gap fills only the inside.
  - The same box with a 12 px gap returns `leak`, and `allowLarge` fills it.
  - A closed box larger than 50% returns `leak`.
  - `leakFraction` is honoured.
- **Seeds:**
  - An empty canvas can be filled.
  - A seed on a 5 px line nudges to a free pixel 3 px away.
  - A seed 4 px from any free pixel returns `on-line`.
  - Seeds outside the canvas, and NaN or Infinity seeds, return `out-of-bounds`.
- **Thin regions (review-codex #7):**
  - The fixed case (border x=40..45, y=40..60, seed (42,50)) is ok with area > 0.
  - A property over random thin rectangles (gapPx 0..3) is never ok with area 0, and the fill stays inside the border.
- **Span contract (property on random scenes):**
  - Spans are sorted by y then x0, with no overlaps.
  - Every span is inside the bounds.
  - Area equals the summed span lengths.
  - No span covers an original ink pixel.
  - The input mask is not modified.
  - Failure reasons are valid.
  - A non-vacuity check requires some runs to be ok.
- **closeEndpoints:**
  - The start is appended when the end is near it.
  - An anchor snaps only the last point.
  - Input is not mutated (frozen inputs).
  - Nothing close returns the same reference, as an example and as a property.
  - Degenerate inputs return the input unchanged.
  - An invariant property covers all inputs.

### doubleBlink.test.ts
Run with a 10 ms sample step so durations are exact.
- A proper double blink (300 ms closures, 400 ms gap) fires once, at the sample where the second closure ends.
- A property over closures of 250..1000 ms and gaps of 10..1200 ms fires exactly once.
- Natural 120 ms blinks never fire. Closures under 250 ms never fire, as a property.
- One-eye overlap does not fire: both closed for 30 ms, then one eye closed for 270 ms, twice, with the left eye or the right eye staying shut.
- A real double blink after such an overlap still fires.
- A second closure of 1000 ms that starts 1000 ms after the first fires. The review's case, closure 0-300 then closure 1300-1700, also fires.
- A gap of 1200 ms fires. A gap of 1210 ms does not.
- A closure over 1000 ms resets the pending first blink, and a 1.6 s hold never fires. This holds as a property, with or without a valid first blink before it.
- Refractory: a second double blink inside 1500 ms is ignored. One after the quiet period fires again. `quietUntilMs` is exactly the firing time plus 1500.
- `usable=false` clears a pending first blink, drops a second closure in progress, and returns an initial state.

### magnetDock.test.ts
- `CONTROL_LOCK_PX` is 14 and `CONTROL_PULL_PX` is 56.
- `magnetSnap` full snap:
  - A point inside a control, or within 14 px of its edge (including exactly 14 and a corner gap), lands on the centre.
- `magnetSnap` blend and range:
  - A partial pull happens between 14 and 56 px.
  - A property shows the pull weight stays in [0, 1], never increases with distance, and is continuous at 14 and 56.
  - A point beyond 56 px is untouched.
  - The nearer of two controls wins.
  - The hit area is used for the pull, and the cursor lands on the drawn rect centre.
- `magnetSnap` canvas and preview:
  - The canvas target is ignored.
  - The preview point snaps within 24 px (inclusive) and not beyond.
  - A larger `magnetPx` is clamped to 24.
  - A property checks both sides of the 24 px boundary.
- `dockScale` is 1 with no cursor and 1 at or beyond 1.5 x the longer side. It is 1.3 on the centre, stays in [1, 1.3] and never increases with distance (property), and a neighbour scales less than the centre.
- **DOM note:** `dockScale` lives in `ui/screens.ts`, which is DOM-heavy, so it is imported dynamically in `beforeAll`. The import loaded under the `apps/web` vitest environment and all `dockScale` tests ran. Nothing was skipped.

## Suspected implementation bug (1)

**closeEndpoints self-closes a very short open stroke** (matches review-codex finding 1, second half).
- Failing test: `fillEngine.test.ts` > `closeEndpoints` > "a stroke whose whole length is shorter than closePx is not self-closed (three points)".
- Input: `[(10,10), (12,10), (14,11)]`, no anchors, `closePx` 14.
- Expected: the same array reference. The prompt says "stroke shorter than closePx is not self-closed".
- Received: `[(10,10), (12,10), (14,11), (10,10)]`, with the start appended.
- Cause, in `apps/web/src/draw/model/fillEngine.ts` `closeEndpoints`: the self-close branch is guarded only by `points.length >= 3` and the end-to-start distance. It never checks the stroke's path length. A 4 px scribble therefore becomes a closed loop.
- The two-point case passes only because of the `length >= 3` guard.
- Test kept as is. Fix belongs to the implementer: require a path length (or extent) of at least `closePx`, or evidence of a loop, before self-closing.

## Expected-passing results worth noting
- `floodFill` already returns ok with area > 0 for the thin enclosed rectangle (review-codex #7). The fallback loop from `gapPx` down to 0 handles it.
- `stepDoubleBlink` already rejects the one-eye overlap (review-codex #5) and keeps the second closure alive past the gap window (review-codex #8). Both are now covered by regression tests.

## Not covered
- The prompt's "12 px gap with a box > 50% of canvas" is ambiguous. I tested two cases: a 100x100 box with a 12 px gap whose leaked region exceeds 50%, and a fully closed box larger than 50%.
- Priority when both the start and an anchor are within `closePx` is unspecified in the proposal, so it is not asserted.
- The seed-nudge rule is tested only at 3 px (ok) and 4 px (`on-line`). The tie-break order among equal-distance neighbours is not asserted.
- `dockScale` and `magnetSnap` constants (0.3 gain, smoothstep curve) are asserted by shape (range, monotonicity, endpoints), not by exact curve values.
- The 24 px preview limit assumes `TUNABLES.MAGNET_PX.max` is 24, as the `magnetSnap` doc comment states. I did not read `TUNABLES`.
