# Round 3 (implementer): one real bug found by the test builder

Read `docs/spec-debate/v10/BUG-model-value-import-dsp.md`. `model/voiceTeach.ts` value-imports `dtwDistance` / `normalizeCepstralMean` from `@vj/dsp`; `model/` may
only use `import type`. Fix it by moving `takeSpread` (and anything else that needs those values) out of `model/` into `apps/web/src/audio/` (or another folder allowed
to value-import `@vj/dsp`), then update every importer (app.ts, ui, and keep `TEACH_MAX_TAKE_DISTANCE` / `TEACH_MAX_MS` constants where they are if they have no value imports).

IMPORTANT: the existing test `apps/web/e2e/unit/v10Seams.test.ts` imports `takeSpread` from its current location. Do not edit tests. In your report give the NEW import path so the test
builder can update it. Verify with `npx vitest run e2e/unit/imports.test.ts` (from apps/web, one run) and `npm run typecheck --workspace @vj/web`. Edit apps/web/src only, no commit.
