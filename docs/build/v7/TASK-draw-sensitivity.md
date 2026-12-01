# v7 task — lower head sensitivity while drawing

Owner, 2026-12-01, after real use: "when I pick a drawing tool, lower the sensitivity: a slight head turn changes
almost everything. Curves are hard to draw." Interaction table is unchanged (this tunes how far the cursor moves per
degree while drawing; no gesture, meaning or button-row change).

## Facts (coordinator, Confirmed in code)
- Head pointer maps ABSOLUTELY: `packages/vj-vision/src/head.ts:24` x = width·(0.5 + yaw/(2·yawRangeDeg)), with
  `YAW_RANGE_DEG = 22` (`packages/vj-dsp/src/constants.ts:89`): ±22° spans the whole stage, so on a large stage
  1° ≈ several percent of the width.
- Canvas confinement (`apps/web/src/app.ts:538–660`, variable `confined`) is active exactly when a drawing tool is
  armed / a draft is open and the cursor has entered the canvas (decision A in `docs/spec-debate/v5/DECISION-assist.md`).
- The pipeline already knows how to re-map without a jump: Reanchor shifts the neutral pose so the current head pose
  maps to a given point (`apps/web/src/pipeline/pipeline.ts:88–125`); Recentre (`setNeutral`) resets.

## Required behaviour
1. "Fine drawing" mode: while `confined` is true, cursor motion = DRAW_GAIN × normal motion, relative to where the
   cursor was when the mode started (no jump on entry). Provisional `DRAW_GAIN = 0.5` as a named constant.
2. Leaving the mode (draft finished / cancelled / tool change / Move) must not jump the cursor: shift the neutral pose
   (same technique as Reanchor) so the current head pose maps to the current cursor. Report the drift trade-off this
   creates over many strokes and how Căn giữa (Recentre) resets it.
3. Held (lock) and Reanchor behave as today; entering Held during fine mode and releasing must keep fine mode coherent.
4. Settings: one cycle button in "Cài đặt ▾" (`apps/web/src/ui/screens.ts:438`), e.g. "Độ nhạy khi vẽ: Thấp / Vừa /
   Như thường" (0.35 / 0.5 / 1.0), default Vừa, stored locally (pattern: ASSIST_KEY in `app.ts`). Optional voice hook
   only if trivial.
5. Filters, settle, leash, dwell radius: keep the numbers; check whether any pixel-based threshold (leash px, settle
   radius, dwell still radius, stroke point min distance 2 px in `core/session.ts`) now behaves differently at half
   gain, and report — do not retune without evidence.
6. Keep it pure where possible (a small pure function for the gain mapping, so Kiro can test it).

## Constraints
- Implementer: Antigravity. Owns `apps/web/src/pipeline/**` and, if needed, `packages/vj-vision/src/head.ts`.
- Concurrent work: Codex is implementing stroke completion + dot grid across `draw/**`, `core/session.ts`,
  `ui/overlay.ts`, `ui/screens.ts`, `app.ts`. In `app.ts` and `screens.ts` make only small targeted edits, never
  rewrite or reformat the file, re-read right before editing. Do not touch `draw/**`, `core/**`, `ui/overlay.ts`.
- Do NOT edit tests; do not commit; no new dependency. Run only tests for files you touch, at most 2 runs, plus
  `npm run typecheck --workspace @vj/web`.
- Report: `docs/build/v7/REPORT-draw-sensitivity.md` (change, constants, file:line, outputs, tests for Kiro).
