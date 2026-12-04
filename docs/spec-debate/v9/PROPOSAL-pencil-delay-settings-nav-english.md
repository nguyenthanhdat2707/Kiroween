# v9 — Pencil pen-down delay, settings head navigation, voice-teach guidance, English UI

Source: owner report after using the app (2026-12-02). Per `docs/INTERACTION-FROZEN.md` this is an owner-reported
failure, so the rows below may change. Only the items listed here change; nothing else.

## A. Pen-down delay (Bút chì / Pencil, and the eraser pen)
Problem: the eye click (or the voice word) that places the pen also starts drawing at once, so the user has no time to
position the pen.
1. Arming Pencil, then a click on the canvas (right-eye hold OR dwell OR voice "chốt"/"bút chì"/"pencil") does NOT start
   the stroke immediately. It starts a **pen-down countdown of PEN_DOWN_DELAY_MS = 1000 ms** (one named constant, owner tunes it).
2. A **progress bar beside the cursor** fills during the countdown (reuse the existing click-bar style, different colour,
   label "Pen down…"). The cursor keeps following the head during the countdown; the stroke starts at the cursor position
   when the bar is full (not at the click position).
3. Voice path: the same countdown applies after a recognised voice command that would put the pen down
   (`freehand` intent and `place` while Pencil/Erase-pen is armed). No voice command acts "instantly" for pen-down.
4. Cancel: Back (left eye), "cancel", or leaving the canvas during the countdown cancels it; nothing is drawn.
5. Pen UP (finish a stroke) stays immediate.
6. Logic belongs in `core/session.ts` (state + transition, testable, driven by the existing clock), rendering in
   `ui/overlay.ts`. No wall-clock timers in the UI.

## B. Settings window head navigation (replaces the scroll-by-nod)
1. While the settings window is open the cursor does not point; the head moves a **focus ring** between items:
   - turn head right/left → focus moves to the next/previous item in that direction;
   - nod down/up → focus moves to the next/previous row;
   - if the head stays past the dead zone for **HEAD_REPEAT_MS = 900 ms**, focus steps again (repeat), as with
     held scrolling. The focused item is scrolled into view.
2. Select the focused item with the existing click gestures: right-eye hold (bar), dwell turned on by the eye check,
   or voice "select" / "ok" / "chốt" (and the item's own name still works). Both eyes double-close still closes it.
3. Keep voice item names and "scroll up/down" working. Keep keyboard arrows/Escape.
4. Show a one-line hint at the top of the window: "Turn your head to move · hold the right eye or say “select” to choose".

## C. Voice teaching ("Teach voice") and speaker threshold: discoverability
1. The settings window shows, next to **Teach voice** and **Voice match threshold**, the exact words to say and the
   gesture to use (e.g. “say: teach voice”, “say: threshold”, “say: higher / lower”).
2. Opening Teach voice shows a first-run **guide popup**: what it does, which 9 phrases will be asked (list them), how
   to start ("say “start teaching”" or focus **Start** and hold the right eye), how many takes, how to stop ("cancel").
3. The speaker threshold gets a short popup/explanation ("lower = stricter, higher = accepts more") and can be
   changed without a mouse: focus it with head navigation, then head right/left (or voice “higher” / “lower”) steps it
   by 0.05 within the existing 0.6–1.8 range.
4. All Teach-voice buttons are reachable by head navigation (B) and selectable by wink or voice.

## D. English everywhere
1. Every user-visible string (toolbar, hints, settings, teach panel, status, feedback, errors, calibration/eye-check
   screens, guide) is English. Default voice language becomes `en`; Vietnamese voice stays selectable (`vi`).
2. Code identifiers and spec text are already English; do not rename them. `CONTROL` ids unchanged.
3. Keep the Vietnamese voice grammar/phrases (`PHRASES`) as they are; only the visible UI text changes.

## Out of scope
New gestures other than those above; DSP/audio changes; layout redesign; dependencies; network calls; e2e/unit tests
(Kiro test builder owns tests).
