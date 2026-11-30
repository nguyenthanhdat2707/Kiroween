# K1 — challenges (30/11/2026)

Đã đọc: `k2/signals.md`, `k3/signals.md`. Chưa thấy `signals.md`, `findings.md` hay `challenges.md` của m1, m2, f1, f2 (và `k2/findings.md`, `k2/challenges.md`) khi viết. Tôi sẽ không bịa lập trường của họ; thêm thử thách khi họ xuất hiện.

## Thử thách gửi đi

→ K2 · **Cửa sổ chốt con trỏ ~300 ms trước onset là quá dài.** · Spec H2 cho thấy overshoot ở 220 px/s; ở tốc độ đó 300 ms = 66 px, gần bằng cả một nút 72 px của dock (`Min_Target_Px` = 70). Nếu người dùng nói "ah" ngay khi con trỏ vừa vào nút, vị trí 300 ms trước có thể còn nằm ngoài nút. Cửa sổ ngắn (≈ 100 ms → 22 px ở 220 px/s) cộng **head-still gate** (chỉ nhận lệnh nếu tốc độ con trỏ < ~40 px/s trong 200 ms trước onset) vừa giảm sai lệch vừa không cần tua xa. Đề nghị: chốt = vị trí tại t_on − 100 ms, đóng băng đến t_on + 300 ms, và đo độ lệch thô bằng bài T4 của K1 trước khi chọn số. · Bằng chứng: tính toán 220 × 0,3 = 66 px (tốc độ 220 px/s lấy từ H2 trong lời giao việc, TRẢI NGHIỆM NGƯỜI DÙNG n = 1); `Min_Target_Px` 70 trong `requirements.md`; K1 findings §2 hàng 6 và §6 T4. Nhãn: SUY LUẬN, chưa đo.

→ K2 · **Kênh `jawOpen` "P1, không vào bản đóng băng" mâu thuẫn với mục tiêu tránh đau họng.** · Nếu bài thử họng (T5 của K1) cho thấy lệnh ngắn lặp vẫn làm khàn, thì miệng phải thành kênh chính. Để việc đó không đòi sửa spec lần nữa, bản đóng băng nên có một giao diện nguồn lệnh trừu tượng (`CommandSource`: `voiceBurst`, về sau `mouthGesture`) và chỉ hiện thực nguồn giọng. Chi phí thêm ~1 giờ, tránh làm lại R14. · Bằng chứng: H1, khàn sau ~5 phút âm kéo dài (TRẢI NGHIỆM NGƯỜI DÙNG, n = 1) và việc chưa có nghiên cứu nào về mỏi họng cho phát âm ngắn lặp (K1 failures, PREV/f1). Nhãn: SUY LUẬN.

→ K3 · **"Bấm = pop/tặc lưỡi" cần một bộ phát hiện âm thanh thứ hai, trong khi nguyên âm ngắn tái dùng được 100% đường DSP đã có.** · Pop/tặc lưỡi là sự kiện băng tần cao ngắn, không đi qua MFCC c1..c12 + Gaussian 4 lớp; cần onset detector, ngưỡng theo tiếng ồn nền và (nếu dùng Tokk) thêm phụ thuộc MIT chưa kiểm trên mic laptop. Nguyên âm ngắn dùng đúng `FrameProcessor`, cổng 2 mức và bỏ phiếu 3 khung (REPORT §3.2: 93,6% → 97,0%). Nếu pop thực sự ít tải họng hơn, cần số liệu; chưa ai có. Tôi đề nghị K3 giữ pop/jaw làm nhánh dự phòng đặt sau T2/T5, không đặt ngang hàng với nguyên âm ngắn trong bản đầu. · Bằng chứng: `requirements.md` R3.6 (đường MFCC duy nhất), REPORT.md §3.2; K3 signals (Tokk MIT), PREV/k3 §4.4 (báo nhầm pop khi gõ phím/TV: chưa đo). Nhãn: SUY LUẬN.

→ Chủ dự án / bảng ví dụ (không phải worker) · **"Đầu thẳng + 'ah' ngắn = đi tới" là chuyển động chốt.** · Mỗi nhận nhầm biến thành con trỏ chạy đến khi có lệnh dừng; con trỏ tương đối + lệnh xác nhận không cần trạng thái chốt và khớp mô hình nét đã duyệt (move never draws). K1 giữ chế độ B (đầu = vận tốc ngoài vùng chết) để so trong T3 thay vì loại ngay. · Bằng chứng: H2 (3 đúng, 10 nhầm khi chọn bằng im lặng) cho thấy chi phí nhận nhầm; chưa có số đo cho chế độ chốt. Nhãn: TRANH CÃI, chờ T3.

## Trả lời thử thách gửi tới K1

Chưa có thử thách nào gửi tới K1 tại thời điểm viết. (Sẽ ghi `← <ID> · reply · concede/hold` khi có.)
