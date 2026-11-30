# Spec brief — Vocal Joystick Web (input to Kiro spec mode)

Read `.kiro/steering/*.md` first. This brief adds the decisions and numbers the spec must encode.

## Feature: `vocal-joystick` (one spec for the MVP)
1. **Calibration** — user picks and records 4 sounds (default suggestion: "ee", "ah", "oo", "er" — spike vowel set {i, ɑ, u, ɝ}) plus ~2 s of silence; total ≤ 30 s. Train per-class diagonal Gaussian on voiced frames. Separability warning when two classes are too close (pairwise metric + threshold), with re-record. Profile stored locally; delete button.
2. **Runtime pipeline** — AudioWorklet 128-sample blocks → streaming framer (25 ms / 10 ms hop @16 kHz) → MFCC c1..c12 → classifier → posterior confidence → **voice-activity gate** (frame energy vs silence level measured in calibration; spike A review found the runtime silence gate missing — it is mandatory) → motion gate (confidence ≥ threshold) → cursor velocity (direction from class, speed from loudness above gate).
3. **Cursor mode** — on-page cursor, can hover/click large targets (dwell or 5th sound — decide in design, P1).
4. **VoiceDraw canvas** — pen down while voicing, pen up on silence; undo last stroke; export PNG.
5. **Fitts test** — 2D target acquisition, ≥ 9 trials per block, reports effective throughput (bits/s, ISO 9241-9 style, effective width) and error rate; shows the reference from Harada et al., CHI 2009 (n=9, 10 sessions: 1.64 bits/s non-motor-impaired, 1.17 bits/s motor-impaired; mouse baseline 3.9–6.2) next to the user's score.
6. **Halloween presentation layer** — theme only; must not reduce contrast below WCAG AA.

## Numbers the acceptance criteria must use (with sources)
- Spike baseline (measured, `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md`): 93.6% frame accuracy and ~43 ms processing latency in headless Chromium with fake-mic recordings; 98.6% offline (93 speakers, clean).
- Acceptance targets (proposed, debate may change): frame accuracy ≥ 85% on the owner's held-out recordings; end-to-end processing latency ≤ 100 ms (define onset precisely); silence must produce **zero** cursor motion over a 10 s silent fixture; demo Fitts throughput ≥ 0.8 bits/s (stretch, measured with the owner).
- Ground truth for accuracy: fixtures are WAVs with a JSON label track (segment start/end + class) recorded by the owner; frames outside labelled segments are excluded; the first 100 ms of each segment is excluded.

## Constraints on the spec itself
- ≤ 12 requirements, each with P0/P1 priority. ≤ 14 top-level tasks.
- Every task is tagged **[impl]** (implementer: Claude Code/Codex) or **[test]** (Kiro `vj-test-builder`), and names the requirement IDs it covers. No task mixes both.
- `design.md` must define TypeScript interface contracts for `packages/vj-dsp` (pure functions) and the app modules, so implementers and test builders can work in parallel.
- The DSP must match the spike reference numerically (MFCC max abs error ≤ 1e-5 on the parity fixture).
- No backend, no AWS, no telemetry, no network call with audio-derived data.
