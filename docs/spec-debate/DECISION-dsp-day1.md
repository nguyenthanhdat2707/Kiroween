# Coordinator decision on proposal-3.1 and proposal-3.2 (30/11 ~16:00)

1. **YIN scoring rule:** adopt the H4 rule — score = 1 − CMND at the **first dip below the applicable threshold** (open 0.82 / hold 0.72), walked down to its local minimum, within lags for 80–400 Hz. Reason: the "first local minimum" rule rejects harmonic vowels (first minimum at a sub-period lag scores 0.45 while the true period scores 0.99); the H4 rule passed 40/40 synthetic vowels and 0/40 noise (BUILD-ROOM 13:12). Update the requirements glossary, design voiced-frame contract and P-properties accordingly.
2. **Proxy labels:** `tools/harness/make-proxy.mjs` must label the second class `CLUTCH`, not `MENU`, and use harmonic vowel-like signals (not only pure tones).
3. **Day-1 SFM:** add `SFM_VETO = 0.5` (absolute, 250–3500 Hz) to the constants module for the Day-1 tracker and 5.1/P11; task 12.2 replaces it with the room-relative check and removes the constant.
4. **P10 / low-energy:** P10 forbids *accepted* candidates when the gate never opens; a voiced run that never reaches entry level may produce exactly one diagnostic `low-energy` rejection (R14.10 precedence). `face-invalid`, `no-mouth`, `mode-changed` and lockout stay in fusion tests.

5. **Jaw gate form (Kiro review of gate 4.2, concern):** keep the **baseline-relative** rule `jawOpen − baseline ≥ CHANNEL_MOTION_FRACTION × comfortable amplitude` (final-design §2.3, H4 PROMPT-v4). The tasks.md 4.2 wording "jawOpen ≥ CHANNEL_MOTION_FRACTION" is shorthand and must be read as this rule. FusionConfig requires the mouth calibration.

6. **Burst mean d² (proposal-3.2-d2):** keep the spec — mean Mahalanobis d² over **all voiced frames** of the burst to the winning class (stricter against off-model sounds such as speech). The 10/12-majority CANCEL test fixture is wrong (minority frames at d² 1200); the test builder fixes the fixture so all frames sit inside the class cloud (option 2).
