Now draw/session/freehand/wordsCard.
Now freehandSession and wordsCard.
All seven test files now assert the debate-v5 behaviour, and each ran green. I made no edits under `apps/web/src` or `packages/*/src`, and I found nothing in the src that looked wrong, so there are no `// IMPLEMENTATION?` markers.

`tsc --noEmit` is clean in both packages. I did not run the gate, so the task is not marked done.

Test runs, all passing:

| Files | Result |
|---|---|
| `packages/vj-vision/test/eyes.test.ts` | 35 passed |
| `apps/web` `eyeCheck`, `codexV4Regression`, `freehandSession`, `wordsCard` (one run each, 15 + 15 + 43 combined) | all passed |
| `apps/web` `session`, `draw` (one combined run) | 103 passed |

Two runs were needed on `eyes.test.ts` and two on `session.test.ts`. On `eyeCheck.test.ts` I needed a first run to find a failed script edit, but the run itself was only once.

What changed in each file:

- **`eyes.test.ts`:** I replaced the triple-blink block with a long-close block.
  - A closure of 627–1485 ms fires one `long-close` with `onsetMs` at the closure start.
  - A closure under 600 ms (natural blink) or over 1500 ms (resting) fires nothing.
  - Boundaries are tested at 594/627 ms and 1485/1518 ms.
  - Three quick blinks fire nothing.
  - The 600 ms refractory is checked against a wink (a wink 264 ms after a long close is swallowed; one 25 frames later fires).
  - The guard tests (yaw, pitch, smile, jaw, head speed) now run against a long close, and the profile fixture uses `longClose`.
- **`eyeCheck.test.ts`:**
  - The `triple` assertions are replaced by `longClose`, timed by the sample `tMs` against `LONG_CLOSE_CHECK_MS` = 500 ms (495 ms false, 528 ms true; sample spacing decides, not sample count).
  - Samples without `tMs` give `longClose` false.
  - The steps are [2000, 4000, 4000, 5000] with total 15 s and the "Nhắm CẢ HAI mắt…" text.
  - The no-wink text now advises "dừng con trỏ trên nút".
  - The scripted run uses two 700 ms closures.
- **`codexV4Regression.test.ts`:** a manual Pause stays in Rest on a bare `live`. It ends on `Rest` then `live`, which gives Tracking. I also added a test that voice "tiếp tục" resumes a Pause.
- **`draw.test.ts` and `session.test.ts`:** the width checks now expect `[3, 8, 16, 32]` with `INK_WIDTH_NAMES`.
- **`session.test.ts` PLACE tests:**
  - The R8.1 property now uses `hitRect` (hit areas reach the stage edge).
  - A new `emptyPoint` helper finds a point in the Stop guard gap. It checks with `hitTest` that the point is empty, and the negative-control and "does not mutate" tests use it.
  - I added two tests: PLACE at y=0 above the Line cell arms Line, and PLACE at the bottom edge selects a colour and a width.
- **`freehandSession.test.ts`:** the width words map as specified (nét mảnh/nhỏ 3, nét vừa 8, nét to/dày/đậm 16, nét rất to/rất đậm 32). I added a 32 px freehand-stroke test.
- **`wordsCard.test.ts`:** `describeIntent` now expects the four width texts, plus `rest` ("tạm nghỉ") and `resume` ("tiếp tục").

The session test harness reuses command id 1, so two PLACE commands in one session are deduplicated. The bottom-edge test uses a fresh session for the width check for that reason.

The temporary script I used for edits is deleted. `git status` shows only these seven files changed by me; `docs/build/OWNER-TEST-V3.md` and `docs/evidence/kiro-ledger.jsonl` were already modified before I started.
