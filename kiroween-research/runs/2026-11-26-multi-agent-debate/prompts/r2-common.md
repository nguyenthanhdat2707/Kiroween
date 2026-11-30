# Round 2 — Cross-critique (time box 40 minutes)

`RUN/prompts/common-rules.md` still binds you, except: in this round you **must** read the other three agents' Round 1 files.

## Read
- Your own `RUN/agent-<you>/r1-*` files.
- For each other agent X: `RUN/agent-x/r1-report.md`, `r1-claims.json`, `r1-scores.json`, `r1-sources.md`.
- Do **not** read `RUN/coordinator/`. Do not read any `r2-*` file of another agent.
- You may open sources (repo files, URLs) to check a claim. No code execution, no experiments.

## Task
Critique the other three analyses. Do not seek consensus; do not soften. Focus on:
1. Reasoning errors.
2. Claims labelled ĐÃ XÁC MINH or SUY LUẬN without adequate evidence — **open the cited source** for the claims that matter most and say what you found.
3. Technical limits ignored (php-wasm, conversion, size/RAM, sandboxing, licences, GitHub file limits, browser constraints).
4. Real product value: who uses it, why, and what evidence exists.
5. Unnecessary complexity (e.g. routers, multi-strategy, AI stages with no measured advantage).
6. What the others missed that you covered, and what **they** covered that **you** missed (be honest).
7. Hypotheses that an experiment could refute — state the experiment, its cost in hours, and which verdict it would flip.

## Additional focus from the user: Value-Driven Preservation (E1+)
Critically evaluate this hypothesis (do not assume it is right):
- **E1+:** the pipeline first determines the application's **core value** (what users actually relied on it for), then chooses **K3a**, **K3b**, or **refuse**, instead of treating K3b by default as K3a's fallback.
Answer in a dedicated section `## E1+ (Value-Driven Preservation)`:
1. Is "determine core value first, then choose K3a / K3b / refuse" better than "K3a, fall back to K3b"? For which apps would the two policies produce different decisions? Use Synergy and the E3 candidate list (`RES/runs/2026-11-26-technical-validation/w2/`) as concrete cases.
2. **Check Agent D's objection** (see `RUN/agent-d/r1-report.md`, claim D-C6 and the router row in §3): that data preservation (K3b) can change the original preservation objective (from app behaviour to data access). Is it correct, partly correct, or wrong? What evidence from E4/E5 or from preservation practice (cite sources) supports or refutes it? Agent D must also critique its own objection honestly.
3. **Role of AI** in (a) identifying core value (from code, docs, papers, archived pages, usage traces) and (b) turning it into test criteria (oracles). Which parts can be deterministic, which need a human, what is the failure mode (e.g. an agent writing the oracle and then grading itself), and how would you measure whether AI helps?
4. What must the user supply for a value decision, and when must the pipeline refuse?
Constraints: no new round, no new technology stack, **no experiments** in this round.

Note: several agents named their preferred option "E1"; these are different proposals. Refer to them as `A-E1`, `B-E1`, `C-E1`, `D-E`.

## Output contract (in `RUN/agent-<you>/`)
- `r2-critique.md` — Vietnamese, ≤ ~2,300 words. One section per other agent, then the E1+ section, then "Điều tôi đã bỏ sót", then "Các thí nghiệm có thể bác bỏ".
- `r2-claim-reviews.json` — array of `{target_claim_id, stance: "support"|"dispute"|"insufficient_evidence", checked_source: true|false, finding, would_change_decision: true|false, refuting_experiment}`. Include at least the 5 claims per agent that most affect the decision.
- `r2-position.json` — `{verdict_on_C, verdict_on_E1_plus, d_objection: "correct"|"partly"|"wrong", preferred_option, changed_since_r1: true|false, why}` (no re-scoring yet; that is Round 4).
Then `worker_done` with a 3-line summary: strongest objection you raised, strongest objection to your own R1 you now accept (or "none"), the single experiment you consider most decision-relevant.
