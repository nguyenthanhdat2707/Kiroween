# v7 lock-fix implementation report

Status: implementation prepared; **NOT_READY** under the repository gate. No commit made.

## Scope and requirements

Followed `docs/build/v7/TASK-lock-fix.md`, required behaviours 1–4, and the frozen Click, Back and Lock rows. The brief has no numeric spec requirement/task ID. Changed implementation only in `packages/vj-vision/src/eyes.ts`; no tests, app wiring, dependencies or gesture meanings changed. Existing owner documentation changes were preserved. Final status also showed concurrent modifications to `apps/web/src/ui/overlay.ts` and `apps/web/src/ui/screens.ts`; this implementer did not edit those files. The gate result describes the working tree at its run time, not verification of those later UI changes.

## Confirmed cause and change

The previous detector permanently promoted a closure to `both`, kept it alive until both eyes reopened, and continued its lock timer while only one eye remained closed.

- `bothMs` now represents the active continuous-both timer, cleared immediately when either score is below `openBelow`. Both scores must exceed `closedAbove` to start a new timer; hysteresis retains it until an eye opens.
- The initial `CLOSE_STAGGER_MS = 100` allowance is preserved. `bothSeen` prevents applying that allowance again after an interrupted timer. A restarted timer starts at the new both-closed sample.
- `winkSide` retains the original one-eye side and its original start time. `otherClosedMs` measures each co-squint through its reopening below `openBelow`.
- New named constant: **`WINK_BLIP_MAX_MS = 150`**, inclusive. This is the task-authorized detector tolerance, not a change to a gesture duration; it is an initial engineering choice, not calibrated from an owner trace. A longer other-eye closure permanently disqualifies the wink for that closure. Margin checks remain in effect outside a pending blip, and the original eye must remain closed.
- While a blip is pending, no wink fires. After reopening within tolerance, the original hold can fire with the other eye below `otherOpenBelow`. One gesture per closure remains enforced.
- `lockProgress` uses the same timer as the lock gesture, so opening either eye clears the bar immediately. Existing app wiring already consumes this function.
- Considered a stricter lock threshold; did not add one. No recorded trace establishes a suitable value, and the continuous-timer correction directly addresses the confirmed fault. Thresholds and `winkHoldMs = 500` / `longCloseHoldMs = 1500` remain unchanged.

## Verification

- `npx vitest run packages/vj-vision/test/eyes.test.ts packages/vj-vision/test/eyeSides.test.ts`: **93 passed, 2 failed** (95 total). Tests unchanged.
- `npx tsc -p packages/vj-vision --noEmit`: passed.
- `git diff --check`: passed.
- One-off synthetic traces executed directly against the TypeScript module (no test files created): a 100 ms right-eye blip resumed the left hold and fired one left wink at 500 ms, without a later lock; both closed from 0 to 1500 ms fired one lock; opening right at 1000 ms suppressed lock through 2500 ms; closing both again at 1100 ms restarted progress at zero and fired at 2600 ms; a 150 ms blip preserved the wink and a 151 ms blip suppressed it. These are synthetic observations, not real-camera validation.

### Existing tests encoding the old behaviour

1. `packages/vj-vision/test/eyes.test.ts:355`, `P-eye-long-close`: seed 42, counterexample `[47, true, 4]`. Its lagged fixture has one eye already open at closure index 46 (1518 ms); the preceding both-closed sample is at 1485 ms. It expects a lock on the open-eye frame. Resetting on that frame correctly produces no gesture.
2. `packages/vj-vision/test/eyes.test.ts:503`, `P-eye-lock-progress`: seed 42, counterexample `[1, true]`. The property iterates over the lagged fixture's trailing frame with one eye open and expects non-null progress. The required reset returns null.

### Gate evidence and remaining blockers

Ran `scripts/gate.sh v7-lock-fix --no-review` (no agent review launched). Verdict: **NOT_READY**.

- Verdict: `docs/evidence/gates/20261201T195524-v7-lock-fix.json`.
- Logs: `docs/evidence/raw/gate-20261201T195524-v7-lock-fix/`.
- Scope failed: `gate_scope.py` only recognizes numeric tasks in `.kiro/specs/vocal-joystick/tasks.md`; `v7-lock-fix` is not registered. The gate also logged `KeyError: 'changed'` while deriving workspace scope, then continued with its fallback checks. Gate/spec files were not changed.
- Gate typecheck passed. Its fallback suite reran vision: 236 passed, the same 2 eye properties failed. This was the second execution of the eye tests; no further run was made.
- The fallback additionally reported 22 DSP failures across `command`, `constants`, `enrollment`, `parity`, `rejection`, and `templateMatcher` tests. These are outside this implementation's paths; baseline status was not separately verified. See `unit_property.log` for exact failures. Fusion passed 129 tests; web passed 1421 with 1 skipped. Browser harness and agent review were not run.

Kiro regression coverage, correction of the two conflicting properties, task registration and a READY gate remain outstanding. Owner camera validation is also still needed.

## Synthetic sequences for Kiro

Use normalized scores: open `0.05`, closed `0.9`; run each side symmetrically where applicable. Include regular camera frames between the listed transitions.

1. Left closes at 0; right closes at 200 and opens at 300; left stays closed past 1800: exactly one left wink at 500, no lock, lock bar null from 300. App maps the left wink to Back for a two-eye profile.
2. Same sequence with right reopening at 350 versus 351: 150 ms preserves the wink; 151 ms permanently disqualifies it. Include recovery after the original 500 ms deadline: fire only when the other eye clearly reopens.
3. Both close at 0 and stay closed: no lock before 1500; exactly one at 1500; no second gesture while held or on reopening.
4. Both close at 0; right opens at 1000 while left stays closed beyond 2500: no lock or wink; progress null from reopening. Repeat with left reopening.
5. Both close at 0; right opens at 1000 and closes again at 1100: progress restarts at zero; no lock at 1500 or 2599; lock at 2600.
6. First-eye lead of 99/100 ms versus 101/132 ms: preserve the initial stagger allowance only within 100 ms. Interrupt and restart within the initial 100 ms to ensure the allowance is not reused.
7. Other eye crosses `closedAbove`, then stays in the hysteresis band (e.g. 0.4): no wink while pending; reopening below 0.35 must occur within 150 ms. A both-eye lock timer already started should survive scores in the band but reset below 0.35. Check equality at both thresholds.
8. Multiple separated short co-squints: each timer resets on a clear reopening; no accumulated lock time. A single long co-squint must never become a wink after reopening.
9. Original eye opens during a blip while the opposite eye stays closed: no conversion into an opposite-side wink. An initially both-eye closure must never become a wink either.
10. Click already fired, then both close for longer than 1500: no lock from that same closure. After both reopen, a new both-eye hold can lock once.
11. Tracking loss, excessive pose/speed, smile or jaw opening during a blip/both hold: preserve the existing drop-and-require-open guard; no tail gesture after recovery.
12. Keep all side/profile normalization checks and exercise app lock-bar reset without changing the gesture table or layout.
