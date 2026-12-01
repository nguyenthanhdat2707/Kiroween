# Decision: keep the cursor on the canvas while drawing + shape assist (owner, 2026-12-01, after real use)

Owner: "khi chọn cọ vẽ hay mọi cái hay bị lệch ra khỏi vùng vẽ … rất khó để vẽ; … vẽ hình vuông, khi đường thứ 3 đi
không điều khiển được và vô tình đi chệch so với đường đầu tiên thì tự biết mà chỉnh lại; không chỉ hình vuông mà mọi
cái". Implementer: Codex. Reviewer: Kiro.

## A. Canvas confinement while drawing
- While a drawing tool is armed or a draft is open (phase Armed or Preview: line, circle, rect, square, stamps, curve,
  pencil, eraser pen) and the cursor is on the canvas, the displayed and latched cursor is clamped to the canvas
  rectangle (inset 2 px). Head drift beyond the edge leaves the cursor at the edge; it never reaches the rows.
- Released when the draft ends (finish with the right eye / "chốt" / "xong", Hủy with the left eye / "hủy" / the Hủy
  button by mouse, Move tool) — then the cursor can reach the rows again.
- Confinement starts only once the cursor is inside the canvas (a tool armed from the top row: the cursor is free until
  it first enters the canvas). Dwell, hover, latch, eye clicks and stroke points all use the clamped position.
- The 300 ms off-canvas pen lift is removed (the pen can no longer leave). Lock (Held) and Rest are unchanged.
- Escape hatch: the left eye (Hủy) and voice always work; the mouse can click any button.

## B. Shape assist ("Tự chỉnh hình", band toggle, default ON, stored locally)
1. Pencil strokes, on pen-up: recognise line, circle/ellipse, rectangle/square (axis-aligned and rotated ≤ 15°),
   triangle; keep freehand when no fit is confident (normalised fit error over the stroke size below a threshold;
   closed shapes need the end within 20 % of the size from the start). Replace with the clean operation (same colour
   and width; square when |w−h| < 12 %; circle when the ellipse axes differ < 12 %). Open shapes: a nearly straight
   stroke becomes a line.
2. The first Hủy/Hoàn tác after an auto-correction restores the user's raw stroke (one step); the next one removes it.
   A note shows "Đã chỉnh thành <hình> — Hủy để giữ nét tay".
3. Two-point tools while previewing and on commit: line angle snaps to 0/45/90° within 7°; an endpoint snaps to an
   existing operation's endpoint/corner/centre within 18 px (also closes a polyline started by lines); rectangle snaps
   to a square when |w−h| < 10 %; circle/stamp centre snaps to existing centres within 18 px. The preview shows the
   snapped result.
4. Off: everything as drawn.
