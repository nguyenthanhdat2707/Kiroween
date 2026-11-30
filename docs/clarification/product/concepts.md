# Vocal Joystick Web — Three Product Concepts

**Context:** Kiroween 2026 (Resurrection); deadline 2026-12-05 05:00 ICT (≈3 implementation days + 1 video/submission day). One developer + coding agents; owner simulates hands-free use (**DOC**: `COMMON.md`).
**Shared Resurrection core:** All three revive UW *Vocal Joystick* (Bilmes et al., 2005–2011; C++/Windows XP engine, no maintained public release — **DOC**: `cards.md` S3B-1) locally in a static browser app (`AudioWorklet` 16 kHz, MFCC `c1..c12`, pooled diagonal Gaussian, ≤24 s calibration, zero network audio).

---

## Concept 1 — VoiceDraw & Fitts Lab (Spec Baseline: Creative Canvas + Benchmark)

### 1. Vision and value
Gives a person unable to use hands or head tracking a zero-install browser studio to draw continuously by voice (reviving Harada et al. *VoiceDraw*, ASSETS 2007) and measure pointing throughput via ISO 9241-9 Fitts' law (Harada et al., CHI 2009). **Demonstrated value:** browser MFCC classification achieves 93.6% voiced-frame accuracy at ~43 ms p95 latency on fake-mic Hillenbrand recordings (**MEASURED**: `spikes/vj/REPORT.md` §3.2–3.3), and the 2007–2009 papers established loudness-to-speed drawing and 1.17–1.64 bits/s throughput (**DOC**: `product.md`, `cards.md` S3B-1). **Hoped-for value:** owner's real laptop mic achieves ≥85% accuracy and ≥0.8 bits/s, convincing judges it is assistive tech rather than a novelty (**HYPOTHESIS**; `REPORT.md` §4–5).

### 2. Target users and 3 use cases
**Target users:** People with upper-limb impairments for whom head tracking fails (neck/facial paralysis, supine posture, poor lighting), plus HCI evaluators. Research found **no first-person accounts** requesting a vowel joystick; need is inferred from discrete-sound communities like Parrot.PY (**DOC**: `cards.md` S3B-1).
1. **Freehand illustration:** Drawing multi-stroke art (demo: Halloween jack-o'-lantern) via `Draw/Move` toggles and loudness-controlled speed (**DOC**: `cards.md` S3B-1, n=1 artist study).
2. **Self-benchmarking:** Running 12-trial 2D Fitts blocks to track bits/s across practice (**HYPOTHESIS**; **DOC**: CHI 2009 protocol).
3. **Teaching demo:** Contrasting 2005 continuous vowel steering against modern speech recognition (**HYPOTHESIS**).

### 3. User journey (hands-free after mic start)
1. **Start:** Read "not a medical device" + Resurrection banner on *Calibrate & Check*; make one pointer/switch gesture on **Start Mic**.
2. **Auto-calibration (≤20–24 s):** Records 2 s silence, then auto-steps 4 self-chosen steady sounds (defaults `ee/ah/oo/er`; 20 voiced frames or 2.5 s cap + 2 s rest, no Next button). Auto-retries once if <20 voiced frames, else stops with text reason and saves nothing.
3. **Separability check:** Shows closest pair distance; user dwells on **Re-record** or **Continue anyway** (sets visible low-separability flag).
4. **Draw:** Dwell (`600 ms` on ≥70 px target) on **Next Screen → Voice Studio**. Steer in `Move`, dwell **Draw/Move** to arm pen, voice sounds to draw (silence lifts pen, loudness sets speed), dwell **Freeze** (3 s pause), **Undo**/**Clear**, **Export PNG**.
5. **Benchmark & Stop:** Dwell **Next Screen → Fitts Benchmark**, hit 12 dwell targets, read bits/s beside CHI 2009 cohorts, dwell **Stop Mic**.
*Error recovery:* Audio stall (>500 ms) zeroes velocity with text alert; bad stroke undone via dwell **Undo**; low-confidence noise blocked by motion gate.

### 4. Interaction mechanics
- **4 Sound Classes (`argmax` cardinal):** Maps 1-to-1 to `{up, down, left, right}` (reassignable).
- **Silence (`Energy ≤ Release_Level`):** Two-level hysteresis voice gate closes; velocity = `(0,0)`; pen lifts in `Draw`.
- **Loudness (`Energy > Entry_Level`):** Raw RMS dB above `Release_Level` scales speed linearly to `Max_Speed` over `Speed_Range` (initial 6 dB).
- **Low Confidence (`< Confidence_Threshold`):** Motion gate closes; cursor holds still.
- **Controls:** `600 ms` dwell on ≥70 px targets (`Draw/Move`, `Freeze`, `Undo`, `Clear`, `Export`, `Recalibrate`, `Next Screen`, `Stop Mic`). No 5th click sound or speaker earcons (AEC off).
- **Feedback:** Cursor-adjacent readout + HUD (class, confidence %, text gate states, radial dwell ring, 4-way compass).

### 5. Wireframe (3 screens)
```text
+----------------------------------------------------------------------+
| VOCAL JOYSTICK WEB | UW VJ (2005-2011) Revival | Not medical         |
| [Mic:LIVE]  [Calibrate & Check]  [NextScreen(70px)]  [StopMic(70px)] |
+----------------------------------------------------------------------+
| 1.Silence[OK] 2."ee"↑[OK] 3."ah"↓[████████░░ 16/20] 4."oo"←         |
| Closest pair: "ah"<->"er" = 1.42  [Re-record "er"]                   |
| Pad: ↑ee ←oo (+) er→ ↓ah | Class:ah | Conf:91% | Gate:OPEN           |
+----------------------------------------------------------------------+

+----------------------------------------------------------------------+
| VOICE STUDIO (Move/Draw) [Pen:DRAW|Gate:OPEN]        [StopMic(70px)] |
+------------------------------------+---------------------------------+
|         ( ) <- cursor+compass      | [Draw/Move]    (radial ring)    |
|        /   \                       | [Freeze(3s)]   [Undo]           |
|       | o o | (VoiceDraw Canvas)   | [Clear]        [ExportPNG]      |
|        \___/                       | [Recalibrate]  [NextScreen]     |
|                                    | Class:ee | Conf:94% | +4.1dB    |
+------------------------------------+---------------------------------+

+----------------------------------------------------------------------+
| FITTS BENCHMARK Trial 4/12 [NextScreen(70px)]        [StopMic(70px)] |
+----------------------------------------------------------------------+
|                  (TARGET 70-110px) <-- dwell 600ms                   |
|       (+) cursor                                                     |
+----------------------------------------------------------------------+
| 0.94 bits/s (incl.600ms dwell) | Err:8% | Ref CHI'09 (n=9,10s):      |
| 1.64 NMI / 1.17 MI / 3.9-6.2 mouse. Not clinical; non-comparable.    |
+----------------------------------------------------------------------+
```

### 6. Strengths, weaknesses, limits
- **Strengths:** Purest UW Resurrection; matches `.kiro/specs/vocal-joystick/`; objective ISO Fitts proof; zero dependencies.
- **Weaknesses:** Narrow daily utility; non-disabled judges may view VoiceDraw as a gimmick (`REPORT.md` §5, `cards.md` S3B-1).
- **Browser limits:** No OS-level cursor or cross-app control; mic requires one initial pointer gesture; AEC/NS off means room noise directly hits accuracy.

### 7. Technical feasibility
Backed by spike (`vj-core.js` → `packages/vj-dsp`): 93.6% accuracy, ~43 ms p95 latency (**MEASURED**: `REPORT.md` §3.2–3.3). **Open risks:** owner laptop mic untested (**UNKNOWN**); `/ɝ/` hard for non-US speakers (mitigated by free sound choice); babble 0 dB drops worst speaker to 41.2% (**MEASURED**); 3 open `review1.json` blocks (`De` formula mismatch, Task 1 paired tests, Task 13 fixture gating) to resolve before build.

### 8. MVP for this deadline (3 impl days + 1 video day)
- **P0 (Days 1–3):** Fix 3 `review1.json` blocks + owner WAVs + tuning (0.5d); `vj-dsp` + MFCC parity + Fitts scorer (1.0d); `AudioWorklet` + calibration + Voice Studio (`Draw/Move`, `Freeze`, `Undo`, `Clear`, `Export`, ≥70px dwell) + AA theme (1.0d); Fitts UI + Playwright gates (0.5d).
- **P1:** Pumpkin trace stencil, reduced-motion, dwell rename controls.
- **Out:** OS cursor, EdgeWrite, 5th click sound, backend/accounts.
- **3-minute video:** UW 2005–2009 context → 20s calibration → pumpkin drawing + PNG export → 12-trial Fitts vs CHI 2009 → Kiro gates.

### 9. Judge-lens estimate (prediction, not score)
| Criterion | Est. | One-line reason |
|---|---|---|
| Potential Impact | 5/10 | Real niche fit, but drawing + Fitts lacks everyday utility and first-person user quotes. |
| Tech Implementation | 8/10 | Clean browser DSP with numerical parity, Node accuracy gates, and auditable Kiro chain. |
| Design | 7/10 | Clear 3-screen flow, dwell rings, AA Halloween palette; HUD density needs care. |
| Innovation | 7/10 | Faithful browser resurrection of dead 2005–2011 UW tech; standard Gaussian DSP. |
| Presentation | 8/10 | Voice-drawn pumpkin + live Fitts throughput creates an instant visual hook. |

---

## Concept 2 — VocalDeck (Hands-Free Local Document, Schematic & Media Workbench)

### 1. Vision and value
Turns continuous voice steering into a **browser-sandboxed spatial workbench** to pan, two-gear zoom, scrub, and pin local SVGs, schematics, high-res images, or media timelines without touching a mouse or cloud AI. **Demonstrated value:** local MFCC classification runs at ~43 ms p95 (**MEASURED**: `REPORT.md` §3.3), and native Web APIs (`FileReader`, CSS/Canvas transforms, `<video>`) need zero OS cursor access (**DOC**: standard Web Platform). **Hoped-for value:** continuous spatial browsing solves an everyday task where dictation fails and bypasses the browser's no-OS-cursor limit (**HYPOTHESIS**).

### 2. Target users and 3 use cases
**Target users:** (a) Motor-impaired users unable to use head tracking who inspect dense visual documents online (**HYPOTHESIS**; no first-person accounts found — **DOC**: `cards.md` S3B-1); (b) Situational hands-busy users (musicians, electronics makers, lab/kitchen workers) reading visuals while hands hold tools/instruments (**HYPOTHESIS**).
1. **Schematic / Mermaid inspection:** Panning a dense wiring/architecture SVG, using loud/quiet speed control to zoom into labels, dropping numbered callout pins (**HYPOTHESIS**).
2. **Hands-free sheet music / manual reading:** Smooth 2D panning across multi-column scores or recipes without pausing work (**HYPOTHESIS**).
3. **Local video/tutorial scrubbing:** Voice X-axis seeks forward/backward; loudness controls scrub rate; dwell drops timestamp bookmarks (**HYPOTHESIS**).

### 3. User journey (hands-free after mic start)
1. **Setup:** Pick built-in sample (*Haunted Manor Wiring SVG*) or load local SVG/PNG/MP4 via one click; click **Start Mic**.
2. **Fast Calibration (≤20 s):** Auto-stepping 4-sound calibration + silence floor + separability warning; skips if local profile exists.
3. **Pan & Inspect:** In **Pan Mode**, voice moves the document under a fixed center reticle (zero edge-clamping frustration).
4. **Zoom & Annotate:** Dwell (`600 ms`) on **Zoom+/−** or **Fine Gear** (halves speed), then dwell **Drop Pin** to place a callout or **Export PNG** to save annotated snapshot.
5. **Review & Stop:** Dwell **Review Pins** to jump between saved pins or download summary; dwell **Stop Mic**.
*Error recovery:* Overshoot corrected by opposite sound; bad pin removed via dwell **Undo Pin**; stall/low-confidence freezes viewport instantly so reading never drifts.

### 4. Interaction mechanics
- **4 Sound Classes (`argmax` cardinal):** Pan viewport Up/Down/Left/Right (or Scrub timeline Left/Right in Media mode).
- **Silence:** Stops pan instantly; hovering a ≥70 px dock button completes dwell without cursor drift (cleaner than freehand dwell).
- **Loudness (Two-Zone Speed Curve):** Quiet (`0..3 dB` above release) gives **Precision Crawl** (`60–150 px/s`) for pin placement; loud (`3..8 dB`) gives **Fast Pan** (`480 px/s`).
- **Controls:** Right-edge ≥70 px dwell dock (`Cursor/Pan`, `Zoom+`, `Zoom-`, `FineGear`, `DropPin`, `UndoPin`, `Export`, `Recalibrate`, `StopMic`).
- **Feedback:** Fixed center reticle, corner mini-map, zoom %, active class/confidence pill, crawl/pan indicator, radial dwell ring.

### 5. Wireframe (3 screens)
```text
+----------------------------------------------------------------------+
| VOCALDECK | Local Hands-Free Spatial Reader (UW VJ 2005) | Offline   |
| [Mic:LIVE]  Artifact: haunted-wiring.svg (local)     [StopMic(70px)] |
+-----------------------------------+----------------------------------+
| 1.Silence[OK] 2.ee[OK] 3.ah[OK]   | Closest: "oo"<->"er" 1.85 (OK)   |
| Speed: Quiet=Crawl  Loud=FastPan  | [Test Pan Box]   [Recalibrate]   |
| [EnterWorkbench(70px)]            |                                  |
+-----------------------------------+----------------------------------+

+----------------------------------------------------------------------+
| WORKBENCH  Zoom:180% | Mode:PAN | Gear:NORMAL        [StopMic(70px)] |
+----------------------------------------------------+-----------------+
| +-------+                                          | [Cursor/Pan]    |
| |MiniMap|     ====[Transformer B2]====             | [Zoom+] [Zoom-] |
| |  [+]  |           |          |                   | [FineGear]      |
| +-------+       (Pin #1)    [Fuse]                 | [DropPin]       |
|                     (+) <- center reticle          | [UndoPin]       |
|                 [Relay K4]                         | [ExportPNG]     |
+----------------------------------------------------+-----------------+
| Class:oo(Left) | Conf:89% | Gate:OPEN | Speed:140px/s (Crawl)        |
+----------------------------------------------------------------------+

+----------------------------------------------------------------------+
| PIN REVIEW  Pins:3 | [BackToDeck(70px)]              [StopMic(70px)] |
+----------------------------------------------------------------------+
| Annotated Preview:                | Jump Targets (70px dwell):       |
| +-------------------------------+ | [Pin #1: Transformer B2 (x,y)]   |
| | Schematic + Pins #1, #2, #3   | | [Pin #2: Relay K4 (x,y)]         |
| +-------------------------------+ | [Pin #3: Ground Bus (x,y)]       |
| [DownloadAnnotatedPNG(70px)]      | Mean reach time: 2.8 s/pin       |
+----------------------------------------------------------------------+
```

### 6. Strengths, weaknesses, limits
- **Strengths:** Solves a real spatial browsing job where dictation fails; runs 100% inside browser sandbox with zero OS-cursor privilege; camera-pan + silence makes dwell effortless.
- **Weaknesses:** Weaker link to *VoiceDraw* 2007; arbitrary PDFs require either adding `pdfjs-dist` (~500 KB+, breaking zero-dep preference) or sticking to SVG/PNG/HTML artifacts.
- **Browser limits:** Cannot scroll/control external desktop apps or third-party browser tabs; only files loaded inside VocalDeck.

### 7. Technical feasibility
Identical `vj-dsp` pipeline (93.6% accuracy, ~43 ms p95 — **MEASURED**: `REPORT.md` §3.2–3.3). Pan/zoom uses native CSS/Canvas 2D transforms, simpler than stroke-undo geometry. **Open risks:** untested laptop mic + babble 0 dB (**UNKNOWN** / **MEASURED**); two-zone Crawl/Pan curve needs tuning on real owner takes so quiet crawl doesn't drop below `Release_Level` (**HYPOTHESIS**).

### 8. MVP for this deadline (3 impl days + 1 video day)
- **P0 (Days 1–3):** `vj-dsp` + owner WAVs + tuning (1.0d); `AudioWorklet` + calibration (0.75d); SVG/PNG Pan-Zoom Workbench (`FineGear`, `DropPin`, `UndoPin`, `ExportPNG`, ≥70px dock) + Haunted Schematic + AA theme (1.0d); Playwright gates (0.25d).
- **P1:** Local video scrubbing; pin reach-time summary; drag-drop loader.
- **Out:** `pdfjs-dist` dependency, cloud sync, OS cursor.
- **3-minute video:** Problem ("dictation can't pan schematics") → 20s calibration → inspecting Haunted Wiring SVG, loudness crawl/zoom, dropping 3 pins, exporting PNG → Kiro evidence.

### 9. Judge-lens estimate (prediction, not score)
| Criterion | Est. | One-line reason |
|---|---|---|
| Potential Impact | 7/10 | Solves a concrete spatial reading job inside browser limits without needing OS cursor. |
| Tech Implementation | 7/10 | Proven DSP + Kiro gates, but swaps standardized Fitts proof for custom pin metrics. |
| Design | 8/10 | Reticle-pan + silent dwell avoids drift and gives vocal loudness a clear two-gear role. |
| Innovation | 7/10 | Practical reframing of dead 2005 research into a local spatial document workbench. |
| Presentation | 7/10 | Believable real-world utility, though less visually iconic than live voice painting. |

---

## Concept 3 — VocalHaunt (Continuous Vowel-Glide Analog Stick & Voice Theremin)

### 1. Vision and value
Revives Bilmes et al.'s original *continuous vowel-space* insight—blending Gaussian posteriors for **360° smooth steering** instead of 4 rigid cardinal snaps—delivered as an adaptive voice-arcade challenge (*Haunted Escape*) plus an optional Web Audio *Voice Theremin* (headphones required). **Demonstrated value:** `classify()` already outputs calibrated posteriors at ~43 ms p95 (**MEASURED**: `REPORT.md` §3.3; `design.md`), and **Parrot.PY** (166★, active Nov 2026 — **DOC**: `cards.md` S3B-1) shows disabled gamers use non-speech audio triggers yet lack continuous analog steering. **Hoped-for value:** human voices can control blended 360° vectors reliably on a laptop mic, turning slow 1.17 bits/s WIMP speed into expressive analog play (**HYPOTHESIS**).

### 2. Target users and 3 use cases
**Target users:** (a) Adaptive/disabled gamers using discrete sound tools (Parrot.PY) who lack smooth 2D analog stick movement without head tracking (**HYPOTHESIS**; indirect evidence from Parrot.PY — **DOC**: `cards.md` S3B-1); (b) Audio-visual performers/STEM learners exploring formant space (**HYPOTHESIS**). *No first-person vowel-joystick accounts found (**DOC**: `cards.md` S3B-1).*
1. **360° analog game steering:** Threading diagonal maze corridors by gliding vowels (`ee→er`), impossible with 4-way discrete commands (**HYPOTHESIS**).
2. **Vocal steadiness practice:** Gamified corridor control and loudness throttling with wall-hit and smoothness telemetry (**HYPOTHESIS**).
3. **Headphone Voice Theremin:** Sweeping pitch (X) and filter timbre (Y) via native Web Audio oscillators + particle trail (**HYPOTHESIS**).

### 3. User journey (hands-free after mic start)
1. **Landing & Audio Warning:** Pick **Arcade** (silent visuals, safe on speakers) or **Theremin** (explicit warning: *"Headphones required — AEC disabled"*); click **Start Mic**.
2. **Calibration + Glide Check (≤22 s):** Auto-stepping 4-sound calibration + 5 s **360° Compass Check** where gliding between two sounds swings a vector needle diagonally.
3. **Play *Haunted Escape*:** Steer lantern sprite around patrolling ghosts using vowel glides, drop volume to crawl through tight doorways, go silent at safe alcoves to rest.
4. **Dwell Controls:** Reaching exit or pausing opens ≥90 px dwell tiles (**NextLevel**, **Theremin**, **Snap/Blend Toggle**, **Recalibrate**, **StopMic**).
5. **Summary:** Shows run time, wall-bumps, diagonal-glide %, and mean confidence.
*Error recovery:* Ghost contact respawns at last safe alcove (hands-free); fatigue mitigated by silent-brake alcoves; jitter damped by confidence gate.

### 4. Interaction mechanics
- **4 Sound Classes (Posterior-Blended 360°):** Posteriors `p = [p_U, p_D, p_L, p_R]` drive `vx = p_R - p_L`, `vy = p_D - p_U` normalized × speed. Pure vowels move cardinally; vowel glides steer diagonally! (Toggleable **Cardinal Snap** fallback.)
- **Silence:** Instant air-brake (`velocity = 0`). Safe alcoves reward resting.
- **Loudness:** Smooth throttle (`Crawl` → `Lantern Dash`).
- **Controls:** ≥90 px dwell tiles on pause/end screens (`NextLevel`, `Theremin`, `ToggleBlend`, `Recalibrate`, `StopMic`).
- **Feedback:** 360° vector arrow around sprite, vowel-colored particle trail, confidence halo, plus Web Audio synth in headphone-only Theremin mode.

### 5. Wireframe (3 screens)
```text
+----------------------------------------------------------------------+
| VOCALHAUNT | Revives UW VJ (2005-2011) | Local Browser DSP           |
| [Mic:LIVE]  [Calibrate & Glide Check]   [StartArcade] [StopMic(90px)]|
+----------------------------------------------------------------------+
| 1.Silence[OK] 2.ee[OK] 3.ah[OK] 4.oo[OK] 5.er[OK]                    |
| 360° Glide Compass:     (ee)         Gliding ee->er:                 |
|                       \  |  /        Vec:(+0.68,-0.73) Conf:88%      |
|                   (oo)--(*)--(er)    [Toggle:BLEND/CARDINAL]         |
|                       /  |  \        *Headphones req for Theremin*   |
|                          (ah)                                        |
+----------------------------------------------------------------------+

+----------------------------------------------------------------------+
| HAUNTED ESCAPE Lvl 1/3   Time:18.4s | Ghosts:2     [PauseDwell(90px)]|
+----------------------------------------------------------------------+
| #################################################################### |
| # (Start)        #     *Relic*        #          (Ghost ~)         # |
| #    \ glide     #        \           #               |            # |
| #     (*)-->     #         \          #######         v     [EXIT] # |
| #  (ee+er mix)   #                    [SafeAlcove]                 # |
| #################################################################### |
| Mode:BLEND360 | Gate:OPEN | Mix:55% ee / 45% er | +3.8dB             |
+----------------------------------------------------------------------+

+----------------------------------------------------------------------+
| VOICE THEREMIN (Headphones Only!)     [BackToArcade]  [StopMic(90px)]|
+----------------------------------------------------------------------+
| X=Pitch(220-880Hz) | Y=FilterCutoff   [MuteAudio] [ClearTrail]       |
|       ~~~  *   *   (( * ))  <- voice particle trail                  |
| VowelMix: 62% oo / 38% ah | 342 Hz | Cutoff:1.4kHz | Gate:OPEN       |
+----------------------------------------------------------------------+
```

### 6. Strengths, weaknesses, limits
- **Strengths:** Uses existing softmax posteriors for true 360° continuous vowel gliding (closer to Bilmes 2005); fills Parrot.PY's discrete-only gap; zero-dep Web Audio synth; high demo excitement.
- **Weaknesses:** **Acoustic feedback trap:** with `echoCancellation: false` (`tech.md`), speaker output from Theremin leaks into mic and breaks classification unless muted or on headphones; risks looking "just a game" without a pointing benchmark; intermediate vowel glides may drift if classes overlap (**HYPOTHESIS**).
- **Browser limits:** Cannot emit OS-level virtual Gamepad/HID events to native desktop games.

### 7. Technical feasibility
Same `vj-dsp` core (`REPORT.md` §3.2–3.3); posterior vector blending adds negligible math (<0.01 ms/frame, **HYPOTHESIS**). **Open risks:** (1) **Blended vowel gliding is untested**—spike measured discrete 4-class `argmax` only (**UNKNOWN**); (2) untested laptop mic + babble noise (**UNKNOWN** / **MEASURED**); (3) speaker-to-mic loop if user ignores headphone warning.

### 8. MVP for this deadline (3 impl days + 1 video day)
- **P0 (Days 1–3):** `vj-dsp` + owner verification + 360° blend helper (1.0d); `AudioWorklet` + calibration + Glide Check (0.75d); 3 Haunted Escape levels with safe alcoves, dwell pause, AA Halloween art (1.0d); Playwright gates (0.25d).
- **P1:** Headphone-gated Web Audio Theremin; Cardinal/Blend toggle; precision room.
- **Out:** OS virtual gamepad driver, multiplayer, level editor.
- **3-minute video:** Discrete triggers (Parrot.PY) vs UW continuous vowel space → 20s calibration → diagonal `"ee-er"` steering past ghosts → brief headphone Theremin → Kiro evidence.

### 9. Judge-lens estimate (prediction, not score)
| Criterion | Est. | One-line reason |
|---|---|---|
| Potential Impact | 6/10 | Targets Parrot.PY's missing continuous analog stick, though confined to an in-browser game. |
| Tech Implementation | 7/10 | Clever posterior-blending reuse, but lacks standardized Fitts throughput comparison. |
| Design | 8/10 | Responsive analog loop and safe-alcove brakes match vocal endurance limits well. |
| Innovation | 8/10 | Browser 360° vowel-glide blending revives the core spirit of UW's continuous vowel space. |
| Presentation | 9/10 | Dodging ghosts by gliding `"ee-er"` is immediately legible and memorable in <3 minutes. |

---

## Comparison Table

| Dimension | C1: VoiceDraw & Fitts Lab | C2: VocalDeck Workbench | C3: VocalHaunt (Glide + Theremin) |
|---|---|---|---|
| **Primary User** | Hands/head-impaired creator & evaluator | Hands-impaired / hands-busy doc reader | Adaptive voice gamers & audio learners |
| **Core Job** | Freehand drawing + ISO Fitts proof | Pan, 2-gear zoom, scrub & pin local SVG | 360° analog steering & audio synthesis |
| **Steering Law** | 4-way `argmax` cardinal | 4-way `argmax` + Crawl/Pan loudness | Posterior-blended 360° vowel glide |
| **Spec Reuse** | ~95% (matches spec; 3 blocks to fix) | ~65% (same `vj-dsp`; new UI) | ~60% (same `vj-dsp`; blend + game UI) |
| **Biggest Risk** | Looks like a narrow novelty toy | Arbitrary PDFs need dep; Crawl tuning | Blended gliding untested on humans; AEC loop |
| **3-Min Demo** | Pumpkin drawing + live Fitts bits/s | Inspecting & pinning haunted schematic | Gliding `"ee-er"` diagonally past ghosts |
| **Judge Est.** | **35/50** (5+8+7+7+8) | **36/50** (7+7+8+7+7) | **38/50** (6+7+8+8+9) |

---

## Recommendation: Merge C1 + C3 (With C2's Two-Gear Speed)

Do **not** discard C1's pipeline for a full C2 or C3 rewrite with 3 implementation days left—doing so risks missing the deadline (**DOC**: `COMMON.md`). Yet pure C1 risks the **35/50** "novelty/toy" perception (`REPORT.md` §5, `cards.md` S3B-1).

**Recommended merge (`VoiceDraw Studio` + `360° Vowel-Glide` + `Haunted Trace & Fitts Lab`):**
1. **Keep C1's 3-screen backbone and Fitts Benchmark as P0:** Preserves `.kiro/specs/vocal-joystick/` contracts, deterministic Node gates, Kiro evidence chain (**8/10 Tech Implementation**), and **≥0.8 bits/s** comparison against Harada et al. CHI 2009.
2. **Add C3's posterior-blended 360° Glide as a `Cardinal / Glide` toggle in `Voice Studio`** (~2–3 h): `vx = p_R - p_L`, `vy = p_D - p_U` reuses `classify()` posteriors already in `design.md` with zero new dependencies, enabling smooth curved strokes and directly reviving Bilmes 2005's continuous vowel-space mechanic.
3. **Borrow C2's precision crawl feel** (soft voice = fine curve drawing, loud voice = fast travel) and turn the P1 pumpkin stencil into a **"Haunted Trace Challenge"** alongside freehand drawing. Keep PDF viewing and speaker Theremin **out of P0** so Day-1 mic verification and the 3 `review1.json` fixes land on time.

---

## Questions the Owner Must Answer to Choose

1. **Primary framing:** Assistive creative + benchmark tool (C1 / merge), spatial document workbench (C2), or adaptive voice-gaming controller (C3)?
2. **Steering feel:** After testing your laptop mic in `live-test.html`, prefer crisp 4-way locks (`Cardinal`), blended diagonals (`360° Glide`), or a toggle?
3. **Demo & scope:** For the <3-minute video, showcase (a) pumpkin drawing + Fitts bits/s, (b) schematic panning/pinning, or (c) Haunted Maze dodging—and if picking C2/C3, drop Fitts?
