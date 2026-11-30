# Debate Round 3 — V4 (Agent B): does Value-First (E1+) decide differently from the Fidelity Ladder (E1)? (time box 40 minutes, DESK test)

You are **Agent B**. `RUN` = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-multi-agent-debate`. Read `RUN/prompts/common-rules.md` and `RUN/prompts/r3-common.md` first (binding). Task id: `v4`. **No code execution of downloaded content** in this task; this is a desk test. You may run simple local scripts over CSV/JSON files you write yourself.

## Question
On the same set of cases and the same pre-defined criteria, do the two policies produce different decisions, and where they differ, which one preserves the declared core value without false success? Claims at stake: D-C6 (and its R2 corrections), C-C22, A/B E1+ claims, D-C25.

## Policies (apply exactly as defined)
- **E1 — Fidelity Ladder:** try K3a (original backend in Wasm); if K3a is blocked, fall back to K3b (data-only access); if K3b is blocked, refuse.
- **E1+ — Value-First:** first build a value profile (what users relied on: behaviours, queries, views, data, citations); then choose **K3a**, **K3b directly**, **request missing artifacts**, or **refuse** when the core value cannot be preserved.

## Case set
All 17 candidates in `TV/w2/results.csv` (+ `TV/w2/report.md`) **plus** Synergy as described in E5 (`TV/w3/e5/report.md`). Use only the evidence in these files and sources they cite (you may open those URLs). For any case where the evidence is too thin to build a value profile, the correct E1+ action may be "request missing artifacts" — record exactly which artifacts.

## Pre-registration (write `r3-v4-prereg.md` before applying either policy)
Define, before looking at outcomes:
1. The value-profile fields and how each is filled from evidence (with "CHƯA RÕ" allowed).
2. The decision rules for both policies (as above, made operational: what counts as "K3a blocked", "K3b blocked", "core value", "cannot be preserved").
3. Evaluation criteria per case: (a) decision of E1, (b) decision of E1+, (c) divergence yes/no, (d) **false-success risk**: does the policy report "preserved" while losing a declared core value? (e) did it **request missing artifacts** when evidence was insufficient? (f) did it choose **K3b directly** when the value is data access? (g) did it **refuse** when core value cannot be preserved (licence, external service, required native code, ND licences, etc.)?
4. A note on your own bias: you already favour E1+ (R2). State how you limit that (e.g. fill all value profiles before applying either policy; record evidence per field).

## Required report content
A per-case table (18 rows) with the criteria above; counts of divergences, false-success cases, artifact requests, direct-K3b choices and refusals per policy; the cases where E1+ is **worse** or adds cost without changing the decision; and a clear statement that this is a DESK test (what an experiment would need to confirm it, e.g. operators/end-users choosing between K3a and K3b outputs).
