# Test task v6-T7 (sonnet): align 8 tests with commit 6e0134c (no src edits)
Read docs/build/v5/out-cxfix.md, docs/build/v5/out-cxguide.md, docs/spec-debate/v5/DECISION-guide-card.md and
`git show 6e0134c -- apps/web/src`. Failing because of intended changes:
- apps/web/e2e/unit/assist.test.ts (3): the line fit is stricter and a stroke whose deviation from the chord changes
  sign twice stays freehand; re-derive the noise/bow boundaries from the implementation constants.
- apps/web/e2e/unit/confine.test.ts (1): voice "hủy" after a correction only restores the raw stroke; a second voice
  "hủy" does NOT remove the finished stroke (Hoàn tác / Undo control does).
- apps/web/e2e/unit/wordsCard.test.ts (4): the card is now the contextual guide (selectGuideRows: focused row
  highlighted, others collapsed; onboarding pop-up; status-only mode; full guide on request); assert the new structure
  and add tests for the pure selectGuideRows (pointed control, armed tool, held, rest, shapes panel).
Also fix the `resampleStroke` type note only in tests if needed (do not edit src). Owns those three files. Run only
them, at most 2 times. Report.
