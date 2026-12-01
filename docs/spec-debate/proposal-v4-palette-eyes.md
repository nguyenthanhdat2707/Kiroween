# Proposal: pie palette for colour and brush, wink to select, long closure to lock

Status: SUPERSEDED by debate v5 (`docs/spec-debate/v5/out-seat5.md`, 2026-12-01): pie and long closure rejected, two docked rows chosen. Kept for history.
Owner direction: an on-screen colour and brush picker usable by head + eyes, large targets for head tremor,
a clear lock gesture, and better use of left/right eye signals.
Decision needed from the owner: accept / change / defer each part (A–E) below; then `vj-spec` edits
requirements, design and tasks. This reverses one v4 verdict (seat 5 cut the on-screen palette from the 05/12 build),
so the cost is stated explicitly in §6.

## 1. Problem

1. There is no way to change colour or brush without voice. If Vosk is not loaded or mishears, colour is stuck.
2. Only two brush widths exist (3 px, 8 px), fixed by R9.9 "two preset widths … no free entry".
3. Triple blink toggles the cursor lock. It is slow (three closures inside 2000 ms), tiring, and close to natural
   blink bursts. The owner's first idea was to also use it for selection, which would multiply that cost.
4. Head tremor plus landmark jitter makes small targets hard to hit. Seat 5 estimated ~30 px per 1° of head
   rotation (not measured on the owner).

## 2. Evidence (repository, 2026-12-01)

| Claim | Status | Evidence |
| --- | --- | --- |
| Eight preset colours exist in the draw model | Confirmed | `apps/web/src/draw/model/state.ts:14` |
| Two widths only, `[3, 8]` | Confirmed | `apps/web/src/draw/model/state.ts:26`; R9.9 |
| Menu overlay state and cell actions exist (tool, colour, width, export, recentre, close) | Confirmed | `core/commandTable.ts:55` (`OverlayCell`), `core/session.ts:257` (`openMenu`), `core/session.ts:269` (`activateCell`) |
| Menu cells are never laid out or painted, so opening Menu shows nothing to point at | Inferred (high) | `overlayTarget()` has no caller outside `core/commandTable.ts`; `ui/overlay.ts` and `layout/index.ts` contain no Menu cell geometry. Owner can confirm: press the Menu button, nothing appears. |
| Glossary says the Menu has "four colours, two widths" | Confirmed, stale | `requirements.md:38` vs eight colours in R9.9 |
| One-eye wink already acts as PLACE, latched at wink onset | Confirmed | `app.ts:262–319`, `packages/vj-vision/src/eyes.ts` |
| Triple blink = lock toggle; window 2000 ms; blink 40–500 ms | Confirmed | `eyes.ts:59` (`DEFAULT_EYE_PARAMS`) |
| Eye gestures are suppressed when yaw/pitch > 25°, head speed > 40°/s, smile > 0.6, jawOpen > 0.35 | Confirmed | `eyes.ts:59` |
| Eye check records per-user wink sides, triple ability and left/right swap | Confirmed | `calibration/eyeCheck.ts:63–78` |
| `Min_Target_Px` = 70 | Confirmed | `packages/vj-dsp/src/constants.ts:196` |
| `scripts/fetch-vosk.sh` affects speech only; face/eye tracking uses vendored MediaPipe | Confirmed | `apps/web/public/vendor/mediapipe/`, `OWNER-TEST-V3.md` §0 |

## 3. Proposal

### A. Pie palette (replaces the unrendered grid Menu for colour and width)

- Opened by: the toolbar **Menu** button (PLACE on it by wink or voice "chốt"), voice "menu"/"bảng màu"
  (if the grammar accepts it, see §7), or mouse/keyboard (R8.5 unchanged).
- Centred at the cursor and clamped to the stage so the whole pie is visible.
- Geometry (CSS px, proposed, tuned by T-head data):
  - Dead zone: radius 0–50. Pointing here selects nothing. A wink here closes the pie.
  - Inner ring: radius 50–170, **8 colour sectors** of 45°. Mid-ring arc ≈ 2π·110/8 ≈ 86 px, above `Min_Target_Px` (70).
  - Outer ring: radius 170–280, **4 width sectors** of 90°, each showing a stroke sample at true width.
  - Total diameter 560 px, which fits the 768 px stage height.
- Hit test is by **angle and ring only**. Small radial and angular jitter inside a sector does not change the
  selection. A sector keeps the hover until the cursor is more than 8° (proposed) past its edge (hysteresis).
- The pie stays open after a colour or width (R8.3 already says so). It closes after a wink in the dead zone,
  "hủy", the Menu button, or after `Pie_Idle_Ms` (proposed 8000 ms) without a selection.
- In Preview (R9.6) the pie keeps point A and freezes the preview, same as the current Menu rule.
- The cursor tip already shows the current colour and width (v4 item 5). The pie also outlines the current cells.
- Out of scope for the pie: Tool, Export PNG, Recentre and History cells. These remain reachable by voice and
  toolbar. The `OverlayCell` variants stay, but only colour/width/close are placed in the pie.

### B. Selection inside the pie: wink, or dwell

- **Wink (either eye) = select** the hovered sector. It is the existing PLACE path, latched at wink onset, so head
  motion during the wink does not move the selection.
- **Dwell = select**, but only while the pie is open: the cursor stays in one sector for `Pie_Dwell_Ms`
  (proposed 900 ms), with a progress arc on the sector. Dwell restarts when the sector changes. Dwell never acts
  outside the pie, because there the risk of activating things by just looking (Midas touch) is high.
  Dwell is for users who cannot wink, and it is on by default (toggle in the tuning panel).
- Triple blink is **not** used for selection.

### C. Lock gesture: long both-eye closure replaces triple blink

- New gesture `long-close`: both eyes closed for `Long_Close_Min_Ms`–`Long_Close_Max_Ms` (proposed 600–1500 ms).
  It toggles the lock (same action as "giữ"/"thả", F9 and the Lock button).
- Natural blinks are mostly under ~400 ms (general literature, not measured on the owner), so the gap from
  600 ms is the guard. Closures over 1500 ms (resting the eyes) do nothing.
- The lock position is the cursor at **closure onset**, not at release, because the head can drift with eyes closed.
- The same suppressions as winks apply (yaw/pitch/speed/smile/jaw). A refractory period follows.
- Eye check: the `triple` step is replaced by a "close both eyes for one second, twice" step, which sets `longClose`
  in `EyeProfile`. Profile schema bump (R21 style migration: old profiles get `longClose = false` until rechecked).
- Triple-blink detection is removed from the gesture set. It stays unused in history.

### D. Brush widths: four presets

- R9.9 changes from two widths to **four**: `[3, 8, 16, 32]` px. Text names: Mảnh / Vừa / Đậm / Rất đậm
  (English: Thin / Medium / Bold / Extra bold). Still no free entry.
- `isPresetWidth` and the cursor tip follow automatically. Existing saved operations with 3 or 8 px stay valid.

### E. Left/right eye roles (rejected variant, recorded)

Considered: right wink = "close/back" inside the pie, left wink = select. **Rejected for now.** Many users can wink
only one side (the eye check already handles this), a side-specific role excludes them, and it conflicts with
"either eye = select". Destructive actions (undo, delete) are never bound to eye gestures: a false positive
would cost a stroke. Eyebrow raise (`browInnerUp`) is the only other face signal worth testing later. Gaze
direction from a webcam is too coarse. Mouth and smile conflict with speech and expression.

## 4. Spec deltas (for `vj-spec`)

- Glossary `Menu`: "pie palette: dead zone, eight colour sectors, four width sectors". Fix the stale
  "four colours, two widths". New terms: `Pie_Dwell_Ms`, `Pie_Idle_Ms`, `Long_Close_Min_Ms`, `Long_Close_Max_Ms`.
- R7.3: a pie sector counts as a target if its mid-ring arc length and ring depth are each ≥ `Min_Target_Px`.
- R8.2/R8.3: Menu opens as the pie at the cursor. The colour/width selection rule is unchanged. Add the dead-zone
  close and the idle close.
- R9.9: four preset widths with names.
- New requirement (R25, eye gestures): wink = PLACE (either verified side), long closure = CLUTCH toggle with
  onset latch, suppression conditions, eye-check profile fields, dwell only inside the pie.
  This also records the v4 eye behaviour, which is in code but not yet in requirements.
- Constants: add the four new constants plus pie radii to `packages/vj-dsp/src/constants.ts`, each with a
  manifest tuning step.

## 5. Tests (test builder, not implementer)

- Property: angle/radius → cell is total and stable. Every point maps to exactly one of {dead, colour i, width j,
  outside}. With hysteresis, a point within 8° of the hovered sector's edge keeps that sector.
- Property: the clamped pie is fully inside any stage ≥ 1366 × 768 for any cursor position.
- Unit: dwell fires once after `Pie_Dwell_Ms` in one sector, resets on change, never fires with the pie closed.
- Unit: `long-close` fires for 600–1500 ms closures, not for 400 ms blinks or 2000 ms rests, and latches onset position.
- Unit: four widths in the draw model, and old 3/8 px operations replay unchanged.
- Playwright smoke: Menu button → pie painted → keyboard/mouse select colour and width → next stroke uses them.
- Owner test (added to `OWNER-TEST-V3.md`): change colour and width 5 times with head + wink, then 5 times with
  dwell, counting wrong selections. Toggle the lock 10 times with long closure. Read aloud for 60 s with eyes
  natural: 0 lock toggles expected.

## 6. Cost and order (estimate, not measured)

| # | Item | Code | Test |
| --- | --- | --- | --- |
| 1 | D: four widths + names | 0.5 h | 0.5 h |
| 2 | A: pie layout, hit test, paint, open/close | 3 h | 1.5 h |
| 3 | B: wink select (already PLACE) + dwell in pie | 1.5 h | 1 h |
| 4 | C: long closure gesture + eye check step + profile migration | 2.5 h | 1.5 h |

About 7.5 h code and 4.5 h tests. If time runs out, cut in reverse order: keep triple blink for lock (C) before
dropping the pie (A). Voice-independent colour change is the bigger gap.

## 7. Open questions for the owner

1. Run a short debate on this proposal (two seats: HCI/accessibility red team + cost), or accept directly?
2. Add spoken words for widths ("cọ mảnh", "cọ đậm" …) and for opening the pie ("bảng màu")? This needs a grammar
   change in R22 and a Vosk retest.
3. Is a 900 ms dwell acceptable, or do you prefer wink-only selection in the pie?
4. Should triple blink be removed outright (C as written), or kept as a hidden fallback for one release?
