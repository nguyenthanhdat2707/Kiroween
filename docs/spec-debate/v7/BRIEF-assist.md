# v7 debate brief — dot grid (3) and stroke prediction / completion (4)

Owner request 2026-12-01 (Vietnamese, paraphrased): "a mechanism that predicts and helps finish the path being drawn;
the background should be a dot grid so that drawing follows it more easily, and the prediction / stroke-improvement
model follows it too." Item 4 (prediction / completion) is the priority. Owner wants the best, easiest UX; schedule is
not a reason to cut (deadline 2026-12-05). Voice is never the only way to do something.

Seats: Codex (main, also synthesises), Antigravity Pro (independent proposal), Kiro (red team). Each proposal seat
writes ONE file and edits nothing else.

## Read first (sources of truth)
- `.kiro/steering/product.md`, `tech.md`, `structure.md`, `evidence.md`
- `docs/INTERACTION-FROZEN.md` — gestures and button layout are FINAL. You may not add a gesture or change a meaning.
  New behaviour must ride on existing actions: right-eye hold = click / pen up / finish; left-eye hold = Hủy/Hoàn tác;
  dwell; voice. A new on/off setting goes in the existing "Cài đặt ▾" menu (`apps/web/src/ui/screens.ts:438`), not
  the top row.
- `docs/spec-debate/v5/DECISION-assist.md` — current shape assist (decision B) and canvas confinement (A).
- Code: `apps/web/src/draw/model/assist.ts` (`ASSIST`, `snapDrawPoint`, `recognizeStroke`, `resampleStroke`,
  `operationAnchors`), `apps/web/src/draw/render/index.ts` (canvas painting), `apps/web/src/ui/overlay.ts`
  (preview/cursor overlay), `apps/web/src/core/session.ts` (drawing state machine, undo), `apps/web/src/app.ts`.
- Pointer = head pose through filters (`packages/vj-vision/src/head.ts`, `settle.ts`): jittery, slow, low precision;
  users have motor impairments. Eye click latency ~0.5 s hold.

## Facts established by the coordinator (verify if you rely on them)
- Shape assist today runs only on pen-up (`recognizeStroke`), needs closed shapes to end within 20 % of size from start;
  no live feedback while drawing; no grid; no smoothing of the freehand line beyond the head filters.
- Two-point tools already snap angle (7°), anchors (18 px) and squares (10 %).

## Coordinator's starting position (challenge it)
1. Dot grid: show it (spacing tied to physical cm, the same unit the voice sizes use; not in exported PNG). Snap to the
   grid only for ANCHOR points (line ends, circle centre, rectangle corners, corners of a recognised shape), never pull
   freehand pencil points (stair-step lines, fight with a jittery head cursor).
2. Completion: geometric, deterministic, no ML model and no new runtime dependency (sketch-RNN-like models are heavy and
   untestable). While the pencil is down, once the stroke confidently matches a shape (e.g. ≥ 60–70 % of a circle),
   draw a faint "ghost" of the completed shape; pen-up (existing right-eye click) accepts it; Hủy restores the raw
   stroke (same undo semantics as decision B). Shape recognition first, then grid snap of its anchors.
3. Open question: "predict the path" for open strokes (continue a straight line or arc to a grid point / existing
   anchor? smooth a wobbly line live?).

## What each proposal must answer (be concrete: numbers, files, functions)
1. Grid: spacing, look (dot size/opacity, both themes), when visible, export behaviour, how it interacts with
   confinement, zoom/resize, and with existing anchor snapping (priority order when both are within range).
2. Prediction/completion: which shapes and open paths; the live ghost (when it appears, when it disappears, how it
   avoids flicker between candidates — hysteresis); how acceptance and rejection map onto existing gestures only;
   live smoothing of the freehand line (algorithm, lag cost for a head pointer); partial strokes (arc → circle, two
   sides → rectangle, L → ?); symmetry is OUT of scope (built separately).
3. Failure modes for a motor-impaired head-pointer user: false completions, fighting the cursor, surprise. How the user
   escapes each one with existing gestures.
4. A test plan Kiro can turn into unit/property tests (pure functions, synthetic strokes with noise).
5. What you would NOT build, and why.
Cite file:line for every claim about current code. Mark claims Confirmed / Inferred / Unknown.

## Output
- Codex: `docs/spec-debate/v7/PROPOSAL-codex.md`
- Antigravity: `docs/spec-debate/v7/PROPOSAL-agy.md`
- Do not read the other seat's proposal. Do not edit code. Limit: about 20 minutes; ≤ 1500 words.
