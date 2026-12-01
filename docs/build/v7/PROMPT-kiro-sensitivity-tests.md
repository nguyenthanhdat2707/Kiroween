You are the vj-test-builder for the v7 drawing-sensitivity mode. Read AGENTS.md, .kiro/steering/structure.md,
docs/build/v7/TASK-draw-sensitivity.md and docs/build/v7/REPORT-draw-sensitivity.md, and the implementation:
packages/vj-vision/src/head.ts, packages/vj-vision/src/types.ts, apps/web/src/pipeline/gain.ts,
apps/web/src/pipeline/pipeline.ts. Edit ONLY test files: add packages/vj-vision/test/drawGain.test.ts and
apps/web/e2e/unit/drawGain.test.ts (follow the setup style of packages/vj-vision/test/head.test.ts and
apps/web/e2e/unit/pipelineLock.test.ts). Never edit implementation.
Cover section 6 items 1 and 2 of REPORT-draw-sensitivity.md (pure gain/neutral-shift properties; pipeline: no entry
jump, scaled motion for 0.35/0.5/1.0, no exit jump + neutral sink, Held/Reanchor during fine mode, exit while Held,
setNeutral reset, setDrawGain mid-stroke). Item 3 (browser) -> list as Playwright work.
Note: another agent (Codex) is editing draw/**, core/session.ts, ui/** concurrently; failures in those areas are not
yours. Run from the repo root: npx vitest run <your two files> --testTimeout=60000, at most 2 runs.
If you find an implementation bug, do not fix it: report it. Write docs/build/v7/REPORT-sensitivity-tests.md.
Do not commit.
