# Requirements Document

## Introduction

Voice calibration lets a person who cannot use their hands teach the Vocal Joystick web app four self-chosen voice sounds. The user records each sound for about 5 seconds. The app converts each recording into MFCC frames and trains one Gaussian model per sound. The app warns the user when two sounds are too similar to tell apart, and it stops cursor motion whenever the classifier is not confident about the current sound.

All audio processing runs in the browser. The DSP logic lives in a pure TypeScript package so that it can be tested with Vitest and fast-check. The measured spike baseline is 93.6% vowel classification accuracy and about 43 ms latency in headless Chromium with a fake microphone.

## Glossary

- **Calibration_UI**: The browser interface that guides the user through recording the four sounds and shows warnings.
- **Recorder**: The component that captures microphone audio for one Sound_Class during calibration.
- **DSP_Package**: The pure TypeScript package that computes MFCC frames, trains Class_Models, and classifies frames.
- **Sound_Class**: One of the four user-chosen voice sounds, identified by an index from 0 to 3.
- **Recording**: The mono audio captured by the Recorder for one Sound_Class.
- **MFCC_Frame**: A vector of 13 mel-frequency cepstral coefficients computed from a 25 ms audio window. Consecutive windows start 10 ms apart.
- **Voiced_Frame**: An MFCC_Frame whose window RMS energy is at least 10% of the highest window RMS energy in the same Recording.
- **Class_Model**: A diagonal-covariance Gaussian for one Sound_Class, holding a mean vector and a variance vector of 13 values each.
- **Variance_Floor**: The minimum allowed variance per coefficient, set to 1e-4.
- **Posterior**: The probability of each Sound_Class for one MFCC_Frame, computed from Class_Model log-likelihoods with equal class priors. The four Posterior values sum to 1.
- **Confidence**: The largest Posterior value for one MFCC_Frame.
- **Confidence_Threshold**: The minimum Confidence required to allow cursor motion. The default value is 0.70, and the user can set a value from 0.50 to 0.99.
- **Separability_Score**: The Bhattacharyya distance between the Class_Models of two Sound_Classes.
- **Separability_Minimum**: The minimum Separability_Score for two Sound_Classes to count as separable. The default value is 2.0.
- **Cursor_Controller**: The component that converts classified sounds into on-page cursor movement.
- **Motion_Gate**: The part of the Cursor_Controller that blocks cursor motion when Confidence is below the Confidence_Threshold.
- **Profile**: The set of four Class_Models plus the Confidence_Threshold, saved in browser storage.

## Requirements

### Requirement 1: Record four sounds

**User Story:** As a user who cannot use my hands, I want to record four sounds of my own choosing, so that I can control the cursor with my voice.

#### Acceptance Criteria

1. WHEN the user starts recording for a Sound_Class, THE Recorder SHALL capture a Recording with a duration of 5.0 seconds, within a tolerance of 0.1 seconds.
2. WHILE the Recorder is capturing a Recording, THE Calibration_UI SHALL display the remaining recording time with a resolution of 1 second or finer.
3. IF microphone permission is denied, THEN THE Calibration_UI SHALL display a message stating that microphone access is required and SHALL keep all four Sound_Classes untrained.
4. WHEN the user requests a re-record of a Sound_Class, THE Calibration_UI SHALL discard the previous Recording and Class_Model of that Sound_Class and start a new Recording.
5. WHEN all four Sound_Classes each have a trained Class_Model, THE Calibration_UI SHALL mark calibration as complete.

### Requirement 2: Extract MFCC frames from a Recording

**User Story:** As a user, I want my silence and background pauses ignored, so that only the sound I made is used to train the model.

#### Acceptance Criteria

1. WHEN a Recording of duration D seconds is provided, THE DSP_Package SHALL produce exactly floor((D − 0.025) / 0.010) + 1 MFCC_Frames, each with exactly 13 finite coefficients, WHERE D is at least 0.025.
2. THE DSP_Package SHALL retain only Voiced_Frames for training.
3. IF a Recording yields fewer than 100 Voiced_Frames, THEN THE Calibration_UI SHALL reject the Recording, display the number of Voiced_Frames found, and ask the user to record the Sound_Class again.
4. FOR ALL Recordings, scaling every sample by the same positive factor SHALL leave the set of selected Voiced_Frame indices unchanged (metamorphic property).

### Requirement 3: Train a per-class Gaussian

**User Story:** As a user, I want each of my sounds turned into a statistical model, so that the app can recognize the sounds later.

#### Acceptance Criteria

1. WHEN a set of at least 100 Voiced_Frames is provided for a Sound_Class, THE DSP_Package SHALL produce a Class_Model whose mean vector equals the per-coefficient arithmetic mean of the frames, within an absolute tolerance of 1e-9.
2. THE DSP_Package SHALL set every variance value in a Class_Model to at least the Variance_Floor.
3. FOR ALL sets of Voiced_Frames, training on the frames in any permutation SHALL produce a Class_Model equal to the Class_Model from the original order, within an absolute tolerance of 1e-9 (confluence).
4. FOR ALL sets of Voiced_Frames, training twice on the same input SHALL produce identical Class_Models (determinism).
5. IF any input coefficient is NaN or infinite, THEN THE DSP_Package SHALL return an error and SHALL NOT produce a Class_Model.

### Requirement 4: Warn when two sounds are not separable

**User Story:** As a user, I want to be told when two of my sounds are too alike, so that I can pick a more distinct sound before the cursor misbehaves.

#### Acceptance Criteria

1. WHEN all four Class_Models are trained, THE DSP_Package SHALL compute the Separability_Score for each of the 6 Sound_Class pairs.
2. IF the Separability_Score of a pair is below the Separability_Minimum, THEN THE Calibration_UI SHALL display a warning that names both Sound_Classes of the pair and shows the Separability_Score.
3. WHEN every pair has a Separability_Score at or above the Separability_Minimum, THE Calibration_UI SHALL display no separability warning.
4. FOR ALL pairs of Class_Models A and B, Separability_Score(A, B) SHALL equal Separability_Score(B, A) and SHALL be at least 0 (symmetry and non-negativity).
5. FOR ALL Class_Models A, Separability_Score(A, A) SHALL equal 0, within an absolute tolerance of 1e-9.
6. WHERE the user chooses to continue despite a separability warning, THE Calibration_UI SHALL save the Profile and keep the warning visible.

### Requirement 5: Classify frames with a confidence value

**User Story:** As a user, I want each moment of my voice classified with a confidence, so that the app knows how sure it is.

#### Acceptance Criteria

1. WHEN an MFCC_Frame is provided and all four Class_Models are trained, THE DSP_Package SHALL return the four Posterior values and the Sound_Class with the highest Posterior.
2. FOR ALL MFCC_Frames, each Posterior value SHALL lie in the range 0 to 1 and the four Posterior values SHALL sum to 1, within an absolute tolerance of 1e-9.
3. FOR ALL MFCC_Frames, the Confidence SHALL be at least 0.25 and at most 1.
4. FOR ALL MFCC_Frames, IF the frame is exactly equidistant in log-likelihood from all four Class_Models, THEN THE DSP_Package SHALL return a Confidence of 0.25, within an absolute tolerance of 1e-9.
5. FOR ALL MFCC_Frames with very large magnitudes, including magnitudes up to 1e6, THE DSP_Package SHALL return finite Posterior values (numerical stability).
6. FOR ALL Class_Models trained on synthetic Gaussian data whose pairwise Separability_Score is at least 4.0, THE DSP_Package SHALL classify at least 90% of 1000 held-out frames per class into the correct Sound_Class.

### Requirement 6: Gate cursor motion on low confidence

**User Story:** As a user, I want the cursor to stay still when the app is unsure what I said, so that stray noises and unclear sounds do not move the cursor.

#### Acceptance Criteria

1. WHEN the Confidence of an MFCC_Frame is below the Confidence_Threshold, THE Motion_Gate SHALL output zero cursor displacement for that frame.
2. WHEN the Confidence of an MFCC_Frame is at or above the Confidence_Threshold, THE Motion_Gate SHALL pass the classified Sound_Class to the Cursor_Controller.
3. IF fewer than four Class_Models are trained, THEN THE Motion_Gate SHALL output zero cursor displacement for every frame.
4. FOR ALL sequences of MFCC_Frames, raising the Confidence_Threshold SHALL NOT increase the number of frames that pass the Motion_Gate (monotonicity).
5. WHEN the user sets the Confidence_Threshold to a value outside 0.50 to 0.99, THE Calibration_UI SHALL reject the value and keep the previous Confidence_Threshold.
6. WHILE no Voiced_Frame is present in the incoming audio, THE Motion_Gate SHALL output zero cursor displacement.

### Requirement 7: Persist the Profile and keep audio local

**User Story:** As a user, I want my calibration saved on my device and my voice kept private, so that I do not have to recalibrate every visit and no one else hears me.

#### Acceptance Criteria

1. WHEN calibration is complete, THE Calibration_UI SHALL save the Profile to browser storage.
2. WHEN the app starts and a valid saved Profile exists, THE Calibration_UI SHALL load the Profile and mark calibration as complete without a new Recording.
3. FOR ALL valid Profiles, serializing the Profile then deserializing the result SHALL produce a Profile equal to the original, within an absolute tolerance of 1e-12 on every number (round-trip property).
4. IF the saved Profile is malformed, has a Class_Model with a vector length other than 13, or contains a non-finite number, THEN THE Calibration_UI SHALL discard the saved Profile and start with all four Sound_Classes untrained.
5. THE Calibration_UI SHALL send zero network requests that contain Recording samples, MFCC_Frames, or Class_Models.
6. THE Calibration_UI SHALL provide a control that deletes the saved Profile from browser storage.

### Requirement 8: Meet the real-time latency and accuracy baseline

**User Story:** As a user, I want the cursor to respond as fast as I make a sound, so that control feels immediate.

#### Acceptance Criteria

1. WHEN an MFCC_Frame is provided, THE DSP_Package SHALL return its classification result within 1 ms on the CI runner, averaged over 10000 frames.
2. WHEN a sound starts in the Playwright fake-microphone test, THE Cursor_Controller SHALL begin moving the cursor within 50 ms of sound onset, measured in headless Chromium.
3. WHEN the Playwright fake-microphone test plays held-out vowel recordings after calibration on the same speaker, THE DSP_Package SHALL classify at least 90% of Voiced_Frames into the correct Sound_Class.
