# R3 — red team + synthesis (binding; common-rules.md applies, except: you write only inside `RUN/synthesis/`)

You are the final red team and synthesizer for this run. Reader: the human project owner, who must decide in the next hours what to build for Kiroween (deadline 2026-12-05 05:00 Vietnam, ~5 days incl. today). Time box **30 minutes**.

## Read (all of them)
- `RUN/prompts/common-rules.md`, `RUN/prompts/r2-crossreview.md`
- R1: `RUN/{w1,w2,w3,k4}/findings.md`, `signals.md`, `challenges.md`
- R2: `RUN/w1/r2-review.md` (reviewed W3), `RUN/w2/r2-review.md` (reviewed K4), `RUN/k4/r2-review.md` (reviewed W1)
- Coordinator notes: `RUN/coordinator/execution-log.md`, `RUN/coordinator/msg-w2-coord1.md`
- Coordinator's earlier desk triage (now partly wrong — e.g. it claimed no free browser wow/flutter tool exists): `RES/ideas/retriage-2026-11-29.md`, `RES/ideas/cassette-deep-dive-2026-11-29.md`

## Known traps to handle explicitly
- W1 and K4 picked "multi-script C32" as Top 1 using W2's R1 table; W2 itself downgraded it to WEAK after COORD-W2-1 (render→OCR counter-argument; no first-person 2025–2026 user pain). Resolve this conflict with evidence.
- Same-contest rivals: Necrolink (verified by coordinator), Ghost Deck, TapeBack (W1 opened Devpost), Séance/Lychgate/Gravekeeper/HacKiroTube (snippet-only), a HyperCard Kiroween 2026 entry (K4, dev.to). Distinguish theme overlap from function overlap.
- Snippet-only claims must not decide a verdict.

## Tasks
1. **Red team** every idea still WEAK or better after R2 (at least: CS1, multi-script C32 / C31+C32, A-P4+O1-B link rot, C20/C25). For each: the single strongest reason it loses at Kiroween, and the single strongest reason it could still win. Spot-check 1–2 decisive claims per idea yourself (open the primary source).
2. **Final ranking:** at most 3 ideas, each REVIVE / WEAK / STAY DEAD, with the 5 Kiroween criteria (1–5) and one-line reasons. "None is worth building" is an acceptable answer — say it plainly if true.
3. **Decision-changing tests:** for each ranked idea, one cheapest test (≤ half a day) with an explicit pass/fail threshold, and what to do on pass and on fail.
4. **Process lessons** (max 5 bullets): what this run shows about how the earlier screening and this re-triage worked (e.g., how often "no competitor found" was wrong, how often new rivals appeared in Nov 2026).

## Output
`RUN/synthesis/report.md` in Vietnamese, for the human: start with a 5-line summary, then a verdict table, then sections 1–4, then an evidence appendix (claim → source → label). Keep it readable (short sentences, tables). Finish with Orca `worker_done` naming the file and any failures.
