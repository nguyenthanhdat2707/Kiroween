Now the layout test.
v5-T2 is done. I wrote the three test files and all 82 tests pass against the current implementation. I made no edits under `src/` and found nothing to mark `// IMPLEMENTATION?`.

**Runs:** I ran `dockLayout` twice. The first run had one failing test, caused by my own off-by-one in the exit-distance test (details below). The second run covered all three files and passed. `dockSession` and `controlFaces` ran once, in that second run. No temporary files were created. I did not run tsc on the new files, because `tsconfig.json` only includes `src/`.

| File | Tests | Covers |
|---|---|---|
| `apps/web/e2e/unit/dockLayout.test.ts` | 29 | Everything in the layout list. The top-row order, Stop gap and hit-area properties run on random stages from 1366×768 up to 3200×2000. |
| `apps/web/e2e/unit/dockSession.test.ts` | 33 | Everything in the session list. |
| `apps/web/e2e/unit/controlFaces.test.ts` | 20 | Every face the task lists, plus Words-mode and colour-cue checks. |

All property tests use fast-check seed 42. Every `describe` and `it` names the DECISION.md section or requirement it validates.

**Decisions for you:**
- **Exit-distance boundary:** `stickyHit` is half-open. A point exactly `exitPx` outside the left or top edge still counts as inside, while the right and bottom edges behave the other way. My first test assumed it was symmetric. I now assert "sticks" only up to `exitPx − 1` and "falls back" only from `exitPx + 1`. The pixel at exactly `exitPx` is not asserted. Say if the spec wants it pinned.
- **Native place while the cursor is Held:** I did not test it. The command table returns "nothing" for a native place when the pointer is Held, so a wink on a dock cell or on the Lock cell does nothing in Held. DECISION §2 says a wink activates a target "in every phase (Armed, Preview, Held)". Held is probably the locked cursor, where the head cannot reach a target anyway, but the text is ambiguous. If Held means the locked cursor, this needs a spec decision before a test is written.
- **Spoken "nghỉ":** DECISION says voice "nghỉ", but the parser only accepts "tạm nghỉ" and "tiếp tục". A lone "nghỉ" is deliberately excluded as too common in conversation. I tested the implemented phrases.
