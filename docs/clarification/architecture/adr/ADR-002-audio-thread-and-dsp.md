# ADR-002 · Worklet capture and TypeScript spike port

**Status:** Proposed  
**Scope:** R1–R5, R6.2–R6.5, R9.2

## Context

**MEASURED:** Headless Chromium fake-mic runs handled the spike at about 100 frames/s in isolation, at 2.0 ms p95 DSP time. The spike estimated ≈43 ms p95 browser latency from its timing components. CPU contention produced frame loss in one run. Neither the real laptop microphone nor DSP on the rendering thread was measured. [Spike report §§2–3](../../../../kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md).

## Options

- Capture and timestamp in AudioWorklet, run the parity-tested TS DSP on main.
- Run the same TS framer, extraction or classification in AudioWorklet.
- Run TS in a dedicated Worker, or introduce WASM or an MFCC library.

## Decision

Use a 16 kHz AudioWorklet capture tap and keep the first TS DSP port on main per R3. Port `vj-core.js` to `@vj/dsp`, preserving its Float32 pre-emphasis, FFT, mel filterbank, MFCC c1–c12 and pooled diagonal Gaussian. Compute RMS from raw PCM. Add the frozen posterior, hysteresis and confidence contracts. Measure per-frame buffering + closing-block queue + processing through velocity commit, then compute p95. Keep display paint off that timing path and record invalid coverage separately. **DOC:** [Frozen design](../../../../.kiro/specs/vocal-joystick/design.md), [Web Audio](https://www.w3.org/TR/webaudio-1.1/), [Meyda feature defaults](https://meyda.js.org/audio-features).

## Consequences

**HYPOTHESIS:** The render thread has a small, predictable job and the DSP remains portable. The main thread can still delay a decision. Run an isolated and UI-load measurement on the demo environment. If repeated latency, continuity or visible stalls remain after main-path profiling, move a bounded part of the same DSP into a worklet spike and check parity, render deadlines and total commit latency. Evaluate a Worker if the DSP exceeds the render deadline. Have `vj-spec` revise the timing and transport contract before changing either. [Chrome worklet design patterns](https://developer.chrome.com/blog/audio-worklet-design-pattern/).
