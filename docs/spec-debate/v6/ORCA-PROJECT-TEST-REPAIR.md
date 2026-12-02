# Task 22.2 repair: test correctness before production implementation

Act only as Kiro vj-test-builder. Visible Orca terminal, claude-haiku-5.5 medium.
Previous writer has finished both test files and is only waiting at worker_done shell approval.
No other test writer is editing them. You may edit ONLY apps/web/e2e/unit/projectFiles.test.ts
and apps/web/e2e/projectFiles.spec.ts. Do not edit source or specs. No models/subagents,
installs, commits or shell commands. Direct Read/Edit tools only. Coordinator runs tests.

Read these exact files plus apps/web/src/model/index.ts, draw/model/state.ts, core/session.ts,
core/history.ts, apps/web/e2e/unit/session.test.ts, and spec design Project files(R25).

Repair evidence-confirmed defects:
1. Unit file under e2e/unit imports ../../../src, but correct is ../../src (see existing tests).
2. INK_COLOURS elements are objects {name,value}, not strings. Use .value in COLOUR/lineArb.
3. Browser fixture '#ff7a00', width4 invalid: current defaults '#EA580C', width3.
4. Bare NaN / Infinity are invalid JSON tokens. Expect a nonempty JSON parse error, not a
   fabricated operations[0].a.x path. 1e400 parses successfully to Infinity: expect coordinate
   path there. Do NOT require production to accept invalid JSON or recover token paths.
5. menu action requires Tracking. Existing rig starts stopped/Inactive, so menu overlay does
   not open. For overlay/context tests use transition(initialMode(...),...) with a real
   constructed Tracking pointer, or session event sequence from existing session tests. For
   Undo imported shape test normal reducer may require live/Tracking: inspect undoOne before
   writing expectations. load-project itself MUST work with camera stopped, but unrelated undo
   does not have to bypass existing control safety. Test history via core/history studioOf or
   then activate tracking through existing test patterns. Add waiting state separately.
6. The unit failed-open test currently only parses bad JSON and checks an unrelated fake map:
   this is vacuous. Remove it or replace with a browser test actually importing over valid work
   and verifying subsequent Save still contains the original operations and recovery unchanged.
7. Add preservation tests for rawStroke, pairId, assistName, control, vertices, flipX,
   shapeAssist/symmetry, and reject invalid bools/negative IDs. createProject excludes extras.
8. Add browser draft gating using mouse toolbar Pencil or Line, proper current labels. Explicit
   Save/Open/Restore disabled during Armed/Preview. Autosave must not discard a draft or write
   its points. Add pagehide pending-flush test through actual localStorage result if practical.
9. Browser discard test currently expects key absent immediately after confirmation. App may
   resume autosave later, so this is fine in the immediate turn but do not require never saving
   again. Ensure recovery remains unchanged.

Do not weaken genuine R25 assertions just to match an implementation (production not written).
Use exact UI labels Save Project/Open Project/Restore previous drawing/Discard unreadable autosave,
file input aria-label Open Project file, status #gb-project-status. Settings existing label Cài đặt ▾.
No fake passing or skipped tests. Keep fixtures economical.

Report final changed paths, corrected cases and any coverage gaps in final chat. Do NOT run
worker_done shell command: it would open another permission prompt. Coordinator will read final
chat and files directly and settle coordination separately. Do not ask the owner to approve
read-only shell commands; do not invoke shell in the first place. Target ten minutes.

Placement: this machine (local), owner requires visible Orca agents here.
