The guide tests are in. The six changed files pass: 289 passed and 1 `it.fails` that documents a likely implementation bug (details below). That took two runs of `npx vitest run` on those files only. Typecheck was not run: `tsc` printed only npm notices and no result, so it is unconfirmed. `scripts/gate.sh` was not run, so nothing is marked complete or READY.

**Changes (test files only, nothing under `src/`):**
- **`session.test.ts`:** `emptyPoint` now takes the last `STUDIO_TOOLBAR` id (Help) and its hit area as the start of the Stop guard gap. The two failing tests ("negative control…", "does not mutate…") pass again.
- **`controlFaces.test.ts`:**
  - Help face with the guide on and off: label, hint, pressed, never disabled, across modes.
  - Guide off clears hints on the top row and Stop.
  - Start keeps its hint.
  - Everything except hints is unchanged when the guide is off.
  - Stop label and hint.
  - Lock hint "nhắm 1 giây" in Words mode.
- **`dockLayout.test.ts`:**
  - Help is the last `STUDIO_TOOLBAR` cell, the order is `…Pause, Help, Stop`, and Help sits on the Stop row.
  - Gap to Stop is at least `MIN_TARGET_PX`, for drawn rects and from Help's hit area.
  - Help meets the minimum size and its hit area reaches y = 0; hit-test points inside and outside the gap.
  - Help is absent from the Calibrate & Check screen.
- **`dockSession.test.ts`:** a native place on Help changes nothing in Move, Armed, Preview, after a finished shape, while Held, and in Rest.
- **`voiceIntent.test.ts`:** "bật hướng dẫn" parses to `guide-on` and "tắt hướng dẫn" to `guide-off`, including case, spacing and filler words. Both phrases are in `VOICE_GRAMMAR` and `VOICE_VOCABULARY`. A lone "hướng dẫn", "bật" or "tắt" does not switch the guide.
- **`wordsCard.test.ts`:** `describeIntent` returns the two texts, and `outcomeOf` shows them as an ok outcome.

**Two discrepancies with the task text:**
1. **Pen down on Help (expected-failing).** In `core/session.ts`, `activate()` lifts a down freehand pen before it checks the target. A place on Help therefore ends the stroke and returns the phase from Preview to Move, so the mode does change. The test is `it.fails` in `dockSession.test.ts`, marked `IMPLEMENTATION?`. Remove `.fails` once Help returns before `liftPen`.
2. **Colour and width cells keep their hints with the guide off.** The task says every face except Help and Start has hint `''`. The implementation clears hints before it builds the colour and width cells, so those keep "đang dùng" and "<n> px". I tested "top row + Stop are cleared" strictly and added a test that colour and width cells keep their hints. If the owner wants those cleared too, that test changes along with the implementation.

I left the existing untracked files `docs/build/v5/out-t5.md`, `err-t5.log` and the prompt file alone. I created no temporary files.
