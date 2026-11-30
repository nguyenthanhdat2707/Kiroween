# R3 proposal — for user approval (Coordinator, 2026-11-26)

Budget: 9/16 tasks used; R4 needs 4 → **R3 ≤ 3 tasks**. Cross-family rule: Gemini = A, B; Claude = C; GPT = D.

## R2 positions
| Agent | Verdict C | Verdict E1+ | D's objection (K3b changes objective) | Changed since R1 |
|---|---|---|---|---|
| A | NO-GO | CONDITIONAL GO | correct | yes → E1+ |
| B | NO-GO | CONDITIONAL GO | partly | yes → B-E1+ |
| C | NO-GO | CONDITIONAL GO only if value declared by operator (deterministic); NO-GO for AI deciding core value until tested | partly | yes → withdrew automatic K3a→K3b ladder |
| D | NO-GO | CONDITIONAL GO | partly (self-correction: K3b keeps the objective when the original value *is* data access) | yes |

Consensus after R2 (not independent evidence; shared briefs): K1 cut, C NO-GO, D NO-GO, value/objective must be declared before choosing K3a/K3b, AI must not write and grade its own oracle.

## Decision-changing disagreements (from `agent-*/r2-claim-reviews.json`)
1. **Generalisation (n = 1).** Every narrowed option (A-E1, B-E1+, C-E1, D-E) beats baseline A only if the recipe works on a second PHP/MySQL app. C and A propose Kant TSI (Zenodo CC-BY-4.0, kant.sql 6 MB + src). B: Kant is **live** at urncts.eu, so not "retired" [inferred: weakens the story, but a live site is a true ground truth].
2. **Fidelity oracle.** C: Wayback has ≥ 500 HTTP-200 captures of `synergy.plantgenie.org/gene/details/…` (2018–11/2020) → differential oracle against the original runtime; B confirmed captures exist; A and D hit "Temporarily Offline"; nobody has opened capture content.
3. **Shippability of any option.** 211 MB DB > GitHub 100 MiB/file (all agree, verified against GitHub docs); compression cuts bytes not RAM (B, D dispute A-C18); subset may break FK/network oracles; OSL-3.0 CodeIgniter vs GPL-2.0 php-wasm / mysql-on-sqlite (FSF: incompatible; distribution boundary unclear).
4. **E1+ in practice.** Do "value first → K3a/K3b/refuse" and "K3a → fallback K3b" produce different decisions on real cases? (D, B: task-value crossover with operators; A: run both policies over the 17 E3 cases.)
5. **AI value.** B and A score AI patching 4/5 without ablation; C, D: most E5 hunks are mechanical / covered by the MySQL-on-SQLite shim. (A real ablation needs ≥ 2 apps → depends on #1.)
6. **E2 restore of Synergy** never tested (all four now agree). Agreed fact, not a disagreement → goes to "next experiments", not R3.

## Proposed R3 tasks (choose ≤ 3)
| ID | Question | Method | Verifier (claim family) | Box | Sandbox |
|---|---|---|---|---|---|
| **V1** | Does the Synergy recipe generalise to a 2nd PHP/MySQL app? | Kant TSI from Zenodo through the same deterministic steps (mysql2sqlite + view check, spawn-handler scan, php-wasm 7.4); pre-registered oracle derived from the **live site** read-only (≤ 1 req/s, ≤ 30 pages) | **D** (Kant proposed by C, Claude) | 90 min | yes: execution only in `run-isolated.sh` |
| **V2** | Can Synergy be shipped legally and within limits? | VACUUM / drop secondary indexes / FK-preserving subset on a **copy** of synergy.db, measure size, gz size, peak RAM, re-run the 10 locked E5 oracles; plus licence inventory (CodeIgniter version files, php-wasm, shim) | **C** (claims A-C18, B-C18 Gemini; C-C14/15 are facts) | 60 min | yes |
| **V3** | Is the Wayback oracle real? | Pre-register ≥ 20 capture URLs, fetch content (archive.org only), extract fields, compare with SQL on the converted DB (sandboxed sqlite); classify soft-404/version drift | **A** (claim C-C7, Claude) | 60 min | sqlite only, sandboxed |
| **V4** | Does E1+ change decisions? | Desk: apply both policies (value-first vs K3a→K3b ladder) blind to the 17 E3 cases + Synergy; mark where they diverge and why; no experiment | **B** | 40 min | no execution |

Coordinator recommendation: **V1 + V2 + V4.**
- V1 decides every narrowed option against baseline A.
- V2 decides whether *any* option (including the baseline) can be submitted.
- V4 tests the hypothesis you asked about, at no execution risk.
- V3 is dropped because Internet Archive was intermittently offline today; its result can be absorbed into "next experiments".

## Needs an explicit user decision
- **Docker ground truth (C: php:5.6-apache + mariadb:10.3 still on Docker Hub).** Not proposed: Docker is outside the approved sandbox and `/run/docker.sock` is root-equivalent on this host.
- **Contacting Synergy/Kant authors** (D-C6 test via owner choice): external action, not proposed.
- **Live-site requests to urncts.eu in V1**: read-only, ≤ 30 pages, ≤ 1 req/s — included in V1 unless you object.
