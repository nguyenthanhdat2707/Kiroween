# Spike WL — Web Whyline vs a coding agent. You are `whyline`.

Read `spike-common.md` first. Folder: `RUN/spikes/whyline/`. Background: `RUN/p2/s3a/cards.md` card 1; `RUN/w1/findings.md` W1-O2.

## Question and thresholds (fixed before the experiment)
Q1. Can a lightweight in-browser tracer answer "Why didn't my click do X?" deterministically?
- PASS if, on 5 seeded interaction bugs, the tracer points to the **correct cause line/branch for ≥ 4/5** within ≤ 3 user actions, with **runtime overhead ≤ 2×** on the demo scenarios; and it gives **no confident wrong answer** on 2 bug-free control interactions.
Q2. Is it clearly better than a coding agent on the same bugs? (The Coordinator runs the agent baseline with your prepared inputs.)
- Whyline keeps its place only if the agent baseline gets **≤ 3/5** correct, or needs clearly more steps/time. If the agent gets ≥ 4/5 from code + symptom alone, report that Whyline's advantage on small apps is UI only.

## Steps
1. Build a small app (vanilla JS or React via local npm; keep it < 600 lines) with 5 seeded "silent click" bugs: (a) transparent overlay with pointer-events stealing the click, (b) `stopPropagation` in a parent, (c) wrong guard condition in a handler, (d) stale closure / mutation without re-render, (e) swallowed promise rejection. Add 2 working control interactions. Keep a ground-truth file (bug → cause file:line) **separate** from the app folder.
2. Build the tracer: instrument event listeners, hit-testing (`elementFromPoint`), propagation (stopPropagation/preventDefault), handler entry and branch outcomes (e.g. a small Babel transform or manual instrumentation hooks — say which), state writes and render; produce a "Why didn't …?" answer with a causal chain. An LLM is **not** required; if you want a wording layer, leave it out of the measured result.
3. Drive each bug in **headless Chromium** via playwright-core (system chromium), collect the tracer's answer, score against ground truth; measure overhead (time per interaction with/without tracer, ≥ 20 repetitions).
4. Prepare the **agent baseline inputs** in `RUN/spikes/whyline/baseline/`: for each bug, a prompt file containing the user-visible symptom only (e.g. "I click Save and nothing happens") and the path to the app source; plus `score_baseline.py` that compares the agent's answers (`baseline/answers/<bug>.md`) with ground truth. Do not run any AI CLI yourself.
5. Write what a 3-minute demo would show, and the honest weakness (small app vs large codebase).

Allowed local packages: playwright-core (npm, in spike folder; use system chromium), and optionally react/react-dom/vite/@babel/core/@babel/parser in the spike folder.
