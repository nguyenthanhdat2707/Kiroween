# Requirements Document

## Introduction

Vocal Joystick Web v1 is a static web app that revives the University of Washington Vocal Joystick (Bilmes et al., 2005–2011) in a multimodal form (owner-approved 2026-11-30, `kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md`). Head pose is an absolute pointer. A short voiced "ah" fused with a mouth opening is the single "do it here" verb (place a point, confirm). "ee" opens a menu (tool, colour, width). "oo" cancels, or undoes when idle. Turning the head out of the work zone for 1 s means rest. Voice-Rest mode replaces "ah" with a silent mouth open-and-close; the two modes are exclusive. The user draws two-point Line and Circle shapes for a Halloween card. Camera and microphone data stay in memory on the device. The app makes no clinical claims. Everything outside v1 is listed in the section "Phạm vi ngoài v1" of that final-design file.

Priority P0 = required for v1; P1 = may slip; a criterion tagged [P1] inside a P0 requirement is P1. Criterion N of Requirement M is R{M}.{N}. Numbers follow `.kiro/steering/evidence.md`: **measured**; **cited**; **initial** (starting value taken from final-design §2 or `docs/experiments/h4/PROMPT-v2.md`, whose evidence is `kiroween-research/runs/2026-11-30-filter-tuning/{cx,ag,kh}/findings.md`; a named constant tuned by Owner_Test T1–T6 or Robustness_Test RT1–RT6; `design.md` lists every constant with value and tuning step); **proposed** (target set here, no source, tuned the same way). All initial and proposed values are unmeasured on the combined build.

Cut order if late: (1) animation, detailed diagnostics display and the Robustness_Test screen (keep the Tuning_Panel and the log), (2) fewer presets (keep two colours, two widths), (3) the "oo" voice shortcut, (4) advanced range setup, (5) one tool only (Circle).

Requirements: R1 Calibration · R2 Separability · R3 Audio pipeline · R4 Voice gate · R5 Fixtures and accuracy · R6 Parity, gate evidence, credits · R7 Screens and cursor · R8 Command routing and controls · R9 Voice Studio drawing · R10 Voice-Rest mode · R11 Theme · R12 Privacy and devices · R13 Head pointer · R14 Command burst and fusion · R15 Voice-load HUD · R16 Self-hosted vision and zero egress · R17 Owner trial log · R18 Tuning panel · R19 Robustness test (P1) · R20 DTW template matcher and rejection reasons · R21 Profile schema 3 · R25 Project files. All others P0. (R22 is Words mode; project files take R25.)

Amendment A1, sound enrollment (owner-approved 2026-11-30, `docs/spec-debate/DESIGN-sound-enrollment.md`): the user chooses a word or sound per Command, and the app teaches, checks and verifies it. The Day-1 per-Frame Gaussian classifier cannot tell a wrong word from the right one, so whole-sequence DTW template matching replaces it as the runtime recognizer; the Gaussian path stays as a fallback (R20.7). Changed: R1.1, R1.4–R1.11, R2.1–R2.4, R8.7, R12.7, R14.1, R14.2, R14.4, R14.10, R18.2, R19.5, R19.7. Added: R1.16–R1.21, R2.5–R2.10, R20, R21. Replaced criteria are marked "(A1)" in place; their IDs are unchanged. The Day-1 29 s calibration limit of R1.6 is superseded by the enrollment bound in R1.6.

## Glossary

- **Web_App**: The static app in `apps/web`. **DSP_Library**: pure TypeScript `packages/vj-dsp` (framing, MFCC, level, voicing, gates, Command_Detector, evaluation). **Vision_Library**: pure TypeScript `packages/vj-vision` (Head_Pointer, Fusion, Jaw_Gesture). Neither has DOM access.
- **Vision_Runtime**: Self-hosted, version-pinned `@mediapipe/tasks-vision` Face Landmarker with the local patch of R16.
- **Spike_Reference**: `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js`, the MFCC oracle. **Parity_Fixture**: a generated PCM signal and its reference MFCC output.
- **Frame**: 25 ms window every 10 ms at 16000 Hz; **Audio_Block**: 128 samples. **Frame_Energy**: RMS in dBFS of the raw samples of a Frame, before pre-emphasis, one shared function. **Voicing_Window**: the latest 640 raw samples (40 ms), evaluated every 10 ms.
- **Voicing_Score**: 1 − CMND at the first dip of the cumulative-mean-normalised YIN difference (CMND) below the applicable threshold (Yin_Open_Score 0.82 while the Voice_Gate is closed, Yin_Hold_Score 0.72 while it is open), walked down to its local minimum, over lags 40–200 samples (80–400 Hz at 16000 Hz) of the Voicing_Window; 0 when CMND never dips below the applicable threshold. The first-local-minimum rule is not used because it rejects harmonic vowels (the first minimum falls at a sub-period lag); the dip rule passed 40/40 synthetic vowels and 0/40 noise (BUILD-ROOM 13:12; `docs/spec-debate/DECISION-dsp-day1.md` item 1). **Spectral_Flatness**: geometric mean over arithmetic mean of the 512-point FFT power between 250 and 3500 Hz (Meyda definition), per Frame.
- **Silence_Level**: 70th percentile of the Frame_Energy of the silence segment. **Noise_Floor**: running estimate seeded with the Silence_Level (R4.2).
- **Command**: PLACE (default "ah"), MENU ("ee") or CANCEL ("oo"). **Sound_Class** (A1): the word or sound the user enrolled for one Command, identified by its Chosen_Word.
- **Chosen_Word** (A1): the text the user types for one Command (suggestions "ah", "ee", "oo", or words such as "chọn", "khóa", "xóa"); shown during every Take. **Enrollment**: the recording, checking and training of one Command. **Take**: one voiced Burst of 120 ms to ENROLL_BURST_MAX_MS recorded during an Enrollment. **Template**: the CMN-normalised c1..c12 sequence of one accepted Take. **CMN**: per-Take cepstral mean normalisation, that is, subtracting from every coefficient c1..c12 its mean over the Voiced_Frames of the sequence.
- **DTW_Distance** (A1): for two Template-form sequences, the minimum over warping paths inside a Sakoe–Chiba band of half-width max(DTW_BAND × the longer length, the length difference), in Frames, of the sum of Euclidean distances between the c1..c12 vectors on the path, divided by the number of steps of the path. **Intra_Distance** of a Command: median DTW_Distance over all pairs of its accepted Templates. **Cross_Distance** of two Commands: median DTW_Distance over all pairs with one Template from each. **Leave_One_Out_Distance** of a Template: its distance (Match_K nearest, R20.2) to the other Templates of its own Command. **Reject_Threshold** of a Command: the 95th percentile (nearest rank) of its Leave_One_Out_Distances × D_REJECT_FACTOR.
- **Template_Matcher**, **Distinctness_Check**, **Verification_Round**, **Gaussian_Fallback** (A1): DSP_Library function that matches a candidate against the Templates (R20); the blocking pair check of R2.1; the required recognition test of R2.6; the per-Frame Gaussian Classifier path, kept for Profiles without Templates (R20.7).
- **Enrollment_Constants** (A1, initial; tuned by Owner_Test T2 or fixed as stated; `design.md` lists each with its tuning step): ENROLL_TAKES 5, ENROLL_MIN_CONSISTENT 4, ENROLL_BURST_MAX_MS 700, ENROLL_MAX_RETRIES 3, DTW_BAND 0.2, CONSIST_FACTOR 1.8, CONSIST_ABS 0.8 (per-Frame normalised, to be set from the first owner session), DISTINCT_FACTOR 1.5, D_REJECT_FACTOR 1.5, MARGIN_FACTOR 1.2, Match_K 1, VERIFY_PROMPTS 9, VERIFY_PASS 8, Verify_Prompt_Timeout 5000 ms (proposed).
- **Calibration_Wizard**, **Trainer**, **Classifier**, **Profile**, **Profile_Store**: guided setup including Enrollment, Distinctness_Check and Verification_Round; builds Templates, Reject_Thresholds and, for the Gaussian_Fallback, class means plus one pooled diagonal variance; Gaussian per-Frame posterior over the three classes; stored result (A1: Chosen_Words, Templates, Intra_Distances, Reject_Threshold bases, the Gaussian parameters, per-class 95th percentile of Mahalanobis d² of its own Voiced_Frames, Silence_Level, Neutral_Pose, mouth baselines, Comfortable_Amplitudes, flags, verified flag, schema version 3; schema 2 is still read); its browser storage.
- **Capture_Window**: the recording of one Enrollment; ends at ENROLL_TAKES accepted Takes, when retries are exhausted (R1.18), or at Capture_Timeout.
- **Voice_Gate**: gate over Frame_Energy and Voicing_Score with Entry_Level = Noise_Floor + Energy_Open_dB and Release_Level = Entry_Level − Energy_Hyst_dB (R4.3); keeps its state between the levels; starts closed. **Voiced_Frame**: Frame while it is open. **Confidence**: largest posterior of a Frame.
- **Burst**: voiced interval from gate opening until the gate stayed closed for End_Silence_Ms. **Command_Candidate**: an ended Burst awaiting evaluation. **Command_Detector**: DSP_Library function that evaluates candidates. **Rejection_Reason**: one value of the closed set of R14.10.
- **Command_Event**: {tMs, onsetMs, command, source ∈ {voice, mouth}, rawPosition, latchedPosition}.
- **Head_Sample**: {tMs, yawDeg, pitchDeg, jawOpen, mouthStretch, mouthPucker, faceFound} per camera result. **Neutral_Pose**: median yaw and pitch during the silence segment. **Head_Pointer**: pure function from Head_Sample history to a cursor position, including the Leash.
- **Position_History**: recent cursor positions and Head_Samples. **Latched_Position**: position and valid target at onset minus Latch_Lead_Ms. **Fusion**: joins a Command_Candidate with the Position_History.
- **Work_Zone**: head pose within ±Turn_Lock_Deg yaw and at most Turn_Lock_Deg pitch below the Neutral_Pose. **Rest_State**: commands locked, preview discarded, ink kept.
- **Input_Mode**: Voice or Voice_Rest, exactly one active. **Jaw_Gesture**: opening above Arm_Fraction of Comfortable_Amplitude for 250–600 ms, then closing below Reset_Fraction for 100 ms. **Comfortable_Amplitude**: per-channel amplitude over the mouth-closed baseline.
- **Tool**: Move, Line or Circle. **Phase**: Move, Armed or Preview (point A placed). **Operation**: one committed shape {kind, a, b, colour, width}.
- **Menu**: cells for Move, Line, Circle, four colours, two widths, Export PNG, Recentre. **Fixed_Controls**: buttons Menu, Undo, Cancel, Pause, Stop Camera and Mic. **Min_Target_Px**: 70 px (proposed), the minimum size of every target.
- **Fixture**: WAV plus **Label_Track** (JSON segments {start_ms, end_ms, label}, half-open). Takes are **Calibration_Take**, **Tuning_Take**, **Held_Out_Take** (separate owner recordings). **Proxy_Fixture**: non-owner Fixture. **Speech_Negative_Fixture**: owner 60 s read-aloud with no commands.
- **Evaluator**: functions `calibrateFromSignal` and `evaluateFixture` replaying a Fixture through the runtime path. **Command_Accuracy**: labelled bursts with exactly one correct Command_Event over labelled bursts. **Spurious_Command_Rate**: Command_Events outside labelled bursts per minute. **Owner_Acceptance_Verdict**: PENDING, PASS or FAIL.
- **Gate_Script**: `scripts/gate.sh`. **Owner_Test**: the 30-minute owner session T1–T6. **Robustness_Test**: the guided session RT1–RT6 (R19). **Active_Time**: time in Voice_Studio, not paused, not in Rest_State.
- **Tuning_Panel**: collapsible dev/demo surface with sliders for named constants (R18). **Theme**, **Mic_Indicator**, **Camera_Indicator**: Halloween presentation layer in `theme/`; text indicators that a device is live. **Head_Tracker**: the web adapter that runs the Vision_Runtime and emits Head_Samples. **VoiceDraw**: the canvas component of the Voice_Studio. **Framer**: splits audio into Frames.

## Requirements

### Requirement 1: Calibration of three short sounds and neutral pose

**User Story:** As a user, I want a short guided setup that I cannot skip, so that the app learns my sounds and head position before it acts on them.

**Priority:** P0

#### Acceptance Criteria

1. THE Calibration_Wizard SHALL (A1) let the user choose one Chosen_Word per Command (PLACE, MENU, CANCEL) before the first recording, pre-fill "ah", "ee" and "oo", accept any other non-empty text, record one silence segment of 2000 ms (initial), and then run exactly one Enrollment per Command.
2. WHEN calibration begins, THE Calibration_Wizard SHALL record the silence segment first and compute the Silence_Level, the Neutral_Pose and the mouth-closed baseline of jawOpen, mouthStretch and mouthPucker from it.
3. IF the face is found in fewer than 80% (proposed) of the camera results of the silence segment, THEN THE Calibration_Wizard SHALL state the cause, save no Neutral_Pose and offer a retry.
4. WHEN the silence segment completes, THE Calibration_Wizard SHALL step through the three Enrollments without a Next control, with a visible countdown before each Capture_Window and at least 2 s of rest after it, excluded from training.
5. WHILE a Capture_Window is open, THE Calibration_Wizard SHALL (A1) display the Chosen_Word of the Command in type of at least 32 CSS px (proposed) for every Take, and display accepted Takes against ENROLL_TAKES (5, initial; replaces Teach_Bursts), updated every Frame. A Take is accepted when it meets R1.16 and R1.17. A Capture_Window ends at ENROLL_TAKES accepted Takes, when the retries of R1.18 are exhausted, or after Capture_Timeout (15000 ms, proposed; replaces 7000 ms because a Capture_Window now holds up to ENROLL_TAKES accepted Takes plus ENROLL_MAX_RETRIES rejected ones).
6. THE Calibration_Wizard SHALL (A1; supersedes the Day-1 limits of 30 s and 60 s) keep one calibration from the start of the silence segment, excluding word entry and the Verification_Round, at or below 55 s (proposed; 2 s + 3 × (15 s + 2 s) = 53 s) without a restart of an Enrollment and at or below 105 s (proposed; 2 s + 6 × (15 s + 2 s) = 104 s) including the restarts allowed by criterion 7.
7. IF an Enrollment ends with fewer than ENROLL_MIN_CONSISTENT (4, initial) accepted Takes, THEN THE Calibration_Wizard SHALL (A1) state which Command failed and why, offer to choose a different Chosen_Word, and restart that Enrollment once, and IF the restarted Enrollment also fails, THEN THE Calibration_Wizard SHALL stop and save no Profile.
8. WHEN the Enrollments are accepted, THE Trainer SHALL (A1) store for each Command its Templates, its Intra_Distance and the Leave_One_Out_Distances behind its Reject_Threshold (R20.3), and, for the Gaussian_Fallback, compute class means and a pooled variance of c1..c12 from the Voiced_Frames of the accepted Takes with every variance floored above zero, store for each class the 95th percentile of the Mahalanobis d² of its own Voiced_Frames, and store the median peak of each mouth channel over its baseline as Comfortable_Amplitude.
9. WHEN calibration completes (the Enrollments and the Distinctness_Check of R2.1 have passed), THE Profile_Store SHALL save the Profile with the verified flag false (R2.10) as parameters, Chosen_Words and Templates only, and discard raw audio and video.
10. FOR ALL valid Profiles of schema version 2 or 3, serializing, parsing and serializing again SHALL produce an equivalent Profile (round-trip property).
11. IF a stored Profile fails to parse or has a schema version other than 2 or 3 (A1; was: unsupported schema version), THEN THE Web_App SHALL discard it, display a message and require a new calibration.
12. WHEN the user activates delete-profile, THE Profile_Store SHALL remove the Profile, and the next page load SHALL find none.
13. [P1] WHERE the user opens advanced range setup, THE Calibration_Wizard SHALL ask for four head directions and store the confirmed yaw and pitch range.
14. WHILE no valid Profile is loaded, THE Web_App SHALL keep every voice and mouth Command source disabled, show a persistent text banner stating that calibration is not done, and provide a quick-calibration control that starts the Calibration_Wizard, and no control SHALL skip calibration.
15. IF the Silence_Level exceeds −50 dBFS (initial), THEN THE Calibration_Wizard SHALL warn that the room is noisy, name rain and fans as examples, and continue calibration.
16. (A1) WHEN a Capture_Window is open, THE Calibration_Wizard SHALL find each Take with the Voice_Gate, End_Silence_Ms, Pre_Silence_Ms and Min_Burst_Ms and the segmentation function of R14.1 that the runtime uses, with Max_Burst_Ms equal to ENROLL_BURST_MAX_MS (700 ms, initial), and SHALL apply the voicing checks of R4.5 and R4.6 to it; a Burst that fails any of them is not a Take and is shown with its Rejection_Reason.
17. (A1) WHEN a Take with index 2 or higher is found, THE Calibration_Wizard SHALL compute its CMN c1..c12 sequence, compute its DTW_Distance (DTW_BAND 0.2, initial) to each Take already accepted for the Command, and accept it only if the median of those distances is at most max(CONSIST_ABS, CONSIST_FACTOR × the Intra_Distance of the accepted Takes so far), with CONSIST_ABS 0.8 per Frame, CONSIST_FACTOR 1.8 (initial), and with CONSIST_ABS alone while only one Take is accepted.
18. (A1) IF a Take is rejected by criterion 17, THEN THE Calibration_Wizard SHALL tag it `inconsistent-take`, display "Lần này khác các lần trước — hãy nói lại đúng ‘<Chosen_Word>’" with the Chosen_Word of the Command, and ask for another Take, and each rejected or discarded Take counts as one retry; WHEN ENROLL_MAX_RETRIES (3, initial) retries are used and fewer than ENROLL_TAKES Takes are accepted, THE Calibration_Wizard SHALL end the Capture_Window and, if fewer than ENROLL_MIN_CONSISTENT Takes are accepted, SHALL offer a different Chosen_Word as in criterion 7.
19. (A1) IF the second Take disagrees with the first under criterion 17, THEN THE Calibration_Wizard SHALL keep it as tentative, display the message of criterion 18, and use the third Take as arbiter: keep the two Takes that agree and discard the other, keep all three if all pairs agree, and reject the third Take if neither earlier Take agrees with it. THE Calibration_Wizard SHALL save an Enrollment only with at least ENROLL_MIN_CONSISTENT accepted Takes.
20. (A1) FOR ALL Takes whose distance fails criterion 17, THE Calibration_Wizard SHALL not accept them under any prompt, so that a Take of a word other than the Chosen_Word is not accepted merely because the Command was prompted (no-silent-acceptance property).
21. (A1) IF the Chosen_Words of two Commands are equal after trimming spaces and ignoring letter case, THEN THE Calibration_Wizard SHALL refuse the second one and ask for a different word.

### Requirement 2: Distinctness check and verification round

**User Story:** As a user, I want the app to refuse two words that sound alike and to test that it understands me before I draw, so that a wrong guess never becomes an action.

**Priority:** P0

#### Acceptance Criteria

1. WHEN the Enrollments of all three Commands complete, THE Calibration_Wizard SHALL (A1; replaces the advisory-only warning) compute for each of the three Command pairs the Cross_Distance and compare it with DISTINCT_FACTOR (1.5, initial) × the larger of the two Intra_Distances, display the closest pair, and IF any pair has a Cross_Distance below that product, THEN THE Calibration_Wizard SHALL block saving the Profile.
2. THE Separability_Metric (1/8)·Σk=1..12 (μik − μjk)² / σ²k, the Bhattacharyya distance for Gaussians sharing the pooled diagonal variance σ², SHALL (A1: retained for the Gaussian_Fallback) be non-negative, symmetric and zero for identical parameters, and FOR ALL Gaussians with equal variances SHALL not decrease as the distance between the means grows (monotonicity property).
3. THE Separability_Threshold (0.3, proposed; A1: applies to the Gaussian_Fallback only) SHALL be chosen from the metrics and confusions on the owner's Tuning_Takes, and `design.md` SHALL record the take identifiers and value.
4. WHERE the Trainer produces or loads a Gaussian_Fallback Profile and a pair has a Separability_Metric below the Separability_Threshold, THE Calibration_Wizard SHALL (A1) warn naming both sounds with an offer to re-record either; WHERE the user continues despite that warning, THE Profile_Store SHALL save a low-separability flag, and THE Web_App SHALL show it on every Screen.
5. IF the Distinctness_Check of criterion 1 blocks, THEN THE Calibration_Wizard SHALL display "‘<a>’ và ‘<b>’ nghe quá giống nhau — hãy chọn từ khác cho một lệnh" with the two Chosen_Words, and require a different Chosen_Word and a new Enrollment for at least one of the two Commands, after which THE Calibration_Wizard SHALL repeat the Distinctness_Check.
6. WHEN the Distinctness_Check passes and the Profile is saved, THE Calibration_Wizard SHALL run on the Calibrate & Check Screen a Verification_Round of VERIFY_PROMPTS (9, initial) prompts, 3 per Command, in an order drawn at random from a seeded generator and logged, each prompt showing the Chosen_Word and listening for one Burst for Verify_Prompt_Timeout (5000 ms, proposed), through the runtime path of R20 with the voicing, energy, mouth gate and lockout checks unchanged.
7. WHEN a prompt resolves, THE Calibration_Wizard SHALL display what was heard (the Chosen_Word of the recognised Command or the Rejection_Reason), a tick or a cross, and the reason as text.
8. THE Calibration_Wizard SHALL count a prompt as correct when the accepted Command equals the prompted one, as a miss when the candidate is rejected or no Burst arrives before the timeout (a "không rõ" result), and as a wrong-command acceptance when a different Command is accepted, and SHALL pass the Verification_Round only with at least VERIFY_PASS (8, initial) correct prompts of 9 and 0 wrong-command acceptances.
9. IF the Verification_Round fails, THEN THE Calibration_Wizard SHALL name the confused Command (for a wrong-command acceptance, the prompted Command and the accepted one), offer to re-record only that Command, and after that Enrollment repeat the Distinctness_Check and the full Verification_Round.
10. WHEN the Verification_Round passes, THE Profile_Store SHALL save the verified flag true, and WHILE the Profile is schema version 3 with the verified flag false, THE Web_App SHALL keep the Voice Studio closed and every voice and mouth Command source disabled outside the Verification_Round, and show a persistent text banner stating that verification is not done. WHILE the Profile is schema version 2, THE Web_App SHALL not require verification and SHALL display a text banner recommending a new Enrollment.

### Requirement 3: Real-time audio pipeline

**User Story:** As a user, I want sounds classified quickly, so that a command follows my voice without a long wait.

**Priority:** P0 (criterion 7 is P1)

#### Acceptance Criteria

1. WHEN the runtime starts, THE Web_App SHALL request the microphone with `echoCancellation`, `noiseSuppression` and `autoGainControl` false and create the audio context at 16000 Hz, and IF the context reports another rate, THEN THE Web_App SHALL display an error and not start.
2. THE Framer SHALL produce floor((N − 400) / 160) + 1 Frames for N ≥ 400 samples and none below, and FOR ALL partitions of a stream into Audio_Blocks SHALL produce the same Frames (partition-invariance property).
3. THE DSP_Library SHALL compute each MFCC_Vector (c1..c12) with sample-continuous pre-emphasis 0.97, Hamming window, 512-point FFT and 26 mel filters, and each posterior SHALL lie in [0, 1] with the three summing to 1 within 1e-9.
4. THE Processing_Latency of a Frame SHALL be the time from its first sample to the commit of its decision (25 ms buffering, worklet queue, MFCC, voicing and classification), excluding hardware input latency.
5. WHEN the browser harness processes Proxy_Fixtures with the fake-microphone flags of `tech.md`, THE Web_App SHALL show a 95th-percentile Processing_Latency of at most 100 ms (proposed; the spike measured ~43 ms without camera, percentile not reported).
6. THE Web_App SHALL map AudioWorklet sample positions to the monotonic clock that stamps camera results with one documented mapping, and report the measured audio–video offset in the owner log.
7. [P1] WHERE a Fixture carries an audible marker, THE harness SHALL align to it to report onset-to-command latency.
8. IF no Audio_Block arrives for Stall_Timeout (500 ms, proposed), THEN THE Web_App SHALL emit no Command_Event and display that audio input has stalled.

### Requirement 4: Voice gate

**User Story:** As a user, I want silence, rain, keys and uncertain sounds to cause nothing, so that no wrong guess becomes an action.

**Priority:** P0

#### Acceptance Criteria

1. THE Trainer, the Voice_Gate and the Command_Detector SHALL call one Frame_Energy function that reads raw samples before pre-emphasis.
2. THE Noise_Floor SHALL start at the Silence_Level and, WHILE the Voice_Gate is closed and the Frame has Voicing_Score below Yin_Open_Score, SHALL fall to a lower Frame_Energy at once and rise toward a higher one with an exponential time constant of Floor_Rise_Ms (1000 ms, initial).
3. THE Voice_Gate SHALL open when Frame_Energy ≥ Entry_Level (Noise_Floor + Energy_Open_dB, 8 dB initial) and Voicing_Score ≥ Yin_Open_Score (0.82, initial), and WHILE open SHALL stay open while Frame_Energy ≥ Release_Level (Entry_Level − Energy_Hyst_dB, 3 dB initial) and Voicing_Score ≥ Yin_Hold_Score (0.72, initial).
4. FOR ALL Frame sequences whose Frame_Energy lies in [Release_Level, Entry_Level) and whose Voicing_Score lies in [Yin_Hold_Score, Yin_Open_Score), THE Voice_Gate SHALL keep its previous state (hysteresis property).
5. WHEN a Burst ends, THE Command_Detector SHALL reject it with Rejection_Reason unvoiced if fewer than Voiced_Frac_Min (0.6, initial) of its Frames were voiced, and with flat-spectrum if the median Spectral_Flatness of its Frames exceeds Sfm_Veto (0.5, initial, veto enabled by default). The Day-1 tracker uses this absolute Sfm_Veto (250–3500 Hz); task 12.2 replaces it with the room-relative check and removes the constant.
6. IF the Voice_Gate stays open for Burst_Stuck_Ms (1500 ms, initial), THEN THE Voice_Gate SHALL close, THE Command_Detector SHALL reject the Burst, and the Noise_Floor SHALL resume adapting.
7. WHILE the Voice_Gate stays closed throughout a sequence, THE Command_Detector SHALL emit zero Command_Events (silence property).
8. IF the Confidence of a Frame is below Confidence_Threshold (0.5, proposed), THEN THE Command_Detector SHALL count no vote from that Frame.
9. WHEN the harness processes a 10 s digital-silence Fixture and a 10 s owner room-ambient Fixture, THE Web_App SHALL emit zero Command_Events for each (proposed), and WHILE the room-ambient Fixture does not exist, THE Gate_Script SHALL report that check PENDING.
10. THE Energy_Open_dB, Energy_Hyst_dB, Yin scores, Voiced_Frac_Min, Sfm_Veto, Confidence_Threshold and burst parameters SHALL be swept on Tuning_Takes and frozen before Held_Out_Takes are scored.
11. WHILE the runtime is active, THE Web_App SHALL display as text each Frame the Frame_Energy against the Noise_Floor in dB, the Voicing_Score, the Spectral_Flatness, the class, the Confidence and the gate state, and the live region SHALL announce only changes of gate state, Tool, Phase, calibration step or device state.

### Requirement 5: Fixtures, command accuracy and owner acceptance

**User Story:** As the owner, I want repeatable measurements on my voice, so that I know which paths may be the default.

**Priority:** P0

#### Acceptance Criteria

1. FOR ALL valid Label_Tracks, parsing, serializing and parsing again SHALL produce equivalent segments (round-trip property), and IF a Label_Track has `end_ms` not above `start_ms`, a negative time, an unknown label or overlapping segments, THEN THE Label_Parser SHALL return an error naming the segment.
2. THE Evaluator SHALL report Command_Accuracy per Sound_Class and overall, Spurious_Command_Rate and the Rejection_Reason of each rejected candidate, SHALL return identical metrics for the same Fixture and Profile (determinism property), and IF no burst is labelled, THEN SHALL return FAIL.
3. WHEN calibrated on Calibration_Takes and scored on 30 owner bursts (10 per class) outside the teaching samples, THE Command_Accuracy SHALL be at least 27/30 overall and 9/10 per class (proposed, T2).
4. WHEN the Evaluator scores the Speech_Negative_Fixture, THE Spurious_Command_Rate SHALL allow at most 1 Command_Event in 60 s and no CANCEL (proposed, T4).
5. WHEN the Evaluator scores Held_Out_Takes, THE p50 time from the true burst offset to the Command_Event SHALL be at most 150 ms (proposed, T2).
6. THE evaluation report SHALL cite the spike baselines (93.6% frame accuracy, 8 speakers, 1,913 frames, headless Chromium with fake-mic WAV; 98.6% offline, 93 speakers, {i, ɑ, u, ɝ}; spike `REPORT.md` §3.1–3.2) as measured on sustained vowels, not short commands, not the owner's voice and not a real laptop microphone.
7. THE Calibration_Takes, Tuning_Takes and Held_Out_Takes SHALL share no segment, and THE Fixture_Recorder SHALL prompt each take, require the owner to confirm boundaries against the audio, and record at least 12 bursts (proposed) lasting 200–350 ms (proposed) per class, 1.5 s apart, in each of the Tuning_Takes and Held_Out_Takes.
8. THE harness SHALL replay a Head_Sample JSON sequence with a Fixture through the Head_Pointer and Fusion functions under Node, without a camera and without a browser probe.
9. THE Evaluator SHALL label Proxy_Fixture reports `proxy`, THE Gate_Script SHALL treat them as regression evidence only, and WHILE no `owner` Fixture exists, THE Gate_Script SHALL write the Owner_Acceptance_Verdict PENDING, which SHALL be PASS only when R5.3–R5.5 hold on `owner` Fixtures.

### Requirement 6: DSP parity, gate evidence and credits

**User Story:** As the owner, I want the DSP to match the validated spike, every task to carry a real verdict and borrowed ideas to be credited, so that "done" means the gate passed.

**Priority:** P0

#### Acceptance Criteria

1. WHEN the DSP_Library computes the Parity_Fixture, THE maximum absolute difference per coefficient c1..c12 from the Spike_Reference SHALL be at most 1e-5 (spike measured 4.2e-6), and IF it is exceeded, THEN THE test SHALL fail and report Frame index, coefficient index and both values.
2. FOR ALL sample streams, THE streaming Framer path SHALL produce the same MFCC_Vectors as the whole-signal path (streaming-equivalence property).
3. THE DSP_Library SHALL export sample rate 16000, frame 400, hop 160, pre-emphasis 0.97, FFT 512, 26 filters and 12 coefficients, and a unit test SHALL assert each.
4. WHEN the Gate_Script runs for a top-level task, THE Gate_Script SHALL scope checks to the paths the task owns, reject `any` in owned `src` paths, write a verdict JSON to `docs/evidence/gates/`, and return READY for an implementation task only when its paired tests exist and pass.
5. WHEN a sub-agent stops, THE SubagentStop hook SHALL run the fast tests and append to the Kiro ledger, and WHEN a task completes, THE orchestrator SHALL run the Gate_Script for it.
6. WHILE `docs/evidence/demo/` holds no PNG exported by the Voice_Studio in an owner session, THE Gate_Script SHALL report the submission gate PENDING, and SHALL report READY only when one exists and the R16 checks pass. THE Gate_Script SHALL print the Owner_Acceptance_Verdict, and the write-up SHALL claim R5.3–R5.5 only when it is PASS.
7. THE Web_App SHALL re-implement, not copy, the ideas taken from Tokk (YIN voicing, noise floor, d² rejection), Meyda (spectral flatness) and Tracky Mouse (angle range, leash) (all MIT), SHALL carry a credit comment naming repository and licence on each such function, and `design.md` SHALL list them as "re-implemented, credited"; a static check SHALL fail when a function marked as borrowed lacks the comment.

### Requirement 7: Screens and cursor

**User Story:** As a user, I want a Calibrate screen and a Voice Studio with a cursor that follows my head, so that I can reach large targets.

**Priority:** P0

#### Acceptance Criteria

1. THE Web_App SHALL provide two Screens, Calibrate & Check and Voice Studio, and SHALL fit each in the viewport without scrolling at 1366 × 768 px (proposed).
2. WHEN a Head_Sample arrives, THE Web_App SHALL set the cursor to the Head_Pointer output clamped to the stage (clamp property), SHALL keep it unchanged while the pose is unchanged, and SHALL draw it as a visible marker.
3. THE Voice_Studio SHALL display targets of at least Min_Target_Px width and height, and SHALL mark a target hovered while the cursor is inside it.
4. WHILE a Profile is loaded and camera and microphone are live, THE Web_App SHALL drive the cursor on every Screen without a new calibration.

### Requirement 8: Command routing, menu and fixed controls

**User Story:** As a user, I want one confirm verb, one menu and visible buttons, so that every action has a short path and a fallback.

**Priority:** P0

#### Acceptance Criteria

1. WHEN a PLACE Command_Event occurs, THE Web_App SHALL act at its Latched_Position: activate the Menu cell, button or dock target there, or place a point on the canvas (R9).
2. WHEN a MENU Command_Event occurs with the Menu closed, THE Web_App SHALL open the Menu next to the cursor.
3. WHEN PLACE activates a Menu cell, THE Web_App SHALL apply it (Tool, colour, width, Export PNG or Recentre) and keep the Menu open except after a Tool, Export PNG or Recentre cell.
4. WHEN a CANCEL Command_Event occurs, THE Web_App SHALL close the Menu if open, otherwise discard the pending preview, otherwise perform one Undo.
5. THE Voice_Studio SHALL provide the Fixed_Controls, each at least Min_Target_Px and with the same effect as the matching Command, and SHALL keep them and all Menu cells operable by pointer and keyboard at any time, including without a camera.
6. WHEN Pause is activated, THE Web_App SHALL enter Rest_State and show it as text.
7. WHEN a Command_Event occurs or a candidate is rejected, THE Web_App SHALL display the Command or the Rejection_Reason as text (A1) with a one-sentence action naming the Chosen_Word: for `unknown-sound` that the sound was not recognised and which word to say again, for `ambiguous` that the sound was close to another Command's Chosen_Word and should be said more clearly, and for `inconsistent-take` the message of R1.18.
8. THE Web_App SHALL place Stop Camera and Mic at least one Min_Target_Px from every other target.

### Requirement 9: Voice Studio drawing

**User Story:** As a user, I want to draw lines and circles with two points and a live preview, and undo them, so that I can make a card without hands.

**Priority:** P0

#### Acceptance Criteria

1. WHEN the Voice_Studio opens and after every committed shape, THE Voice_Studio SHALL select Tool Move, Phase Move, and draw nothing while the Tool is Move.
2. WHEN a Menu cell selects Line or Circle, THE Voice_Studio SHALL set that Tool with Phase Armed and show Tool and Phase as text.
3. WHILE the Phase is Armed, WHEN PLACE occurs on the canvas, THE VoiceDraw SHALL set point A (Line start, Circle centre) at the Latched_Position and set Phase Preview.
4. WHILE the Phase is Preview, THE VoiceDraw SHALL draw on a separate layer a segment from A to the cursor (Line) or a circle of radius equal to that distance (Circle), updated every Head_Sample.
5. WHILE the Phase is Preview, WHEN PLACE occurs at a Latched_Position at least Shape_Min_Px (40 CSS px, proposed) from A, THE VoiceDraw SHALL commit one Operation with B there, clear the preview and select Tool Move, and IF PLACE occurs within Shape_Min_Px, THEN THE VoiceDraw SHALL commit nothing and keep the preview.
6. WHILE the Menu is open in Preview, THE VoiceDraw SHALL keep A and freeze the preview. A colour or width cell SHALL keep A, and a Tool cell SHALL discard A.
7. IF the cursor is outside the canvas in Preview, THEN THE VoiceDraw SHALL accept no point B and keep A until the cursor returns or the preview is cancelled.
8. WHEN Undo occurs, THE VoiceDraw SHALL remove the most recent Operation, leave the canvas unchanged if none exists, and FOR ALL n committed Operations followed by n Undos SHALL show the blank canvas (undo property).
9. WHEN a colour or width is applied, THE Voice_Studio SHALL use it only for Operations committed afterwards and show colour name and width as text. THE Web_App SHALL offer eight preset colours (Pumpkin `#EA580C`, Violet `#7C3AED`, Green `#16A34A`, Ink `#1B1B1F`, Red `#DC2626`, Blue `#2563EB`, Yellow `#CA8A04`, Pink `#DB2777`) and two preset widths, each with a text name, and no free entry.
10. WHEN Export PNG is applied, THE VoiceDraw SHALL create a PNG in the browser from the committed Operations without cursor, preview, Menu, HUD or Tuning_Panel, show "Saved <filename>" for at least 3 s, and the decoded pixels SHALL equal the canvas pixels (round-trip property).
11. IF a Command or control cannot apply in the current Phase, THEN THE Voice_Studio SHALL leave the drawing unchanged and show the reason as text.
12. THE Draw model SHALL support a Rect Operation whose points A and B are opposite corners; Rect is created by spoken commands (R22) and by the two-point tool armed by a spoken shape without size.

### Requirement 10: Voice-Rest mode

**User Story:** As a user whose voice is tired, I want a silent mouth open-and-close to replace "ah", so that I can keep drawing without voicing.

**Priority:** P0

#### Acceptance Criteria

1. THE Web_App SHALL offer a visible Input_Mode control, keep exactly one mode active and show it as text.
2. WHILE the Input_Mode is Voice_Rest, THE Web_App SHALL ignore voice Command_Candidates and use the microphone only as a local veto, and WHILE it is Voice, THE Web_App SHALL ignore Jaw_Gestures. WHILE the Input_Mode is Voice_Rest, THE Web_App SHALL not act on ASR results.
3. WHEN the user first selects Voice_Rest, THE Calibration_Wizard SHALL record three comfortable mouth openings and store the jawOpen Comfortable_Amplitude, with Arm_Fraction 50% and Reset_Fraction 25% (initial), and WHILE this recording is missing, THE Web_App SHALL emit no mouth Command_Event.
4. WHEN a Jaw_Gesture completes (above the arm level for 250–600 ms, then below the reset level for at least 100 ms), THE Web_App SHALL emit one PLACE Command_Event with source mouth and onset at the arm crossing.
5. IF a voiced sound occurs from Veto_Lead_Ms (300, initial) before the onset until the closing, or the face is lost, or the head leaves the Work_Zone, or an opening exceeds 600 ms, THEN THE Web_App SHALL cancel the candidate, and an over-long opening SHALL stay rejected until the next closing.
6. WHILE a Jaw_Gesture candidate is open, THE Web_App SHALL display a progress ring, and on rejection the Rejection_Reason as text.
7. WHILE the Input_Mode is Voice_Rest, THE Fixed_Controls Menu, Undo and Cancel SHALL provide MENU, Undo and CANCEL, and WHEN the mode changes or the app pauses, THE Web_App SHALL clear the candidate history.

### Requirement 11: Halloween theme

**User Story:** As a user and judge, I want a readable Halloween look that tells the revival story.

**Priority:** P0 (criterion 5 is P1)

#### Acceptance Criteria

1. THE Theme SHALL define colour tokens for every Screen and a decorative Halloween layer that is `aria-hidden` and excluded from contrast pairs and the PNG.
2. THE Theme SHALL provide contrast of at least 4.5:1 for normal text and 3:1 for large text and for the cursor, targets, focus indicators, every preset colour against the canvas, and both device indicators (WCAG 2.x AA), and a Vitest check SHALL fail when any declared pair is below its ratio.
3. THE Resurrection_Header SHALL display "revives the University of Washington Vocal Joystick, Bilmes et al. 2005–2011, in your browser, no install" on every Screen.
4. THE Web_App SHALL convey gate, Tool, Phase, Input_Mode and device state in text as well as colour, at least 16 px.
5. [P1] WHERE the system requests reduced motion, THE Theme SHALL disable decorative animation.
6. THE `theme/` module SHALL import nothing from the audio pipeline, the DSP_Library or the Vision_Library, and a static check SHALL fail on any such import.

### Requirement 12: Privacy and device ownership

**User Story:** As a user, I want my voice and face to stay on my device and the devices on only when I choose.

**Priority:** P0

#### Acceptance Criteria

1. THE Web_App SHALL be static files with no server component, AWS service, backend call, analytics, telemetry or account, and SHALL serve all scripts, styles, fonts, images, wasm and models from its own origin.
2. WHEN the page loads, THE Web_App SHALL not call `getUserMedia`, and SHALL call it for audio and video only after one pointer or keyboard gesture on the start control, then begin calibration at once if no Profile exists.
3. WHILE a stream is active, THE Web_App SHALL display the Mic_Indicator ("Microphone live"), the Camera_Indicator ("Camera live") and Stop Camera and Mic on every Screen.
4. THE Web_App SHALL own one microphone stream, one camera stream and one audio context, not restarted by navigation.
5. WHEN Stop Camera and Mic is activated or the page closes, THE Web_App SHALL stop all tracks, close the audio context and the Vision_Runtime and remove both indicators.
6. IF permission is denied or a device is missing, THEN THE Web_App SHALL name the cause, start no capture for that device and keep the Fixed_Controls operable.
7. THE Web_App SHALL keep audio, MFCC_Vectors, camera frames, landmarks and Head_Samples in memory only, and store only the Profile (A1: including its Chosen_Words and Templates, which are CMN c1..c12 sequences and not audio) and interface settings in browser storage, with one exception (R25, owner-authorised 2026-12-01): the user's project document and its recovery copy, which hold drawing content only, under the keys of R25.8 and R25.11.
8. THE Web_App SHALL display a notice that it is not a medical device and makes no clinical or efficacy claim.

### Requirement 13: Head pointer

**User Story:** As a user, I want the cursor to follow where my head points without jitter, so that I can aim without hands.

**Priority:** P0 (criterion 8 is P1)

#### Acceptance Criteria

1. WHEN the Vision_Runtime runs, THE Head_Tracker SHALL deliver one Head_Sample per camera result from the facial transformation matrix and blendshapes of one face in VIDEO mode at 640 × 480, 30 fps (initial), stamped with the capture time when the browser provides it, otherwise with the frame time and the proxy offset recorded.
2. WHEN frames arrive faster than inference completes, THE Head_Tracker SHALL process the newest frame and drop older ones.
3. THE Head_Pointer SHALL map the angle from the Neutral_Pose to an absolute stage position: yaw from −Yaw_Range_Deg to +Yaw_Range_Deg (22°, initial) across the stage width, and pitch from +Pitch_Up_Deg (10°, initial) at the stage top to −Pitch_Down_Deg (14°, initial) at the stage bottom, so that the Neutral_Pose maps to the horizontal centre and to 41.7% of the stage height from the top (10 / 24), 8.3 percentage points above the vertical centre. THE Head_Pointer SHALL filter yaw and pitch in degrees with a One Euro filter (One_Euro_Min_Cutoff_Hz 0.5, One_Euro_Beta 0.05, derivative cutoff 1 Hz, all initial) and accumulate no displacement.
4. FOR ALL histories, THE Head_Pointer SHALL give the same position for the same input (purity), the anchor of criterion 3 for a history of constant Neutral_Pose samples, a position inside the stage, and a horizontal position that does not decrease as yaw increases (monotonicity property).
5. WHILE the cursor is within Magnet_Px (24 CSS px, initial, never above 24) of a hovered Menu cell or button centre, or the preview point, THE Web_App SHALL snap to that centre, and on the free canvas SHALL use continuous coordinates.
6. IF no Head_Sample with faceFound arrives for 120 ms, THEN THE Web_App SHALL lock all Command sources and hold the position, and IF none arrives for 500 ms, THEN THE Web_App SHALL enter Rest_State, and both timers SHALL count only after the first Head_Sample with faceFound following the start of the streams (start-up grace).
7. IF the head leaves the Work_Zone (Turn_Lock_Deg 28°, initial), THEN THE Web_App SHALL lock commands at once, and IF it stays out for 1 s, THEN THE Web_App SHALL enter Rest_State and discard the preview.
8. [P1] WHEN the face returns to the Work_Zone and stays stable for 1 s in Rest_State, THE Web_App SHALL take a new Neutral_Pose and log the pitch difference to the previous one.
9. WHEN the Recentre cell is applied, THE Web_App SHALL take a new Neutral_Pose after the user looks at the screen centre for 1 s.
10. THE Head_Pointer SHALL be a pure function of the Head_Sample history testable under Node by replaying Head_Sample JSON, and THE Web_App SHALL display yaw, pitch and faceFound as text.
11. WHEN Owner_Test T1 runs a 60 s steady window with camera and microphone live, THE Web_App SHALL produce at least 24 camera results/s and 98 audio Frames/s, a p95 video inference of at most 25 ms and at most 3 stalls over 50 ms (proposed).
12. THE Head_Pointer SHALL start at the first filtered target and move the displayed position only when the filtered target is more than Leash_Px (4 px, initial) away, then along the line toward it until the distance equals Leash_Px, and FOR ALL histories the distance between the displayed position and the filtered target SHALL not exceed Leash_Px after each update (leash property). WHILE the Head_Pointer is Settled (R23), the displayed position SHALL stay frozen and the leash property applies only while Moving.
13. IF the distance between the landmarks 33 and 263 is below Min_Iod_Px (36 px at 640 × 480, initial), THEN THE Head_Tracker SHALL report faceFound false for that result.
14. WHILE no Head_Sample with faceFound has arrived since the streams started, THE Web_App SHALL lock all Command sources and display "waiting for face" as text.

### Requirement 14: Command burst and fusion

**User Story:** As a user, I want a short sound plus a mouth movement to issue exactly one command where I was pointing, so that speech, rain and head shake do not cause wrong actions.

**Priority:** P0

#### Acceptance Criteria

1. WHEN a Burst ends after End_Silence_Ms (60, initial), THE Command_Detector SHALL evaluate it only if the Voice_Gate was closed for Pre_Silence_Ms (300) before onset, and SHALL reject the whole Burst when its voiced duration is below Min_Burst_Ms (120) or above Max_Burst_Ms (400) (initial); (A1) WHILE the Profile has Templates, Max_Burst_Ms SHALL equal ENROLL_BURST_MAX_MS (700), so that a Burst is judged by the length limit under which it was enrolled.
2. WHILE the Profile has no Templates (Gaussian_Fallback), WHEN a Burst has an accepted duration and passes R4.5, THE Command_Detector SHALL (A1) label it by the majority argmax class of its Voiced_Frames and accept the label only if at least 60% vote for it and the mean posterior is at least 0.75 (initial), and SHALL reject the Burst as unknown-sound (was unknown-d2) when the mean Mahalanobis d² of its Voiced_Frames to the winning class exceeds D2_Factor (1.5, initial) times that class's stored 95th percentile. WHILE the Profile has Templates, THE Command_Detector SHALL label and accept a Burst as R20 states.
3. IF the face is invalid at onset or at commit, or no mouth channel moves within [onset − 200 ms, onset + 200 ms], THEN THE Fusion SHALL reject the candidate with a Rejection_Reason.
4. WHEN the Command is PLACE (A1; was: the label "ah"), THE Fusion SHALL require a jawOpen peak of at least Channel_Motion_Fraction (25%, initial) of the jawOpen Comfortable_Amplitude, and for either other Command movement of that size on at least one of jawOpen, mouthStretch and mouthPucker.
5. FOR ALL candidates, THE Web_App SHALL emit exactly one Command_Event per accepted candidate and none per rejected one (one-event property).
6. THE Fusion SHALL take the Latched_Position from the Position_History (1 s, initial) at onset minus Latch_Lead_Ms (100, initial; swept at 0, 100 and 150 ms in T3), keep it displayed until acceptance or rejection (at most 100 ms longer), record raw and latched positions in the Command_Event, and reject the candidate if the history holds no valid sample or the Screen, Input_Mode or an input stream changed.
7. WHEN a Command_Event is emitted, THE Web_App SHALL lock every Command source for Command_Lockout_Ms (400, initial) and require the Voice_Gate to close before the next candidate.
8. THE Command_Detector SHALL live in the DSP_Library and the Fusion in the Vision_Library, each a pure function of its inputs.
9. WHEN Owner_Test T3 runs 12 clicks per mode on 24 CSS px targets (4 at the centre, 4 within 2° of the lower pitch limit, 4 within 2° of the upper pitch limit), THE Web_App SHALL hit at least 11/12 per mode and at least 3/4 in each of the three ranges, with a median commit error of at most 12 px from the target centre, a p95 drift caused by issuing the command of at most 24 px on head-held trials, and a p95 distance from the pre-command aiming position to the commit point of at most 10 px (proposed).
10. THE Command_Detector and the Fusion SHALL tag every rejected candidate with exactly one Rejection_Reason from the closed set low-energy, unvoiced, flat-spectrum, unknown-sound (A1; replaces unknown-d2), ambiguous (A1), inconsistent-take (A1, raised only by the Calibration_Wizard during Enrollment, never at runtime), too-short, too-long, pre-silence, low-confidence, no-mouth, face-invalid, locked-out, mode-changed, not-calibrated-sound, choosing the first failing check in the order documented in `design.md`.

### Requirement 15: Voice-load HUD

**User Story:** As a user, I want to see how much I use my voice, so that I can switch to Voice-Rest before it tires.

**Priority:** P0

#### Acceptance Criteria

1. WHILE the Input_Mode is Voice, THE Web_App SHALL display the seconds of open Voice_Gate per minute and the voice Commands per minute over the latest 120 s of Active_Time (initial).
2. WHEN voice Commands exceed 10 per minute or the Voice_Gate is open more than 10% of Active_Time (initial), THE Web_App SHALL display a soft warning and a control that switches to Voice_Rest, and SHALL switch the mode only on a user action.
3. THE Web_App SHALL describe the HUD as a voice-use indicator that includes ordinary speech and its figures as interface conventions, not a safety threshold.

### Requirement 16: Self-hosted vision library and zero-egress proof

**User Story:** As a user and the owner, I want proof that nothing derived from camera or microphone leaves the page.

**Priority:** P0

#### Acceptance Criteria

1. THE Web_App SHALL serve the Vision_Runtime wasm and model from its own origin, pin `@mediapipe/tasks-vision` to one exact version and add no other runtime dependency except `vosk-browser` 0.0.8 (Apache-2.0) and the Vosk Vietnamese model `vosk-model-small-vn-0.4` (Apache-2.0), both self-hosted under `/vendor/vosk/` and fetched only from the app's own origin (R22.8).
2. THE Web_App SHALL ship the Vision_Runtime with its usage logger removed by a documented local patch, and a static check on the production bundle SHALL fail when `odml.pa.googleapis.com` or any other non-same-origin URL appears in the Vision_Runtime output.
3. THE Web_App SHALL enforce the Content-Security-Policy directives `connect-src 'self' blob:` and `script-src 'self' 'wasm-unsafe-eval'`, and a test SHALL assert them on the served production build.
4. WHEN a Playwright test runs the production build (`vite preview`) in Chromium with the fake-device flags of `tech.md`, keeps camera and microphone live for at least 60 s of steady operation, then activates Stop Camera and Mic and closes the page, THE test SHALL record zero requests to a non-same-origin host and zero requests carrying audio samples, MFCC_Vectors, frames, landmarks, Head_Samples, classes, Profile data, drawings, tuning values or logs, and SHALL report CSP violations and failed requests separately.
5. IF R16.2, R16.3 or R16.4 fails, THEN THE Gate_Script SHALL not return READY for the submission gate.
6. THE Web_App SHALL display a notice that the vision library's usage metrics are removed by a local patch and no request leaves the origin, and `design.md` SHALL state that the pinned version's behaviour is verified by R16.4, not assumed from upstream issue #6407 (cited user report on v1.2.2).

### Requirement 17: Owner trial log

**User Story:** As the owner, I want a local record of candidates and positions, so that I can tune thresholds from my own session.

**Priority:** P0

#### Acceptance Criteria

1. WHILE a session runs, THE Web_App SHALL keep in memory a log of Command_Candidates, Command_Events, raw and committed positions, hit or miss, gate-open durations, Rejection_Reasons, Tuning_Panel changes and the audio–video offset, with no audio samples or video frames.
2. WHEN the owner activates export-log, THE Web_App SHALL save the log as a local JSON file and send it nowhere.
3. THE harness SHALL replay a log with its Head_Sample sequence to recompute the commit position under Latch_Lead_Ms 0, 100 and 150 ms.

### Requirement 18: Tuning panel

**User Story:** As the owner, I want to change the named constants live and see the effect, so that I can tune the pointer and the audio gate on my own room in minutes.

**Priority:** P0

#### Acceptance Criteria

1. THE Web_App SHALL provide a collapsible Tuning_Panel, collapsed by default, on the Calibrate & Check and Voice Studio Screens, excluded from the PNG and operable by keyboard with a text label and value on every control.
2. THE Tuning_Panel SHALL provide sliders for Yaw_Range_Deg (15–35°), Pitch_Up_Deg, Pitch_Down_Deg, One_Euro_Min_Cutoff_Hz (0.1–2), One_Euro_Beta (0–0.2), Leash_Px (0–10), Magnet_Px (0–24), Energy_Open_dB, Energy_Hyst_dB, Yin_Open_Score, Yin_Hold_Score, Voiced_Frac_Min, D2_Factor, D_REJECT_FACTOR (A1) and MARGIN_FACTOR (A1), and a toggle for the Sfm_Veto, with ranges for unspecified sliders documented in `design.md`.
3. WHEN a control changes, THE Web_App SHALL apply the new value on the next Head_Sample or Frame and append {tMs, name, old, new} to the R17 log.
4. WHEN the reset control is activated or the page loads, THE Tuning_Panel SHALL restore every constant to its initial value, and THE Web_App SHALL persist no tuning value.
5. THE Tuning_Panel SHALL show the two-step One Euro procedure as text: hold still and lower One_Euro_Min_Cutoff_Hz until jitter stops, then move fast and raise One_Euro_Beta until the lag is acceptable.

### Requirement 19: Robustness test

**User Story:** As the owner, I want a guided 10-minute test with pass or fail per step, so that I know the gate and pointer survive rain, keys and speech before I trust them.

**Priority:** P1

#### Acceptance Criteria

1. THE Web_App SHALL provide on the Calibrate & Check Screen a Robustness_Test of six guided steps with counters, with at most 10 min (proposed) of test time, showing PASS or FAIL per step and the three most frequent Rejection_Reasons observed.
2. WHEN RT1 records 120 s of the room as it is (rain or fan running) with no user action, THE Web_App SHALL emit 0 Command_Events.
3. WHEN RT2 records 15 s of keyboard typing, THE Web_App SHALL emit 0 Command_Events.
4. WHEN RT3 records 60 s of reading aloud, THE Web_App SHALL emit at most 1 Command_Event.
5. WHEN RT4 records 10 repetitions of the Chosen_Word of each Command (A1; were "ah", "ee" and "oo"), THE Web_App SHALL emit exactly one correct Command_Event for at least 9 of 10 sounds in each class.
6. WHEN RT5 records 10 s with the head held still on a target, THE Web_App SHALL keep the displayed cursor within 3 px (p95) of its median displayed position.
7. WHEN RT6 asks for the head turned to the lower stage edge and four repetitions of the Chosen_Word of PLACE (A1; was "ah"), THE Web_App SHALL accept at least 3 of 4.

### Requirement 20: DTW template matcher and rejection reasons

**User Story:** As a user, I want the app to recognise the exact word I enrolled and to refuse a different one, so that a wrong word never becomes a command.

**Priority:** P0

#### Acceptance Criteria

1. THE DSP_Library SHALL provide the DTW_Distance (DTW_BAND 0.2, initial) as a pure function, and FOR ALL pairs of non-empty sequences of c1..c12 vectors it SHALL return a finite value that is non-negative, symmetric, and zero for identical sequences (DTW property).
2. WHILE the Profile has Templates, WHEN a Burst has an accepted duration and passes R4.5, THE Template_Matcher SHALL compute CMN of its c1..c12 sequence and for each Command the Command_Distance, which is the DTW_Distance to the nearest Template (Match_K 1, initial) or the mean over the Match_K nearest Templates, with Match_K 1 or 2 chosen on Tuning_Takes.
3. WHEN the Trainer builds a Command, THE Trainer SHALL compute the Leave_One_Out_Distance of each accepted Template and store, as the Reject_Threshold basis, their 95th percentile (nearest rank), and THE Template_Matcher SHALL use Reject_Threshold = that basis × D_REJECT_FACTOR (1.5, initial).
4. WHEN the nearest Command has a Command_Distance above its Reject_Threshold, THE Template_Matcher SHALL reject the candidate as `unknown-sound`.
5. WHEN the nearest Command passes criterion 4 and the second-nearest Command_Distance is below MARGIN_FACTOR (1.2, initial) × the nearest, THE Template_Matcher SHALL reject the candidate as `ambiguous`, and otherwise SHALL accept it with the nearest Command as label.
6. THE Command_Detector SHALL keep the voicing, energy, burst-duration, mouth, one-event and lockout checks of R4, R14.1 and R14.3–R14.7 unchanged when it uses the Template_Matcher, and SHALL place `unknown-sound` and `ambiguous` (in that order) at the position of `unknown-d2` in the order documented in `design.md`.
7. THE DSP_Library SHALL keep the Gaussian_Fallback for Profiles without Templates and SHALL not remove it before the Gate_Script reports the unit and property tests of the DTW_Distance and the Template_Matcher passing.
8. THE Template_Matcher, the DTW_Distance and the Enrollment checks of R1.16–R1.19 SHALL live in the DSP_Library as pure functions with no DOM access, and no Template, Chosen_Word or CMN sequence SHALL leave the device (R12.1, R16.4).
9. THE D_REJECT_FACTOR, MARGIN_FACTOR, Match_K, DTW_BAND, CONSIST_FACTOR, CONSIST_ABS and DISTINCT_FACTOR SHALL be swept on Tuning_Takes and frozen before Held_Out_Takes are scored, and `design.md` SHALL list each with value and tuning step.
10. FOR ALL candidates, THE Template_Matcher SHALL return exactly one of an accepted Command, `unknown-sound` or `ambiguous` (one-outcome property), and FOR ALL runs on the same Profile and candidate SHALL return the same outcome (determinism property).

### Requirement 21: Profile schema version 3

**User Story:** As a user, I want my chosen words and my verification result to be kept on this device, so that I do not repeat the setup at every visit.

**Priority:** P0

#### Acceptance Criteria

1. THE Profile_Store SHALL save a schema version 3 Profile that holds, for each Command, the Chosen_Word, the Templates (each a sequence of c1..c12 vectors), the Intra_Distance and the Reject_Threshold basis, alongside all schema version 2 fields (Gaussian parameters, per-class d² percentile, Silence_Level, Neutral_Pose, mouth baselines, Comfortable_Amplitudes, flags), and the verified flag of R2.10.
2. FOR ALL byte strings and values supplied to the Profile parser, THE Profile parser SHALL return either a Profile or a typed error and never throw (parse-totality property).
3. IF a schema version 3 Profile has a Command with fewer than ENROLL_MIN_CONSISTENT Templates, a Template with a vector length other than 12 or a non-finite value, an empty or duplicate Chosen_Word, or a verified flag that is not boolean, THEN THE Profile parser SHALL return a typed error naming the field, and THE Web_App SHALL handle it as R1.11 states.
4. WHEN the Profile parser reads a schema version 2 Profile, THE Web_App SHALL load it without change as a Gaussian_Fallback Profile and SHALL not rewrite it in the stored form until the user completes a new calibration.
5. THE Profile_Store SHALL keep the serialization of the Profile free of audio samples and camera data, and THE delete-profile control of R1.12 SHALL remove Chosen_Words and Templates with the rest of the Profile.

### Requirement 22: Spoken parameterised commands (Words mode)

**User Story:** As a user who cannot use my hands, I want to say short Vietnamese commands such as "hình vuông bốn phân" so that a shape of that size appears where I am pointing, without placing a second point.

**Priority:** P0

#### Acceptance Criteria

1. THE Words_Mode SHALL run a local ASR restricted to the closed vocabulary `VOICE_VOCABULARY` plus `[unk]`, and SHALL be mutually exclusive with voice Burst commands: WHILE Words_Mode is enabled, voice Burst Command_Events SHALL not act.
2. THE pipeline SHALL be layered: ASR text → `parseVoiceCommand` (pure, rule based, no execution) → `sizedShape` / colour validation → the session reducer `spoken` event, which applies changes only through the same operations as toolbar actions. No model output SHALL execute an action directly.
3. THE parser SHALL accept the grammar of debate §2.4 (shapes with optional sizes, Vietnamese numbers 0–999 with `phẩy`/`chấm` decimals and `rưỡi`, units cm/mm/px with cm as default, colours, undo/redo/cancel, place, hold/release) and SHALL refuse with exactly one reason from {empty, unknown, ambiguous, missing-dimension, bad-number}.
4. WHEN a sized shape is recognised, THE Web_App SHALL create exactly one Operation centred at the Latched_Position (Tracking) or the held point (Held) with the current ink style, as one undo step.
5. WHEN a shape is recognised without a size, THE Web_App SHALL enter Preview with A at the latched point; the next PLACE sets B (D-19).
6. Document units: 1 cm = 96 / 2.54 CSS px (CSS absolute units); sizes below 0.2 cm or above the canvas diagonal, or a centre outside the canvas, SHALL be rejected with the limit shown as text. The UI SHALL label sizes "cm theo bản vẽ" (not physical screen size).
7. THE Latched_Position of an utterance SHALL be the pointer position at the start time of its first recognised word minus Latch_Lead_Ms, from a pointer history of at least 5 s; live tracking SHALL not freeze during speech.
8. Out-of-grammar or low-confidence speech (word confidence < 0.5 → `[unk]`) SHALL not act and SHALL not show an error (normal conversation stays silent); other refusals SHALL show what was heard and why, as text.
9. THE ASR, its model and all audio SHALL stay in the browser (R12); the model loads from the app origin only.
10. Anti-chatter (spike: grammar decoding maps ordinary speech onto command words with confidence up to 0.98): command heads SHALL be full phrases ("hình vuông", "màu đỏ"); "thôi", "bỏ", "đặt", "chấm", "trở lại" and bare "đường"/"vuông"/"tròn"/colour names SHALL not be commands; only [unk] and the prefix words vẽ, cho, tôi, một, cái, hãy, chọn, đổi, sang may precede the head; several command words in one utterance SHALL be refused silently.
11. Fast path: Vosk's own endpoint fires 1.0–1.3 s after speech (measured, Chromium WASM). A complete command in the partial result SHALL act after Fast_Quiet_Ms (150 ms) of quiet for one word or Full_Quiet_Ms (350 ms) for more; a shape without size SHALL wait for the final result; the final result SHALL not act a second time.
12. ASR audio SHALL be fed only in Voice Studio, availability live and Input_Mode Voice.
13. Build: vendor files SHALL match `public/vendor/SHA256SUMS`; the model archive is built deterministically by `scripts/fetch-vosk.sh`.

### Requirement 23: Adaptive settle (head pointer)

**Priority:** P0

#### Acceptance Criteria

1. THE Head_Pointer SHALL enter Settled when the One Euro velocity magnitude stays below Settle_Speed_In (2 °/s) for Settle_Ms (150 ms), freezing the filtered pose; it SHALL leave Settled when the filtered pose moves more than max(Settle_Radius_Min 0.2°, Settle_Sigma_K 3 × σ) from the frozen pose or the speed exceeds Settle_Speed_Out (5 °/s), where σ² is an EWMA (α 0.02) of the raw − filtered residual learned only while slow (all initial, T3).
1a. Entering Settled SHALL also require convergence: the EWMA (α 0.2) of the signed raw − filtered residual is at most max(0.03°, 0.5 σ), so the pointer never freezes while the One Euro filter still lags behind a large move.
1b. Property budget: settle SHALL add at most 0.5 px of lag over the same filter without settle (Day-1 itself is ~3.5 px from the target 700 ms after a 10° move; that is One Euro lag, unchanged here).
2. On leaving Settled the displayed position SHALL glide to the live target within Settle_Glide_Ms (120 ms).
3. THE settle stage SHALL be a pure function of the Head_Sample history (R13.10) and SHALL be disabled when its params are absent.
4. [Owner test T-head] key T SHALL record 60 s of raw Head_Samples to a local JSON download; final thresholds are set from this trace, not from synthetic data.

### Requirement 24: Interaction arbitration

**Priority:** P0

#### Acceptance Criteria

1. Input modes: Sounds (Burst commands, existing), Words (R22), Voice_Rest (R10); exactly one active.
2. Priority: safety locks (face lost, Work_Zone exit) > cancel > other commands; at most one command per utterance; Command_Lockout_Ms applies after any command.
3. Spoken shape, colour and undo SHALL work in Tracking and Held; in Rest, SafetyHold and Inactive they SHALL not act.
4. Voice words for Rest/resume, clear-all and fine mode are out of scope for 2026-12-05.

### Requirement 25: Project files (save, open, autosave)

**User Story:** As a user, I want to save my drawing to a file, open it again, and find my last drawing after a reload, so that my work survives a closed tab without an account or a server.

**Priority:** P0 (owner-authorised 2026-12-01, `docs/spec-debate/v6/DECISION-project-files.md`. R22 is already Words mode, so this requirement takes the next free ID.)

#### Acceptance Criteria

1. THE Web_App SHALL represent a saved canvas as one UTF-8 JSON document, `ProjectDocument` = {format "ghostbrush", version 1, canvas {width, height}, draw {ink: ProjectInk}} with the file suffix `.ghostbrush.json`. `ProjectInk` = {operations, colour, widthPx, shapeAssist?, symmetry?}, where `operations` are the committed `draw.ink.operations` of the model in `apps/web/src/model/index.ts`, including the optional fields `control`, `points`, `vertices`, `rawStroke`, `assistName`, `flipX` and `pairId` that existing editing relies on. `colour` and `widthPx` are the current style; `shapeAssist` and `symmetry` are the current settings. The document SHALL NOT contain `draw.phase`, the history or redo stacks (both are rebuilt from `operations` on load), the overlay, the layout, a draft, audio, video, landmarks, Head_Samples, Profile, Templates, Chosen_Words, tuning values, logs, the cursor, or Menu state.
2. WHEN Save Project is activated, THE Web_App SHALL validate the document against criterion 6, offer it as a download named `<name>.ghostbrush.json`, and show "Download started" as text. It SHALL NOT show "Saved", because the browser decides where the file is stored.
3. WHEN Open Project receives a file, THE Web_App SHALL check its byte size against criterion 6 before parsing, then parse and validate the whole document before changing anything. The checks, in order, are:
   (a) `format` is "ghostbrush" and `version` is 1; any other version is rejected;
   (b) `canvas.width` and `canvas.height` are finite and greater than 0;
   (c) `ink.colour` is one of the R9.9 colour presets, and `ink.widthPx` is one of 3, 8, 16, 32;
   (d) `shapeAssist` and `symmetry`, when present, are booleans;
   (e) each Operation `tool` is a Tool that can be committed: Line, Circle, Rect, Square, Free, ErasePen, Curve, or one of the stamp ids in `STAMP_TOOLS`. `EraseShape` is rejected because production deletes shapes by removal, not by an Operation. Phase names and Move are rejected;
   (f) geometry per tool: `a` and `b` are finite points for every Operation; `control` is required and finite for Curve; `points` holds at least 3 finite points for Free and ErasePen; `vertices`, when present, holds at least 3 finite points; `flipX` is a boolean, and `pairId` is a non-negative integer;
   (g) `ErasePen` width is one of the presets, which covers the production rule `max(16, width)`;
   (h) unknown keys on an Operation are rejected;
   (i) `rawStroke` is allowed only at nesting depth 1 (criterion 6), and the record it holds must pass checks (e) to (h) without its own `rawStroke`.
   IF any check fails, THEN THE Web_App SHALL change nothing and show the failing field path as text, for example `draw.ink.operations[3].tool`.
4. WHEN a valid document is opened, THE Web_App SHALL first write the current drawing to the recovery snapshot (R25.11). IF that write fails, THEN the open SHALL stop without any change. Then THE Web_App SHALL dispatch `load-project` with the validated `DrawState` (`phase` Move). The reducer SHALL:
   (a) set the imported `draw.ink` and Phase Move;
   (b) rebuild the history from the imported operations, so the imported final shape is the newest history entry and one Undo removes it through the normal undo path. Redo is cleared;
   (c) close the overlay, the History panel and any preview;
   (d) clear the pending `centre` and `export` tags. The pending `media` and `profile` tags are kept, so a running camera or microphone start or stop still resolves;
   (e) advance the context, so every delayed command and timer issued before the load is ignored.
   `load-project` SHALL work while the camera is off, in any availability state, and from the startup or calibration screen without starting the camera or microphone. It does not depend on pointer tracking. A valid file load with no sound profile, and a restore of autosave with no sound profile, enter Voice Studio in the Words workflow (R22) with no hidden automatic sound calibration; sound calibration starts only when the user asks for it.
5. THE Web_App SHALL keep the coordinates of imported Operations unchanged and SHALL NOT rescale them, rotate them or fit them to the viewport. Multipage documents and zoom are not supported. IF the document canvas size differs from the current display canvas size, THEN THE Web_App SHALL show a text warning that names the imported size and the current display size. The canvas size is a display size in CSS pixels, and the document makes no guarantee about physical size on screen, which depends on the device.
6. A project document SHALL NOT exceed these limits. They are engineer-proposed guardrails for bounded parsing. They are NOT owner-measured or owner-fixed numbers, and the owner may tune them after real use:
   - 10 MiB (10 485 760 UTF-8 bytes) for the file, the autosave value and the recovery value;
   - 10 000 Operations, counting nested raw-stroke records;
   - 200 000 geometric points in total. Each Operation counts `a`, `b`, `control` when present, each item of `points`, and each item of `vertices`. Raw-stroke records are counted as well;
   - raw-stroke nesting at most one level.
   Bounds of large geometry are computed by iteration, not by argument spread, so a valid 200 000-point document never throws a RangeError. These limits are unchanged.
7. WHILE a shape is in progress (Phase Armed or Preview), THE Web_App SHALL disable Save Project, Open Project and Restore previous drawing, and say "Finish or cancel the shape first". It SHALL NOT discard the draft to enable them. Discard unreadable autosave does not touch the drawing and stays enabled.
8. THE Web_App SHALL autosave each completed drawing change under the key `ghostbrush.project` (PROJECT_KEY). A completed change is a committed Operation, a colour or width change, or a shape-assist or symmetry change. Autosave debounces by AUTOSAVE_DEBOUNCE_MS (500 ms, engineer-proposed) and flushes on pagehide. It restores the stored document at startup through criteria 3 and 4 (startup does not write the recovery value). While a draft is open, autosave stores a snapshot of `{ink, phase Move}`, which holds committed ink only. It never stores draft samples, point A, the armed tool or freehand points, and it never discards the live draft. The text SHALL say that autosave is local to this browser and is not a file backup. The canvas of an autosave snapshot is the current display canvas, not the size of a seeded or previously opened file. A failed write keeps the completed work pending: autosave writes it again after the next successful write or at pagehide, and the failure stays visible until then.
9. Storage failures are reported by a `ProjectStorageError` with one reason: `unavailable` (no storage object, or the browser blocks it), `denied` (SecurityError), `quota` (QuotaExceededError), `unreadable` (a stored value cannot be parsed or fails the checks of criterion 3), or `invalid` (the document exceeds criterion 6). IF a write fails, THEN THE Web_App SHALL show a persistent text status that names the reason, and SHALL NOT report the save as done. The status SHALL appear in a non-interactive panel whose text wraps visibly, with no ellipsis clipping and no change to the toolbar geometry. A read that fails is never treated as an absent value.
10. The store is the only code that touches raw storage. Its API is:
   - `load()` returns `null` when the key is absent, or when the storage object is `null` (in that case writes throw `unavailable`). It throws `unreadable` for a value that cannot be parsed or fails the checks of criterion 3, and it leaves that value byte-for-byte unchanged. Read errors throw `denied` or `unavailable`.
   - `discardUnreadable(): void` removes `PROJECT_KEY` only when the last `load()` threw `unreadable`. The UI calls it only after the user confirms "Discard unreadable autosave". It then resumes autosave.
   IF the stored autosave is unreadable at startup, THEN THE Web_App SHALL leave it unchanged, pause autosave, and show the status. Autosave writes nothing while paused, and it resumes only after `discardUnreadable()`. Autosave SHALL never write the recovery snapshot. A successful `discardUnreadable()` re-arms any completed work still waiting to be saved. If a valid autosave written by another tab appears before the discard, THE Web_App SHALL preserve it, SHALL NOT claim that it was removed, and SHALL keep autosave paused with a message to reload the page.
11. WHEN Restore previous drawing is activated, THE Web_App SHALL read the recovery snapshot (`ghostbrush.project.previous`, RECOVERY_KEY) through criteria 3 and 4. It SHALL write the drawing it replaces to the recovery snapshot first, as in criterion 4. If no recovery snapshot exists, THEN it SHALL change nothing and show "No previous drawing". If the recovery snapshot is unreadable, THEN it SHALL change nothing and show the cause. An unreadable recovery snapshot does not pause autosave of a valid `ghostbrush.project` value.
12. THE project controls (Save Project, Open Project, Restore previous drawing, Discard unreadable autosave) SHALL sit in the existing settings area of the Voice Studio, with English labels, operable by pointer and keyboard without a camera. Open Project SHALL also sit in the existing startup Settings, available without a camera, a sound profile or an autosave, and without starting media. Save Project and Restore previous drawing remain Voice Studio controls (R25.4, R25.7). They SHALL NOT change any Fixed_Control, Menu cell, toolbar meaning or gesture mapping (`docs/INTERACTION-FROZEN.md`). Native file pickers and download dialogs are not promised to work hands-free.

## Owner Test Gates

One session on the owner's laptop with real camera and microphone, n = 1: prototype gates, not user-study results. Throat, neck and jaw discomfort is scored 0–10 before, after T5 and 60 minutes after stopping. The Robustness_Test runs before T2 and again after any change of a tuned constant.

| Test | Gate (proposed) | If it fails |
|---|---|---|
| T1 · 4 min | R13.11, R16.4, no track left running | Move MFCC to the worklet, lower resolution; block release on any egress |
| T2 · 3 min | R5.3, R5.5 | Re-record or tighten gates; "ah" failing removes Voice as default |
| T3 · 6 min | R14.9 | Camera at eye level, symmetric pitch, jaw threshold by pitch; smallest passing Latch_Lead_Ms |
| T4 · 4 min | R5.4 in each mode with at most 1 wrong click; 0 clicks from loudspeaker "ah" with closed mouth, breathing, yawning or turning out | Pre_Silence_Ms 500; tighter veto; lock the "oo" shortcut |
| T5 · 12 min | First card per mode in 90 s with at most 1 wrong action and a PNG; Voice gate open at most 10% of Active_Time, at most 20 voice Commands per minute | Fewer cells; Voice-Rest becomes default if Voice exceeds budget and Voice-Rest passes T3–T6 |
| T6 · 1 min + 60 min | Throat at most 1/10 with rise at most 1, no hoarseness; neck and jaw at most 2/10 | Throat above 1 or hoarse: drop Voice as default; neck: smaller range; jaw: lighter opening; both paths failing: NO-GO for the hands-free demo |
