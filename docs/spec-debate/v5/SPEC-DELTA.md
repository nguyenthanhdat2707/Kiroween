# Spec delta for `vj-spec`: debate v5 (owner-approved 2026-12-01)

Source of truth for the decision: `docs/spec-debate/v5/DECISION.md`. Implemented in commit `dfa9b52`
(`feat/v5-action-dock`). This file lists the requirement edits `vj-spec` should make so the spec matches the build.
Only `vj-spec` edits `.kiro/specs/` (structure.md).

## Glossary
- **Menu**: replace "cells for Move, Line, Circle, four colours, two widths, Export PNG, Recentre" with: the Day-2 Menu
  overlay is not reachable hands-free; tools, actions, colours and widths are **Dock** targets.
- New **Dock**: two rows of head-pointer targets in Voice Studio. Top: Recentre, Move, Line, Circle, Rect, Free,
  Undo/Cancel, Redo, Lock, Export PNG, Pause/Resume, then the Stop guard gap and Stop. Bottom: the eight preset colours
  and four preset widths.
- New **Hit_Area**: the pointing area of a Dock target; it extends to the stage edge on the row's outer side and by half
  the gap between neighbours. Stop's Hit_Area equals its drawn rectangle.
- New **Eye_Click**: a one-eye wink of a side the eye check confirmed, latched at the closure onset − LATCH_LEAD_MS.
- New **Long_Closure**: both eyes closed for LONG_CLOSE_MIN_MS–LONG_CLOSE_MAX_MS (600–1500 ms, proposed), latched at
  onset.
- New **Dwell**: holding the cursor on a target for DWELL_MS (1000 ms; 1500 ms on Undo, Export, Pause, Lock), or within
  DWELL_CANVAS_PX (20 px) on the canvas for DWELL_CANVAS_MS (1200 ms) while a tool is armed or a draft is open. All values
  are proposed until the owner's head trace exists.

## Requirement edits
- **R7.3**: every Dock target is at least Min_Target_Px; hovering uses the Hit_Area with a hover-exit hysteresis of
  HOVER_EXIT_PX (12 px, proposed).
- **R8.1**: a PLACE (voice "chốt", Eye_Click or Dwell) whose latched point is inside a Dock target's Hit_Area activates
  that target in every Phase (Move, Armed, Preview). A PLACE on the canvas places A/B or finishes the draft.
- **R8.2–R8.3**: the Menu overlay is not required for hands-free use; it stays mouse/keyboard only (or is removed).
- **R8.4 / new**: the Undo target reads "Hủy" and drops the draft (Armed tool, point A or open stroke) while a draft
  exists; otherwise it undoes one Operation.
- **R8.6**: Pause enters Rest with `restKind = manual` and releases a lock. A manual Rest ends only by Eye_Click or
  Dwell on the Resume target, the spoken "tiếp tục", or the Resume button; face events never end it. A face Rest ends
  when the face returns. In Rest no other command acts.
- **R8.8**: unchanged; Stop never accepts Eye_Click or Dwell.
- **R9.2**: Line, Circle, Rect and Free are each a Dock target that arms the tool.
- **R9.9**: four preset widths 3, 8, 16, 32 px named Mảnh, Vừa, Đậm, Rất đậm; spoken "nét mảnh/nhỏ", "nét vừa",
  "nét to/dày/đậm", "nét rất to/rất đậm".
- **New R25 (freehand by action)**: Free armed + PLACE on the canvas = pen down at the latched point; PLACE = pen up.
  The pen also lifts (stroke kept) when the cursor stays off the canvas for PEN_OFF_CANVAS_MS (300 ms) or when a Dock
  target other than Hủy is activated; Hủy drops the stroke.
- **New R26 (eye gestures)**: Eye_Click = PLACE; Long_Closure = CLUTCH toggle (lock at the onset point). Both are
  suppressed when |yaw| or |pitch| > 25° from neutral, head speed > 40°/s, smile > 0.6 or jawOpen > 0.35. Gestures the
  eye check did not confirm are ignored. Eye check: open, right wink ×2, left wink ×2, both eyes ~1 s ×2 (15 s);
  profile records winkLeft, winkRight, longClose, swap.
- **New R27 (dwell fallback)**: Dwell is on when the eye check confirms no wink or fails (or `?dwell=1`); off with
  `?dwell=0`. It never acts on Stop or on the canvas in Move; after firing it re-arms only when the cursor leaves the
  target (canvas: moves more than DWELL_CANVAS_PX). A progress ring shows the dwell.
- **R22 grammar**: add "tạm nghỉ" (rest), "tiếp tục" (resume) and the width phrases above.

## Tasks
Add a block "v5 hands-free dock" with sub-tasks mirroring the commit, each with Owns and paired tests:
`apps/web/e2e/unit/{dockLayout,dockSession,controlFaces}.test.ts` (new) and the updated suites
(codexV4Regression, draw, session, freehandSession, wordsCard, eyeCheck; packages/vj-vision/test/eyes.test.ts).

## Owner tests (from out-seat5.md)
T1 card with mic muted · T2 10 winks at the far-left/right top cells and the bottom row centre/end · T3 2 min natural
blinking, dwell off/on · T4 Pause/Resume paths · T5 Hủy, colour and Undo during a stroke · T6 dwell-only card ·
T7 head trace to tune the proposed numbers.
