Done. The Help pen-down case is now a normal `it`, and the file passes.

- **Edited:** `apps/web/e2e/unit/dockSession.test.ts` only. I changed `it.fails(` to `it(` for "changes nothing while the freehand pen is down (pen stays down, no stroke committed)". I also removed the two comment lines above it that carried the `EXPECTED-FAILING` and `IMPLEMENTATION?` markers.
- **Run:** `npx vitest run apps/web/e2e/unit/dockSession.test.ts`, one attempt. 64 of 64 tests passed, 0 failed. The Help test is included in that count and runs as a normal test.
- **Not done:** I did not run `scripts/gate.sh`, and I did not touch any implementation file.

Exit Code: 0
