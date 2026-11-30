# Build task 1 (1.1–1.4) — scaffold, contracts, constants, typed stubs [impl]

ROOT = /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen. Read first: AGENTS.md, .kiro/steering/*.md, .kiro/specs/vocal-joystick/{requirements,design,tasks}.md (revision 3), docs/clarification/architecture/ARCHITECTURE-v2.md (§1 boundaries and import table, §2 contracts, §4 module map) and ADR-008…014.

Do sub-tasks 1.1, 1.2, 1.3, 1.4 exactly as written in tasks.md. **Write only the paths in their `Owns:` lines.** Never edit tests, `.kiro/`, docs, scripts, the bench or research folders.
- 1.3: every numeric constant comes from design.md's constants manifest (and its sources); one module only; frozen.
- 1.4: signatures exactly as in design.md / ARCHITECTURE-v2; bodies `throw new NotImplementedError('<name>')`; no `any`; packages have no DOM types.
- **Do not run `npm install` or add packages to node_modules** (owner approval pending). Write package.json files with exact versions you intend (TypeScript, Vite, Vitest, fast-check, Playwright, `@mediapipe/tasks-vision` exact `1.2.3`) and list them in your final report so the coordinator can request approval.
- No network calls, no git commands, no deploys. Simple shell commands only. Never read credential paths.
Finish with a short report: files created per sub-task, any spec ambiguity (do not silently diverge — write it as a proposal in docs/spec-debate/ only if blocking, otherwise list it), then Orca worker_done.
