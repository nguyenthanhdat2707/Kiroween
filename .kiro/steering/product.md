---
inclusion: always
---
# Product — Vocal Joystick Web

**What:** a static web app that lets a person move an on-page cursor and draw using voice sounds they choose themselves. It resurrects the University of Washington *Vocal Joystick* (Bilmes et al., 2005–2011; a C++ engine tied to Windows XP, no maintained release today). Kiroween 2026, category Resurrection.

**Who:** people who cannot use their hands and for whom head tracking is hard. The demo user is the developer simulating that use; the app makes **no clinical claims**.

**Interaction principle (owner-approved 2026-11-30, `docs/interaction-research/BAO-CAO.md`):** moving never draws; drawing is intentional. The canvas defaults to Move. Each stroke starts with a tool choice and ends after ≥ 500 ms of silence (D-18). Lines and circles are placed with two points and a live preview (D-19). Cursor speed is **fixed** by default; loudness→speed is only a fallback if experiment H3 fails (D-04). Dwell advances only while silent (D-01).

**MVP (P0):** calibration of 4 self-chosen sounds (~20 s) with a separability warning; on-page cursor with confidence gating (stay still rather than move wrong); Voice Studio with per-stroke Freehand, two-point Line/Circle, preset colours and widths, one-operation Undo, PNG export; Halloween theme at WCAG AA with the Resurrection header. **P1:** Fitts benchmark (bits/s next to the 2009 paper numbers), extra widths. Demo: a Halloween card (D-21).
**Out of scope:** OS-level cursor control, text entry (EdgeWrite), backend, accounts, telemetry.

**Evidence baseline (spike, 2026-11-29):** 93.6% frame accuracy, ~43 ms latency in headless Chromium with fake-mic Hillenbrand WAV (8 speakers); 98.6% offline on 93 speakers for vowel set {i, ɑ, u, ɝ}. Not yet measured on a real laptop mic. Paper reference (Harada et al., CHI 2009, n=9, 10 sessions): 1.64 bits/s non-motor-impaired, 1.17 bits/s motor-impaired. Fitts demo target (P1, stretch): ≥ 0.8 bits/s.

**Deadline:** submit before 2026-12-05 05:00 Vietnam time.
