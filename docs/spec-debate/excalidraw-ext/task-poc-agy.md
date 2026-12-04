Task POC-agy: finish the Excalidraw live-collab PoC that Codex started (Codex ran out of quota).

Read, in order: docs/spec-debate/excalidraw-ext/DECISION-poc.md (design, follow it),
docs/spec-debate/excalidraw-ext/task-poc-codex.md (deliverables a–f, allowed paths, rules: they all apply to you),
r2-codex.md and r2-agy.md (measured primitives). Codex's work in progress, not verified:
- apps/web/src/host/excalidrawPort.ts (new, 96 lines) and hook lines in apps/web/src/app.ts (search `hosted`,
  `excalidrawPort`; lines ~1, 271, 295, 330, 789, 815, 831, 907, 997, 1013, 2541). app.ts also holds MANY other
  uncommitted owner changes: touch only the `hosted`/host lines, never reformat or revert anything else.
- docs/experiments/excalidraw-ext/poc/: extension/ (manifest.json, content.js, worker.js, build.mjs, app/ build
  copy), check-poc.mjs, results-poc.json. The only check run failed: `#vj-excalidraw-overlay` never became visible
  (30 s timeout) — the iframe was not injected. Start by diagnosing that (manifest matches, content script world,
  `--load-extension` + `--disable-extensions-except` with launchPersistentContext, headless extensions need
  `headless: false` or the new headless mode / `--headless=new`; check chrome://extensions errors via the service
  worker or page console).

Two known blockers to fix inside the allowed paths:
1. `apps/web/e2e/unit/imports.test.ts` fails because `tools/harness/check-imports.mjs` has no rule for the new
   `host/` folder. Do NOT edit tools/harness or tests. Instead satisfy the existing rules: in
   tools/harness/check-imports.mjs only `app.ts`/`main.ts` are `shell` (may import anything); `core` may import
   model, layout, draw/model and must stay DOM-free (tsconfig.pure.json). Move the pure part (message schema,
   DrawOperation → message conversion, `hostEventAllowed`) to `apps/web/src/core/excalidrawPort.ts` with no
   `window`/DOM, and keep the window/postMessage wiring inside app.ts. Delete `apps/web/src/host/` afterwards.
2. The check fails before injection (above).

Verification you must run and report (each at most 2 attempts, then stop and write why):
- `npm run typecheck` (repo root) passes;
- `npx vitest run apps/web/e2e/unit/imports.test.ts` and the unit tests that cover files you touched pass
  (run from apps/web if that is how the config resolves);
- `node docs/experiments/excalidraw-ext/poc/check-poc.mjs` → results-poc.json with criteria a–e recorded honestly
  (b and c are driven by posting the app's own port messages, not by real head/eye gestures; say so);
- default app untouched: without `?host=excalidraw` nothing changes.
Then write docs/experiments/excalidraw-ext/poc/README.md (≤ 60 lines) as specified in task-poc-codex.md.

Rules: same allowed paths as task-poc-codex.md (plus apps/web/src/core/excalidrawPort.ts). No git commit/push, no
new dependency, no credential paths (~/.gemini included), no printing env vars, no network call carrying
audio-derived data. Time box ~45 minutes. Finish with worker_done listing pass/fail for a–f and files changed.
