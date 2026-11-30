# Test task v3-T1: spoken command parser and sized shapes

Context: `docs/spec-debate/INTERACTION-V3-DEBATE.md` §2.4, §2.5 and §7. Implementation (do NOT edit):
- `apps/web/src/core/voiceIntent.ts` — `parseVoiceCommand`, `parseNumberAt`, `normaliseText`, `VOICE_VOCABULARY`
- `apps/web/src/draw/model/voiceShapes.ts` — `sizedShape`, `lengthToPx`, `colourValue`, `PX_PER_CM`, `MIN_SIZE_CM`

Owns (write only these):
- `apps/web/e2e/unit/voiceIntent.test.ts`
- `apps/web/e2e/unit/voiceShapes.test.ts`

Write Vitest unit tests plus a few fast-check properties (fixed seed `{ seed: 42 }`):

voiceIntent
1. Owner examples parse exactly: "hình tròn" → circle without radius; "hình vuông bốn xăng ti mét" → square side 4 cm;
   "hình tròn bán kính hai xăng ti mét" → radius 2 cm; "hình chữ nhật rộng bốn xăng ti mét cao hai xăng ti mét" →
   width 4 cm, height 2 cm; "đường thẳng" → line; "màu đỏ" → colour red; "hoàn tác" → undo.
2. Synonyms: "phân" = cm, "mi li mét" = mm, "quay lại" = undo, "huỷ" = "hủy" = cancel, digits "4cm" = 4 cm,
   unit omitted defaults to cm, "đường kính 3" → radius 1.5.
3. Vietnamese numbers: mười (10), mười lăm (15), hai mươi mốt (21), hai mươi tư (24), một trăm linh năm (105),
   hai phẩy năm (2.5), hai rưỡi (2.5), "hai phân rưỡi" (2.5 cm). Property: for n in 1..99 a generator that spells n
   in Vietnamese (write the speller in the test) parses back to n inside "hình vuông <n> phân".
4. Refusals: "" → empty; "hôm nay trời đẹp" → unknown; "xanh" → ambiguous; "đỏ hình vuông" → ambiguous;
   "hình chữ nhật rộng bốn" → missing-dimension; "hình tròn bán kính" → missing-dimension; "hình vuông mươi" →
   bad-number; "[unk] hình vuông ba" → ok (leading hesitation); "hình vuông [unk] ba" → unknown; "hoàn tác ba" → unknown.
5. Property: parseVoiceCommand never throws for arbitrary strings, and for strings made only of words outside
   VOICE_VOCABULARY it returns ok=false.
6. VOICE_VOCABULARY contains every single word of the owner examples in 1 and is sorted and duplicate-free.

voiceShapes
7. lengthToPx: 1 cm = 96/2.54 px, 10 mm = 1 cm, px unchanged.
8. sizedShape square 4 cm at centre (500, 300): Rect op with a/b = centre ∓ 2 cm in px; circle radius 2 cm: Circle op with
   a = centre, |b − a| = 2 cm px; rect 4×2 cm; line 5 cm horizontal through the centre. Style colour/width copied.
9. Missing size → kind 'arm' with tool Circle / Rect / Line.
10. Rejections: size below MIN_SIZE_CM → too-small; above canvas diagonal → too-large with limitCm; centre outside the
    canvas → outside-canvas. Property: for any centre inside the canvas and any size in range, the op centre (midpoint of
    a,b for Rect/Line, a for Circle) equals the given centre within 1e-9.
11. colourValue: red/blue/yellow/pink/orange/purple/green/black map to preset values; white/brown/grey → null.

Run only `npx vitest run apps/web/e2e/unit/voiceIntent.test.ts apps/web/e2e/unit/voiceShapes.test.ts`, at most 2 times.
If a test fails because the implementation looks wrong, keep the test, mark it with a `// IMPLEMENTATION?` comment and
report it; do not weaken it. Final message: list of tests, pass/fail counts, suspected implementation bugs.
