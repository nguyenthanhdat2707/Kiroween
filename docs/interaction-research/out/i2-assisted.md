# I2 — Assisted Drawing & Creative-Tool Design for Imprecise Input

**Channel & Constraints:** Static browser Canvas 2D app (`0` runtime deps, ~3 dev days left). Input: 4 calibrated steady sounds → 4 cardinal directions (`↑ ↓ ← →`; 93.6% frame acc fake-mic, ~43 ms p95 latency; loudness → speed; silence → stop; **no 5th click sound** in P0). UI uses **silence-gated dwell** (`0.6 s`) on ≤ 5 dock buttons at `1366×768` (`D-01`, `D-06`). Raw 4-direction drawing creates staircase lines, stray travel lines toward the dock (`judge.md`), and vocal fatigue (`chi-09.03.pdf` P03: 1–2 s max hums).

**Evidence tags:** `[VERIFIED]` primary source or verified repo synthesis (`w1/findings.md`); `[REPORTED]` grounded web search summary/snippet of primary paper/doc (raw PDF not read end-to-end); `[INFERENCE]` engineering/HCI reasoning; `[UNKNOWN]` missing data.

---

## 1. Survey of Assisted Drawing Mechanisms

### 1.1 Interactive Beautification, Constraints & Curve Construction

| Mechanism | Problem & How It Works | Evidence Quality | Pros & Cons | Effort Saved & Control | 4-Sound + Canvas 2D Fit & Cost |
|---|---|---|---|---|---|
| **Pegasus** (Igarashi et al. 1997) | **Problem:** Rough strokes miss alignments. **How:** Single-stroke solver infers geometric constraints (parallel, perpendicular, symmetry, congruence) and shows nearby snapped candidates. | `[REPORTED]` UIST '97 (`10.1145/263407.263525`): qualitative demos only (no n). CHI '98 informal eval: ~10 min learn time, faster than CAD. Complaints: candidate scanning breaks flow; sloppy strokes mis-infer. | **+** Precise geometry.<br>**-** Candidate popup requires extra targeting/dwell; solver complexity. | **Saved:** Eliminates alignment menus. **Control:** High if selectable; lost if forced to top-1. | **Poor-Med.** Selecting among 3–4 tiny candidates via 4-sound + 0.6 s dwell adds heavy overhead. **16–24 h.** |
| **Grid / Angle Snap & Guides** (Bier & Stone 1986) | **Problem:** Cardinal voice drifts off-axis and misses edge alignments. **How:** Gravity cursor snaps to grid points, 45°/90° slopes, or vertex alignment lines. | `[REPORTED]` SIGGRAPH '86 Snap-Dragging (`10.1145/15886.15912`); `[UNKNOWN]` user study metrics. Universal in CAD/Figma/Excalidraw. | **+** Predictable, zero-ambiguity.<br>**-** Mechanical look on organic art if non-toggleable. | **Saved:** Removes micro-adjustments to align/close gaps. **Control:** Kept when toggleable. | **High.** Pairs cleanly with 4 sounds + dynamic Canvas 2D guide lines. **2–4 h.** |
| **Rubber-Banding (Anchor → Stretch)** (Sutherland 1963) | **Problem:** Sustaining steady voice for lines/circles wobbles or breaks on breath. **How:** Drop anchor `P0`, steer freely (pauses allowed) with live line/arc/circle preview, commit `P1` on dwell. | `[VERIFIED]` Sketchpad 1963 MIT TR (`hdl.handle.net/1721.1/14979`). Motor-impaired trial `[UNKNOWN]`. | **+** Separates aiming from inking; yields smooth **diagonals & circles** from 4 cardinal sounds.<br>**-** 2 dwells per primitive; bad for scribbles. | **Saved:** Cuts continuous vocalization; rests are safe mid-line. **Control:** Kept 100%. | **Excellent.** Solves 4-sound diagonal limits without Glide. **3–5 h** (line/rect/circle). |
| **Polyline/Bézier Fitting & Smoothing** (Chaikin 1974; Schneider 1990; Perfect Freehand) | **Problem:** Cardinal steps + jitter create staircase lines. **How:** *Chaikin:* recursive corner-cut ($0.75P_i+0.25P_{i+1}$, $0.25P_i+0.75P_{i+1}$). *Schneider:* least-squares cubic Bézier fit within $\epsilon$. *Perfect Freehand:* velocity-width normal polygon fill. | `[REPORTED]` Standard graphics algorithms (`impa.br`, `unc.edu`, MIT `perfect-freehand` in Excalidraw); motor-impaired study `[UNKNOWN]`. | **+** Zero extra user steps; turns staircase voice paths into fluid curves.<br>**-** Over-smoothing rounds sharp corners unless angle-gated. | **Saved:** Zero manual smoothing. **Control:** Kept if corner angles (`>60°`) are preserved. | **Excellent.** Pure Canvas 2D, 0 deps. Chaikin/Catmull-Rom **1.5–3 h**; full Schneider **6–8 h**. |

### 1.2 Shape Recognition, Autocompletion & Templates

| Mechanism | Problem & How It Works | Evidence Quality | Pros & Cons | Effort Saved & Control | 4-Sound + Canvas 2D Fit & Cost |
|---|---|---|---|---|---|
| **$1 / $P / $Q Recognisers** (Wobbrock 2007; Vatavu 2012, 2018) | **Problem:** Slow to draw clean primitives by voice. **How:** Resample to $N$ points, normalize scale/rotation/centroid, match geometric templates ($1 unistroke; $P/$Q multistroke). | `[REPORTED]` $1 UIST'07 (`10.1145/1294211.1294238`): >97% (1 template), >99% (3+); $P ICMI'12 (`10.1145/2388676.2388732`): >99%; $Q MobileHCI'18 (`10.1145/3229434.3229465`): 142× faster. Tested on pen/touch, **not** voice `[UNKNOWN]`. | **+** ~100 LOC, 0 deps, <1 ms.<br>**-** Slow cardinal staircase skew may trigger false matches unless pre-smoothed. | **Saved:** Replaces shape tool switching. **Control:** Medium (risks unwanted snap without easy Undo). | **Good** when paired with Chaikin pre-smoothing + simple line/ellipse/rect fitters. **3–4 h.** |
| **Draw-and-Hold Ink Snap** (OneNote / Apple Notes) | **Problem:** Dock trips to switch Freehand ↔ Shape waste time/ink. **How:** Draw rough stroke, **hold silent/still ~1.0 s** at end → snaps to line, circle, ellipse, rect, or triangle. | `[REPORTED]` Shipped in OneNote (`support.microsoft.com`, 11 shapes + resize on hold) and Apple Notes (`support.apple.com`). Clinical study `[UNKNOWN]`. | **+** Zero extra dock buttons; exploits silence (voice's easiest state).<br>**-** Must separate breath pause (`0.5 s` D-08) from snap hold (`1.0 s`). | **Saved:** Saves 2 dock dwell trips per shape. **Control:** High if 1st Undo restores raw stroke. | **Outstanding `[INFERENCE]`.** Visual ring around pen tip signals hold-to-snap. **4–6 h.** |
| **ShadowDraw / AutoDraw / Sketch-RNN** (Lee 2011; Google 2017; Ha & Eck 2018) | **Problem:** Novice proportion/detail errors. **How:** *ShadowDraw:* edge-hash image retrieval shows tracing shadow. *AutoDraw:* CNN swaps doodle for clip-art. *Sketch-RNN:* Seq2Seq VAE (`z=128`) auto-completes strokes. | `[REPORTED]` ShadowDraw SIGGRAPH'11 (`10.1145/2010324.1964922`, `n=16` drawers + `n=8` raters): helped *average* (7) users, failed on *poor* (3) cold-start strokes & novel poses. Sketch-RNN (`arXiv:1704.03477`)/AutoDraw critiqued for drift, QuickDraw bias & lost authorship. | **+** Dramatic polish for icons.<br>**-** MB-scale ML weights break 0-dep rule; fails on distorted initial voice strokes; clip-art kills personal style. | **Saved:** High if recognized. **Control:** ShadowDraw Med-High; AutoDraw/RNN Low (autocorrect). | **Reject for 3-day app.** Heavy deps + poor tolerance for cardinal cold-start `[INFERENCE]`. **25–40+ h.** |
| **Stamps & Tracing Guides** (EyeDraw 2005; Tux Paint; P1 Guide) | **Problem:** Complex recurring motifs exhaust vocal bandwidth. **How:** *Stamps:* 1 dwell places vector/SVG motif. *Guides:* faint underlay scaffolds proportions while user draws. | `[REPORTED]` EyeDraw CHI'05 (`10.1145/1054972.1054995`, `n=10` nondisabled; `n=12` children dev): kids loved stamps (low effort) but over-relied on them until Session 2. Tux Paint (`tuxpaint.org`): widely used accessible art app. | **+** Immediate payoff, low fatigue.<br>**-** Stamp-only output feels "sticker-book" vs drawn. | **Saved:** Cuts 30+ strokes to 1 dwell. **Control:** Guides High; Stamps Medium. | **Very High.** Pure inline Canvas paths (4–6 Halloween stamps + toggleable pumpkin underlay). **2–3 h.** |

### 1.3 Symmetry, Relative Paths, & Region Colouring

| Mechanism | Problem & How It Works | Evidence Quality | Pros & Cons | Effort Saved & Control | 4-Sound + Canvas 2D Fit & Cost |
|---|---|---|---|---|---|
| **Symmetry / Mirror & Kaleidoscope** (Amaziograph; WeaveSilk) | **Problem:** Symmetric faces/patterns double vocal work and expose alignment errors. **How:** Mirror/rotate live stroke coordinates across 1–2 axes or $k$ radial sectors. | `[REPORTED]` Shipped in `amaziograph.com` and WeaveSilk (education/a11y practice); motor-impaired RCT `[UNKNOWN]`. | **+** Cuts strokes 50%–87.5%; turns imperfect curves into balanced art.<br>**-** Only fits symmetric forms unless toggleable. | **Saved:** 2×–8× fewer strokes. **Control:** High when toggleable (`Mirror X`). | **Excellent.** ~30 LOC Canvas reflection + faint axis guide. **1–2 h.** |
| **Turtle / LOGO Relative Drawing** (Papert 1980; Perlman TORTIS 1974) | **Problem:** 4 cardinal sounds cannot draw smooth 20°/60° angles. **How:** `←/→` rotate heading $\theta$; `↑/↓` move forward/back along $\theta$. | `[REPORTED]` *Mindstorms* (1980); TORTIS let children ≥3.5 yrs steer via button boxes without keyboards. Voice-turtle study `[UNKNOWN]`. | **+** Smooth arbitrary angles & spirals from 4 sounds.<br>**-** Mental rotation conflicts with allocentric `↑↓←→` UI cursor. | **Saved:** Avoids staircase alternation. **Control:** High for geometric shapes. | **Moderate-High** as *canvas-only* toggle (revert to cardinal in dock). **3–4 h.** |
| **Path / Vector Object Editing** | **Problem:** One bad corner in raster ruins an entire stroke. **How:** Store vector nodes; select path/handle to drag or recolor later. | `[REPORTED]` Standard in Inkscape/Excalidraw. Motor-impaired comparison `[UNKNOWN]`. | **+** Non-destructive edits.<br>**-** Hit-testing thin strokes & dragging tiny handles by voice is error-prone. | **Saved:** Fixes corners without redrawing. **Control:** Maximum. | **Low-Med for 3 days.** Complex selection/Midas-touch UI. Limit to Undo/nudge. **10–18 h.** |
| **Flood Fill & Layered Colouring** (CSP / Procreate Reference Layer) | **Problem:** Brush-colouring inside outlines by voice is slow and bleeds over ink. **How:** Stack **Ink Layer** over **Colour Layer**; scanline flood fill (`Uint32Array`) reads Ink+Colour boundaries (with +1–2 px dilation) and fills Colour Layer underneath. | `[REPORTED]` Official docs: Clip Studio Paint (`help.clip-studio.com`), Procreate (`procreate.handbook.procreate.com`); standard in EyeDraw/Tux Paint. | **+** 1 dwell fills huge regions cleanly without erasing outlines.<br>**-** Tiny outline gaps leak colour unless gap-tolerance/thick ink is used. | **Saved:** Minutes of scrubbing → 1 dwell. **Control:** High (user draws outlines + picks colours). | **Excellent.** Iterative scanline fill is ~80 LOC, <15 ms, 0 deps. **3–5 h.** |

### 1.4 Reducing Steps, Precision Tuning & Fatigue

| Mechanism | Problem & How It Works | Evidence Quality | Pros & Cons | Effort Saved & Control | 4-Sound + Canvas 2D Fit & Cost |
|---|---|---|---|---|---|
| **Discrete Step vs Continuous Motion** | **Problem:** Continuous cursor overshoots small targets and strains voice. **How:** Toggle or hybrid: *Continuous* glides while voicing; *Step* moves fixed $\Delta d$ (e.g. 12 px) once per vocal burst. | `[REPORTED]` HCI studies contrast continuous (expressive, fatiguing) vs discrete (accurate, slower); `chi-09.03.pdf` documents vocal fatigue. | **+** Step mode kills overshoot near small fill gaps.<br>**-** Too slow for long travel alone. | **Saved:** Cuts overshoot-correct loops (`[INFERENCE]`). **Control:** Kept. | **High** as studio toggle (not in Fitts). **1–2 h.** |
| **Speed Presets (vs Loudness Ramp)** | **Problem:** `chi-09.03.pdf` found loudness→speed unstable & fatiguing; `a11y.md` B2 warns weak breath control overshoots 3.2× speed jumps. **How:** Fixed-speed comfort presets (*Fine 80*, *Normal 220*, *Fast 450 px/s*) + optional loudness ramp. | `[VERIFIED]` `chi-09.03.pdf` p.354–355 & `D-04` / `a11y.md` B2. | **+** Quiet humming works at any speed; steady pace yields smoother curves.<br>**-** Gear switch needs 1 dwell. | **Saved:** Major laryngeal strain reduction (`[INFERENCE]`). **Control:** Kept. | **Excellent.** Add `Speed` preset cycler in More/Settings. **1 h.** |
| **Micro-Nudge Corrections** | **Problem:** Closing a line gap at 220–480 px/s overshoots. **How:** Short burst (<180 ms) or *Nudge* mode shifts cursor 2–4 px per onset. | `[INFERENCE]` Assistive pointing pattern addressing high-speed overshoot (`a11y.md` B2; `EyeDraw` dwell drift). | **+** Exact pixel closure.<br>**-** If always active, adds 150 ms onset lag (hurts Fitts!). | **Saved:** Prevents repeated passes. **Control:** Kept. | **High** inside Studio only (disable in Fitts). **1–2 h.** |
| **Undo Granularity (Scrub vs Whole-Stroke)** | **Problem:** Breath splits strokes into fragments (`a11y.md` A3/`D-08`); conversely, whole-stroke Undo wipes long paths. **How:** *Whole-stroke* (`D-08`: 500 ms breath debounce) vs *VoiceDraw Scrub Undo* (Erase + `"aaa"`/`"ooo"` + `"ch"`). | `[VERIFIED]` VoiceDraw (`assets-07.03.pdf`) built continuous scrub undo; `D-08` specifies 500 ms debounce + whole-stroke Undo. | **+** Whole-stroke: 1 dwell, simple stack. Scrub: surgical fix.<br>**-** Scrub needs extra mode+commit without a 5th sound. | **Saved:** Whole-stroke avoids dozens of fragment Undos (`D-08`). **Control:** High (2-step Undo for snapped shapes). | **Whole-stroke (`D-08`) is P0.** Save raw pre-snap points so Undo reverts snap first. **2–3 h.** |

---

## 2. Accessible Creative Tools in Practice & User Studies

| System / Study | Participants (`n`) | Task & Measured Results | What Users Valued & Complained About |
|---|---|---|---|
| **VoiceDraw** (Harada et al., ASSETS '07, `10.1145/1296843.1296850`, `[VERIFIED]` via `w1` + `[REPORTED]` snippets) | `n = 1` motor-impaired voice painter (2-week field study) + `n = 99` public exhibit (ages 7–18 & parents). | Freeform painting finished in **3 h** vs **~9 h** est. in MS Paint + Dragon Dictate (~3× larger piece). Calibration **18 s** (2 s/vowel). | **Valued:** Fluid strokes + loudness width; 2D **color wheel + brightness slider** over tiny grid swatches/RGB sliders; continuous undo. **Complaints:** Needed frequent water sips; CHI'09 (`n=9`) found dialect vowel clashes & fatigue (P03: 1–2 s hums). |
| **EyeDraw** (Hornof & Cavender, CHI '05, `10.1145/1054972.1054995`, `[REPORTED]` `uoregon.edu`) | `n = 10` nondisabled (4F, 6M; 7–16 & 21–36 yrs) in CHI'05; `n = 12` children (6–14) + remote motor-impaired users/caregivers in dev. | Gaze drawing of lines, circles, stamps across *Looking / Ready / Drawing* dwell states. | **Valued:** **Stamps** gave fast creative payoff with low effort. **Complaints:** **Midas touch**; child impatience/frustration on failed dwells; gaze drift during 500+ ms dwell; unclear mode state; stamps distracted from freehand in Session 1. |
| **Brushstrokes of Autonomy** (Ferreira et al., ASSETS '26, `10.1145/3797867.3829004`, `[REPORTED]`) | `n = 14` adults with upper-limb motor impairments (spinal cord injury). | AR-guided robotic arm painting via head + voice (live vs deferred execution). | **Valued:** Reconnecting with artistic identity; **authorship, intentionality, and agency** mattered more than speed—even deferred execution felt embodied when user authored intent. |
| **ShadowDraw** (Lee et al., SIGGRAPH '11, `10.1145/2010324.1964922`, `[REPORTED]`) | `n = 16` drawers (8W, 8M: 3 poor, 7 avg, 6 good) + `n = 8` blind raters. | Ten 1–3 min sketches (~20 min active) with/without dynamic shadow; 1–5 scoring. | **Valued:** Significant quality gains for **average** drawers while keeping personal style. **Complaints:** **Cold-start failure** on distorted initial strokes (poor group); global shadows clashed with local edits. |
| **Sensory Eye FX 2 / Tux Paint / SwitchIt!** (Practice, `[REPORTED]`) | Clinical & special ed users (MND/ALS, CP). | Gaze splodge painting, switch picture-building, sticky-click brushes, stamps. | **Valued:** No-fail entry (splat/colouring avoids clinical drill boredom); **adjustable dwell (0–5 s)** for fatigue; "Save to Fridge" printing; sticky clicks & huge buttons (`Tux Paint`). |

**Synthesis — "Colouring" vs "Free Drawing":** Pure colouring/stamping (`Sensory Eye FX`, `EyeDraw` Session 1) lowers motor cost and prevents early frustration, whereas AI replacement (`AutoDraw`) erodes authorship (`Brushstrokes of Autonomy` shows users prize *personal intent*). **User-Authored Assisted Drawing** bridges both: let the user originate geometry with forgiving tools (smoothed strokes, Draw-and-Hold snaps, mirror symmetry, optional faint guide), then **flood-fill on an under-layer** for bold, clean colouring without pixel scrubbing.

---

## 3. Ranked Shortlist for Vocal Joystick Web

| Rank | Mechanism | Rationale (Impact × Voice-Fit / 3-Day Cost) | Cost | Tier |
|---|---|---|---|---|
| **1** | **Travel-Safe Pen + 500 ms Breath Debounce + Whole-Stroke Undo** | Fixes both blocking canvas flaws (`judge.md` dock-drag lines; `a11y.md` A3 fragmented Undo). | ~2–3 h | **P0** |
| **2** | **Chaikin / Angle-Preserving Stroke Smoothing** | Eliminates 4-direction staircase jitter automatically in ~50 LOC Canvas 2D. | ~2 h | **P0** |
| **3** | **Draw-and-Hold Shape Snap** (Line, Ellipse, Rect, Triangle) | Adds geometric precision with **0 new dock buttons** via `1.0 s` silence hold + 2-step Undo. | ~4–5 h | **P1** |
| **4** | **Layered Flood Fill (Ink-Reference + Colour Under-Layer)** | 1 dwell fills enclosed regions without harming outlines; ~80 LOC scanline fill. | ~3–4 h | **P1** |
| **5** | **Fixed Speed Presets (Comfort Toggle)** | Cuts laryngeal fatigue & loudness-jump overshoot (`chi-09.03.pdf`, `a11y.md` B2). | ~1 h | **P1** |
| **6** | **Bilateral Mirror Symmetry (`Mirror X`)** | Halves strokes for pumpkins/faces in ~30 LOC. | ~1.5 h | **P1** |
| **7** | **Faint Pumpkin Guide + 4–6 Vector Stamps** | Zero-skill demo floor inside `More` menu (`01-san-pham.md`). | ~2 h | **P1** |
| **8** | **Rubber-Banding (Anchor → Stretch → Dwell)** | Clean arbitrary diagonals & circles without Glide. | ~3–4 h | **P1/P2** |
| **9** | **Micro-Nudge (short burst = 4 px)** | Closes tiny fill gaps; keep disabled in Fitts. | ~1.5 h | **P2** |
| **10** | **Turtle / LOGO Canvas Mode** | Arbitrary angles/spirals, but clashes with cardinal UI steering. | ~3–4 h | **P2** |
| **—** | **Pegasus / Sketch-RNN / AutoDraw / ShadowDraw / Full Vector Handles** | **Reject:** 16–40+ h, ML weights, cold-start failure on cardinal input, or agency loss. | 16–40 h | **Out** |

---

## 4. Three End-to-End Interaction Designs

All three enforce `D-01` (silence-gated dwell `0.6 s`), `D-06` (`≤ 5` dock buttons at `1366×768`), and `judge.md` (`72 px` dock margin auto-lifts pen).

### Design A: "Sketch-Snap & Layered Colour" *(Recommended — ~11 h above base VoiceDraw)*
- **Dock (5 buttons):** `[ Draw / Move ]` · `[ Tool: Ink | Fill ]` · `[ Colour ]` · `[ Undo ]` · `[ More … ]` *(Export, Clear, Mirror X, Pumpkin Guide, Speed Preset, Recalibrate)*.
- **Canvas:** Stacked **Ink Layer** (crisp vector-rendered strokes) above **Colour Layer**.
- **Workflow (Pumpkin Demo):**
  1. Optional: dwell `More → Pumpkin Guide` (12% opacity) or `More → Mirror X`.
  2. In `Draw + Ink` at fixed *Normal (220 px/s)* preset, cardinal sounds trace curves smoothed live by **Chaikin**. Breaths `< 500 ms` keep pen down (`D-08`).
  3. For geometric parts (round body, triangle eyes, straight stem), user draws a rough loop/line and **stays silent `1.0 s`** (tip ring fills). Stroke snaps to ellipse/triangle/line; `Undo` once reverts to raw ink, twice deletes.
  4. Cursor enters dock (`72 px` buffer lifts pen cleanly); user dwells `Tool: Fill` and picks orange/yellow/green from an oversized `4×2` (`≥ 80 px`) popover.
  5. Move inside each region, **pause `0.6 s`** → scanline flood fill (`+2 px` gap tolerance) paints **Colour Layer** underneath crisp ink.
- **Fit:** Maximum authorship + clean output + zero top-level dock bloat.

### Design B: "Symmetry & Stamp-Compose Studio" *(Lowest vocal fatigue — ~7 h)*
- **Dock (5 buttons):** `[ Brush | Stamp | Fill ]` · `[ Mirror: Off | 2× | 4× ]` · `[ Colour ]` · `[ Undo ]` · `[ More … ]`.
- **Workflow:** Toggle `Mirror 2×/4×`; short 1-second vocal sweeps (matching `chi-09.03.pdf` P03's stamina limit) produce mirrored faces/mandalas via Chaikin smoothing; switch to `Stamp` to place inline SVG motifs (star, bat, moon, eye) with 1 dwell; finish with `Fill`.
- **Trade-off:** Lowest breath/laryngeal load and guaranteed visual polish, less suited to asymmetrical freehand scenes.

### Design C: "Rubber-Band Polyline & Turtle Hybrid" *(Precision geometry — ~10 h)*
- **Dock (5 buttons):** `[ Mode: Free | Line/Arc | Turtle ]` · `[ Snap: 45°/Grid ]` · `[ Colour ]` · `[ Undo ]` · `[ More … ]`.
- **Workflow:** In `Line/Arc`, cursor moves pen-up silently; `0.6 s` dwell drops Anchor `P0`, user steers freely (resting anytime) with live preview snapped to `45°`/vertices, `0.6 s` dwell commits `P1` and chains polyline. `Turtle` mode maps `←/→` to heading rotation $\pm\Delta\theta$ and `↑` to forward draw for arbitrary-angle polygons/spirals (auto-reverts to cardinal in dock).
- **Trade-off:** Exact diagonals/polygons without Glide, higher mode-switching cognitive load.

---

## 5. Sources
1. Bilmes et al. (2005). *The Vocal Joystick*. HLT/EMNLP, pp. 995–1002. https://aclanthology.org/H05-1125.pdf
2. Harada, Wobbrock, Landay (2007). *VoiceDraw*. ACM ASSETS '07. https://doi.org/10.1145/1296843.1296850 · https://faculty.washington.edu/wobbrock/pubs/assets-07.03.pdf
3. Harada, Wobbrock, Malkin, Bilmes, Landay (2009). *Longitudinal study of continuous voice-based cursor control*. ACM CHI '09. https://faculty.washington.edu/wobbrock/pubs/chi-09.03.pdf
4. Igarashi, Matsuoka, Kawachiya, Tanaka (1997). *Interactive Beautification*. ACM UIST '97, pp. 105–114. https://doi.org/10.1145/263407.263525
5. Bier & Stone (1986). *Snap-Dragging*. ACM SIGGRAPH '86. https://doi.org/10.1145/15886.15912
6. Sutherland (1963). *Sketchpad*. MIT TR. https://dspace.mit.edu/bitstream/handle/1721.1/14979/15036306-MIT.pdf
7. Schneider (1990). *Fitting Digitized Curves*. Graphics Gems (Academic Press); Chaikin (1974) via UNC notes.
8. Wobbrock, Wilson, Li (2007). *$1 Recognizer*. ACM UIST '07. https://doi.org/10.1145/1294211.1294238
9. Vatavu, Anthony, Wobbrock (2012). *$P Recognizer*. ACM ICMI '12. https://doi.org/10.1145/2388676.2388732
10. Vatavu, Anthony, Wobbrock (2018). *$Q Recognizer*. ACM MobileHCI '18. https://doi.org/10.1145/3229434.3229465
11. Microsoft OneNote *Draw and Hold* (`support.microsoft.com`, 2026); Apple Notes *Snap to Shapes* (`support.apple.com`, 2026).
12. Lee, Zitnick, Cohen (2011). *ShadowDraw*. ACM TOG (SIGGRAPH '11). https://doi.org/10.1145/2010324.1964922
13. Ha & Eck (2018). *Sketch-RNN*. ICLR '18. https://arxiv.org/abs/1704.03477 · Google AutoDraw: https://www.autodraw.com
14. Hornof & Cavender (2005). *EyeDraw*. ACM CHI '05, pp. 161–170. https://doi.org/10.1145/1054972.1054995
15. Ferreira et al. (2026). *Brushstrokes of Autonomy*. ACM ASSETS '26. https://doi.org/10.1145/3797867.3829004
16. Products/Background: Sensory Eye FX 2 (`tobiidynavox.com`), Tux Paint (`tuxpaint.org`), SwitchIt!/HelpKidzLearn (`inclusivetlc.com`, `helpkidzlearn.com`), Amaziograph (`amaziograph.com`), Clip Studio Paint Reference Layers (`help.clip-studio.com`), Procreate Handbook (`procreate.handbook.procreate.com`), Papert *Mindstorms* (1980), Perlman TORTIS (1974–76).
