# I4 — Applicability critique and selection (Codex)

Read `docs/interaction-research/COMMON.md`, then `out/i1-lineage.md`, `out/i2-assisted.md`, `out/i6-transfer.md`, `out/i3-verify.md`, plus `docs/spec/03-kien-truc.md`, `docs/spec/05-ui-ux.md` and the prototype `docs/clarification/product/prototypes/voicedraw-fitts/app.js`.
Act as the critical selector. Output `docs/interaction-research/out/i4-critique.md` (≤ 2,000 words):
1. For each shortlisted mechanism: user benefit vs. added complexity (for the user and for the code), integration with the current architecture (pure `@vj/dsp` + DOM/Canvas app, dwell selection, two gates), implementation hours, risk. Reject mechanisms whose benefit does not justify the complexity; say why.
2. Which mechanisms rest on weak or unverified evidence (use i3).
3. The interaction design you would ship in ~2.5 implementation days, and what you would test first with the owner's real voice (hypotheses with pass/fail criteria).
4. Re-evaluate the "draw a pumpkin" demo: is it the best demo of real value? Propose 1–2 alternatives with a 3-minute storyboard.
No code changes. Time box 35 minutes.
