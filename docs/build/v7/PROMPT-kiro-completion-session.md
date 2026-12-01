You are the vj-test-builder for v7 stroke completion and dot grid. Read AGENTS.md, .kiro/steering/structure.md,
docs/spec-debate/v7/DECISION-v7.md (owner-approved spec), docs/build/v7/REPORT-completion-grid.md and the
implementation it cites. Your scope: REPORT-completion-grid.md section 5 "Session flows" items 1-3 (exact ghost->commit, Undo->raw->remove->Redo, onset freeze and voice tail trim, lifecycle exclusions) through createSession / transition like v6Session.test.ts. Write apps/web/e2e/unit/completionSession.test.ts.
Edit ONLY your new test file(s); never implementation or other tests. Another Kiro test builder writes the other part
in parallel (pure model vs session flows): do not touch its files. Use deterministic synthetic strokes with seeded
noise (fast-check seed 20261201); test boundaries on both sides (e.g. 269 vs 270 degrees, 9.9 vs 10 percent).
Browser/Playwright items: list them in your report only.
Run: npm run test --workspace @vj/web -- <your files> (at most 2 runs). If a test reveals an implementation bug, do not
fix it: report location, evidence, trigger, consequence. Write docs/build/v7/REPORT-completion-tests-session.md.
Do not commit.
