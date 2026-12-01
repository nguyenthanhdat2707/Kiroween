Read docs/spec-debate/v4/BRIEF.md (context and questions) and the four independent seat answers:
docs/spec-debate/v4/out-seat1.md (HCI/a11y, Gemini Hydrogen), out-seat2.md (drawing-tool design, Gemini Neon),
out-seat3.md (architecture/cost on this codebase, Kiro Claude Sonnet), out-seat4.md (screening, Codex).
Verify their code claims against the repository where they matter (file:line). Your seat: (5) final red team and judge.
- Find where seats disagree, decide each disagreement with a reason, and say which seat claims are wrong (with evidence).
- Attack the simplest-looking plan: what will a hands-free first-time user actually fail at?
- Decide on blink / mouth signals (use or not, and exact role) for this deadline.
- Output: `## Verdict` (the chosen interaction in ≤ 10 lines), `## Decisions` (Q1–Q8 one line each with the winning
  seat or your override), `## Wrong claims` (seat, claim, evidence), `## Build order` (≤ 6 items with hours, and a cut
  list), `## Owner tests` (what only the owner can verify). ≤ 150 lines. No praise.

## Owner feedback from a real browser test (2026-12-01) — highest-priority evidence, address each explicitly
1. Saying "chốt" moves the head, so two-point shapes end up offset "quite a lot". The latch for a fast-path (partial
   result) command is `utteranceSeen − PARTIAL_LAG_MS (250) − LATCH_LEAD_MS (100)` (`apps/web/src/audio/spoken.ts`);
   the final-result path uses the first word's start time. Is the latch too late, or does the head move before voicing?
   What mechanism should lock the point: earlier latch, blink (owner suggests e.g. triple blink), dwell/settle snapshot,
   or a lock that freezes the cursor while speaking?
2. The owner never saw a working cursor lock. Verify: `core/session.ts` sets pointer Held for "giữ"/Lock, but does the
   pipeline (`apps/web/src/pipeline/pipeline.ts`) keep moving the cursor? (`stepClutch` from `packages/vj-vision/src/
   clutch.ts` has 0 references in `apps/web/src`.) Owner wants: blink → cursor locks, head moves freely, cursor stays;
   then unlock. Decide the lock/unlock signal and what happens to the head-to-cursor mapping after unlock (re-anchor).
3. Vietnamese recognition with vosk-model-small-vn-0.4 is "quite bad" for the owner. Options: English commands with
   vosk-model-small-en-us (owner is Vietnamese; accent), the larger vosk-model-vn-0.4, sherpa-onnx zipformer
   Vietnamese (WASM), or keep Vietnamese but shrink the vocabulary. Recommend one, with the cost before 2026-12-05.
