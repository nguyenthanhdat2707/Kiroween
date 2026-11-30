# K1 — signals (30/11/2026)

- K1-P: **Đầu = trỏ vị trí (tương đối, One Euro, gain thấp) · âm ngắn "ah/ee/oo/er" = lệnh rời rạc (công cụ, màu, độ dày, xác nhận), chỉ nhận khi đầu đang yên (cửa sổ ±150 ms) · miệng (jawOpen) = bút xuống/lên làm đường dự phòng không dùng dây thanh.** Kiến trúc: MediaPipe chạy trên main thread (rAF, VIDEO), DSP vowel giữ nguyên trong worklet+main; hai kênh nối nhau bằng một bộ hợp nhất (`fusion`) thuần TS.
- K1-S1: Khả thi kỹ thuật **có**: hai pipeline độc lập (camera ~30 fps, audio 100 khung/s) đã có đường chạy riêng; chưa có số đo CPU chung → cần spike 30 phút (mục 3 findings).
- K1-S2: Nhận nguyên âm ngắn 150–300 ms: luật 2-of-3 khung (20–30 ms) còn dư sức; thời gian nhận ≈ 25 ms khung + 2 khung xác nhận ≈ 45–55 ms + hàng đợi ≈ 16 ms → ~60–80 ms (SUY LUẬN từ số spike 43 ms; chưa đo với âm ngắn thật).
- K1-S3: CSP trong `index.html` hiện cho phép "same-origin + blob:"; MediaPipe cần `'wasm-unsafe-eval'` và fetch model cùng origin → đổi `connect-src` thành `'self'` (hoặc nạp bằng buffer). `privacy.md` cần thêm camera/landmark.
- K1-S4: Rủi ro lớn nhất không phải CPU mà là **ghép thời điểm**: lệnh nguyên âm trùng lúc đầu đang di chuyển sẽ nhầm vị trí; cần "đóng băng con trỏ ±100–150 ms quanh onset giọng".
