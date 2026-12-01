# Debate v5: hands-free tool access by action (head + face), voice optional

You are one independent seat in a debate. Read-only: do not edit any file, do not run builds or installs. Do not read
~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, any .env file, and do not print environment
variables. Write your answer to stdout only. Time limit: about 10 minutes.

## Owner principle (2026-12-01, highest priority)
"Làm sao mà dễ dàng cho người dùng nhất và dùng được nhiều tính năng nhất mà không qua khó khăn. Giọng nói có nhưng nó
không được là phương án duy nhất; dùng con trỏ thì làm bằng hành động."
Translation: make it as easy as possible and reach as many features as possible without hardship. Voice exists but must
NOT be the only way; anything done with the cursor must be doable by action (head pointing + face gestures).
The owner also noted that the head always has some tremor, so targets must be large and forgiving.

## Product and user
Ghostbrush / Vocal Joystick Web (`.kiro/steering/product.md`): a static web app for people who cannot use their hands.
Pointing = head (MediaPipe face landmarker, absolute mapping, One Euro + adaptive settle). Commands = Vietnamese speech
through a local Vosk grammar (Words mode). Deadline 2026-12-05 05:00 Vietnam time (about 3.5 days, one developer +
agents). Stage minimum 1366 × 768 px.

## Starting proposal under debate
`docs/spec-debate/proposal-v4-palette-eyes.md` (read it in full). Summary: pie palette opened at the cursor (8 colours
inner ring, 4 widths outer ring, dead-zone centre closes), select by wink (either eye) or 900 ms dwell inside the pie
only, long both-eye closure (600–1500 ms) toggles the cursor lock instead of triple blink, 4 brush widths. Attack it;
you may replace it.

## Facts (verified by the coordinator, 2026-12-01)
- One-eye wink already acts as PLACE ("chốt"), latched at wink onset: `apps/web/src/app.ts:262–319`.
- Triple blink (3 both-eye closures in 2000 ms) toggles the lock: `packages/vj-vision/src/eyes.ts:59`
  (`DEFAULT_EYE_PARAMS`). Eye gestures are suppressed when |yaw| or |pitch| > 25°, head speed > 40°/s, smile > 0.6 or
  jawOpen > 0.35.
- An eye check in calibration records which eye(s) the user can wink, triple ability and a left/right channel swap:
  `apps/web/src/calibration/eyeCheck.ts:63–78`. Gestures the user cannot make are ignored.
- The landmarker returns all MediaPipe blendshapes (`apps/web/src/camera/sample.ts:47`); only eyes and mouth
  (jawOpen, mouthStretch, mouthPucker) are extracted today. Brow raise etc. would be a small addition.
- Menu overlay state and cell actions exist (tool Move/Line/Circle, colour, width, export, recentre, close) in
  `core/commandTable.ts:55` and `core/session.ts:257–298`, but **no code lays out or paints Menu cells**
  (`overlayTarget()` has no caller). Hands-free, the Menu is unusable today.
- Toolbar targets exist (Line, Undo, Export, Pause, Recentre; native Lock, Menu, Redo, History): `ui/toolbar.ts`,
  `layout/index.ts`. `Min_Target_Px` = 70 (`packages/vj-dsp/src/constants.ts:196`).
- Draw model: 8 preset colours, 2 widths `[3, 8]` (`draw/model/state.ts:14,26`; R9.9 "no free entry").
  Tools: Move, Line, Circle, Rect (spoken), freehand ("vẽ tự do" … "xong").
- Voice-only today: shape sizes ("hình vuông bốn phân"), freehand start/stop, colour/width by name, undo/redo,
  hold/release, rest/resume, fine mode. Of these, hold/release has a gesture (triple blink) and PLACE has a wink.
- Seat 5 of debate v4 estimated ~30 px of cursor per 1° of head rotation (not measured). The owner has not yet
  recorded a head-tremor trace (`docs/build/OWNER-TEST-V3.md` §1).
- Prior decisions and summaries: `docs/spec-debate/v4/TOM-TAT.md`, `docs/spec-debate/v4/out-seat5.md`.
  Requirements: `.kiro/specs/vocal-joystick/requirements.md` (R7–R9, R13, R22–R24).

## Questions (answer every one; give a ranked recommendation, not a survey)
1. **Confirm / select by action:** which gesture is the primary "click" (wink, dwell, long closure, brow raise, mouth
   open–close, other)? What is the fallback for a user who cannot wink? Where is dwell allowed and where not
   (Midas touch)?
2. **Tool access layout:** pie menu at the cursor, a permanent docked palette (always-visible large swatches and tool
   buttons on a screen edge), a grid popup, or a mix? Count head travel, steps per colour change and target size at
   1366 × 768.
3. **Feature coverage by action:** list every feature (colour, width, tools Line/Circle/Rect/freehand, undo, redo,
   lock, export, pause/rest and resume, recentre, cancel) and give its action path. Which voice-only features
   (spoken sizes) may stay voice-only, and what is their action alternative (e.g. two-point drawing)?
4. **Freehand without voice:** pen down / pen up / cancel by action. Wink to start and wink to stop? What prevents
   stray ink while the user aims?
5. **Cursor lock (clutch):** which gesture, what is locked at which moment, and how the head re-anchors after unlock.
6. **Tremor:** target sizes, hysteresis, snapping/magnetism, dwell time, latch timing. Concrete numbers, marked as
   proposed until the owner's trace exists.
7. **Left vs right eye and other face signals:** assign roles or not? Brow raise? Mouth? Give risks (speech,
   expression, users who can wink only one side, glasses, fatigue).
8. **Errors and rest:** how a user recovers from a false selection or false lock without voice, and how they pause and
   resume hands-free without voice.
9. **Build order before 2026-12-05 05:00:** at most 6 items with hours each, and an explicit cut list.

## Output format (≤ 150 lines, Markdown)
- `## Recommendation`: one short paragraph, the interaction you propose.
- `## Answers`: Q1–Q9, each with the choice, why, rejected alternatives in one line, risk.
- `## Evidence`: mark each claim confirmed-from-code (file:line), literature (author, year; only papers you are sure
  of), or inference.
- `## Disagreements to watch`: what another seat might argue against you.
No praise, no filler.
