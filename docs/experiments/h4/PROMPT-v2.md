# H4 v2 — pointer tuning + layered audio gate (Kiro, revise the existing bench)

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Edit only files in `ROOT/docs/experiments/h4/` (`app.js`, `tests.js`, `index.html`, `style.css`, `README.md`; you may add `voicing.js`). **Never modify `h4/vendor/`, `h4/vj-core.js`, `h4/run-h4.cjs`, logs.** No installs, no network calls, no git.

## Why (read these; they are the evidence)
- Owner's first live try: head "too sensitive, hard to draw"; audio needs filtering; it was raining. Log `h4/h4-log-2026-11-30T05-02-00-289Z.json`.
- Research round (all six agree on the core): `ROOT/kiroween-research/runs/2026-11-30-filter-tuning/{kh,ka,cl,cx,ag,kv}/findings.md`. Use `cx/findings.md` "Khuyến nghị H4" pseudocode for the voicing gate and floor, `ag/findings.md` + `ag/challenges.md` for the corrections below, `kh/findings.md` for pointer smoothing. Reused ideas come from MIT/0BSD code (Tokk `core/continuous/pitch.ts` + `core/segment.ts` + `core/classify/knn.ts`, Meyda `spectralFlatness`, Tracky Mouse `headTiltYawRange`): **re-implement, do not copy files; add a credit comment with repo + licence at each reused function and a "Credits" section in README.**

## Changes (all numbers become named constants in `C`, shown in a live tuning panel)

### A. Head pointer (owner: too sensitive)
1. `YAW_RANGE_DEG` 15 → **22**; `PITCH_UP_DEG` 8 → **10**; `PITCH_DOWN_DEG` 12 → **14**; `TURN_LOCK_DEG` 20 → **28**.
2. One Euro: `ONE_EURO_MIN_CUTOFF_HZ` 1 → **0.5**, `ONE_EURO_BETA` 0.02 → **0.05**.
3. **Leash / dead-band** `LEASH_PX = 4`: the displayed pointer only moves when the filtered target is > 4 px away from it, then follows (absorbs rest jitter and jaw-induced shift).
4. **Start-up grace**: do not count `FACE_LOST_*` until the first valid face frame after media start; after rest-return, recentre only from ≥ 1 s of stable frames (existing rule) and log the pitch drift.
5. **Face validity**: ignore faces with inter-ocular distance (landmarks 33–263) < `MIN_IOD_PX = 36` (passers-by).
6. **Live tuning panel** (collapsible, right column): sliders for `YAW_RANGE_DEG` (15–35), `PITCH_UP_DEG`/`PITCH_DOWN_DEG`, `ONE_EURO_MIN_CUTOFF_HZ` (0.1–2), `ONE_EURO_BETA` (0–0.2), `LEASH_PX` (0–10), `MAGNET_PX` (0–24, never above 24), plus the audio thresholds in B. Changes apply immediately and are logged with time in `window.__h4.tuning`. Add a short Vietnamese hint for the One Euro two-step procedure: hold still and lower min-cutoff until jitter stops; then move fast and raise beta until lag is acceptable.

### B. Audio gate (owner: filter the sound; rain)
1. Compute level on **raw PCM (before pre-emphasis)**: keep a raw 640-sample ring buffer fed by the worklet in parallel with `VJ.Framer` (which stays unchanged for MFCC).
2. **Adaptive noise floor** (Tokk segment model + cx): seed = p70 of the 2 s calibration silence; while the gate is closed and the frame is unvoiced: floor falls instantly to lower levels and rises with EMA τ = `FLOOR_RISE_MS = 1000`. No "neutral face" tonal learning (ag challenge #4). Draw the floor and the open threshold on the level graph.
3. **Energy**: open at floor + `ENERGY_OPEN_DB = 8`, close with `ENERGY_HYST_DB = 3` hysteresis.
4. **Voicing (YIN, Tokk pitch.ts idea)** on the raw 640-sample (40 ms) window every 10 ms hop, lags 40–200 (80–400 Hz at 16 kHz), score = 1 − CMND at the first dip: open ≥ `YIN_OPEN_SCORE = 0.82`, hold ≥ `YIN_CLOSE_SCORE = 0.72`. A burst needs ≥ `VOICED_FRAC_MIN = 0.6` voiced frames.
5. **Spectral flatness** (Meyda formula) on the existing FFT power, 250–3500 Hz: log it per frame; **veto** a burst if median SFM > `SFM_VETO = 0.5` (toggle in the panel, default ON).
6. **Unknown-sound rejection** (Tokk knn idea): during calibration store each class's p95 of Mahalanobis d² of its own samples; reject a burst whose winning-class mean d² > `D2_FACTOR = 1.5` × that p95 (reason `unknown-d2`).
7. `BURST_STUCK_MS = 1500`: force-close a gate stuck open so the floor can adapt.
8. Keep `PRE_SILENCE_MS`, `BURST_MIN/MAX_MS`, latch, lockout, posterior, mouth gate unchanged. Every rejection reason is shown in "Lý do bị từ chối" and logged: `low-energy`, `unvoiced`, `flat-spectrum`, `unknown-d2`, `too-long`, `no-mouth`, `not-calibrated-sound`.
9. "Máy đang nghe" box shows live: level vs floor (dB), voicing score bar, SFM value.

### C. Calibration cannot be skipped
Commands stay disabled until audio + head + jaw calibration are done; show a large Vietnamese banner "Chưa hiệu chỉnh — làm Tab 0 trước" and a one-click "Hiệu chỉnh nhanh (60 s)" path. If the 2 s silence step measures floor > −50 dBFS, warn "phòng đang ồn (mưa/quạt?)" but continue (adaptive floor handles it).

### D. Robustness quick test (new tab "R", ≤ 10 min, from ag + cx)
Guided steps with counters: R1 2 min silence (rain or fan as is) → 0 commits; R2 15 s typing on keyboard → 0 commits; R3 60 s read aloud → ≤ 1 false command; R4 10 short `ah`/`ee`/`oo` each → ≥ 9/10 each; R5 hold head still 10 s on a target → pointer jitter p95 ≤ 3 px; R6 look down to the lower edge and say `ah` 4× → ≥ 3/4 accepted. Show PASS/FAIL per step and the dominant rejection reasons.

## Done when
`README.md` updated (changes, constants table with old → new, credits, "Chưa kiểm"). Re-read your code for: no network APIs, `vj-core.js` untouched, constants match this brief.
