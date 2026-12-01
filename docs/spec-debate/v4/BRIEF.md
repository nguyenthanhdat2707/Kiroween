# Debate v4 — hands-free drawing toolkit (colour, brush, width, drawing, editing)

You are one independent seat in a debate. Read-only: do not edit any file, do not run builds or installs. Do not read
~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, any .env file, and do not print environment
variables. Write your answer to stdout only.

## Product and user
Ghostbrush / Vocal Joystick Web (`.kiro/steering/product.md`): a static web app for people who cannot use their hands.
Pointing = head (MediaPipe face landmarker, absolute mapping ±22° yaw, One Euro + adaptive settle). Commands = Vietnamese
speech through a local Vosk grammar (Words mode), parsed by rules (`apps/web/src/model/voiceIntent.ts`). Optional
signals already available from the camera: blendshapes incl. `eyeBlinkLeft/Right`, `jawOpen`, `mouthPucker`, ... (not used
for blinks yet). Deadline: 2026-12-05 05:00 Vietnam time (about 3.5 days of work left, one developer + agents).

## What works today (owner confirmed on a real browser: squares are drawn)
- Spoken shapes centred at the latched cursor: "hình vuông bốn phân", "hình tròn bán kính hai phân",
  "hình chữ nhật rộng bốn phân cao hai phân", "đường thẳng năm phân" (1 cm = 37.8 CSS px).
- Two-point shapes: "hình tròn" / "hình vuông" → move head → "chốt" or "xong".
- Colours by voice: "màu đỏ/cam/vàng/xanh lá/xanh dương/tím/đen/hồng" (8 presets, `draw/model/state.ts`).
- Width: two presets only, "nét to" (8 px) / "nét nhỏ" (3 px).
- Freehand brush (new, untested by the owner): "vẽ tự do" pen down → head draws → "xong" pen up; "hủy" drops it.
- Undo/redo by voice ("hoàn tác", "làm lại"); one undo per shape or stroke.
- Guide card (Vietnamese) with steps, what was heard and the outcome; cursor rings (`ui/wordsCard.ts`, `ui/overlay.ts`).
- Toolbar buttons exist (Line, Undo, Export, Pause, Recentre, Lock, Menu, Redo, History) but the Day-2 Menu/overlay
  (colour/width/tool cells, `core/commandTable.ts`, `ui/overlay.ts`) is NOT wired in the app (`app.ts` passes no
  `onAction`). Activating a toolbar control hands-free = point + say "chốt".
- Measured: Vosk final result waits 0.9–2.8 s of silence; a fast path acts on complete partial results after
  150–350 ms of quiet. Grammar decoding maps chatter onto command words, so the parser requires full phrases.
- Design notes and earlier decisions: `docs/spec-debate/TOM-TAT-DEBATE-V3.md` (Vietnamese summary) and
  `docs/spec-debate/INTERACTION-V3-DEBATE.md`.

## Questions (answer every one; give a ranked recommendation, not a survey)
1. **Colour:** voice names only, an on-screen palette (point + confirm), both, eyedropper from existing ink? How many
   colours? How does the user see the current colour?
2. **Brush types:** which are worth it (pen, marker/thick, highlighter, eraser, fill bucket, spray)? How are they chosen?
3. **Width:** 2 presets, 3–4 presets, or spoken numbers ("nét năm")? Live preview of the width at the cursor?
4. **Freehand with the head:** smoothing (beyond the pointer filter), pen down/up signal (voice, blink, mouth, dwell),
   pausing mid-stroke, shape auto-correction (straighten lines, close circles)? What makes a stroke feel controlled?
5. **Editing:** eraser vs undo granularity vs "delete the shape under the cursor" vs move/resize existing shapes.
6. **Minimal memory load:** voice-only, on-screen-only, or "say it or point at it" (every voice command also has a big
   on-screen target)? How many words must a new user learn to draw a simple card?
7. **Blink / mouth:** should any of these signals be used (pen up/down, confirm), given involuntary blinks (10–20/min),
   glasses, fatigue, and the voice already available? Concrete thresholds if yes.
8. **Order of work for the deadline:** a ranked list of at most 6 items with a rough effort (hours) each, and what to cut.

## Output format (≤ 150 lines, Markdown)
- `## Recommendation` — one short paragraph: the overall interaction you propose.
- `## Answers` — Q1–Q8, each with the choice, why, rejected alternatives in one line, risk.
- `## Evidence` — mark each claim: confirmed-from-code (file:line), literature (author, year), or inference.
- `## Disagreements to watch` — what another seat might argue against you.
No praise, no filler.
