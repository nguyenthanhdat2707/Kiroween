# Report: v7 completion and grid, pure-model tests (vj-test-builder)

Scope: `REPORT-completion-grid.md` section 5, "Pure model fixtures", items 1-5. Spec: `docs/spec-debate/v7/DECISION-v7.md` (sections 3 and 4).
Files written (new, tests only; no implementation or other test file touched, nothing committed):

- `apps/web/e2e/unit/completionModel.test.ts` (80 tests): `fitPartialStroke`, `validateCandidateSnapshot`, `stepCandidate`.
- `apps/web/e2e/unit/grid.test.ts` (49 tests): `gridPoints`, `stepGridSnap`, `snapDrawPoint`, `stepDrawSnap`.

## Run result (measured)

One run, within the 2-run limit:

```
npm run test --workspace @vj/web -- e2e/unit/completionModel.test.ts e2e/unit/grid.test.ts
Test Files  2 passed (2)   Tests  129 passed (129)   Duration 6.24s
```

All 129 tests passed on the first run. I did not run `scripts/gate.sh` (the coordinator owns it), so no task is marked complete and there is no gate verdict path to report.

Before writing the assertions I ran throwaway scripts (`node file.ts`, outside the repo, now deleted) to see what the implementation returns for each fixture. They were not test runs. A passing suite therefore shows the tests agree with current behaviour. Where an expectation came from a measurement, I pinned a margin on both sides of the threshold instead of the exact edge.

## Coverage by item

Every test group names its requirement label (`V7-4.*`, `V7-3.*`) in its `describe` title. Property tests use fast-check seed `20261201`. Noise comes from a seeded mulberry32 generator.

| Item | Covered | Boundaries pinned (both sides) |
|---|---|---|
| 1 Circle/ellipse | CW and CCW, start angles 0/37/250, uneven sampling, hand noise; circle preferred vs ellipse (>= 25 % rule); repeated traversal; backtracking | circle 269.9/270.1 (noise-free) and 269/271 (0.4 px noise); ellipse 299.9/300.1 and 299/301; 360 ok vs 365/400/720 null; backtrack 1 deg ok vs 5/6/8 deg null. Two properties over random start, direction, noise seed and radius. |
| 2 Rectangle/square | 3 sides + fraction of 4th, all start corners and windings, tilt +-14 deg; negatives L, U, open triangle, C-arcs 200/250, S-curve, spiral, wave | 4th side 0/5/9.5 % null vs 10.5 % (Rect) and 11.5 % (Square) accepted; tilt 14 deg ok vs 25 deg null. Two properties (>= 11.5 % accepted, <= 9 % null). |
| 3 Eligibility, residuals, snap fallback | non-Free, <3 points, NaN/Infinity, <16 px, `boundaryContact`, RMS gate (smooth wobble 6 vs 10 px peak), 20 px bump; inset left/right/top/bottom; recognise-first snap fallback; determinism, deep-frozen inputs, finite-output properties | inset 1.8/2.2 px (circle) and 1.5/2.5 px (rect). Max residual 0.07 vs 0.09 is pinned with `validateCandidateSnapshot` (bump 11/12 px entry, 14/15 px retention). Snap: a circle 2 px from a dot snaps; at 6 and 8 px the rigid snap is abandoned and the valid unsnapped fit is kept. An anchor at 3 px snaps; at 10 and 25 px it does not. Line endpoints snap independently (a only, b only, both, neither). Rect snaps rigidly (every vertex moves by the centre's vector). |
| 4 `stepCandidate` | 200 ms window (199 vs 200, stationary ticks, any start time by property), landmark drift, family restart, switch >= 25 % for 200 ms, same-family refit ignored, contradiction, boundary contact, fresh window after contradiction, `frozen` (keep, suppress pending, never promote), determinism | drift 1.8 vs 2.0 px (limit 1.89); challenger error ratio 0.7 (pending) vs 0.8 (ignored); retention bump 14 vs 15 px; trim leaving 275 vs 269 deg. |
| 5 Grid and snap | `gridPoints` exact `col*spacing`, counts, no drift when the canvas grows (property); `stepGridSnap` capture 8.9/9.1 px, `min(9, spacing/2)` for spacing 10 and 30, hysteresis 12.87 vs 13.11 px, retention beats a nearer dot, anchor 17.9/18.1 px, anchor > grid, retained anchor identity, ties by input order both ways, deleted owner / shifted index, NaN anchors, inset 1.9/2.1 px, `inset` option, edge dots, property for target selection; `snapDrawPoint`/`stepDrawSnap` priority anchor > grid > angle/square, angle 6.5 vs 7.5 deg, square 9.5 vs 10.5 %, gates | Gate matrix: `enabled=false` disables everything; grid off keeps anchors/angle/square; Free, ErasePen, EraseShape, Curve and Circle/Square/stamp previews never snap; Armed Circle/Square/stamps snap only to centres, not to Line ends; eraser ops give no anchors. |

## Findings

No implementation bug found: nothing failed. Three behaviours worth the owner's attention (all `nit`/`concern`, none `block`):

1. **concern: the "10 % of the fourth side" threshold is quantised by the 96-sample resample.**
   - Location: `apps/web/src/draw/model/assist.ts` `rectangleCoverage` (`GUIDES.fourthSide = 0.10`), coverage built from consecutive resampled segments.
   - Evidence (scratch scan, measured, noise 0.3 px): smallest fourth-side fraction that completes was 0.102 for 200x120, 0.110 for 150x150, 0.098 for 300x100 and 0.100 for 120x200. In the first fixed-fraction scan, 0.101 returned null and 0.105 completed (200x120).
   - Trigger: a drawer who stops at 10.0-11.0 % of the fourth side, depending on shape size.
   - Consequence: the ghost appears slightly later or earlier than the stated 10 %, and a 300x100 rectangle can complete just under 10 %. The effective threshold is about 10 % +- 1 point. My tests pin 9.5 % (null) and 10.5/11.5 % (accepted), so they do not flag this. The owner can tune it from traces; I did not treat it as a bug.
2. **Unknown: the runner-up ambiguity rule (`GUIDES.runnerUpRatio = 1.25`) is untested.** I could not build a stroke where two different valid families (other than circle vs ellipse, which has its own rule) fall within 1.25x of each other. Superellipse strokes (exponent 2 to 8) gave a circle, or null, never a rectangle. If the rule is reachable only through a shape I did not find, it is uncovered. It may be dead code for the current families; I have no evidence either way.
3. **nit: very jittery strokes are rejected by the winding check, not by the error gate.** A circle arc with independent +-6 px noise on every x and y at 1.5 deg spacing returned null although its RMS error is below 0.025 (scratch run). Slow-varying wobble of 6 px peak completes. This is conservative (stay freehand), and my RMS-gate test uses slow wobble for that reason.

Also observed, consistent with `REPORT-completion-grid.md`: a rigid snap moves circle centres by `a + (to - a)`, so the snapped centre equals the anchor only to about 1e-9, not bit-exactly. The tests use `toBeCloseTo(..., 9)` for those; the `snap.to` marker is exact.

## Not covered here (listed only, as instructed)

Session flows are the other builder's file. Browser/Playwright items from `REPORT-completion-grid.md` section 5, none written by me:

1. Canvas dwell + ghost: `"Giữ yên sẽ chốt hình"` badge after the 200 ms `DWELL_GRACE_MS`; the 1200 ms dwell commits the exact ghost; moving more than 20 px does not block ghosts during the grace period.
2. Dot grid alignment and PNG isolation: `#gb-ink` `borderWidth === 0px`, `backgroundPosition`/`backgroundSize`, dot alignment at DPR 1 and 2, after resize, and with `data-grid="off"`; exported PNG contains ink only (no dots, ghost or target ring); erasing does not erase dots.
3. Settings persistence and thick-ink visibility: `"Gợi ý hoàn thiện"` and `"Lưới chấm"` survive reload (`vj-completion-suggestions`, `vj-dot-grid`); a 32 px ink stroke over the ghost keeps the dashed ghost, halo and `"Chốt để hoàn thiện: …"` label visible.
4. Owner trace replay for the provisional constants (including the fourth-side quantisation in finding 1).
