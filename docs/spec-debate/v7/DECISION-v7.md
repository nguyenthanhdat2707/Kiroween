# v7 decision — owner approval draft

**Status: proposed, not approved or implemented.** Item 4 precedes item 3. Sources: [Codex](PROPOSAL-codex.md), [Antigravity/Agy](PROPOSAL-agy.md), [Kiro critique](CRITIQUE-kiro.md). Paths below are relative to `apps/web/src/` unless stated otherwise. **Every new number, colour and threshold below is provisional (P), to be tuned only on owner traces/use; none is a measured result.** Existing frozen gesture timings and assist constants remain unchanged. Effectiveness, visual alignment and runtime cost are **Unknown** until tested.

## 4. Stroke prediction and completion

Use deterministic geometry, no ML/dependencies, no symmetry work, no new gesture or toolbar item (all seats; frozen table). The ghost proposes the complete operation; finishing accepts it. Raw samples remain recoverable.

### Choices where seats differ

| Topic | Choice, provenance and evidence |
|---|---|
| Ellipse rendering | **Withdraw Codex's claim; Kiro is correct. Confirmed:** `Ellipse` is a stamp (`draw/model/stamps.ts:37`); rendering enters the stamp branch before the circle fallback (`draw/render/index.ts:40–51`), with independent radii (`stamps.ts:78–84`). No ellipse-render repair is required. |
| Partial circles/ellipses | Codex + Kiro: circle sweep ≥270°, ellipse ≥300°, monotonic winding, no repeated traversal. Reject Agy's 225° circle/closed-only ellipse split: earlier arcs are ambiguous (**Inferred**; Kiro §2). Fit centred/scaled observed points geometrically, not partial bounding boxes; prefer circle unless ellipse improves residual ≥25%. |
| Rectangles/triangles | Codex + Kiro: three complete sides plus ≥10% of fourth; preserve approved rotation range. Reject Agy's partial third-side/triangle completion: insufficient intent evidence. No L→rectangle, open triangle, arbitrary curve continuation. Existing closed-triangle recognition remains. |
| Eligibility/error | Codex: retain existing size/line/wave guards and arc-length resampling (`draw/model/assist.ts:6–9,96–113,166–181`); reject Agy's new sample-count/24 px gate. Partial closed fits: normalized RMS ≤0.025, maximum ≤0.07; reject ambiguous competing families unless runner-up is ≥25% worse. |
| Stability and execution | Codex + Kiro: same family for 200 ms, landmark movement ≤0.1 cell; switching requires ≥25% improvement for 200 ms. Reject Agy's three samples/12 px: recorded points are distance-gated (`core/session.ts:707`). Kiro: session events carry time; no app recognition timer. Advance stability before sample-distance rejection; no elapsed-time-only commit. |
| Hold/exit | Codex: freeze displayed geometry, validate against observed points; clear immediately on contradiction or invalid bounds. Use maximum residual 0.09 for retention; reject Agy's multiplicative hold/sweep floors. Replacement must pass entry again. |
| Smoothing | Codex + Kiro: unchanged moving average/Chaikin (`draw/model/operations.ts:157–179`). Reject Agy's micro-backtrack removal and raw-erasing change: no owner evidence; rendering/hit-testing must stay consistent. No extra buffering; total latency remains Unknown. |
| Open lines | Codex + Kiro: cleaned observed segment with eligible endpoint snaps. Drop Agy's uncommitted extension ray: shown geometry must match acceptance. No speculative extrapolation. |

### Explicit handling of every critique §3 risk

1. **Dwell accepts the ghost.** Preserve existing canvas dwell, currently 1200 ms (`app.ts:976–984`); no restart, longer delay or new confirmation. Freeze the ghost visible when the dwell episode starts, including “none”; later ghosts wait until that episode ends. Display “Giữ yên sẽ chốt hình” with existing progress. Pausing to inspect can therefore finish: this residual risk requires owner approval/use validation. Keep “Hủy để giữ nét tay” for 3 s after correction (Kiro). Separate completion toggle below limits exposure.
2. **Snap flicker.** Apply grid hysteresis specified in item 3; preview and commit share its remembered target (Kiro).
3. **Cursor versus snap.** Keep head cursor raw; draw a hollow 5 px target ring and short connector at the actual snapped point (Agy + Kiro). Never pull pencil samples.
4. **Ghost visibility.** Synthesis of Codex geometry/Agy anchor markers/Kiro halo: paint above live ink, 2 px dashed blue (cyan on dark), 75% opacity, 1 px contrasting halo on each side, persistent “Chốt để hoàn thiện: …” label. This replaces both seats' unoutlined faint styles. Check against thick/overlapping ink; label is essential.
5. **No keep-raw while drawing.** State honestly: Back/Hủy drops the whole draft (`core/session.ts:239–244`). To preserve it, finish, then Undo restores raw; another Undo removes it (`draw/model/history.ts:104` onward). Redo reapplies correction. Undo remains accessible through existing button/click/dwell; voice is optional. No gesture remapping (Codex + Kiro).
6. **Continuing may strengthen the ghost.** Retract Codex's blanket dismissal claim. Only contradictory movement clears it; continuing a circle may retain it. Reliable escape is finish→Undo, or cancel the draft. Settings can disable future suggestions.
7. **Blink drift.** Combine Codex onset snapshots with Agy early freeze: freeze switching at hold progress ≥10%; use candidate history at actual closure onset for acceptance. Never substitute a later candidate. Existing eye actions carry onset (`app.ts:887–893`).
8. **Voice tail trim.** Existing finish trims samples after onset (`core/session.ts:681–686`). Validate the exact shown onset snapshot against that trimmed path; commit identical geometry, never a newly fitted shape. This adopts Kiro's validation but rejects family-only equality. Missing/invalid snapshot: preserve trimmed raw and explain; bypass correction for that finish. When no ghost was involved, existing completed-stroke recognition remains (`draw/model/operations.ts:59`).
9. **Edge pinning.** Codex + Kiro: propagate pre-clamp boundary-contact metadata; disqualify partial fits supported by edge-pinned runs, even if fully in bounds. Do not infer rectangle sides from clamps. Reject geometry outside the existing inset; never clip a fit into validity.
10. **ErasePen/Held/Rest/tracking loss.** Kiro + Codex: prediction only for `Free`; clear ghost, pending snapshot and stability on Held/Reanchor/SafetyHold, Rest, tracking loss, stop, overlay/tool/setting change. Preserve raw draft and existing lifecycle/finish behavior. Resume requires fresh evidence; no stale ghost acceptance. Never change eraser geometry.

## 3. Dot grid and anchor snapping

**Spacing/look:** Codex + Kiro, 0.5 document cm (~18.9 CSS px), radius 0.8 px; light `#64748B`/30%, dark `#CBD5E1`/28%. Reject Agy's coarser 1 cm/10 px capture and larger dots. CSS cm is confirmed, not physical screen cm (`draw/model/voiceShapes.ts:9–10`). Dark tokens are compatibility only; mount currently selects light (`ui/screens.ts:378`).

**Layer/visibility:** Kiro + Codex CSS background on `#gb-ink`; erasing bitmap cannot erase CSS. Agy's claimed tile drift is Unknown. Pixel-test fractional spacing/border alignment; use Agy's separate grid canvas only if necessary. Grid, ink, snap and overlay must share one logical origin/content box; current canvas has a border (`ui/screens.ts:243`). Grid remains visible throughout Studio, including Shapes/Rest (Codex; rejects Agy's panel-dependent hiding). No dots/ghosts in PNG; export renders ink separately (`app.ts:1298–1315`). Resize crops/reveals cells, DPR changes raster density, browser zoom scales all layers together.

**Snapping:** Agy's explicit dual gate: grid snaps require both Grid and Shape Assist. Existing anchor within 18 px > grid within min(9 px, spacing/2) > existing angle/square rules. Kiro: retain grid target until >13 px away; eligible operation anchors override it. Retain an existing-anchor identity while eligible; deterministic ties and target deletion invalidate state. Preview/commit consume identical snap state. Codex: translate fitted closed geometry rigidly, rejecting invalid residuals/bounds; no Agy per-corner reshaping. Line endpoints may snap independently after validation. Circle/stamp placement centres only; radii unsnapped. Curve stays exempt (`draw/model/assist.ts:63`); reject Agy's unapproved Curve extension. No Free/eraser sample snapping.

## Implementation split and Kiro tests

- **Pure model:** `assist.ts`: `fitPartialStroke`, `stepCandidate`, snapshot validation; new `grid.ts`: grid points, eligibility, stateful pure snap step. Reuse existing resampling/guards; extend model types and shared finish helpers.
- **Session/app:** candidate state/timestamps in session; app forwards onset, progress, boundary contact and tracking events. One acceptance path for eye/voice/dwell/mouse; preserve undo/redo.
- **Render/overlay:** CSS grid, shared ghost geometry, halo/label/ring/connector, clipping and export isolation. No ellipse repair.
- **Settings:** Kiro's separate persisted “Gợi ý hoàn thiện” and “Lưới chấm”, default ON, inside existing Cài đặt. Completion requires Shape Assist AND Suggestions; Suggestions OFF retains existing pen-up correction. Shape Assist OFF disables all correction/snapping; Grid alone remains visual.
- **Kiro:** noisy synthetic positives/negatives (C/L/U/S/spirals/waves), winding/start/sampling/coverage boundaries; finite/deterministic/nonmutating fits; hysteresis/priority/ties/off gates; exact ghost→commit; onset/trim/dwell races; cancel→raw restoration→remove→redo; pinned edges and lifecycle exclusions; thick-ink visibility, border/DPR/zoom/resize pixel alignment, erasing and PNG exclusion; owner replay for provisional values. Implementers do not edit tests.
