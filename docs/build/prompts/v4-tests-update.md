# Test task v4-T6 (haiku): update tests to decided v4 behaviour (no src edits)

Owns: `apps/web/e2e/unit/spokenController.test.ts`, `apps/web/e2e/unit/wordsCard.test.ts`, `apps/web/e2e/unit/voiceIntent.test.ts`.
Decisions (PR #14/#15, docs/spec-debate/v4/TOM-TAT.md):
1. Latch: fast-path and marker onset = energy onset of the utterance (first loud block after ≥ ONSET_QUIET_MS quiet)
   when known, else firstSeen − PARTIAL_LAG_MS; latch position = positionAt(history, onset − max(LATCH_LEAD_MS,
   SPEECH_LATCH_LEAD_MS)). Replace the test "partial chốt … at firstSeen − PARTIAL_LAG_MS": one case with silence then
   a loud block (onset = that block's start), one case with no quiet before (fallback). Final path: onset = min(energy
   onset, first word start).
2. A final result whose words are ALL below minWordConf now emits one SpokenCommand with `unclear: true` and a parse of
   "[unk]" (refused); replace "a result that gates to only [unk] emits nothing". Mixed results carry `unclear: true`
   and `words` with confidences.
3. Gain: blocks are fed to the engine scaled (≤ 8×, clipped to [-1, 1]) once loud speech is seen; quiet-only input is
   fed unscaled. Assert on the fake engine.
4. wordsCard `outcomeOf`: unclear + unknown → cls skip, text starts "Nghe không rõ". describeIntent: width-thick
   "nét to", width-thin "nét nhỏ", freehand "vẽ tự do (hạ bút)", eye-check "kiểm tra mắt".
5. voiceIntent: "nét to"/"nét dày" → width-thick, "nét nhỏ"/"nét mảnh" → width-thin, "vẽ tự do"/"bút vẽ" → freehand,
   "kiểm tra mắt" → eye-check; VOICE_GRAMMAR contains "hình vuông" and "màu đỏ" as whole entries and every
   VOICE_VOCABULARY word appears in some VOICE_GRAMMAR entry.
Run only these files, at most 2 times. Do not weaken; mark `// IMPLEMENTATION?` if src looks wrong. Report counts.
