I'll start by reading the frozen interaction doc and the commit diff.
Now the failing tests and existing session test helpers.
Now the vision head-invert test.
All the v6 tests I wrote or updated ran and passed on the first run. I did not run `scripts/gate.sh`, so v6-T1 is not READY by the gate rule. I did not edit any implementation file.

| File | Result |
|---|---|
| `apps/web/e2e/unit/dockLayout.test.ts` | 38 passed |
| `apps/web/e2e/unit/wordsCard.test.ts` | 29 passed |
| `apps/web/e2e/unit/v6Session.test.ts` (new) | 48 passed |
| `packages/vj-vision/test/headInvert.test.ts` (new) | 8 passed |

I ran each file once, with `npx vitest run <file>`. I did not run the whole suite or a typecheck.

**Updated tests**
- `dockLayout.test.ts`:
  - The bottom row now ends with `control:tool:EraseShape` and `control:tool:ErasePen`.
  - A new test checks 14 cells, each at least `MIN_TARGET_PX`, inside the stage at 1366 px.
  - The last cell's hit area reaches `stage.width + 1`.
- `wordsCard.test.ts`: the "Cách dùng" table must have these rows. Their text is checked for the words below.
  - Chốt: "mắt PHẢI"
  - Hủy / Hoàn tác: "mắt TRÁI"
  - Giữ con trỏ: "CẢ HAI mắt"
  - Tẩy hình and Tẩy nét rows must exist.
  - The old "Khoá con trỏ" row must be gone.

**New tests in `v6Session.test.ts`**
- **Back action:**
  - It drops an armed tool, a pending point A, or an open pencil stroke. Otherwise it undoes one shape, and Làm lại restores it.
  - It closes the Shapes panel first when that is open.
  - It never acts in Rest or after Stop.
  - It is ordered by `onsetMs` against eye clicks and spoken commands, in both directions. A back aimed at a draft that already ended does not undo a shape.
- **Tẩy hình:**
  - It arms from the control and from `select-tool`.
  - A click within 12 px of an outline deletes the topmost such shape, on a line, a circle rim or a pencil stroke.
  - A click elsewhere deletes nothing and leaves nothing to redo.
  - Làm lại restores the erased shape.
  - Eraser strokes are never targets.
  - The 12 px hit is checked as a property.
- **Tẩy nét:**
  - Down, stroke points and up commit one `ErasePen` operation.
  - The width is at least 16 for every preset width.
  - An off-canvas sample adds no point, and the lift keeps the stroke.
  - Clicking a control while the eraser is down keeps the stroke.
  - Hủy drops it, whether by cancel, the Hủy control or back.
- **Voice:** "tẩy hình" and "tẩy nét" parse to their own intents. They arm or put the eraser down, "chốt" and "xong" finish them, and "hủy" drops a stroke. In Rest they change nothing.
- **`controlFaces`:** the lock control reads "Giữ trỏ", and "Thả trỏ" (pressed) while held. The two eraser faces are labelled and pressed only while their tool is armed or down, and no face says "Khoá".

**`headInvert.test.ts`:** `project()` in `head.ts` is private, so the test observes it through `stepHeadPointer` (the `raw` field) and `headPointerPosition`.
- With `invertX`, raw x equals the stage width minus the plain raw x, and y is unchanged.
- Without the flag, or with it false, the mapping is identical.
- Inverting twice gives back the plain x.
- The inverted x decreases as yaw increases.
- The displayed aim mirrors the same way.
- The work-zone verdict and face state are the same with or without the flag.

**Notes**
- I found no counterexample in the implementation, so there are no `// IMPLEMENTATION?` markers.
- One assertion covers behaviour from the commit message: Hoàn tác right after Tẩy hình undoes the newest remaining shape. The frozen doc doesn't specify it.
- Tests that assert 16 px for the eraser, or `Hủy` while an eraser is armed, rest on the implementation and the frozen doc's wording, not on an explicit spec line.

I removed the temporary diff file I created in `/tmp`.
