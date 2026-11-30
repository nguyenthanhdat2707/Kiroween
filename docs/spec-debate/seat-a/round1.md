# Seat A round 1 — accessibility user advocate

## 1. Verdict

**Needs changes.** Own sounds, the motion gate, dwell instead of a fifth class, and no clinical claim are right. Undo, freeze, export, screens, pen travel, and calibration still need a hand.

## 2. Findings

### F1 — block

**Location:** requirements.md R9 story, R9.1, R9.6, R9.9, R12.5, R12.7. design.md dwell decision. tasks.md 8.2, 9.1.

**Evidence:** R9: "without hands." R9.1: pen down "WHILE the Voice_Gate is open", up when closed. R9.6: "WHEN the user activates undo". Design: fifth-sound branches "are not built"; dwell is "used by `Cursor_Mode`" and Fitts only.

**Trigger:** No pointer or keyboard, and the user must undo, freeze, reposition, export, or change screen.

**Consequence:** Silence stops motion and lifts the pen, so they cannot reposition. A stuck gate or a confident miss has no halt. `stop()` needs a new `getUserMedia` gesture (R12.5).

**Proposed change:** Profile loaded: Freeze/Unfreeze, Undo, Export, Recalibrate, Pen, and screen choice are dwell-only, at least Min_Target_Px. Freeze zeros Velocity, lifts the pen, keeps the mic. Pen follows the toggle, not Voice_Gate; pen-up moves and draws nothing. Start-mic, rename, and direction edit may use one pointer. Replace Property 26.

**Cost:** est. 6 h.

### F2 — block

**Location:** requirements.md R1.4, R1.8. tasks.md 7.2, 7.3.

**Evidence:** Task 7.2: "default 5 s each". W1-O1 (PDFs checked): ASSETS 2007 "2 giây/nguyên âm"; P03, `chi-09.03.pdf` p.355, "chỉ ngân 1–2 giây mỗi lượt".

**Trigger:** The user cannot hold 5 s or press Next.

**Consequence:** The take is rejected, or the user tires before a cursor. P03, as cited by W1, could not finish this wizard.

**Proposed change:** No pointer between steps. Countdown, at most 2 s captured per class, then at least 2 s rest not used for training. Accept at Min_Voiced_Frames (20 frames, about 200 ms). One automatic retry, then stop in text. Recorded audio stays at or below 30 s (R1.4).

**Cost:** est. 3 h.

### F3 — concern

**Location:** design.md `Speed_Db_Range` 24 dB. requirements.md R4.5.

**Evidence:** W1-O1: loudness-to-speed "gây mệt mỏi thanh quản" (`chi-09.03.pdf` p.354–355). The ramp to `Max_Speed` is 24 dB, unmeasured against comfortable speech (inference).

**Trigger:** Full speed needs a much louder voice.

**Consequence:** The session pushes volume. That is the fatigue path the 2009 study already reported.

**Proposed change:** Set `Speed_Db_Range` to 6, labelled proposed. At 6 dB or more above the gate, with both gates open, speed equals Max_Speed. No second mode.

**Cost:** est. 1 h.

### F4 — concern

**Location:** requirements.md R4.9. design.md `dwellDetector.ts`. tasks.md 9.1.

**Evidence:** W1-O1: no "phản hồi thị giác tức thời" for confidence and loudness (`chi-09.03.pdf` p.355). R4.9 is text every Frame. The detector returns only fired or not.

**Trigger:** The user watches the cursor while dwell counts on a target they will cross.

**Consequence:** No warning while steering.

**Proposed change:** Show class, Confidence, and energy beside the cursor, and elapsed Dwell_Time on the target. No speaker cues: mic processing is off (tech.md), so speakers leak into the mic (inference).

**Cost:** est. 3 h.

### F5 — concern

**Location:** requirements.md R11 (P1), R7.5. design.md widths `{40, 70}`. tasks.md 11, 12.7.

**Evidence:** Theme work "are the items to defer." review0.json: no minimum target size in the parameter table. WCAG is cited only as 1.4.3 and 1.4.11.

**Trigger:** The theme is cut, or the cursor must hit 40 px.

**Consequence:** Contrast is not a P0 gate. 40 px is small beside 2.7% ah→er (REPORT.md §3.1). WCAG 2.2 SC 2.5.8 is unnamed.

**Proposed change:** Make R11.2 and R11.3 P0 on default tokens; art stays P1. Min_Target_Px = 70 (proposed, the larger listed Fitts width). Gated targets at least 70. Drop 40 px.

**Cost:** est. 3 h.

### F6 — concern

**Location:** requirements.md R1.2, R4.7, Assumption 8. design.md Confidence_Threshold 0.6.

**Evidence:** REPORT.md §4.1: "/ɝ/" "có thể khó phát âm ổn định" if not American. Babble 0 dB P1 is 83.6% INCONCLUSIVE, worst 41.2% (§3.4, §3.1). R4.7 is the calibration room only. 0.6 is not from the owner (review0.json, R4.8). S3B-1: no first-person account.

**Trigger:** The prompt says "er", or another voice starts after the silence take.

**Consequence:** A wrong class moves the cursor. Passing R4.7 does not mean a room with talkers passed.

**Proposed change:** Prompts ask for any steady sound, not a named vowel. The R4.7 report says it excludes babble and a second talker. Keep noise suppression off.

**Cost:** est. 1 h.

### F7 — concern

**Location:** requirements.md R10.8, R12.10.

**Evidence:** User bits/s sit beside Harada "1.17 bits/s" motor-impaired, while R12.10 says "no clinical or efficacy claim." The demo user is the developer.

**Trigger:** Read as a cohort comparison.

**Consequence:** The Fitts screen implies the comparison the notice denies.

**Proposed change:** Keep n=9, 10 sessions, and the figures, and state the score is not clinical and not a comparison to either cohort.

**Cost:** est. 0.5 h.

## 3. Cut list

No fifth vowel, no EdgeWrite, no speaker earcons. Keyboard access is not P0; one helper click covers getUserMedia. Defer Halloween art, not default contrast. Drop gated 40 px.

## 4. Questions for the owner

1. May start-mic, rename, and direction edit be one helper action, and every later control dwell-only?
2. May R9.1 be a dwell pen toggle? Silence cannot both travel and not draw.
3. Drop the "er" prompt for this owner? F2 still does not match P03.
