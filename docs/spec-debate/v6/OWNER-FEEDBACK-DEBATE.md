# Debate: drawing assistance and head-controlled editing

Date: 2026-12-01. Repository baseline: `3916fe3`, with an existing owner edit in
`docs/build/OWNER-TEST-V3.md` left untouched.

Status: proposal for owner review. No application, spec, frozen interaction, or test changes.
This is a repository-grounded analysis with objections and responses by Codex, not a claim
that independent reviewers or a live usability experiment have run.

## Owner intent

The owner reports that drawing is improving but assistance is hard to perceive. They want
prediction, a dashed background, protection against wink-induced motion, English throughout,
easy endpoint joining without an unwanted tail, consistent enlargement/reduction, useful
head rotation, text, and canvas zoom. Assistance must leave room for intentional freehand work.

The owner describes using the left eye to select. Current default mapping is right-eye Click,
left-eye Back, with a left-eye-only fallback and calibration/manual side swapping. This
discrepancy needs checking against the active profile; it is not authorization to silently
swap the meanings of the eyes.

## Confirmed repository facts

| Area | Evidence | Implication |
| --- | --- | --- |
| Shape assistance | `apps/web/src/draw/model/operations.ts`, `placeOnCanvas`: `recognizeStroke(raw) ?? raw` on pen-up | Recognition exists after completion; this is not live prediction. |
| Endpoint snapping | `apps/web/src/draw/model/assist.ts`, `snapDrawPoint`: immediately returns for `Free` | Two-point tools get assistance; the pencil has no general live endpoint magnet here. |
| Recognition limits | `assist.ts`, `recognizeStroke`: closure test plus fitting candidates; a failed fit returns null | A nearly closed arbitrary outline can remain open; near endpoints alone do not produce generic closure. |
| Undo | `operations.ts`, `undo`: a corrected operation's `rawStroke` is restored first | Assistance already has a useful escape mechanism to preserve. |
| Eye position | `apps/web/src/app.ts`, eye handling: `positionAt(cursorHistory, onsetMs - CONSTANTS.fusion.LATCH_LEAD_MS)` | Click placement already uses an earlier position. This does not freeze the visible cursor or subsequent pencil samples throughout the hold. |
| Pencil finish | `apps/web/src/core/session.ts`, `finishPreview`: trims timestamped points after command onset | Some end-of-command tail protection exists. Pen-down protection and visible hold stabilization still need separate examination. |
| Background and dashes | `apps/web/src/ui/screens.ts`: radial-gradient dots on body; `draw/render/index.ts`, `renderPreview`: dashed non-pencil previews | The existing background is dots, not dashed grid lines. Shape preview dashes are another feature. |
| Size | `operations.ts`, `previewGeometry`; `draw/render/index.ts`, `strokeShape` | Shape size follows A/B geometry. Moving the pointer farther from A enlarges many shapes. |
| Head inputs | `apps/web/src/camera/sample.ts`, `resultToFaceFrame`: outputs yaw/pitch, mouth and eyes; IOD only gates face validity | No explicit camera-distance size channel is passed through this adapter. |
| Pointer | `packages/vj-vision/src/head.ts`, `project`: yaw/pitch to x/y | A body shift may change perceived size through pointing. The actual live cause is unknown without a trace. |
| Rotation, text, viewport | `apps/web/src/model/index.ts`, `DrawOperation`, `DrawTool`, `AppMode`; renderer | No explicit object rotation field, text tool, or user viewport zoom state in these models. Renderer `scale` is bitmap pixel density, not user zoom. |
| English | `app.ts`: `voiceLang` defaults to `vi`; `audio/asrVosk.ts`: English model path; UI labels and guides contain Vietnamese literals | English command recognition has an existing path. A full English interface still needs work. Model file availability and live loading are not verified here. |

No browser session or camera trace was inspected. Findings above establish source behavior,
not what version the owner currently has open or why a particular live frame failed.

## Competing approaches

**Always-on automatic control:** continuously infer shape, close loops, resize with distance,
and rotate with head tilt. It reduces explicit steps, but normal posture changes can modify
geometry, interrupt a stroke, or change the view. This works against the owner's request for freedom.

**Visible assistance plus explicit editing modes — recommended:** keep ordinary head pointing;
show suggestions without committing early; protect intentional clicks; use separately entered
object transform and canvas navigation modes. The trade-off is extra mode transitions, which
need large hands-free targets and clear feedback. It is a proposed scope extension, not an
already approved change to the frozen toolbar.

**Stability fixes only:** improve click protection, English, grid and endpoint joining first;
leave transforms and text for a later increment. This is a practical first delivery, but does
not satisfy the entire request by itself. Recommend this as sequencing within the second approach.

## Debate and proposed resolutions

### Prediction: show the guess, keep control with the owner

**Proposal:** while drawing, preserve the raw ink and show a distinct dashed candidate only
when the existing family of geometric fits has enough evidence. Show a short English label,
such as “Suggested: circle”. Reuse the fitting logic where appropriate, with bounded updates
and candidate stability so a guess does not flicker between shapes.

**Objection:** a partial arc could be a letter, a cloud, or the start of a circle. Guessing early
can mislead and repeated recognition can consume frame time.

**Resolution:** treat the candidate as a suggestion, never a reason to finish a stroke or move
the physical pointer. No candidate is a valid result. Keep normal pen-up as the commit gesture;
when assistance makes a correction, Undo first restores the raw stroke. Provide a hands-free
way to disable assistance, as the existing toggle is currently a settings-band control.
This is local geometry assistance; no remote model or audio upload is needed.

### Dashed background: a guide, separate from snapping

Interpret “nền có gạch ngắt” provisionally as a faint dashed grid inside the drawing area.
It should be visually distinct from candidate outlines and actual ink. It is a guide layer,
excluded from PNG export, and should follow document space if zoom/pan is added.

**Objection:** a visible grid can imply that all drawing snaps to it.

**Resolution:** grid visibility must not secretly enable grid snapping. Preserve intentional
freehand movement. The owner can correct the interpretation if they meant alignment guides
instead of a full background grid.

### Wink stabilization: protect the whole action, not just its final coordinate

**Proposal:** at the onset of an eligible Click hold, capture the target/point and temporarily
hold the displayed/action cursor there. During pen-down, do not append points until the eye
reopens and the pointer is reanchored at that start point. During pen-up, end the raw stroke
at the pre-hold point and suppress hold-induced motion. After release, resume without a jump.

**Objection:** freezing for every blink makes ordinary drawing sticky, and a timed lock alone
can expire while the user still holds the eye closed.

**Resolution:** scope stabilization to the calibrated action hold, not every normal blink;
release through eye/state transitions and reanchoring rather than an arbitrary short timeout.
If the hold fails, cancel the pending action and resume safely without replaying hidden motion.
Face loss cancels eligibility; recovery must require a safe rearm. Back keeps its meaning and
must not accidentally place a point. This temporary stabilization is separate from both-eye Lock.

All pointer consumers must agree: displayed cursor, hover, dwell, click latch and stroke samples.
Because an eye event is only detected after onset, review any samples already collected during
the hold before declaring tail prevention complete. Preserve the current timestamp trimming.

### Endpoint joining: close the gap without deciding the drawing is finished

**Proposal:** show a visible start anchor. Offer closure when a developed stroke approaches
that start, with an actual gap, sustained proximity and an approaching trajectory. Avoid
arming at the beginning, when the pointer is naturally already beside its start. Separate
magnet acquisition and release conditions to prevent chatter.

**Objection:** handwriting, spirals and loops intentionally pass near their starts. A permanent
magnet traps the pointer; blindly connecting the last sample leaves an overshoot tail.

**Resolution:** proximity never auto-lifts the pen. Leaving the capture area deliberately releases
the candidate. On normal pen-up while a closure candidate remains active, connect to the exact
start. Trim only the short terminal approach attributable to that closure, not arbitrary older
segments or self-intersections. Preserve the original operation for Undo. Generic closure must
work even if no circle/rectangle/triangle fit is accepted. With assistance off, keep raw geometry.

Any capture distances, approach windows or tail limits are unmeasured tuning parameters.
Choose them from the owner's use or recorded traces, and define capture distances in screen
pixels so zoom does not make magnets unexpectedly stronger or weaker.

### Size: distinguish existing two-point sizing from a new depth control

**Finding:** source does not implement “move farther from camera = enlarge”. It cannot establish
that the owner is performing the gesture incorrectly. That observation may be an indirect
pointing effect, or a difference between the running build and this checkout.

**Proposal:** preserve current two-point placement. Add an explicit transform mode for an
already selected object: hold its position while adjusting size. Depth becomes a separate
calibrated signal, not another side effect of pointing. A provisional direction matching the
owner's description is move back to enlarge, move forward to shrink; this direction still
needs owner confirmation through use.

**Objection:** apparent face size changes with yaw as well as distance. Close-camera limits,
tracking loss and clamping can make shrinking appear to stop. Raw IOD is not a reliable depth
measurement on its own.

**Resolution:** estimate relative depth with pose-aware validation; calibrate a comfortable
neutral distance when entering the mode. Use a continuous reversible scale ratio relative to
that baseline, not frame-by-frame multiplication. Returning to neutral restores the baseline
size within filtering tolerance. Show scale and tracking/limit feedback; suspend on invalid
tracking and safely rebase when necessary. Do not promise calibrated physical centimeters.
Head movement outside the mode must not resize objects. Exact transfer curves remain open
until owner traces are available.

### Head rotation: give it a clear, limited meaning

Interpret the request provisionally as head tilt (roll) to rotate the selected object, not
drawing a circular path with the head to trigger an unrelated command. Add it only within the
object transform workflow, with a neutral orientation and visible angle feedback. Evaluate
size and rotation separately first; simultaneous depth/roll control may be too difficult.

**Objection:** a plain circle looks identical after rotation, and head tilt can disturb pointing.

**Resolution:** demonstrate rotation on an arrow or rectangle, keep the object center fixed,
and show an orientation handle. Do not invent an extra action solely for rotating a circle.
Supporting roll requires a camera/model/render/export/hit-test extension; it is not an
existing hidden gesture to explain. Rotation around an object's center is distinct from
yaw/pitch pointing and both-eye cursor Lock.

### “Chọn chữ”: a bounded interpretation before dictation

The phrase could mean choose letters/text to place, select existing text, or recognize
handwritten letters. Proposed initial scope: choose text or characters from a hands-free
panel, place them as text objects, then move/resize/rotate them through the same object model.
Offer editable text through ordinary keyboard input as an additional route.

**Objection:** open-ended hands-free text composition is a separate interaction problem.
Current speech is command-grammar recognition; adding dictation makes phrases like “undo”
ambiguous and the product steering currently excludes text entry.

**Resolution:** explicitly request a spec extension for a small character/preset-text panel;
do not claim that preset phrases satisfy arbitrary writing. Owner confirmation of what
“chọn chữ” means is needed before implementing this part. No handwriting recognition or
unrestricted dictation in the initial proposal. Text objects need local font/render/export
and selection semantics, not merely a label painted into the UI.

### Canvas zoom: reuse the feel, keep the data separate

**Proposal:** explicitly enter canvas navigation, then use the same calibrated depth convention
and scale feedback as object sizing. Only one transform target is active: selected object or
viewport. Provide hands-free zoom-in/out and fit/reset alternatives. Canvas zoom changes the
view, not document geometry or the exported drawing.

**Objection:** zoom alone can strand content offscreen. Scaling only the renderer makes eye
placement, erasing and snapping miss their apparent targets.

**Resolution:** design viewport translation/pan together with zoom and fit-to-content. Use
document coordinates for stored operations and inverse view transforms for pointer actions.
Keep the zoom focus stable, with a defined center fallback. Confinement uses the visible canvas;
snapping tolerances use screen distance; object geometry and ink width remain in document space.
Mouse, eyes, dwell, preview, hit-testing, erasers and PNG must share the coordinate contract.
Do not silently implement browser/page zoom under this feature name.

### English throughout

Translate visible labels, status messages, guides, onboarding, calibration, errors, tooltips,
accessible names, shape names, widths and command feedback. Make English the initial UI and
speech choice and use the existing English command/model path. Keep saved artwork and profile
data intact. Do not treat Vietnamese voice-training templates as English templates.

**Objection:** switching the speech setting alone leaves Vietnamese guidance and stale saved
language preferences. A missing English model can make the migration appear broken.

**Resolution:** define a deliberate preference migration for existing installs; verify the
English asset is packaged and loads. On failure, show an English error and preserve hands-free
eye/head access. Never silently fall back to Vietnamese while claiming the app is English.
Repository documentation and historical evidence do not need blanket translation.

## Recommended sequence and review boundaries

1. Stabilize Click/pen transitions and verify the active eye mapping. Translate the complete
   interface and speech default. Add the dashed guide background.
2. Make assistance visible: stable live candidates, endpoint capture, conservative tail handling,
   and raw-stroke recovery. Validate with both closed drawings and intentional open strokes.
3. Extend the spec for object selection/editing, calibrated depth sizing and roll rotation.
   These are prerequisites for manipulating existing shapes, not just their creation previews.
4. Add viewport zoom, pan and fit/reset using the same control convention and explicit target.
5. Add text once its intended meaning is confirmed; share object transforms and viewport behavior.

Each increment requires the appropriate requirement/task changes through the spec owner,
separate implementation/test ownership, and its gate verdict. Do not put a new control into the
frozen toolbar without owner approval of that specific interaction extension. No arbitrary
numeric tuning is approved by this report, and no delivery duration is estimated from inspection.

## Acceptance scenarios to give the test builder

- Hold Click to start a pencil stroke while the head shifts: no initial spur, target swap or
  jump on reopening. Repeat for finishing, failed hold, Back, face loss and left-eye-only mode.
- Draw a nearly closed irregular loop: closure is offered even without shape recognition,
  no unwanted terminal tail remains, and Undo restores the original stroke.
- Draw an intentional open curve, spiral or letter-like path: proximity alone does not finish
  or permanently trap it. Turn assistance off and retain the raw stroke.
- With zoom active, acquire the same endpoint at a consistent apparent capture distance.
- Enter object sizing, enlarge, shrink and return to neutral: size follows a reversible mapping;
  turning or losing the face does not create runaway scaling. Ordinary pointing leaves size alone.
- Rotate an asymmetric shape: center, preview, selection bounds, erasing and export agree.
- Zoom and pan the view, then place and erase at visible locations. Fit/reset recovers content;
  exporting preserves document geometry and excludes guides and suggestions.
- Start fresh and with an existing saved profile: the complete active interface is English,
  the English speech path works, and unavailable speech does not remove head/eye access.
- Check the owner-facing controls with actual head/eye use; pointer-only automation cannot
  establish that a gesture is comfortable or that prediction feels helpful.

## Decisions still requiring the owner

This document recommends a direction; it does not record an approval. The most consequential
ambiguity is whether “chọn chữ” means placing characters/text, selecting existing text, or
recognizing handwriting. Also validate the provisional dashed-grid and head-roll interpretations,
the active eye mapping, and the desired depth direction through real use.
