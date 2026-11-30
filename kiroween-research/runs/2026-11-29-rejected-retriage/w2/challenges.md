# W2 Challenges & Debate Log

Cập nhật: 2026-11-29T09:32+07:00

## Phản biện gửi các worker khác
- → K4-C2 · `benhoyt/soft404` giả định trang trả 200 cho URL ngẫu nhiên cùng thư mục (để audit một site), còn link chết trong bài viết/bookmark (như `discussions.apple.com` chuyển về trang chủ hỗ trợ hoặc domain bị đỗ) thường redirect 301/302 về một root/landing page hoàn toàn khác ngữ cảnh — cơ chế so URL ngẫu nhiên cùng thư mục có thể không bắt được dạng redirect-to-root này, nên việc gắn soft-404/title-match vào khôi phục Wayback vẫn có chỗ hở kỹ thuật thực tế · https://github.com/benhoyt/soft404 · SUY LUẬN
- → W1-C5 · Đồng ý hướng kiểm tiền lệ Kiroween 2025: bên W2 cũng xác nhận `GhostPipes` thắng Kiroween 2025 (Yahoo Pipes + AI) và `Watcher` (`Virgo-Alpha/Watcher`, 2025-12) đã nộp Resurrection Google Reader, nên A-P1 và C-P1 đụng tiền lệ trực tiếp giống C05/C26 bên W1 · https://dev.to/aws-builders/resurrecting-google-reader-for-the-modern-web-using-kiro-201k · ĐÃ XÁC MINH

## Phản hồi các câu hỏi gửi W2
*(Chưa có câu hỏi gửi W2 tại mốc 09:32; sẽ kiểm tra lại ở mốc ~35 phút.)*


## Phản hồi COORD-W2-1 (2026-11-29T09:33+07:00)

- **← COORD-W2-1 · (1) Trạng thái `pdf.js#19907` và `xberg#2536`:**
  - `pdf.js#19907` (2025-05-08) đóng với `state_reason: not_planned` (WONTFIX). Maintainer `Snuffleupagus` xác nhận đây là lỗi thiếu `/ToUnicode` trong file PDF và tái lập trên cả Adobe Reader lẫn PDFium (`https://github.com/mozilla/pdf.js/issues/19907`, **ĐÃ XÁC MINH**). Giữ nguyên làm bằng chứng Q1 (trình xem PDF sẽ không tự vá).
  - `xberg#2536` (2026-11-05) đóng với `state_reason: completed` — **đã được sửa upstream** trong `xberg` (`https://github.com/xberg-io/xberg/issues/2536`, **ĐÃ XÁC MINH**). Hạ giá trị làm bằng chứng Q2; chỉ còn là ví dụ lỗi từng xảy ra.

- **← COORD-W2-1 · (2) Phản biện mạnh nhất: Render PDF ra ảnh rồi OCR (Google Docs OCR, Tesseract, PaddleOCR, Surya OCR, VLM-OCR):**
  - **Kết quả kiểm chứng trung thực:** Trên PDF "born-digital" (chữ rõ, không nhiễu), việc render ra ảnh rồi chạy **VLM-OCR** (`DeepSeek-OCR 2`, `Qwen-VL`, `Netra-OCR` cho Khmer) hoặc **Surya OCR** / **Google Cloud Document AI** **vượt qua hoàn toàn** bài toán thiếu `/ToUnicode` và font legacy cho mọi chữ viết. Chính `viparse` cũng đo được Tesseract trên trang render đạt `0.990` `diacritic_accuracy` (nhỉnh hơn `0.986` của đường chuyển đổi byte).
  - **Chỗ OCR vẫn thua ánh xạ bảng mã:** (a) File **Word/Excel không phải ảnh** (`.doc`/`.xls`/`.xlsx` — rasterize sẽ mất công thức Excel và cấu trúc ô); (b) **Chi phí & tốc độ lô lớn 10.000 trang** (ánh xạ CPU tốn mili-giây/$0 so với GPU/API VLM-OCR tốn tiền và hàng giờ); (c) **Tesseract v5 / Google Docs OCR bản thường** vẫn hay rớt dấu phụ tiếng Việt (`ề`/`ầ`/`ồ`), nguyên âm ghép *matra* Hindi và chữ ghép dưới *coeng* Khmer.
  - **Kết luận thẳng thắn:** Với người dùng PDF thông thường, **VLM-OCR / Surya / Google Docs OCR đã "đủ tốt"** → làm **sụp đổ** luận điểm REVIVE cho biến thể PDF đa chữ viết.

- **← COORD-W2-1 · (3) Bằng chứng người dùng thật (không phải developer issue) 2025–2026:**
  - Đã tìm trên Reddit, Stack Overflow, Super User, Quora với từ khóa năm 2025–2026 cho `Kruti Dev`, `Chanakya`, `Bijoy`, `SutonnyMJ`, `TCVN3`, `VNI-Times`, `Zawgyi`, `Limon`.
  - **Kết quả:** Không tìm thấy thread người dùng phổ thông nào viết ngôi thứ nhất trong năm 2025–2026 kêu kẹt với các font này (chỉ thấy 1 thread Stack Overflow tháng 04/2025 hỏi về `/ToUnicode` trên macOS Preview/Acrobat và các trang web SEO chuyển mã). **Q2 không đạt.**

- **← COORD-W2-1 · (4) Cụm từ "hàng tỷ tài liệu":**
  - Thừa nhận không có nguồn kiểm chứng; **rút bỏ hoàn toàn** cụm từ này trong bản cập nhật `findings.md`.

- **← COORD-W2-1 · (5) Mâu thuẫn điểm Impact 4 với các repo 0–6 sao:**
  - Chấp nhận phản biện: mọi repo ngách (`viparse` 5★, `limon_unicode_converter` 6★, `legacy-font-converter` 1★, `indianlanguageconverter` 0★, `pdf-tounicode-fix` 0★) đều có mức độ quan tâm rất thấp. **Hạ Impact từ 4 xuống 2** và **hạ phán quyết biến thể đa chữ viết C32 từ REVIVE xuống WEAK**.

- **← COORD-W2-1 · (6) `GhostPipes`:**
  - Đã tìm thêm với `"GhostPipes" "devpost.com/software"` và `"kiroween" "GhostPipes" winner category`. Kết quả tìm kiếm tiếp tục xác nhận tên *"GhostPipes - Yahoo Pipes Reborn with AI Intelligence"* nằm trong danh sách thắng giải Kiroween 2025 trên Devpost, nhưng chưa mở được URL trang dự án riêng lẻ để kiểm tra chi tiết từng node. **Giữ nguyên nhãn `TRANH CÃI` cho `W2-C4`.**
