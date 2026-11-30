# Round 4 — Re-evaluation (time box 40 minutes) — final round

`RUN/prompts/common-rules.md` still binds you. **No experiments, no code execution of downloaded content, no new web research unless needed to check one specific claim.** This is the last round; the Coordinator will not run another.

Your session was resumed after an Orca restart; your earlier rounds are in your context and in `RUN/agent-<you>/`.

## Read
1. `RUN/coordinator/r3-evidence.md` (Coordinator's summary of R3, with re-checks).
2. The R3 outputs themselves (open the evidence files for any result you rely on):
   - V1 generalisation (EXPERIMENT): `RUN/agent-d/r3-v1-prereg.md` (D, locked), `RUN/agent-a/r3-v1-takeover.md`, `RUN/agent-a/r3-v1-report.md`, `RUN/agent-a/r3-v1-summary.json`.
   - V2 size/licence (EXPERIMENT + DESK): `RUN/agent-c/r3-v2-prereg.md`, `r3-v2-report.md`, `r3-v2-summary.json`.
   - V4 E1+ vs E1 (DESK): `RUN/agent-b/r3-v4-prereg.md`, `r3-v4-report.md`, `r3-v4-summary.json`, `RUN/agent-b/r3-evidence/`.
3. The other agents' `r2-critique.md` and `r2-position.json` if you have not read them.

## Rules for this round
- Evidence first: an R3 EXPERIMENT outweighs any model opinion, including yours and the other agents'. A DESK result is reasoning, not confirmation. **Agreement among agents is not evidence**; do not raise a score because others agree.
- If you ran an R3 task, do not grade your own result more favourably than its evidence allows; state its weaknesses.
- Keep disagreements. Do not move toward the others to converge.

## Produce
1. **Updated view**: for each of your R1/R2 key claims that R3 touched, `kept` / `changed` / `withdrawn`, with the R3 evidence that caused it.
2. **Scores** (rubric unchanged: Practical value 20%, Technical feasibility 20%, Reusability 15%, Originality & reproducibility 15% as two half-scores, Hackathon fit 15% with official criteria, MVP scope & cost 10%, Real value of AI 5%). Score this **common option set** so results are comparable:
   - `A` baseline: K3a + E2 for Synergy only
   - `B` multi-strategy pipeline, deterministic
   - `C` multi-strategy pipeline with AI (the user's hypothesis)
   - `D` autonomous agent
   - `E1` fidelity ladder: one PHP+MySQL stack, deterministic core, K3a then K3b fallback, E2 package
   - `E1+` value-first: declared core value → K3a / direct K3b / request artifacts / refuse, deterministic gates, E2 package
   - `RW` recipe workbench (D-E): operator-driven recipe, one adapter
   - optionally one more of your own (`X`), described in one paragraph
   Give `weighted_total` (0–5) and `weighted_total_excl_ai`, and one-line reasons with evidence references per criterion.
3. **Verdict on the user's hypothesis** (multi-strategy AI pipeline, option C): `GO` / `CONDITIONAL GO` / `NO-GO`, and on your preferred option, with explicit comparison to baseline `A`.
4. **Final recommended direction**: MVP architecture (components; which stages are deterministic, human, or AI, and why), what is cut, and a day plan to 05/12/2026 05:00 VN.
5. **Where AI belongs** (or not), given V1 (fixes were deterministic plumbing) and V4 (value judgement not automatable): be specific.
6. **Unresolved disagreements** you still hold against named agents, and the **smallest next experiments** (hours, what result flips what).

## Output contract (in `RUN/agent-<you>/`)
- `r4-final.md` (Vietnamese, ≤ ~2,000 words + tables), `r4-scores.json` (same schema as R1 plus the common option keys), `r4-position.json` = `{verdict_on_C, preferred_option, verdict_on_preferred, changed_since_r2, top_unresolved_disagreement, top_next_experiment}`.
Then `worker_done` with a 3-line summary: verdict on C, preferred option and its score vs baseline A, the one thing that would change your mind.
