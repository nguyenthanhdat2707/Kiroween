# Handoff W5: Remotion project, compositions `Resurrection` and `BuiltWithKiro`

From: Kiro (Creative Director). To: Codex (Producer). The owner wants to watch a moving preview as soon as possible. Do not wait for approvals.

## Read first

- `docs/video/production/SHOTS-resurrection-kiro.md` (the shot design you implement; follow it)
- `docs/video/production/ART-DIRECTION.md` (paper-cut look, palette, typography, accessibility, reject list)
- `docs/video/production/TRANSITION-DESIGN.md` section 4 (cursor motif states)
- `docs/video/production/SCRIPT.md` (S4, S5, S6, S8 wording)
- `docs/video/debate/FACTS.md` (hard facts; do not contradict)
- Remotion skills if you can see them: `remotion-best-practices`, `remotion-markup`, `remotion-render`. Also `docs/video/production/references/match-day/` (invariants: `TOTAL_FRAMES` computed from a scene table, every `interpolate` clamped, supersampled render for deliveries, look at stills before claiming done, no em dashes in on-screen copy).

## Where to work

Only inside `video/kiroween-film/`. Do not write to the repo-level `scripts/`. Put the evidence script at `video/kiroween-film/scripts/extract-evidence.mjs`.
Do not touch `video/vocal-joystick-demo/` (it has uncommitted work), `docs/INTERACTION-FROZEN.md`, `.kiro/`, application code, or git. No commit.

## Build

1. Create a standalone Remotion project in `video/kiroween-film/` (it already contains `prompts/`, `public/assets/`, `docs/`). Use the same pinned versions as `video/vocal-joystick-demo/package.json` (remotion and @remotion/cli 4.0.548, react and react-dom 19.3.1, typescript 5.9.3). Install dependencies with the lowest-cost route (prefer offline cache, otherwise `npm install`). This dependency install is approved for this project. Do not add any other runtime dependency without a reason written in `docs/W5-report.md`.
2. `src/tokens.ts`: palette from ART-DIRECTION, `FPS = 30`, a scene table, `TOTAL_FRAMES` computed from it.
3. Fonts: use fonts that exist locally with an open license. Copy the font files and their license texts into `public/fonts/`. Bold grotesk for paper titles, `NotoSerifDisplay-Light.ttf` (already in `video/vocal-joystick-demo/public/cinematic/fonts/`, copy it, with its license) for the quoted question. Do not use proprietary fonts.
4. Reusable components in `src/lib/`: `PaperTitle` (large off white letters with layered soft shadow and paper grain, built in SVG or CSS, no remote assets), `PaperCard`, `Cursor` (states: still grey, blinking teal, moving cyan with trail), `Plate` (an image with push-in, pan and 2.5D parallax from a plate plus optional foreground layers), `Caption` (accessibility rules: contrast at least 4.5:1 on a dark backing, height at least 4 percent of frame height, at most 3 flashes per second), `SoundLabel` (small bracketed text such as `[keyboard clicks]`).
5. Composition `Resurrection` (29 s = 870 frames) and `BuiltWithKiro` (28 s = 840 frames), 1920×1080, 30 fps, exactly as in SHOTS-resurrection-kiro.md. Register both in `src/Root.tsx`, plus a short still-friendly preview composition for each segment.
6. Plates: the background images for each segment are P01 to P04 and K1 to K3, made by another worker into `public/assets/plates/` with the file names `P01.png`, `P02.png`, `P03.png`, `P04.png`, `K1.png`, `K2.png`, `K3.png`. They may not exist yet when you start. Build a manifest `src/plates.ts`. If a file is missing, render a flat colored block with the plate ID in small type labelled `PLATE MISSING` so it can never be mistaken for final art. Do not draw substitute illustrations. When the plates appear later, the same composition must render with them without code changes.
7. Evidence for the Kiro segment: write `scripts/extract-evidence.mjs` (plain Node, no dependency). Read only these repo files and print `evidence.json` into `video/kiroween-film/src/evidence.json` with a `generatedAt` ISO timestamp:
   - count of files in `.kiro/agents/`, count in `.kiro/hooks/`
   - line count of `docs/evidence/kiro-ledger.jsonl`
   - count of files in `docs/evidence/gates/`
   - the Requirement 9 heading, user story and the first three acceptance criteria, verbatim, from `.kiro/specs/vocal-joystick/requirements.md`
   - the line(s) of `.kiro/specs/vocal-joystick/tasks.md` that mention `R9`, verbatim (first 3 lines)
   - for the newest file in `docs/evidence/gates/` for each of the three most recent task IDs: file name and the `verdict` field exactly as written in the file (inspect one file first to learn its schema)
   Never invent a value. If a value cannot be read, write `null` and the composition shows `[NOT AVAILABLE]`. The composition must show a NOT_READY verdict as NOT_READY, never recolored as success.
8. In `BuiltWithKiro`, the tabs Problem, Implementation and Test have no repo data. Show each as a paper tab with the visible placeholder `[OWNER STORY]`. Do not invent content.
9. No audio in this deliverable. Show the sound labels from the shot design. No narration.
10. All on-screen text in English. No em dashes in on-screen copy. The text `Developer demonstration — simulating hands-free use.` is not needed in these two segments.

## Verify (required before you report)

- `npx tsc --noEmit` passes.
- Render stills with `npx remotion still` at the key frames of each segment (at least 6 per composition). Open them and check: text readable, no overflow, plate missing labels visible where plates are absent.
- Render a 720p preview MP4 of each composition into `video/kiroween-film/previews/` (for example `resurrection-v1-720p.mp4`). Use `--scale` or a 1280×720 output. Check the file with ffprobe: dimensions, fps, duration.
- Report in `docs/W5-report.md`: files created, commands, still frames you looked at and what you saw, preview paths, the evidence values extracted (exactly as read, with timestamp), what is missing, and any choice you made that the brief did not specify.

## Limits

About 10 to 15 minutes per run. Retry limit: run any failing check at most 2 times, then stop and write the reason to the report instead of looping. Do not render the full 1080p deliverable in this task. No network calls except package install. No credential paths.
