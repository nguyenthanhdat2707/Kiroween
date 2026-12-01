Read-only code review. Do not edit files, do not run installs or builds. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*,
~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables.

Review the changes on this branch against main: run `git diff main...HEAD -- apps/web/src packages/vj-vision/src
scripts` (tests and docs are context only). Context: docs/spec-debate/v4/TOM-TAT.md (Vietnamese decisions),
docs/spec-debate/INTERACTION-V3-DEBATE.md, .kiro/steering/*.md (privacy: no audio-derived data leaves the browser).

Find real defects only: correctness bugs, state-machine dead ends, races between the voice path (audio/spoken.ts),
eye gestures (packages/vj-vision/src/eyes.ts, app.ts onEyes), cursor lock (pipeline.ts lockAim/setLock, app.ts
syncLock, session.ts lock-event), freehand (session.ts strokePoint/confirm, operations.ts), CSP/vendor patch
(scripts/patch-vosk.py, fetch-vosk.sh), privacy leaks, and anything that breaks undo/redo/history or PNG export.
For each finding: severity block|concern|nit, file:line, quoted evidence, the trigger (concrete inputs/sequence), and
the consequence. No style comments, no praise. At most 25 findings, most severe first. End with a one-paragraph
verdict on whether the branch is safe to merge for an owner demo.
