# Spec revision 2 — fix review findings + adopt filter-tuning results (Kiro vj-spec, spec mode)

Revise `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md`. Write only there. Work through all three files without waiting.

Read first: `docs/spec-debate/MULTIMODAL-BRIEF.md` (still binding), `docs/spec-debate/review-mm.json` (verdict **block**: fix the block and every concern and the nit), `docs/experiments/h4/PROMPT-v2.md` (owner-approved pointer tuning and layered audio gate, with evidence paths), `kiroween-research/runs/2026-11-30-filter-tuning/{cx,ag,kh}/findings.md` (sources for those numbers).

Required:
1. **Block:** remove the test-only hook dependency (`window.__vjProbe.replayHead`) from the day-2 slice, or define it fully in design.md's probe contract and make task 8.5 depend on a task that implements it. No PENDING-instead-of-FAIL escape.
2. **Adopt PROMPT-v2 into requirements/design as initial named constants:** head (YAW 22°, PITCH +10/−14°, TURN_LOCK 28°, One Euro 0.5 Hz / 0.05, LEASH 4 px, MIN_IOD 36 px, start-up grace), audio (level on raw PCM before pre-emphasis; adaptive floor seed p70 + fall-fast/rise τ 1000 ms; energy open +8 dB, hysteresis 3 dB; YIN 40 ms, lags 80–400 Hz, open 0.82 / hold 0.72, voiced fraction ≥0.6; spectral-flatness veto 0.5 on 250–3500 Hz; unknown-sound d² > 1.5 × class p95; burst stuck 1500 ms), calibration not skippable, rejection-reason taxonomy, live tuning panel as a dev/demo surface. Cite the reused open-source ideas (Tokk MIT, Meyda MIT, Tracky Mouse MIT) in design.md with "re-implemented, credited".
3. One constants module listing **every** named constant (DSP, burst, head, fusion, Voice-Rest, HUD, UI) with initial value and tuning step (owner test T1–T6 / robustness test R1–R6). Remove parameters not in final-design §2 or PROMPT-v2 unless justified in one line.
4. Fix the pitch-anchor arithmetic; make every acceptance criterion testable (no "about", no undecided metric); restore the T3 conditions (≥3/4 per range, median commit error ≤12 px) in R14.
5. Every sub-task gets an `Owns:` line; no overlapping Owns between tasks of the same wave.
6. Remove out-of-v1 items from requirements entirely (no "Out of scope" list beyond one sentence pointing to final-design).
7. **Size:** total of the three files ≤ 90 KB. State the byte count of each file at the end of design.md's Decision log (measure by your own file reads; approximate is fine).
8. Remove "ask the user" instructions; the session is non-interactive.
