# BUG: `model/voiceTeach.ts` has a value import from `@vj/dsp`

- Test: `apps/web/e2e/unit/imports.test.ts` > "real source tree" > "has no import-edge, type-only, any or purity violation" (unchanged test, now failing).
- Violation reported: `apps/web/src/model/voiceTeach.ts:1 [web-package-mode] model/ -> @vj/dsp: a value import where only import type is allowed`.
- Cause: v10 B.2 added `takeSpread`, which imports the values `dtwDistance` and `normalizeCepstralMean` from `@vj/dsp` (line 1). `model/` may only use `import type` from packages.
- Fix options (implementation owner): move `takeSpread` out of `model/` (e.g. a new `audio/` or `calibration/` module, re-exported where needed), or inject the two functions as parameters so `model/` keeps type-only imports.
- Not changed by the test builder; the test stays failing.
