# R2 Cross-Review — W2 đánh giá K4 (`RUN/k4/findings.md` & `RUN/k4/challenges.md`)

Ngày thực hiện: 2026-11-29 · Người viết: W2 · Mục tiêu: `RUN/k4/findings.md`, `RUN/k4/challenges.md`.

---

## Phần 1: Đánh giá các ý tưởng REVIVE / WEAK trong `RUN/k4/findings.md`

### 1.1 `A-P4 + O1-B` — Link "chết nhưng máy tưởng sống" (Apple Support Community 20/11/2026)
- **Phán quyết gốc của K4:** `REVIVE có điều kiện` (hẹp), điểm `3 / 3 / 3 / 2 / 3`.
- **Kill test (kiểm tra đối chứng mới 2025–2026):**
  1. **Xác nhận sự kiện Apple 20/11/2026:** Chạy `curl -sIL https://discussions.apple.com/thread/255000000` trả về `HTTP/1.1 301 Moved Permanently` → `Location: https://support.apple.com` → `HTTP/1.1 200 OK` (**ĐÃ XÁC MINH** 2026-11-29). K4 đúng hoàn toàn về hiện tượng 301→200 sống giả.
  2. **Phát hiện đối thủ cùng cuộc thi Kiroween nặng hơn K4 ghi nhận:** Ngoài `Necrolink` (Kiroween 2026), `Deadlink` và `Echo's of the Dead Web` (Kiroween 2025), tìm kiếm Devpost Kiroween cho thấy còn có thêm **ít nhất 3 dự án link-rot + Wayback khác**:
     - **`Séance`** (*snippet-only*, Devpost Kiroween): quét tài liệu/URL tìm link chết, phân biệt link chết thật với site chặn bot, và xuất link đã viết lại trỏ tới snapshot Wayback khỏe mạnh.
     - **`Lychgate`** (*snippet-only*, Devpost Kiroween): phân loại nguyên nhân link chết (hết hạn domain, **content drift**, chặn bot) và khôi phục qua Wayback.
     - **`Gravekeeper`** (*snippet-only*, Devpost Kiroween): duyệt repo tìm và báo cáo link hỏng.
     *(Lưu ý nhãn: thông tin `Séance`/`Lychgate`/`Gravekeeper` lấy từ tóm tắt tìm kiếm Google/Devpost vì Devpost chặn fetch trực tiếp, nên chỉ ở mức **SUY LUẬN / snippet-only**.)*
  - **Ý nghĩa kill test:** Hai góc mà K4 cho là "chỗ trống còn lại" — (i) phát hiện `content drift`/chặn bot và (ii) xuất bản sửa trỏ Wayback cho tài liệu — đều đã xuất hiện ngay trong chính cuộc thi Kiroween (`Séance`, `Lychgate`, `Necrolink`).
- **Rescue test (điểm cộng K4 có thể bị đánh giá thấp):**
  - Sự kiện `discussions.apple.com` đóng ngày **20/11/2026** là sự cố mới tinh (9 ngày trước), tạo ra một bộ kiểm thử thực tế cực rõ ràng (có mốc cắt ngày 10/11/2026 để lọc snapshot *trước* ngày redirect). Nếu kết hợp thêm bước **chủ động lưu bản sống của link SPA** (như `C15` của W1) thay vì chỉ đợi link chết rồi mới tìm Wayback, câu chuyện sẽ khác hẳn `Necrolink`.
- **Phán quyết sau R2:** **DOWNGRADE** từ `REVIVE có điều kiện` xuống **`WEAK`**. Lý do: dù sự kiện Apple 20/11/2026 là **ĐÃ XÁC MINH**, việc nộp thêm một công cụ Wayback link-rot vào cùng cuộc thi đã có `Necrolink`, `Séance`, `Lychgate`, `Gravekeeper`, `Deadlink` khiến tiêu chí Innovation (20%) và Presentation (20%) gặp rủi ro bão hòa rất cao.

### 1.2 `C20 + C25` — Thẻ mục lục thư viện (biến thể: trích chú thích tay & dấu kiểm duyệt bị mất)
- **Phán quyết gốc của K4:** `WEAK`, điểm `3 / 3 / 3 / 2 / 3`.
- **Kill test:**
  - Tìm kiếm bộ dữ liệu mở cặp `(ảnh thẻ mục lục + bản ghi MARC)` trên Hugging Face / Zenodo / GitHub: thấy `cdlib/marc-match-ai` (khớp bản ghi MARC) và nghiên cứu LIBER 2025–2026 *"Transforming legacy card catalogs with AI"*, nhưng **không tìm thấy bộ dữ liệu công khai có sẵn cặp thẻ↔MARC** để chứng minh tự động phần "thông tin bị mất".
- **Rescue test:**
  - Nỗi đau tại Berlin SBB tháng 02/2026 (`rbb24.de`) là có thật và có ngày. Nếu làm demo 4 ngày, đội thi có thể tự gán nhãn ~30–50 thẻ CC0 từ `biglam/bpl-card-catalog` để so *raw Tesseract OCR* (đã có sẵn trong dataset) với *VLM trích tách riêng lớp chú thích tay/dấu biên mục*, không nhất thiết phải có file MARC đối chiếu. Tuy nhiên, thiếu MARC vẫn làm yếu lập luận "chứng minh bản ghi online bỏ sót".
- **Phán quyết sau R2:** **AGREE (`WEAK`)**. Đánh giá của K4 rất chính xác và trung thực.

*(Các ý `C21`, `C22`, `C24`, `C40` trong K4 đều là `STAY DEAD` với bằng chứng rõ ràng, đặc biệt `C24` có bằng chứng LOC tự tái xử lý OCR 04/2025 — đồng ý giữ `STAY DEAD`.)*

---

## Phần 2: Đánh giá trên toàn bộ kết quả R1 (W1, W2, W3, K4)

### 2.1 Phép thử kết hợp (Combination test — tối đa 2 tổ hợp)

1. **Tổ hợp 1: `A-P4/O1-B` (Cứu link 301→root / soft-404) + `C15` (Đóng gói SPA có phiên đăng nhập thành HTML + `.wacz` không cần CLI)**
   - **Một người dùng rõ ràng:** Người duy trì tài liệu kỹ thuật / moderator diễn đàn (Stack Exchange, GitHub README, blog kỹ thuật) thường xuyên trích dẫn các trang web động và thread hỗ trợ.
   - **Một luồng giải quyết nhiều vấn đề hơn:** Khi quét một tài liệu Markdown/HTML, công cụ làm hai việc trong một lần chạy: (a) với link đã chết hoặc bị `301→trang chủ` (như `discussions.apple.com`), tìm bản Wayback **chụp trước ngày chết**, kiểm khớp tiêu đề và xuất diff sửa bài; (b) với link SPA **vẫn còn sống** nhưng mong manh, chụp ngay một gói `.html` tự mở + `.wacz` cục bộ bằng GUI (không cần CLI) để lưu phòng ngừa.
   - **Demo 4 ngày không phần cứng:** Đưa 1 bài viết chứa cả link `discussions.apple.com` (chết thầm 301→200) lẫn link trang tài liệu SPA đang sống. Chạy `lychee` / `ArchiveWeb.page` riêng lẻ → bỏ sót link Apple hoặc bắt click tay; chạy công cụ gộp → vá link chết bằng Wayback + tạo gói `.wacz` phòng hờ cho link sống.
   - **Rủi ro chính:** Phần vá link chết vẫn bị so sánh trực diện với `Necrolink`/`Séance`/`Lychgate` tại Kiroween 2026; nếu phần GUI `.wacz` không đủ nổi bật, giám khảo vẫn thấy giống một wrapper.

2. **Tổ hợp 2: `C31` (Chuyển mã Office tại chỗ giữ công thức) + `C32` (Phục hồi PDF/văn bản legacy đa chữ viết cho RAG)**
   - **Một người dùng rõ ràng:** Kỹ sư dữ liệu / nhân viên lưu trữ khu vực Nam & Đông Nam Á xử lý kho tài liệu hành chính hỗn hợp (`.doc`, `.xls`, `.pdf`).
   - **Demo 4 ngày không phần cứng:** Một thư mục hỗn hợp gồm file `.xlsx` có công thức + TCVN3 và PDF Kruti Dev/TCVN3 thiếu `/ToUnicode` → đưa qua `viparse` (mất công thức `.xlsx`, chỉ làm tiếng Việt) và `Docling` (ra mojibake trên PDF) vs công cụ gộp giữ công thức `.xlsx` và xuất Markdown/PDF/A sạch.
   - **Rủi ro chính:** Đã lộ rõ ở R1 — VLM-OCR (`DeepSeek-OCR 2`, `Surya`) năm 2026 đã giải tốt phần PDF, còn nhu cầu bảo toàn công thức `.xls` thiếu bằng chứng người dùng thật năm 2025–2026 (Q2 yếu).

*(Loại bỏ các kiểu ghép rời rạc khác như `CS1 + C11` hay `A-P2 + C17` vì khác hoàn toàn người dùng và chỉ là gom tính năng.)*

### 2.2 Ý tưởng Top 1 cho Kiroween (trên toàn bộ R1)

- **Lựa chọn thẳng thắn:** **None (Không có ý tưởng nào trong ~35 ý tưởng bị loại thực sự đủ mạnh để khuyến nghị làm bài thi chính cho Kiroween 2026).**
  - Lý do: Toàn bộ các ý tưởng còn sót lại (`WEAK`) đều vấp một trong hai tường cứng: (1) **đụng đối thủ cùng giải hoặc ra mắt nửa cuối 2026 quá sát** (`A-P4/O1-B` đụng `Necrolink`/`Séance`/`Lychgate`; `A-P2` đụng `PageGuide` 09/2026 & `Pagewalk` 04/2026; `CS1` đụng `audiojs` v0.3.1 23/11/2026; `CS2` đụng `Tape Loader` 25/11/2026), hoặc (2) **thiếu bằng chứng người dùng khổ năm 2025–2026 / bị VLM-OCR thay thế** (`C31`, `C32 đa chữ viết`, `C20`).
- **Nếu bắt buộc phải chọn 1 phương án dự phòng tốt nhất trong số các ý yếu:** **Tổ hợp `A-P4/O1-B + C15` (tập trung ca `discussions.apple.com` 20/11/2026 + lưu phòng ngừa SPA ra `.wacz`/HTML)**. Đây là hướng duy nhất có **sự kiện thật vừa xảy ra 9 ngày trước** (`HTTP 301 → support.apple.com` đã kiểm chứng trực tiếp) và mở rộng được khỏi khuôn "chỉ tra Wayback" của `Necrolink`/`Séance` bằng vế bảo toàn chủ động trước khi link chết — với điều kiện **phải qua phép thử 50 link Apple đạt ≥80% snapshot trước 10/11/2026** trong 1 giờ đầu.
