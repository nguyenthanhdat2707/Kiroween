# Seat D (Product Design & Demo/Presentation) — Round 2

## 1. Rebuttal on Other Seats' Findings

### Seat A (Accessibility)
- **A-F1 (`block`, dwell controls + Pen toggle replacing R9.1):** **Agree.** Silence cannot both stop motion and lift the pen for travel; adding dwellable `Draw/Move`, `Freeze`, `Undo`, and `Export` makes VoiceDraw genuinely hands-free and unlocks multi-stroke pumpkin drawing.
- **A-F2 (`block`, auto-stepping ≤2 s capture + rest):** **Modify.** Agree on cutting 5 s takes to ≤2.5 s with visible countdown and rest (matching D-5), but keep optional dwell/pointer re-record controls on the separability warning (R2.4).
- **A-F3 (`concern`, `Speed_Db_Range` 24 → 6 dB):** **Agree.** Narrower dynamic range avoids vocal strain during demos and real use.
- **A-F4 (`concern`, cursor-adjacent feedback + dwell progress, no earcons):** **Agree.** Eliminates split attention between cursor and debug HUD and prevents premature dwell exits (matching D-6).
- **A-F5 (`concern`, P0 AA contrast + `Min_Target_Px = 70`, drop 40 px Fitts):** **Modify.** Agree AA contrast must be P0 and UI dwell buttons ≥70 px; keep two Fitts widths (e.g., `{50, 80}` or `{40, 70}`) unless day-1 owner trials fail, so ID variation holds.
- **A-F6 (`concern`, stop coaching "er"):** **Agree.** Prompts should invite any 4 distinct steady sounds, keeping `"ee/ah/oo/er"` as suggested defaults only.
- **A-F7 (`concern`, non-clinical Fitts disclaimer):** **Agree.** Explicitly separate the user's score from clinical/cohort comparison beside Harada CHI 2009.

### Seat B (DSP & Measurement)
- **B-Cut list (move Fitts to P1):** **Disagree.** Fitts bits/s beside CHI 2009 is the demo's quantitative proof anchor for Potential Impact and Tech Implementation; keep Fitts P0 (cut standalone `Cursor_Mode` instead).
- **B-7 (`concern`, recompute all 6 pairs + show closest pair advisory):** **Agree.** Highlighting the closest pair improves calibration UX regardless of threshold tuning.

### Seat C (Architecture & Testability)
- **C-F4 (`concern`, explicit `AppMode` state machine):** **Agree.** Clean state transitions prevent accidental mic teardown inside the 3-screen flow.
- **C-F6 / Cut list (`P37` static import check + drop R11.4 script):** **Agree.** Removes flaky browser theme checks so P0 Halloween styling adds minimal cost.
- **C-F8 (`concern`, day-1 owner fixture recorder):** **Agree.** Validates real mic UX and provides real demo recordings early.

### Seat E (Kiroween Judge)
- **E-5 (`concern`, merge R11.1–R11.4 into P0 Halloween theme + unit-test contrast):** **Agree.** Converges with D-1 to protect Round 1's theme gate without build-script bloat.
- **E-6 (`concern`, save one exported PNG artifact to `docs/evidence/demo/`):** **Agree.** Concrete visual proof of VoiceDraw output for judges.

## 2. Final Position

### Top 5 Ranked Changes
1. **Make Halloween theme + AA contrast P0; cut build script (R11.1–R11.3, R11.7 → P0; R11.4/R11.6 → P1/cut):** Secures Round 1 theme judging using unit-tested contrast and a static theme-isolation check.
2. **Hands-free VoiceDraw Pen Toggle, Freeze, Clear, and optional trace stencil (amend R9.1, R9.6–R9.9):** Replace pen-follows-Voice_Gate with a dwellable `Draw/Move` toggle (plus ≥70 px `Freeze`/`Undo`/`Clear`/`Export` targets) and non-exported pumpkin stencil.
3. **Consolidate to 3 screens + Resurrection card, keeping Fitts P0 (R12.11, R7/R9/R12.7):** Merge standalone `Cursor_Mode` into **Voice Studio** alongside **Calibrate & Check** and **Fitts Benchmark**; show UW 2005–2011 → browser 2026 context on entry.
4. **Auto-stepping ≤2.5 s/class calibration coaching any steady sound (R1.2, R1.4, 7.2–7.3):** Reduces vocal fatigue and demo dead air while displaying a live voiced-frame progress bar.
5. **Cursor-adjacent telemetry, radial dwell ring, and persistent 4-way compass (R4.9, R7.4, R8.4, R10.8–10.9):** Keeps steering, dwell timing, and non-clinical CHI 2009 framing legible at a glance.

### Concessions
- Concede R11.4 build script, R11.6 reduced-motion animations, and two-run `P37` e2e test in favor of unit-tested contrast + static import check.
- Concede manual Next buttons in calibration to Seat A's auto-stepping timer.
- Concede standalone `Cursor_Mode` screen to consolidate on 3 screens.
