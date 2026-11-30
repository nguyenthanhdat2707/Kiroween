# ADR-003 · Native UI, Canvas 2D and CSS theme tokens

**Status:** Proposed  
**Scope:** R7–R11

## Context

The demo needs a calibration flow, a drawing surface, and a benchmark. Interactive targets need visible focus, dwell progress and text feedback, and the ink surface needs export separate from cursor and decorations. **DOC:** [Requirements](../../../../.kiro/specs/vocal-joystick/requirements.md), [debate S7–S11](../../../spec-debate/SYNTHESIS.md).

## Options

- Plain DOM modules, native controls, CSS custom properties and a Canvas 2D ink layer.
- Custom elements, Lit, or a declarative framework such as Preact, Svelte, React or Solid.
- A component library or a canvas-only interface with a mirrored accessibility layer.

## Decision

Use plain DOM modules and semantic controls. Use Canvas 2D for ink, with HTML for cursor, targets, focus and text status. Keep target rendering and hit tests in one CSS-pixel coordinate space. Route dwell and native activations to one action per selection. Derive CSS theme custom properties and the canvas pen color from the typed `theme/tokens.ts` values used by the contrast test. Keep theme independent of DSP and capture. **DOC:** [HTML canvas](https://html.spec.whatwg.org/multipage/canvas.html), [CSS Custom Properties](https://www.w3.org/TR/css-variables-1/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Consequences

**HYPOTHESIS:** The app has no framework runtime, and screen modules must manage their DOM and listeners explicitly. Check keyboard/switch activation in addition to dwell and verify the actual stage on the demo display. Revisit custom elements if the joystick is embedded elsewhere, and consider a library only when an approved concept needs complex shared widgets. [Decision matrix](../STACK.md#2-decision-matrix).
