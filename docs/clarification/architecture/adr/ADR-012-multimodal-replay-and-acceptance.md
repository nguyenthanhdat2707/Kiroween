# ADR-012 · Multimodal replay and acceptance evidence

- **Status** · Proposed
- **Extends** · [ADR-005](ADR-005-replay-and-browser-testing.md)
- **Scope** · R3, R5, R6, R9.10, R13.11, R14.9, R16.4, R17.3

## Context

Chromium’s default fake camera exercises capture without a tracked face. Recorded results and a face clip cover the adapter-to-command path while keeping release builds free of a browser probe. [Tasks 8.5/13](../../../../.kiro/specs/vocal-joystick/tasks.md)

## Decision

Use Vitest in Node, seeded fast-check and aligned WAV/flat HeadSample replay through the production reducers. Exercise the pure camera mapper with recorded landmarker result JSON. Task 8.5 pairs the Day 1 Node slice with PNG pixel checks. Playwright also drives the live production adapter with a cleared Y4M face clip and fake WAV, checking cursor movement and fused PLACE. The faceless fake camera verifies startup lock. Keep owner T1–T6 separate from proxy evidence and freeze tuning before held-out scoring. [Architecture §5](../ARCHITECTURE-v2.md#5-test-and-gate-strategy)

## Consequences

Browser regression needs a local cleared fixture with verified audio/video alignment. Missing required test fixtures block the paired check. The coordinator scopes the gate before Task 1, with READY/BLOCKED and required test pairs. Until that works, local smoke evidence is provisional. [R5/R6/R16](../../../../.kiro/specs/vocal-joystick/requirements.md)
