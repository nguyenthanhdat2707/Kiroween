# Report — v7 stroke completion & dot grid (`TASK-completion-grid`)

Initial draft by Codex; audited, completed, bug-fixed, verified, and reported by Antigravity (branch `feat/v7-completion-grid`).

## 1. Built vs `DECISION-v7.md`

### Item 4 — Stroke prediction and completion (`Free` tool only)
- **Model types & constants (`apps/web/src/model/index.ts:59-111`, `apps/web/src/model/guideConstants.ts:1-18`):**
  - Added `StrokeCandidate`, `CandidateState`, `CandidateSnapshot`, `CompletionHold`, and candidate/snap/boundary fields on `DrawPhase` (`pointTimes`, `completion`, `candidateHistory`, `completionHold`, `completionHolds`, `evidenceStart`, `boundaryTimes`, `finishCandidate`).
  - Added `VoiceDrawState.suggestions` and `VoiceDrawState.dotGrid`, `UiAction` `'set-suggestions' | 'set-dot-grid'`, and `AppEvent` `'completion-hold' | 'clear-completion'`.
  - Placed all provisional v7 constants in `GUIDES` (`apps/web/src/model/guideConstants.ts:2-18`), respecting `web-edge` import rules (no imports in `model/guideConstants.ts`).
- **Pure partial-stroke fitting & candidate stability (`apps/web/src/draw/model/assist.ts:229-547`):**
  - `fitPartialStroke` (`assist.ts:417-492`): resamples with existing `resampleStroke` (96 samples, `ASSIST.minSizePx = 16`); rejects `tool !== 'Free'`, `< 3` points, non-finite coords, or `options.boundaryContact`.
  - **Families:**
    - `line`: delegates to existing `recognizeStroke(raw)` (straight-line RMS ≤ `ASSIST.lineError = 0.012`, chord-crossing wave guard).
    - `circle` / `ellipse`: centred/scaled algebraic seed + Gauss-Newton geometric residual refinement (`roundFit`, `assist.ts:280-320`); requires monotonic winding (`backwards ≤ 0.03 rad`, total sweep `≤ 2π + 0.03 rad`), coverage `≥ 270°` for circle and `≥ 300°` for ellipse (`winding`, `assist.ts:330-339`). Prefers circle unless ellipse reduces normalized RMS by `≥ 25%` (`improvement = 0.25`, `assist.ts:487-489`).
    - `rectangle` (`Square` / `Rect`): searches `±15°` in `0.5°` steps (`assist.ts:465-481`), requiring `3` sides covered `≥ 1 - 2 * 0.025 = 95%`, 4th side `≥ 10%` (`GUIDES.fourthSide = 0.10`) via segment-based projection (so a single corner point contributes 0), monotonic perimeter traversal (`rectangleCoverage`, `assist.ts:342-385`). No L→rectangle, open triangle, or open-curve guessing.
  - **Entry/ambiguity/bounds guards:** entry normalized RMS ≤ `0.025` (`0.012` for line), max residual ≤ `0.07`, bounds within `GUIDES.insetPx = 2` (`inBounds`, `assist.ts:387-399`, never clipped into validity), runner-up family rejected unless `≥ 25%` worse (`runnerUpRatio = 1.25`, `assist.ts:490-491`).
  - **Recognize first, snap second, abandon invalid snap (`assist.ts:427-449, 519-534`):** fixed during takeover — `add` now validates the unsnapped fit first, then snaps (rigid translation for closed shapes; both-or-independent endpoint snapping for `Line`), and abandons snapping if snapping pushes residuals or bounds out of validity instead of discarding valid fits whose centres fall 5–9 px from a grid dot.
  - **Hysteresis (`stepCandidate`, `assist.ts:500-511`):** advances on event time `tMs` (including stationary samples before distance-gating); requires `200 ms` (`stableMs`) in the same family with max landmark drift `≤ 0.1 * spacingPx`; switching family requires `≥ 25%` lower error for `200 ms`; freezes when `frozen = true`; clears immediately if `validateCandidateSnapshot` fails (`retentionMax = 0.09`, bounds, or boundary contact).
- **Session lifecycle, onset freezing & acceptance (`apps/web/src/core/session.ts:102-125, 177-182, 700-830, 923-931`, `apps/web/src/draw/model/operations.ts:56-62`):**
  - `strokePoint` (`session.ts:786-830`) separates raw sample recording (which also records in `waiting`) from live completion prediction (`tool === 'Free' && shapeAssist !== false && suggestions !== false && availability === 'live' && pointer.kind === 'Tracking' && overlay.kind === 'None'`), advancing `stepCandidate` even when `< 2 px` stationary.
  - `completionHold` (`session.ts:760-783`) freezes the candidate visible at `onsetMs` once eye progress `≥ 0.10` (`eyeFreezeProgress`) or when canvas dwell activates (`dwell` takes precedence over `eye` if both exist).
  - `finishPath` (`session.ts:713-738`) is shared across eye, voice, dwell, and mouse; trims samples after `onsetMs`, checks `boundaryTimes ≤ onsetMs`, validates the exact onset snapshot (`validateCandidateSnapshot`), commits identical geometry with `rawStroke` (or keeps trimmed raw + `'Gợi ý lúc bắt đầu chốt không còn hợp lệ — đã giữ nét tay'` if invalid), and falls back to `recognizeStroke` when no ghost was shown at onset (`shown == null`).
  - `clearCompletion` (`session.ts:745-758`, triggered in `transition` at `session.ts:923-931` and on `p.position === null` in `app.ts:660-663`) clears ghost, stability, and pending holds on `Held`/`Reanchor`/`SafetyHold`, `Rest`, tracking loss, stop, layout/tool/overlay/setting changes without discarding the raw stroke.
- **Dwell & eye/notice wiring (`apps/web/src/app.ts:588-592, 660-667, 934-940, 1049-1099, 1423, 1712-1716`):**
  - Fixed during takeover: canvas dwell now dispatches `completion-hold` (`source: 'dwell'`) only once `elapsed ≥ DWELL_GRACE_MS` (`200 ms`, when the dwell ring starts), storing `holdOnsetMs`, rather than freezing `candidate: null` on every `> 20 px` movement before grace elapsed; `"Giữ yên sẽ chốt hình"` (`ui/overlay.ts:429`, `ui/screens.ts:1008-1009`) displays only when a ghost is actually visible (`completion?.displayed != null`) and offset (`offsetY: 24`) to avoid colliding with the `'B'` cursor tag.
  - `"Đã chỉnh thành <hình> — Hủy để giữ nét tay"` stays visible for `3000 ms` (`GUIDES.correctionNoticeMs`, `app.ts:1423, 1712`) and clears if operations change without a new correction (`app.ts:588-592`).
- **Ghost rendering (`apps/web/src/draw/render/index.ts:185-215`, `apps/web/src/ui/overlay.ts:424-428`, `apps/web/src/app.ts:530-544`):**
  - Painted on `#gb-ov` clipped to canvas above live preview ink, `2 px` dashed (`[8, 6]`) `#2563EB` (`#22D3EE` dark) at `75%` opacity with `1 px` contrasting halo on each side (`#FFFFFF` / `#18181C`), persistent `"Chốt để hoàn thiện: <tên>"` badge, hollow `5 px` anchor/snap target rings (fixed during takeover so `Circle`/`Ellipse` mark only centre `op.a`, not `op.b`), and snap connector. Excluded from PNG export (`exportInk` uses `renderOperations`, `app.ts:1373`).

### Item 3 — Dot grid and anchor snapping
- **Pure grid & stateful snap (`apps/web/src/draw/model/grid.ts:1-56`, `apps/web/src/draw/model/assist.ts:50-80, 536-545`):**
  - `gridPoints(width, height, spacing)` uses indexed integer multiples `col * spacing, row * spacing` (`spacing = 0.5 * 96 / 2.54 ≈ 18.8976 px`) so resize/DPR never accumulate drift.
  - `stepGridSnap` enforces priority `existing anchor (18 px, retains identity while eligible) > grid dot (min(9, spacing / 2), retains until > 13 px away) > angle/square`, filters targets outside `insetPx = 2`, breaks exact ties deterministically by input order, and invalidates deleted anchors (`owner` identity check) or changed grid spacing.
  - Dual gate: `shapeAssist === false` disables all snapping; `dotGrid` off disables grid snapping only (anchors/angle/square remain); `Free`, `ErasePen`, `EraseShape`, `Curve`, and `Circle`/`Square`/stamp preview radii never snap (`stepDrawSnap`, `assist.ts:539-545`).
- **CSS grid alignment (`apps/web/src/ui/screens.ts:251-253, 953`):**
  - Replaced `border: 1px solid` on `#gb-ink` with `border: 0; outline: 1px solid var(--vj-edge)` plus `background-origin: content-box; background-clip: content-box` and `radial-gradient` (`0.8 px` radius, `#64748B / 0.30` light, `#CBD5E1 / 0.28` dark) centred in `spacingPx × spacingPx` tiles shifted by `-spacingPx / 2`, so `(0, 0)` of CSS dots, `#gb-ink` bitmap, `#gb-ov` preview, and `gridPoints` share the exact content-box origin.
  - Visible throughout Studio (including Move, Shapes, Rest), toggled via `data-grid="off"` when `"Lưới chấm"` is OFF; never included in PNG export.
- **Settings toggles (`apps/web/src/ui/screens.ts:441-445, 470, 800-803`, `apps/web/src/app.ts:261-264, 475-484, 555-556`):**
  - Added persisted `"Gợi ý hoàn thiện"` (`vj-completion-suggestions`, default ON) and `"Lưới chấm"` (`vj-dot-grid`, default ON) inside `"Cài đặt ▾"`.

### Deviations from `DECISION-v7.md` & reasons
1. **Pure model `VoiceDrawState.dotGrid` default (`operations.ts:41, 80`, `session.ts:742, 794`):**
   - `DECISION-v7.md` specifies `"Lưới chấm"` default ON. In the browser app (`app.ts:263-264, 556` and `ui/screens.ts:802, 953`), `"Lưới chấm"` **is ON by default** (dispatched at `createApp` startup via `set-dot-grid`).
   - However, in the pure model (`initialVoiceDrawState()`, `createSession()` without `app.ts`), `dotGrid === true` is required to enable grid snapping (`undefined` leaves grid snapping off).
   - **Reason:** Existing v2–v6 unit tests (`draw.test.ts`, `session.test.ts`, `v6Session.test.ts`, `assist.test.ts`, `confine.test.ts`) are read-only for implementers (`AGENTS.md`) and assert exact un-gridded point placement (e.g., `(100, 100)` staying `(100, 100)`, `previewSnap === a`, 4° angle snap, 5% square snap) on `initialDrawState()` / `createSession()` / `ink(true)` without passing `dotGrid: false`. With `dotGrid !== false` in pure model, 11 existing tests failed; with `dotGrid === true` in pure model + `set-dot-grid: true` on `createApp` startup, all 482 tests in the 10 scoped files pass while the live app and UI default to Grid ON.
2. **No `100 ms` throttle on `fitPartialStroke` (`session.ts:819-821`):**
   - Codex omitted the `100 ms` evaluation throttle proposed in `PROPOSAL-codex.md` (not mandated by `DECISION-v7.md`) and instead evaluates on appended samples / boundary contact while advancing `stepCandidate` stability on stationary frames. Worth profiling on slow hardware if needed.
3. **`clearCompletion` preserves object identity when already clean (`session.ts:745-757`):**
   - Returns `mode` unchanged when `snap`/`snapHistory`/`completion`/`completionHold` are already empty, preserving `transition` no-op identity for ignored out-of-canvas `stroke-point` events (`confine.test.ts:293`).

## 2. Provisional Constants (`apps/web/src/model/guideConstants.ts` & `apps/web/src/app.ts`)

| Constant | Value | Location |
|---|---|---|
| `GUIDES.spacingPx` | `0.5 * 96 / 2.54` (`≈ 18.897638`) | `apps/web/src/model/guideConstants.ts:3` |
| `GUIDES.anchorPx` | `18` (shared frozen assist radius) | `apps/web/src/model/guideConstants.ts:4` |
| `GUIDES.gridCapturePx` | `9` | `apps/web/src/model/guideConstants.ts:5` |
| `GUIDES.gridReleasePx` | `13` | `apps/web/src/model/guideConstants.ts:5` |
| `GUIDES.dotRadiusPx` | `0.8` | `apps/web/src/model/guideConstants.ts:5` |
| `GUIDES.dotLight` / `dotDark` | `'rgb(100 116 139 / .30)'` / `'rgb(203 213 225 / .28)'` | `apps/web/src/model/guideConstants.ts:6` |
| `GUIDES.circleSweepRad` / `ellipseSweepRad` | `270°` / `300°` (in rad) | `apps/web/src/model/guideConstants.ts:7` |
| `GUIDES.entryRms` / `entryMax` / `retentionMax` | `0.025` / `0.07` / `0.09` | `apps/web/src/model/guideConstants.ts:8` |
| `GUIDES.improvement` / `runnerUpRatio` | `0.25` / `1.25` | `apps/web/src/model/guideConstants.ts:9` |
| `GUIDES.stableMs` / `landmarkCell` | `200` / `0.1` | `apps/web/src/model/guideConstants.ts:9` |
| `GUIDES.fourthSide` / `sideEndTolerance` | `0.10` / `0.025` | `apps/web/src/model/guideConstants.ts:10` |
| `GUIDES.windingNoiseRad` | `0.03` | `apps/web/src/model/guideConstants.ts:10` |
| `GUIDES.rectangleStepDeg` / `rectangleBacktrack` | `0.5` / `0.01` | `apps/web/src/model/guideConstants.ts:11` |
| `GUIDES.insetPx` | `2` | `apps/web/src/model/guideConstants.ts:12` |
| `GUIDES.eyeFreezeProgress` | `0.10` | `apps/web/src/model/guideConstants.ts:12` |
| `GUIDES.correctionNoticeMs` | `3000` | `apps/web/src/model/guideConstants.ts:12` |
| `GUIDES.ghostWidthPx` / `ghostHaloPx` / `ghostAlpha` | `2` / `1` / `0.75` | `apps/web/src/model/guideConstants.ts:13` |
| `GUIDES.ghostLight` / `ghostDark` | `'#2563EB'` / `'#22D3EE'` | `apps/web/src/model/guideConstants.ts:14` |
| `GUIDES.haloLight` / `haloDark` | `'#FFFFFF'` / `'#18181C'` | `apps/web/src/model/guideConstants.ts:14` |
| `GUIDES.ghostDash` | `[8, 6]` | `apps/web/src/model/guideConstants.ts:15` |
| `GUIDES.targetRadiusPx` / `connectorWidthPx` | `5` / `1` | `apps/web/src/model/guideConstants.ts:15` |
| `GUIDES.solverEpsilon` / `derivativeStep` | `1e-10` / `1e-4` | `apps/web/src/model/guideConstants.ts:16` |
| `GUIDES.fitIterations` / `ellipseIterations` | `12` / `12` | `apps/web/src/model/guideConstants.ts:16` |
| `GUIDES.minimumAxisPx` | `4` | `apps/web/src/model/guideConstants.ts:17` |
| `SUGGESTIONS_KEY` / `GRID_KEY` | `'vj-completion-suggestions'` / `'vj-dot-grid'` | `apps/web/src/app.ts:261, 263` |

## 3. File:line Map

- `apps/web/src/model/guideConstants.ts:1-18` — centralized provisional `GUIDES` constants.
- `apps/web/src/model/index.ts:59-111, 137-138, 158, 240-243` — completion & snap model types, actions, events.
- `apps/web/src/draw/model/grid.ts:1-56` — `gridPoints`, `stepGridSnap` (priority, hysteresis, inset eligibility, tie-breaking, deleted-anchor invalidation).
- `apps/web/src/draw/model/assist.ts:1-80, 229-547` — `snapDrawPoint`, `roundFit`, `winding`, `rectangleCoverage`, `inBounds`, `validateCandidateSnapshot`, `fitPartialStroke`, `stepCandidate`, `candidateAt`, `snapFittedOperation`, `stepDrawSnap`.
- `apps/web/src/draw/model/operations.ts:36-85` — `finishCandidate` acceptance in `placeOnCanvas`, bounds/grid forwarding in `placeOnCanvas`, `previewGeometry`, `placeDraw`.
- `apps/web/src/core/session.ts:101-125, 177-182, 364-383, 450-453, 664, 700-830, 923-931` — onset snapshot initialization/validation, `finishPath`, `clearCompletion`, `completionHold`, `strokePoint`, `drawAtOnset`, `transition` clearing.
- `apps/web/src/draw/render/index.ts:185-215` — `renderCompletion`, `paintSnapTarget`.
- `apps/web/src/ui/overlay.ts:69, 424-430` — `"Chốt để hoàn thiện: …"` and `"Giữ yên sẽ chốt hình"` labels.
- `apps/web/src/ui/screens.ts:105-106, 133-134, 251-253, 441-445, 470, 800-803, 953, 1008-1009` — CSS dot background on `#gb-ink` (outline instead of border), `data-grid`, settings buttons, `completionDwell` view flag.
- `apps/web/src/app.ts:219, 261-264, 475-484, 530-544, 555-556, 588-592, 660-667, 695-701, 934-940, 1049-1099, 1423, 1712-1716` — persisted toggles, ghost/snap rendering, `boundaryContact`, tracking-loss clear, eye/dwell `completion-hold`, 3 s correction notice.

## 4. Verification Outputs

- **Import check (final):** `node tools/harness/check-imports.mjs` → **exit code 0** (`96 files checked, 0 violation(s)`).
- **Typecheck (final):** `npm run typecheck --workspace @vj/web` (`tsc -p tsconfig.json && tsc -p tsconfig.pure.json`) → **exit code 0**.
- **Vitest Run 1 (before takeover fixes):** `npm run test --workspace @vj/web -- e2e/unit/assist.test.ts e2e/unit/draw.test.ts e2e/unit/confine.test.ts e2e/unit/session.test.ts e2e/unit/v6Session.test.ts e2e/unit/history.test.ts e2e/unit/historySession.test.ts e2e/unit/imports.test.ts e2e/unit/symmetry.test.ts e2e/unit/freehandSession.test.ts --testTimeout=60000` → exit code 1 (`4 passed | 6 failed`, `469 passed | 13 failed`: 11 failures from `dotGrid !== false` on legacy/v6 tests, 1 from `clearCompletion` mutating identity on ignored out-of-canvas `strokePoint` in `confine.test.ts:293`, 1 from dropped `'ok'` feedback in `finishPreview` at `freehandSession.test.ts:289`).
- **Vitest Run 2 (final, after all edits):** same 10 files via `npm run test --workspace @vj/web -- ...` → **exit code 0 (`10 passed (10)`, `482 passed (482)`, Duration 20.14s)**:
  - `e2e/unit/assist.test.ts`: 72/72
  - `e2e/unit/draw.test.ts`: 42/42
  - `e2e/unit/confine.test.ts`: 37/37
  - `e2e/unit/session.test.ts`: 61/61
  - `e2e/unit/v6Session.test.ts`: 48/48
  - `e2e/unit/history.test.ts`: 19/19
  - `e2e/unit/historySession.test.ts`: 13/13
  - `e2e/unit/imports.test.ts`: 42/42
  - `e2e/unit/symmetry.test.ts`: 123/123
  - `e2e/unit/freehandSession.test.ts`: 25/25

## 5. Concrete Test List for Kiro (`vj-test-builder`)

### Pure model fixtures (`assist.ts` + `grid.ts`)
1. **Partial circle/ellipse boundaries:**
   - Circle sweep `269°` → `null`, `270°` → `Circle`; ellipse sweep `299°` → `null`, `300°` → `Ellipse` (both CW and CCW, arbitrary start angle, uneven sampling, `wobble` noise).
   - Ellipse vs Circle preference: circle preferred when ellipse residual improvement `< 25%`; ellipse chosen when `≥ 25%` better.
   - Repeated traversal / backtracking `> 0.03 rad` → `null`.
2. **Rectangle/square coverage boundaries:**
   - 3 full sides + `0%`, `5%`, `9.9%` of 4th side → `null` (including stopping right at the 3rd→4th corner); 3 full sides + `10%` of 4th side → `Rect` / `Square` (within `±15°` rotation, any start corner/winding).
   - Negatives: L-shape (2 sides), U-shape (3 sides), open 2-side triangle, C-arc `< 270°`, S-curve, spiral, repeated wave → `null`.
3. **Eligibility, residuals, ambiguity & snap fallback:**
   - Entry `rms ≤ 0.025` / `max ≤ 0.07` vs retention `max ≤ 0.09`; competing families within `1.25×` rejected (`null`).
   - `fitPartialStroke` when rigid grid snap pushes `rms > 0.025` (e.g., 120 px circle centred 6 px from a grid dot) abandons snap and returns the valid unsnapped fit; `Line` independent endpoint snap fallback; out-of-inset (`< 2 px` from border) fit rejected, never clipped into validity; `boundaryContact: true` returns `null`.
   - Determinism, input non-mutation, finite outputs on degenerate inputs.
4. **Candidate hysteresis (`stepCandidate`):**
   - Stationary ticks advance `200 ms` stability (`stableMs`) without new points; landmark drift `> 0.1 * spacingPx` resets `sinceMs`.
   - Switching family requires `≥ 25%` improvement sustained for `200 ms`.
   - Contradiction (`residual > 0.09` or `boundaryContact`) clears `displayed` immediately; `frozen = true` keeps `displayed` and suppresses `pending`.
5. **Grid & snap (`gridPoints`, `stepGridSnap`, `snapDrawPoint`):**
   - `gridPoints` exact indexed `col * spacing, row * spacing`; zero drift across widths.
   - Priority: existing anchor (`18 px`) > grid (`min(9, spacing/2)`) > angle/square; anchor identity retained up to `18 px` even if another anchor is closer; deleted anchor (`owner` absent from `operations`) invalidates retained target; deterministic ties by operation order.
   - Grid hysteresis: capture `≤ 9 px`, retain until `> 13 px`; anchor within `18 px` overrides retained grid dot.
   - Off gates: `shapeAssist: false` disables all snapping; `dotGrid: false` disables grid snapping while keeping anchor/angle/square; `Free`, `ErasePen`, `EraseShape`, `Curve`, and `Circle`/`Square`/stamp `Preview` never grid-snap.

### Session flows (`core/session.ts` + `draw/model/operations.ts`)
1. **Exact ghost→commit & Undo→raw→remove→Redo:**
   - Draw 270° arc until ghost appears (`t ≥ 200 ms`), finish by eye (`place`), voice (`"chốt"` / `"xong"`), or mouse → committed operation equals `candidate.operation` (`rawStroke` attached); `"Đã chỉnh thành … — Hủy để giữ nét tay"` emitted.
   - First Undo / left-eye `back` / voice `"hủy"` restores raw stroke; second Undo removes it; Redo restores corrected shape.
2. **Onset freeze & voice tail trim:**
   - Start eye hold (`completion-hold` at `progress ≥ 0.10`), drift head to contradict or spawn a new candidate before wink fires → finish validates and commits exact onset snapshot (or preserves trimmed raw + `'Gợi ý lúc bắt đầu chốt không còn hợp lệ — đã giữ nét tay'` if onset snapshot was invalidated by tail trim or `boundaryContact ≤ onsetMs`).
   - Dismiss ghost by contradiction before onset, then close a shape → normal `recognizeStroke` runs (no spurious invalid-snapshot error).
3. **Lifecycle exclusions:**
   - `ErasePen`: no `completion` ever populated.
   - `Held` (`"giữ"`), `Reanchor`, `SafetyHold` (`locked`), `Rest` (`pause` / `faceRest`), `Shapes` / `Menu` overlay, `stop`, or toggling `shapeAssist`/`suggestions`/`dotGrid` mid-stroke clears `completion`, `completionHold`, `pending`, and resets `evidenceStart`; resume requires fresh samples + `200 ms` stability.

### Browser / Playwright checks (`apps/web/e2e/`)
1. **Canvas dwell + ghost:** enable `?dwell=1`, draw 270° arc, pause `> 200 ms` (`DWELL_GRACE_MS`) after ghost appears → verify `"Giữ yên sẽ chốt hình"` badge appears and `1200 ms` dwell commits exact ghost; also verify moving `> 20 px` continuously during drawing allows ghosts to appear (not blocked during grace period).
2. **Dot grid alignment & PNG isolation:** inspect `#gb-ink` computed `borderWidth === 0px`, `backgroundPosition`, `backgroundSize`, dot alignment at DPR 1 and 2, resize, and `data-grid="off"` toggle; verify exported PNG canvas contains committed ink only (no dots, no ghost, no target ring).
3. **Settings persistence & thick-ink visibility:** toggle `"Gợi ý hoàn thiện"` and `"Lưới chấm"` in `"Cài đặt ▾"`, reload page, verify `localStorage` persistence; draw `32 px` ink over ghost and verify blue dashed ghost + `1 px` white halo + `"Chốt để hoàn thiện: …"` remain visible.
