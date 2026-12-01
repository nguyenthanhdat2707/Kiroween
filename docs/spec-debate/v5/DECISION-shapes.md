# Decision: preset shape library and "Bút chì" (owner, 2026-12-01)

Owner request: explain chốt/giữ; a pencil that follows the head; a set of ready-made shapes (fruit, ellipse, curves,
triangle…) that appear when named and can be picked hands-free. Owner then said "dùng codex đi": implement with Codex.
Open owner questions answered with defaults (changeable): both "trái tim" and fruit shapes; rename Tự do → Bút chì;
no debate. Principle unchanged (DECISION.md): voice optional, everything by head + wink/dwell, large targets.

## Shapes
14 stamps + 1 curve. Stamps: tam giác (triangle), elip (ellipse), ngôi sao (star, 5 points), trái tim (heart),
hình thoi (diamond), lục giác (hexagon), mũi tên (arrow, pointing right), mặt trăng (crescent), đám mây (cloud),
bí ngô (pumpkin with stem), con ma (ghost with two eyes), quả táo (apple with stem and leaf), quả cam (orange with leaf).
Curve: đường cong (quadratic, 3 points).

## Drawing a stamp (same gesture as the circle)
Arm the stamp → click at the CENTRE (A) → move the head: live preview → click again (B) to commit.
- Ellipse: rx = |B.x − A.x|, ry = |B.y − A.y| (free aspect; each ≥ SHAPE_MIN_PX / 2).
- Every other stamp keeps its own aspect ratio: size = max(|dx|, |dy|) as the half-height of its box.
- Below SHAPE_MIN_PX from A nothing commits (as today). Colour and width = the current ink; stroke width does not
  scale with the shape. One Operation = one undo step; PNG export renders the same.

## Curve
Arm → click start (A) → click end (B) → move the head to bend (live quadratic preview through the cursor as the
control point) → click to commit. Hủy drops it at any step.

## Picking a shape hands-free
- New top-row head target **"Hình mẫu"** (after Bút chì). Clicking it opens the **Shapes panel** over the canvas:
  a grid of large cells (each ≥ 130 × 100 px at 1366 × 768, every shape drawn as a thumbnail with its Vietnamese name)
  plus a **"Đóng"** cell. Clicking a cell arms that shape and closes the panel. While the panel is open only its cells,
  the panel's Đóng and Stop exist for pointing; the top/bottom rows are inert; "hủy"/Hủy closes it.
  Wink, dwell (same rules as the rows) and mouse all work. The guide line explains the panel.
- The selected shape stays visible: the "Hình mẫu" face shows the armed shape's name while armed.

## Voice (Words mode)
"hình mẫu" opens the panel. Each shape by name, with or without "hình": "tam giác", "hình tam giác", "elip",
"hình elip", "bầu dục", "ngôi sao", "trái tim", "hình thoi", "lục giác", "mũi tên", "mặt trăng", "đám mây",
"bí ngô", "quả bí ngô", "con ma", "quả táo", "quả cam", "đường cong". Without a size → armed with A at the latched
cursor (like "hình tròn"). With a size → drawn at once centred at the cursor: "<shape> <số> phân" = box height
(ellipse: "elip rộng … cao …" optional; a single size = circle-like ellipse). Keep the anti-chatter rule: full phrases.

## Pencil
Rename the "Tự do" face to **"Bút chì"** (hint “bút chì”); voice "bút chì" starts the pencil like "vẽ tự do". Behaviour
unchanged (wink pen down / wink pen up, off-canvas lift).
