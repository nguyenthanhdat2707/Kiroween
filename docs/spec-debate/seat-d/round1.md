# Seat D (Product Design & Demo/Presentation) — Round 1

## 1. Verdict
**Needs changes** — the DSP core and evidence discipline are strong, but P1-deferring the Halloween theme risks Round 1 disqualification, VoiceDraw cannot draw disconnected shapes hands-free, and the 4-screen flow lacks the Resurrection narrative.

## 2. Findings

### 1) `block` · Halloween Theme (R11) is P1 despite Round 1 pass/fail theme judging
- **Location:** `requirements.md` R11; `tasks.md` Notes (line 411) & Task 11; `RULES.md` (line 3)
- **Evidence:** `tasks.md` Notes: `"If the schedule slips, task 11 and sub-task 12.7 (P1 theme) are the items to defer"`. `RULES.md`: `"Official judging: round 1 pass/fail (theme; built with Kiro)"`.
- **Trigger:** The 4-day build slips and Task 11 is deferred, or reviewers inspect an unthemed P0 build.
- **Consequence:** Fails Round 1's theme gate or reduces Design/Presentation scores in the 3-minute video (`spikes/vj/REPORT.md` §5 notes Halloween pumpkin drawing is the key video hook).
- **Proposed change:** Split R11: elevate **R11.1, R11.2, R11.3, R11.7** to **P0** (bake AA-checked Halloween tokens, dark palette, and text-labelled HUD states into Task 1.3/9.1 CSS from the start); keep **R11.4, R11.5, R11.6** (automated build gate, decorative animation, reduced-motion) as **P1** in Task 11.
- **Cost:** 1.5 h (avoids late CSS rework).

### 2) `block` · VoiceDraw cannot lift pen and move simultaneously (Etch-A-Sketch trap)
- **Location:** `requirements.md` R9.1, R9.3, R4.2; `design.md` `voiceDrawCanvas.ts`
- **Evidence:** R9.1: `"WHILE the Voice_Gate is open, THE VoiceDraw SHALL hold the pen down, and WHILE the Voice_Gate is closed, THE VoiceDraw SHALL hold the pen up."` R4.2: `"IF the Voice_Gate is closed for a Frame, THEN THE Velocity for that Frame SHALL be zero"`.
- **Trigger:** User tries to draw any multi-part figure (e.g., pumpkin outline plus separate eyes/mouth) by going silent to lift the pen and relocate.
- **Consequence:** Silence lifts the pen *and* zeroes velocity. On next vocalization, the pen drops immediately and draws a line across the canvas. Multi-stroke art is impossible hands-free.
- **Proposed change:** Add a hands-free **Draw / Move** toggle (a dwellable toolbar target plus keyboard shortcut). Amend R9.1: `"WHILE VoiceDraw is in Draw mode and the Voice_Gate is open, THE VoiceDraw SHALL hold the pen down; WHILE in Move mode or while the Voice_Gate is closed, THE VoiceDraw SHALL hold the pen up."` Add `penArmed` state to `voiceDrawCanvas.ts` (Task 8.2).
- **Cost:** 1.5 h.

### 3) `block` · Resurrection story (UW 2005–2011 → browser 2026) is invisible in the product
- **Location:** `requirements.md` R1–R12; `tasks.md` 9.1 (`app.ts`)
- **Evidence:** `requirements.md` Introduction cites `"University of Washington Vocal Joystick (Bilmes et al., 2005–2011)"`, yet `tasks.md` 9.1 specifies only 4 functional screens and `"the 'not a medical device, no clinical or efficacy claim' notice"` (R12.10), with no origin banner or story.
- **Trigger:** A judge opens the deployed URL or watches the first 30 seconds of the video.
- **Consequence:** Looks like a bare vowel-cursor experiment with a disclaimer rather than a faithful resurrection of a dead 2005 C++/Windows XP engine running client-side in 2026.
- **Proposed change:** Add **R12.11 (P0)**: `"THE Web_App SHALL display on the entry/calibration view a concise Resurrection header stating it revives the University of Washington Vocal Joystick (Bilmes et al., 2005–2011) locally in the browser with no install."` Wire into `app.ts` (Task 9.1).
- **Cost:** 0.5 h.

### 4) `concern` · Four screens fragment UX and R12.7 kills the mic between Cursor and VoiceDraw
- **Location:** `requirements.md` R7, R9, R12.7; `tasks.md` 8.1, 9.1
- **Evidence:** `tasks.md` 9.1: `"Screens for calibration, Cursor_Mode, VoiceDraw and Fitts_Test"`. R12.7: `"WHEN the user ... leaves a screen that uses audio, ... THE Web_App SHALL stop all microphone tracks"`.
- **Trigger:** User/presenter moves from `Cursor_Mode` to `VoiceDraw` to `Fitts_Test`.
- **Consequence:** Standalone `Cursor_Mode` has purposeless targets, adds bloat, and R12.7 forces manual mic restarts between modes.
- **Proposed change:** Consolidate to **3 screens**: (1) **Calibrate & Check** (2s silence + 4 sounds + separability + mini 4-way test pad), (2) **Voice Studio** (unified Move/Draw canvas with dwellable toolbar targets replacing standalone `Cursor_Mode`), (3) **Fitts Benchmark** (9-trial test + Harada CHI '09 comparison bar). Keep a persistent **Stop Mic** button.
- **Cost:** -3 h (removes `cursorView.ts` as a separate screen).

### 5) `concern` · 4 × 5 s calibration causes vocal fatigue and eats video time
- **Location:** `requirements.md` R1.4; `tasks.md` 7.2
- **Evidence:** `tasks.md` 7.2: `"Record silence first (about 2 s) ... then record four classes (default 5 s each; total at most 30 s)"`, while `design.md` sets `Min_Voiced_Frames = 20` (~200 ms) and `spikes/vj/REPORT.md` §2 used `≈ 0.56 s` offline.
- **Trigger:** Live calibration in the demo video or on a laptop mic.
- **Consequence:** Holding vowels for 20 s causes pitch drift and vocal fatigue (`REPORT.md` §5: `"mỏi giọng"`), wasting ~25 s of video time.
- **Proposed change:** Set default class recording in `tasks.md` 7.2 to **2.5 s** (~12 s total, ~250 frames/class) and add a live loudness/voiced-frame progress bar in `calibrationView.ts` (7.3).
- **Cost:** 1 h.

### 6) `concern` · Missing dwell progress ring and persistent sound→direction compass
- **Location:** `requirements.md` R7.4, R8.4, R4.9; `tasks.md` 8.1, 8.3
- **Evidence:** `design.md` sets `Dwell_Time = 600 ms`, and `tasks.md` 8.1/8.3 omit a dwell-timer visual or active `ee ↑ · ah ↓ · oo ← · er →` legend on draw/test screens.
- **Trigger:** User hovers a 40 px Fitts target for 600 ms or switches directions mid-trial.
- **Consequence:** Users drift off target early, hurting the `≥ 0.8 bits/s` stretch target (R10.10).
- **Proposed change:** Render a radial dwell-progress ring on target hover (R8.4) and a compact 4-direction compass + Gate/Confidence HUD (R4.9) across Screens 2–3.
- **Cost:** 2 h.

### 7) `concern` · VoiceDraw lacks Clear canvas and optional Halloween trace stencil
- **Location:** `requirements.md` R9.6–R9.9; `tasks.md` 8.2
- **Evidence:** R9 defines `undo` and PNG `export` only; `REPORT.md` §5 calls `"vẽ bí ngô bằng ee/ah/oo/er"` the signature demo moment.
- **Trigger:** Presenter clears the canvas or draws a pumpkin in <30 s on video.
- **Consequence:** Resetting takes N undos; unguided 4-way lines look rough on camera.
- **Proposed change:** Add `clear()` to `strokeHistory.ts` (R9) and a toggleable ghosted jack-o'-lantern trace stencil on the non-exported overlay layer (excluded from PNG per R9.9).
- **Cost:** 1 h.

## 3. Cut List & Smallest Screen Set (Demo Plan)
- **Remove/Merge (P0 cuts):** Merge standalone `Cursor_Mode` (`cursorView.ts`) into **Voice Studio** (Move/Draw toggle + dwellable Undo/Clear/Export buttons). Cut nothing from DSP parity, privacy, or Fitts proof.
- **Move to P1:** Build-time contrast CLI script (R11.4 — keep `contrast.test.ts` in Vitest), decorative motion + `prefers-reduced-motion` (R11.6), custom direction-remapping matrix UI (keep default bijection).
- **Smallest 3-screen set & 3-minute video:**
  - **0:00–0:35 (Hook + Screen 1):** Show 2005 UW Vocal Joystick dead-code problem → 2026 browser AudioWorklet resurrection; 12 s live calibration + separability check.
  - **0:35–1:40 (Delight + Screen 2 Voice Studio):** Toggle Move/Draw to draw a jack-o'-lantern with "ee/ah/oo/er" while live confidence/gates stay visible; export crisp PNG (no cursor/stencil).
  - **1:40–2:30 (Proof + Screen 3 Fitts Benchmark):** Run 9-trial 2D Fitts block; show measured bits/s + error % beside Harada CHI 2009 (1.17 / 1.64 bits/s) with honest caveat.
  - **2:30–3:00 (Kiro + Privacy):** Show zero network calls, local-only DSP parity + fast-check gates, and `.kiro/specs` workflow.

## 4. Questions for the Owner
1. **VoiceDraw Move/Draw toggle:** Do you approve adding a dwellable `Draw / Move` mode toggle (amending R9.1) so disconnected strokes (like pumpkin eyes/mouth) work hands-free without adding a 5th sound?
2. **Calibration duration:** Should we shorten default class recording in `tasks.md` 7.2 from `5 s` to `2.5 s` (~12 s total) to reduce vocal fatigue and demo dead air?
3. **Screen consolidation:** Is merging standalone `Cursor_Mode` (R7) into Voice Studio's `Move` mode + Fitts dwell targets acceptable to keep the app at 3 cohesive screens?
