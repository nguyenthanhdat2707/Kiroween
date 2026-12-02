# Kiro K3 — make apps/web/e2e/unit/endpointClosing.test.ts real and green (TESTS only)
Read AGENTS.md. Never edit apps/web/src or packages/*/src. The file was written by a previous run WITHOUT shell access and has never run: 4 tests fail (they build no operations: "expected [] to have a length of 1", "Cannot read properties of undefined (reading 'points')").
Look at how apps/web/src/draw/model/operations.ts commits a Free stroke at pen-up (the endpoint-closing call and the rawStroke undo restoration, grep closeEndpoints / rawStroke) and at neighbouring tests (apps/web/e2e/unit/*assist*, *history*, *operations*) to reuse their helpers. Rewrite the 4 tests to drive the real pen-up path (prefer the draw/model functions directly over the whole session):
 - a stroke whose end is within closePx (14 + width/2, max 24) of its own start and long enough (path >= 2*closePx) is committed closed;
 - first undo restores the RAW open stroke, second undo removes it;
 - end outside the radius -> not closed; stroke shorter than 2*closePx -> not closed; Tự chỉnh hình OFF -> geometry as drawn.
Run `cd apps/web && npx vitest run e2e/unit/endpointClosing.test.ts` at most 2 times, then stop. If a test still fails because the IMPLEMENTATION is wrong, keep it failing and explain in docs/spec-debate/v8/K3-report.md (evidence: file:line, actual vs expected). Report there too: final pass counts.
