# ADR-005 · Deterministic DSP replay and real browser capture tests

**Status:** Proposed  
**Scope:** R3.8–R3.11, R4.7, R5, R6, R9.2, R12

## Context

**MEASURED:** Browser fake-mic replay exercised real capture but a contended run's clock assumption mis-scored labelled audio. The core signal path can be replayed deterministically from PCM. [Spike report §3.2](../../../../kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md). **DOC:** [S1, S3, S12–S13](../../../spec-debate/SYNTHESIS.md).

## Options

- Vitest and fast-check in Node, plus Playwright Test with Chromium WAV capture for browser behavior.
- `node:test` with fast-check plus Playwright.
- Score labelled accuracy in Chromium alongside timing, or rely entirely on mocked browser audio.

## Decision

Use Vitest + fast-check for deterministic unit, property and parity checks. Score owner accuracy in Node through the runtime's DSP primitives with disjoint calibration, tuning and held-out takes. Test latency, silence, privacy, export and the live lifecycle with serial Playwright Chromium fake-mic runs. Keep proxy regression readiness and owner evidence separate. Record missing owner data as pending after the R3.8/task 13 inconsistency is resolved. **DOC:** [Design testing strategy](../../../../.kiro/specs/vocal-joystick/design.md), [review1](../../../spec-debate/review1.json), [Playwright parallelism](https://playwright.dev/docs/test-parallel#disable-parallelism), [Chromium media switches](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/media/base/media_switches.cc).

## Consequences

Two test entry points share the same production code and exercise distinct failure modes. Browser timing runs need isolated CPU, capture-coverage reporting and the designated Chromium revision. Owner acceptance remains pending until owner evidence exists. The coordinator still needs a pair-aware task gate and a fixture with established redistribution rights for checked-in parity. [Evidence and risks](../STACK.md#6-risks-and-unresolved-evidence).
