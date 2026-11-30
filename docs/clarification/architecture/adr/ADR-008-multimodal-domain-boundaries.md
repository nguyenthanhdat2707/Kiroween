# ADR-008 · Multimodal domain and adapter boundaries

- **Status** · Proposed
- **Extends** · [ADR-001](ADR-001-static-app-and-shared-dsp.md), [ADR-006](ADR-006-workspace-and-static-hosting.md)
- **Scope** · R3–R6, R10, R12–R14, R18

## Context

The board consumes pointer aim and intentional commands from different sensors. Replay in Node needs both streams and the same runtime decisions as the browser. Revision 2 assigns Fusion and Jaw_Gesture to `vj-vision`, while Architecture v2 asks for a separate `@vj/fusion` workspace. [Spec design](../../../../.kiro/specs/vocal-joystick/design.md) · [Architecture prompt](../prompts/arch-v2-multimodal.md)

## Decision

Keep signal processing in pure `@vj/dsp` and pose, mouth and pointer mapping in pure `@vj/vision`. Put joins, arbitration and jaw gesture detection in pure `@vj/fusion`. Fusion consumes public DSP/vision types and DSP constants. DSP and vision never import Fusion. A type-only `@vj/contracts` holds shared types, including the `Command` union and `CommandEvent` envelope, with no runtime or reverse dependencies. The web shell wires direct callbacks, using shared web types and a pure layout snapshot to keep pipeline and core independent. Task 2.1 checks package and web-folder edges with TypeScript resolution. [Architecture §§1, 4](../ARCHITECTURE-v2.md#1-boundaries-and-patterns)

## Consequences

The split adds workspace setup and import checks and keeps arbitration independent of the sensor implementations. Kiro `vj-spec` must align R14.8, glossary, public stubs and `Owns:` before Task 1. The coordinator updates steering and scoped gate support. [Spec change list](../ARCHITECTURE-v2.md#spec-change-list)
