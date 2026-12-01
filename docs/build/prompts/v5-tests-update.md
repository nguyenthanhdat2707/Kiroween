# Test task v5-T1 (sonnet): update existing tests to the debate-v5 behaviour (no src edits)

Read docs/spec-debate/v5/DECISION.md first (the decided behaviour), then `git show dfa9b52 --stat` and the diff of the
files you need. Implementation is decided and must NOT be edited (apps/web/src, packages/*/src).

These tests fail because the behaviour changed on purpose. Update each to assert the NEW behaviour (do not delete
coverage; replace the old expectation with the decided one and name the requirement / "debate v5" in the test name):
- apps/web/e2e/unit/codexV4Regression.test.ts "explicit Pause with a Held pointer still resumes…": a manual Pause is now
  ended only by Resume or by face Rest then live (availability 'Rest' then 'live'); assert that path, and that a bare
  'live' does not end it.
- apps/web/e2e/unit/draw.test.ts and session.test.ts "R9.9 … two widths": four widths [3, 8, 16, 32] with names
  (INK_WIDTH_NAMES).
- apps/web/e2e/unit/session.test.ts "R8.1 PLACE acts only on the target containing the latched position" and "does not
  mutate its input mode…": the studio layout now has a bottom row (colour/width cells) and hit areas that reach the stage
  edge (`hit` on TargetRect, `hitTest` uses it); choose points accordingly (e.g. the Stop guard gap at the top right is
  still empty: x between the Pause cell's right edge + 5 and Stop's left edge, y < 80).
- apps/web/e2e/unit/freehandSession.test.ts width words: "nét mảnh/nét nhỏ" 3, "nét vừa" 8, "nét to/nét dày/nét đậm"
  16, "nét rất to/nét rất đậm" 32.
- apps/web/e2e/unit/wordsCard.test.ts describeIntent widths: new texts in ui/wordsCard.ts.
- apps/web/e2e/unit/eyeCheck.test.ts: step 'both' is now 5000 ms ("Nhắm CẢ HAI mắt khoảng 1 giây…", total 15 s);
  profile field `triple` is replaced by `longClose` (a both-eye closure ≥ LONG_CLOSE_CHECK_MS = 500 ms in the 'both'
  step, timed by the sample tMs); the no-wink text now advises dwell ("dừng con trỏ trên nút").
- packages/vj-vision/test/eyes.test.ts: the triple-blink gesture is gone; replace those cases with long-close:
  both eyes closed 600–1500 ms → one 'long-close' with onsetMs = closure start; < 600 ms (natural blink) and > 1500 ms
  (resting) → nothing; refractory 600 ms; guards still suppress it.

Owns (edit only these): the seven files above. Run only these files (`npx vitest run <file>` in apps/web, or in
packages/vj-vision), at most 2 times. If src looks wrong, mark `// IMPLEMENTATION?` with the counterexample and report
it instead of weakening the test. Write a short report of what changed to stdout.
