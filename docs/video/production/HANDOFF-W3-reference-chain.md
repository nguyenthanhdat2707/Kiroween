# Handoff W3: reference chaining test, An expressions, wide studio frame

From: Kiro (Creative Director). To: Codex (Producer). Owner reviews visually later.
Context: W1 made three An sheets, W2 is making three Linh sheets. Provisional pair for this test: **A1 and L1** (the owner has not chosen yet; this is a test, not a lock).

## Goal

Find out whether the built-in image generation can take an existing image as a reference so a character stays the same across shots. Then produce two images that show it.

## Inputs (read-only)

- `video/kiroween-film/public/assets/characters/an-A1-v1.png`
- `video/kiroween-film/public/assets/characters/linh-L1-v1.png`
- `docs/video/production/ART-DIRECTION.md` (Style DNA, reject checklist)

## Tasks

### T1: expression sheet of An (reference: an-A1-v1.png)

Attach `an-A1-v1.png` as the reference. Prompt:

```
Keep the character exactly as in the attached model sheet: same face, hair, low ponytail with coral ribbon, proportions, outfit and arm length. Only change expression and framing.
Scene: plain off white #F2F0EA background with faint paper grain.
Subject: An, head and shoulders, shown six times in a 3 by 2 grid, each cell a different expression: admiration (soft smile, eyes lifted toward something out of frame), curiosity (head slightly tilted, brows raised), reflection (eyes lowered, calm), concentration (brows level, steady gaze), quiet hope (eyes lifted, small smile), joy of creation (open warm smile, eyes bright).
Important Details: the headphones rest around her neck and the shoulders show the cream shirt and the teal overall straps. Minimal face: one brow stroke per eye, two small dark eye marks, small nose wedge, one-line mouth. No eyelashes, no painted lips. Flat editorial illustration, no outlines, fine stipple grain on shaded edges, subtle paper grain. Palette: teal #17C7BB, coral #D97A6C, beige #E8BB8A, navy #1E2A3A, off white #F2F0EA.
Use Case: character expression reference for an illustrated documentary film.
Constraints: same person in all six cells. No text, labels, logo or watermark. Landscape 3:2.
```

Save as `public/assets/characters/an-A1-expressions-v1.png`.

### T2: wide studio frame (references: an-A1-v1.png and linh-L1-v1.png)

Attach both sheets. Prompt:

```
Keep both characters exactly as in the attached model sheets: An (low ponytail with coral ribbon, cream shirt, teal overalls, headphones around her neck, two arms ending in rounded tips with no hands) and Linh (loose artist bun, cream shirt with rolled sleeves, coral apron, navy trousers, paintbrush and palette). Do not change faces, hair, outfits or proportions.
Scene: a wide artist studio seen straight on like a stage. A large coral #D97A6C wall with dry-brush streaks, a warm beige #E8BB8A wooden floor with dry-brush streaks, one tall window on the left letting in a pale cyan #2ED3E8 daylight shape. Left third: Linh stands at a wooden easel, painting with her brush on a canvas. Right third: An sits on a simple stool at a small desk with a computer monitor and a computer mouse on the desk. The monitor shows a blank off white canvas. Large empty floor space between them.
Subject: both women are small against the large room, slender and slightly elongated. An is turned toward Linh's canvas, watching with quiet admiration. Her arms rest in her lap, the rounded arm ends clearly visible.
Important Details: flat editorial illustration, no outlines, large simplified color blocks, fine stipple grain on shaded edges, subtle paper grain, one directional light from the window, one flat cast shadow per figure on the floor. Minimal faces. 16:9 composition with strong negative space.
Use Case: key frame K02 for an illustrated documentary film.
Constraints: An has no hands, no fingers, no prosthesis; both of her arm ends are visible and equal. Exactly two people. No text, logo, watermark or signage. Aspect ratio 16:9.
```

Save as `public/assets/keyframes/K02-wide-studio-v1.png`.

## Rules

1. Do not use SVG, canvas drawing or code-drawn figures. If the tool cannot take an image as a reference, stop T1 and T2, write the exact limitation in `docs/W3-report.md`, and instead run the same prompts with the characters described in words only (the fully expanded text of `prompts/A1.txt` and `prompts/L1.txt` for the character descriptions). Say clearly in the report which method you used.
2. Do not read, attach or fetch `video/vocal-joystick-demo/src/cinematic/anh*.png` (third-party works).
3. No paid API, no API key, no Antigravity Gemini key.
4. Inspect each image before accepting it. Reject and retry (at most 2 extra tries each) if An has hands or fingers, if her two arms differ, if her face, hair or outfit differs from the attached sheet, if any black outline, smooth blur gradient, text, logo or watermark appears, or if the image contains a third person.
5. In `docs/W3-report.md` state for each image: path, pixel size, accepted or not, and a short description including how well the character matched the reference. State whether reference chaining worked.
6. Write only inside `video/kiroween-film/`. Do not touch git, `video/vocal-joystick-demo/`, specs or the frozen interaction file. No commit.
7. About 10 minutes. Stop and report if you hit the retry limits.
