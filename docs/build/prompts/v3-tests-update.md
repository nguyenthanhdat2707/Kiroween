# Test task v3-T4: update tests to the decided v3 behaviour (no implementation edits)

Decisions are recorded in `docs/spec-debate/INTERACTION-V3-DEBATE.md` §2.3 (anti-chatter rules), §7, red-team B
responses below, and `docs/spec-debate/proposal-v3.md`. Implementation is final for this task; do NOT edit `src/`.

Owns (edit only these files, only the named tests; add new tests where listed):
- `apps/web/e2e/unit/voiceIntent.test.ts`
- `apps/web/e2e/unit/spokenSession.test.ts`
- `apps/web/e2e/unit/spokenController.test.ts`
- `packages/vj-vision/test/settle.test.ts`
- the test file that asserts "R9.9: the presets are exactly four colours and two widths" (find it with grep; change
  only that assertion to the eight presets Pumpkin, Violet, Green, Ink, Red, Blue, Yellow, Pink)

Behaviour changes to encode:
1. Parser anti-chatter rules: shape heads are full phrases only ("hình vuông", "hình tròn", "vòng tròn",
   "hình chữ nhật", "đường thẳng", "đoạn thẳng"; bare "vuông", "tròn", "đường" are not commands); colours need "màu"
   ("màu đỏ"; bare "đỏ" → unknown); "màu xanh" → ambiguous; colours without a preset ("màu trắng", "màu nâu",
   "màu xám") → unknown; removed commands "thôi", "bỏ", "đặt", "chấm", "trở lại" → unknown; tokens before the command
   other than [unk], vẽ, cho, tôi, một, cái, hãy, chọn, đổi, sang → unknown ("đỏ hình vuông" → unknown);
   several command words in one utterance → unknown (silent), not ambiguous; trailing "nhé", "ạ", "đi" allowed.
   Replace the tests '"xanh" alone is ambiguous' (now: "xanh" → unknown, "màu xanh" → ambiguous) and 'a colour and
   a shape in one utterance is ambiguous' (now unknown). Add: "một trăm rưỡi" = 150, "một trăm hai" = 120,
   "một trăm hai mươi" = 120, "một trăm linh hai" = 102; "hình chữ nhật rộng bốn rộng sáu" → ambiguous;
   "hình vuông bốn phân nhé" → ok.
2. Session: "màu trắng" now parses as unknown → mode unchanged and NO effects (silent), like other chatter.
3. Controller: `positionAt` returns null when the history does not reach back to the requested time (no fallback
   to the oldest sample). Replace the two "falls back to the oldest kept sample" / "older than the window" tests
   accordingly. Add fast-path tests with the fake engine: a partial "chốt" followed by ≥ 150 ms of quiet audio
   (all-zero PCM blocks after one loud block) emits exactly one SpokenCommand with intent place, onset =
   firstSeen − PARTIAL_LAG_MS; the later final result "chốt" does NOT emit again; a partial "hình" (not a one-word
   command) never fast-fires; a partial "chốt" followed by loud audio (speaker continues) does not fire.
4. Settle: entering Settled now also requires convergence: the fast EWMA (α 0.2) of the SIGNED raw − filtered
   residual must be ≤ max(0.03°, 0.5·σ). Real jitter is zero-mean, so the hysteresis/purity fixtures must use a
   zero-mean residual (alternate +amp / −amp each sample) instead of a constant offset. Property 3: replace the
   absolute 2 px budget by "settle adds at most 0.5 px over Day-1 (same params without settle)" — the remaining
   ~3.5 px at 700 ms is One Euro lag shared with Day-1 (proposal note in proposal-v3 R23). Update the diagnostic
   test the same way and remove its `// IMPLEMENTATION?` marker.

Run only the changed files with `npx vitest run <files>`, at most 2 times. Final message: per file, tests changed or
added, pass/fail counts, anything that looks like an implementation bug (mark `// IMPLEMENTATION?`, do not weaken).
