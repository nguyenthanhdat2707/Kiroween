# v7 lock fix: test report (vj-test-builder)

Inputs: `docs/build/v7/TASK-lock-fix.md`, `docs/build/v7/REPORT-lock-fix.md`, `packages/vj-vision/src/eyes.ts`.
Edited: `packages/vj-vision/test/eyes.test.ts` (two properties), new `packages/vj-vision/test/eyesLock.test.ts`.
No implementation file was edited. Nothing committed.

## Results (measured)

Command: `npx vitest run packages/vj-vision/test/eyes.test.ts packages/vj-vision/test/eyeSides.test.ts packages/vj-vision/test/eyesLock.test.ts`
(the two named files plus the new one).

- Run 1: 116 passed, 3 failed. All 3 failures were mistakes in my new fixtures (a blip placed after the click had already fired; one wrong threshold expectation), not implementation bugs.
- Run 2 (after fixing only my fixtures; the new file was also run alone once in between): **3 files, 119 tests, all passed.**
- `npx tsc -p packages/vj-vision --noEmit`: no output (passed).
- Not run: full suite, `scripts/gate.sh`, Playwright. This report does not mark any gate task done; the gate verdict for `v7-lock-fix` is still outstanding (task is not registered in `tasks.md`, see REPORT-lock-fix.md).

## Changed existing tests (both encoded the old bug)

1. `eyes.test.ts` `P-eye-long-close`: the lagged fixture ends with a frame `[OPEN, 0.9]`; at n = 47 that frame was the 1518 ms frame, so the old code locked with the left eye already open (counterexample `[47, true, 4]`). Lagged closures now use `n >= LOCK_N + 1`, and the "fired before reopening" assertion allows for the lag frame. Comment cites TASK-lock-fix.md behaviour 1.
2. `eyes.test.ts` `P-eye-lock-progress`: the lagged fixture's last frame has the left eye open; it expected non-null progress (counterexample `[1, true]`). Progress is now checked only over the frames where both eyes are closed, and asserted null on the lag frame. Comment cites TASK-lock-fix.md behaviour 3.

## Tests added (`eyesLock.test.ts`, 24 tests, 1 ms sample timeline so thresholds are hit exactly)

| REPORT-lock-fix.md sequence | Tests |
|---|---|
| 1 left hold + right blip | one wink at 500 ms, no lock to 2000 ms, bar null after the right eye reopens; bar counts from the squint start; mirrored side |
| 2 blip 150 vs 151 ms; recovery after 500 ms | 150 ms keeps the click, 151 ms disqualifies (both sides); blip pending at 500 ms fires at its end (540); no wink bar while pending |
| 3 both closed | no lock before 1500, exactly one at 1500, nothing while held/reopening, bar 0.5 at 750 and null after firing |
| 4 one eye opens at 1000 | no lock, no wink, bar null from 1000 (right and left opening) |
| 5 reopen 1000, reclose 1100 | bar restarts at 0, lock at 2600 and not before |
| 6 stagger 99/100/101/132 | timer from first eye up to 100 ms, from second eye beyond; interrupted restart inside the first 100 ms does not reuse the allowance (lock at 1590) |
| 7 hysteresis/equality | running timer survives 0.4 and exactly 0.35, resets at 0.349; 0.55 does not start a timer, 0.551 does; in-band squint blocks the click, reopening must come within 150 ms |
| 8 repeated / long co-squint | five 100 ms squints: one click, no lock; one 400 ms squint never becomes a wink and clears the lock timer |
| 9 original eye opens during blip | no wink, no lock, no bars (both sides) |
| 10 click then both closed 2.4 s | only the click; a new both-eye hold afterwards locks once |
| 11 guards | face lost during a blip / both hold, jaw open during a blip: no tail gesture; a fresh hold after reopening still locks |

Properties (fast-check, seed 42, 100 runs): `P-eye-lock-fix-no-lock` (left hold + right blip of 1..150 ms at any time, either side, never yields `long-close`), `P-eye-lock-fix-click-survives` (click fires exactly once at `max(500, blip end)`, or at 500 if the blip starts after 500), `P-eye-lock-fix-long-blip` (blip 151..600 ms before the click: nothing fires), `P-eye-lock-fix-timer` (lock fires exactly 1500 ms after the last reopening, any interruption).
Sequence 12 is covered by the unchanged side/profile and app-wiring suites (eyeSides.test.ts passed unchanged).

## Implementation concerns (not fixed, not asserted)

- **C1 (concern, not a spec violation).** Location: `eyes.ts` `stepEyes`, `bothMs` computation and hysteresis. Evidence: trace `left 0.9 from 0; right 0.9 at 100, then 0.4 from 110 to the end` yields `long-close` at 1500 ms and no click. Trigger: during a left-eye hold, the right eye has one sample above `closedAbove` (0.55) and then rests between 0.35 and 0.55 (a half squint). The lock timer starts on that one sample (within the 100 ms stagger it counts from the left eye's start) and hysteresis keeps it alive. Consequence: the owner's original symptom (left-eye hold locks at 1.5 s) can still occur with a persistent partial right squint, and the click is also blocked meanwhile (`blipPending`). This matches the written behaviour 1 ("opens = below `openBelow`"), so I did not encode it as a test. Option for the coordinator: the stricter lock threshold in TASK behaviour 4 (e.g. require both eyes above a higher level for the whole timer). Needs the owner's recorded trace before choosing a number.
- Real-camera behaviour is unverified; all traces are synthetic.
