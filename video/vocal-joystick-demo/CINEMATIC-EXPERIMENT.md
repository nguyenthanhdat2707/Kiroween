# THE LINE THAT CAME BACK

An isolated artistic experiment, not the final submission video or product evidence.

## Preview and render

Run from `video/vocal-joystick-demo`:

```sh
npm run dev -- --port=3123
npx remotion render CinematicExperiment out/cinematic/the-line-that-came-back.mp4 --codec=h264 --crf=18 --concurrency=2
npx remotion still FirstMarkPreview out/cinematic/first-mark.png --frame=140
npx remotion still ResearchPreview out/cinematic/research.png --frame=80
npx remotion still ResearchPreview out/cinematic/modern.png --frame=205
npx remotion still ClosingPreview out/cinematic/closing.png --frame=190
npx tsc --noEmit
npx eslint src/cinematic src/Root.tsx
```

Studio: http://localhost:3123/CinematicExperiment

| Composition | Frames | Seconds | Purpose |
|---|---:|---:|---|
| CinematicExperiment | 660 | 22 | Full film |
| FirstMarkPreview | 180 | 6 | First mark |
| ResearchPreview | 240 | 8 | Historical reference to contemporary canvas |
| ClosingPreview | 240 | 8 | Empty frame and closing thought |

All compositions use 1920 × 1080, 30 FPS. The original MyComp registration is preserved.

## Editing

`src/cinematic/theme.ts` owns colors, font families, frame timings and the shared stroke path. Scene lengths and parent sequence boundaries use the same timing constants. If FPS changes, retime the frame constants deliberately. Scenes live in separate FirstMark, Research and Closing modules. Text elements use Interactive.Div; procedural texture and path drawing are controlled in source, not individually editable grain elements in Studio.

The restrained motion uses cubic Bezier easing, normalized SVG path drawing, deterministic seeded turbulence, lighting layers and matching stroke positions at cuts. No springs were needed: elastic motion did not suit the intended pace. Grain is frame-driven; paper and pigment textures are fixed-seed. There is no CSS animation, random runtime input, remote media, narration or audio track.

## Replace the empty frame

Put the developer's genuine exported artwork at `public/cinematic/artwork.png`. Set `artworkSrc` to `cinematic/artwork.png` in Studio input props, or:

```sh
npx remotion render CinematicExperiment out/cinematic/with-real-artwork.mp4 --props='{"artworkSrc":"cinematic/artwork.png"}'
```

The default stays empty. The image is contained inside the clipped frame aperture without cropping. No invented artwork ships with the experiment.

## Provenance

The 2005 attribution is supported by the [UW Phonetics Lab project bibliography](https://depts.washington.edu/phonlab/projects/vocaljoystick.php) and [Bilmes et al., HLT-EMNLP 2005](https://aclanthology.org/H05-1125/). The historical scene is an original abstract editorial design, not a facsimile or archival footage. No paper images were reproduced. “Every line, I chose.” is supplied poetic copy, not a testimonial. “Reimagined” denotes inspiration, not identical interaction or institutional endorsement.

Fonts are local copies of Noto Serif Display Light and Adwaita Sans Regular, accompanied by their installed licenses under `public/cinematic/fonts/`. Graphics are original procedural work. Rendering requires no remote assets after npm dependencies and Remotion's bundled browser are installed. No paid API was used.

## Verification and limits

TypeScript and scoped ESLint passed. All three standalone scenes rendered; the full composition rendered to H.264/yuv420p. ffprobe confirmed 1920×1080, 30/1 FPS, 660 frames and 22.000000 seconds. Representative PNGs were visually inspected before and after refinement. A contact sheet extracted from the actual MP4 checks beginning, end and both scene boundaries (`out/cinematic/continuity.jpg`). The MP4 was decoded through its final frame during extraction.

The Studio server returned HTTP 200 and Remotion reported opening the browser. The computer-use browser host was unavailable, so Studio's visible UI/playback was not visually verified. Motion assessment is based on sampled rendered frames and authored timings, not a real-time watch-through.

No application gate was run: this user-scoped video experiment has no application task ID or paired test task. There is no READY verdict, and no application readiness claim. Existing application changes were left alone. The installation reported six high-severity audit findings in the existing dependency tree; no automatic dependency upgrades were applied.

First-pass images remain as `*-v1.png`. Refinement removed the research footer/rule, added diagonal illumination, introduced slight fixed-seed pigment-edge displacement, softened the gallery shadow and changed the stroke continuation to approach the frame before the pause. All output lives under `out/cinematic/` (git-ignored).
