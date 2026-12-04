# Cloud voice assistant — structured debate (T6)

Subject file: `docs/spec-debate/v11/DESIGN-cloud-voice.md` (written by Codex `gpt-6-astra` high, version v1). Context: `AGENTS.md`, `.kiro/steering/{product,tech}.md`,
`docs/INTERACTION-FROZEN.md`. The owner has said the "no audio-derived data over the network" rule was written early and will be amended if the benefit is large.
Everyone: read-only on the repo, no code, no network calls, no edits except your OWN output file named below. English. Be concrete; cite design section numbers.
Rate each point you raise: BLOCKER / SERIOUS / MINOR, and say what evidence would settle it.

Voices (4): AUTHOR = Codex gpt-6-astra high; CRITIC-H = agy gemini-4-hydrogen-high (Pro route); CRITIC-N = agy gemini-4-neon-high (API route);
CRITIC-K = Kiro claude-sonnet-5.5.

## Round 1 — independent (blind; do NOT read other critics' files)
Each critic writes `docs/spec-debate/v11/debate/R1-<H|N|K>.md`: the strongest objections to the design v1 and what is missing. Cover: accuracy for a non-native speaker,
latency budget (< 1.5 s) with a numeric breakdown, cost per session with stated assumptions, key handling and the proxy, privacy UX (push-to-talk, indicator, no storage,
what leaves the device), offline fallback, abuse/prompt-injection through speech, intent schema safety (can speech trigger anything destructive?), hackathon demo risk,
and whether the on-device-only option is actually better. Also state one thing the design got right.

## Author reply
AUTHOR reads v1 and R1-H/N/K and writes `docs/spec-debate/v11/debate/R1-reply.md`: for each point: ACCEPT / REJECT / PARTLY with reasons, then updates
`DESIGN-cloud-voice.md` to v2 (changelog at the top listing what changed and why; rejected points stay listed).

## Round 2 — cross debate (read EVERYTHING: v2, R1-H, R1-N, R1-K, R1-reply)
Each critic writes `docs/spec-debate/v11/debate/R2-<H|N|K>.md`. Required sections:
1. For EACH of the other two critics, every BLOCKER/SERIOUS point they raised: AGREE / DISAGREE / ADD, with a reason (name the critic, e.g. "N#3").
2. Every point the AUTHOR rejected that you still hold: restate with new evidence, or concede.
3. Anything the whole table missed.
4. Your final vote: ship v2 as is / ship after listed changes / do not ship, and the minimal change list.

## Final
AUTHOR reads everything and writes `DESIGN-cloud-voice.md` v3 plus `docs/spec-debate/v11/debate/FINAL-summary.md`: decisions taken, the exact amended `AGENTS.md`
hard-rule text, the intent JSON schema, and a section "Unresolved disagreements — owner decides" listing each with the best argument for each side. Do not force consensus.
