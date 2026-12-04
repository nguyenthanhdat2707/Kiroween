# Handoff W2: Linh character sheets (round 1)

From: Kiro (Creative Director). To: Codex (Producer). Owner: reviews visually later, no per-asset approval needed before you start.

## Task

Use your built-in image generation to create three model sheets of the character **Linh**, one per design option, from the fully expanded prompts. Another worker (W1) is doing the same for the character An at the same time. Stay out of its files.

Inputs (read-only, exact text, do not paraphrase or shorten):
- `video/kiroween-film/prompts/L1.txt`
- `video/kiroween-film/prompts/L2.txt`
- `video/kiroween-film/prompts/L3.txt`

Style context: `docs/video/production/ART-DIRECTION.md`, `docs/video/production/CHARACTER-BIBLE.md`.

## Output

Write only inside `video/kiroween-film/`:

- `public/assets/characters/linh-L1-v1.png`, `linh-L2-v1.png`, `linh-L3-v1.png` (final chosen image of each option; copy the generated file here, do not leave it only in a tool cache).
- `docs/W2-report.md`: per image, the file path, size in pixels, whether you accepted it, and what you saw.

If you regenerate, keep the earlier file as `-v1`, name the new one `-v2`, and note why.

## Rules

1. **Do not use SVG, canvas drawing, code-drawn figures or any stand-in.** If image generation is not available in this session, stop. Write `docs/W2-report.md` with the exact error or limitation and do nothing else.
2. **Do not attach or fetch any reference image.** Specifically, do not read `video/vocal-joystick-demo/src/cinematic/anh*.png`. They are third-party works and must not be used as references.
3. No paid API, no API key, no Antigravity Gemini key. Use only the image generation included in your ChatGPT account session.
4. Check each result before saving it as accepted. Reject and regenerate (maximum 2 extra tries per option) if any of these is true:
   - Linh has more or fewer than five fingers on a hand, merged fingers, or a missing hand.
   - The three views are not the same person (hair, ribbon, arm length, outfit).
   - Black outlines around figures, smooth blur gradients, glossy or 3D look.
   - Any text, label, logo or watermark.
   - Anime or chibi proportions, or heavy facial detail (eyelashes, painted lips).
5. If after 3 tries an option still violates rule 4, keep the best one, mark it `REJECTED-BY-CODEX-CHECK` in the report and say why. Do not hide it.
6. Do not edit any file outside `video/kiroween-film/`. Do not touch `video/vocal-joystick-demo/`, `docs/INTERACTION-FROZEN.md`, `.kiro/specs/`, or any git state. Do not commit.
7. Time limit about 10 minutes. Retry limit as above. If you hit the limit, stop and report what is done.

## Acceptance

Three PNG files exist, each larger than 1000 px on the long side, each opened and described in the report. The report is honest about failures.
