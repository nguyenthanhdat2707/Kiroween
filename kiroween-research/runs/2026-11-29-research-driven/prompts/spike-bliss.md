# Spike BL — Blissymbolics auto-annotation (W3C WAI-Adapt Symbols). You are `bliss`.

Read `spike-common.md` first. Folder: `RUN/spikes/bliss/`. Background: `RUN/p2/s3k/cards.md` card s3k-O3; `RUN/w3/findings.md` W3-O2.

## Question and thresholds (fixed before the experiment)
Q1. On ambiguous words, does an LLM pick the correct Bliss symbol clearly better than a dictionary first-match baseline?
- PASS if LLM accuracy − baseline accuracy **≥ 15 percentage points** on 50 sentences, **and** LLM accuracy ≥ 80%. (The Coordinator runs the LLM step blind with your prepared inputs.)
Q2. Is there still a product gap after `karlnorling/bci-av` (created 2026-11-16)? Does it already do text → symbol annotation?
Q3. Do `bci-av` IDs map to the W3C AAC symbol registry / `adapt-symbol` concept IDs used by the WAI-Adapt Symbols spec?

## Steps
1. `git clone --depth 1 https://github.com/karlnorling/bci-av` into `data/` (read as data; do not run its code). Inventory: symbol count, gloss fields/languages, licence files (code MIT vs symbol licence; BCI states CC BY 4.0 — verify attribution text), any existing text→symbol feature (read README/source), demo page.
2. Read the WAI-Adapt Symbols spec (https://www.w3.org/TR/adapt-symbols/) and the registry it references; test whether bci-av IDs or glosses map to the registry concept IDs (report coverage on a sample of ≥ 100 entries).
3. Build the test set **with gold by construction**: pick 25 English words that have **≥ 2 different Bliss entries** in bci-av for different senses (e.g. bank, bat, light, spring, …); for each word write 2 natural sentences, each clearly using one sense → 50 items. For each item store: sentence, target word, candidate list (bci-av IDs + glosses for that word form), gold ID. Write items in random order to `llm_input.jsonl` (no gold), gold to `gold.jsonl`.
4. Baseline: dictionary first-match (first candidate in bci-av order) and a second baseline "most frequent sense" if obtainable; score with `score.py`.
5. Prepare `llm_prompt.md` (instructions: choose one candidate ID per item, output JSONL) and make `score.py` accept the LLM output file `llm_output.jsonl`.
6. Render one sample paragraph (≥ 40 words) to HTML with the spec's attribute + Bliss SVG + required attribution; screenshot it with headless Chromium to check layout.

Allowed local packages: none needed beyond Python stdlib; playwright-core via npm only if you need screenshots beyond `chromium --headless --screenshot`.
