# Test task v5-T7 (sonnet): update tests to the frozen interaction (no src edits)

Read docs/INTERACTION-FROZEN.md (final; do not question it) and `git show 7162930 -- packages/vj-vision/src/eyes.ts
apps/web/src/calibration/eyeCheck.ts apps/web/src/ui/wordsCard.ts`. Implementation must NOT be edited.

Behaviour now:
- eyes.ts: a click ('wink' gesture) fires when ONE eye has been held closed (clean: other eye open, margin) for
  winkHoldMs = 500 ms, WHILE still closed, once per closure; onsetMs = closure start. Quick one-eye closures (< 500 ms)
  fire nothing. After it fired, the closure ending fires nothing (not a long-close either). `winkProgress(state)` gives
  {side, progress 0..1} during a clean hold, null otherwise or after firing. Params: winkHoldMs replaces winkMinMs/
  winkMaxMs. Long closure (both eyes 600–1500 ms) unchanged.
- eyeCheck.ts: steps 'right'/'left' ask to hold one eye ~1 s; a hold counts at ≥ WINK_CHECK_MS = 400 ms (12 frames
  without tMs), no upper limit (WINK_CHECK_MAX_MS = Infinity); summary text "Nhắm giữ mắt phải … · mắt trái …".
- wordsCard.ts: describeIntent freehand text is now "bút chì (hạ bút)"; the card title is "Hướng dẫn"; the examples
  section is now a "Cách dùng" table plus a closed "Lệnh nói mẫu" section.

Update the failing tests in packages/vj-vision/test/eyes.test.ts, apps/web/e2e/unit/eyeCheck.test.ts and
apps/web/e2e/unit/wordsCard.test.ts to this behaviour (properties stay properties), and add: hold fires at 500 ms
while closed; 300 ms closure fires nothing; one click per closure; winkProgress values; a hold that turns into both
eyes before 500 ms fires no click. Owns: those three files. Run only them, at most 2 times. Report to stdout.
