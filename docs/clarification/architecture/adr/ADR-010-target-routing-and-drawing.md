# ADR-010 · Target routing, drawing operations and PNG

- **Status** · Proposed
- **Extends** · [ADR-003](ADR-003-native-ui-and-theme.md)
- **Scope** · R7–R9, R11, R13.5, R14.6

## Context

The user aims before issuing a command. The menu and cursor can move during recognition, and drawing supports a provisional point A. Export must exactly match committed ink pixels. [Requirements](../../../../.kiro/specs/vocal-joystick/requirements.md)

## Decision

Keep native controls and Canvas 2D. Inject a pure `LayoutSnapshot` into the pipeline, which composes head aim with hit testing and snapping. A latch stores pre-snap aim, post-snap position, target ID and layout revision. PLACE uses the saved target and post-snap point. Native intents and sensor commands use the same session reducer. Each committed Line/Circle appends immutable geometry and style; Undo pops once. A dedicated ink layer drives export, with a snapshot rendered using the same rules if the live bitmap has changed. [Architecture §§2–3](../ARCHITECTURE-v2.md#3-recognition-and-interaction)

## Consequences

Layout changes advance context before another command can settle. Core imports pure drawing transitions from `draw/model/`; Task 7.2 supplies those before Task 7.1 routing. Browser rendering and PNG encoding live in `draw/render/`. Operation history supports deterministic Undo and export; revisit replay cost if it impairs interaction. [R9/R14](../../../../.kiro/specs/vocal-joystick/requirements.md)
