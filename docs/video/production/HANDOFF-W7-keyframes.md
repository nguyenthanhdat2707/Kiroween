# Handoff W7: story keyframes K01, K03 to K10

From: Kiro (Creative Director). To: Codex (Producer). Owner reviews visually later. Do not wait for approval.

Why: the animated An / Linh story (S0 to S3b, S9) has only K02 so far. The Owner saw the Resurrection and Built with Kiro previews and asked where the An and Linh story is. These keyframes feed the Remotion composition `AnLinhStory` (next handoff).

Read first: `docs/video/production/SCRIPT.md` (S1 to S3b, S9), `CHARACTER-BIBLE.md`, `ART-DIRECTION.md`. Work in `video/kiroween-film/`.

## Reference images (attach per shot)

- An: `public/assets/characters/an-A1-v1.png`, expressions: `an-A1-expressions-v1.png`
- Linh: `public/assets/characters/linh-L1-v1.png`
- Studio base and style anchor: `public/assets/keyframes/K02-wide-studio-v1.png`
- Do NOT read or attach `video/vocal-joystick-demo/src/cinematic/anh*.png`.

## Common style block (append to every prompt)

```
Flat editorial illustration with textured motion design feel. No outlines, no black contours. Fine stipple grain on shaded edges, subtle paper grain, one directional light from the window, flat single-layer cast shadows. Large calm colour areas, generous negative space. Palette: teal #17C7BB, soft coral #D97A6C, warm beige #E8BB8A, deep navy #1E2A3A, off white #F2F0EA, bright cyan #2ED3E8.
Constraints: An has NO hands, NO fingers, NO prosthesis; both arms end in rounded ends of equal length, exactly as in the An sheet. Linh has normal hands, simplified shapes allowed. No text, letters, numbers, logo or watermark anywhere (screens and canvases stay blank unless stated). Exact people count as stated. 16:9.
```

## Tasks, in priority order

Save every file as `public/assets/keyframes/<ID>-<slug>-v1.png`. Retry at most 2 extra times per image.

1. **K03-an-admires-v1.png.** Attach An sheet and expressions sheet. Close-up, slightly low angle, An's face about one third of frame, large navy area, light beige area behind with stipple gradient (coral to pale blue). She looks off-frame to the left at a painting we do not see, admiring, a slight smile. One person.
2. **K05-an-looks-down-v1.png.** Attach An sheet. Medium shot from the side at shoulder height. An seated, looking down at her own body and the two rounded arm ends resting in her lap. Calm, observing, not sad. One person, plain coral and beige wall, window light.
3. **K07-an-asks-v1.png.** Attach An sheet and K02. Three-quarter medium shot. An turned toward her monitor, lips slightly open as if speaking. Keep the left half of the frame for the subject, leave the right half empty and calm for on-screen text. The monitor edge may show at the left, blank off white canvas. One person.
4. **K04-blank-canvas-pov-v1.png.** Attach K02. An's point of view. Desk, a monitor filling most of the frame showing a blank off white drawing canvas with a very plain empty toolbar made of unlabelled blocks, a mouse beside it, a small grey #8A8F98 arrow cursor in the middle of the canvas. No person in frame.
5. **K06-an-looks-up-v1.png.** Attach An sheet. Close-up at eye level, An lifts her gaze, resolved and calm, the first hint of decision. One person.
6. **K01-brush-stroke-v1.png.** Attach L1 sheet. Close macro low angle: Linh's hand holding a brush, a wet coral stroke curving across cream paper with a clear rounded end point, about 60 percent of frame, empty space on the right. Only a hand and brush, no face.
7. **K08-head-tracking-v1.png.** Attach An sheet and K02. Wide shot like K02, An at her desk facing the monitor. A thin teal #17C7BB line runs from An's head to a teal cursor on the monitor, as a flat graphic, not a glow. Linh not required in frame. Monitor canvas blank.
8. **K09-two-canvases-v1.png.** Attach K02. Wide shot like K02, two canvases side by side: Linh's finished warm painting on an easel at the left (abstract coral and teal shapes, no text) and, at the right, An's monitor showing a completely EMPTY off white rectangle. No people. Do not draw anything on the monitor, the Remotion composition inserts the real drawing later.
9. **K10-two-silhouettes-v1.png.** Attach An sheet, L1 sheet, K02. Very wide high angle: An and Linh as two small figures seen from behind or in three-quarter, standing before the two canvases of K09, large warm empty floor and wall. Exactly two people. Warm, concluding.

## Rules

1. No SVG, canvas or code-drawn figures. If image generation fails, stop and write the exact error.
2. No paid API, no API key, no Antigravity Gemini key.
3. Inspect each image against: An has hands or fingers, unequal arms, wrong people count, text or logo, black outlines, smooth blur gradients, character off-model. Retry only for those.
4. Write `docs/W7-report.md`: one row per image (path, pixel size, accepted or not, one sentence on how well An and Linh match their sheets). List any shot not produced and why.
5. Write only inside `video/kiroween-film/`. No git, no commit. About 10 minutes, produce in the priority order above and stop when time is up.
