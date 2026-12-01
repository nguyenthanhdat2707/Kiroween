# Test task v3-T5: Square tool, "xong" confirm, card wording (no implementation edits)

Decided behaviour (PR #13): spoken "hình vuông" without size arms tool `Square` (A = centre, B sets half side =
max(|dx|, |dy|)); "xong" parses to intent `confirm` and finishes a pending two-point shape exactly like PLACE, but does
nothing when the phase is not Preview; `describeIntent({kind:'confirm'})` = "xong — chốt hình".

Owns (edit/add only these):
- `apps/web/e2e/unit/voiceShapes.test.ts`: change the test "square without side arms Rect" to expect `Square`.
- `apps/web/e2e/unit/spokenSession.test.ts`: add — "hình vuông" then "chốt" commits one Square op (a = first latched
  point in canvas coords, b = second); same with "xong"; "xong" in Move leaves mode unchanged with no effects.
- `apps/web/e2e/unit/voiceIntent.test.ts`: add — "xong" → confirm; "xong" is in VOICE_VOCABULARY.
- `apps/web/e2e/unit/wordsCard.test.ts` (new, pure functions only): `describeIntent` for each shape with/without sizes,
  colour, undo, confirm; `outcomeOf`: ok parse → cls ok; unknown → cls skip "Không phải lệnh — bỏ qua"; missing height →
  cls bad "Thiếu chiều cao"; outcome tone bad overrides.
- Render test for the Square tool in the test file that covers `apps/web/src/draw/render/index.ts` (find it with grep):
  a Square op with a=(100,100), b=(130,110) strokes a closed square of half side 30 around (100,100).

Run only the changed files with `npx vitest run <files>`, at most 2 times. Do not weaken tests; mark `// IMPLEMENTATION?`
and report if the implementation looks wrong. Final message: files, tests added/changed, pass/fail.
