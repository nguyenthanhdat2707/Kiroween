# ADR-013 · Patched self-hosted vision runtime

- **Status** · Proposed
- **Extends** · [ADR-006](ADR-006-workspace-and-static-hosting.md), [ADR-007](ADR-007-local-data-and-diagnostics.md)
- **Supersedes in v2** · [STACK](../STACK.md)'s zero third-party runtime dependencies, `connect-src 'none'` and Blob worklet delivery
- **Scope** · R12, R13.1, R16

## Context

Face Landmarker supplies browser pose and blendshapes. The H4 provenance documents a usage logger in `@mediapipe/tasks-vision@1.2.3`, and the pinned original bundle contains the vendor endpoint. An official release build requires a tested local patch. [Bench vendor provenance](../../../experiments/h4/vendor/mediapipe/PROVENANCE.md) · [R16](../../../../.kiro/specs/vocal-joystick/requirements.md)

## Decision

Vendor the pinned patched JS, matching WASM and float16/1 model under `apps/web/public/vendor/mediapipe/`. Record version, upstream integrity, patch, notices and asset checksums. The build verifies vendored and emitted hashes and runs the static egress check, independently of install scripts. Coordinator-owned Vercel project config and production preview both enforce the CSP directives. Use CPU delegate for initial T1. Assert headers and hashes on the built artifact, and test browser egress on production preview and the corresponding Vercel preview. Observe load, ≥60 s steady, Stop and close, including failed requests and CSP violations. [Architecture §7](../ARCHITECTURE-v2.md#7-privacy-and-local-diagnostics)

## Consequences

The sole third-party runtime needs asset and provenance maintenance. Failed hash/static checks prevent a build. Missing CSP, unexpected egress or a failed runtime privacy check blocks release. A replacement needs local pose and blendshapes and the same evidence. [R16.2–R16.6](../../../../.kiro/specs/vocal-joystick/requirements.md)
