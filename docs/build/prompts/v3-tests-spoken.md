# Test task v3-T2: spoken session path, spoken controller, eight colours

Context: `docs/spec-debate/proposal-v3.md` (R22, R24, A1) and `INTERACTION-V3-DEBATE.md` §7. Implementation (do NOT
edit): `apps/web/src/core/session.ts` (`transition` with event `{ type: 'spoken', value: SpokenCommand }` and effect
`voice-feedback`), `apps/web/src/audio/spoken.ts` (`createSpokenController`, `positionAt`, `gateWords`),
`apps/web/src/model/voiceIntent.ts` (`parseVoiceCommand`), `apps/web/src/draw/model/voiceShapes.ts`.
Read `apps/web/e2e/unit/session.test.ts` first and reuse its helpers/fixtures for building a live Voice Studio mode.

Owns (write only these):
- `apps/web/e2e/unit/spokenSession.test.ts` (new)
- `apps/web/e2e/unit/spokenController.test.ts` (new)
- `apps/web/e2e/unit/session.test.ts` — ONLY change the two R9.9 "four colours" assertions to eight colours
  (names Pumpkin, Violet, Green, Ink, Red, Blue, Yellow, Pink) and two widths. Touch nothing else in that file.

spokenSession (build a live Voice Studio mode in Tracking with a canvas; send `spoken` events with
`parse: parseVoiceCommand(text)` and a latchedPosition inside the canvas):
1. "hình vuông bốn phân" adds exactly one Rect operation centred at the latched point (canvas coords = latched −
   canvas origin), side 4 × 96/2.54 px, with the current ink colour/width; phase back to Move; one `voice-feedback` ok.
2. Undo after (1) removes it (one undo step).
3. "hình tròn" without size → phase Preview, tool Circle, A = latched point in canvas coords; no operation added.
4. "màu đỏ" sets ink colour to the Red preset; "màu trắng" changes nothing and emits feedback tone bad.
5. "hôm nay trời đẹp" (unknown) → mode unchanged and NO effects (silent).
6. "hình chữ nhật rộng bốn" → no change, one feedback tone bad.
7. Latched point outside the canvas (on a toolbar target) → no operation, feedback bad.
8. inputMode Voice_Rest → any spoken event leaves mode unchanged with no effects.
9. availability stopped → unchanged.
10. Size 1000 cm → rejected (too-large), no operation.

spokenController (fake AsrEngine capturing listeners; feed AudioBlocks with receivedMs; push pointer samples):
11. Disabled controller emits nothing and does not feed the engine; enabling calls engine.reset() once.
12. Latch: pointer moves from (100,100) to (300,300) at t=1000 ms; stream started at t=0; a result whose first word
    starts at 1.2 s gives latchedPosition = position at 1100 ms = (300,300); first word at 0.5 s → (100,100).
13. gateWords replaces words with conf < 0.5 by `[unk]`; a result that is only `[unk]` emits nothing.
14. Pointer history older than 5 s is dropped (positionAt falls back to the oldest kept sample).

Run only `npx vitest run apps/web/e2e/unit/spokenSession.test.ts apps/web/e2e/unit/spokenController.test.ts
apps/web/e2e/unit/session.test.ts`, at most 2 times. Do not weaken a failing test; mark `// IMPLEMENTATION?` and report.
Final message: tests written, pass/fail counts, suspected implementation bugs.
