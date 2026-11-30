# Coordinator — blind LLM step for spike bliss (29/11/2026)

- Prompt: everything below "## Prompt" in `llm_prompt.md` + the 50 lines of `llm_input.jsonl`. No gold, no other files. Run with `kiro-cli chat --no-interactive --model <m>` from an empty scratchpad folder (no workspace agents, no tools used, no web). One run per model, default temperature.
- Models: **gpt-5.6-luna** (non-Claude, 0.6x Kiro credits) = primary, because the sentences were written by a Claude worker; **claude-haiku-5.5** (0.06x) = secondary (Claude family, same-family caveat).
- Outputs: `llm_output-gpt-5.6-luna.jsonl`, `llm_output-claude-haiku-5.5.jsonl` (JSON lines extracted from raw CLI output; 50/50 each).

| Model | Accuracy | Δ vs first-match (48%) | Δ vs strongest baseline Lesk (60%) | Both senses right | Pre-registered verdict |
|---|---:|---:|---:|---:|---|
| gpt-5.6-luna | 49/50 = 98% | +50 pp | +38 pp | 24/25 | **PASS** |
| claude-haiku-5.5 | 49/50 = 98% | +50 pp | +38 pp | 24/25 | **PASS** |

Both missed the same item (q28, "turn right": chose the "correct/right" sense over the "right side" sense).

**Caveat (coordinator):** the 50 sentences were written so that each clearly uses one sense (gold by construction). This makes the task close to a ceiling test: it shows that a cheap LLM reliably separates senses that dictionary lookup cannot (48%), not that real-world web text will reach 98%. It does not measure whether AAC users understand annotated pages better.
