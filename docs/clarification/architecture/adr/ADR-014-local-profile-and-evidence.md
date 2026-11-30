# ADR-014 · Local profile, tuning and owner evidence

- **Status** · Proposed
- **Supersedes in v2** · [ADR-007](ADR-007-local-data-and-diagnostics.md) profile schema v1 and opt-in `window.__vjProbe` contract
- **Scope** · R1, R4.10, R10.3, R12.7, R15, R17–R19

## Context

Calibration now includes sound parameters, neutral pose and mouth characteristics. The owner needs synchronized evidence to tune latch and command thresholds. Node replay uses the production core path. [Spec design](../../../../.kiro/specs/vocal-joystick/design.md)

## Decision

Compose schema-v2 Profile from DSP audio parameters and web pose/mouth calibration. Validate the complete profile and settings before storage. Invalid or unsupported profiles require retraining. Report save errors and retain the valid in-memory profile. Keep media transient; use bounded owner logs with timing provenance, layout/context and dispatch order, exported only by explicit download. HUD uses active time. Slider changes preview locally, then apply a validated batch on commit and preserve the live One Euro state. Tuning is session-only and frozen for held-out tests. [Architecture §§1, 7](../ARCHITECTURE-v2.md#7-privacy-and-local-diagnostics)

## Consequences

Existing schema-v1 users recalibrate. Replay needs a versioned log with timing/context and truncation markers. Confirm the optional Voice-Rest readiness field and tuning commit cadence with Kiro `vj-spec`. [R10/R12/R17/R18](../../../../.kiro/specs/vocal-joystick/requirements.md)
