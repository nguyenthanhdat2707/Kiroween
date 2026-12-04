# Task: update tests for v9 (Kiro vj-test-builder; you own tests, NOT implementation)

Repo: /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen (current worktree, do not commit).
Spec: `docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md`. Implementation is done in `apps/web/src` and is NOT to be edited.

Known failing tests after v9 (strings are now English; Pencil / eraser pen-down now waits PEN_DOWN_DELAY_MS = 1000 ms
after the click/voice command, starting the stroke at the cursor when the delay ends):
- English strings: spokenSession, controlFaces, wordsCard, eyeCheck, drawGain, assist, stamps, spokenGate, v6Session; e2e/projectFiles.spec.ts ('Cài đặt ▾' -> 'Settings ▾').
- Pen-down delay (advance the session clock past PEN_DOWN_DELAY_MS before expecting a Preview stroke): freehandSession, completionSession, confine, v6Session.

Do:
1. Update the existing tests to the new behaviour. Update expectations to match the spec; if a test exposes a real implementation bug, do not
   change it to pass: write the case to `docs/spec-debate/v9/BUG-<topic>.md` and leave that test failing.
2. Add focused new tests for: pen-down countdown start/commit/cancel (Back, off-canvas aim, face loss, Rest, settings open), voice path delayed,
   pen-up immediate; settings/teach head navigation repeat (900 ms) and threshold clamp 0.6-1.8; "ok/okay/select" act only in a modal.
3. Run only the test files you touched (`npx vitest run <file>`), at most 2 runs total per file. Do not run the full suite; do not run Playwright.

Edit only test files (`packages/*/test`, `apps/web/test`, `apps/web/e2e`, `*.test.ts`). Report the list of changed files, pass/fail per file,
and any BUG files.
