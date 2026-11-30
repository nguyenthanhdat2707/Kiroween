# Kiểm chứng kỹ thuật K1 và K3: kết quả và quyết định

Run `2026-11-26-technical-validation`, ngày 26/11/2026. Đọc khoảng 6 phút.

**Trạng thái:** 5/5 phép thử xong. Đã dừng tại cổng quyết định. Chưa xây sản phẩm, chưa commit. Hạn nộp: 05/12/2026 05:00 giờ Việt Nam (còn khoảng 8,5 ngày).

---

## 1. Kết luận ngắn

- **Bằng chứng giờ đã tách được K1 và K3** (ở Stage 3 trước thì chưa).
- **K1: tuyên bố "cứu chức năng đã mất" bị bác bỏ.** Ruffle chạy được cả 27 mô phỏng Flash của PhET; 19 cái PhET đã tự có bản HTML5. Không còn phần chức năng nào để "cứu".
- **K3: cơ chế lõi chạy được trên một app thật.** Backend PHP gốc của Synergy (một CSDL sinh học đã đóng, 2014) chạy trong trình duyệt bằng php-wasm, đạt 9/10 phép kiểm đã đăng ký trước, chỉ sửa 8 đoạn mã.
- **Gói tự phục hồi được kiểm chứng độc lập** (E2 đạt). Cơ chế này dùng được cho K3.

## 2. Kết quả từng phép thử (ĐÃ XÁC MINH, Coordinator đã kiểm lại từ bằng chứng)

| # | Câu hỏi | Kết quả | Bằng chứng |
|---|---|---|---|
| E1 | Bao nhiêu mô phỏng Flash PhET còn chưa ai phục vụ hoặc chạy sai trên Ruffle? | **Falsifier kích hoạt.** 27/27 tải và hiển thị, 0 lỗi, 0 request ra ngoài. 19 có bản HTML5, 2 một phần, 6 không có. 8 cái không có bản HTML5 đầy đủ đều qua 3/3 nhiệm vụ. Chỉ còn sai khác thẩm mỹ (font, chữ bị cắt) | `w1/` |
| E2 | Người lạ có phục hồi được gói mà không cần nền tảng gốc? | **Đạt.** Agent khác họ model (Gemini Hydrogen), phiên mới, chỉ thấy gói: 3/3 mô phỏng mở, 9/9 nhiệm vụ đạt theo phán đoán của chính nó, không dùng mạng. 6 lỗi tài liệu cần sửa | `w4/` |
| E3 | Có app nghiên cứu đã ngừng nào có source + data + giấy phép? | **Đạt.** Synergy: code MIT, data CC-BY-4.0, repo archived, ghi "end of its life". NTS bị loại khỏi demo vì data CC-BY-NC-ND | `w2/` |
| E4 | Runtime cũ có chạy trong trình duyệt? | **Đạt.** PHP 5.2, 5.6, 7.2, 7.4, 8.3 đều phục vụ request có CSDL. Không bản nào có `mysqli`. PHP 5.6 chỉ có trong gói không còn bảo trì (2023). Pyodide = Python 3.14, không có Python 2 | `w3/` |
| E5 | Backend gốc của Synergy có chạy trong trình duyệt? | **Đạt (K3a).** PHP 7.4, 9/10 phép kiểm, giống nhau ở 3/3 lần chạy. 8 đoạn sửa mã + 2 cấu hình. DB SQLite 211 MB, khởi động 3,0 s, tải về 227 MB, RAM Chrome 1,7 GB | `w3/e5/` |

**Giới hạn quan trọng của E5:**

- Không có MySQL để đối chiếu, nên kết quả đúng được tính bằng SQL trực tiếp trên DB đã chuyển đổi.
- Tính năng dùng Python 2 và MEME bị mất.
- Lệnh shell (backtick) trong app cũ làm php-wasm treo vĩnh viễn mà không báo lỗi. Với app khác, phải tìm và xử lý từng chỗ như vậy.
- Phép kiểm #3 trượt vì chuỗi kỳ vọng do worker tự viết sai (app vẫn trả đúng gen). Vẫn tính là trượt, đúng như đã đăng ký.
- Công cụ chuyển đổi `mysql2sqlite` **âm thầm bỏ cả 4 view** của MySQL; phải tạo lại bằng tay.

## 3. Hệ quả cho hai khái niệm (SUY LUẬN)

**K1 (phòng đọc Flash/PhET):**

- Còn lại: trang giải thích cặp quá khứ – hiện tại + gói tự phục hồi đã được kiểm chứng.
- Mất: điểm khác biệt chính. Ruffle và PhET đã làm phần chạy lại.
- Thêm rủi ro: **giấy phép PhET mâu thuẫn**. Trang licensing ghi SWF theo CC BY 3.0 US; metadata của PhET ghi CC BY-NC 4.0 + GPL 2.0 cho cả 27 mô phỏng Flash. CHƯA RÕ bản nào có hiệu lực.

**K3 (hậu kỳ không máy chủ):**

- Có bằng chứng kỹ thuật cho đúng điều chưa ai thấy làm ở Stage 3: **backend gốc** của một app đã chết chạy lại trong trình duyệt, không cần server.
- Đánh đổi thật:
  - demo nặng (227 MB tải về, 1,7 GB RAM); có thể cần tập con dữ liệu;
  - runtime là PHP 7.4, không phải PHP 5 gốc. Thứ được "hồi sinh" là **dịch vụ đã chết**, không phải runtime đã chết. Neo chủ đề Resurrection yếu hơn Flash;
  - mỗi app cũ cần chuyển đổi và vá thủ công; chưa có bằng chứng làm được hàng loạt.
- Lỗ hổng chung vẫn còn: chưa có bằng chứng người dùng muốn dùng, chưa có ai trả tiền (H0).

## 4. Quyết định cần anh/chị đưa ra

| # | Quyết định | Lựa chọn |
|---|---|---|
| D1 | Chọn cơ chế cho MVP | **K3 với Synergy** (đề xuất có điều kiện) / K1 rút gọn (giải thích + gói) / K3 + gói tự phục hồi kiểu E2 / dừng |
| D2 | Kích thước demo K3 | Giữ toàn bộ DB (227 MB) / dùng tập con có ghi rõ / quyết định sau khi đo tập con |
| D3 | Phép thử bên ngoài | Ví dụ: gửi thư cho tác giả Synergy hỏi về việc dùng làm demo (V3). Mỗi phép thử cần duyệt riêng |
| D4 | Nếu chọn K1: xử lý mâu thuẫn giấy phép PhET | Hỏi PhET / chỉ dùng phần CC BY 3.0 theo trang licensing / bỏ |
| D5 | Commit kết quả run này | Anh/chị tự commit (Coordinator không commit) |

**Đề xuất (SUY LUẬN):** chọn K3 với Synergy làm cơ chế MVP. Lý do: đây là khái niệm duy nhất còn khác biệt kỹ thuật sau kiểm chứng, và đã có một app thật chạy được. Có thể dùng cách đóng gói và bài thử phục hồi độc lập của E2, vì cơ chế đó đã được chứng minh, không phải tính năng mới để cứu ý tưởng. Điều kiện: chấp nhận neo Resurrection ở mức "dịch vụ đã chết" và giải quyết kích thước demo (D2).

## 5. An ninh trong run này

- Anh/chị đã chấp nhận rủi ro worker không chạy trong sandbox. `agy --sandbox` đã được thử và **không phải ranh giới thật** (agent tự vượt sandbox, công cụ đọc/ghi file không bị giới hạn).
- Mọi nội dung lịch sử chỉ chạy trong bubblewrap không mạng (`run-isolated.sh`). Coordinator kiểm từ phía host bằng monitor tiến trình.
- **Một vi phạm:** script tải gói của W3 (E4) dùng `eval()` trên chuỗi tải từ PyPI, chạy ngoài sandbox. Quét lại không thấy dấu hiệu khai thác (SUY LUẬN), nhưng không chứng minh tuyệt đối được. Đã cấm trong E5.
- Coordinator đã từ chối một lệnh `rm -rf` không xem được toàn văn của W1, thay vì duyệt thay anh/chị.
- **Kiểm toán sau run:** không file nào ngoài thư mục run bị đổi; `git status` giống lúc bắt đầu; `~/.ssh`, `~/.claude/hooks` và credentials không đổi. Thay đổi duy nhất ở host: agy thêm `scratch/w4-restore` vào danh sách thư mục tin cậy (do Coordinator xác nhận khi khởi động W4).

## 6. Nguồn

| Loại | Đường dẫn |
|---|---|
| Kế hoạch và nhật ký | [`coordinator/validation-plan.md`](../coordinator/validation-plan.md) · [`coordinator/execution-log.md`](../coordinator/execution-log.md) |
| Báo cáo worker | [`w1/`](../w1/report.md) · [`w2/`](../w2/report.md) · [`w3/`](../w3/report.md) · [`w3/e5/`](../w3/e5/report.md) · [`w4/`](../w4/report.md) |
| Sandbox và kiểm toán | [`coordinator/sandbox/`](../coordinator/sandbox/) · [`coordinator/audit/`](../coordinator/audit/) |
