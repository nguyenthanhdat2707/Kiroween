# Spike VJ — Vocal Joystick in the browser (+ EdgeWrite variant). You are `vj`.

Read `spike-common.md` first. Folder: `RUN/spikes/vj/`. Background: `RUN/p2/s3b/cards.md` card S3B-1 and S3B-3; `RUN/w1/findings.md` W1-O1, W1-O4.

## Question and thresholds (fixed before the experiment)
Q1. Can a browser-only pipeline classify **4 vowel classes** (directions) from short audio frames after a **≤ 30 s per-user calibration**, accurately and fast enough?
- PASS if frame-level 4-class accuracy **≥ 85%** on held-out audio after per-speaker calibration, **and** pipeline latency (audio frame in → class out, in the browser) **≤ 100 ms**. KILL if accuracy **< 70%**. 70–85% = INCONCLUSIVE.
Q2 (variant). Does Vocal Joystick + EdgeWrite (vowel directions drive EdgeWrite corner sequences → hands-free text entry) look viable and novel?
- Report: simulated character accuracy and seconds/char derived from Q1's measured confusion matrix and frame rate; prior art search ("vocal joystick text entry", "EdgeWrite voice", "non-verbal voice text entry", Wobbrock/Harada follow-ups). Do **not** assume combining features is better — say whether text entry adds real value or just scope.

## Steps
1. **Data.** Prefer real recordings: try the Hillenbrand et al. 1995 vowel database (Western Michigan University) or another public, multi-speaker sustained-vowel dataset (record source URL and licence). If no real dataset is reachable within 10 minutes, use espeak-ng with ≥ 6 different voices/pitches plus added noise (label synthetic). Choose 4 well-separated vowels (justify; original VJ used a vowel set mapped to directions).
2. **Offline pipeline** (Python with numpy/scipy in a local uv venv, or pure JS in Node): features (LPC formants F1/F2 and/or MFCC), per-speaker calibration with ≤ 30 s of audio, simple classifier (kNN/Gaussian), frame 20–30 ms. Evaluate per speaker on held-out tokens; report mean, worst speaker, confusion matrix, effect of noise (e.g. +10 dB SNR babble/white).
3. **Browser pipeline**: one HTML file using Web Audio (`getUserMedia` with echoCancellation/noiseSuppression/autoGainControl **off**, AudioWorklet or AnalyserNode), same features/classifier in JS, calibration UI, a cursor driven by class + loudness. Verify end-to-end in **headless Chromium with a WAV as fake microphone** (`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=<wav>`), log classes + per-frame processing time; report latency (processing time per frame + frame/hop length).
4. **Live test kit for the user**: `live-test.html` + a 5-minute protocol (calibrate, 2 minutes of directed vowels, page logs accuracy to a downloadable JSON). The user's own voice on a laptop mic is the decisive real-world check; state exactly what result would change the verdict.
5. **EdgeWrite variant** (Q2): implement the EdgeWrite corner-sequence recognizer for at least the letters a–z (alphabet from Wobbrock's public EdgeWrite pages/paper; cite) and simulate entry using the measured confusion matrix.

Allowed local packages: numpy, scipy, (optional) librosa or python_speech_features via uv venv in the spike folder; playwright-core via npm in the spike folder (use the system chromium binary).
