# Handoff W4: seven background plates

From: Kiro (Creative Director). To: Codex (Producer). Owner reviews visually later.

## Task

Generate seven background plates with your built-in image generation, one image per plate, from `video/kiroween-film/prompts/plates.txt`.
For each plate, the prompt is the **COMMON STYLE** paragraph followed by that plate's `Scene:` and `Subject:` lines, copied verbatim.
Plates: P01, P02, P03, P04, K1, K2, K3. Design intent is in `docs/video/production/SHOTS-resurrection-kiro.md`.

Consistency note: P02 and P03 must share the same layout (same position of the stack of sheets at the left and the cursor arrow at the right). Generate P02 first, then generate P03 with P02 attached as a reference and the instruction "Keep the layout and objects exactly as in the attached image; only add the coral ribbon described below."

## Output

Save the accepted file for each plate as `video/kiroween-film/public/assets/plates/<ID>.png` (for example `P01.png`). Keep any rejected attempt as `<ID>-reject-N.png`. Write `video/kiroween-film/docs/W4-report.md`: per plate the path, pixel size, accepted or not, one sentence on what you saw.

## Rules

1. No SVG, canvas or code-drawn art. If image generation fails, stop and write the exact error.
2. Do not read or attach any file under `video/vocal-joystick-demo/src/cinematic/anh*.png` (third-party works). Do not attach any reference other than P02 for P03.
3. No paid API, no API key, no Antigravity Gemini key.
4. Inspect each image. Reject and retry (at most 1 extra try per plate) if it contains any text, letters, numbers, logo or watermark, a recognizable face or person (except the abstract paper figures in K2), black outlines, glossy or 3D look, or smooth blur gradients. Writing on paper sheets is not allowed.
5. Exact 16:9 is not required; report the size you got. Remotion will crop or scale.
6. Write only inside `video/kiroween-film/`. No git, no commit. About 10 minutes.
