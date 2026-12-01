Reviewed `bee7050` (current HEAD). Ran in-memory Node probes; no edits, installs, or builds.

1. **FIXED — Dead pointer after face loss.** `apps/web/src/core/session.ts:521–524` restores Rest → Tracking. Probe: Held → Rest → live produced `live / Tracking`.
2. **PARTIAL — Reanchor range.** `apps/web/src/pipeline/pipeline.ts:99–106` shifts neutral before projection, restoring reachability. Probe reached x=0 and x=1200. However, deriving neutral from an already-clamped aim introduces the jump below.
3. **FIXED — Speech-induced freehand tail.** `apps/web/src/core/session.ts:472,494–495` timestamps points and removes those after command onset. Probes for both “xong” and “chốt” committed only the pre-onset points.
4. **FIXED — Older speech overriding a newer wink.** `apps/web/src/core/session.ts:375–379` rejects older onsets after an acting command. Probe: wink confirmation followed by delayed older cancellation preserved the committed shape.
5. **FIXED — Confirmation while Held.** `apps/web/src/core/session.ts:392,478–482` uses the held endpoint and commits directly. Probe: `Held / Preview / 0 operations` → `Held / Move / 1 operation`.
6. **FIXED — Staggered closures emitting a wink.** `packages/vj-vision/src/eyes.ts:145,152–153` checks cleanliness through reopening and requires the other eye open. Original three-sample probe emitted no gesture.

New defect:

- **concern — Reanchor jumps after releasing from a clamped aim.** `apps/web/src/pipeline/pipeline.ts:100–106`; clamping occurs at `packages/vj-vision/src/head.ts:204`. **Trigger:** 1200 px stage, held x=900, release with yaw=26° and original neutral=0°. **Evidence:** release stayed at x=900, but a subsequent 0.5° turn moved to x≈1022; continuous mapping should yield x≈914. **Consequence:** the cursor jumps when movement resumes because clamping discarded the pose overshoot needed to calculate the correct neutral.