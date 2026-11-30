- Owner note: raining during first live try → coordinator/owner-note-rain.md; sent to cl (ctx_94ff1d7254c8). Kiro workers non-interactive: coordinator will fold it into synthesis.
Orca run run_0de9bc4c42d4.
| Worker | Tool / model | Effort | Scope |
|---|---|---|---|
| kh | Kiro ft-kh claude-sonnet-5.5 | Kiro has no effort flag (model tier only) | head-pointer open-source code |
| ka | Kiro ft-ka claude-sonnet-5.5 | — | audio noise filtering options |
| kv | Kiro ft-kv claude-haiku-5.5 | — | verifier |
| cl | Claude sonnet-5-5 (ctx_94ff1d7254c8) | medium | papers |
| cx | Codex gpt-6.2-sol (ctx_8e5f9f74cc32) | medium | code-level voicing gate + adaptive floor |
| ag | agy Pro gemini-4-hydrogen-high (ctx_42417429c7d6) | high (encoded in model id) | real-environment robustness + cross-review |
- cl done (msg_68ed4f78d21c): YAW_RANGE_DEG 21 (15–30); 1€ two-step tuning after gain change; adaptive floor + voicing gate (norm. autocorr peak ≥0.45, F0 75–400 Hz) + SFM, ANDed with jawOpen; voicing alone insufficient (FAR 56.69% at 1% miss, Chuangsuwanich & Glass 2011). Gaps: Casiez&Roussel, bubble cursor, ISO 9241-411 not opened; SFM_MAX_DB, snap values unmeasured.
- Kiro kh/ka/kv exit 0 (terminals closed).
  - kh: Tracky Mouse/Gameface default to relative motion; Tracky absolute mode defaults headTiltYawRange 60, headTiltPitchRange 25 → H4 (yaw 30 total, pitch 20) ≈2× more sensitive (25.3 vs 12.7 px/°). Anti-jitter: min-distance after accel (eViacam, Tracky headTrackingMinDistance), slow-speed acceleration (Tracky accelerate, Gameface SigmoidAccel), smoothing (Gameface Hamming pointer_smooth=6). Rec: yaw ±22°, pitch +10/−16°, 4 px leash, One Euro beta 0.05.
  - ka: cause = absolute −45 dBFS gate without adaptive floor (calibration skipped). Reuse Tokk segmenter ideas (MIT, re-implement ~60 lines, credit): floor "fall fast, rise slow" τ=1000 ms, onset = floor+16 dB AND ≥3 dB jump within 60 ms; add per-label "unknown" distance threshold (Tokk p95×1.5). Do not use RNNoise/Silero/WebRTC VAD in v1; keep browser NS/EC/AGC off.
  - kv: corrected coordinator: 89 candidates (not 86); 54/89 < 400 ms, only 16/89 ≥ 1 s — "most were 1–5 s noise" was wrong; room-noise cause is inference. Constants match code. Could not verify peers (no files yet at check time).
- cx Codex done (msg_b930883db897): reuse Tokk YIN (MIT; 8 kHz, 40 ms window, YIN_THRESHOLD 0.15, 80–400 Hz) + Tokk segment floor model (fall-instant/rise EMA 1000 ms, onset floor+16 dB, rise 3 dB/60 ms, offset +6 dB hold 30 ms); Meyda spectralFlatness formula (MIT); WebRTC quantile noise estimator idea; pitchy (0BSD) as fallback; aubio/pitchfinder GPL ideas only. 9-min owner test.
- ag agy Pro done (msg_f037e23e1d65): found rmsDb on pre-emphasised frames (amplifies rain hiss); face-lost rest 939 ms after media-start before first face frame, −5.95° pitch drift on rest-return; Blendshape V2 uses 146 2D landmarks (tilt/low light/beard); recommend raw-PCM floor, YIN 40 ms + SFM, d² unknown, AV gate, IOD ≥36 px, YAW 22, PITCH 10/14, TURN_LOCK 28, 1€ 0.5/0.05. Challenges to kh/ka/cl/cx accepted in synthesis docs/experiments/h4/PROMPT-v2.md. Kiro H4 v2 launched (vj-h4-builder, sonnet-5.5).
