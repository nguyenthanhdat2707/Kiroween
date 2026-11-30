# ADR-001 · Static app and shared DSP boundary

**Status:** Proposed  
**Scope:** R3, R5, R6, R12

## Context

The same signal path needs to drive a browser cursor and score labelled PCM in Node. The app must keep user data local. The schedule calls for the implementation and test roles to work against shared typed interfaces. **DOC:** [Requirements](../../../../.kiro/specs/vocal-joystick/requirements.md), [debate S1–S3](../../../spec-debate/SYNTHESIS.md).

## Options

- A layered static app with one app shell and a pure DSP workspace.
- A single browser script derived directly from the spike.
- A Worker-first event architecture with a transport contract for every DSP operation.

## Decision

Use a layered static app with a pure strict TypeScript `@vj/dsp` workspace. Export the framer, model, gates, calibration, parsers, evaluation and scoring through its public entry point. Browser adapters own capture, clocks, persistence and rendering. Keep the named `FrameSource`, runtime pipeline, calibration and app mode contracts. Publish typed stubs for paired implementation and test work after the Task 1 gate pairing is resolved. **DOC:** [Frozen design](../../../../.kiro/specs/vocal-joystick/design.md), [review1](../../../spec-debate/review1.json).

## Consequences

**HYPOTHESIS:** One shared path lowers the chance of browser and harness drift. The shell stays responsible for adapter wiring and error handling. Keep architecture boundaries stable across Voice Studio and Fitts concept variants. Revisit transport boundaries if the designated laptop demonstrates repeatable timing failures. [Architecture stack](../STACK.md).
