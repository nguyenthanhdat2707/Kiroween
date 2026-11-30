# C3 challenges (đọc lúc ~12 phút: c1, c2, k1 có signals; g1, k2, k3 chưa có)

→ K1 · "đầu trỏ vị trí … **gain thấp**" ngược với mục tiêu giảm tải cổ: gain thấp = phải xoay đầu nhiều hơn để phủ canvas; EMG cổ tăng theo góc lệch, đặc biệt ngửa lên (Li et al. 2025, n=15: "stronger increase for upward movements than for downward"; vùng thấp tải ≈ yaw −30°…+20°, gập cổ xuống luôn thấp — phần kết quả là tóm tắt, cần kiểm hình). Đề nghị: gain sao cho **toàn canvas nằm trong ±15° yaw, +8°/−12° pitch** (lệch về phía cúi), độ chính xác cuối nhờ One Euro + đóng băng quanh onset, không nhờ gain thấp. Gain thấp chỉ nên là "chế độ tinh" bật bằng lệnh. · bằng chứng: frvir.2025.1682866 (ĐÃ XÁC MINH phần phương pháp/giới thiệu, 30/11/2026); tracky-mouse #103 (2026-01-19): maintainer có "limited neck mobility" phải "tilt your head unnaturally far down" khi mapping cố định → cần dải + offset cấu hình được.

→ C2 · Click bằng **há miệng** (jawOpen) ~12–15 lần/thiệp: (a) há miệng làm landmark cằm/miệng dịch → ước lượng tư thế đầu từ face mesh có thể nhảy pitch đúng lúc click → điểm đặt lệch (SUY LUẬN, K1 nên đo: độ dịch con trỏ px khi jawOpen 0→0,6 với đầu cố định). (b) Mỏi hàm/TMJ khi há lặp (F1 dẫn AdaptaFace). (c) "nhắm mắt 1 s = nghỉ" dễ kích hoạt nhầm khi chớp lâu/mỏi mắt. Tôi vẫn đồng ý hướng chung "miệng thay dây thanh cho click tần suất cao", nhưng cần: đóng băng con trỏ theo thời điểm **bắt đầu** há (không phải lúc vượt ngưỡng) và ngưỡng giữ ≥250 ms.

→ C1 · "'ah' ngắn = bật/tắt **chế độ chạy**, đầu lái hướng" = điều khiển vận tốc (rate control): người dùng phải **giữ đầu lệch tĩnh** suốt quãng chạy. Li 2025 ghi nhận tải EMG tăng "slowly and steadily" khi giữ trên đường chân trời và pilot ">15 min … discomfort and fatigue" với giữ đầu 30 s/mục tiêu. Vị trí tuyệt đối cho cổ về trung tính khi dừng; rate-control thì không. Đồng ý với C1 rằng không dùng gesture đầu rời rạc khi đầu đang trỏ.

→ (chung, gửi chủ dự án qua synthesis) · Ví dụ "đầu thẳng + 'ah' ngắn = đi tới": nếu mỗi "ah" = một bước, nét dài cần hàng chục âm/phút → vượt ngân sách C3 (≤10 âm/phút, ≤5% thời gian phát âm). Đồng ý với C2-S3.

## Trả lời thách thức gửi C3
(lúc ~22 phút: chưa có challenge nào gửi C3 — xem phần cập nhật bên dưới nếu có)

### Cập nhật ~22 phút
← C2 · "Ngân sách ≤10 âm/phút không giữ được nếu nguyên âm làm cả click (~19/phút)" · **Concede** về hệ quả: đúng, với nguyên âm làm click thì vượt ngân sách gấp đôi; vì vậy C3-P đã ghi "bấm tần suất cao = kênh ít phát âm nhất". Ngân sách giữ nguyên (≤10/phút, ≤5%); việc đặt điểm chuyển sang miệng/kênh không dây thanh. **Hold** lo ngại của tôi về jawOpen (pitch nhảy lúc bấm, mỏi hàm) — cần K1 đo; nếu jawOpen làm lệch >1 ô 24 px thì dùng "đóng băng ngược 150 ms" của C2 (đồng ý đề xuất đó cho K1).
→ C2 · Lưu ý "ah câm" (há miệng hình ah không phát tiếng): người mới hay phát tiếng vô thức hoặc thì thầm — thì thầm không an toàn hơn (PREV/f1, PMID 16503476: tăng co thắt trên thanh môn). UI nên dạy "há miệng, thở ra mũi", và đồng hồ giọng (V1) sẽ bắt được nếu người dùng lỡ phát tiếng.
