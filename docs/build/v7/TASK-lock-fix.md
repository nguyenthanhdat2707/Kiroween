# v7 task — left-eye hold toggles the lock by accident (bug fix)

Owner report 2026-12-01 after use: "closing the LEFT eye often locks the cursor". Gesture table
(`docs/INTERACTION-FROZEN.md`) is unchanged: left-eye hold 0.5 s = Hủy/Hoàn tác; both eyes closed 1.5 s = lock toggle.
This is a bug fix in the detector, not a gesture change.

## Root cause (coordinator, Confirmed by reading `packages/vj-vision/src/eyes.ts`, `stepEyes`)
- One sample with both normalised scores > `closedAbove` (0.55) turns the closure into `which: 'both'`, and it never
  goes back to one-eye (`const which = c.which === 'both' || nowBoth ? 'both' : c.which`).
- For `'both'`, `stillClosed = !(leftOpen && rightOpen)`: the closure stays alive while ONLY the left eye stays closed.
- The lock timer counts from `bothMs` regardless of whether both are still closed, so a left-eye hold with a momentary
  right-eye squint fires `long-close` at 1.5 s. The Hủy wink is also lost (`cleanWink` false).
- Inferred: when the user closes the left eye, the right eye squints briefly past 0.55.

## Required behaviour
1. The lock fires only after BOTH eyes have been continuously closed for `longCloseHoldMs` (keep the existing
   `CLOSE_STAGGER_MS` start rule). If either eye opens (below `openBelow`) the both-eye timer resets.
2. A brief both-closed blip during a one-eye hold must not cancel that hold: when the other eye reopens, the closure is
   that one-eye hold again and its 0.5 s click can still fire (its timer from its own start is fine; it still needs
   the other eye clearly open, `otherOpenBelow`, at fire time). Keep the rule that the other eye must not stay closed
   (Codex v4 #6: a real staggered both-eye closure is not a wink) — decide a small tolerance (e.g. a blip ≤ ~150 ms)
   and document it as a named constant.
3. `lockProgress` must reflect the continuous-both timer (bar resets when one eye opens).
4. Consider a slightly stricter closed threshold for the lock (both eyes) than for a wink, as a named param; only if
   it does not break existing tests. Do not change `winkHoldMs` or `longCloseHoldMs`.

## Scope
- Edit only `packages/vj-vision/src/eyes.ts` (and `app.ts` only if the bar/tone wiring needs it). Do NOT edit tests
  (`packages/vj-vision/test/**`, `apps/web/e2e/**`) — Kiro writes the regression tests.
- Run `npx vitest run packages/vj-vision/test/eyes.test.ts packages/vj-vision/test/eyeSides.test.ts` at most twice;
  if an existing test encodes the buggy behaviour, do not change it: list it in your report.
- Typecheck: `npx tsc -p packages/vj-vision --noEmit` (or the repo's equivalent, see package.json).
- Report: `docs/build/v7/REPORT-lock-fix.md` — the change, the new constants, test results, and a list of synthetic
  sample sequences Kiro should test (left hold + right blip → back fires, no lock; both closed 1.5 s → lock; both
  closed 1.0 s then right opens while left stays → no lock; etc.).
- Do not commit.
