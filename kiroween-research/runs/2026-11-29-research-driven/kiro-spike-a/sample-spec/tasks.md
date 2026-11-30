# Implementation Plan

## Overview

This plan builds the pure `dsp` package first (scaffold and MFCC extraction, training, separability and classification, profile serialization and motion gate), each implementation sub-task followed immediately by the property-based tests that validate it (Properties 1-20 from design.md). It then builds the browser app layer (Recorder and Calibration_UI, profile persistence, Cursor_Controller, pipeline and entry-point wiring) with example-based unit tests, and finishes with Playwright end-to-end tests using Chromium fake-mic WAV input. The plan has 10 top-level tasks, numbered in execution order.

## Tasks

- [ ] 1. Scaffold the `dsp` package and implement MFCC extraction
  - [-] 1.1 Scaffold the package and shared types
    - Create `dsp/types.ts` with `MfccFrame`, `ClassModel`, `Posteriors`, `Classification`, `Profile`, and `DspError`.
    - Configure Vitest + fast-check in the `dsp` package (and root) per the tech steering (TypeScript, Vite).
    - _Requirements: 3.5, 7.4_
  - [ ] 1.2 Implement `extractFrames(samples, sampleRateHz)` in `dsp/mfcc.ts` (25 ms window, 10 ms hop, 13 coefficients)
    - _Requirements: 2.1_
  - [ ] 1.3 Write property test for frame count and shape (Property 1)
    - **Property 1: Frame extraction produces the exact expected count and shape**
    - Feature: voice-calibration, Property 1: frame extraction produces the exact expected count and shape
    - **Validates: Requirements 2.1**
  - [ ] 1.4 Implement `selectVoicedFrames(frames)` in `dsp/mfcc.ts` using the 10%-of-max-RMS threshold
    - _Requirements: 2.2_
  - [ ] 1.5 Write property test for voiced-frame threshold characterization (Property 2)
    - **Property 2: Voiced-frame selection is fully characterized by the RMS threshold**
    - Feature: voice-calibration, Property 2: voiced-frame selection is fully characterized by the RMS threshold
    - **Validates: Requirements 2.2**
  - [ ] 1.6 Write property test for amplitude-scaling invariance (Property 3)
    - **Property 3: Voiced-frame selection is invariant to amplitude scaling**
    - Feature: voice-calibration, Property 3: voiced-frame selection is invariant to amplitude scaling
    - **Validates: Requirements 2.4**

- [ ] 2. Implement per-class Gaussian training
  - [ ] 2.1 Implement `trainClassModel(frames)` in `dsp/train.ts` with variance floor and non-finite-input rejection
    - _Requirements: 3.1, 3.2, 3.5_
  - [ ] 2.2 Write property test for mean correctness (Property 4)
    - **Property 4: Trained mean equals the arithmetic mean of the input frames**
    - Feature: voice-calibration, Property 4: trained mean equals the arithmetic mean of the input frames
    - **Validates: Requirements 3.1**
  - [ ] 2.3 Write property test for the variance floor invariant (Property 5)
    - **Property 5: Trained variance never falls below the variance floor**
    - Feature: voice-calibration, Property 5: trained variance never falls below the variance floor
    - **Validates: Requirements 3.2**
  - [ ] 2.4 Write property test for order-independence and determinism (Property 6)
    - **Property 6: Training is order-independent and deterministic**
    - Feature: voice-calibration, Property 6: training is order-independent and deterministic
    - **Validates: Requirements 3.3, 3.4**
  - [ ] 2.5 Write property test for non-finite input rejection (Property 7)
    - **Property 7: Training rejects non-finite input**
    - Feature: voice-calibration, Property 7: training rejects non-finite input
    - **Validates: Requirements 3.5**

- [ ] 3. Implement separability scoring and frame classification
  - [ ] 3.1 Implement `bhattacharyyaDistance(a, b)` and `computeSeparability(models)` in `dsp/separability.ts`
    - _Requirements: 4.1, 4.4, 4.5_
  - [ ] 3.2 Write property test for structural completeness, symmetry, and non-negativity (Property 8)
    - **Property 8: Separability scoring is complete, symmetric, and non-negative**
    - Feature: voice-calibration, Property 8: separability scoring is complete, symmetric, and non-negative
    - **Validates: Requirements 4.1, 4.4**
  - [ ] 3.3 Write property test for zero self-separability (Property 9)
    - **Property 9: Self-separability is zero**
    - Feature: voice-calibration, Property 9: self-separability is zero
    - **Validates: Requirements 4.5**
  - [ ] 3.4 Implement `classify(frame, models)` in `dsp/classify.ts` with equal class priors and numerically stable log-likelihoods
    - _Requirements: 5.1, 5.2, 5.3, 5.5_
  - [ ] 3.5 Write property test for argmax correctness (Property 10)
    - **Property 10: Classification selects the highest-posterior class**
    - Feature: voice-calibration, Property 10: classification selects the highest-posterior class
    - **Validates: Requirements 5.1**
  - [ ] 3.6 Write property test for the posterior simplex and confidence bound (Property 11)
    - **Property 11: Posteriors form a valid probability distribution and bound confidence**
    - Feature: voice-calibration, Property 11: posteriors form a valid probability distribution and bound confidence
    - **Validates: Requirements 5.2, 5.3**
  - [ ] 3.7 Write property test for equidistant-frame minimum confidence (Property 12)
    - **Property 12: Equidistant frames yield the minimum confidence**
    - Feature: voice-calibration, Property 12: equidistant frames yield the minimum confidence
    - **Validates: Requirements 5.4**
  - [ ] 3.8 Write property test for numerical stability at large magnitudes (Property 13)
    - **Property 13: Classification stays numerically stable for large-magnitude frames**
    - Feature: voice-calibration, Property 13: classification stays numerically stable for large-magnitude frames
    - **Validates: Requirements 5.5**
  - [ ] 3.9 Write statistical property test for accuracy on well-separated synthetic classes (Property 14)
    - **Property 14: Well-separated synthetic classes classify accurately**
    - Feature: voice-calibration, Property 14: well-separated synthetic classes classify accurately
    - Use a reduced iteration count (10 runs) given per-run simulation cost.
    - **Validates: Requirements 5.6**

- [ ] 4. Implement profile serialization and the motion gate
  - [ ] 4.1 Implement `serializeProfile(profile)` and `deserializeProfile(json)` in `dsp/profile.ts` with shape and finiteness validation
    - _Requirements: 7.3, 7.4_
  - [ ] 4.2 Write property test for the serialization round trip (Property 19)
    - **Property 19: Profile serialization round-trips**
    - Feature: voice-calibration, Property 19: profile serialization round-trips
    - **Validates: Requirements 7.3**
  - [ ] 4.3 Write property test for rejection of invalid serialized data (Property 20)
    - **Property 20: Profile deserialization rejects invalid data**
    - Feature: voice-calibration, Property 20: profile deserialization rejects invalid data
    - **Validates: Requirements 7.4**
  - [ ] 4.4 Implement `applyMotionGate(classification, threshold, trainedModelCount)` in `app/motionGate.ts`
    - _Requirements: 6.1, 6.2, 6.3, 6.6_
  - [ ] 4.5 Write property test for threshold pass-through behavior (Property 15)
    - **Property 15: The motion gate passes through exactly when confidence meets the threshold**
    - Feature: voice-calibration, Property 15: the motion gate passes through exactly when confidence meets the threshold
    - **Validates: Requirements 6.1, 6.2**
  - [ ] 4.6 Write property test for blocking without a full model set or classification (Property 16)
    - **Property 16: The motion gate blocks motion without a full model set or a classification**
    - Feature: voice-calibration, Property 16: the motion gate blocks motion without a full model set or a classification
    - **Validates: Requirements 6.3, 6.6**
  - [ ] 4.7 Write property test for threshold monotonicity (Property 17)
    - **Property 17: Raising the confidence threshold never admits more frames**
    - Feature: voice-calibration, Property 17: raising the confidence threshold never admits more frames
    - **Validates: Requirements 6.4**
  - [ ] 4.8 Implement confidence-threshold validation in `app/motionGate.ts` (reject values outside 0.50 to 0.99 and keep the current value)
    - _Requirements: 6.5_
  - [ ] 4.9 Write property test for threshold input validation (Property 18)
    - **Property 18: Confidence threshold validation rejects out-of-range values**
    - Feature: voice-calibration, Property 18: confidence threshold validation rejects out-of-range values
    - **Validates: Requirements 6.5**

- [ ] 5. Checkpoint - dsp package and motion gate complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement the app layer: Recorder and Calibration_UI
  - [ ] 6.1 Implement `Recorder.record(durationSec)` in `app/recorder.ts` over `getUserMedia`, rejecting on permission denial
    - _Requirements: 1.1, 1.3_
  - [ ] 6.2 Implement the `Calibration_UI` recording flow in `app/calibrationUi.ts`: countdown display, re-record, insufficient-voiced-frames rejection, completion marking
    - _Requirements: 1.2, 1.4, 1.5, 2.3_
  - [ ] 6.3 Implement the separability warning display in `app/calibrationUi.ts` (shown, hidden, kept visible on continue)
    - _Requirements: 4.2, 4.3, 4.6_
  - [ ] 6.4 Write unit tests for Requirements 1.3, 1.4, 1.5, 2.3, 4.2, 4.3, 4.6 using mocked `getUserMedia` and fixed model fixtures
    - _Requirements: 1.3, 1.4, 1.5, 2.3, 4.2, 4.3, 4.6_

- [ ] 7. Implement Profile persistence and the threshold setting
  - [ ] 7.1 Implement `app/profileStore.ts` wrapping `localStorage` (save on completion, load with fallback to untrained, delete), the delete-profile control, and the confidence-threshold setting UI that uses the validation from 4.8
    - _Requirements: 6.5, 7.1, 7.2, 7.4, 7.6_
  - [ ] 7.2 Write unit tests for save-on-complete, load-on-startup, delete control, and corrupt-profile fallback using mocked `localStorage`
    - _Requirements: 7.1, 7.2, 7.4, 7.6_

- [ ] 8. Implement the Cursor_Controller and wire the real-time pipeline into the app
  - [ ] 8.1 Implement `Cursor_Controller` in `app/cursorController.ts` consuming `Motion_Gate` output and driving the on-page cursor position
    - _Requirements: 6.1, 6.2_
  - [ ] 8.2 Wire `Recorder` → `extractFrames` → `classify` → `applyMotionGate` → `Cursor_Controller` in `app/pipeline.ts`
    - _Requirements: 5.1, 6.1, 6.2, 6.3, 6.6_
  - [ ] 8.3 Assemble `Calibration_UI`, the pipeline, `Cursor_Controller`, and `profileStore` in the Vite entry point; confirm the build produces a static, backend-free bundle deployable to Vercel
    - _Requirements: 7.5_

- [ ] 9. Checkpoint - app layer and wiring complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Add Playwright browser tests with Chromium fake-mic WAV input
  - [ ] 10.1 Test recording duration and countdown display against a known-length fake-mic WAV source
    - _Requirements: 1.1, 1.2_
  - [ ] 10.2 Test that zero network requests occur during a full calibration-and-classification run
    - _Requirements: 7.5_
  - [ ] 10.3 Benchmark classification latency (under 1 ms average over 10000 frames) and cursor-onset latency (under 50 ms)
    - _Requirements: 8.1, 8.2_
  - [ ] 10.4 Test at least 90% Voiced_Frame classification accuracy on held-out same-speaker WAV fixtures after calibration
    - _Requirements: 8.3_

## Notes

- Tasks 1-4 build the pure `dsp` package and the pure motion gate; each implementation sub-task is immediately followed by the property test(s) that validate it (Properties 1-20 from design.md).
- Task 3.9 (Property 14) uses a reduced iteration count because each run simulates 1000 frames × 4 classes of synthetic Gaussian data; all other property tests use at least 100 iterations.
- Tasks 6-8 build the browser app layer and use example-based unit tests (mocked `getUserMedia` and `localStorage`) rather than property tests, per the design's testing strategy.
- Task 10 (Playwright) runs last because it exercises the fully wired app (Task 8.3) end-to-end with Chromium fake-mic WAV input, matching the project's spike baseline measurement method.
- Tasks that write to the same file are placed in different waves of the dependency graph (for example 4.4 and 4.8 in `app/motionGate.ts`, and 6.2, 6.3, and 7.1 touching `app/calibrationUi.ts`).
- No task introduces a backend or external service call; the app remains a static, backend-free bundle per the product and tech steering.

## Task Dependency Graph

```mermaid
flowchart TD
    T1[1. Scaffold dsp + MFCC extraction] --> T2[2. Training]
    T1 --> T3[3. Separability + classification]
    T1 --> T4[4. Profile serialization + motion gate]
    T2 --> T5[5. Checkpoint: dsp complete]
    T3 --> T5
    T4 --> T5
    T5 --> T6[6. Recorder + Calibration_UI]
    T6 --> T7[7. Profile persistence + threshold setting]
    T7 --> T8[8. Cursor_Controller + pipeline + entry point]
    T8 --> T9[9. Checkpoint: app layer complete]
    T9 --> T10[10. Playwright browser tests]
```

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1", "3.1", "3.4", "4.1", "4.4"] },
    { "id": 2, "tasks": ["1.3", "1.4", "2.2", "3.2", "3.5", "4.2", "4.5", "4.8"] },
    { "id": 3, "tasks": ["1.5", "2.3", "3.3", "3.6", "4.3", "4.6"] },
    { "id": 4, "tasks": ["1.6", "2.4", "3.7", "4.7"] },
    { "id": 5, "tasks": ["2.5", "3.8", "4.9"] },
    { "id": 6, "tasks": ["3.9"] },
    { "id": 7, "tasks": ["5"] },
    { "id": 8, "tasks": ["6.1"] },
    { "id": 9, "tasks": ["6.2"] },
    { "id": 10, "tasks": ["6.3"] },
    { "id": 11, "tasks": ["6.4"] },
    { "id": 12, "tasks": ["7.1"] },
    { "id": 13, "tasks": ["7.2"] },
    { "id": 14, "tasks": ["8.1"] },
    { "id": 15, "tasks": ["8.2"] },
    { "id": 16, "tasks": ["8.3"] },
    { "id": 17, "tasks": ["9"] },
    { "id": 18, "tasks": ["10.1", "10.2", "10.3", "10.4"] }
  ]
}
```
