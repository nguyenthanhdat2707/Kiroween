# Interaction — FROZEN (owner, 2026-12-01; left eye = back, erasers and head direction added by the owner after use)

This table is final. No agent proposes, debates or changes any row unless the OWNER, after using the app, reports that
the row does not work for them. "Better design" ideas from agents are not a reason. Tuning a number (e.g. 0.5 s) is
allowed only from the owner's real use or a recorded trace, and only that number changes.

| Action | By eye / head | By voice (optional) | By mouse/keyboard |
|---|---|---|---|
| Point | move the head | — | mouse |
| **Click ("chốt")**: press the button under the cursor, place a point, finish a shape, pen down / pen up | **hold the RIGHT eye closed until the bar beside the cursor is full (0.5 s)**; open the eye before the next click. A user whose eye check confirms only the left eye clicks with the left eye | "chốt" (finish: "xong") | click |
| **Back ("Hủy / Hoàn tác")** (owner 2026-12-01, after use) | **hold the LEFT eye closed until the bar is full (0.5 s)**: drops a draft if one is open, otherwise undoes the last shape ("Làm lại" brings it back). Not available to a left-eye-only user | "hủy" / "hoàn tác" | button |
| Click without an eye (user cannot hold one eye) | **keep the cursor still on the target (~1 s)** — dwell, turned on by the eye check | — | — |
| **Lock / unlock the cursor ("giữ")** | **close BOTH eyes; at 1.5 s (owner: 0.8 s locked by accident) it toggles while the eyes are still closed, with a short tone** (owner 2026-12-01, after use: fire-on-reopen did nothing when held too long); a bar shows the progress | "giữ" / "thả" | F9, button Giữ trỏ |
| Tools | top row: Căn giữa · Di chuyển · Đường · Tròn · Chữ nhật · Bút chì · Hình mẫu · Hoàn tác/Hủy · Làm lại · Khoá · Xuất PNG · Nghỉ/Tiếp tục · Hướng dẫn · Stop | tool names, shape names | click |
| Colour / width / erasers | bottom row: 8 colours · Mảnh / Vừa / Đậm / Rất đậm · **Tẩy hình** (click a shape to delete it) · **Tẩy nét** (eraser pen, like Bút chì) | "màu đỏ" …, "nét mảnh/vừa/đậm/rất đậm", "tẩy hình", "tẩy nét" | click |
| Eye sides | MediaPipe's "left" eye is the user's right on an unmirrored webcam: swapped by default unless the eye check measured it; a **Đổi mắt T/P** band button flips it manually (owner 2026-12-01: left and right were reversed) | — | click |
| Head direction | turning right moves the cursor right: the centring step asks the user to turn right once and sets the direction; a **Đảo chiều** setting flips it | — | click |
| Two-point shapes (line, circle, rectangle, preset shapes) | click tool → click at start/centre → move the head → click | shape name (+ size) | click |
| Pencil | Bút chì → click on the canvas = pen down → move the head = draw → click = pen up | "bút chì" / "vẽ tự do" … "xong" | — |
| **A. Canvas confinement** (owner 2026-12-01, `docs/spec-debate/v5/DECISION-assist.md`) | Armed drawing tools and open drafts acquire confinement on first canvas entry; head cursor, hover, dwell, latches and stroke points stay 2 px inside the canvas. Finishing, Hủy or Move releases it. No off-canvas pen lift. Held and Rest retain their existing behavior | "chốt" / "xong" finishes; "hủy" cancels; voice remains available | Any button remains clickable by mouse |
| **B. Tự chỉnh hình** (same owner decision) | Pencil pen-up recognizes confident lines, circles/ellipses, rectangles/squares (including rotation up to 15°) and triangles. First undo of a correction restores the raw stroke; next undo removes it. Two-point previews and commits use 7° line angle, 18 px anchor/centre and 10% square snapping | "hủy" restores a newly corrected stroke; "hoàn tác" also restores it, then removes it on the next undo | Band toggle next to Đảo chiều; default ON, stored locally; OFF keeps geometry as drawn |
| Cancel a draft | button Hủy (Hoàn tác while drawing) | "hủy" | click |
| Rest / resume | button Nghỉ → button Tiếp tục | "tạm nghỉ" / "tiếp tục" | click |
| Guide on/off | button Hướng dẫn | "bật/tắt hướng dẫn" | H |
| Stop camera and mic | **mouse only** (eye clicks never press Stop) | — | click |
| **Auto-centring** (owner 2026-12-02, after use: the cursor drifted off-centre after strokes) | After a stroke/shape is finished, once the head is still ~0.5 s with the cursor over the canvas, nothing held and no control hovered, the head's neutral is pulled so the cursor slides 60% toward the canvas centre (max 2 steps per finished stroke, only if within 40% of the canvas). Căn giữa stays for a full reset | "căn giữa" | button Căn giữa |
| **Magnet + dock zoom** (owner 2026-12-02) | A control pulls the cursor from 56 px outside its edge (full snap within 14 px); the hovered control grows to 1.3x and its neighbours grow less (visual only) | — | — |
| **Cài đặt window** (owner 2026-12-02) | **Both eyes closed firmly (250 ms–1 s) twice within 1.2 s** opens/closes a large settings window; nod head up/down (5° dead zone) to scroll; no eye click or dwell acts while it is open | "mở cài đặt" / "đóng cài đặt", "cuộn lên/xuống", item names ("lưới chấm", "đảo chiều", "độ nhạy", "đổi mắt", "dạy giọng", "hiệu chỉnh lại", …; items act only while open) | button Cài đặt |
| **Tô màu (fill)** (owner 2026-12-02, `docs/spec-debate/v8/PROPOSAL-fill-tool.md`) | bottom row next to Tẩy hình: choose **Tô màu**, then click inside a region to fill it; stays armed until Hủy / Back or another tool. A leak > 50% of inked canvas warns and fills on a second click within 4 s | "tô màu" / "đổ màu" ("fill" / "paint bucket"), then "chốt" | click |
