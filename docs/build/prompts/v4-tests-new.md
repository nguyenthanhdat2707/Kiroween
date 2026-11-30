# Test task v4-T7 (sonnet): new tests for eye gestures, eye check, cursor lock, freehand (no src edits)

Read docs/spec-debate/v4/TOM-TAT.md first. Implementation (do not edit): `packages/vj-vision/src/eyes.ts` (stepEyes,
normaliseEyes, DEFAULT_EYE_PARAMS), `apps/web/src/calibration/eyeCheck.ts` (summarise, createEyeCheck),
`apps/web/src/pipeline/pipeline.ts` (setLock, sinks.lock), `apps/web/src/core/session.ts` (spoken hold/release,
freehand, stroke-point, lock-event, confirm), `apps/web/src/draw/model/operations.ts` (Free tool), render Free/Square.

Owns (new files only): `packages/vj-vision/test/eyes.test.ts`, `apps/web/e2e/unit/eyeCheck.test.ts`,
`apps/web/e2e/unit/pipelineLock.test.ts`, `apps/web/e2e/unit/freehandSession.test.ts`.

Cover (fast-check where natural, seed 42):
- eyes: natural blinks every 2–5 s never fire; clean wink (other eye up to 0.25 lower margin respected) fires once
  with side; wink with co-squint fires; both-eye 3 closures within 2 s → one triple-blink; 2 closures → none; closure
  > 800 ms → none and breaks a triple; |yaw| > 25° / smile > 0.6 / jawOpen > 0.35 / head speed > 40°/s → none;
  refractory 600 ms; normaliseEyes maps open→0, closed→1 and swaps channels when profile.swap.
- eyeCheck.summarise: mirrored right-only winker → swap, winkRight, !winkLeft, triple; unusable (range < 0.15) →
  all false with the camera message; too few samples → null; createEyeCheck status steps 1..4 and timing.
- pipeline lock (harness like apps/web/e2e/unit/pipeline.test.ts with face frames only): held position constant
  while yaw changes; after setLock reanchor + still head ≥ REANCHOR_STABLE_MS → sinks.lock('reanchored', held point)
  and the next aims move relative to that point; reanchor timeout → 'reanchor-timeout'; setNeutral clears the offset.
- session: "giữ" holds at the latched point; spoken sized shape while Held is centred at the held point; "thả" →
  Reanchor; lock-event reanchored → Tracking, timeout → Held. Freehand: "vẽ tự do" → Preview Free; stroke-point
  appends canvas points ≥ 2 px apart and ignores points off the canvas; "xong" commits one Free op with the path;
  "hủy" drops it; < 3 points refuses with feedback; "nét to"/"nét nhỏ" set 8/3 px.
Run only the new files, at most 2 times. Mark `// IMPLEMENTATION?` with the counterexample if src looks wrong.
