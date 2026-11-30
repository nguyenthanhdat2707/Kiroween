# Round 1 — Independent analysis (time box 60 minutes)

Read `RUN/prompts/common-rules.md` first; it is binding.

## Problem
K3a showed that the **original PHP backend of Synergy** (a retired 2014 biology web database; code MIT, data CC-BY-4.0) runs in the browser via php-wasm 7.4: 9/10 pre-registered oracle checks, 8 code hunks + 2 config patches, manual DB conversion (mysql2sqlite silently dropped all 4 views), 227 MB download, 1.7 GB RAM, shell calls hang php-wasm silently, Python 2/MEME features lost. n = 1 app, converted by one agent in ~42 minutes.

Existing strategies with evidence (E1–E5, do not redo these experiments without a stated reason):
- **K3a** — original runtime + app revived in WebAssembly (E4, E5).
- **K3b** — data preservation/recovery only (e.g. data ported into Datasette Lite; E4 measured load times). Uses an existing tool; weak on innovation alone.
- **K1** — revival by emulation (Ruffle for Flash; E1 falsified the "rescues lost functionality" claim for PhET: 27/27 already run in Ruffle, 19 have HTML5 successors; PhET licence conflict CHƯA RÕ).
- **E2** — self-contained preservation package with independent restore test (passed 9/9 by a different-family agent).

**Product hypothesis under test (from the user):** instead of choosing only one of K3a/K3b/K1, integrate them into one **AI-assisted multi-strategy resurrection pipeline**:
`Application Intake → Discovery Agent → Missing Artifact Request → Strategy Router → Resurrection (K3a | K3b | K1) → Validation → Fidelity Card → Preservation Package (E2)`.
Do **not** assume this architecture is feasible or more valuable than the **baseline K3a + E2** (Synergy resurrected with the original backend in Wasm, shipped as an E2-style package). Every option must be compared against that baseline.

Options to evaluate:
- **A** — Baseline: K3a + E2 for Synergy only.
- **B** — Multi-strategy pipeline with a deterministic, rule-based router and stages (no AI in the product).
- **C** — The product hypothesis: multi-strategy pipeline with AI assistance at specific stages (state which).
- **D** — Autonomous AI agent performs discovery, strategy choice and resurrection end to end.
- **E** — Other architectures or methods you discover that may beat the hypothesis (state them concretely).

Do **not** assume AI makes an option better. "No AI" and "do less" are legitimate answers. Prefer experimental evidence over model opinion (including your own).

## Required reading (read fully before analysing)
1. `RES/AGENTS.md`
2. `RES/competition/rules.md`, `RES/competition/judges-brief-2026-11-24.md`, `RES/competition/winners-analysis.md`
3. `RES/runs/2026-11-26-technical-validation/human/technical-validation-brief.md`
4. `RES/runs/2026-11-26-technical-validation/w3/e5/report.md`, `.../w3/e5/oracle-preregistered.md`, `.../w3/e5/evidence/patches/README.md`
5. `RES/runs/2026-11-26-technical-validation/w3/report.md` (E4 runtimes), `.../w2/report.md` (E3 app search), `.../w1/report.md` (K1/E1), `.../w4/report.md` (E2 restore)
6. `RES/runs/2026-11-26-mission-heritage-resurrection/human/product-decision-brief.md`, `.../coordinator/product-concepts.md`, `.../coordinator/architecture-tradeoffs.md`
7. `RES/progress/current-state.md` (last two bullets are the latest state)

Then skim and open as needed: `RES/validation/living-legacy-lab-niche-2026-11-23.md`, `RES/validation/behavioral-capability-for-agents-2026-11-24.md`, `RES/ideas/behavioral-resurrection-ideas-2026-11-25.md`, `RES/progress/research-log.md`. The whole corpus (~2.3 MB) is too large to read fully; list in your report which files you actually read.

## What to produce
1. **Real problem and user need.** Who exactly would use this (resurrected-app user vs. operator who resurrects)? What evidence exists that they need it? What is still unknown?
2. **Your proposed direction**, with pros, cons and feasibility for each of A–E.
3. **Focal questions** — answer each, with evidence labels:
   - What must the user supply (source, data dump, licence, runtime hints, test cases…)?
   - Can an agent find or request missing parts itself? Where does that break?
   - Can the pipeline support apps beyond Synergy? Which classes of apps (stack, size, side effects) and which not?
   - Which stages genuinely need AI; which should be deterministic?
   - How to verify the resurrected app preserves original behaviour (oracles, baselines, differential testing) when the original runtime is gone?
   - Runtime, dependencies, sandboxing, security, licences.
   - Is the added value worth the added complexity?
   - What MVP scope is feasible by the deadline (05/12/2026 05:00 VN; ~8 days, built with Kiro, per the rules)?
   - **Pipeline-specific (the user's 10 debate issues):**
     1. Can one pipeline genuinely serve K3a, K3b and K1, or are they three tools behind a menu?
     2. Common input contract and output contract (incl. Fidelity Card fields) — propose them concretely.
     3. What must the user supply; what can the agent discover or request?
     4. Strategy Router: AI, deterministic rules, or hybrid? Why?
     5. How to verify the router chose the right strategy (ground truth, test set)?
     6. Fallback, failure and unsupported-app handling.
     7. Technical, security, licence and cost issues.
     8. The real innovation vs existing tools (name them).
     9. Is the MVP feasible in the remaining time?
     10. Is there a better architecture or method than the hypothesis?
4. **Unverified assumptions** — list each as a falsifiable hypothesis with the cheapest test that would refute it.
5. **Existing similar solutions** (search for them: e.g. WebAssembly runtimes for legacy stacks, emulation/preservation services such as EaaSI/Webrecorder/Internet Archive emulation, automated migration/modernisation tools, agentic code migration). For each: what it does, link, and whether it already covers the option.
6. **MVP proposal**: pipeline architecture (if any), strategies included in the MVP, which stages are AI vs deterministic, the demo story, what is cut, and a day-by-day plan to the deadline.
7. **Verdict on the product hypothesis**: `GO` / `CONDITIONAL GO` (state the conditions as tests) / `NO-GO`, and an explicit comparison with baseline K3a + E2.
8. **Smallest experiments** that would most change the decision (cost in hours, what result flips which conclusion).
9. **Scores** for A–E on the rubric below (0–5 per criterion, one-line reason + claim ID per score), weighted total.

## Rubric (0–5 each; weights)
Practical value 20% · Technical feasibility 20% · Reusability 15% · Originality & reproducibility 15% · Hackathon fit 15% · MVP scope & cost 10% · Real value of AI 5%.
- Score "Originality & reproducibility" as two half-scores (originality 0–5, reproducibility 0–5) and average them; show both.
- "Hackathon fit" must reference the official judging criteria in `RES/competition/rules.md` (five equal criteria incl. Design and Presentation, and Kiro usage).
- "Real value of AI" = value AI actually adds in that option beyond a deterministic equivalent. An option without AI scores 0 here. Because this mechanically favours AI options, also report `weighted_total_excl_ai` (the other six criteria renormalised to 100%).

## Output contract (in `RUN/agent-<letter>/`)
- `r1-report.md` — the analysis above, Vietnamese, ≤ ~2,500 words plus tables.
- `r1-claims.json` — array of `{id, claim, label, evidence, falsifiable_by}` for your important claims.
- `r1-scores.json` — `{option: {criterion: {score, reason, claim_ids}}, weighted_total, weighted_total_excl_ai}` for A–E (E may be several entries E1, E2…).
- `r1-sources.md` — files read and URLs opened (with access date).
Then `worker_done` with a 4-line summary: verdict (GO/CONDITIONAL GO/NO-GO), preferred option, top risk, top unverified assumption.
