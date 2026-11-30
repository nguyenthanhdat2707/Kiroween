# Vocal Joystick Web — Devpost Submission Draft

> **Draft status (2026-11-30):** Evidence-backed draft based on research spikes, owner live bench experiments (`H1`, `H2`, `H4`), and the multimodal v1 design (`final-design.md`, `ARCHITECTURE-v2.md`). Production app source (`packages/*/src/`, `apps/web/src/`) is not implemented yet; every unmeasured product metric is marked `TODO`. Every number below cites its repository source.

---

## Title Options

1. **Vocal Joystick Web** *(direct revival of the 2005–2011 UW engine, clean and unmistakable for Resurrection)*
2. **Vocal Joystick Web: Hands-Free Multimodal Drawing** *(makes the multimodal pivot and output clear at a glance)*
3. **Resurrecting Vocal Joystick: Head & Voice Canvas** *(foregrounds the Kiroween Resurrection hook and the head+voice fusion)*

## Tagline

> **Reviving UW's 2005–2011 Vocal Joystick in the browser — head steers, a short `ah` fused with jaw motion confirms, `ee` clutches, `oo` undoes, 100% on-device.**

*(Category: **Resurrection** · Non-clinical disclaimer: Not a medical device; makes no clinical or efficacy claims, `.kiro/steering/product.md`, `.kiro/specs/vocal-joystick/requirements.md` R12.8.)*

---

## Inspiration

Between 2005 and 2011, researchers at the University of Washington built **Vocal Joystick** (Bilmes et al., 2005 [citation in `docs/interaction-research/BAO-CAO.md`]; Harada et al., CHI 2009) and **VoiceDraw** (Harada et al., ASSETS 2007 [`docs/interaction-research/BAO-CAO.md`]) — an accessibility engine that turned continuous non-speech vocalizations into cursor control and freehand drawing. It was written as a native C++ engine tied to Windows XP and has no maintained release today (`.kiro/steering/product.md`).

We initially set out to do a faithful browser port: four sustained vowels (`ee`, `ah`, `oo`, `er`) steering a cursor and drawing on an HTML5 canvas. Our early DSP spike looked promising on paper:
- **98.6% frame accuracy** offline across **93 speakers** (~5,400 test frames) on vowel set `{i, ɑ, u, ɝ}` from the Hillenbrand 1995 dataset (`kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md` §3.1).
- **93.6% frame accuracy** across **8 speakers** (1,913 frames) and **~43 ms p95** browser pipeline latency (25 ms framing + 16 ms worklet queue p95 + 2 ms JS processing p95) in headless Chromium with fake-mic WAV replay (`spikes/vj/REPORT.md` §3.2–3.3).

Then we tested it on our own voice with a real laptop microphone — and ran head-first into why sustained-vowel interfaces struggled outside the lab:
1. **Vocal fatigue in ~5 minutes:** In live test `H1 v2` (`docs/experiments/h1/h1-quiet-2026-11-30T02-31-01-897Z.json`, `docs/BUILD-ROOM.md`), when the user actually held a vowel, frame accuracy was **99.3%** (1,121 voiced frames, 8 confusions total), **but** 74.7% of scored frames (`3,311 / 4,432`) were gated out because holding a steady vowel for 4 seconds was exhausting ("test này hơi cực"), and the owner reported a hoarse throat after ~5 minutes (`kiroween-research/runs/2026-11-30-handsfree-direction/synthesis/report.md`).
2. **Dwell selection failed (Midas touch + overshoot):** In live test `H2` (`docs/experiments/h2h3/h2h3-log-live-2026-11-30T02-32-57-761Z.json`, `docs/BUILD-ROOM.md`), silence-gated dwell (0.6 s) produced only **3 intended** selections against **10 accidental** selections across 11 trials — pausing to breathe or think selected neighbouring buttons.

Instead of forcing users to hum continuously to steer, we resurrected Vocal Joystick's core insight — **fast, speaker-calibrated, non-lexical vocal tokens** — and fused it with **lightweight head-pose pointing** and **mouth-opening verification**, creating a zero-install, zero-egress web app where neither voice nor neck does all the work alone.

---

## What It Does

Vocal Joystick Web lets a user draw a card (lines, circles, colours, stroke widths, undo/redo, PNG export) completely hands-free in a static browser tab (`kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md`, `kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md`):

- **Head steers (One Euro + Leash):** Self-hosted MediaPipe Face Landmarker (`@mediapipe/tasks-vision@1.2.3`) maps calibrated head yaw/pitch to cursor coordinates, smoothed by a One Euro filter (`0.5 Hz` min-cutoff, `0.05` beta) and a `4 CSS px` dead-band leash so rest jitter never drags a point (`docs/experiments/h4/PROMPT-v2.md`, `docs/experiments/h4/README.md`).
- **Short `ah` confirms — fused with jaw motion:** A brief self-taught `ah` (120–400 ms) acts as the single "do it here" verb (place point A, confirm point B, or activate a toolbar/menu button). Fusion checks that `jawOpen` rises ≥25% of the user's calibrated amplitude within `[onset − 200 ms, onset + 200 ms]` and latches the cursor at `onset − 100 ms` so speaking never pulls the click off-target (`final-design.md` §2, `.kiro/specs/vocal-joystick/requirements.md` R14).
- **`ee` locks and releases (Clutch):** Looking at the screen edges or corners can strain the neck. Saying `ee` freezes the cursor at its latched point (**Held** state) while keeping any active preview intact; the user looks back comfortably, says `ee` (or `oo`), holds still briefly (**Reanchor**), and resumes steering from the exact held pixel with zero jump (`cd/findings.md`, `docs/experiments/h4/README.md`).
- **`oo` cancels or undoes:** Context-aware layered cancel — closes an open Menu/History overlay first, or discards an in-progress preview, or pops the last completed shape onto a two-stack Undo/Redo history (`cd/findings.md`).
- **Voice-Rest silent mode:** When the user's voice needs a break, a single toggle switches confirmation from `ah` to a silent mouth open-and-close gesture (250–600 ms open, 100 ms close), using the microphone strictly as a local speech veto so talking does not trigger clicks (`final-design.md` §2, R10).
- **Rain-proof layered audio gate:** Combines raw-PCM adaptive noise floor tracking, 40 ms YIN pitch voicing (`≥ 0.82` open / `≥ 0.72` hold), voiced-run burst segmentation, room-relative spectral flatness (SFM) veto, and Mahalanobis `d²` rejection so rain, fans, keyboard clicks, and ambient speech stay inert (`docs/experiments/h4/PROMPT-v2.md`, `cd/findings.md`).
- **100% on-device privacy:** Static client-side files only. Audio, MFCCs, video frames, and facial landmarks stay in transient browser memory; only the calibrated parameter profile and UI settings are saved in `localStorage`. We even patched out MediaPipe's built-in telemetry logger (`odml.pa.googleapis.com`, upstream `mediapipe#6407`) and enforce a strict `connect-src 'self' blob:` CSP (`docs/experiments/h4/vendor/mediapipe/PROVENANCE.md`, `ARCHITECTURE-v2.md` §7).

---

## How We Built It

- **Pure TypeScript DSP & Vision Architecture (`ARCHITECTURE-v2.md`):**
  - `@vj/contracts` (type-only shared envelopes and branded monotonic timestamps `MonoMs`), `@vj/dsp` (pure TS: 25 ms Hamming / 10 ms hop framing at 16 kHz, 0.97 pre-emphasis, 512-pt FFT, 26 mel filters, MFCC `c1..c12` with `c0` dropped, diagonal Gaussian classifier, raw-PCM RMS, 40 ms YIN, SFM, burst detector), `@vj/vision` (pose matrix → yaw/pitch, One Euro filter, leash, work-zone checks), and `@vj/fusion` (causal cursor latch, mouth classifier/gate, Voice-Rest jaw detector, two-stack history).
  - `apps/web` thin adapters: capture-only `AudioWorklet` (`echoCancellation/noiseSuppression/autoGainControl: false` at 16 kHz) and self-hosted `FaceLandmarker` running in `VIDEO` mode (`640×480 @ 30 fps`, dropping stale frames so newest frame wins).
- **Accessible Light/Dark UI (`Lantern` & `v3b`):** Excalidraw-style full-viewport canvas with floating toolbar (`≥ 70 px` targets, WCAG AA contrast checked by formula, non-colour text status for every gate/phase/rejection reason, inline SVG icons, system fonts — zero external CDNs).
- **Re-implemented, Credited Algorithms (`R6.7`, `docs/experiments/h4/README.md`):** Zero copied third-party files for DSP/interaction logic; ideas from **Tokk** (MIT: YIN voicing, adaptive noise floor, `p95 × 1.5` `d²` rejection), **Meyda** (MIT: spectral flatness), **Tracky Mouse** (MIT: angle range, leash, mouth geometry, no-jump resume), **Project Gameface** (Apache-2.0: no-jump resume), **Excalidraw** (MIT: two-stack history), and **One Euro** (Casiez et al., CHI 2012, BSD reference) are re-implemented from scratch with credit comments.
- **Validation Bench Before Product Build (`docs/experiments/h4/`):** Before committing production modules, we built 4 iterations of a live browser test bench (`H4 v1–v4`) to tune constants against real microphone/webcam data on the target laptop.

---

## Challenges We Ran Into

Every challenge below was observed in live hardware runs recorded in `docs/BUILD-ROOM.md`:

1. **Sustained vowels hurt (`H1 v2`):** Voice-only steering required holding vowels for several seconds; the owner developed a hoarse throat in ~5 minutes and voiced only ~43% of trials 6–12 despite 99.3% frame accuracy on voiced frames (`h1-quiet-2026-11-30T02-31-01-897Z.json`, `handsfree-direction/synthesis/report.md`). *Fix:* replaced continuous vocal steering with head pointing and ~250 ms short vowel bursts, plus Voice-Rest silent mode.
2. **Dwell clicking caused Midas-touch errors (`H2`):** Silence-gated dwell (0.6 s) gave 3 intended vs 10 accidental clicks in 11 trials (`h2h3-log-live-2026-11-30T02-32-57-761Z.json`) because breathing or thinking over a button triggered it. *Fix:* replaced dwell with intentional `ah` + jaw-open confirmation (or deliberate open-close in Voice-Rest).
3. **Real rain broke naive energy gating (`H4` rain log):** During live testing in rain, the room floor sat at **−43.3 dBFS**; energy-only burst opening kept the gate open **54%–59.7%** of the time (37 forced closes; 66 `gate-stuck-close` events in one 483 KB log snapshot) and caused **0/5** calibration failures twice (`docs/BUILD-ROOM.md` line 116, `cd/findings.md` line 243). *Fix:* fixed pre-emphasis ordering (level on raw PCM before pre-emphasis), introduced voiced-run segmentation (2 strong YIN+energy hops to open, 6 unvoiced hops to close, no 1.5 s force-close), unified calibration and runtime through the same segmenter, and switched SFM veto from an absolute `0.5` cutoff to a **room-relative median margin** (`M ≥ B − 0.10`).
4. **Absolute head mapping was too sensitive & edge targets strained the neck (`H4 v1` & `v3`):** Initial `±15°` yaw / `+8°..−12°` pitch with `1 Hz` cutoff felt jittery and twitchy (`docs/experiments/h4/PROMPT-v2.md`); looking at right/bottom edges made reading the screen uncomfortable (`cd/findings.md`). *Fix:* widened range to `±22°` yaw / `+10°..−14°` pitch, lowered One Euro min-cutoff to `0.5 Hz` (`beta 0.05`), added a `4 px` leash, and added the `ee` cursor clutch (`Held` → `Reanchor` with zero jump).
5. **Silent telemetry in upstream vision SDK:** Inspecting `@mediapipe/tasks-vision@1.2.3` revealed a built-in logger posting to `odml.pa.googleapis.com/v1/log` (`mediapipe#6407`). *Fix:* vendored the package locally and patched out the logger (`VJ-PATCH` in `PROVENANCE.md`), backed by CSP and Playwright egress tests.
6. **Hardware/OS gotchas:** On first live test (`H1` 09:16), every frame read `−120 dBFS` because Linux PipeWire had the default mic muted (`BUILD-ROOM.md` line 80) — prompting an automatic mic-mute & noise-floor pre-check before calibration.

---

## Accomplishments That We're Proud Of

- **Evidence-driven pivot in under 48 hours:** Rather than shipping a fatiguing voice-only demo that looked good only on studio WAVs, we caught the throat-strain and dwell-overshoot failures early in `H1`/`H2`, ran structured multi-agent design rounds (`multimodal-vj`, `filter-tuning`, `clutch-undo`), and validated fixes on real hardware.
- **Zero-egress, self-hosted multimodal pipeline:** Full DSP + Face Landmarker + CSP + patched vendor runtime with **0 off-origin requests** verified in headless Chromium smoke runs on `H4 v1/v2/v4` (`docs/BUILD-ROOM.md` lines 95, 103, 121).
- **Synthetic YIN/noise robustness verification (`H4 v2`):** Synthetic gate check passed **0/40** false opens on white noise and rain-like impulses, and **40/40** opens on 90–220 Hz vowels at SNR ≥ 10 dB (`docs/BUILD-ROOM.md` line 103).
- **TODO (product build):**
  - `TODO:` Final `apps/web` Vitest + fast-check property suite count and `scripts/gate.sh` `READY` verdict paths.
  - `TODO:` Owner 30-minute acceptance results (`T1–T6`: camera/audio fps, 30-burst command accuracy `≥ 27/30`, target hit rate `≥ 11/12`, 60 s read-aloud spurious rate `≤ 1`, card time `≤ 90 s`, throat/neck/jaw rating `+60 min`).
  - `TODO:` Production bundle Playwright `egress.spec.ts` `0` off-origin requests + live Vercel deployment URL + exported Halloween card PNG in `docs/evidence/demo/`.

---

## What We Learned

- **Studio accuracy (`98.6%`) does not equal human usability:** Frame-level classification was never the bottleneck (`99.3%` voiced accuracy in `H1 v2`); *human vocal stamina* and *segmentation in real room noise* were.
- **Silence is ambiguous:** In `H2`, treating uncertain voiced frames as silence let dwell advance while the user was still trying to vocalize (`docs/experiments/h2h3/README.md` coordinator change 2); in `H4`, using energy without YIN caused rain to lock the gate open. Separating "noise floor", "voicing", and "intentional gesture" solved both.
- **Calibration must share the exact runtime path:** Teaching bursts in `H4 v3` bypassed the runtime segmenter/veto and passed `0/5` in rain; unifying teaching and inference under one segmenter eliminated the mismatch (`cd/findings.md`, `h4/README.md`).

---

## What's Next

- **Finish production TypeScript implementation & quality gates:** Complete tasks 1–14 in `.kiro/specs/vocal-joystick/tasks.md` with `scripts/gate.sh` `READY` verdicts and `Owner_Acceptance_Verdict = PASS`.
- **Deploy static build to Vercel (`infra/README.md`)** and optionally **AWS S3 + CloudFront** via Terraform (`infra/aws/`, deferred until after hackathon).
- **Future interaction modes (explicitly deferred from v1):** P1 `Robustness_Test` self-check screen (`R19`), voice-controlled `Freehand` strokes, Fitts throughput benchmark (`≥ 0.8 bits/s` stretch goal), and a hands-free Voice-Rest trigger for starting cursor clutch (`"Khóa ở điểm kế tiếp"`, noted in `cd/findings.md`).
