# Codex — Debate Round 3: write the final script (words only)

Owner decision 2026-12-03. You are the script author. **Words only: no code, no Remotion, no images, no audio, no render.** Tomorrow you (or your producer run) will build this video, so write it so you can build it. Time target: 15 minutes. If a write fails, retry once, then say so. Do not loop.

## Output
ONE file: `docs/video/SCRIPT.md` (the final script with timeline). Nothing else. Write the file in English.

## Read first
`docs/video/debate/FACTS.md`, `r1-kiro.md`, `r1-codex.md`, `r2-kiro.md`, `r2-codex.md`, `docs/INTERACTION-FROZEN.md`, `docs/video/CREATIVE-CONTEXT.md` (brief §2, §4, §5, §6.7, §8 of the owner's long task: tone, no pity, no fake demo). Optional craft help (long Chinese text, skim): `~/.agents/skills/sw-scene-craft/SKILL.md`, `sw-story-structure/SKILL.md`, `sw-dialogue/SKILL.md`.
Do not read credential paths (`~/.ssh`, `~/.aws`, `~/.kiro`, `~/.claude*`, `~/.codex`, `~/.gemini`, `~/.config`, `.env*`).

## Orchestrator decisions (resolving the two debaters' disagreements; the owner may veto later)
1. **Base:** Kiro's hybrid "Point. Click. Back." skeleton (cold open → simulation statement → one uncut take → peak → Resurrection card → Kiro beat → end card), because a hook in the first seconds and an argument for why the product must exist both matter (rubric rows 1 and 4) and Codex's blank-canvas version delays the first image. Keep Codex's discipline: **every demo action must be one that is in the frozen table and confirmed working on record day.**
2. **Cold open (≈ 0:00–0:14):** five fast mouse actions on the product's own screen using ONLY frozen verbs the mouse can do in the product (Point, Click, Back, Colour, Fill — choose your own exact set from `INTERACTION-FROZEN.md`; no drag, scroll, double-click or right-click). It states, by rhythm, "this is how every tool assumes you work." Then one beat of silence. It must not claim the app repeats the same actions by eye with equal speed (no parity claim).
3. **Mission line:** one plain sentence framed as a design gap ("Creative tools assume a hand on a mouse."), never as a claim about the demonstrator. The simulation statement ("Developer demonstration — simulating hands-free use") must appear on screen near the start and again at the end card.
4. **The uncut live take:** one continuous take, length **45–50 s**, face and screen visible together. List its actions as a numbered sequence of **frozen-table actions only**, each with an "if not working on record day → drop this step" flag, so the take degrades gracefully. No speed-up, no cut inside.
5. **Emotional peak:** the finished card fills the frame; the music that entered with the first click stops; room tone; then **an optional owner voice line (placeholder, text written by the owner, never invented by you)**. If the owner records no line, the peak works with silence + a single caption. Do not script an invented reaction or a recipient.
6. **Human connection (the weak spot both debaters flagged):** you may not invent a person, quote or testimonial. Solve it only with true material: the owner's own words and face, real product sounds, the real mistake and its undo. Offer ONE optional slot for a cleared third-party or owner-shot human moment, each with a cut-to fallback, but the film must work with none.
7. **Resurrection card:** text only, ≈ 15–18 s, wording limited to what `docs/interaction-research/BAO-CAO.md` supports. State the one real difference: the original needed a voice; this build is driven by head and eyes (voice optional).
8. **Kiro beat (≈ 18–22 s):** real terminal/file captures only: list of `.kiro/specs`, `.kiro/steering`, `.kiro/agents`, `.kiro/hooks`; a live count (`wc -l`) of `docs/evidence/kiro-ledger.jsonl`; ONE real gate verdict file from `docs/evidence/gates/` shown only if it actually says READY (check it yourself by reading the file; name the file you chose). Numbers are written as `[READ LIVE]` placeholders unless you read them from a file now and cite the file.
9. **Codex-producible work** must be listed explicitly: caption/lower-third typography, the Resurrection card, the end card, the Kiro capture presentation, sound design, music (licensed or self-made; say which kind, do not name a track you cannot verify), transitions. An AI-generated abstract motion graphic is allowed only if it serves a story beat, is non-photoreal, contains no person, and is labelled; the film must not depend on it.
10. **Runtime:** total ≤ 2:50. Show the arithmetic of the scene durations at the end of the file.

## Required format (brief §8 of the owner's task)
Start with a 5-line summary (logline, structure, total runtime, count of owner-recorded scenes, count of Codex-only scenes).
Then a scene table or one block per scene with: **Scene ID · Timecode in–out · Duration · Narrative purpose · Exact image and camera framing · Motion · Exact on-screen text (final English words) · Voice-over (final words, or "none") · Sound (diegetic product sounds that are real; ambience; silence) · Music cue (enters / stops, mood, kind of source) · Typography (style, position, size class) · Transition in/out · Source (owner recording / Codex-made / real file capture / optional third-party + fallback) · Responsible (Owner or Codex) · Status (producible now / needs Owner footage)**.
For each **owner scene** add a "placeholder spec": duration, camera framing, device, what the owner does, what must be visible on screen, sound needed, how it connects to the previous and next scene. (A later file will turn these into the recording guide.)
End with: (a) the numbered action list of the uncut take with drop-flags; (b) a claim-to-evidence table for every factual statement on screen (statement → source file); (c) "What could go wrong on record day" (five lines); (d) the Codex production checklist for tomorrow.

## Rules
- Concrete images and actions only. Never write "cinematic animation" without saying exactly what is on screen and how it moves.
- Never invent a number, a person, a quote or a testimonial. Do not change or propose changes to the interaction design.
- No pity, no saviour, no "life-changing". Plain, matter-of-fact captions.
- Reply when done with the file path, total runtime, and any decision above that you could not follow (with the reason). Nothing else.
