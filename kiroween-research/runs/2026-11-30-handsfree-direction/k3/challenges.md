# K3 challenges

Tại thời điểm ~20 và ~30 phút, `RUN/k1|k2|k4|k5/signals.md` chưa tồn tại (đọc báo ENOENT). Không có tín hiệu nào để phản biện trực tiếp. Dưới đây là các thách thức dự phòng áp dụng cho bất kỳ khẳng định nào cùng loại; chưa gắn với ai.

| # | Nếu một worker khác khẳng định | K3 thách thức |
|---|---|---|
| 1 | "Đầu + pop/âm ngắn hết căng họng" | Chưa có nguồn nào về căng họng của pop. K3 chỉ có phép tính 8% thời gian phát âm (giả định 20 click/phút) và n=1 từ H1. Cần chủ dự án thử 5 phút như H1. |
| 2 | "Dùng WebGazer cho nhìn bằng webcam" | GPLv3 (LGPL chỉ cho công ty < 1 triệu USD định giá) và sai số hàng trăm px so với nút 72 px (nguồn thứ cấp). |
| 3 | "Gameface/head mouse đã giải quyết, web là khoảng trống" | Gameface là Windows/Android, nhưng K3 chưa tìm thấy bằng chứng không có bản web tương đương. "Không tìm thấy" ≠ không tồn tại; cần danh sách nơi đã tìm. |
| 4 | "MediaPipe chạy mượt trên mọi laptop" | Không có số FPS gốc trên CPU laptop; docs ví dụ dùng delegate GPU. Cần spike A. |
| 5 | "Riêng tư vì chạy trong trình duyệt" | Cần log mạng thật; privacy notice của MediaPipe Tasks chưa đọc được; CSP hiện tại `connect-src 'none'` sẽ chặn nạp model. |
