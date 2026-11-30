# ADR-004 · Pure app-mode reducer and one microphone session

**Status:** Proposed  
**Scope:** R1, R3.10, R7–R9, R12

## Context

Switching among screens must preserve live capture. App state needs to capture full lifecycle transitions and failed or interrupted capture without coupling every frame to a render. **DOC:** [R7–R9/R12](../../../../.kiro/specs/vocal-joystick/requirements.md), [AppMode design](../../../../.kiro/specs/vocal-joystick/design.md).

## Options

- Pure reducer for discrete events, an app-shell effect runner and controller-local frame/draw/trial state.
- Implicit state managed by views or by a single global store for both modes and frames.
- A library-backed statechart or store.

## Decision

Use `transition(mode, event)` and a single effect runner that owns one mic stream/context and teardown. Screens subscribe or unsubscribe without restarting audio. Keep cursor, dwell, draw and trial state with their controllers. On stop or track end, close resources, zero motion, lift the pen and clear dwell. On stall, zero motion/reset gates and allow fresh input to resume. Scope motion and paint to the current session. **HYPOTHESIS:** An idempotent teardown and cancellation token protect against late async completion. **DOC:** [Design error handling](../../../../.kiro/specs/vocal-joystick/design.md), [Web Audio](https://www.w3.org/TR/webaudio-1.1/).

## Consequences

Mode transitions can be unit-tested with typed events and an injected clock. A separate first-run decision still determines how a user without a usable profile reaches any required recovery or warning controls. Reconsider a statechart only if a new concept creates enough interruptible workflows to make the reducer hard to audit. [Concept decisions](../STACK.md#3-decisions-conditional-on-the-product-concept).
