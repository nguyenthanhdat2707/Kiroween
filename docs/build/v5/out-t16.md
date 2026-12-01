I'll start by reading the context files and the commit.
All 8 tests are aligned with commit 6e0134c, and the three files now pass (161 tests). I edited only `assist.test.ts`, `confine.test.ts` and `wordsCard.test.ts`, and no src files. I ran the three files twice: the first run showed the 8 expected failures, and the second passed. `tsc` reports no errors for these files.

**`assist.test.ts` (3 fixed, 3 added)**
- **Thresholds:** `lineError` went from .025 to .012 and a stroke that crosses its chord twice now stays freehand. A one-sided triangular bow of height h has RMS error h/√3, so the new limit falls at about 2.08 % of the length. The boundary test now pins 1.8 % as a Line and 2.4 % as freehand, and also asserts `ASSIST.lineError`.
- **Noise:** noise within the 0.5 px dead band still qualifies as a Line. The "hand-wobbled diagonal" test now uses 0.15 px jitter, and the property test's jitter is capped at 0.15 px. A 1.5 px wobble now stays freehand.
- **Sign changes:** I added a boundary test where one crossing (+ then −) is a Line and two (+ − +) stay freehand with the same 3 px amplitude. A one-sided gentle bow is not rejected.

**`confine.test.ts` (1 fixed, 1 added)**
- A voice "hủy" restores the raw stroke once. A second and third "hủy" leave the finished stroke and say "không có gì để hủy".
- A new test checks that the Undo control (`CONTROL.undo`) then removes it.
- I also added a line to the header comment about this.

**`wordsCard.test.ts` (4 replaced, many added)**
- **Card structure:** the card is now the section list [h2, section "Cách dùng", status, basics, current step, example, eyes, box], with no `<details>`. Its 17 rows have `gb-how-<id>` ids.
- **Frozen gestures:** the frozen-gestures assertions are kept against the new table.
- **Presentations:**
  - Onboarding is the default and shows the basics, the focused row and the current step.
  - Status hides the title and table and shows face, language, eye bars, the heard box and "Bỏ qua: giọng khác".
  - Guide shows the focused row plus a spoken example, and has no example for stop or export.
- **Context focus:** only the focused row is visible, and the row text follows dwell, click eye and back eye. A `WordsCardView.guide` test checks it does not open the table. A CSS test checks the 300 px width, the 260 px max height, the 110 px status height and `pointer-events:none`.
- **`selectGuideRows`:** it has its own `describe` block covering:
  - pointed controls, including every `CONTROL` id;
  - colour and width cells mapping to `style`;
  - armed and preview tools;
  - priority order: Rest > Held/Reanchor > shapes panel > pointed control > armed tool > dwell;
  - a property test (seed 42, 300 runs) that exactly one row is visible and equals the focused row.

The `resampleStroke` type note needed no change. `assist.test.ts` already casts it to accept a `count` argument, and `tsc` is clean. The `// IMPLEMENTATION?` comment above that cast is still there. It describes a real typing issue in src (`count: 96`).

I assert that `selectGuideRows` hides every other row (`visibleRows` is `[focused]`). The decision file allows "collapse to one line or hide", so this pins the current hide behaviour.

I removed no temp files because I created none. The other untracked and modified files in `git status` were already there.
