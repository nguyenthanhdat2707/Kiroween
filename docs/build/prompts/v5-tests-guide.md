# Test task v5-T5 (sonnet): on-screen guide (no src edits)

The owner asked for an on-screen guide that can be switched on and off. Implementation (do not edit):
- apps/web/src/layout/index.ts: CONTROL.help ('control:help') is now the last STUDIO_TOOLBAR cell (after Pause).
- apps/web/src/app.ts: `controlFaces(mode, words, guide = true)` — a Help face (label "Hướng dẫn", hint "đang bật" /
  "đang tắt", pressed = guide); with guide = false every face except Help and Start has hint ''; the Stop face label is
  now "Stop" (hint "camera + mic"); the Lock face hint is "nhắm 1 giây" in Words mode.
- apps/web/src/model/voiceIntent.ts: "bật hướng dẫn" → guide-on, "tắt hướng dẫn" → guide-off; ui/wordsCard.ts
  describeIntent texts "bật hướng dẫn" / "tắt hướng dẫn".
- The session ignores CONTROL.help (the shell toggles the guide): a native place on it changes nothing in the mode.

1. Fix apps/web/e2e/unit/session.test.ts `emptyPoint`: the Stop guard gap now starts after the LAST STUDIO_TOOLBAR
   cell (Help), not after Pause; derive it from STUDIO_TOOLBAR's last id and its hit area. Two tests currently fail
   because of this ("negative control…" and "does not mutate…").
2. Add tests: controlFaces.test.ts (Help face both states; guide off clears hints except Help/Start; Stop label);
   dockLayout.test.ts (Help is the last top-row cell, before the Stop guard gap ≥ MIN_TARGET_PX); dockSession.test.ts
   (native place on Help changes nothing); voiceIntent/wordsCard (the two phrases parse and describe; extend the existing
   test files that cover the parser and describeIntent).
Owns: those test files only. Run only the changed files, at most 2 times. Report to stdout.
