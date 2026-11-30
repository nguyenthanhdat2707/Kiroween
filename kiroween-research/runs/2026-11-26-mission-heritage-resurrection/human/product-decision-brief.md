# Quyết định sản phẩm: di sản số và Resurrection

Run `2026-11-26-mission-heritage-resurrection`, ngày 26/11/2026. Đọc khoảng 8 phút.

**Trạng thái:**

- Stage 1, 2, 3 hoàn tất. Đã dừng tại cổng quyết định.
- Chưa triển khai, chưa commit.
- Còn khoảng 8 ngày đến hạn nộp (05/12/2026, 05:00 giờ Việt Nam).

---

## 1. Quyết định cần anh/chị đưa ra

| # | Quyết định | Lựa chọn |
|---|---|---|
| D1 | Chọn khái niệm nào để kiểm chứng tiếp? | **K1** (đề xuất, có điều kiện) / K3 / chưa chọn |
| D2 | Cho phép chạy phép thử residue: mở 20–30 file SWF/JAR lịch sử của PhET trong Ruffle để đếm cái nào chạy sai | Có, trong trình duyệt cô lập / có, trong sandbox bubblewrap / không |
| D3 | Cho phép phép thử bên ngoài: landing page đo nhu cầu (V1), gửi thư cho chủ dự án (V3), hỏi thư viện (V5) | Từng phép thử riêng |
| D4 | Có cần so chính thức với B-P1 và A-P4 từ Phase 2 không? | Có / không (nhiệm vụ này không yêu cầu) |
| D5 | Có chấm điểm độc lập bằng nhiều agent không? (hiện chỉ Coordinator chấm) | Có, khoảng 30 phút / không |

---

## 2. Có thể xây gì

Ba khái niệm, mỗi khái niệm đủ 15 trường theo yêu cầu: [`product-concepts.md`](../coordinator/product-concepts.md).

### K1 · Phòng đọc runtime đã khai tử (đề xuất có điều kiện)

- **Là gì:** người học mở một mô phỏng khoa học viết bằng Flash hoặc Java applet, thứ đã chết khi trình duyệt bỏ plugin. Mô phỏng chạy lại ngay trong trình duyệt. Bên cạnh là bản HTML5 hiện nay của chính mô phỏng đó, cùng một thẻ ghi rõ: bản này chạy bằng engine nào, phiên bản nào, và cái gì khác với bản gốc.
- **Ai dùng:** giảng viên và sinh viên khoa học, giáo dục, lịch sử công nghệ. Phụ: thủ thư giữ bộ sưu tập.
- **Vì sao đáng chú ý:**
  - Có một bộ hiện vật **được phép dùng công khai, đã xác minh**: các bản SWF/JAR cũ của PhET (Đại học Colorado) theo giấy phép CC BY 3.0 US, và bản HTML5 kế nhiệm theo CC BY 4.0 (`B-C47`).
  - Adobe Flash hết hạn ngày 31/12/2020, và chính công nghệ đó nằm ở trung tâm demo. Đây là anchor chủ đề mạnh nhất từ trước đến nay.
- **Cách hoạt động:**
  - file gốc giữ nguyên;
  - bản truy cập chạy bằng Ruffle (mã nguồn mở) trong trình duyệt, không cần server chạy app;
  - gói tải về có hướng dẫn tự phục hồi.
- **Rủi ro lớn nhất:** chưa ai đo bao nhiêu mô phỏng **vẫn không chạy được** sau Ruffle và sau những gì PhET đã tự chuyển sang HTML5. Nếu gần như tất cả đã chạy được, giá trị "cứu chức năng" biến mất và K1 chỉ còn là trang so sánh có giải thích.

### K3 · Hậu kỳ không máy chủ cho web app nghiên cứu (phương án thay thế mạnh)

- **Là gì:** một dự án nghiên cứu hết grant có cơ sở dữ liệu. Thay vì giữ server chạy mãi, cơ sở dữ liệu được chuyển sang SQLite, và ứng dụng truy vấn chạy ngay trong trình duyệt bằng WebAssembly (Datasette Lite, WordPress Playground: `C-S2-C4`). Người xem vẫn **truy vấn** được, không chỉ xem ảnh chụp.
- **Ai dùng:**
  - phòng lab nhân văn số và thư viện đại học giữ dự án cũ (King's Digital Lab có khoảng 100 dự án như vậy);
  - học giả cần dùng lại dữ liệu.
- **Vì sao đáng chú ý:** đây là khái niệm duy nhất **gắn với khoản chi đã có thật**: KDL thu khoảng £2.000/năm cho mỗi SLA bảo trì dự án (`B-C48`). Nó cũng đúng với nhiệm vụ phụ của anh/chị: giúp người giữ dự án.
- **Rủi ro lớn nhất:**
  - chưa tìm được một app cụ thể có source + dữ liệu + giấy phép để demo;
  - khả năng chạy PHP 5 trên WebAssembly là CHƯA RÕ.

### K2 · Dòng thời gian "Ngày ấy – Bây giờ" (không đề xuất làm hướng riêng)

So sánh hai bản chụp có ngày của cùng một sản phẩm theo thời gian. Vướng ba điểm:

- bản chụp site thương mại không được phép sao chép lại;
- người dùng kho web chủ yếu tra cứu có mục tiêu, không "đi dạo bảo tàng" (`A-C15`);
- phần mạnh nhất của nó (cặp PhET cũ – mới) đã nằm trong K1.

---

## 3. Khác gì giải pháp hiện có

Câu trả lời thẳng: **ở tầng lưu trữ và phát lại thì không khác.** Internet Archive, Wayback, Flashpoint (hơn 190.000 mục), Ruffle và EaaSI đã làm việc này, miễn phí, ở quy mô lớn. Ba agent đồng ý rằng không nên cạnh tranh ở tầng đó (`B-C37`).

Khác biệt khả dĩ, đều ở mức GIẢ THUYẾT:

1. **Thẻ độ trung thực.** Code tính các trường kiểm được (hash, ngày, resource thiếu, phiên bản engine), tách khỏi phần chú giải.
2. **Cặp quá khứ – hiện tại có giám tuyển**, thay cho diff HTML thô hay ảnh tĩnh.
3. **Gói tự phục hồi được kiểm chứng.** Một người khác phục hồi được mà không cần nền tảng gốc.

---

## 4. Tránh chi phí vận hành quá mức bằng cách nào

- **Không chạy app gốc.** Mọi thứ chạy phía trình duyệt. Server chỉ phát file tĩnh.
- **Hai bản sao, hai vai trò.** Bản bảo tồn gửi kho có nghĩa vụ (Software Heritage cho source, Internet Archive cho WARC). Bản truy cập nằm trên object store có CORS, khoảng 15–30 USD/tháng cho 1.000 × 1 GB (`C-S2-C9`, ước tính).
- **Chi phí thật là người.** Theo mô hình giả định của Agent C, hạ tầng cho 100 hiện vật khoảng 8–12 USD/tháng, còn nhân công biên tập và kiểm tra khoảng 225–275 USD/tháng (`C-C31`, `C-C32`). Vì vậy biên tập chỉ làm cho một bộ nhỏ có bên bảo trợ.
- **Không nói "rẻ hơn 97%".** Con số 7.953 USD/tháng trong báo cáo kỹ thuật giả định mỗi app chạy riêng 24/7. Reviewer đã hạ nó xuống thành giới hạn trên. Mốc thực tế là hosting tĩnh dùng chung, khoảng £600/năm ở KDL. Lập luận đúng là "không còn server sống phải vá bảo mật".

---

## 5. Có thể demo gì trong hackathon

| | K1 | K3 |
|---|---|---|
| Demo | 3–5 mô phỏng PhET Flash chạy lại trong trình duyệt, đặt cạnh bản HTML5, có thẻ độ trung thực, có gói tải về | Một app nghiên cứu: giao diện cũ (bản chụp) cạnh truy vấn chạy trong trình duyệt trên cùng dữ liệu |
| Điều kiện trước khi xây | Phép thử residue (D2) trong ngày 1–2 | Tìm được app có quyền trong 0,5 ngày |
| Kill rule | Cuối ngày 2 chưa có hiện vật nào chạy được thì hạ phạm vi | Không có app thì dừng nhánh |
| Loại trừ | Java tự host, phần mềm OS cũ, upload công khai, crawler, AI tự sinh nội dung lịch sử | MySQL/Postgres trực tiếp, app nhiều người dùng, converter tổng quát |

---

## 6. Điểm theo rubric và độ chắc chắn

| | K1 | K2 | K3 |
|---|---|---|---|
| Tổng (0–100) | **62,0** | 52,0 | **60,0** |
| Qua cổng theme (≥ 3) | Có (5) | Sát nút (3, tin cậy thấp) | Có (3) |
| Đứng đầu khi xáo trọng số ngẫu nhiên | 68% | 0% | 32% |

- **K1 và K3 không tách được bằng bằng chứng hiện có.** Khoảng cách 2 điểm nhỏ hơn độ bất định, và chỉ một người chấm.
- K1 thắng nhờ theme, demo và tính khả thi. K3 thắng ở nhu cầu và tính bền vững.
- Nếu giảm một nửa trọng số theme, K3 vượt lên.

Chi tiết: [`concept-scores.json`](../coordinator/analysis/concept-scores.json).

**Hai lỗ hổng chung mà không khái niệm nào lấp được trước hạn nộp:**

1. Chưa có bằng chứng hành vi rằng người khám phá sẽ dùng một nền tảng mới (`B-C26`).
2. Chưa có ai được ghi nhận trả tiền cho một công cụ bảo tồn (H0 từ Task B vẫn đứng).

AI ở cả ba khái niệm là trợ giúp có người duyệt, **không chịu tải**. Đây là đánh đổi có chủ ý để giữ tính xác thực, nhưng có thể làm điểm Technical Implementation thấp hơn.

---

## 7. Bài học AI Engineering của chu kỳ này

Số liệu: [`execution-log.md`](../coordinator/execution-log.md).

- **Chuyên môn hóa và trùng lặp [đo được, giới hạn].** Số URL dùng chung giữa các agent đã thấp từ Phase 3 (2–4) và vẫn thấp ở đây (1–3). Chỉ số này **không chứng minh** chuyên môn hóa giảm trùng lặp. Trùng lặp ở Phase 3 nằm ở mức tình huống (Cohost, Mukurtu), còn ở đây chỉ còn một tình huống chung (Conifer đóng cửa).
- **Phản biện chéo tạo ra bằng chứng mới [đo được].** Giấy phép PhET (`B-C47`), backend chạy trong trình duyệt (`C-S2-C4`), file WACZ trên archive.org không có header CORS (`C-S2-C3`), và việc hạ mốc chi phí 7.953 USD. K1 và K3 tồn tại **nhờ** Stage 2.
- **Kiểm nhãn yếu hơn khi chuyên môn hóa [suy luận].** Agent A chỉ tự hạ 2 nhãn (Task B: 24/27), vì reviewer khác miền khó kiểm nguồn di sản của A.
- **Quota là rủi ro vận hành [đo được].** Codex còn 7% quota tuần. Phiên tự đổi model sang `gpt-6-luna`, và brief không được gửi. Agent C được thay bằng Claude cho Stage 2, nên Stage 2 chỉ còn hai họ model, và tác giả gốc không bảo vệ được báo cáo của mình.
- **Token và thời gian [đo được]:**
  - Stage 1: B 4,86M đầu vào / 58k đầu ra, 8,5 phút; C (`gpt-6.1-sol` high) 4,41M / 52k, 20,5 phút; A ~11 phút, không đo được token.
  - Stage 2: B 3,81M / 28k; C′ 4,13M / 47k.
- **An ninh [đo được]:** kiểm tra toàn vẹn sạch ở cả hai stage. Có một phiên Claude khác của anh/chị (đẩy repo lên GitHub) chạy song song trong cùng workspace. Kiểm tra theo checksum không phân biệt được ai sửa file, nên Coordinator đã đối chiếu transcript.

---

## 8. Nguồn gốc

| Loại | Đường dẫn |
|---|---|
| Nhiệm vụ nguyên văn và quyết định | [`prompts/mission-instructions.md`](../prompts/mission-instructions.md) |
| Báo cáo chuyên môn (Stage 1, khóa hash) | [`agent-a/heritage-and-experience.md`](../agent-a/heritage-and-experience.md) · [`agent-b/business-and-sustainability.md`](../agent-b/business-and-sustainability.md) · [`agent-c/technical-architecture.md`](../agent-c/technical-architecture.md) |
| Phản biện chéo (Stage 2) | [`cross-review/`](../cross-review/) |
| Khái niệm sản phẩm và đánh đổi kiến trúc | [`product-concepts.md`](../coordinator/product-concepts.md) · [`architecture-tradeoffs.md`](../coordinator/architecture-tradeoffs.md) |
| Nhật ký kỹ thuật | [`execution-log.md`](../coordinator/execution-log.md) |
