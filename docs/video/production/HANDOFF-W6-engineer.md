# Handoff W6: the Engineer sheet and scene S3b keyframes

From: Kiro (Creative Director). To: Codex (Producer). Owner reviews visually later.

Context: a new scene S3b. An asks her question (S3). The Engineer, sitting at a small desk in the same studio, hears it, turns, sees An's blank digital canvas with a still cursor, and the idea of the project forms. Read `docs/video/production/SCRIPT.md` (S3b) and `CHARACTER-BIBLE.md` (the Engineer section). He is a peer, not a rescuer. What he works on is a **computer canvas**, not a painting.

## Tasks (in order)

### T1: Engineer model sheet
Attach `video/kiroween-film/public/assets/characters/an-A1-v1.png` as a **style reference only**. Prompt: the full text of `video/kiroween-film/prompts/E1.txt`, verbatim.
Save as `public/assets/characters/engineer-E1-v1.png`.
Check: a different person from An (no ponytail, no coral ribbon, no overalls), glasses visible in all three views, hoodie color indigo, two hands, no text, no outlines.

### T2: K07b wide studio with the Engineer
Attach `public/assets/keyframes/K02-wide-studio-v1.png` (the studio), `public/assets/characters/engineer-E1-v1.png` (the Engineer), and `public/assets/characters/an-A1-v1.png` (An). Prompt:

```
Use the attached studio frame as the base: same room, same coral wall, same wooden floor, same window, same easel with Linh painting at the left, same An seated on a stool at a desk at the right. Keep Linh and An exactly as in the attached images. Add the Engineer exactly as in the attached model sheet, seated at a small simple wooden desk with an open laptop at the centre of the room, a little further back than An and Linh, so the three of them form a loose triangle with generous empty floor around them. The Engineer has turned his head and torso toward An and looks at her attentively. The laptop screen faces away from the viewer. Linh keeps painting. An looks at her own monitor, which shows a blank off white canvas, and her face is calm and thoughtful.
Flat editorial illustration, no outlines, fine stipple grain on shaded edges, subtle paper grain, one directional light from the window, flat cast shadows. Palette as in the attached frame.
Constraints: exactly three people. An has no hands, no fingers, no prosthesis, both arm ends visible and equal. No text, logo or watermark. 16:9.
```
Save as `public/assets/keyframes/K07b-engineer-notices-v1.png`.

### T3: K07c close on the Engineer and his screen idea
Attach the Engineer sheet. Prompt:

```
Keep the Engineer exactly as in the attached model sheet. Medium close-up, three-quarter view from behind his left shoulder, looking at his open laptop. The laptop screen shows a plain off white window with a small round webcam bubble in a corner containing a very simple paper-cut head silhouette with two eye marks, and a small teal #17C7BB cursor arrow. No letters, numbers or interface text anywhere. His expression: a quiet spark of an idea, brows slightly lifted, a small smile starting. Warm beige and coral blurred studio behind him made with fine stipple grain, not smooth blur.
Flat editorial illustration, no outlines, fine stipple grain, subtle paper grain, palette teal #17C7BB, coral #D97A6C, beige #E8BB8A, navy #1E2A3A, off white #F2F0EA, indigo #4050C8 for his hoodie. 16:9.
Constraints: one person only. No text, logo or watermark.
```
Save as `public/assets/keyframes/K07c-idea-spark-v1.png`.

## Rules

1. No SVG, canvas or code-drawn figures. If the image tool fails, stop and write the exact error.
2. Do not read or attach `video/vocal-joystick-demo/src/cinematic/anh*.png`. No other reference images than those named above.
3. No paid API, no API key, no Antigravity Gemini key.
4. Inspect each image. Retry at most 2 extra times per image if An has hands or fingers or unequal arms, if any character differs from its sheet, if a text or logo or watermark appears, if there are black outlines or smooth blur gradients, or if the person count is wrong.
5. Write `docs/W6-report.md`: path, pixel size, accepted or not, and a sentence on how well each character matched.
6. Write only inside `video/kiroween-film/`. No git. No commit. About 10 minutes.
