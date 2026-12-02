# Codex review — v8 fill and fc59c6e UX

Scope: current working-tree changes against HEAD, including `draw/render/fillRaster.ts`, and commit `fc59c6e`. Read-only inspection except this report. Findings below are confirmed from code; explicitly identified Node probes ran against the actual TypeScript modules without creating tests or modifying implementation. Severity follows the requested `important | nit` scale. No implementation gate or browser/device test was run; this is not a READY verdict.

## Findings, most severe first

### 1. important — Endpoint correction destroys the raw stroke needed by Undo

**Location:** `apps/web/src/draw/model/operations.ts:58` (also lines 60–63).

**Scenario/evidence:** Endpoint closing runs before constructing the object named `raw`, and recognized/displayed shapes store that already corrected object as `rawStroke`. Draw an intentionally open curve that ends near its start, then lift: closing changes its geometry, but Undo cannot restore the original open stroke. If no recognition survives, there is no `rawStroke` at all and the first Undo deletes the stroke. A direct Node probe with points `(50,50),(55,51),(60,50)`, width 3 and `finishCandidate:null` committed a fourth point `(50,50)`; `undoOne(historyFromOperations(...))` returned an empty drawing. No old history object is mutated, but the unmodified input is lost from the committed history.

**Suggested fix:** Construct the genuine raw operation from `rawPoints` first; apply endpoint closing to a separate candidate and preserve the original as the single undo restoration payload, including when endpoint closing is the only correction. Avoid automatically self-closing short open strokes solely because their endpoints are within the radius; require evidence of a loop rather than total stroke size below the snap threshold.

### 2. important — Resizing scales fills but leaves their outlines fixed

**Location:** `apps/web/src/draw/render/index.ts:126` (scale at line 129).

**Scenario/evidence:** Fill a rectangle at canvas-local coordinates `(100,100)`–`(200,200)` on a 1000×600 canvas, then resize the canvas to 500×600. Fill spans are scaled horizontally by 0.5, while the non-Fill pass draws the rectangle with unchanged coordinates. The colour moves to approximately x=50–100, outside its outline. Loading the saved document on a differently sized viewport has the same problem: loading preserves operation coordinates, and the Fill-only scale runs during repaint/export. The normal DPR scale is separate and does not fix this mismatch.

**Suggested fix:** Use one document-coordinate policy for both vector operations and spans. For the existing fixed-coordinate vector model, keep spans in the same CSS coordinate space and clip on resize; alternatively transform the entire document uniformly, including hit testing and new fill rasterization.

### 3. important — Historical erasers erase newly applied fills forever

**Location:** `apps/web/src/draw/render/index.ts:123` and `apps/web/src/draw/render/index.ts:137`.

**Scenario/evidence:** Use ErasePen to clear a stripe, then fill the exposed area. `rasterBarrier` correctly treats the stripe as clear, so the fill includes it, but repaint puts every Fill before every ErasePen. `drawOperation` replays the old eraser with `destination-out`, removing the new colour again. Even an eraser stroke on an otherwise empty canvas prevents a later background fill from colouring that stripe. PNG uses the same rendering order and preserves the hole.

**Suggested fix:** Give erasers an explicit chronological relationship to fills while retaining line art above colour (for example, compose fill history with only subsequent erasers and compose line art separately). The proposal's blanket “all other operations on top” rule needs an eraser exception; simply applying that rule cannot provide normal refill behavior.

### 4. important — Scrolling Settings draws or erases behind the modal

**Location:** `apps/web/src/app.ts:562` (opening Settings), with the active pointer dispatch at `apps/web/src/app.ts:884`.

**Scenario/evidence:** Open Settings by voice or double blink while Free/ErasePen is down, then tilt the head to scroll. Opening only clears completion suggestions and eye/dwell state; it leaves the drawing phase in Preview. Every pointer update still dispatches `stroke-point`, and `session.ts:869` appends the new positions. After closing Settings and finishing the stroke, the scrolling trajectory is committed as ink or an erasure. The settings guard on command decisions does not guard this pointer path.

**Suggested fix:** Suspend draft point collection while Settings is open, and resume without connecting the pre-modal endpoint to the post-modal pointer position. Alternatively settle the draft at its pre-modal point before opening, using an explicitly chosen draft-preservation policy.

### 5. important — Double blink counts one-eye time as a both-eye closure

**Location:** `packages/vj-vision/src/doubleBlink.ts:66`.

**Scenario/evidence:** Once both eyes cross the closed threshold, the detector waits for *both* to reopen, regardless of how long only one remains shut. Direct Node probe: both closed at 0 ms; right opens at 33 ms; left opens at 300 ms; repeat at 500/533/800 ms. The detector fires at 800 ms, although each simultaneous closure lasted only 33 ms, below the 250 ms minimum. Brief correlated eyelid noise at the start of two winks can therefore open Settings unexpectedly. `app.ts:1151` acts on that result before processing the regular eye detector.

**Suggested fix:** Measure the continuous overlap during which both eyes are closed, with the intended hysteresis; invalidate a purported both-eye blink when either eye clearly reopens before the required duration. Preserve separate rejection of the long 1.5 s lock hold.

### 6. important — Auto-centre can consume both moves from the same stale pointer sample

**Location:** `apps/web/src/app.ts:1973`–`1987`.

**Scenario/evidence:** After finishing a stroke, keep the pointer still 100 px off the canvas centre for 500 ms, on a canvas whose shorter side exceeds 250 px. The gate accepts this equally when the user is deliberately aiming there. It immediately shifts the internal pointer 60 px. At a rendering rate above the camera rate, another animation frame can run before a fresh camera/pointer callback: `cursor` and `cursorHistory` still pass the same stillness check, while `pullCursorToward` uses its updated internal `lastCursor`, consuming the second step for another 24 px. The result is an 84 px relocation without new stability evidence. The watch is also armed by cancelling an Armed tool, not just committing a stroke. Held/Rest and open draft phases are explicitly excluded, so those are not the failing cases.

**Suggested fix:** Arm the watch from an actual completed-operation event, require fresh pointer samples after each adjustment and a new calm interval, and clear stale aiming/latch evidence when changing the neutral pose. Do not treat the old pre-adjustment stillness window as evidence for a second move.

### 7. important — Thin enclosed regions silently commit empty fills

**Location:** `apps/web/src/draw/model/fillEngine.ts:256`, `:298`, and `:330`.

**Scenario/evidence:** A narrow enclosed region disappears entirely during the default 3 px barrier dilation. `findDilatedFreeSeed` returns null, leaving `visited` empty, but the engine still returns success. Direct Node probe: a 100×100 mask with a closed rectangular boundary x=40..45, y=40..60, seeded at `(42,50)`, returns `{ok:true,spans:[],area:0}`. The session then reports “Đã tô màu” and appends an invisible operation. Narrow details in stamps/line art cannot be coloured, and repeated attempts add empty undo entries.

**Suggested fix:** Handle a vanished interior explicitly: use a bounded original-mask fill or another narrow-region strategy with the same leak protections. At minimum, never commit/report a zero-area success.

### 8. nit — Double-blink gap expires during a valid second closure

**Location:** `packages/vj-vision/src/doubleBlink.ts:52`.

**Scenario/evidence:** `gapMs` is documented as the interval from the first opening to the second closure's **start**, but expiry is recomputed until the second eye opening. Direct Node probe: closure 0–300 ms, then closure 1300–1700 ms. Both durations are valid and the inter-blink gap is 1000 ms, below 1200 ms, yet `fired` is false because the first blink expires during the second closure.

**Suggested fix:** Check/latch gap eligibility when the second closure starts; do not expire that eligibility while a valid second closure is underway.

### 9. nit — Large-region confirmation tests click proximity, not region identity

**Location:** `apps/web/src/core/session.ts:386`–`389`.

**Scenario/evidence:** On an inked canvas, click a large background region and receive the four-second confirmation prompt. Click the same connected background 60 px away one second later: it is refused again because the implementation imposes an undocumented 48 px radius. The proposal specifically promises a second click on the same region. Conversely, the stored confirmation carries neither a document revision nor bounds; history changes through `withHistory` do not invalidate it.

**Suggested fix:** Retain a region identity/mask signature together with drawing revision and bounds, and validate confirmation against that same region. Invalidate confirmation on history or canvas changes rather than relying only on the next click's distance.

## Checked paths and limits

- Direct engine probes: a 4 px outline gap filled the enclosed area; a 12 px gap returned `leak`; empty canvas filling succeeded. These are synthetic masks, not browser rasterization tests.
- Fill completion goes through `withDraw`/`recordDraw`, so ordinary undo/redo records the operation and clears redo on a new branch; Hủy exits the armed Fill tool as proposed. The new eye-click target is handled by the generic control routing and reaches the Fill activation case.
- Settings item phrases are consumed without activation when Settings is closed. `màu xanh` parses as blue and `màu xanh lá` as green; bare `xanh` remains unknown because colours still require `màu`. No additional actionable chatter regression was established; bare `giữ`/`thả` already existed before the reviewed changes.
- Old version-1 files do not require the new optional Fill fields; ordinary old-operation parsing remains supported. DPR is applied once to CSS-space geometry. PNG follows the same ordering as repaint, including findings 2 and 3.
- History remains uncapped in the existing history implementation; the project parser has file/operation limits rather than a live history cap. Fill rasterization and two distance transforms run synchronously on the main thread and allocate canvas-sized buffers; device-specific large-canvas latency/memory was not measured, so no invented performance threshold is presented as a finding.
- No independent bug was established for dockScale, symmetry behavior, or Fill's confinement exemption. Symmetric filling is not specified by the supplied proposal. Long both-eye holds exceeding maxMs are rejected by the double-blink detector; the confirmed detector bugs are the overlap and gap cases above.
