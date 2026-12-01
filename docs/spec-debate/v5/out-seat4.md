## Recommendation
Ship **one permanent dock, either-eye wink selection, scoped dwell fallback, action-controlled freehand, and hands-free rest/resume**. Keep eight colours and two widths. Retain triple blink only as an optional existing lock shortcut; introduce no new facial gesture. Rank complete action coverage above gesture variety: voice may shorten a task, but must never be required to finish or recover from it.

## Answers

**Q1 — Primary selection and fallback**
- Either calibrated eye wink = select; both sides have the same meaning. Reuse onset latching.
- Non-wink users: dwell on explicit controls; canvas dwell only after choosing a drawing tool, with visible progress and one activation per arm.
- Proposed dwell: **900 ms on controls; 1200 ms for an armed canvas point**. No dwell in Move, while freehand ink is down, or over inactive/background UI.
- Reject long closure, brow and mouth as click alternatives before the deadline: new calibration and conflict handling outweigh their incremental coverage.
- Risk: dwell still causes unintended activation; require departure before repeating, clear progress on context changes, and provide Undo.

**Q2 — Layout**
- Choose a **permanent right dock**, not the pie. Proposed footprint: **240 × 748 px**, with 10 px outer margins at 1366 × 768.
- Use two columns of **104 × 80 px** targets, 12 px gutters; eight rows occupy **724 px**.
- Sixteen slots: eight colours, two widths, Move, Line, Circle, Rect, Freehand and Fine. Keep Undo, Redo, Lock, Export, Rest, Recentre and Cancel in the top controls.
- Colour change: **one selection**, with no open/close steps; travel to dock and return to drawing. From screen centre to a dock column centre: approximately **505–621 px one way**.
- Pie requires opening, selecting and closing before resuming drawing. Its local travel advantage is conditional: the proposal opens it through the toolbar, and edge clamping moves its centre.
- Reject pie and a second popup system: more geometry and modal routing without filling additional feature gaps.
- Risk: dock reduces canvas width and increases repeated head travel. Geometry above is proposed, not user-validated.

**Q3 — Every feature needs an action path**

| Feature | Required action path |
|---|---|
| Colour / width | Point to dock swatch / width → wink or dwell |
| Line / Circle / Rect | Select tool → confirm A → confirm B; return to Move |
| Freehand | Select Freehand → confirm start → move to draw → confirm stop |
| Move / Fine | Select labelled dock control; Fine shows its active state |
| Undo / Redo | Select explicit top control; never overload Cancel with deletion |
| Lock / Release | Select Lock; while held, select Release using recovery pointing |
| Export | Select Export → existing browser PNG download |
| Rest / Resume | Select Rest → Resume-only recovery screen → select Resume → re-anchor |
| Recentre | Select Recentre → existing guided neutral-head procedure |
| Cancel | Select Cancel → discard current draft or close overlay; no-op when neither exists |

- Spoken numeric sizes may remain a voice shortcut: two-point Line/Circle/Rect provides action-based geometry, without claiming equal numeric precision.
- Any retained History or tuning interface must also accept action selection; otherwise hide its entry in this build.
- Risk: merely rendering buttons is insufficient—the dispatcher must route controls before drawing confirmation.

**Q4 — Freehand without voice**
- Selecting Freehand **arms** it without ink. A canvas wink starts; the next canvas wink stops, trimming samples after wink onset. Return to Move after commit.
- Non-wink fallback: armed canvas dwell starts; leaving the canvas freezes the draft, then dock **Finish** commits or **Cancel** discards. Temporarily replace unused tool slots with these controls.
- After leaving the canvas, returning does not resume ink automatically. No connecting line across UI travel.
- Reject “select Freehand immediately starts drawing”: it inks the aiming journey.
- Risk: a false wink can end a stroke; visible pen state and one-operation Undo are mandatory.

**Q5 — Cursor lock**
- Primary path: visible Lock/Release controls. Keep calibrated triple blink as an optional shortcut, not required learning.
- Gesture lock captures the displayed drawing point at the existing onset latch; button lock captures the point on activation. Neither silently starts or finishes a stroke.
- While held, freeze drawing and keep a distinct recovery pointer active **only for Release/Rest/Recentre**.
- Release re-anchors at the held point using the existing clutch mechanism; do not jump to the recovery pointer.
- Reject long closure this release: it adds detection, profile migration and rest-versus-lock ambiguity.
- Risk: recovery pointing and clutch integration require explicit tests; existing gesture detection alone does not establish correctness.

**Q6 — Tremor**
- Proposed starting values: **104 × 80 px targets**, **12 px gutters**, **10 px hover-exit hysteresis**, and **16 px control-centre magnetism**.
- Dwell accumulates on one target; pauses briefly in its hysteresis boundary, resets after **150 ms outside**, and never transfers progress to another target.
- Armed canvas dwell requires positions within a **20 px radius** for 1200 ms; freeze the indicated candidate during the countdown. Require **40 px departure** before another canvas dwell.
- Wink selection captures the target at onset; preserve the existing **100 ms pre-onset position lookup** initially, pending owner measurement.
- Reject the pie’s “86 px arc proves accessibility” argument: at radius 50 px, a 45° sector is only about **39 px along its inner arc**.
- Risk: all new thresholds are proposals. No owner tremor trace establishes that these values are comfortable or accurate.

**Q7 — Eyes, brows and mouth**
- Left and right wink share Select; enable only demonstrated sides. Never assign indispensable actions to opposite eyes.
- Cut brow raise and mouth gestures before submission. Speech, expressions and jaw motion add conflicts; glasses and fatigue can also undermine eye detection.
- Dwell provides the fallback when eye detection fails.
- Risk: existing eye suppression during head motion or speech-related expression can reject intended winks; expose rejection feedback.

**Q8 — Errors and rest**
- Wrong colour/width: select the correct value. Wrong committed shape: Undo; wrong Undo: Redo. Wrong draft: Cancel.
- False lock: recovery pointer → Release, or optional triple blink.
- Rest must retain camera/head sampling for the **Resume-only** interface while suppressing drawing and ordinary commands.
- Explicit Rest should preserve committed ink and discard the draft with visible feedback; Resume returns through re-anchoring with the pen up.
- Reject a frozen-pointer Resume button and gesture-only wake: either can strand a user.
- Risk: current eye handling rejects Rest gestures; hands-free resume requires deliberate routing changes.

**Q9 — Screening, ranking and build order**

Scores are **seat judgement, not measurements**: Value/Learnability **5 = best**; Risk/Effort **5 = worst**. Effort means incremental implementation and verification.

| Rank | Candidate | Value | Learnability | Risk | Effort | Verdict |
|---:|---|---:|---:|---:|---:|---|
| 1 | Docked palette | 5 | 5 | 2 | 3 | Keep; all tools and styles |
| 2 | Wink select | 5 | 4 | 3 | 2 | Keep; existing detector |
| 3 | Dwell select | 5 | 4 | 3 | 3 | Keep; scoped non-wink fallback |
| 4 | Hands-free rest/resume | 5 | 5 | 4 | 3 | Keep; prevents dependence on help |
| 5 | Freehand by wink | 4 | 4 | 3 | 3 | Keep; include dwell alternative |
| 6 | Triple-blink lock | 2 | 2 | 3 | 1 | Retain optional existing shortcut |
| 7 | Four widths | 2 | 5 | 1 | 2 | Cut; two cover the capability |
| 8 | Pie palette | 3 | 3 | 4 | 4 | Cut; competing interaction system |
| 9 | Long-closure lock | 3 | 3 | 4 | 4 | Cut; replacement gesture work |
| 10 | Brow raise | 2 | 3 | 4 | 3 | Cut; unvalidated detector |
| 11 | Mouth gesture | 2 | 3 | 4 | 4 | Cut; speech/expression conflicts |
| 12 | Left/right eye roles | 1 | 2 | 4 | 3 | Cut; excludes one-sided wink users |

Build sequence; estimates include implementation and separate test-builder verification, not elapsed guarantees:
1. **3 h:** specify target-first routing, action coverage and draft/lock/rest transitions; resolve spec deltas before implementation.
2. **6 h:** dock, complete top controls, shared hit testing and either-eye selection; two-point Rect access.
3. **5 h:** scoped dwell, progress/rearming, tremor guards and Fine access.
4. **5 h:** freehand arm/start/finish/cancel, onset trimming and canvas-exit freeze.
5. **6 h:** recovery pointer, Lock/Release and Rest/Resume integration with re-anchoring.
6. **7 h:** targeted regressions, gate, owner hands-free walkthrough and fixes.
- **Total: 32 engineering hours estimated.** Freeze features by **2026-12-04 05:00 Vietnam time**; reserve the remaining day for verification before **2026-12-05 05:00**.
- **Explicit cuts:** pie, four widths, long closure, brow raise, mouth gesture, differentiated eye roles, new gesture shortcuts, numeric-size UI and History expansion.
- If behind schedule, cut polish and optional triple-blink tuning first. Removing non-wink selection or hands-free recovery means the owner principle remains unmet.

## Evidence
- **Confirmed-from-code:** `apps/web/src/app.ts:303` rejects eye gestures unless availability is live; `:305` filters unconfirmed eye abilities; `:308–309` performs onset-based position lookup; `:316–318` chooses confirmation whenever drawing is in Preview.
- **Confirmed-from-code:** `apps/web/src/core/session.ts:428–431` routes Preview PLACE directly to finishing; `:489–490` documents bypassing control hit testing. Target-first action routing is therefore proposed work.
- **Confirmed-from-code:** `apps/web/src/core/session.ts:271–279` implements Menu tool/style/export/recentre effects; `:303–312` implements existing fixed-control actions.
- **Confirmed-from-code:** `apps/web/src/draw/model/state.ts:14–26` defines eight colours and `[3, 8]` widths.
- **Confirmed-from-code:** `packages/vj-vision/src/eyes.ts:59–74` defines eye timing and suppression thresholds; `apps/web/src/calibration/eyeCheck.ts:63–78` records side abilities, triple ability and channel swap.
- **Confirmed-from-code:** `apps/web/src/core/session.ts:441–447` starts freehand immediately through its spoken intent; `:498–503` trims freehand at command onset.
- **Confirmed-from-code:** `apps/web/src/core/session.ts:143–179` implements Pause/Resume state changes; `packages/vj-vision/src/clutch.ts:127–136,171–183` supports held-point re-anchoring.
- **Confirmed-from-code:** `apps/web/src/layout/index.ts:84–97` supports centre magnetism capped at 24 px.
- **Confirmed-from-spec:** requirements R7–R9 require large targets, action routing and preset styles; the brief’s owner principle supersedes earlier palette cuts.
- **Inference/proposal:** ranking, effort, dock geometry, dwell policy, recovery pointer and tuning values. Travel and sector dimensions are geometric calculations, not measured usability results.

## Disagreements to watch
- Pie advocates can reasonably prioritize repeated colour-change travel; they must also solve opening, edge clamping, tool coverage and non-wink recovery.
- Long-closure advocates may prefer one sustained gesture to three blinks; that does not justify delaying complete action coverage.
- Canvas dwell creates Midas-touch risk, but pie-only dwell leaves non-wink users unable to place drawing points.
- The strongest deadline objection is the 32-hour estimate. The honest response is to cut optional variants, not describe incomplete hands-free access as complete.