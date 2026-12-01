I'll start with the decision doc, the frozen interaction doc and the commit diff.
I'll read the current files directly in smaller pieces.
v5-T8 is done: both new test files pass, 178 of 178 tests, in the second and last allowed run. I did not edit any file under `apps/web/src`, and I found no implementation bugs. I ran only the two new files, not the gate, so I'm not claiming a gate verdict.

- **First run:** 177 of 178 passed. The one failure was a mistake in my test, not in the code. I sent a "mouth" PLACE command while the session was in Voice mode, which ignores that source by design. I fixed the test to switch to `Voice_Rest` first and added a control click that proves the command acts when the panel is closed.
- **Type check:** `tsc --noEmit` on `tsconfig.json` printed nothing for the two files. That config may not include `e2e/`, so type-checking is probably not confirmed.
- **Files:** `apps/web/e2e/unit/stamps.test.ts` has 39 tests and `apps/web/e2e/unit/shapesPanel.test.ts` has 139. Property tests use fast-check seed 42. No `// IMPLEMENTATION?` markers were needed.

**`stamps.test.ts`** covers:
- **Library:** 13 stamps with unique ids and the 13 decided Vietnamese names. Only the ellipse has free aspect. Every sampled outline point stays inside the unit box.
- **Placement:** placing A then B commits one operation sized as the decision says. The ellipse uses rx/ry from |dx|/|dy|, each at least `SHAPE_MIN_PX`/2. The other stamps use half-height max(|dx|,|dy|) with their own ratio. A B closer than `SHAPE_MIN_PX` commits nothing, and exactly `SHAPE_MIN_PX` does commit.
- **Undo/redo:** tested through the real session.
- **Curve:** start, end, then control commits one operation with the three points. Hủy at each of the three steps drops it.
- **Rendering:** renders without throwing on the `Canvas2DLike` double. `lineWidth` stays at the ink width regardless of size, and thumbnails use a constant 2 px stroke.

**`shapesPanel.test.ts`** covers:
- **Layout:** every cell is at least 130×100 at 1366×768 and at larger stages. Only the 14 shape cells, Đóng and Stop exist while the panel is open.
- **Inert background:** native, voice and mouth PLACE on every top-row and bottom-row position changes nothing. The command table gives the same answer.
- **Cells:** each of the 14 cells arms its tool and closes the panel. Đóng, "hủy", the Undo control, native cancel and the CANCEL command close it. Stop still works.
- **Opening:** it lifts an open pencil stroke and keeps it. It is refused while the cursor is locked or the devices are stopped.
- **Face:** the "Hình mẫu" face shows the armed shape's name.
- **Voice:** every name parses with and without "hình", including "bầu dục" and "quả bí ngô". With a size the shape is drawn at once, centred at the latched point. Without a size it arms with A at the cursor. "hình mẫu" opens the panel.

Things worth knowing:
- The curve with a size ("đường cong ba phân") is refused as ambiguous. I asserted that, but the decision doc doesn't say either way.
- While the panel is open, a spoken shape name is answered with an info message and does nothing. The decision doc doesn't specify this, so I tested the behaviour the code has.
- I did not test the Rest availability case, because it needs a precondition I couldn't confirm without extra runs.
- No temporary files were left behind.
