# ADR-009 · Shared capture time and bounded scheduling

- **Status** · Proposed
- **Extends** · [ADR-002](ADR-002-audio-thread-and-dsp.md)
- **Scope** · R3, R4, R6.1, R13, R14, R17.3

## Context

Voice onset and camera frames must share a clock to preserve pre-command aim. Synchronous face inference can delay delivery of contiguous audio blocks. H4 used an after-inference video fallback timestamp and computed flatness with a second FFT. [H4 implementation](../../../experiments/h4/app.js) · [H4 voicing helpers](../../../experiments/h4/voicing.js)

## Decision

Use a capture-only AudioWorklet with bounded hop-size transfers, main-thread DSP and newest-frame `detectForVideo`, initially on CPU. After vision startup and contiguous advancing audio, anchor worklet sample indices to bracketed `AudioContext.currentTime` on the app clock. Queue delays affect receipt metrics only. Hold the mapping within an epoch, periodically measure the anchor delta and disarm/reanchor across excessive drift, suspension or discontinuity. Stamp video with compatible capture time or a marked pre-inference proxy. Latch the causal sample at onset minus the configured lead, initially 100 ms. Named freshness, backlog, history and watchdog bounds are in §2. [Architecture §§2, 6](../ARCHITECTURE-v2.md#2-stream-contracts-and-timing)

## Consequences

Render quantum, input hardware and the camera proxy still affect alignment. Clock accuracy on the demo laptop remains a hypothesis until T1 startup/steady-state and T3 alignment measurement. Revisit thread placement after repeatable combined-device budget misses. Require parity and T1 evidence for a worklet or worker split. [R3/R13/R14](../../../../.kiro/specs/vocal-joystick/requirements.md)
