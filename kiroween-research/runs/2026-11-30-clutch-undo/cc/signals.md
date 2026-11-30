# CC signals (sớm, ~10 phút) — clutch/khoá cho con trỏ đầu

**CC-P (vị trí):** Đổi mô hình con trỏ từ "tuyệt đối cứng" sang **tuyệt đối có bù lệch (offset-absolute) + clutch rõ ràng**: KHOÁ = con trỏ đứng yên, đầu tự do; MỞ KHOÁ = neo lại sao cho tư thế đầu hiện tại ứng với điểm đang khoá (ratcheting, giống nhấc chuột lên đặt lại). KHÔNG chuyển sang tương đối vận tốc làm mặc định trong 3 ngày.

Lý do ngắn:
1. Lời chủ dự án mô tả đúng "clutching" kinh điển (nhấc chuột/ratchet). Với tuyệt đối hiện tại (`app.js:202 mapX`), mở khoá sau khi quay về sẽ làm con trỏ NHẢY về giữa → phải neo lại, không thì khoá vô dụng. (SUY LUẬN, đọc mã)
2. Neo lại = đổi `center` (đã có `setCenter`), không phải viết lại pipeline. Rẻ. (ĐÃ XÁC MINH mã có `setCenter`, `recenter`)
3. Tương đối vận tốc (Tracky Mouse/Gameface mặc định) giải quyết với tới mép nhưng thêm trôi + cần tune gia tốc lại từ đầu; filter-tuning vừa tune cho tuyệt đối. Rủi ro lịch. (SUY LUẬN)
4. Lệnh khoá đề xuất: **âm ngậm miệng `mm` (ngân)** — không mở hàm nên không kéo lệch con trỏ lúc khoá; khác phổ rõ với nguyên âm. Toggle cùng một âm; HUD hiện 🔒 + chấm neo to, màu khác. Dự phòng: nút Khoá + giữ yên khi quay ra mép (auto-freeze ở mép). (GIẢ THUYẾT, cần thử)
5. Khoá phải tách khỏi "Nghỉ" do quay đầu (TURN_LOCK 28°): khi đang khoá, quay đầu KHÔNG vào nghỉ / không huỷ hình tạm (A giữ nguyên). Mất mặt vẫn an toàn vì đang khoá.

Sẽ xác minh: Apple Head Pointer, Talon head tracking, Gameface/Tracky pause, Casiez & Roussel clutch, Roig-Maimó.
