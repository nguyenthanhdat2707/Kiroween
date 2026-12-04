# v11 — hold-to-drift cursor, face-loss grace, angle readout (owner report 2026-12-02)

Owner-reported (after using v10): the canvas edges/corners need too much head turn; at a small turn the face is lost, the app goes to Rest and the pencil is lost; the stroke splits.
Owner's idea: if the head is turned left/right and then kept still, the cursor keeps moving in that direction, like a joystick — but smooth, neither too fast nor too slow,
and not triggered by accident, because drawing needs precision.

## A. Hold-to-drift (all armed drawing tools and move; not while Settings/Teach is open)
1. Trigger (both at once): head offset beyond DRIFT_START_FRACTION = 0.70 of the usable range on that axis AND head angular speed below DRIFT_STILL_SPEED for DRIFT_HOLD_MS = 400.
2. While triggered the cursor moves in the direction of the offset. Speed ramps from 0 with smoothstep over DRIFT_RAMP_MS = 600 to DRIFT_MAX_SPEED = 0.25 canvas-widths per second
   (axis-wise, scaled by canvas size) and rises mildly (up to 1.4x) with how far the offset exceeds the start fraction. Use the session clock, not wall timers; frame-rate independent.
3. Stop: head moves back below the start fraction minus 0.05 hysteresis, or moves quickly (speed above the still limit), or the cursor reaches the canvas edge (2 px inset), or a click
   begins; speed eases to 0 within DRIFT_STOP_MS = 150 without a jump.
4. Pen stays down; the stroke stays one continuous stroke. Edge-assist gain (v10) keeps working in the interior; drift only adds motion.
5. Show a small direction arrow plus a thin bar beside the cursor while drifting (English, no text needed). No new audio.
6. Pure function(s) in `pipeline/` (testable): `driftStep(state, headOffset, headSpeed, dtMs) -> {delta, state}`. Constants named and exported.

## B. Face-loss grace (bug fix, not a new gesture)
Today faceRest (`core/session.ts`) turns the app into Rest and lifts an open stroke. Change: when the face is lost, freeze the cursor, keep the stroke OPEN and the tool armed for
FACE_GRACE_MS = 3000. If the face returns within that time: re-anchor the neutral at the current head pose (cursor does not jump) and continue the same stroke. Only after the grace
period expires does the existing Rest behaviour apply. During the grace show "Face lost — turn back to continue" near the cursor. Never add drift points while the face is lost.

## C. Angle readout (temporary diagnostics)
A small debug line in the status area, toggled by key D: yaw/pitch degrees, normalised offset, face found, drift state. Needed to learn at which angle the owner's camera loses the face. English.

## Out of scope
Voice, teach, lock gestures, layout, dependencies, network. Tests (separate Kiro test agent).
