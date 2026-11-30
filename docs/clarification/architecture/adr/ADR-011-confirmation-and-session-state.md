# ADR-011 · Confirmation detectors and session state

- **Status** · Proposed
- **Extends** · [ADR-004](ADR-004-app-mode-and-mic-lifecycle.md)
- **Scope** · R1.14, R3.8, R8–R10, R12–R14

## Context

Voice, Voice-Rest, Rest, drawing phase and Menu can vary independently. A sensor loss or mode change can occur while a gesture is in flight or an asynchronous media start is pending. [Interaction decision](../../../../kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md)

## Decision

Use `transition(mode, event)` with independent input, availability and menu state plus a contained DrawState. Two concrete detectors behind one non-generic interface report onset, completion and progress. The shared arbiter owns latching, timing, rejection precedence and shared lockout. Voice-Rest requires local audio coverage for its speech veto. Close the reducer around layout changes, tagged one-shot timers, and results for media, centre measurement and PNG export. The shell owns handles; Stop advances generation before idempotent disposal. [Architecture §3](../ARCHITECTURE-v2.md#3-recognition-and-interaction)

## Consequences

Generation, context and request tags guard races and make them replayable. Native fallback remains usable during sensor lock. Align the optional Voice-Rest readiness field and the `locked-out` rejection's `speech-veto` detail through Kiro `vj-spec`. [Spec change list](../ARCHITECTURE-v2.md#spec-change-list)
