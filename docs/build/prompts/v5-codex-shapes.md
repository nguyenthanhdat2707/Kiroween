You are the implementer for one feature in this repository. Read AGENTS.md, .kiro/steering/{product,tech,structure}.md,
then docs/spec-debate/v5/DECISION.md and docs/spec-debate/v5/DECISION-shapes.md (the feature to build).

Rules:
- Edit only implementation files under apps/web/src (and packages/*/src only if truly needed). Do NOT edit or add test
  files (apps/web/e2e/**, packages/*/test/**): a separate test builder writes tests. Do not edit .kiro/specs.
- No new runtime dependency, no network, no git commit/push. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex,
  ~/.gemini, ~/.config, .env files; do not print environment variables.
- Keep the import rules (apps/web/e2e/unit/imports.test.ts: layout imports only model; core may import layout and
  draw/model; ui reads model and public package APIs; draw/render imports model and draw/model).
- Code comments and identifiers in English; user-facing text in Vietnamese.

Code map (read before designing): model/index.ts (DrawTool, DrawPhase, DrawOperation, Overlay, UiAction, AppMode),
draw/model/{state,operations,voiceShapes}.ts, draw/render/index.ts (strokeShape, renderOperations, renderPreview,
Canvas2DLike — keep render working with that minimal interface, extend it only with methods every existing test
double provides or add them optionally), model/voiceIntent.ts (SHAPES, SIMPLE, VOICE_GRAMMAR built from tables),
core/session.ts (activate, placeByAction, spoken/spokenAct, finishPreview, overlays, undoOrCancel), core/commandTable.ts
(overlay rules), layout/index.ts (CONTROL, STUDIO_TOOLBAR, layoutTargets/layoutSnapshot with `hit` areas, hitTest,
stickyHit), app.ts (controlFaces, CONTROL_HELP, actAt, stepDwell, guideLine, onControl), ui/screens.ts (target buttons,
ICONS, guide line), ui/overlay.ts, ui/wordsCard.ts (describeIntent, examples).

Build exactly DECISION-shapes.md. Design notes you must respect:
- Stamps as data: one module (e.g. draw/model/stamps.ts) with each stamp's id, Vietnamese name, aspect (free|keep)
  and its outline in a unit box (polylines and/or cubic/quadratic segments). Rendering transforms the points itself
  so the stroke width never scales. Thumbnails for the panel and the preview reuse the same data.
- The panel's cells must be real layout targets while it is open (pointing, wink, dwell, hover, guide line all reuse
  the existing machinery); closed → they are gone. Make the session's command table treat the panel like an overlay
  (background targets inert, Hủy/"hủy" closes). Layout geometry must stay deterministic and testable (pure functions).
- Top row now has 13 cells + Stop; check they stay ≥ MIN_TARGET_PX at 1366 px and that the Stop guard gap ≥
  MIN_TARGET_PX holds; shorten labels if needed (verify visually is impossible for you: reason about widths).
- Curve operation stores start, end and control point; undo/redo/history/PNG must work unchanged.
- Update controlFaces/CONTROL_HELP/guideLine/words-card examples for Bút chì, Hình mẫu, the panel and the curve.

When done: run `npx tsc --noEmit -p apps/web` and `npx tsc --noEmit -p packages/vj-vision` (must be clean), then
`cd apps/web && npx vitest run e2e/unit` once. Existing tests that fail ONLY because of intended changes are expected
(list them with the reason); fix the implementation for any other failure. At most 3 test runs. Finish with a report:
files changed, design summary, expected test failures with reasons, anything you could not do.
