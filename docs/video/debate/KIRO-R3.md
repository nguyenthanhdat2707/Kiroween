# Kiro — Debate Round 3: audit the final script (words only)

Owner decision 2026-12-03. You are the auditor. **Words only. Do NOT edit `docs/video/SCRIPT.md` or any other existing file.** Time target: 10 minutes. If a write fails, retry once, then say so. Do not loop.

## Output
ONE new file: `docs/video/debate/r3-kiro-audit.md`.

## Read
`docs/video/SCRIPT.md` (the script under audit), `docs/video/debate/FACTS.md`, `docs/video/debate/CODEX-R3.md` (the orchestrator decisions Codex was told to follow), `docs/INTERACTION-FROZEN.md`, `docs/interaction-research/BAO-CAO.md`, `.kiro/steering/evidence.md`, `docs/video/CREATIVE-CONTEXT.md`.
Do not read credential paths (`~/.ssh`, `~/.aws`, `~/.kiro`, `~/.claude*`, `~/.codex`, `~/.gemini`, `~/.config`, `.env*`).

## Audit these things, with evidence
1. **Frozen-table check:** every on-screen demo action in S1 and S3 (and anywhere else). Map each to a row of `INTERACTION-FROZEN.md` or mark it NOT FROZEN. Check the numbered action list is a valid, achievable sequence under the rules (for example: the order of click/hold timings, tool-then-click behaviour, what "Back" does with and without a draft).
2. **Claim-to-evidence check:** for every sentence of on-screen text and voice-over, is there a source file? Open the files named in the claim table and confirm they say what the script says. Check the Resurrection wording against `BAO-CAO.md` (quote the supporting lines or report that none exist). Check the Kiro beat: do the named paths exist, and does the gate file the script names exist and contain READY? Use read-only commands only (`ls`, `wc -l`, reading files). Report exact results.
3. **Arithmetic:** re-add the scene durations and the timecodes; report mismatches.
4. **Truthfulness and dignity (F4, F6, F7, F9):** any wording that could imply the demonstrator has a disability, that people with disabilities tested the product, that a third party used it, or that the product "cures" or "saves". Any composited or simulated product behaviour. Any invented number, quote or person.
5. **Brief questions:** the owner wants judges to understand: who it is for, what barrier, why it must exist, how it solves it, how it really works, what value, and the long-term mission. For each, say whether the script answers it, where (scene ID), and whether the answer is clear to a first-time viewer in the time given. Be blunt about the weakest one.
6. **Pace and emotion:** where would a first-time viewer be bored or confused? Is there a real emotional peak, or only a quiet moment? Is the human connection (brief §2A, §4) addressed truthfully, or is it thin? Say plainly if the script is a clean product demo and not yet a film with an emotional spine, and propose the smallest honest fix that uses only true material.
7. **Producibility tomorrow:** can Codex build every Codex-only scene from the script as written? What is missing or ambiguous? Is the table readable (very wide rows)? Say what to restructure.
8. **Missing:** anything the owner's long task requires that the script lacks (for example: accessibility of the video itself such as caption legibility and flashing; Kiro-usage coverage for the judges' "Technological Implementation" criterion; a stated rule for what happens if the optional scenes are cut).

## Format of findings
Use severity `block | concern | nit` (see `.kiro/steering/evidence.md`). Each `block` must have **location** (scene ID or line), **evidence** (quoted), **trigger**, **consequence**, and a **fix** that keeps the owner's decisions. Findings without evidence are not allowed. Start the file with a verdict line: `VERDICT: READY | READY WITH FIXES | NOT READY`, then a count of block/concern/nit, then the findings in severity order, then a short list of "what is strong and should not be touched".

## Rules
- No flattery. No invented numbers. Do not propose changes to the interaction design; if a script step conflicts with it, the script changes.
- Reply when done with the file path, the verdict line and the counts. Nothing else.
