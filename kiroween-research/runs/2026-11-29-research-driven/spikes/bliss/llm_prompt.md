# LLM step — Bliss symbol sense selection (spike `bliss`)

**For the Coordinator.** Run this blind: give the model ONLY this prompt and `llm_input.jsonl`. Do NOT give it `gold.jsonl`, `build_dataset.py`, `score.py` or REPORT.md. One run, temperature default/0 if settable. Then save the model's raw output to `llm_output.jsonl` in this folder and run:

```sh
cd RUN/spikes/bliss && python3 -I score.py llm_output.jsonl
```

Record model id, effort/temperature, date, and whether the model had tool/web access. (Caveat: the 50 sentences were written by a Claude Sonnet worker; if the scoring model is also Claude-family, note it.)

---

## Prompt (copy everything below this line, then append the 50 lines of `llm_input.jsonl`)

You are annotating English text with Blissymbolics concepts for the W3C WAI-Adapt Symbols `adapt-symbol` attribute.

Each input line is a JSON object with:
- `id`: item id
- `sentence`: an English sentence
- `target`: one word in that sentence
- `candidates`: the Blissymbolics (BCI-AV) entries whose English gloss matches that word. Each has `bci_av` (the concept ID), `glosses` (English synonyms; `-(to)` marks a verb, `_(...)` is a sense qualifier), `derivation` (how the symbol is composed, which shows its meaning) and `pos_colour` (Bliss part-of-speech colour: YELLOW = noun/thing, RED = verb/action, GREEN = description/adjective-adverb, WHITE = small/function word).

Task: for each line, choose the ONE candidate whose meaning matches how `target` is used in `sentence`. You must choose one of the listed `bci_av` values, even if none is perfect.

Output: exactly one JSON object per input line, in the same order, nothing else (no prose, no code fences):

{"id": "q01", "choice": "<bci_av>"}

Input lines:
