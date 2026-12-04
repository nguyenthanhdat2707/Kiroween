# Task: review v9 implementation (Codex, READ-ONLY)

Repo: /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen, uncommitted working tree (`git diff`, `git status`).
Spec: `docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md` (sections A-D). Rules: `AGENTS.md`, `docs/INTERACTION-FROZEN.md`.

Review the diff in `apps/web/src` for correctness bugs against the spec. Focus:
1. Pen-down countdown (core/session.ts, ui/overlay.ts): stroke starts at the cursor when the bar is full, not at the click;
   cancel paths (Back, "cancel", leaving the canvas, settings open, Rest, face lost) leave no half-started stroke;
   voice and eye paths both delayed; pen-up stays immediate; no wall-clock timers; double-click/duplicate command ids.
2. Settings/Teach head navigation (app.ts, ui/modalNav.ts, ui/screens.ts, ui/teachPanel.ts): focus never gets stuck, repeat at 900 ms,
   no eye click or dwell leaks to the canvas while a modal is open, threshold stepping stays in 0.6-1.8.
3. English UI: leftover Vietnamese user-visible strings; voice grammar/phrases (`PHRASES`) must be unchanged; default voiceLang 'en'
   must not break stored Vietnamese users.
4. Anything touching the frozen interaction outside the proposal.

Do NOT edit any file and do not run the full test suite. You may run `npx tsc --noEmit -p apps/web` once.
Report via worker_done: findings ranked by severity, each with file:line, failure scenario, suggested fix. Say "no findings" if none.
Known and out of scope: failing existing tests that assert old strings or instant pen-down (Kiro will fix tests).
