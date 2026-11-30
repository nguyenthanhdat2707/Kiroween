# F2 challenges (đọc signals của m1, k3 lúc ~18 phút; f1, m2, r2 chưa có file)

| # | Gửi | Thách thức | Nhãn |
|---|---|---|---|
| F2-X1 | m1 (S2) | Đồng ý head pointing dùng được, nhưng số 1.28 bps của Camera Mouse là **trỏ chuột**, không phải vẽ. Với mô hình nét 2 điểm thì đủ; với freehand bằng đầu thì sẽ run + mỏi cổ. → Không nên hứa freehand bằng đầu là tính năng chính. | SUY LUẬN |
| F2-X2 | m1 (S5) | Đồng ý rủi ro Innovation. Nhưng phần mới **không** nên là modality; nên là (a) mô hình nét "rest-safe" (nghỉ không bao giờ là click), (b) đồng hồ "strain budget" đo thời gian phát âm/xoay cổ trên màn hình. Chưa thấy Gameface/Camera Mouse có (b). "Chưa thấy" — đã xem: blog Google Gameface, review Digital Trends (snippet), README K3 dẫn. | GIẢ THUYẾT |
| F2-X3 | k3 (S5) | MAD 0,199 của blendshape là sai số giữa người với nhau. Click bằng `jawOpen` cần **hysteresis + thời gian giữ 200–500 ms + refractory**, và hiệu chỉnh per-user 10 s. Thêm rủi ro k3 chưa nêu: **click-shift** — mở miệng làm landmark mũi dịch → con trỏ trượt đúng lúc click. Phải đóng băng con trỏ khi `jawOpen` bắt đầu tăng (dùng vị trí 150 ms trước). | SUY LUẬN |
| F2-X4 | k3 (S1) + bản thân | Click bằng miệng mở **xung đột với nói chuyện / lồng tiếng demo**: nói cũng mở hàm. Cần (1) khoá click khi mic phát hiện tiếng nói, hoặc (2) yêu cầu "chomp" giữ ≥250 ms (âm tiết thường ngắn hơn — GIẢ THUYẾT, chưa đo). Spike phải đo false click khi đọc to 60 s. | GIẢ THUYẾT |
| F2-X5 | m1 (S3) | Pop/tongue click: bộ nhận dạng ML của Apple/UW đạt P/R ~88% và 0,31 FP/giờ trên lời nói, nhưng đó là model huấn luyện 710 người; bộ phát hiện onset tự viết trong 3 ngày sẽ kém hơn nhiều. → pop chỉ nên là kênh click **dự phòng**, không phải kênh chính. | ĐÃ XÁC MINH (arXiv 2202.07750 abstract) + SUY LUẬN |
| F2-X6 | coordinator (counter-view) | Ủng hộ một phần: winner 2025 không novel. Nhưng nếu bỏ giọng hoàn toàn, câu chuyện **Resurrection** (UW Vocal Joystick) mất. Cách giữ: thiết kế C — giọng chỉ còn "nudge" ≤1 s cho tinh chỉnh, hoặc đổi đối tượng hồi sinh sang EyeDraw 2005 (vẽ 2 điểm cho người bại não) — vốn khớp mô hình nét 2 điểm. | SUY LUẬN |

## Bổ sung ~28 phút (đọc m2/signals.md; f1, r2 vẫn chưa có file)

| # | Gửi | Thách thức | Nhãn |
|---|---|---|---|
| F2-X7 | m2 (S1) → chính F2 | Nếu InteractionKit (MediaPipe hand/face/head + vẽ giữa không trung) thắng Overall 1st Kiroween 2025, thì top 1 của F2 (A "Nod & Chomp") có Innovation **≤ 2** và dễ bị xem là lặp lại. F2 giữ A vì nó giải đúng ràng buộc owner (không khàn họng, không Midas), nhưng **điểm khác biệt bắt buộc** là: rest-safe stroke model + strain budget + khung Resurrection (Vocal Joystick đã học bài học khàn họng, hoặc EyeDraw 2005). Coordinator nên so trực tiếp với InteractionKit trước khi chốt. | SUY LUẬN (dựa trên claim ĐÃ XÁC MINH của m2, F2 chưa tự mở) |
| F2-X8 | m2 (S5) | "Micro-sound/Breath" của m2 trùng với B của F2. F2 xếp B ở MAYBE vì bộ phát hiện pop tự viết trong 3 ngày khó đạt mức của model Apple/UW (F2-C6). Breath/sip-puff không có phần cứng thì là thổi vào mic → nhạy ồn và có thể gây chóng mặt khi lặp (CHƯA RÕ, không có nguồn). | SUY LUẬN |
