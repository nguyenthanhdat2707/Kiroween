### Code Review — Commit `151f8f9` (`apps/web/src`, `packages/vj-vision/src`)

Read-only review against [INTERACTION-FROZEN.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/INTERACTION-FROZEN.md). No files edited; no builds, installs, or tests run.

---

#### Findings (most severe first)

1. **`concern`** — [operations.ts:231-240](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/operations.ts#L231-L240) (also [operations.ts:209](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/operations.ts#L209))
   - **Trigger**: Draw a shape, erase part or all of it with `Tẩy nét` (`ErasePen`), then hover or click the blank erased area with `Tẩy hình` (`EraseShape`).
   - **Consequence**: `topmostOperationAt` skips `ErasePen` (`if (op.tool === 'ErasePen' || op.tool === 'EraseShape') continue;`) without checking whether a later `ErasePen` operation (`j > i`) erased shape `i` at `point` (and `distanceToOperation` has no `ErasePen` case), so `Tẩy hình` highlights and deletes invisible/erased shapes from blank canvas space.

2. **`concern`** — [history.ts:87-100](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/history.ts#L87-L100)
   - **Trigger**: Draw shape A (`#1`), draw shape B or an `ErasePen` stroke (`#2`) over it, delete `#1` with `Tẩy hình` (`removeAt(h, 0)`), then press `Làm lại` (`redo`).
   - **Consequence**: `removeAt` pushes `[entry]` onto `h.redo` without its original index and `redo` appends `batch` to the end of `entries` (`[...h.entries, ...batch]`), moving `#1` to the top of the z-order above newer shapes and above any `ErasePen` stroke that had erased parts of it (visually un-erasing the cut).

3. **`concern`** — [session.ts:242-248](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L242-L248), [app.ts:466-475](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L466-L475), [app.ts:532-543](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L532-L543)
   - **Trigger**: Lock the cursor (`Giữ trỏ` → `pointer.kind === 'Held'`), then hold the left eye closed for 0.5 s.
   - **Consequence**: `back()` blocks `SafetyHold` and `Reanchor` (`session.ts:244`) but not `Held`, and `holdBar`/`onEyes` only block `availability === 'Rest'`. Left-eye Back still fires while `ĐANG GIỮ` — dropping a draft or undoing a shape even though the cursor is locked so the head can move/rest freely (and `commandTable.ts:178-181` / `placeByAction` never allow `CANCEL` or canvas clicks to alter ink while `Held`).

4. **`concern`** — [app.ts:85](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L85), [app.ts:96-106](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L96-L106)
   - **Trigger**: During `autoCentre` or `Căn giữa` phase `'right'` (1.5 s), the user does not turn and only exhibits ~0.65° of head drift/tracker noise on a 1366 px stage (~0.46° on 1920 px).
   - **Consequence**: `shouldFlipInvertX` takes the median of the top-25% largest `|s.yawDeg - pose.yawDeg|` samples and flips `invertX` (persisting `'vj-invert-x'` at [app.ts:342](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L342)) as soon as `dxPx <= -20` (`RIGHT_MIN_MOVE_PX`), inverting horizontal direction without a real turn.

5. **`concern`** — [app.ts:355-363](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L355-L363), [app.ts:368-370](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L368-L370), [session.ts:201-213](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L201-L213)
   - **Trigger**: Start `Căn giữa` or `autoCentre` in context `C`; any context-advancing event occurs during the 2.5 s two-phase measurement (`RECENTRE_HOLD_MS + RIGHT_CHECK_MS`), and face tracking drops before phase `'right'` completes.
   - **Consequence**: `advanceContext` emits `cancel-timers` for `C`, which cancels `centre-deadline` (`app.ts:369`). Without the deadline, `centre` and `mode.pending.centre` never clear, leaving the `"QUAY ĐẦU SANG PHẢI"` target stuck on screen and blocking subsequent `Căn giữa` requests (`session.ts:202`).

6. **`nit`** — [overlay.ts:130-131](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts#L130-L131)
   - **Trigger**: Hold the left eye closed when no draft or overlay is open (`Move` phase with ≥ 1 shape) or while `Shapes` is open.
   - **Consequence**: `paintHold` only branches on `h.action === 'back'` and displays `'Hủy…'` / `'Hủy ✓'` (which elsewhere denotes draft-only cancel, never shape deletion) even though completing the hold executes `Hoàn tác` on the last shape (or closes `Shapes`).

7. **`nit`** — [app.ts:395](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L395), [app.ts:398-404](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L398-L404), [app.ts:344](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L344)
   - **Trigger**: Finish `Căn giữa` / `autoCentre` phase `'right'`, or click `Đảo chiều` in Sounds mode / on `Calibrate & Check`.
   - **Consequence**: `say('Quay đầu sang PHẢI ~1,5 giây…', 'info')` is never cleared or updated when centring completes, and `setInvertX` reports via `noteEyes(...)` (visible only inside `WordsCard`), giving no status-band text feedback next to `Đảo chiều` outside Words mode.

---

#### Checked & Verified Clean
- **Mirrored (`swap`) & left-only eye mapping**: `normaliseEyes` ([eyes.ts:48-59](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts#L48-L59)) remaps swapped channels before `stepEyes`/`winkProgress`; `eyeCheck` ([eyeCheck.ts:110-120](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/calibration/eyeCheck.ts#L110-L120)) and `eyeRole` ([app.ts:88-93](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L88-L93)) map left-only users to `'click'` and dual-eye users to right=`'click'`, left=`'back'`.
- **Left-eye Back in `Rest` and double firing**: Blocked in `Rest` ([app.ts:468](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L468), [app.ts:474](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L474), [app.ts:533](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L533), [session.ts:243](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L243)); `c.fired` + `needOpen` in [eyes.ts:130-175](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts#L130-L175) prevents duplicate triggers per closure.
- **`Tẩy hình` hit-testing on stamps, `Curve`, `Free`**: [operations.ts:184-209](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/operations.ts#L184-L209) matches `strokeShape` in [render/index.ts:35-58](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/render/index.ts#L35-L58) (`stampBounds` + `outlinePaths`, identical quadratic Bezier sampling, shared `smoothPath`).
- **PNG export with `ErasePen`**: `exportInk` ([app.ts:862-878](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L862-L878)) renders onto a separate transparent `layer` canvas and composites it with `drawImage` onto a `#FFFFFF`-filled `out` canvas, so `destination-out` does not punch through the white background.
- **`lock`/`reanchor` + stored `invertX` + `Đảo chiều`**: [pipeline.ts:103-105](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/pipeline/pipeline.ts#L103-L105) inverts `sign` consistently with `project` in [head.ts:21-27](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/head.ts#L21-L27), `setInvertX` resets `headState`, and `'vj-invert-x'` is loaded on init and persisted on updates.

---

#### Verdict
**CONCERNS** — No `block` defects, and the core frozen interaction rules (mirrored/left-only mapping, `Rest` guard, PNG white background, `reanchor` `invertX` math) hold; however, fix the 5 `concern`s (erased-area hit-testing under `ErasePen`, z-order preservation on `removeAt`/`redo`, blocking left-eye Back in `Held`, raising `RIGHT_MIN_MOVE_PX` above small head drift, and keeping `centre-deadline` alive across context changes) before finalizing.
