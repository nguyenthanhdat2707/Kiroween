# Implementation worker rules (binding)
ROOT = /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen. Read first: AGENTS.md, .kiro/steering/*.md, .kiro/specs/vocal-joystick/{requirements,design,tasks}.md (revision 3), docs/clarification/architecture/ARCHITECTURE-v2.md and ADR-008…014. Reference behaviour (do not copy blindly; re-implement test-first, keep credits): docs/experiments/h4/{voicing.js,mouth.js,history.js,app.js}, kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js (MFCC must match ≤1e-5).
- Implement exactly your sub-tasks. **Write only paths in their `Owns:` lines.** Never edit tests (`packages/*/test`, `apps/web/e2e`, `tools/harness`), specs, steering, docs or other tasks' files.
- Use only constants from `packages/vj-dsp/src/constants.ts`; no new thresholds elsewhere. Strict TS, no `any`. Pure packages: no DOM/browser globals.
- Dependencies are installed (`node_modules`). Allowed: `npm run typecheck`, `npx vitest run <paths>`. No `npm install`, no git, no network, no deploy.
- When paired test files exist, run them; make them pass without editing them. If a test contradicts the spec, stop and write a short proposal in `docs/spec-debate/` (name `proposal-<task>.md`) instead of diverging.
- Finish with a report: files per sub-task, test results, open issues; then Orca worker_done.
