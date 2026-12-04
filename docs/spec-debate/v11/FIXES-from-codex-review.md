# Fix the Codex v11 review findings (same rules as T2: apps/web/src only, no tests, no docs, no commit; typecheck + at most 2 targeted vitest runs)

Verify each finding in code first; if one is wrong, say why in worker_done.

1. [BLOCK] `app.ts` ~2344, ~1408-1412: drift suppression is only `settingsOpen || teachOpen || m.penDown != null`; an eye click onset never stops drift, so the cursor and open stroke
   keep moving through a click hold. Spec A3: a click beginning must ease the drift out within DRIFT_STOP_MS (150 ms). Make eye click onset (right-eye closure start, left-eye Back, both-eye lock bar,
   dwell commit) and voice commit/cancel stop drift with the 150 ms ease, and make the cursor not move further during the click hold.
2. [BLOCK] `pipeline/pipeline.ts` ~429-431, 604-606, 621-636: suppression only sets a boolean and leaving fine mode never resets `driftState`; after Settings/Teach (or any suppression, Rest, lock, tool change)
   stale velocity resumes without a fresh hold (probe: first resumed frame jumped x 390.46 -> 399.56). Reset driftState (velocity, hold timer, direction) whenever drift is suppressed, fine mode exits,
   lock/Rest/face loss starts, or the tool changes; a new drift always needs a fresh DRIFT_HOLD_MS still period.
3. [BLOCK] `pipeline/pipeline.ts` ~429 and `app.ts` ~1123-1135: drift runs only in confined fine mode (`fineActive && fineAnchor !== null`), but spec A applies to all armed drawing tools AND Move (Fill, EraseShape, shapes, Pencil, Erase-pen).
   Make drift work in every one of those states (with the canvas clamp), not only fine mode. Probe: Move held at yaw 17 degrees for 90 frames never drifts. Not while Settings/Teach/Rest/locked/pen-down countdown, and
   not over toolbar buttons when no tool is armed (Move over a control must still not push the cursor onto buttons unexpectedly: only drift while the cursor is on the canvas).
4. [CONCERN] `pipeline/drift.ts` ~63-68, 97-98: frame-rate dependence (same 1000 ms hold at offset 0.8 gives 0.08925 canvas widths with 10 ms steps vs 0.1275 with 100 ms steps). Integrate the ramp and
   displacement over the real elapsed time with the ramp progress and average velocity per step (trapezoid), and do not credit the whole threshold-crossing frame to the ramp. Results at 10/16/33/100 ms steps must agree within 3%.
5. [CONCERN] `core/session.ts` ~979-985: grace begins only after the existing Rest event (FACE_REST_MS = 500), so expiry is ~3500 ms after the last valid face. Make FACE_GRACE_MS = 3000 count from the last valid face
   (deadline = lastFaceMs + 3000), not from the Rest event.

Report changed files and what you decided per item.
