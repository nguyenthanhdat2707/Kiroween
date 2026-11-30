# Design Document

## Overview

Voice calibration is a browser-only feature with two cooperating layers:

1. **`dsp` package** (pure TypeScript, no DOM/Web Audio APIs): MFCC extraction, voiced-frame selection, per-class Gaussian training, separability scoring, and frame classification with confidence. This is the testable core — deterministic, synchronous, and free of I/O.
2. **App layer** (Vite + browser APIs): `Recorder` (MediaStream capture), `Calibration_UI` (React-free or minimal DOM, guides the 4-sound flow, shows warnings/timers), `Cursor_Controller` and `Motion_Gate` (consume classification output and drive on-page cursor motion), and `Profile` persistence (localStorage).

The split exists so the DSP logic — the part with real correctness requirements (Requirements 2, 3, 4, 5) — can be tested with Vitest + fast-check without a browser, while the thin app layer is covered by Playwright using Chromium's fake-microphone WAV input (Requirements 1, 6, 7, 8).

No audio, frames, or model data ever leave the browser (Requirement 7.5): there is no backend, and the only network-independent persistence is `localStorage`.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        Mic[Microphone] --> Recorder
        Recorder -->|Float32 samples| DSP[DSP Package]
        DSP -->|MFCC_Frame[]| DSP
        DSP -->|Class_Model| Store[(localStorage Profile)]
        DSP -->|Posterior + Confidence| MotionGate[Motion_Gate]
        MotionGate --> CursorController[Cursor_Controller]
        CursorController --> Canvas[On-page cursor]
        Store --> DSP
        CalibrationUI[Calibration_UI] --> Recorder
        CalibrationUI --> DSP
        CalibrationUI --> Store
    end
```

Data flow for calibration:

1. `Calibration_UI` asks `Recorder` to capture 5.0s of audio for a `Sound_Class`.
2. `DSP_Package.extractFrames(samples, sampleRate)` → `MFCC_Frame[]`.
3. `DSP_Package.selectVoicedFrames(frames)` → `MFCC_Frame[]` (subset).
4. `Calibration_UI` checks the count (Requirement 2.3); if ≥100, calls `DSP_Package.trainClassModel(voicedFrames)` → `Class_Model`.
5. Once all 4 are trained, `DSP_Package.computeSeparability(models)` → 6 `Separability_Score`s; `Calibration_UI` renders warnings.
6. `Calibration_UI` saves `Profile` (4 `Class_Model`s + `Confidence_Threshold`) to `localStorage`.

Data flow for runtime cursor control:

1. `Recorder` streams live audio frames to `DSP_Package.extractFrames` → `MFCC_Frame[]` incrementally (one frame per 10ms hop).
2. For each frame, `DSP_Package.classify(frame, models)` → `{ posteriors, sound_class, confidence }`.
3. `Motion_Gate.apply(classification, threshold, modelsTrainedCount)` → `displacement` (zero or pass-through).
4. `Cursor_Controller` integrates displacement into on-page cursor position.

## Components and Interfaces

### `dsp` package (pure TS, the unit under test)

```ts
// dsp/types.ts
export type MfccFrame = { coeffs: number[]; rms: number }; // coeffs.length === 13
export type ClassModel = { mean: number[]; variance: number[] }; // length 13 each
export type Posteriors = [number, number, number, number];
export type Classification = {
  posteriors: Posteriors;
  soundClass: 0 | 1 | 2 | 3;
  confidence: number;
};

// dsp/mfcc.ts
export function extractFrames(samples: Float32Array, sampleRateHz: number): MfccFrame[];
export function selectVoicedFrames(frames: MfccFrame[]): MfccFrame[]; // RMS >= 0.10 * max RMS

// dsp/train.ts
export function trainClassModel(frames: MfccFrame[]): ClassModel; // throws DspError on NaN/Infinity input or <1 frame
export class DspError extends Error {}

// dsp/separability.ts
export function bhattacharyyaDistance(a: ClassModel, b: ClassModel): number;
export function computeSeparability(models: [ClassModel, ClassModel, ClassModel, ClassModel]):
  { pairs: [[0|1|2|3, 0|1|2|3], number][] }; // 6 pairs

// dsp/classify.ts
export function classify(frame: MfccFrame, models: [ClassModel, ClassModel, ClassModel, ClassModel]): Classification;

// dsp/profile.ts
export type Profile = { models: [ClassModel, ClassModel, ClassModel, ClassModel]; confidenceThreshold: number };
export function serializeProfile(p: Profile): string;
export function deserializeProfile(json: string): Profile; // throws DspError if malformed/wrong length/non-finite
```

Design notes:
- `extractFrames` is pure arithmetic over a `Float32Array`; no Web Audio objects cross this boundary, so it is testable with plain arrays in Vitest/fast-check.
- `trainClassModel` and `classify` take/return plain data (no classes with hidden state), which keeps them property-testable and serializable.
- Equal class priors (Requirement glossary: "Posterior … computed from Class_Model log-likelihoods with equal class priors") means `classify` never needs prior probabilities as input — they are baked in as 0.25 each.
- `DspError` is the single error type the DSP package throws; the app layer catches it at call sites described in Requirements 2.3, 3.5, 7.4.

### App layer

```ts
// app/recorder.ts
export class Recorder {
  record(durationSec: number): Promise<Float32Array>; // 5.0s ± 0.1s, rejects on permission denial
}

// app/calibrationUi.ts — orchestrates Requirement 1, 2.3, 4.2-4.3, 4.6, 7.1-7.2, 7.4, 7.6
// app/motionGate.ts
export function applyMotionGate(
  classification: Classification | null,
  threshold: number,
  trainedModelCount: number
): { dx: number; dy: number; soundClass: (0|1|2|3) | null };

// app/cursorController.ts — integrates gated output into cursor position, drives <canvas> or absolutely-positioned element
// app/profileStore.ts — wraps localStorage get/set/delete around dsp/profile.ts (de)serialization
```

`Motion_Gate` is implemented as a pure function (`applyMotionGate`) so Requirement 6.4 (monotonicity) and 6.3/6.6 (zero-model / zero-voiced-frame cases) are property-testable without a real `Cursor_Controller`.

## Data Models

| Type | Shape | Invariants |
|---|---|---|
| `MfccFrame` | `{ coeffs: number[13], rms: number }` | all 13 coeffs finite; `rms >= 0` |
| `ClassModel` | `{ mean: number[13], variance: number[13] }` | all finite; every `variance[i] >= 1e-4` (Variance_Floor) |
| `Posteriors` | `[number, number, number, number]` | each in `[0,1]`; sum = 1 (±1e-9) |
| `Classification` | `{ posteriors, soundClass, confidence }` | `confidence = max(posteriors)`; `confidence` ∈ `[0.25, 1]` |
| `Profile` | `{ models: ClassModel[4], confidenceThreshold: number }` | `confidenceThreshold` ∈ `[0.50, 0.99]`; each model valid `ClassModel` |

`localStorage` stores `Profile` as a single JSON string under one key (e.g. `vj.profile.v1`). A version field is included so a future format change can distinguish malformed-old vs malformed-new data, though Requirement 7.4 only requires discarding anything invalid.


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The properties below cover the pure `dsp` package and the pure `applyMotionGate` function. UI orchestration, storage I/O, microphone timing, and end-to-end latency/accuracy benchmarks are deliberately left to unit/example and Playwright tests (see Testing Strategy) because they either involve the browser environment directly or are single concrete scenarios rather than universal input/output relationships.

### Property 1: Frame extraction produces the exact expected count and shape

*For any* duration `D >= 0.025` seconds and any `Float32Array` of samples of that duration, `extractFrames` SHALL return exactly `floor((D - 0.025) / 0.010) + 1` frames, and every returned frame SHALL have exactly 13 finite coefficients.

**Validates: Requirements 2.1**

### Property 2: Voiced-frame selection is fully characterized by the RMS threshold

*For any* non-empty set of `MfccFrame`s, `selectVoicedFrames` SHALL return exactly the subset of frames whose `rms` is at least 10% of the maximum `rms` in the set, and no frame outside that subset.

**Validates: Requirements 2.2**

### Property 3: Voiced-frame selection is invariant to amplitude scaling

*For any* `Recording` and any positive scale factor, scaling every sample by that factor before extracting frames SHALL leave the set of selected Voiced_Frame indices unchanged.

**Validates: Requirements 2.4**

### Property 4: Trained mean equals the arithmetic mean of the input frames

*For any* set of at least 100 Voiced_Frames, `trainClassModel` SHALL produce a `ClassModel` whose mean vector equals the per-coefficient arithmetic mean of the input frames, within an absolute tolerance of 1e-9.

**Validates: Requirements 3.1**

### Property 5: Trained variance never falls below the variance floor

*For any* set of at least 100 Voiced_Frames, including sets where all frames are identical, every coefficient of the resulting `ClassModel`'s variance vector SHALL be at least the Variance_Floor (1e-4).

**Validates: Requirements 3.2**

### Property 6: Training is order-independent and deterministic

*For any* set of at least 100 Voiced_Frames and any permutation of that set, training on the permuted set SHALL produce a `ClassModel` equal to the `ClassModel` trained on the original order, within an absolute tolerance of 1e-9; training twice on the same input (same order) SHALL produce identical `ClassModel`s.

**Validates: Requirements 3.3, 3.4**

### Property 7: Training rejects non-finite input

*For any* set of Voiced_Frames in which at least one coefficient is NaN or infinite, `trainClassModel` SHALL throw a `DspError` and SHALL NOT return a `ClassModel`.

**Validates: Requirements 3.5**

### Property 8: Separability scoring is complete, symmetric, and non-negative

*For any* four `ClassModel`s, `computeSeparability` SHALL return exactly the 6 distinct unordered pairs of the four Sound_Classes, and for any two `ClassModel`s A and B among them, `Separability_Score(A, B)` SHALL equal `Separability_Score(B, A)` and SHALL be at least 0.

**Validates: Requirements 4.1, 4.4**

### Property 9: Self-separability is zero

*For any* `ClassModel` A, `Separability_Score(A, A)` SHALL equal 0, within an absolute tolerance of 1e-9.

**Validates: Requirements 4.5**

### Property 10: Classification selects the highest-posterior class

*For any* `MfccFrame` and any four trained `ClassModel`s, `classify` SHALL return a `soundClass` equal to the index of the maximum value in the returned `posteriors`.

**Validates: Requirements 5.1**

### Property 11: Posteriors form a valid probability distribution and bound confidence

*For any* `MfccFrame` and any four `ClassModel`s, each returned `Posterior` SHALL lie in `[0, 1]`, the four `Posterior`s SHALL sum to 1 within an absolute tolerance of 1e-9, and the resulting `Confidence` (the maximum `Posterior`) SHALL lie in `[0.25, 1]`.

**Validates: Requirements 5.2, 5.3**

### Property 12: Equidistant frames yield the minimum confidence

*For any* `MfccFrame` and any four identical `ClassModel`s (log-likelihood under each class is equal by construction), `classify` SHALL return a `Confidence` of 0.25, within an absolute tolerance of 1e-9.

**Validates: Requirements 5.4**

### Property 13: Classification stays numerically stable for large-magnitude frames

*For any* `MfccFrame` whose coefficients have magnitudes up to 1e6, and any four trained `ClassModel`s, `classify` SHALL return four finite `Posterior` values.

**Validates: Requirements 5.5**

### Property 14: Well-separated synthetic classes classify accurately

*For any* four `ClassModel`s trained on synthetic Gaussian data whose every pairwise `Separability_Score` is at least 4.0, classifying 1000 held-out frames drawn from each class's generating distribution SHALL correctly identify the source class for at least 90% of the frames per class.

**Validates: Requirements 5.6**

### Property 15: The motion gate passes through exactly when confidence meets the threshold

*For any* `Classification`, any `Confidence_Threshold` in `[0.50, 0.99]`, and four trained models, `applyMotionGate` SHALL output zero displacement when `Confidence` is below the threshold, and SHALL pass through the classified Sound_Class when `Confidence` is at or above the threshold.

**Validates: Requirements 6.1, 6.2**

### Property 16: The motion gate blocks motion without a full model set or a classification

*For any* input where fewer than four `ClassModel`s are trained, or where no classification is available (no Voiced_Frame present), `applyMotionGate` SHALL output zero displacement regardless of any other input.

**Validates: Requirements 6.3, 6.6**

### Property 17: Raising the confidence threshold never admits more frames

*For any* sequence of `Classification`s and any two thresholds `t1 <= t2` in `[0.50, 0.99]`, the number of frames that pass the Motion_Gate at threshold `t2` SHALL be less than or equal to the number that pass at threshold `t1`.

**Validates: Requirements 6.4**

### Property 18: Confidence threshold validation rejects out-of-range values

*For any* current `Confidence_Threshold` and any proposed value outside `[0.50, 0.99]`, the system SHALL reject the proposed value and SHALL keep the current `Confidence_Threshold` unchanged.

**Validates: Requirements 6.5**

### Property 19: Profile serialization round-trips

*For any* valid `Profile`, `deserializeProfile(serializeProfile(p))` SHALL produce a `Profile` equal to `p`, within an absolute tolerance of 1e-12 on every number.

**Validates: Requirements 7.3**

### Property 20: Profile deserialization rejects invalid data

*For any* string that is malformed JSON, or valid JSON whose shape has a `ClassModel` vector of length other than 13, or that contains a non-finite number anywhere in a `ClassModel`, `deserializeProfile` SHALL throw a `DspError` and SHALL NOT return a `Profile`.

**Validates: Requirements 7.4**

## Error Handling

- **`DspError`** is the single error type thrown by the `dsp` package. It is thrown by `trainClassModel` on non-finite input (Requirement 3.5) and by `deserializeProfile` on malformed, wrong-length, or non-finite saved data (Requirement 7.4). `classify` and `computeSeparability` never throw for finite input, including extreme magnitudes (Requirement 5.5) — this keeps the real-time classification path on the happy path at all times.
- **Microphone permission denial** (Requirement 1.3) is caught at the `Recorder.record()` call site in `Calibration_UI`; the UI shows a persistent message and leaves all four `Sound_Class`es untrained. No `dsp` call is made.
- **Insufficient Voiced_Frames** (Requirement 2.3) is a `Calibration_UI`-level check on the length of `selectVoicedFrames`'s output, not a `dsp` exception — fewer than 100 voiced frames is an expected, recoverable outcome, not an error condition.
- **Corrupt saved Profile** (Requirement 7.4): `Calibration_UI` wraps `deserializeProfile` in a try/catch at startup; any thrown `DspError` (or JSON parse error) results in discarding the stored value and starting with all four `Sound_Class`es untrained, exactly as if nothing were saved.
- **Out-of-range threshold input** (Requirement 6.5) is validated by the settings UI before `Profile.confidenceThreshold` is mutated; invalid input is rejected synchronously with no partial state change.

## Testing Strategy

**Unit tests (Vitest)** cover specific examples and edge cases that are not universal properties:
- Requirement 1.3: microphone permission denied → message shown, all classes untrained (mocked `getUserMedia` rejection).
- Requirement 1.4: re-record discards previous Recording/Class_Model.
- Requirement 1.5: calibration marked complete once all four classes are trained.
- Requirement 2.3: fewer than 100 Voiced_Frames → rejection UI path (using a fixed small frame set).
- Requirement 4.2, 4.3, 4.6: separability warning shown/not shown/persisted-on-continue (fixed model fixtures crafted to be above/below the threshold).
- Requirement 7.1, 7.2, 7.6: Profile save-on-complete, load-on-startup, delete control (mocked `localStorage`).
- `DspError` is thrown with the expected message/shape for each error path in Error Handling.

**Property tests (fast-check + Vitest)** implement Properties 1–20 above. Each test:
- Uses `fc.assert(fc.property(...), { numRuns: 100 })` or higher (Property 14's synthetic-accuracy check uses `numRuns: 10` given its per-run cost of simulating 1000×4 frames, since it is a statistical acceptance check rather than a shrink-oriented invariant).
- Is tagged with a comment: `// Feature: voice-calibration, Property N: <property text>`.
- Lives alongside the `dsp` package (e.g. `dsp/mfcc.property.test.ts`, `dsp/train.property.test.ts`, `dsp/separability.property.test.ts`, `dsp/classify.property.test.ts`, `dsp/profile.property.test.ts`, `app/motionGate.property.test.ts`).
- Uses custom fast-check arbitraries for `MfccFrame`, `ClassModel`, and `Profile` that always generate finite numbers (a separate arbitrary deliberately injects NaN/Infinity for Properties 7 and 20).

**Browser/E2E tests (Playwright, Chromium fake-mic WAV input)** cover behavior that only exists at the browser integration level:
- Requirement 1.1, 1.2: recording duration and countdown display, using a fake-mic WAV source of known length.
- Requirement 7.5: assert zero network requests are observed during a full calibration + classification run.
- Requirement 8.1: average classification latency over 10000 frames stays under 1 ms on the CI runner (benchmark, not PBT).
- Requirement 8.2: cursor begins moving within 50 ms of sound onset in a fake-mic recording.
- Requirement 8.3: ≥90% of Voiced_Frames in held-out same-speaker WAV fixtures classify correctly after calibration.

This mirrors the spike baseline measurement method (headless Chromium, fake mic) so results are directly comparable to the 93.6% accuracy / ~43 ms latency baseline already recorded for the project.
