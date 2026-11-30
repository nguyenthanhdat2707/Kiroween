# I1 — Hands-free and limited-input drawing: what has been tried

Author: Claude (Orca worker task_1757ff0ceecd), 2026-11-29. Time box ~50 min.
Labels: **VERIFIED** = I read it in the primary source today (full text extracted from the PDF) · **REPORTED** = abstract, search snippet or secondary source · **INFERENCE** = my reasoning · **UNKNOWN**.

**Sources I read in full (PDF → text):** Bilmes et al. 2005; Harada et al. 2006; Harada, Wobbrock, Landay 2007 (VoiceDraw); Harada et al. 2009; Igarashi & Hughes 2001; Hornof & Cavender 2005 (EyeDraw); Kim et al. 2008 (Camera Canvas). **Not opened** (paywall, 403 or no time): Sporka et al. 2006/2007, Mihara et al. 2005, Dai et al. 2004, van der Kamp & Sundstedt 2011, Heikkilä 2013, EyeWriter docs beyond Wikipedia/README. Claims from them are REPORTED/UNKNOWN.

---

## 0. Bottom line for our 4-sound channel

1. **Only VoiceDraw/Vocal Joystick has evidence for voice *drawing***, and it is thin (n=1 artist; n=9 cursor study). Its usability came from five design moves, not the cursor: (a) separate pen-down/up sounds; (b) **fixed brush speed with loudness → thickness**, instead of loudness → speed; (c) **continuous undo along the stroke**; (d) a **vocal marking menu** and a **2-D colour wheel** driven by the same direction vowels; (e) speech commands kept as shortcuts. All VERIFIED.
2. **Loudness → speed was the weakest link in every Vocal Joystick study.** Fixed-speed tracing went well, loudness-controlled steering badly (CHI'09, VERIFIED). Our spike uses loudness → speed; reconsider it first (INFERENCE).
3. **Curves came from blending vowels, not from a curvature control.** VJ computes direction as a probability-weighted sum of the vowel unit vectors, so moving between two vowels sweeps the angle (Bilmes 2005, VERIFIED). A 4-class classifier can therefore still give diagonals and curves *if* it outputs probabilities rather than a single winning class (INFERENCE).
4. **Gaze and switch systems handled the Midas-touch problem by not drawing freehand.** EyeDraw uses dwell → set point → dwell → commit to make lines, circles, rectangles, polygons and stamps (VERIFIED). "Place anchors, then commit a shape" transfers directly to voice (INFERENCE).
5. **Recurring pain points** (§9): breath limits stroke length, late errors force a whole-stroke redo, missed "stop" overshoots. All VERIFIED.

---

## 1. Vocal Joystick engine (Bilmes et al. 2005; Harada et al. 2006)

**Sources:** Bilmes et al., "The Vocal Joystick", HLT/EMNLP 2005, https://aclanthology.org/H05-1125.pdf. Harada, Landay, Malkin, Li, Bilmes, "The Vocal Joystick: Evaluation of Voice-based Cursor Control Techniques", ASSETS 2006, https://people.ece.uw.edu/bilmes/p/mypubs/harada2006-eval.pdf.

| Aspect | Detail |
|---|---|
| Direction | Vowels sit at the corners and periphery of the IPA vowel chart. Configurations are 4-class (4 principal directions), 5-class (adds a neutral vowel), 8-class (adds diagonals) and 9-class (VERIFIED, 2005 §2). |
| **Angle blending** | Per axis, `d_j = Σ_i p_i ⟨v_i, e_j⟩`: the direction is the **probability-weighted sum** of the vowel unit vectors. An intermediate vowel therefore gives an intermediate angle (VERIFIED, eq. 1). |
| Speed | Energy normalised **per vowel**, because vowels differ in intrinsic loudness. The authors note that "users often became quiet when trying to move small amounts". Speed is a tunable exponential acceleration curve of that energy (VERIFIED). |
| Pitch | "Using pitch to affect cursor velocity … would be heavily constrained by an individual's vocal range", so energy was used instead (VERIFIED). |
| Click / drag | Discrete consonant patterns: [k] = click, [ch] = button toggle for drag. An initial consonant plus ending silence keeps them distinct from continuous vowels (VERIFIED). |
| Evidence | 2005: n=7 grad students without impairment, web link and map tasks with 4-class VJ vs mouse (numbers not extracted). 2006 expert study: n=4 non-impaired experts, **VJ 1.65 bits/s vs mouse 5.48 bits/s**, Fitts' law fits (R² 0.986) (VERIFIED). 2006 novice study: n=9 non-impaired, 4-way VJ vs Mouse Grid vs Speech Cursor ("mouse move left"). VJ ≈ Mouse Grid on target acquisition (no significant difference), and both were significantly faster than Speech Cursor. Speech Cursor was rated "significantly more frustrating". **Circle tracing (600 px): VJ mean 49 s vs Speech Cursor 155 s** (VERIFIED). |
| Limits | No motor-impaired users in 2005/2006. In 2006, diagonal targets cost a Manhattan path in 4-way mode (VERIFIED). |
| Applicability | High: transfer soft angle blend and per-sound energy normalisation (INFERENCE). |

## 2. VoiceDraw (Harada, Wobbrock, Landay, ASSETS 2007)

**Source:** https://faculty.washington.edu/wobbrock/pubs/assets-07.03.pdf. All rows VERIFIED unless marked.

| Aspect | Detail |
|---|---|
| Problem | An "electronic voice painter" (Philip Chavez, ~60, C4–C5 spinal cord injury, limited lung capacity) used Dragon Dictate + MS Paint + MouseGrid. Strokes were "drag upper right" in **8 fixed 45° angles**, changed with "much faster" or "move left" and ended with "stop". A piece took a few hours to 40 h, some up to 100 h. |
| Stroke | Move the brush with continuous vowels on the 2-D vowel map → **"ch" = brush down** → sing the vowel path while varying loudness → **"ch" = brush up**. |
| Speed vs thickness | v1 mapped loudness → speed. It was **changed** to four preset brush speeds (very slow / slow / fast / very fast) with **loudness → stroke thickness**, which "gave the voice painter a greater sense of artistic control". A fixed-thickness option was added because he could not sustain constant loudness; in that mode loudness controls speed. |
| Pitch | Pitch → thickness was tried and dropped, because "users' change in pitch resulted in a change in the recognized vowel" and the artist was "not good at controlling his pitch". The authors suggest preset brushes plus one intuitive mapping instead of controlling several continuous parameters at once. |
| Commands | Speech shortcuts ("very thin", "fast", "undo stroke", colour, erase); a help overlay lists valid commands per mode and moves away from the brush. |
| Vocal marking menu | "ck" opens a pie menu. A direction vowel highlights a wedge, "ck" selects it, and the neutral "uh" cancels. (Caption and text disagree on "ck" vs "ch".) |
| **Continuous undo** | After "erase", sustaining the *up* vowel erases the stroke incrementally from its end, the *down* vowel restores it, and "ch" commits. This works because strokes are stored as vectors (WPF). |
| Colour | A colour wheel navigated with the same 2-D vowel map plus a brightness slider on up/down vowels, preferred over RGB/HSV sliders and over Paint's tiny palette squares. |
| Gaps | Vector strokes mean **no flood fill** (thick brushes instead); filled polygons and pan/zoom left as future work. |
| Evidence | n=1 artist, 5 field sessions over 2 weeks. Directed task (copy a target scene): **VoiceDraw ~1 h vs Paint+Dragon ~45 min**, with "relatively little experience" of VoiceDraw. Free task: VoiceDraw **3 h vs an *estimated* 9 h** for a similar Paint piece (the 9 h is not measured). Sounds learned in 30 min; mapping memorised in ~4 h. Public exhibit: 99 people, mostly children aged 7–18, mostly in **four-vowel mode**, drew within minutes. |
| Complaints | Lung capacity limited utterances to **1–2 s**, so strokes were "short segments", and long curves came only later. He wanted to sip water more often but reported no significant vocal fatigue. He preferred speech commands to the vocal marking menu (familiarity, directness). Quote: "Having to redo an entire stroke after a mistake at the very end is extremely painful". |
| Applicability | **Highest here**; the four-vowel exhibit mode is our channel. All five design moves in §0 transfer (INFERENCE). |

## 3. Vocal Joystick longitudinal study (Harada et al., CHI 2009)

**Source:** https://faculty.washington.edu/wobbrock/pubs/chi-09.03.pdf. All VERIFIED.

- **n:** 10 recruited, 1 dropped out (visa issues), leaving **9**. MI group of 5 (multiple sclerosis, idiopathic neuropathy, muscular dystrophy, cerebral palsy, Parkinson's) and NMI group of 4. **10 sessions** over about 2.5 weeks, 99 hours of data in total. 8-vowel compass.
- **Tasks:** vowel training, Fitts targets, **figure-eight tracing in VoiceDraw** (practice), steering through circular tunnels.
- **Results:** All 8 vowels recalled without the compass by session 5 on average; movement time improved ≥20%. Final throughput was **NMI 1.64 bits/s and MI 1.17 bits/s** (70% of NMI), against mouse throughput of 3.9–6.2 bits/s. P03 and P04 equalled or beat their own mouse and reached 75% and 61% of their preferred touchpad.
- **Problems:** *Vowel production* varied widely: people could recall the sound for a direction but not produce it consistently. Some users had little *loudness control*; speed per direction was uneven at constant loudness. Participants "did well in the VoiceDraw tracing task where the brush was set to be at a fixed speed, but had difficulty with the steering task where the pointer speed was controlled by loudness". A trembling voice (P05, Parkinson's) lowered accuracy. Soft voice and short breaths (P03) meant movement in small segments. Throat-clearing (P01) and loud or extraneous onsets caused erratic or stalled motion. Dyslexia (P04) made the direction → sound mapping slow. A ventilator's puffing did *not* disturb recognition; music or voice training helped.
- **Applicability:** It confirms that a 4–8 sound vocabulary is learnable in a few hours. It also identifies **loudness → speed** and **onset noise** as the main failure points (INFERENCE).

## 4. Non-speech voice beyond VJ

| System | Mechanism | Evidence | Limits | Applicability |
|---|---|---|---|---|
| **Igarashi & Hughes, "Voice as Sound"**, UIST 2001, https://cs.brown.edu/~jhughes/papers/Igarashi-VAS-2001/paper.pdf | (a) Held sound = held button ("Volume up, ahhhh"). (b) Relative pitch rise/fall → scroll rate. (c) *Tonguing*: "ta ta ta" = +3 steps. VERIFIED. | Prototypes only (map scroll, games); **no formal study**; "pitch detection does not work well for some users" (VERIFIED). | "Continuously making vocal sound also tires the throat. We found that **breathed sound is less straining**" (VERIFIED). | Hold-to-act = our silence → stop. Tonguing gives cheap counted steps (nudge ×3, brush size). Test breathy sounds for fatigue (INFERENCE). |
| **Sporka, Kurniawan, Slavík, "Acoustic control of mouse pointer"**, UAIS 2006, https://link.springer.com/article/10.1007/s10209-005-0010-z | *Orthogonal* mode: pitch/tone moves the pointer horizontally or vertically at variable speed. *Melodic* mode: fixed speed in any direction. Whistling or humming. REPORTED. | n=4 preliminary study. Orthogonal mode was easier; **humming was less tiring than whistling**. Orthogonal suited the mouse, melodic suited entertainment (REPORTED, abstract). | n tiny; full text not opened. | Supports "fixed speed + any direction" for drawing, and humming as the low-fatigue sound (INFERENCE). |
| *Not opened:* Mahmud/Sporka WUI-vs-VJ longitudinal (INTERACT 2007, https://doi.org/10.1007/978-3-540-74800-7_44); Sporka thesis 2008 (absolute pitch vs relative-pitch "acoustic gestures", https://www.sigaccess.org/2008/10/non-speech-sounds-for-user-interface-control/); Mihara et al. "Migratory cursor" (ASSETS 2005, pp. 76–83, ghost cursors moved by non-verbal sound) | — | UNKNOWN / abstract only | — | Relative-pitch gestures could serve as discrete commands (INFERENCE). |
| **Talon noises / Parrot.PY** (Talon docs https://talonvoice.com/docs/; Parrot.PY https://github.com/chaosparrot/parrot.py) | Discrete noises: pop → click/stop drag, hiss → scroll while held; Parrot.PY trains user-recorded noise classes (REPORTED, docs). | No peer-reviewed study found; active hands-free user community (REPORTED). | Discrete, not 2-D continuous. | Talon's noise + gaze/head pairing is the closest maintained practice (REPORTED). |
| **Pitch → curvature drawing** | — | **Not found** in the time box (UNKNOWN). The closest are VoiceDraw's abandoned pitch → thickness and Igarashi's pitch → rate (VERIFIED). | Pitch shifts vowel recognition (VoiceDraw, VERIFIED). | Mapping pitch to curvature on top of a timbre classifier risks the same interference (INFERENCE). |

## 5. Gaze drawing

**EyeDraw** (Hornof, Cavender & Hoselton, ASSETS 2004, http://www.cs.uoregon.edu/~hornof/downloads/ASSETS04.pdf; Hornof & Cavender, CHI 2005, http://ix.cs.uoregon.edu/~hornof/downloads/CHI05_EyeDraw.pdf, DOI 10.1145/1054972.1054995). VERIFIED from CHI'05:

- **Problem:** "Free-eye drawing" (ink wherever you look) fails: eyes jump in saccades and cannot move slowly, and viewing collides with drawing (**Midas touch**): the user "could not … pick up the pen … without putting down more ink".
- **Mechanism:** Green cursor = *Looking*. Dwell **500 ms** and it turns red (an optional yellow intermediate state exists). Dwell another 500 ms and the command commits with an audible click. Glancing away within 500 ms aborts. Lines and circles take one dwell for the start or centre and one for the end or radius. **A grid of dots helps the user hold a dwell.** v2 added rectangles, polygons, colours, stamps, settings for dwell thresholds, a camera eye image, and a **"Dot On/Dot Off" button to park the cursor and look freely**.
- **Evidence:** v1 was tested by 10 people without disabilities (5 children aged 7–16). 500 ms was the preferred dwell (250, 500, 750 and 1000 tested). Ease of learning was 1.6 and ease of use 1.7 on a 1–4 scale (1 = very easy). The paper text says 7 of 8 drew a clearly recognisable scene; it does not explain why 8 rather than 10 (UNKNOWN). Target users: 4 eye-tracker users with severe cerebral palsy, aged 9–61, all but one non-verbal. User #1 (18) did 7 × ~1 h sessions and saved 28 drawings. User #2 (61) "had great difficulty" over 7 sessions because of a jittery cursor; widening the fixation tolerance (0.25" → 0.75") fixed it in replay.
- **Complaints:** "Too slow because I couldn't start drawing right away, I had to wait for the dot to change colors". Requests: squares, colour, text, spray brush. Needing a caregiver to launch the tool was frustrating. User #1 had previously given up head-pointer painting (look one place to paint, another place to see; headaches).
- **Applicability:** High as a **pattern**. Two-step "arm then commit" with an abort window, anchor-point shape tools, a snap grid, and a park/look mode all map to sound. For example: hold a sound to move a crosshair, use a short click sound to drop an anchor, use another to commit the shape (INFERENCE).

**Gaze + voice drawing** (van der Kamp & Sundstedt, NGCA 2011, DOI 10.1145/1983302.1983311): gaze positions the cursor and **voice commands start and stop drawing**, which avoids dwell-based Midas touch. Users rated it less controllable than mouse and keyboard but more enjoyable (REPORTED, abstract and secondary sources; n UNKNOWN).

**Heikkilä, "Tools for a gaze-controlled drawing application"** (INTERACT 2013, https://dl.ifip.org/IFIP-LNCS-8118/hal-01501742; EyeSketch): shapes are **moved and resized** with off-screen gaze gestures vs dwell buttons; closing the eyes stops an action. Gestures matched dwell; >40% preferred gestures, <20% dwell (REPORTED, abstract; n UNKNOWN). Idea for us: *edit shapes after drawing* rather than draw perfectly (INFERENCE).

**EyeWriter** (2009, open source, https://github.com/eyewriter/eyewriter; https://en.wikipedia.org/wiki/EyeWriter): low-cost glasses eye tracker + drawing software for paralysed graffiti artist TEMPT1; tags exported as GML and projected (REPORTED). Stroke trigger UNKNOWN; no user study.

## 6. Head, mouth and switch input

| System | Mechanism | Evidence | Limits / complaints |
|---|---|---|---|
| **Camera Canvas** for Camera Mouse (Kim, Kwan, Fedyuk, Betke, BU TR 2008-010, https://www.cs.bu.edu/faculty/betke/papers/2008-010-camera-canvas.pdf) | Head-tracked pointer with **dwell click**. Large, spaced icons. A **sliding toolbar**: hover above or below a fixed box to scroll tools to you, "to reduce long tiring head movements". **8 preset colours × 8 shades** (fine palette picking is hard by head). Arrow handles move/resize selections; PENCIL for freehand. VERIFIED. | "20 subjects … found the software easy to understand and operate" (VERIFIED). Disability status of the subjects is not stated in the text I extracted (UNKNOWN). | Effects and text not implemented (VERIFIED). |
| Head tracker, mouth joystick, eye tracker (VoiceDraw artist, n=1) | — | All rejected: strain, mess, imprecision (VERIFIED; details §9). | — |
| **Mouth-operated joystick / sip-and-puff** (QuadJoy, IntegraMouse) | Joystick held in the mouth; sip/puff = click | Harada'06 (VERIFIED as their literature claim): "the need to keep the joystick in the mouth as well as fatigue are cited as common issues". | No drawing study found (UNKNOWN). |
| **Switch scanning** (e.g., RJ Cooper CrossScanner, mentioned in Harada'06 as single-switch pointing, VERIFIED mention) | Sweeping-line or quadrant scanning to place a point, then a switch press | **No drawing-specific primary study found** in the time box (UNKNOWN). | INFERENCE: scanning gives point placement only, so drawing reduces to anchor points + shape tools, as in EyeDraw. |

## 7. Speech-command drawing and grid navigation

- **Command-driven motion ("drag upper right … much faster … stop")**, the VoiceDraw artist's workflow for 15+ years, fails because of **8 angles only** and the "passive mode" problem: a missed "stop" overshoots and "the entire stroke needs to be undone" (VERIFIED). Harada'06: Speech Cursor was slowest and most frustrating (VERIFIED).
- **Grid navigation (MouseGrid, 3×3 recursive)**: Dai, Goldman, Sears, Lozier, ASSETS 2004 (DOI 10.1145/1028630.1028648). A 9-cursor variant was significantly faster than the 1-cursor variant, and grids "eliminated the effect of distance" and reduced the effect of target size (REPORTED via abstract and Harada'06's summary). In Harada'06 Mouse Grid was **rated best** and tied VJ on target acquisition, but "it cannot be used for nondiscrete selection tasks such as path following" (VERIFIED). The VoiceDraw artist used MouseGrid to pick tools and colours (VERIFIED).
- **Applicability:** A grid is the reliable way to put an *anchor point* somewhere, and continuous sound is for *strokes*. With 4 sounds a recursive 2×2 grid is possible (each sound picks a quadrant) at log₄ cost: 4 steps take you from 1920 px to ~120 px cells (INFERENCE, untested).
- LLM "draw a circle here" systems: not surveyed (UNKNOWN). Mouth/foot painting tool needs (AMFPA): not surveyed.

---

## 8. Ranking: evidence strength × applicability to a 4-sound continuous channel

Evidence scale: A = peer-reviewed study with motor-impaired users and numbers · B = peer-reviewed, non-impaired users or n≤2 impaired · C = prototype or abstract only · D = anecdote or none. Applicability is INFERENCE.

| # | Mechanism | Source | Evidence | Applicability | Why |
|---|---|---|---|---|---|
| 1 | **Fixed-speed brush + separate pen up/down sound** | VoiceDraw 2007; CHI'09 tracing vs steering | **A–** (n=1 artist + CHI'09 n=9 observation) | **Very high** | Removes the weakest mapping (loudness → speed). |
| 2 | **Probability-weighted direction blending** (diagonals and curves from 4 classes) | Bilmes 2005 eq. 1 | B (engine design, used in all VJ studies) | **Very high** | Gives curves with no extra sounds; needs soft classifier outputs. |
| 3 | **Continuous incremental undo along the stroke** | VoiceDraw 2007 | B (n=1, design + quote) | **Very high** | Fixes the worst documented failure (whole-stroke redo). |
| 4 | Two-step arm → commit with abort window; anchor-point shape tools; snap grid; park mode | EyeDraw 2005 | **A–** (4 CP users + 10 non-impaired, qualitative) | High | Cheap precise lines and shapes; tolerant of jitter. |
| 5 | Direction-sound menus (vocal marking menu) and 2-D colour wheel | VoiceDraw 2007 | B (n=1; the user preferred speech commands) | High | Tool and colour choice without leaving the 4 sounds. Expect learning cost. |
| 6 | Loudness → thickness (not speed); fixed-thickness fallback | VoiceDraw 2007 | B | Medium–high | Expressive; breath limits constant loudness. |
| 7 | Recursive grid for point placement | Dai 2004; Harada 2006 | B (non-impaired novices; best-rated) | Medium–high | Reliable anchor placement; useless for strokes. |
| 8 | Large, few, spaced tools; sliding toolbar; preset colour grid | Camera Canvas 2008 | C (tech report, n=20, status unclear) | Medium | UI-layer lesson that holds for any slow pointer. |
| 9 | Draw roughly, then move or resize the shape | Heikkilä 2013 | C (abstract) | Medium | Shifts precision from drawing to editing. |
| 10 | Hold-to-act, tonguing counts, breathy sounds | Igarashi 2001 | C (no study) | Medium | Cheap discrete modifiers; possible fatigue relief. |
| 11 | Pitch → speed/direction (orthogonal or melodic) | Sporka 2006; Igarashi 2001 | C (n=4 abstract) | Low–medium | Conflicts with timbre classification; pitch control varies by person. |
| 12 | Speech commands for motion ("move left … stop") | Harada 2006; VoiceDraw artist | **A** as negative evidence | Low (for strokes) | Slow, overshoots, 8 angles. Keep only as command shortcuts. |
| 13 | Gaze or head as the pointer with voice as the clutch | van der Kamp 2011; Talon practice | C | Out of scope (needs a second channel) | Alternative only. |
| 14 | Free-eye drawing; switch-scanning drawing; pitch → curvature | EyeDraw (negative); — | D / UNKNOWN | Low / unknown | No usable evidence found. |

## 9. Documented user pain points

| Category | Pain point | Source (label) |
|---|---|---|
| **Fatigue / breath** | Utterances limited to 1–2 s, so strokes were short segments | VoiceDraw 2007 (VERIFIED) |
| | Soft voice and short breaths meant small movement segments | CHI'09 P03 (VERIFIED) |
| | Continuous vocalising "tires the throat"; breathed sound less straining | Igarashi 2001 (VERIFIED) |
| | Humming less tiring than whistling | Sporka 2006 (REPORTED) |
| | Head tracker: neck and shoulder strain; head pointer: headaches | VoiceDraw 2007; EyeDraw 2005 (VERIFIED) |
| | Mouth joystick: having to keep it in the mouth, fatigue | Harada 2006, citing others (VERIFIED as secondary) |
| **Precision / control** | Loudness → speed hard to control; speed uneven across directions | CHI'09 (VERIFIED) |
| | Command-based motion limited to 8 angles; curves became ovals | VoiceDraw 2007 (VERIFIED) |
| | Pitch change altered the recognised vowel | VoiceDraw 2007 (VERIFIED) |
| | Jittery tracking made dwell commands nearly impossible | EyeDraw User #2 (VERIFIED) |
| **Errors / modes** | Missed "stop" means overshoot and redoing the whole stroke; eraser over-erases | VoiceDraw 2007 (VERIFIED) |
| | Throat-clearing, loud onsets and extraneous sounds cause erratic or stalled motion | CHI'09 (VERIFIED) |
| | Midas touch: cannot look without drawing | EyeDraw 2005 (VERIFIED) |
| | Turning tracking off (e.g., when reclining) was too cumbersome | VoiceDraw 2007 (VERIFIED) |
| **Learning** | Could recall the vowel but not produce it consistently; dialect gaps | CHI'09 (VERIFIED) |
| | Dyslexia slowed the direction → sound mapping | CHI'09 P04 (VERIFIED) |
| | Mapping memorised in ~4 h (artist) or by session 5 (CHI'09 average) | VoiceDraw 2007; CHI'09 (VERIFIED) |
| | Preferred familiar speech commands over the new vocal menu | VoiceDraw 2007 (VERIFIED) |
| **Speed / flow** | "Cumbersome maneuver to get the angle … hinders the creative process" | VoiceDraw 2007 (VERIFIED) |
| | Dwell felt "too slow … had to wait for the dot to change colors" | EyeDraw 2005 (VERIFIED) |
| | Speech Cursor too slow by default; most frustrating method | Harada 2006 (VERIFIED) |
| **Adoption** | Needing a caregiver to start the program; "I want to get to stuff on my own" | EyeDraw 2005 (VERIFIED) |
| | Too many features (Photoshop) inhibited the artist; fewer tools preferred | VoiceDraw 2007 (VERIFIED) |
| | "Most people don't have someone who would be able to make small adjustments each time" | CHI'09 P04 (VERIFIED) |

## 10. Gaps and caveats

- Every voice-drawing result rests on **one artist** (VoiceDraw) plus exhibit anecdotes. The longitudinal study measured cursor throughput, not drawing quality. No study compares drawing *outcomes* across voice designs (VERIFIED absence within the sources read; wider absence is INFERENCE).
- The VoiceDraw "3 h vs 9 h" figure uses an *estimated* baseline. The directed task was *slower* than the old tools (1 h vs 45 min).
- Unverified items are listed in the header and marked inline.
