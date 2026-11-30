# ADR-007 · Guarded local storage and in-memory diagnostics

**Status:** Proposed  
**Scope:** R1.13–R1.18, R3.8–R3.10, R4.9, R9.12, R11.8, R12

## Context

Calibration needs to survive a page reload. DSP diagnostics need frame timing, gate and coverage signals. R12 limits browser storage to the profile and interface settings and keeps audio-derived data local. **DOC:** [R1/R12](../../../../.kiro/specs/vocal-joystick/requirements.md), [store and probe contracts](../../../../.kiro/specs/vocal-joystick/design.md).

## Options

- Two versioned localStorage keys, small visible status area and opt-in in-memory probe.
- IndexedDB with diagnostic history, or session-only storage.
- Console-only logs or a hosted diagnostics SDK.

## Decision

Persist only validated `vj.profile.v1` and `vj.settings.v1`. Keep raw PCM in the framing path, features transient, strokes and Fitts logs in memory, and PNG export as a deliberate local action. Capture existing decision/timing events in a bounded local window through `?probe=1` and `window.__vjProbe.frames`, with no PCM, MFCC, profile, drawing or trial payloads. Surface capture overflow. Normal product status stays visible. **DOC:** [HTML Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html), [Design Data Models](../../../../.kiro/specs/vocal-joystick/design.md). **HYPOTHESIS:** A harness-only build flag could minimize overhead and accidental exposure.

## Consequences

Origin/storage resets can require recalibration. Storage errors must leave a usable in-memory profile and a clear notice. Verify deployed network behavior and inspect the two storage keys in a full session. Revisit the storage backend only for approved features that need additional structured local data. [Fixture and diagnostics contract](../STACK.md#fixture-and-diagnostics-contract).
