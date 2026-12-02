# Independent final review of project files (task 22.1, R25)

Act as a read-only final reviewer. Visible Kiro agent, model claude-sonnet-5.5, effort high,
chosen for deep analysis of persistence, recovery and async/stale-event failure modes. Owner
explicitly authorized this model and requested all agents remain visible in Orca.

Read directly (no shell commands) steering/evidence, specs R25 / design Project files,
and these implementation files:
apps/web/src/storage/project.ts, apps/web/src/app.ts, apps/web/src/model/index.ts,
apps/web/src/core/session.ts, apps/web/src/core/history.ts,
apps/web/src/draw/model/history.ts, apps/web/src/ui/screens.ts,
apps/web/e2e/unit/projectFiles.test.ts, apps/web/e2e/projectFiles.spec.ts.
Use bounded line ranges for large files so source does not get silently truncated. No edits,
installs, agents, hidden subprocesses, testing or git commands. Coordinator owns implementation
and runs deterministic checks. Target ten minutes. Do not ask for shell discovery approvals.

Implemented scope: version1 .ghostbrush.json save/download/open, autosave, recovery swap,
reject invalid/unreadable documents, English file controls in existing helper settings.
No multipage/zoom/rotation. Imports keep coordinates and warn on canvas-size mismatch.
Tests are Kiro-owned, production is Codex-owned.

Evidence so far: web typecheck and Vite production build pass. 111 scoped unit/property tests
in projectFiles/session pass. Browser suite could not launch because bundled Chromium1255 is
absent; system /usr/bin/chromium and older Playwright caches exist. Do not call that a product
failure, and do not claim browser acceptance passed. Runtime browser install awaiting owner.

Review correctness, especially:
- imported drawing replacement is atomic against parsing/read errors and recovery write failures;
- autosave while a draft is open persists only committed ink, flushes on pagehide, avoids lost
  work from timers or concurrent reads; no corruption/recovery overwrite on failed imports;
- camera-off opening, startup restore, view coordinate handling and entry from fresh install;
- all delayed command sources, eye onset, spoken async results and pending media/centre/export
  tags cannot act incorrectly on a newly loaded document; compare context and onset guards;
- parser permits all production-generated geometry and editing fields, bounds total resources
  and recursion, rejects malformed values without render crashes or capture-data leaks;
- corrupt browser data remains preserved until explicit confirmed discard; failures stay visible;
- UI disabled states, callback safety, async file lifecycle, controls accessibility, no regressions
  to frozen head/eye interaction or settings keyboard handling;
- genuine test coverage gaps and actual counterexamples, not style preferences.

Report verdict pass/needs-fixes and ranked findings. Each block finding needs exact source
location, quoted evidence, reproducible trigger, consequence, smallest fix. Distinguish confirmed
bugs from inferred risk and untested behavior. Do not implement anything.

Finish in visible chat with the findings. Do NOT invoke worker_done or shell to report: prior
workers hit permission menus doing that. Orca will notify the coordinator that your turn ended,
and the coordinator will read your final report. No hidden agents.

Placement: this machine (local), the owner requested visible Orca agents here.
