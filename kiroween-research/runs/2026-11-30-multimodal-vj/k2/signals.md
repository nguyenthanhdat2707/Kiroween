# K2 signals (spec impact map) — 30/11/2026

- K2-P: **Đầu = con trỏ (MediaPipe, một `HeadPointer` pure trong vj-dsp); nguyên âm NGẮN (burst 150–400 ms) = 4 lệnh rời rạc (CONFIRM / CANCEL-UNDO / NEXT_TOOL / NEXT_STYLE); bảng nguyên âm→lệnh là DỮ LIỆU trong Profile (người dùng gán lại được, như R1.10), không phải yêu cầu.** Mặt/hàm (jawOpen) là kênh P1, không vào bản đóng băng.
- K2-S1 (ĐÃ XÁC MINH, đọc spec 30/11): ~80% spec giữ nguyên. Thiết kế cộng thêm (giữ `createFrameProcessor`, velocity, gate). Trong 135 tiêu chí R1–R12: 107 giữ, 23 sửa chữ, 5 nhãn lại "Classic mode P1" (R4.2–R4.6); thêm 26 tiêu chí mới (R13 head pointer, R14 command burst + fusion, bổ sung R1/R3/R5/R12). Trong 45 property: 40 giữ, 5 đổi, thêm ~11.
- K2-S2 (ĐÃ XÁC MINH): spec KHÔNG phản ánh D-18…D-21 (đã 🔒 30/11 nhưng chưa vào requirements/design/tasks; R9 vẫn là mô hình Pen_Mode + bút theo gate). Một phần lớn việc sửa R8/R9/P27–P28 là nợ có sẵn, không do đa kênh gây ra.
- K2-S3 (SUY LUẬN): đường găng 3 ngày là adapter camera MediaPipe (wasm + model tự host, R12.3) ~8 h; phần còn lại (burst detector, head math, fusion) là TS thuần chạy Node, dùng lại pattern replay D-13.
- K2-S4 (SUY LUẬN): rủi ro thiết kế mới do ghép kênh: khi nói "ah" hàm/đầu rung → con trỏ nhảy đúng lúc xác nhận. Cần "cursor latch" (giữ vị trí ~300 ms trước onset). Chưa có số đo; đề xuất test 30 phút ở findings §3.
- K2-S5: spec sẽ tách thành "đóng băng hôm nay" (giao diện + R13/R14 + sửa R4/R9/R12, tham số đều nhãn *initial*) và "để sau tranh luận" (bảng vowel→lệnh mặc định, rate vs position, jaw).
