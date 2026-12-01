## Recommendation

Use **head pointing + one-eye wink (onset-latched) as primary click**, paired with a **permanent docked layout** (expanded top toolbar for all tools and recovery actions + bottom docked 8-colour / 4-width strip, all ≥ 70 px) instead of the v4 two-ring pie menu. Auto-enable **850 ms control-only dwell** (excluded from the canvas and Stop) only when calibration shows a user cannot wink, replace triple blink with **long both-eye closure (600–1400 ms, onset-latched)** for cursor lock/unlock, and fix the manual Pause dead-end so hands-free users can always escape every state.

## Answers

- **Q1 — Confirm / select by action:**
  - **Choice:** One-eye wink (either verified eye, latched at `onsetMs - 100 ms`) as primary click; **control/overlay-only dwell (`850 ms` = `200 ms` entry grace + `650 ms` fill)** auto-enabled only when `eyeProfile` reports `!winkLeft && !winkRight` (or via explicit toggle), never active on the canvas or `Stop Camera and Mic`.
  - **Why:** Wink takes ~150–300 ms, leaves one eye open to track the target, and separates aiming from clicking without Jacob (1990) Midas Touch. Keeping dwell off by default for winkers prevents accidental button fires while reading labels in the first 2 minutes, and banning canvas dwell prevents stray ink while resting (Betke et al., 2002; Hornof & Cavender, 2005).
  - **Rejected:** Always-on dwell (Midas touch while hesitating/reading); `long-close` for clicks (blinding both eyes per click causes head drift and fatigue); jaw/mouth open–close (collides with speech and shifts chin pose); brow raise (fires on surprise/looking up).
  - **Risk:** Users who cannot wink and wear glare-heavy glasses may miss eye checks and rely entirely on 850 ms dwell, slowing multi-point drawing.

- **Q2 — Tool access layout:**
  - **Choice:** **Permanent docked layout** at `1366 × 768`: top toolbar of 11 targets (`96 × 70 px`, `10 px` gap, `94 px` guard gap before `Stop` at `x = 1260..1356`) for `Move/Cancel`, `Line`, `Circle`, `Rect`, `Freehand`, `Undo`, `Redo`, `Lock`, `Export`, `Pause`, `Recentre`; bottom strip (`y = 686..758`) of 12 targets (`102 × 72 px`, `10 px` gap) for 8 colours + 4 widths; canvas `1346 × 526 px`.
  - **Why:** At ~31 px/° yaw and ~32 px/° pitch, a colour change is **1 step (~9.5° down from canvas centre)** with 100% first-2-minute discoverability and zero modal state. Proposal v4's pie fails when opened from the toolbar Menu button (`y = 45`): clamping a 560 px pie shifts its centre ~235 px down to `y = 280`, breaking cursor-at-centre and costing 3–4 winks (`Menu` → sector → dead-zone close). Worse, two concentric rings (r = 50–170, 170–280) require stopping in a 120 px radial band (~3.8°), losing Callahan et al. (1988)'s single-ring ballistic angle advantage under tremor.
  - **Rejected:** Two-ring cursor pie (radial overshoot under tremor, hidden before opening, 3–4 winks via toolbar); unrendered grid Menu (extra open/close steps); left 2-column dock (~20° yaw near `YAW_RANGE_DEG = 22°` edge).
  - **Risk:** Reduces canvas height by 82 px (608 → 526 px) and requires ~10–16° downward pitch from the upper canvas.

- **Q3 — Feature coverage by action:**
  - **Choice:**
    - **Colour (8) / Width (4 `[3, 8, 16, 32]`):** 1 wink (or dwell) on bottom dock.
    - **Tools (`Line`, `Circle`, `Rect`, `Freehand`, `Move`):** 1 wink on top toolbar (extend `OverlayCell`/layout beyond `Line`).
    - **Undo / Redo / Export / Recentre:** 1 wink on top toolbar (`Redo` promoted into `layout.targets`).
    - **Lock / Unlock:** `long-close` (`600–1400 ms`) anywhere, plus top toolbar `Lock` button to lock.
    - **Cancel (drop Armed/Preview):** Top toolbar `Move/Cancel` button (or picking another tool); never deletes committed shapes.
    - **Pause / Resume:** Natural `Work_Zone` turn-out (`1 s`) + steady return (`1 s`), plus fixing manual `Pause` so `long-close` (or `1500 ms` steady centre gaze on Resume) exits `Rest`.
    - **Spoken sizes (`"hình vuông bốn phân"`):** Keep **voice-only**; action alternative is two-point visual drawing with live px/cm readout.
  - **Why:** Every cursor-based feature works in 1–2 winks without memorizing voice commands or hidden overlays.
  - **Rejected:** Hands-free History thumbnail scrubbing and Square button (cut for time; `Undo`/`Redo` + `Rect` cover them); on-screen size keypads (high stamina cost).
  - **Risk:** 11 top buttons + 12 bottom buttons add visual density; mitigated by ≥ 70 px sizing and a blank band above the canvas.

- **Q4 — Freehand without voice:**
  - **Choice:** Explicit 3-step pen lifecycle: wink `Freehand` → `Armed('Free')` (**pen UP**, aim freely) → wink on canvas → `Preview('Free')` (**pen DOWN**, head path records) → wink again → **pen UP**, commits stroke and returns to `Move`. Cancel mid-stroke by moving to top toolbar `Cancel/Move` (off-canvas movement stops appending points) and winking.
  - **Why:** Matches EyeDraw (Hornof & Cavender, 2005) and D-18 ("moving never draws"); onset-latched pen-down/up trims eyelid-twitch tails; returning to `Move` after lift prevents accidental second strokes; adding a **≥ 12 px stroke-length guard (proposed)** blocks tremor dots that pass `points.length >= 3`.
  - **Rejected:** Hold-eye-closed while drawing (cannot see what you draw); dwell-to-start freehand (Midas touch fills canvas with ink).
  - **Risk:** Remembering to wink to lift the pen takes 1–2 trials; mitigated by prominent cursor tag `Đang vẽ — nháy mắt để nhấc bút`.

- **Q5 — Cursor lock (clutch):**
  - **Choice:** **Long both-eye closure (`600–1400 ms`, proposed)** toggles lock, capturing lock position at **closure onset (`onsetMs - 100 ms`)**, unlocking via existing `stepClutch` (`250 ms` still head within `3°` swing → relative offset tracking without cursor jump).
  - **Why:** Triple blink (3 closures in 2000 ms) is tiring and mimics burst blinks; `600 ms` clears normal ~100–400 ms blinks by ≥ 200 ms, while `> 1400 ms` lets users close eyes to rest without toggling lock. Onset latching prevents drift while eyes are shut.
  - **Rejected:** Triple blink (high eye fatigue); `< 400 ms` long-close floor (collides with slow/tired blinks).
  - **Risk:** Users with drooping eyelids or severe blink fatigue may cross `600 ms` unintentionally; make `longClose` individually tested in `eyeCheck` (2 × 1 s closures) and reversible in 1 closure.

- **Q6 — Tremor (all new numbers *proposed* pending owner `T-head` trace):**
  - **Choice:** Target size `≥ 96 × 70 px` (top) and `102 × 72 px` (bottom) (`~3.1° × 2.2°`, above `Min_Target_Px = 70 px`); **`10 px` (~0.32°) hover-exit hysteresis** on targets; keep `MAGNET_PX = 24 px` on controls/point A only (0 on canvas); **`850 ms` dwell** (`200 ms` grace + `650 ms` ring) when enabled; `LATCH_LEAD_MS = 100 ms`; `winkMinMs = 120 ms`, `refractoryMs = 600 ms`, `Long_Close = 600–1400 ms`; keep One Euro (`0.5 Hz / 0.05`) + adaptive settle (`2°/s in, 5°/s out, 150 ms`).
  - **Why:** Large targets reduce Fitts's Index of Difficulty under tremor (MacKenzie, 1992); 10 px exit hysteresis prevents edge-flicker resets on dwell and hover; 100 ms onset lead precedes eyelid/cheek twitch across ~3 camera frames at 30 fps.
  - **Rejected:** `48 px` small targets (fail under ~1° tremor = ~31 px); zero-hysteresis `contains()` hit-testing (tremor resets dwell near edges).
  - **Risk:** `T-head` has not been recorded yet; if owner jitter exceeds `0.5°` peak-to-peak, `SETTLE_RADIUS_MIN_DEG (0.2°)` and `10 px` hysteresis must be raised after replay.

- **Q7 — Left vs right eye and other face signals:**
  - **Choice:** Symmetric **either verified eye = PLACE**, **both eyes `600–1400 ms` = CLUTCH**. Assign **zero roles** to left-vs-right split, brow raise, or mouth gestures.
  - **Why:** Users often wink only one side (`eyeCheck.ts` explicitly handles unilateral winks and channel swaps), and asymmetric fatigue degrades the weaker eye. Brow raise triggers during concentration/upward pitch; mouth gestures collide with Vietnamese speech, bob the head (~30 px/°), and tire the jaw. Glasses/glare compress blink span, mitigated by `normaliseEyes` (`span > 0.15` guard).
  - **Rejected:** Right-wink = Cancel/Close, Left-wink = Select (excludes unilateral winkers; false positive risks losing work); `browInnerUp` menu toggle (high false-trigger rate).
  - **Risk:** A user who can only blink both eyes symmetrically loses single-eye wink PLACE and must use the dwell fallback.

- **Q8 — Errors and rest:**
  - **Choice:** Wrong colour/width → 1 wink on correct swatch; wrong Preview A → 1 wink on `Cancel/Move`; wrong shape → 1 wink on `Undo` (recoverable via 1 wink on `Redo`); false lock → visibly tagged `LOCKED`, zero ink added, repeat `long-close` to unlock. Rest hands-free via `Work_Zone` turn-out (`1 s`) + steady return (`1 s`), and fix manual `Pause` so `long-close` resumes into `Reanchor`.
  - **Why:** Today manual `Pause` sets `availability = 'Rest'`, causing `commandTable` to ignore all `PLACE` inputs and stranding a hands-free user without a mouse.
  - **Rejected:** Binding `Undo` or `Stop` to an eye gesture anywhere (one twitch deletes work or kills camera).
  - **Risk:** Users unaware of `Work_Zone` rest may click `Pause` and forget `long-close` resumes it; display `"Nhắm giữ 1 giây hoặc nhìn lại màn hình để tiếp tục"` in the `REST` tag.

- **Q9 — Build order before `2026-12-05 05:00` (~15 h total) & Cut list:**
  1. **4 preset widths `[3, 8, 16, 32]` + `Rect`/`Free` tool actions (`1.5 h`)** (`draw/model/state.ts`, `commandTable.ts`, `session.ts`).
  2. **Move `Lock`, `Redo`, `Circle`, `Rect`, `Free`, `Cancel` into `layout.targets` (`2.5 h`)** (fixes `toolbar.ts` vs `layout/index.ts` split so wink hits every control).
  3. **Bottom docked 8-colour + 4-width strip + `10 px` hover hysteresis (`3.0 h`)** (`layout/index.ts`, `screens.ts`).
  4. **Replace `triple-blink` with `long-close` (`600–1400 ms`, onset-latched) + `eyeCheck` update + `Pause` resume via `long-close` (`3.5 h`)** (`eyes.ts`, `eyeCheck.ts`, `session.ts`, `commandTable.ts`).
  5. **Control-only dwell fallback (`850 ms`, Stop excluded, auto-on when `!winkLeft && !winkRight`) (`2.5 h`)**.
  6. **Freehand `≥ 12 px` stroke guard + `T-head` replay tuning (`2.0 h`)**.
  - **Cut list:** Two-ring/radial pie menu, `overlayTarget()` Menu rendering, brow/mouth triggers, left-vs-right eye split, hands-free History panel scrubbing, action-based numeric sizing, eraser/fill/move-shape.

## Evidence

- **Confirmed from code:**
  - Wink = onset-latched PLACE, Stop excluded from wink, triple blink = lock: `apps/web/src/app.ts:262–323`.
  - Eye params (`winkMinMs 120`, `winkMaxMs 800`, `blinkMinMs 40`, `blinkMaxMs 500`, `tripleCount 3`, `tripleWindowMs 2000`, `refractoryMs 600`, `maxYawDeg/Pitch 25`, `maxHeadSpeedDps 40`, `maxSmile 0.6`, `maxJawOpen 0.35`): `packages/vj-vision/src/eyes.ts:59–75`.
  - `eyeCheck` measures open/closed bounds, unilateral winks, `swap`, and `usable = span > 0.15`: `apps/web/src/calibration/eyeCheck.ts:59–78`.
  - `EXTRA` (`lock`, `menu`, `redo`, `history`) are DOM-only buttons outside `layout.targets`, unreachable by `hitTest` / wink: `apps/web/src/ui/toolbar.ts:9–46`, `apps/web/src/ui/screens.ts:450–473`, `apps/web/src/layout/index.ts:19,76–81`.
  - Manual `pause` sets `availability = 'Rest'` and `commandTable` returns `NONE('not-tracking')` on `Rest`, stranding hands-free resume; `faceRest` preserves `Held` and two-point `A`: `apps/web/src/core/session.ts:144–171`, `apps/web/src/core/commandTable.ts:135,171`.
  - `stepClutch` re-anchors after `250 ms` still head (`3°` swing) via relative offset; `Rest` auto-resumes after `1000 ms` steady gaze: `packages/vj-vision/src/clutch.ts:109–138,177–231`, `packages/vj-dsp/src/constants.ts:109–113`.
  - Head projection at `1366 × 768` (`YAW_RANGE_DEG 22`, `PITCH_UP_DEG 10`, `PITCH_DOWN_DEG 14`) = `31.05 px/°` yaw, `32.0 px/°` pitch; `MIN_TARGET_PX = 70`, `MAGNET_PX = 24`: `packages/vj-vision/src/head.ts:21–26`, `packages/vj-dsp/src/constants.ts:89–98,196`.
  - `Free` trims points after `onsetMs`, ignores off-canvas moves, requires `points.length >= 3`: `apps/web/src/core/session.ts:498–527`, `apps/web/src/draw/model/operations.ts:30–39`.
  - 8 preset colours, 2 widths `[3, 8]`, `Menu` overlay cells exist unrendered: `apps/web/src/draw/model/state.ts:14,26`, `apps/web/src/core/commandTable.ts:55–62`.
- **Literature:**
  - Jacob (1990): Midas Touch problem in dwell/gaze selection without mode/target separation.
  - Callahan, Hopkins, Weiser & Shneiderman (1988): single-ring 8-sector pie menus beat linear menus via radial angle memory (does not hold for 2-ring radial stops).
  - Betke, Gips & Fleming (2002): *Camera Mouse* — head/feature tracking requires large targets and dwell-vs-rest trade-off tuning under tremor/fatigue.
  - Hornof & Cavender (2005): *EyeDraw* — separating move/aim from active drawing and placing large docked controls outside the canvas prevents stray ink.
  - Bilmes et al. (2005–2011) & Harada et al. (2009): *Vocal Joystick* — sustained vocalization causes fatigue; non-vocal action parity reduces throat strain.
  - Casiez, Roussel & Vogel (2012): 1€ filter speed-adaptive jitter/lag trade-off (`head.ts:35`).
  - MacKenzie (1992): Fitts's Law target width `W` and amplitude `A` determine speed and error rate.
- **Inference:** All proposed thresholds (`850 ms` dwell, `10 px` hysteresis, `600–1400 ms` long-close, `≥ 12 px` freehand guard) and bottom-dock comfort are inferred until owner `T-head` and comfort tests are recorded.

## Disagreements to watch

- **Pie proponents (Proposal v4 / Tool-design seat):** Will argue a cursor-centred pie cuts head travel (~5° vs ~10–16° to docks) and preserves `82 px` of canvas height. Counter: toolbar-triggered opening breaks cursor-centring (`y = 45` clamping), 2 rings reintroduce 2D stopping errors under tremor, and a hidden menu hurts first-2-minute learnability and costs ~4.5 h before the 05/12 deadline.
- **Always-on Dwell proponents:** Will argue 900 ms dwell everywhere removes eye checks. Counter: always-on dwell causes Midas-touch clicks when new users pause on toolbar buttons to read hints.
- **Voice-first / Cut-scope seat:** May propose leaving `Rect`, `Freehand`, or colour switching voice-only to save hours. Counter: directly violates the owner's 2026-12-01 priority that everything doable by cursor must work without voice.
