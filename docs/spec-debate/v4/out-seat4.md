## Recommendation

Ship a small, visible toolkit: existing shapes, one solid pen, eight colours, two widths, cancel, undo/redo and PNG export. Support spoken commands and large on-screen choices while the pen is up. Prioritise reliable freehand stopping over new drawing effects. Cut blink/mouth commands and advanced editing before **2026-12-05 05:00 Vietnam time**. All scores, effort estimates and proposed behaviours below are **inference**, not measured usability results.

## Answers

Scores: **value and learnability: 5 = best; risk: 5 = highest**. Effort estimates cover the selected scope, including verification; rows overlap and must not be summed.

| Rank | Candidate and selected scope | Value | Learnability | Risk | Estimated effort | Decision |
|---|---|---:|---:|---:|---|---|
| 1 | “Say it or point at it”: visible core choices sharing voice actions | 5 | 5 | 3 | 6–8 h | Keep bounded scope |
| 2 | Editing: cancel draft, whole-operation undo/redo | 5 | 5 | 2 | 3–4 h | Keep; cut eraser |
| 3 | Colour palette: eight existing presets, voice + targets | 4 | 5 | 2 | 3–4 h | Keep |
| 4 | Width: existing 3/8 px presets and selected-width sample | 4 | 5 | 1 | 2–3 h | Keep |
| 5 | Freehand aids: clear state, reliable end/cancel, tracking-loss handling | 4 | 3 | 4 | 5–7 h | Keep only if verified |
| 6 | Brush types: one solid pen; thick appearance through width | 3 | 5 | 1 | 1–2 h | Keep one; cut expansion |
| 7 | Blink/mouth signals as new Words-mode commands | 2 | 2 | 5 | 8–16+ h | Cut |

**Q1 — Colour.** Keep all **eight existing presets**, selectable by voice or labelled swatches. Show the current Vietnamese colour name, swatch and selected border persistently. Eight already exist; reducing them saves little implementation work. **Reject:** voice-only, extra colours, custom picker and eyedropper. **Risk:** head targeting and colour ambiguity; labels must distinguish choices without relying on hue alone. [E1–E3]

**Q2 — Brushes.** Keep **one opaque solid pen**. “Nét to” changes width; it does not introduce another brush mode. Choose freehand through its visible tool target or “vẽ tự do”. **Reject:** separate marker, highlighter, spray, bucket and eraser. They add rendering or editing semantics without improving the basic card-making path enough for this deadline. **Risk:** the current freehand interaction still needs browser validation. [E2, E4]

**Q3 — Width.** Keep **3 px and 8 px**, with two labelled line samples and a persistent selected-width sample. **Reject:** additional presets, spoken numeric widths and live cursor-width preview for this release. A visible sample provides useful feedback at lower integration cost. **Risk:** two widths limit expressive detail; accept that limitation. [E1, E2]

**Q4 — Freehand.** Keep the existing pointer filtering; add no second smoothing layer without evidence that it helps. Use explicit voice start/end/cancel, with unmistakable **DRAWING / MOVE** feedback. Stopping must exclude the unwanted tail produced while saying “xong” or awaiting recognition; merely appending an earlier final point does not remove already recorded points. **Pause mid-stroke:** finish, rest, start another stroke. **Reject:** dwell, blink/mouth switching and automatic straightening/closing; use explicit shape tools instead. **Risk:** highest retained risk. If clean stopping and tracking-loss recovery cannot be verified, remove freehand from the release. [E4–E6]

**Q5 — Editing.** Keep **“hủy” for the draft**, one completed shape/stroke per undo, and redo. Give Undo/Redo visible targets and clear outcome feedback. Encourage short freehand strokes so recovery costs less. **Reject:** eraser, partial-stroke undo, delete-under-cursor, move/resize and new history interactions. **Risk:** correcting an older mistake requires undoing later work; accept this rather than introducing selection ambiguity. [E5, E7]

**Q6 — Memory load.** Choose **“say it or point at it” for core preset choices**, not every parameterised utterance. Expose shapes, pen, colours, widths, Undo/Redo and Export; print their spoken equivalents. Keep palette/tool changes unavailable during an active stroke; show “xong” and “hủy” prominently. **Learning target:** one spoken phrase, **“chốt”**, for a shape-only card through targets; freehand adds **“xong”** and **“hủy”**—three phrases total. This is a proposed target, not a measured result. **Reject:** voice-only and exhaustive command parity. **Risk:** visible targets still require usable head control and speech confirmation; this is not a speech-free fallback. [E2, E3, E8]

**Q7 — Blink/mouth.** Add **neither** as pen switches or confirmation in Words mode. Available camera signals do not establish intentional, reliable commands. No thresholds are proposed because this release should not implement them. **Reject:** single/double blink, sustained eye closure and jaw-open toggles. **Risk:** users unable to speak remain underserved; this scope does not solve that access need.

**Q8 — Deadline order.** Execute these six items in order; estimates include focused verification and assume one developer, without agent speedup.

| Order | Deliverable | Estimated hours |
|---|---|---:|
| 1 | Prove the core card path and cancel/undo/redo recovery; fix blockers | 3–4 |
| 2 | Wire visible core targets to shared actions; verify head + “chốt” activation | 3–4 |
| 3 | Validate/fix freehand stop tails, cancel and tracking-loss behaviour | 5–7 |
| 4 | Expose eight labelled colour targets and persistent selected colour | 2–3 |
| 5 | Expose two width targets, selected sample and concise contextual instructions | 2–3 |
| 6 | Real-browser card rehearsal, export check and applicable release gates | 5–7 |

**Total estimate: 20–28 hours; reserve another 8 hours for integration failures.** Freeze feature scope by **2026-12-04 05:00 Vietnam time**, leaving the final day for verification and submission preparation. If effort exceeds the budget, cut freehand before weakening recovery or consuming verification time.

**Ranked minimal feature set:** (1) visible core actions with speech equivalents; (2) cancel and whole-operation undo/redo; (3) eight colours; (4) two widths; (5) verified single-pen freehand. Retain the existing shape and export paths throughout.

**Explicit cut list:** extra brush engines; highlighter; spray; fill bucket; eyedropper/custom colours; extra/numeric widths; live cursor-width preview; additional smoothing; shape auto-correction; resumable strokes; eraser; partial-stroke editing; delete-under-cursor; move/resize; expanded history UI; blink/mouth/dwell commands; exhaustive voice-to-target parity. Cut freehand too if its release checks fail.

## Evidence

- **E1 — confirmed-from-code:** `apps/web/src/draw/model/state.ts:14` defines eight colours; `:26` defines widths `[3, 8]`.
- **E2 — confirmed-from-code:** `apps/web/src/model/voiceIntent.ts:46` defines shape phrases; `:60` requires the “màu” prefix; `:65` defines undo/redo, cancel, confirmation, width and freehand phrases.
- **E3 — confirmed-from-code:** `apps/web/src/app.ts:103` supplies no `onAction` callback; `apps/web/src/ui/screens.ts:470` disables action controls when that callback is absent. Existing UI modules are not proof of working integration.
- **E4 — confirmed-from-code:** `apps/web/src/app.ts:159` dispatches pointer samples while the freehand preview is active.
- **E5 — confirmed-from-code:** `apps/web/src/draw/model/operations.ts:30` commits the recorded freehand points plus a final point as one operation.
- **E6 — inference:** a latched endpoint alone cannot remove later samples already present in that recorded path; actual stop-tail severity remains unmeasured here.
- **E7 — confirmed-from-code:** `apps/web/src/draw/model/history.ts:54` commits operations and clears redo; `:82` implements single-operation undo; `:87` restores the last removed batch.
- **E8 — confirmed-from-code:** `apps/web/src/app.ts:555` presents freehand end/cancel guidance; `:556` presents two-point confirmation guidance.
- **Inference:** rankings, scores, learning targets, estimates, freeze date and release cuts are screening judgments. No build, browser test or usability study was run for this read-only assessment.
- **Inference:** the current brief is the decision baseline; steering documents describe older silence-ending behaviour and must not be treated as confirmation of current Words-mode semantics.

## Disagreements to watch

- **“Add an eraser; users expect one.”** It requires precise repeated pointing and new undo semantics. Whole-operation recovery wins this deadline.
- **“Blink solves speech latency.”** It introduces a new recognition and calibration problem before the existing stop path is validated.
- **“More smoothing makes freehand usable.”** It may also add lag or suppress intended detail. Require real head traces first.
- **“Every voice command needs a target.”** Preset choices deserve targets; arbitrary spoken dimensions do not justify a new parameter-entry interface.
- **“Freehand must ship for expressive value.”** Expressiveness does not compensate for unreliable stopping. Shapes can still produce the demo card.