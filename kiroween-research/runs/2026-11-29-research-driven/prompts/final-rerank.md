# Final rerank (single rater) — Kiroween research-driven run

You are the single final rater. Work read-only. Your answer is printed to stdout; the Coordinator saves it. Do not modify any file.

## Context
- Kiroween 2026, category **Resurrection** ("bring obsolete/dead technology back to life with today's innovation, or to solve future problems"). Round 1: pass/fail on theme and on being built with Kiro. Round 2: five equal criteria, each 1–10: **Potential Impact, Technological Implementation (incl. how Kiro is used), Design, Innovation/Idea, Presentation** (< 3-minute video of the working app). Rules: `../../competition/rules.md`, judges' email `../../competition/judges-brief-2026-11-24.md`.
- Build window: from 30/11 to deadline 05/12/2026 05:00 Vietnam time (~4 days), team of 1–3.
- The user requires: the rerank must rest on **new experimental evidence** and the **official Kiroween rubric**; do not assume that combining features makes a better product; you may propose a better variant or application if the evidence points to one.

## Evidence to read (in this folder)
- Spike reports: `spikes/vj/REPORT.md`, `spikes/whyline/REPORT.md` + `spikes/whyline/baseline/COORDINATOR-BASELINE.md`, `spikes/bliss/REPORT.md` + `spikes/bliss/COORDINATOR-LLM-STEP.md`.
- Desk-research cards for all six CONDITIONAL candidates: `p2/s3b/cards.md` (S3B-1 Vocal Joystick, S3B-3 EdgeWrite, S3B-4 PLUMB→Mermaid sonification), `p2/s3a/cards.md` (card 1 Web Whyline), `p2/s3k/cards.md` (s3k-O3 Bliss, s3k-O4 Classic Mac).
- Summary table: section "S3 — Kết quả 18 thẻ" in `research-room.md`.

Note: the Vocal Joystick live test with the user's own voice has **not** been run yet; treat VJ's real-world accuracy as unconfirmed. PLUMB/Mermaid, EdgeWrite (as standalone) and Classic Mac were **not** spiked.

## Output (Vietnamese, plain markdown)
1. **Bằng chứng thực nghiệm then chốt** — one line per spiked candidate: what was measured, verdict vs the pre-set threshold, the most important caveat.
2. **Bảng xếp hạng cuối** — all six candidates (plus any variant you propose): theme gate (pass/risk), the five official criteria 1–10 each with a one-line reason, total /50, and **confidence** (high/medium/low) in the total. Distinguish clearly what is supported by experiment vs by desk research only.
3. **Khuyến nghị**: the one product to build, stated concretely (who it is for, what it does, the dead technology it resurrects, the one number the demo proves). Say what would make you switch to the runner-up (decision trigger).
4. **Rủi ro lớn nhất** of the recommended product and the cheapest mitigation.
5. **Những gì bạn không chắc** — be explicit.
Keep it under ~900 words. Be decisive; do not hedge for its own sake.
