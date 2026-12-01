# Test task v6-T2 (sonnet): voice tests + lock labels (no src edits)

Read docs/INTERACTION-FROZEN.md, docs/build/v5/out-agyvoice.md and `git show 1d5c7d7 -- apps/web/src packages/vj-dsp/src`.
Implementation must NOT be edited.
1. apps/web/e2e/unit/controlFaces.test.ts: the lock face is now "Giữ trỏ" / "Thả trỏ" (pressed while Held), Words
   hint "nhắm 2 mắt", sound hint "ee". Update the 3 failing tests.
2. New tests (new files only): packages/vj-dsp/test/voiceProfile.test.ts (buildTaughtWordTemplate thresholds from 3
   takes, matchTaughtWords picks the right word and rejects far input, the margin rule; buildSpeakerProfile/
   scoreSpeaker: own takes pass, a shifted-spectrum voice fails, < 2 voiced frames not gated — synthetic MFCC
   sequences, fast-check seed 42); apps/web/e2e/unit/voiceEnglish.test.ts (English parser gives the same intents as
   Vietnamese for every shape/stamp/curve, colours only with "color <name>", widths, tools, erasers, hold/release,
   rest/resume, guide, sizes with number words and units; chatter refused; VOICE_GRAMMAR_EN contains every phrase);
   apps/web/e2e/unit/voiceTeachStore.test.ts (round trip, schema validation rejects bad data, delete, only numbers);
   apps/web/e2e/unit/spokenGate.test.ts (spoken controller with a fake engine: speakerOnly gates a far voice and marks
   it gated; DTW recovers an empty ASR result for a taught word; DTW overrides ASR only above the margin).
Run only the changed/new files, at most 2 times. Mark `// IMPLEMENTATION?` with a counterexample if src looks wrong.
Report to stdout.
