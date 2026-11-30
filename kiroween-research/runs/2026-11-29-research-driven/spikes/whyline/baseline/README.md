# Agent baseline (Q2) — what the Coordinator runs

The spike worker did **not** run any AI CLI. This folder holds the inputs and the scorer.

## Files
- `prompts/case-1.md … case-7.md` — one prompt per interaction: the user-visible symptom only + path to the app source.
  Cases are shuffled and neutrally named; 5 are seeded bugs, 2 are **working controls** (the user's report is
  wrong — correct answer is `CAUSE: none`). The mapping is in `case_map.json` (do not give it to the agent).
- `score_baseline.py` — scores `answers/<case-N>.md` against `../ground_truth/ground_truth.json` with the same rule
  used for the tracer (`python3 -I score_baseline.py --answers ../results/tracer` reproduces the tracer's 5/5 + 2/2).

## How to run (recommended)
1. **Isolate the app** so the agent cannot reach the ground truth (it sits next to `app/`):
   `cp -r <RUN>/spikes/whyline/app /tmp/wl-app` and replace `{{APP_DIR}}` in each prompt with `/tmp/wl-app`
   (the prompts also carry a default path — use the isolated copy instead). Do not include `../build/`, `../tracer/`,
   `../results/`, `../ground_truth/` in the agent's reach.
2. Run each case in a **fresh** agent session (no shared context between cases), e.g. Claude Code or Kiro with code
   reading only. Optional second condition: same agent + `chrome-devtools-mcp` (it may open `index.html`).
3. Save the reply to `answers/case-N.md` exactly as given. Add by hand, if measured:
   `SECONDS: <wall-clock from prompt to answer>` and `STEPS: <tool calls>`.
4. `cd baseline && python3 -I score_baseline.py`

## Decision rule (pre-set in the task file, unchanged)
- Whyline keeps its place only if the agent gets **≤ 3/5** bugs correct, or needs clearly more steps/time.
- If the agent gets **≥ 4/5** from code + symptom alone → Whyline's advantage on small apps is **UI only**.
- Also report the controls: an agent that "finds" a bug in case-2 / case-5 gave a confident wrong answer.

Tracer reference (measured, headless Chromium 158): 5/5 bugs, 0/2 false causes on controls, 2 user actions each
(Alt+click, pick question), ~120–300 ms from first action to answer in automation.
