# F2 signals (Claude, ~10 min)

1. Lỗi H2 không phải lỗi "giọng" mà lỗi **dùng im lặng làm click**: im lặng là trạng thái nghỉ tự nhiên (thở, nghĩ) → không thể vừa là "rest" vừa là "select". Mọi thiết kế mới phải có **click chủ động riêng** (SUY LUẬN, từ log H2 3 đúng / 10 nhầm).
2. Đổi vai: **đầu = trỏ (tương đối, gain thấp, snap)**, **miệng/âm ngắn = click**, **im lặng/nhắm mắt/quay đi = nghỉ an toàn**. Giọng ngân dài (nguyên nhân khàn họng) bị loại khỏi vòng lặp chính (SUY LUẬN).
3. Ứng viên mạnh: "**Snap-Pumpkin**" — head pointer + click bằng `jawOpen` (MediaPipe blendshape, chạy trong trình duyệt) + tiếng "tặc lưỡi"/pop làm click dự phòng; Line/Circle 2 điểm giữ nguyên spec cũ (ĐÃ XÁC MINH MediaPipe có 52 blendshape + browInnerUp trên web; jawOpen CHƯA RÕ trên trang đã mở).
4. Đối thủ trực tiếp: Google Project Gameface (head + 6 face gesture → cursor, mã mở, Windows/Android, không phải công cụ vẽ trên web) — điểm yếu: cấu hình phức tạp, không có mô hình nét vẽ chống Midas (ĐÃ XÁC MINH qua blog Google + review).
5. Bằng chứng mỏi cổ có thật nhưng nhẹ hơn mỏi giọng: head pointing bị chấm mỏi cổ hơn gaze (Hansen 2018); Camera Mouse case study "positive even on neck fatigue" (MacKenzie HCII 2020) → cần gain thấp + clutch (SUY LUẬN từ snippet, đang mở nguồn).
6. Giữ giọng 4 nguyên âm 99% làm **tuỳ chọn "nudge" ngắn** (≤1 s) thay vì động cơ di chuyển chính → reuse classifier, giữ câu chuyện Resurrection nhưng giảm tải họng (GIẢ THUYẾT, cần test).
