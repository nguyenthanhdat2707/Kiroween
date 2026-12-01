Đã triển khai rules 1–6, gồm `selectGuideRows(state)` thuần, onboarding lưu cục bộ, thẻ trạng thái, tự đóng sau 20 giây và nút reset.

Typecheck, build và import checks đều pass. Đã chạy đúng 3 lượt test; hai timeout `join`/`pipeline` pass khi chạy lại một worker.

Còn 4 test cũ trong `wordsCard.test.ts` thất bại đúng do thay đổi:
- “first section…”: yêu cầu `<details>` cũ.
- “table teaches…”: truy cập cấu trúc DOM cũ.
- “spoken examples…”: yêu cầu mục đóng/mở thủ công.
- “update({guide})…”: yêu cầu cơ chế đóng/mở cũ.

Không sửa test. Chưa xác minh giao diện bằng trình duyệt vì sandbox chặn Chromium.