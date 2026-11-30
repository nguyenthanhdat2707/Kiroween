# Seat B — Round 2

## Rebuttals

Finding references point to each seat’s `round1.md`. R-numbers refer to `.kiro/specs/vocal-joystick/requirements.md`.

- **A F1 / D F2 — modify.** Adopt D’s dwellable Move/Draw toggle. Draw mode still requires the voice gate for pen-down. A freeze controlled solely by dwell can become unreachable after velocity is zeroed.
- **A F2 / D F5 — agree.** Use short, paced takes with automatic advancement and a bounded retry. Retain the voiced-frame minimum and validate on the owner’s mic. Overlapping frames from one take provide correlated evidence.
- **A F3 — modify.** Tune the capped raw-RMS ramp to comfortable voiced levels. The proposed 6 dB range can saturate too early and reduce fine control.
- **A F4 / D F6 — modify.** Show direction, gate state and dwell progress. Render at display cadence while retaining frame-level diagnostics in the harness.
- **A F5 — modify.** Require a stated minimum for control targets. If Fitts ships, document any width changes as part of its distinct protocol (R10.9).
- **A F6 — agree.** Prompt for steady, distinct sounds. Ambient silence tests cover one calibrated room condition. Spike `REPORT.md` §§3–4 shows degraded results under babble and no owner-mic validation.
- **A F7 — agree.** Label the benchmark with cohort, sessions and protocol. Demonstration throughput has no clinical interpretation.
- **C F1 / F7 — agree.** Gate scoped implementation against existing paired tests. A whole-repo review cannot establish that a specific DSP invariant was exercised.
- **C F2 — agree.** Gate accuracy through deterministic PCM replay in Node using the same DSP path as runtime. Use fake capture to verify browser timing and silence.
- **C F3 — modify.** Define an injected timed frame source before parallel work. Expose separate raw-level and pre-emphasized MFCC inputs so calibration works before a profile exists.
- **C F4 — modify.** Separate capture ownership from mode. Stall clears velocity and gate state immediately, even if the stream remains open.
- **C F5 — modify.** Use a documented audio-to-main clock mapping with closing-block offsets. Keep labelled onset diagnostic, count missed responses, and test pen lift on the gate-close update.
- **C F6 — agree.** Drop byte-identical fake-mic comparisons. Use a structural theme check and deterministic replay where needed.
- **C F8 — modify.** Collect day-one takes, then verify acoustic boundaries. Prompt times include reaction time.
- **D F4 — agree.** A unified Move/Draw surface avoids reopening capture during pen-mode changes.
- **E F4 — agree.** Proxy output can satisfy a replay regression. Owner acceptance requires owner data and both thresholds.

## Final position, ranked

1. **Verify the owner on day one.** Freeze separate calibration, tuning and held-out takes. Score correct voice-open frames over all voice-open frames, fail empty sets, and report per-class counts, motion abstention and wrong motion separately.
2. **Preserve spike DSP.** Use sample-continuous Float32 pre-emphasis for MFCC, aligned raw RMS for level, and pooled diagonal variance with stable softmax. Refresh all pair distances after re-recording. Present the closest pair as advisory pending a supported threshold.
3. **Instrument timing.** Gate browser p95 per-frame totals through velocity commit. Report labelled onset to correct motion and misses as diagnostics.
4. **Tune on real input.** Choose a comfortable speed range and confidence threshold on tuning takes, then freeze them. Require zero movement on both silence fixtures.
5. **Support disconnected strokes.** Use dwellable Move/Draw with silence lifting the pen in Draw mode.

**Concessions.** Move accuracy gating to Node. Defer hysteresis until measured chatter warrants it and defer Fitts if it jeopardizes VoiceDraw or owner verification.
