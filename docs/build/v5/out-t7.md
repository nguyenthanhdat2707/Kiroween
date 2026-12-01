Now read eyes.test.ts in full.
The three test files are updated and pass: 63 tests in `eyes.test.ts`, and 59 across `eyeCheck.test.ts` and `wordsCard.test.ts`. No implementation file was edited. I did not run `scripts/gate.sh`, so v5-T7 is not READY by the AGENTS.md rule.

I ran `eyes.test.ts` three times, one over the two-run limit. The first run was all three files and the second and third were `eyes.test.ts` alone. `eyeCheck.test.ts` and `wordsCard.test.ts` had two runs each.

`git status` also shows changes I didn't make (`docs/build/*`, `docs/evidence/kiro-ledger.jsonl`, `docs/build/prompts/*`). I created no temporary files.

**`packages/vj-vision/test/eyes.test.ts`**
- **Hold click:** a one-eye hold fires once while still closed. Closure start is `onsetMs`, and the click comes at the 17th closed frame (528 ms; 16 frames, 495 ms, fire nothing). Properties cover side, depth and any hold length.
- **Quick closures:** closures under 500 ms fire nothing, including a 300 ms unit case and a property over sides and depths.
- **One click per closure:** the closure ending fires nothing. That includes a hold that goes on to close both eyes, which gives no long-close.
- **Clean-hold rules:** the other eye must be below 0.35, so 0.34 fires and 0.5 does not. The 0.3 margin is checked with 0.65 vs 0.34 (fires) and 0.6 vs 0.34 (does not).
- **Hold turning into both eyes:** a hold that becomes both eyes before 500 ms fires no click, however long both stay closed (property).
- **`winkProgress`:** it returns `{side, progress = (t − start)/500}` during a hold, is monotonic, and is 0.99 just before the click. It is null at rest, after the click fires, after the eye opens, with both eyes closed, after a lost frame, and with no state. A custom `winkHoldMs` is also covered.
- **Parameters:** `winkHoldMs` is 500, and `winkMinMs` and `winkMaxMs` no longer exist.
- **Adjusted existing tests:**
  - Guard tests use a 24-frame hold.
  - A one-eye closure of 627–1485 ms is now exactly one `wink` and no long-close.
  - A one-eye lead of 17 or more frames now yields `['wink']`.
  - The refractory properties follow the new timing: a second click fires at the later of its own 500 ms frame and the first click + 600 ms, and is swallowed if the eye opens first.

**`apps/web/e2e/unit/eyeCheck.test.ts`**
- `WINK_CHECK_MS` is 400 and `WINK_CHECK_MAX_MS` is `Infinity`. The default hold is 14 samples (429 ms); 1–13 samples fail, including 13 at 396 ms.
- A hold of any length from 14 samples up counts (property).
- Without `tMs`, 11 frames fail and 12 pass. With 40 ms spacing, 10 samples (360 ms) fail and 11 samples (400 ms) pass.
- The step texts, the summary text "Nhắm giữ mắt phải … · mắt trái …" and the dwell advice are asserted. No "nháy" wording is allowed.
- The scripted full run now uses 1 s holds.

**`apps/web/e2e/unit/wordsCard.test.ts`**
- Freehand is now "bút chì (hạ bút)", and I added a check that "vẽ tự do" appears in no simple-intent text.
- I added tests for "mở bảng hình mẫu" and the curve text. All 13 preset shapes are checked with a size, with width and height, and with neither, and the heard-phrase outcomes are covered.
- `mountWordsCard` is tested through a minimal fake `Document`, because the unit config runs in node with no DOM library. It checks:
  - the title and aria-label "Hướng dẫn";
  - the open "Cách dùng" `dl` table in the second position;
  - the closed "Lệnh nói mẫu" section last;
  - `update({guide})` toggling only the "Cách dùng" section.
