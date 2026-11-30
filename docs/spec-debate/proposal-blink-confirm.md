# Proposal: deliberate eye-blink pattern as a confirm source

Status: proposed by the owner during task 6.7 (2026-11-30); not implemented.
Process: full multi-agent debate before any spec change — Kiro (`vj-spec`), Codex, Antigravity (agy) and Claude each
review this proposal independently (false-positive risk, calibration cost, fit with R10 exclusivity, Day-2 scope);
the coordinator collects the positions, the owner decides, then `vj-spec` edits requirements/design/tasks.

## Idea
Add a third confirm source next to voiced "ah" (Voice) and the silent jaw open–close (Voice_Rest): a deliberate blink pattern, e.g. N quick blinks.

## Evidence / facts
- The Face Landmarker already returns `eyeBlinkLeft` and `eyeBlinkRight` blendshapes (no new dependency, no network).
- Blinks do not move the head, so the Latched_Position would stay stable (unlike speech-driven head motion).

## Risks
- Spontaneous blinking (~15–20/min) → a single blink cannot be a command; a pattern is required
  (proposed initial: 2–3 blinks within 1000 ms, both eyes, each closure 80–300 ms, or one held closure ≥ 400 ms).
- Eye fatigue/dryness over long sessions; glasses, low light and head yaw weaken the signal.
- Needs its own calibration (open-eye baseline, comfortable closure amplitude) and new constants with tuning steps.
- Slower than one voiced burst; must stay mutually exclusive with the other Input_Modes (like R10).

## Proposed shape (if accepted)
- New Input_Mode `Blink` (exclusive, P1), detector in `packages/vj-fusion` mirroring `createJawGestureDetector`
  (arm/close thresholds as fractions of the calibrated amplitude, count window, lockout).
- Calibration step: 2 s eyes-open baseline + three taught blink patterns; spurious-rate check on the
  Speech_Negative_Fixture video and a 60 s reading take (target: 0 events).
- Requirements: new R10-like requirement; Properties for exclusivity and pattern timing; constants added to the manifest.

Not part of task 6.7 (Day-1 slice). After the debate the owner accepts, defers to Day 2, or rejects.
