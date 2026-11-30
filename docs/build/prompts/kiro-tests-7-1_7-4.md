Implement [test] sub-tasks 7.1 7.4 of tasks.md. Follow docs/build/prompts/test-common.md.

---

# Report (vj-test-builder): BLOCKED, no test files written

Status of sub-tasks 7.1, 7.2, 7.3, 7.4: **not started, none complete**. No test ran.

Assumption: "7.1 7.4" in the prompt and the file name `7-1_7-4` mean the range 7.1 to 7.4. If only 7.1 and 7.4 were meant, the blockers below are the same.

## Blockers

1. **No command execution.** Every `execute_bash` call failed with "The permission request failed before it was answered" (`ls`, `cat`, `pwd`, `true`). I cannot run `npx vitest run`, so I cannot check imports, types or results. test-common.md requires non-stub failures to be fixed, and the work loop forbids marking a task complete unless its tests ran. Unrun files could also break the scoped typecheck in the gate.
2. **No directory listing.** I could only read files at known paths. I cannot confirm which stubs exist.
3. **Implementation modules for these tests do not exist yet.** `read_file` returned ENOENT for:
   - `apps/web/src/draw/model/state.ts` (impl 6.1, tested by 7.1)
   - `apps/web/src/core/session.ts` (impl 6.2, tested by 7.1)
   - `apps/web/src/calibration/controller.ts` (impl 6.7, tested by 7.4)

   Task 1.4 stubs only cover `apps/web/src/model/**` for the web app. Writing 7.1 and 7.4 means coding against `design.md` signatures alone, with no compiled import to check.
4. **Output path conflict.** test-common.md says never edit docs. You named this file as the output file, so I appended this report to it and kept the original prompt line.

## Not done: files per sub-task (all under their `Owns:` paths)

| Sub-task | Owns | Properties |
|---|---|---|
| 7.1 | `apps/web/e2e/unit/{draw,layout,session,cursor}*.test.ts` | P17–P23 |
| 7.2 | `apps/web/e2e/unit/{pipeline,clock,join,frameSource,cameraSource,resultToFaceFrame}*.test.ts` | P8, P28, P29, P32, P36 |
| 7.3 | `tools/harness/{check-vision-egress,check-vendor-hashes,check-credits}.mjs`, `tools/harness/test/{egress,hash,credits}*.test.mjs` | none (R6.7, R16.2, R16.5) |
| 7.4 | `apps/web/e2e/unit/{calibrationController,stores,screens}*.test.ts` | P6 |

I did not read `design.md` or `requirements.md` in full. The tasks.md read was truncated at the Traceability gaps section, which does not affect 7.x.

## To unblock

- Restore shell permission for `npx vitest run` and `ls`/`cat`, then re-run this prompt. Expected outcome: 7.1 and 7.4 fail against missing or stub implementations. I will report those as expected-failing and report any other failure as a defect to fix.
- Optionally, have the Coordinator add typed stubs for `draw/model`, `layout`, `core/{session,cursor}`, `calibration/controller`, `storage/*` and `ui/screens` (impl 6.1, 6.2, 6.7), so the imports resolve.
