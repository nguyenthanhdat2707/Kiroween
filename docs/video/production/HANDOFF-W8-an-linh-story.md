# Handoff W8: animated An / Linh story and tighter pacing

From: Kiro (Creative Director). To: Codex (Producer). Run with `--model gpt-6.1-sol --effort high`. Owner reviews visually later.

Owner feedback after seeing the previews: (1) the An and Linh story is not in the video yet, (2) the pace is slow. Fix both.

Work in `video/kiroween-film/`. Read `docs/video/production/SCRIPT.md`, `TRANSITION-DESIGN.md`, `CHARACTER-BIBLE.md`, `docs/W5-report.md`, and the existing `src/` (reuse `src/lib/index.tsx`, `tokens.ts`, `plates.ts`). Do not rewrite what works.

## Inputs (images only, no code-drawn people)

- `public/assets/keyframes/`: K02, K07b, K07c (W6), and K01, K03, K04, K05, K06, K07, K08, K09, K10 (W7, may arrive while you work). Discover files at render time like `plates.ts` does. A missing keyframe renders as a visible `KEYFRAME MISSING <id>` block, never as a substitute drawing.
- Characters stay in the images. Motion comes from camera and layers: slow push-in, pan, parallax of a cropped foreground or background layer only if the crop is clean, paper wipes, cross dissolves, cursor and text overlays drawn in code (cursor and text are allowed in code, people are not).

## Task 1: composition `AnLinhStory` (target 28 s, 1920x1080, 30 fps)

Faster than the script's table. Use hard cuts on action and 6 to 10 frame paper wipes, no slow fades.

| Time | Scene | Keyframe | Motion and overlay |
|---|---|---|---|
| 0.0 to 3.0 | S0 | placeholder | `[OWNER CLIP: cold open 3 s]` card in palette, with a teal cursor stroke animating across it so the cut is testable. Label it clearly as placeholder |
| 3.0 to 4.5 | S1 | K01 | brush stroke draws on by reveal (mask wipe following the stroke direction), push-in |
| 4.5 to 7.5 | S1 | K02 | pan left to right from Linh to An, 3 s |
| 7.5 to 9.0 | S1 | K03 | An admiring, slow push |
| 9.0 to 11.0 | S2 | K04 | An's POV blank canvas. The grey cursor sits still; add a faint 1 s idle blink. Room goes quiet |
| 11.0 to 14.0 | S2 | K05 | An looks down. Hold, very slow push, no text |
| 14.0 to 15.5 | S2/S3 | K06 | An looks up. Cut on the look |
| 15.5 to 21.0 | S3 | K07 | Subtitle of her line (see below). Last three words `without using my hands?` set larger, then slide right as in T5 |
| 21.0 to 24.0 | S3b | K07b | The Engineer turns. Slow push toward him, cut on his gaze |
| 24.0 to 28.0 | S3b | K07c | The idea: a teal cursor overlay draws a small loop on his screen area, subtitle `That question stayed with me.` Last frame holds a grey-to-teal cursor change (grey stays, teal one appears) |

Subtitles: Off White on Deep Navy at 70 percent, at least 4 percent of frame height, at least 4.5:1 contrast, no more than 3 flashes per second. Mandatory line: `Is there a way I could draw on a computer without using my hands?` Spoken by An, so prefix the caption with a speaker colour dot (teal for An) rather than a name. Narrator caption for S3b has no dot. No em dashes in on-screen text.

## Task 2: composition `Ending` (target 12 s)

K08 (head and eyes tracking line, 2.5 s, animate the teal line drawing from her head to the cursor) then K09 (3 s, the monitor is empty: overlay a labelled placeholder rectangle `[REAL DRAWING FROM OWNER DEMO]`, never an invented artwork), then K10 (3.5 s wide, push-out) then end card: line 1 `Creativity is already there. Technology should make it more accessible.` line 2 `Vocal Joystick Web` and `Built for Kiroween 2026 · Resurrection`, small line `An and Linh are fictional characters.` Caption must not imply that a real user made the drawing (D-08).

## Task 3: tighten `Resurrection`

Currently 29 s and slow. Re-time the existing scenes (S4, S5, S6) to about 22 s total: shorter holds, faster typing of the three search phrases (about 0.6 s each), the 2005 and 2007 cards about 4 s each with a match cut, the S6 reveal about 5 s. Keep claim wording exactly as is (Confirmed lines only, no "forgotten" or "abandoned"). Keep all captions legible: at least 2 s on screen per short caption, and never below readable reading speed (about 17 characters per second max).

## Task 4: composition `FullCut` (assembly, placeholders honest)

Sequence: `AnLinhStory` (S0 to S3b), `Resurrection` (S4 to S6), placeholder `S7 DEMO [OWNER RECORDS, 50 s]` (labelled card, a real footage slot, 10 s only in the preview, with a constant `S7_SECONDS` to change), `BuiltWithKiro` (S8, 28 s), `Ending` (S9). Use `<Series>`; derive total frames from constants; no hard-coded totals. Registers in `Root.tsx`. Do not add narration or audio yet.

## Rendering and verification

- Run `npx tsc --noEmit`. Stills at key frames of every scene, opened and inspected (text clipping, caption contrast, wrong person count in images).
- Render 720p previews one at a time, never two renders in parallel (the earlier exit 143 was likely memory pressure; close other Remotion studios first). Use `--scale=0.6666666666666666 --concurrency=2`.
- Outputs: `previews/an-linh-story-v1-720p.mp4`, `previews/ending-v1-720p.mp4`, `previews/resurrection-v2-720p.mp4`, `previews/fullcut-v1-720p.mp4` (S7 shortened). ffprobe each.
- Keep the Remotion Studio running on a port you report (`npm run dev -- --port=3406` style) at the end.
- Write `docs/W8-report.md`: what exists, durations table per scene, missing assets, any deviation. Do not claim READY.

## Rules

1. No SVG or code-drawn people or illustrations. Cursor, captions, wipes, lines and cards are allowed.
2. No paid API or key. No new dependencies unless unavoidable (report it).
3. Do not edit the app or anything outside `video/kiroween-film/`. No git, no commit.
4. If a render fails, retry once, then report the exact error.
