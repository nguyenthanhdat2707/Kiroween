# K2 report: spec-change tests (v8, Tô màu / voice / session)

Prompt: `docs/spec-debate/v8/prompts/K2-spec-change-tests.md`. Scope: test files only. No file under `apps/web/src` or `packages/*/src` was edited.

## Status: tests NOT run

The shell tool returned "permission request failed" on every call (`ls`, `git status`, `grep`, `npx vitest run`). No Vitest run happened, so there is no pass/fail result for any file below. Nothing here is marked done. The run must be repeated by someone with shell access:

```
cd apps/web && npx vitest run e2e/unit/dockLayout.test.ts e2e/unit/voiceIntent.test.ts e2e/unit/wordsCard.test.ts e2e/unit/voiceV8.test.ts e2e/unit/fillSession.test.ts e2e/unit/endpointClosing.test.ts
```

Predicted results below come from reading the implementation source. They are not measurements.

## Changes

### 1. Updated existing tests (behaviour changed on purpose)

| File | Location | Change | Basis in implementation |
|---|---|---|---|
| `apps/web/e2e/unit/dockLayout.test.ts` | `BOTTOM_IDS` and bottom-row tests | Added `CONTROL.fill` before the two erasers. Bottom row is 15 cells. Title updated to include Tô màu. The cell-count tests now expect 15. Added `toHaveLength(30)` (14 top + 15 bottom + 1 canvas). Erasers still last (`slice(-2)`). | `layout/index.ts` puts `CONTROL.fill` in the bottom cells before `eraseShape`, `erasePen`. |
| `apps/web/e2e/unit/voiceIntent.test.ts` | ~line 174 | `'màu xanh'` now expects `ok: true`, `colour: 'blue'`. Added `'màu xanh lá'` → green. | `model/voiceIntent.ts`: `'xanh': 'blue'` in `COLOUR_NAMES`. `'xanh lá'` → green. |
| `apps/web/e2e/unit/wordsCard.test.ts` | ~line 201 | 17 → 18 GuideRowIds, `'fill'` added to the set. | `model/guide.ts` `GuideRowId` includes `'fill'`; `ui/wordsCard.ts` HOW table has a `'fill'` row. |
| same | ~line 354 | Stop still has no spoken example. Export now expects `Nói (tuỳ chọn): “xuất ảnh / lưu ảnh”.` The old test expected Export to have none. | `ui/wordsCard.ts` `examples` table: `export: ['xuất ảnh / lưu ảnh', ...]`; only `stop` is `''`. |
| same | ~line 504 | `ALL_ROWS` includes `'fill'`. | same as above. |
| same | ~line 201 table test and the frozen-gesture test | Added `control:tool:Fill` → `'fill'` to the `selectGuideRows` table, `['Fill','fill']` to the armed-tool table, and `rows.has('Tô màu')`. | `model/guide.ts` `CONTROL_ROWS` and tool mapping. |

### 2. New: `apps/web/e2e/unit/voiceV8.test.ts`

- `tô màu`, `đổ màu` → `fill`; `fill` (English) → `fill`.
- `màu xanh` → blue; `màu xanh lá` → green.
- Settings phrases: `mở cài đặt`, `đóng cài đặt`, `cuộn xuống`, `lưới chấm`, `độ nhạy`, `đảo chiều`.
- Every Vietnamese phrase from `docs/spec-debate/v8/VOICE-COVERAGE.md` parses `ok: true`. The list covers the top row, bottom-row colours, widths and tools. English phrases are not repeated here; the existing English tests cover them.
- Every coverage phrase and the v8 phrases are whole entries of `VOICE_GRAMMAR`.

Predicted: pass. The parser tables contain each phrase (checked by reading `model/voiceIntent.ts`).

### 3. New: `apps/web/e2e/unit/fillSession.test.ts`

Covers Tô màu through `createSession` / `dispatch` / `state`:

- Click in a closed region → `fill-region` effect → `fill-result` ok → Fill operation in history; tool stays Armed.
- Hoàn tác removes the fill; Làm lại restores it.
- Hủy leaves the tool (phase `Move`), no history change.
- `on-line` result adds nothing and keeps the tool armed.
- Leak guard: first click on inked canvas gets `allowLarge: false`, `leak` result, then a second click within 4 s and 48 px gets `allowLarge: true`. Two negative cases: a second click after 4 s, and a second click after a history change.
- Empty canvas: fill with no confirm.
- Operation order: an eraser removes only the line it hits, and a later fill is kept.

Predicted: mostly pass, with three risks:

1. The `cancel` native action from Armed Fill is assumed to route to `clear-draft`. Not read in `commandTable.ts`.
2. The "history changed" negative case passes even without the history check, because selecting Line already clears `fillConfirm`. It tests the reset path, not the revision check.
3. The render-order helper is not exported from `session.ts` (checked), so only the operation-order contract is tested. The render-order requirement is not covered.

### 4. New: `apps/web/e2e/unit/endpointClosing.test.ts`

Covers the pen-up endpoint snap through the session reducer:

- A stroke ending within 14 px of its start is closed.
- First Hoàn tác restores the raw open stroke; second removes it.
- A stroke ending 30 px from its start is not closed.
- A stroke shorter than the snap radius is never closed.
- With `set-shape-assist` OFF, the stroke keeps its drawn geometry.

**Expected to fail.** `session.ts` `finishPath` builds the Free path from the samples and calls `placeDraw`. It does not call an endpoint-closing routine. The proposal names `engine.closeEndpoints`, and I found no such call in the reducer. Unless `placeDraw` in `draw/model` does the snap, the closing assertions (first and second case) fail. They are marked `// IMPLEMENTATION?`. The OFF and "outside radius" cases should pass either way, because they assert no closure.

## Not verified

- No TypeScript check (`tsc`) was run. `fillSession.test.ts` and `endpointClosing.test.ts` use `as never` or `as unknown as` casts for the `fill-result`, `stroke-point` and `set-shape-assist` events. I did not read the full `AppEvent` type to type them exactly. Replace the casts once the types are checked.
- `docs/spec-debate/v8/PROPOSAL-fill-tool.md` says a leak refusal at 12 px gap and a 4 px gap fill correctly. Those are engine (flood-fill) tests, not session tests. They are not in this K2 scope and were not written.
- Gate: `scripts/gate.sh` was not run. No task is marked complete.

## Implementation bugs suspected

None confirmed, because no test ran. The only suspected gap is endpoint closing (section 4).
