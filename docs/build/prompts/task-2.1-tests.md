# Build task 2.1 [test] — Kiro vj-test-builder

Read AGENTS.md, .kiro/steering/*.md, .kiro/specs/vocal-joystick/{requirements,design,tasks}.md (revision 3) and docs/clarification/architecture/ARCHITECTURE-v2.md. Implement **sub-task 2.1 exactly as written in tasks.md**. Write only the paths in its `Owns:` line. Never edit implementation (`packages/*/src`, `apps/web/src`), specs, steering or docs.
Tests are written **before** the implementation exists (task 1 stubs are being written in parallel by another worker; signatures are in design.md). Use Vitest + fast-check with `numRuns: 100, seed: 20261129` and the tag comment format from tasks.md. Include negative controls. Do not run `npm install` (owner approval pending); you may not be able to run tests yet — say so.
Report: files created, what each test asserts, what could not be verified.
