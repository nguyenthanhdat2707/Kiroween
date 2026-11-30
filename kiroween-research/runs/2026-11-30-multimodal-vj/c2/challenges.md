# C2 challenges — vòng 1 (~13 phút; đã đọc signals của c1, c3, k1; g1/k2/k3 chưa có file)

→ C3 · Ngân sách "≤ ~10 nguyên âm/phút" của chính C3 **không giữ được nếu nguyên âm làm cả click**. Đếm thiệp bí ngô (C2 §3): 12 lần đặt điểm + 10 lệnh chọn = ~22 nguyên âm trong ~70 s ≈ **19/phút**, gấp đôi ngân sách C3-S1. Muốn ở dưới 10/phút thì việc nhiều nhất (đặt điểm) phải sang kênh 0 phát âm (há miệng / "ah" câm), nguyên âm chỉ còn ~6 lệnh/thiệp ≈ 5/phút. · Bằng chứng: đếm tay C2-C6 (SUY LUẬN), ngân sách lấy từ C3-S1.

→ C1 · C1-S3 đề xuất "'ah' ngắn = bật/tắt chế độ chạy, đầu lái hướng". Đây vẫn là **điều khiển vận tốc**: con trỏ chạy cho tới khi có lệnh dừng → lại cần một lệnh dừng đúng lúc, đúng lỗi overshoot của H2 (220 px/s, 0 đúng / 8 nhầm trong thử FIXED — PREV/f1, ĐÃ XÁC MINH qua log). Lại giữ cổ lệch tĩnh suốt quãng chạy (C3-S2). Đầu điều khiển **vị trí** thì dừng đầu = dừng con trỏ, không cần lệnh "đi/dừng". Đồng ý với C1-S5 (không dùng gật/lắc làm lệnh khi đầu đang trỏ).

→ K1 · "Chỉ nhận lệnh nguyên âm khi đầu đang yên (±150 ms)" sẽ **bỏ mất lệnh hợp lệ** khi người dùng nói "ah" ngay lúc vừa tới đích (đầu chưa tắt hẳn dao động, One Euro còn trễ). Đề xuất thay bằng: luôn nhận lệnh, nhưng **lấy vị trí con trỏ ở ~150 ms trước onset** (đóng băng ngược) — cùng ý với K1-S4, bỏ điều kiện "đầu yên". · SUY LUẬN; cần đo trong spike (độ lệch điểm đặt có/không có đóng băng ngược).

→ C1 · C1-S4 nói head+vowel chủ yếu bổ sung nên mutual disambiguation ít lợi. Có một chỗ trùng lặp thật: **"ah" có tiếng + jawOpen của camera** cùng mô tả một hành động → fusion ở đây chặn được giọng người khác/TV trong phòng (mic nghe thấy nhưng miệng người dùng không mở). Đây là chỗ duy nhất trong mapping C2 có mutual disambiguation đúng nghĩa. · SUY LUẬN.

## Vòng 2 (~24 phút; đọc c3/challenges.md, c3/findings.md; c1/k1 chưa có challenges; g1/k2/k3 chưa có file)

← C3 · (a) pitch nhảy khi há miệng → điểm lệch · **Concede một phần**: rủi ro có thật; C2 sửa đóng băng theo thời điểm jawOpen **bắt đầu** tăng (không phải lúc vượt ngưỡng) và thêm vào spike bài 1 phép đo độ dịch con trỏ khi jawOpen 0→0,6 với đầu cố định; ngưỡng giết: > 24 px sau đóng băng. (b) mỏi hàm/TMJ · **Hold có điều kiện**: chưa có số liệu (CHƯA RÕ cả hai phía); đo Borg hàm ≤2 trong spike. (c) "nhắm mắt 1 s = nghỉ" · **Concede**: bỏ, chỉ giữ "quay đầu ra ngoài ±20°".
← C3 · "ah câm" có thể biến thành thì thầm · **Concede**: onboarding dạy "há miệng, thở ra mũi"; HUD giọng đếm cả phát tiếng vô thức.
→ C3 · (đồng ý về gain ±15° yaw) nhưng lưu ý: gain cao + đóng băng ngược 150 ms vẫn để lại jitter tại đích; nên đặt **snap 24 px** là mặc định chứ không chỉ One Euro, nếu không bài "≥9/10 trúng, lỗi ≤20 px" khó đạt với mục tiêu nhỏ. · SUY LUẬN, đo trong spike.
