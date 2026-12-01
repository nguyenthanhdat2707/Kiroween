Read-only flow review. Do not edit files, do not run installs or builds. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*,
~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables. Write your answer to stdout only.

Branch feat/v5-action-dock, commit dfa9b52 (`git show dfa9b52 -- apps/web/src packages/vj-vision/src`). Decided design:
docs/spec-debate/v5/DECISION.md and docs/spec-debate/v5/TOM-TAT.md (Vietnamese). The owner principle: easiest for a
user who cannot use their hands; voice is optional; everything done with the cursor works by head + eye action.

Walk these user flows step by step through the actual code (app.ts onEyes/actAt/stepDwell/pointer sink/faceState,
core/session.ts, layout/index.ts, packages/vj-vision/src/eyes.ts, calibration/eyeCheck.ts) and report where the user
gets stuck, surprised, or loses work:
1. First run, never speaks: Words only → Start → centre → eye check → pick violet → circle → freehand stroke → thick
   width → undo a mistake → pause → resume → export.
2. A user who cannot wink (eye check: no wink): the same card by dwell only.
3. A user who can wink only the left eye; glasses glare (eye check unusable).
4. Lock by long closure while a two-point shape has point A; unlock; continue the shape.
5. Freehand: travel to a colour cell with the pen down; leave the canvas briefly (< 300 ms) at the edge; face lost mid-stroke.
6. Pause then: face flicker, sit still 30 s, turn away and back, say "tiếp tục", wink on Tiếp tục, dwell on Tiếp tục.
7. A stored eye profile from v4 (has `triple`, no `longClose`).
For each problem: flow step, file:line evidence, what the user experiences, a concrete fix. ≤ 120 lines, most severe
first. No praise.
