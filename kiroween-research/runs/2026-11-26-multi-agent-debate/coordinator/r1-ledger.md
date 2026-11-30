# R1 ledger (Coordinator, 2026-11-26)

## Verdicts and scores (weighted total /5; D scored /100 → divided by 20)

| Option | A (Neon) | B (Hydrogen) | C (Sonnet) | D (Sol) |
|---|---|---|---|---|
| A — baseline K3a + E2 | 3.30 | 3.45 | 3.23 | 3.04 |
| B — deterministic multi-strategy | 2.99 | 2.50 | 2.85 | 2.34 |
| C — AI-assisted multi-strategy (hypothesis) | 2.91 | 2.53 | 2.58 | 2.51 |
| D — autonomous agent | 1.79 | 1.35 | 1.85 | 1.61 |
| E (own proposal, preferred) | E1 4.04 | E1 4.00 | E1 3.50 | E 3.20 |
| Second E | E2 2.70 | E2 3.65 | E2 3.15 | — |

Verdict on the hypothesis: **4/4 NO-GO for C as stated**; each gives CONDITIONAL GO only to its own narrowed E.

## What each "E" is (same label, different content)
- **A-E1:** K3a→K3b web-app pipeline, K1 dropped, deterministic intake/router/verify/BagIt (E2), bounded AI patch + oracle copilot, Kiro hooks; Day-2 fallback to baseline A + E5 fixes.
- **B-E1:** K3a PHP/MySQL→php-wasm + K3b Datasette fallback + deterministic gates + bounded AI proposer + E2.
- **C-E1:** "fidelity ladder" on one PHP+MySQL stack, deterministic core, AI optional behind oracle gate, **Wayback differential oracle** (≥ 500 archived Synergy pages, CDX not fully verified), runtime shims (WordPress MySQL-on-SQLite for FOUND_ROWS/REGEXP; php-wasm spawn handler), Fidelity Card, E2; K1 cut.
- **D-E:** operator-driven **recipe workbench**, one adapter, AI optional, no general router; fallback A. D explicitly says K3b is **not** an equivalent fallback for K3a (changes objective from behaviour to data access).

## Convergence (inferred caution)
All four drop K1, reject D, and narrow to PHP/MySQL. Convergence is partly expected: all read the same prior briefs, which already recommended "K3 with Synergy" and recorded the E1 falsifier. Agreement here is **not** independent evidence.

## Candidate disagreements for R2/R3
1. **K3b as fallback inside the same product** (A, B, C yes; D no — objective changes).
2. **Margin of E over baseline A**: A/B ≈ +0.6; C +0.27; D +0.16 and "no experimental evidence E beats A".
3. **Fidelity oracle source**: C proposes Wayback captures of the original runtime (unverified: CDX query failed, captures not opened); D says no external baseline exists and the shared converted DB hides conversion errors.
4. **Role of AI**: bounded patch proposer (A, B) vs optional (C, D: "no stage requires AI").
5. **Shared open hypothesis**: K3a recipe generalises to a 2nd PHP/MySQL app (all four list it as top unverified; C names a candidate "Kant TSI").
6. **Repo/licence constraints** raised only by C: 211 MB DB vs GitHub 100 MiB/file; OSL-3.0 CodeIgniter vs GPL php-wasm.
7. **Speed/depth**: B ≈ 5 min, D ≈ 6 min, A ≈ 10 min, C ≈ 37 min. Short runs may restate the briefs; R2 should test their claims.
