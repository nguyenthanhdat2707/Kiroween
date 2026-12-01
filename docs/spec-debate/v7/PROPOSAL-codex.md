# Codex proposal: predictable completion, anchored dot paper

## Recommendation and evidence

Recommend deterministic partial-shape fitting with a stable, accept-on-finish ghost. Reject automatic completion from an L or an arbitrary open curve: geometry cannot establish that intent. Keep the raw stroke recoverable. Symmetry is excluded.

**Confirmed:** recognition happens when a pencil operation commits (`apps/web/src/draw/model/operations.ts:45–55`); closed recognition requires endpoint distance ≤20% of stroke size (`apps/web/src/draw/model/assist.ts:162`). Existing snapping uses 18 px anchors, 7° angles and 10% square tolerance (`assist.ts:6–9`); anchors override angle snapping (`assist.ts:69–71`).

Two corrections to the starting premises:

- **Confirmed:** live and committed pencil rendering already use `smoothPath` (`apps/web/src/draw/render/index.ts:58–61,139–143`): a five-sample moving average followed by two Chaikin passes, preserving endpoints (`apps/web/src/draw/model/operations.ts:147–172`).
- **Confirmed:** decorative dots exist on the page (`apps/web/src/ui/screens.ts:173`), behind an opaque canvas (`screens.ts:238`). Voice centimetres explicitly mean CSS document units, not physical screen measurements (`apps/web/src/draw/model/voiceShapes.ts:9–10`).

**Inferred:** early, unstable guesses and additional pointer lag would increase correction effort. **Unknown:** useful tolerances and false-completion rates for the owner; no usability results are claimed here. All new constants below are proposed, unvalidated starting values. Existing frozen interaction/filter/snap numbers remain unchanged; validate new thresholds on owner recordings before adoption.

## Dot paper

Propose spacing **0.5 document cm**, calculated using `PX_PER_CM` (about 18.9 CSS px); label it “Lưới 0,5 cm (đơn vị bản vẽ)”. Do not promise physical size or introduce screen calibration.

Draw canvas-local dots beneath ink: radius 0.8 CSS px, `#64748B` at 30% opacity on light paper; `#CBD5E1` at 28% on dark paper. These are proposed theme tokens; the current mount explicitly selects light (`apps/web/src/ui/screens.ts:373`). Define dark compatibility without adding a theme switch. Show throughout Voice Studio, including Move/Rest, hidden with the canvas elsewhere. Add one persisted “Lưới chấm” toggle, default ON, inside existing settings (`screens.ts:438–448`). OFF also disables grid snapping; no invisible magnet.

Origin is canvas-local (0,0), never viewport-relative. Resize reveals/crops cells without rescaling stored geometry. DPR affects raster resolution only, as for existing ink (`screens.ts:920–927`). Browser zoom scales paper and ink together; no independent drawing zoom is proposed.

Snap only placement anchors and recognized geometry, never pencil samples or the displayed head cursor. Priority: eligible existing operation anchor within the existing 18 px radius; otherwise nearest grid intersection within **min(9 px, spacing/2)**; otherwise existing angle/square behavior. Exact ties use stable operation order, then grid coordinates. For circles/stamps, apply only to centres; never quantize radius.

For fitted closed shapes, translate the whole fit by its chosen centre/corner snap vector; do not independently pull corners and deform it. Consequently rotated rectangles need not have every corner on dots. For lines, snap endpoints independently, then revalidate fit and minimum size. Recognize first, snap second, recheck residuals; abandon snapping if invalid.

Confinement wins: discard targets outside the existing 2 px inset (`apps/web/src/layout/index.ts:183–191`); reject predicted shapes extending beyond it rather than clip their geometry. Grid never changes confinement acquisition/release. Use a CSS/background layer excluded from `renderOperations`; PNG currently renders operations onto white separately (`apps/web/src/app.ts:1280–1297`). Ghosts stay excluded too.

## Completion and open paths

Extend `assist.ts` with pure `fitPartialStroke`, `snapCandidate` and `stepCandidate(previous, candidates, tMs)`; timestamps are explicit inputs. Resample by arc length using existing `resampleStroke` (`assist.ts:93–110`), capped at its existing 96 samples (`assist.ts:9`). Evaluate at most every **100 ms**, with a final action-time evaluation for validity, never a surprise new candidate.

Candidate rules:

| Path | Proposed eligibility |
|---|---|
| Straight | Existing straight-line residual and wave rejection (`assist.ts:163–178`); ghost the cleaned segment. A nearby existing/grid endpoint may snap under the rules above; never extrapolate to a distant next dot. |
| Arc → circle | Centred/scaled least-squares circle fit, angular coverage ≥270°, consistent winding, no repeated traversal. Fit the observed arc, not its incomplete bounding box. |
| Arc → ellipse | Axis-aligned positive-axis geometric fit, coverage ≥300°, same winding checks. Penalize extra parameters; prefer circle unless ellipse residual improves ≥25%. |
| Rectangle/square | Three complete supported sides plus ≥10% of the fourth, with consistent corner order; retain the approved near-axis rotation limit. Two sides or L: no completion. |
| Triangle | Closed recognition only; two sides cannot establish the intended third vertex/closure. |
| Other open paths | Keep freehand, including intentional arcs, waves, handwriting and scribbles. No guessed spline continuation. |

For new partial closed candidates require RMS residual/size ≤0.025, maximum ≤0.07, and no segment backtracking beyond noise. A competing shape family must be at least 25% worse; circle/ellipse and square/rectangle are canonicalized within their families. Require the same family for **200 ms** with fitted landmarks moving ≤0.1 grid spacing. Show the resulting candidate only then.

Keep raw live ink visible; overlay the exact proposed corrected shape as a 2 px dashed ghost, 55% opacity, blue on light/cyan on dark, with “Chốt: hoàn thiện hình …”. The noninteractive label distinguishes it from ink without relying on colour alone. Freeze its geometry while subsequent observed points remain within maximum error 0.09 of that fit; immediately hide on contradictory movement, invalid bounds, cancel, tool/setting change, tracking loss or Rest. A replacement must pass entry stability again. Continuing to draw therefore dismisses a wrong guess without another gesture.

Preserve existing smoothing. It adds no deliberate buffering; endpoints remain current, although the recent tail can reshape. **Unknown:** runtime cost on the owner's device. Add no temporal filter, spring, cursor magnet or smoothing slider. Recognition uses recorded samples, not smoothed display vertices.

**Confirmed integration concern:** ellipse recognition emits `Ellipse` (`assist.ts:220–227`), but the renderer's final branch draws a circle (`apps/web/src/draw/render/index.ts:78–81`). True ellipse painting shared by ghost/commit/export is a prerequisite for ellipse completion; do not trust recognition labels alone.

## Acceptance, escape and integration

Keep every frozen gesture and button meaning (`docs/INTERACTION-FROZEN.md:10–21`). Right-eye click, existing dwell/click, or “xong/chốt” finishes once; if a valid ghost was visible at action onset, commit exactly it with `rawStroke`. Cache that snapshot for the existing hold/recognition latency. Onset trimming already exists (`apps/web/src/core/session.ts:656–668`); derive snapshot validity from that same trimmed stroke. Never accept a newly appearing/unseen ghost during the hold. Without a ghost, retain current completed-stroke recognition.

Left-eye Back/Hủy during drawing cancels the entire draft, not just its ghost (`session.ts:238–243`). After correction, first Undo restores raw; second removes it; Redo reapplies correction (`apps/web/src/draw/model/history.ts:83–90,107–111`). Thus false completion is reversible without redrawing. Users lacking eye Back finish, then use the existing Undo target through their available click/dwell; voice is optional. Existing “Tự chỉnh hình” disables completion as well. Preserve both-eye lock behavior; suppress candidate updates while Held.

Wire candidate state/clearing and shared finish handling through `core/session.ts`; settings persistence, onset snapshots and evaluation scheduling through `app.ts`; dot paper through `ui/screens.ts`; clipped ghost/label through `ui/overlay.ts` and `draw/render/index.ts`. Extend drawing model types as needed. No new dependency or network processing.

## Kiro test plan

- Pure synthetic noisy circles/ellipses, rectangles, triangles and lines: both windings, arbitrary start positions, pauses, duplicate points, uneven sampling, partial coverage boundaries, scale/translation, invalid/degenerate input. Include C, L, U, spirals and repeated waves as negative examples.
- Property checks: no input mutation; finite output; deterministic ties/timestamps; unchanged raw samples; valid geometry after snapping; existing-anchor precedence; no freehand snapping; no out-of-inset completion.
- Replay candidate noise around entry/exit boundaries: stable identity, contradiction clears immediately, no timer-only acceptance. Compare ghost geometry with accepted operation exactly.
- Session/browser checks: eye/voice/dwell onset races, tracking loss, lock/Rest, cancellation, Undo→raw→remove→Redo, settings persistence, resize/zoom/DPR alignment, both theme tokens, and PNG containing neither dots nor ghosts. Render ellipse cases to catch the existing mismatch.
- Owner replay/use must assess false completions, ghost visibility during finishing and recovery effort before thresholds become defaults. No ML, symmetry, automatic endpoint extrapolation or grid-forced freehand: each invents intent or fights the pointer.
