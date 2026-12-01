Read-only code review. Do not edit files, do not run installs or builds. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*,
~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables.

Review commit dfa9b52 on branch feat/v5-action-dock: `git show dfa9b52 -- apps/web/src packages/vj-vision/src`.
Decided behaviour: docs/spec-debate/v5/DECISION.md (owner decision; do not argue the design, find defects in how it is
built). Context: docs/spec-debate/v5/out-seat5.md, .kiro/steering/*.md.

Find real defects only: state-machine dead ends (manual Pause / face Rest / Resume / Held / Reanchor), a wink or dwell
that acts on the wrong target or acts twice (app.ts onEyes → actAt, stepDwell, session native 'place'), freehand pen
lift races (app.ts pointer sink offCanvasSince, session liftPen/activate), dwell Midas-touch holes (canvas in Move,
Stop, re-arm), long-close detector edge cases (packages/vj-vision/src/eyes.ts), eye-check timing (eyeCheck.ts tMs),
layout hit areas overlapping or reaching Stop, availability re-send loop in app.ts faceState, ASR enabled in Rest,
anything that breaks undo/redo/history, PNG export or the R8.8 Stop guard. For each finding: severity
block|concern|nit, file:line, quoted evidence, the trigger (concrete inputs/sequence) and the consequence. No style
comments, no praise. At most 20 findings, most severe first. End with a one-paragraph verdict for an owner demo.
