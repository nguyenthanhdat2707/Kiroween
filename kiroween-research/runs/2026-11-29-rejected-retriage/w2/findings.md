# W2 Findings — Legacy Text Encodings & Feeds (Kiroween Rejected Ideas Re-triage)

Ngày thực hiện: 2026-11-29 · Phạm vi: `C30`, `C31`, `C32` (+ biến thể đa chữ viết), `A-P1`, `C-P1`.

---

## 1. Bảng kết luận

| Mã | Biến thể sắc nét hơn | Q1 (Chỗ yếu đối thủ) | Q2 (Ai bị khổ 2025–2026) | Q3 (Demo 4 ngày, không phần cứng) | Phán quyết | Điểm 5 tiêu chí Kiroween (1–5: Impact / Tech / Design / Innovation / Presentation) |
|---|---|---|---|---|---|---|
| **C30** | Giữ nguyên: chuyển mã đoạn chữ dán tay TCVN3/VNI/VIQR → Unicode | ◐ `UniTextKit` (2026-11) bắt chọn tay, lỗi khi trộn bảng mã, không phục hồi chữ hoa `.Vn…H`; `ftfy` không hỗ trợ TCVN3/VNI (`W2-C2`, `W2-C11`) | ✗ Không có bằng chứng người dùng khổ vì thiếu chỗ dán text năm 2025–2026 | ✅ Dễ làm | **STAY DEAD** | **1 / 2 / 2 / 1 / 2** — Impact 1 (ngách quá hẹp); Tech 2 (bảng ánh xạ đơn giản); Design 2 (chỉ ô dán chữ); Innovation 1 (trùng `UniKey`/`UniTextKit`); Presentation 2 (demo kém ấn tượng) |
| **C31** | Chuyển mã hàng loạt `.doc`/`.xls`/`.docx`/`.xlsx` **tại chỗ**, giữ nguyên công thức Excel, header/comment và bảng biểu | ✅ `TrizenX/viparse` (2026-10) chỉ xuất Markdown/JSON cho RAG, không sửa file Office tại chỗ; `UnicodeConverter` là Java/.NET cũ, tự cảnh báo lỗi/chậm với nhiều text box (`W2-C1`, `W2-C3`) | ? Tìm kiếm chỉ ra hướng dẫn dùng UniKey/A-Tools/VBA, chưa thấy thread người dùng 2025–2026 than phiền bảo toàn công thức Excel khi chuyển TCVN3 | ✅ Tạo file `.xls`/`.xlsx` mẫu có công thức + TCVN3 | **WEAK** | **2 / 3 / 2 / 2 / 2** — Impact 2 (chỉ Việt Nam, nhu cầu mới suy luận); Tech 3 (xử lý OOXML/OLE2 + công thức); Design 2 (tiện ích batch); Innovation 2 (cải tiến `UnicodeConverter`); Presentation 2 (khó tạo cao trào) |
| **C32 (Việt) → Biến thể đa chữ viết** | **Multi-Script Legacy-Font PDF & Document Resurrection**: phát hiện mojibake âm thầm đa chữ viết (Việt TCVN3/VNI + Ấn Độ Kruti Dev/Chanakya/TSCII + Khmer Limon + Myanmar Zawgyi + Bangla SutonnyMJ) trong PDF thiếu `/ToUnicode` CMap & tài liệu hỗn hợp → phục hồi Unicode NFC + xuất RAG Markdown & PDF/A tìm kiếm được (kèm VLM/OCR fallback) | ✅ `Docling`/`Unstructured`/`pdf.js` trả mojibake âm thầm (`0.008` diacritic accuracy ở `viparse-corpus`; `pdf.js#19907` 2025-05); `viparse` (5★) chỉ làm tiếng Việt & cảnh báo khi PDF subset không tên font; các công cụ Indic/Khmer/Bangla (`legacy-font-converter` 1★, `limon_unicode_converter` 6★, `indianlanguageconverter` 0★) đều đơn ngữ, rời rạc hoặc chỉ dán chữ (`W2-C1`, `W2-C6`, `W2-C7`, `W2-C8`) | ◐/✅ Bằng chứng kỹ thuật 2025–2026 rõ (`pdf.js#19907` 2025-05, `pdf-tounicode-fix` 2026-08, `xberg#2536` Khmer 2026-11, `viparse-corpus` 2026, Meta ngừng chuyển Zawgyi 06/2025). *Rủi ro:* repo ngách này đều 0–6★, chưa chứng minh sẵn sàng trả tiền | ✅ PDF tổng hợp không `/ToUnicode` + tập public-domain `viparse-corpus` (MIT) → đặt cạnh `pypdf`/`Docling`/`ftfy` | **REVIVE** *(chỉ ở biến thể đa chữ viết; bản Việt-only là WEAK)* | **4 / 4 / 3 / 4 / 4** — Impact 4 (phủ tài liệu Nam/Đông Nam Á cho RAG & lưu trữ); Tech 4 (sửa `/ToUnicode` + đa bảng mã + Kiro spec + VLM/OCR fallback); Design 3 (chưa nổi bật nếu chỉ CLI/UI thường); Innovation 4 (hợp nhất đa chữ viết & sửa âm thầm cho RAG); Presentation 4 (demo side-by-side RAG thất bại vs thành công rất rõ) |
| **A-P1** | Yahoo! Pipes → pipeline trực quan + bộ trích tự sửa | ◐ `n8n` + Firecrawl/Jina AI + tính năng Self-healing và `changedetection.io` + LLM đã làm trích xuất tự sửa; **tiền lệ chí mạng:** `GhostPipes` thắng Kiroween 2025 với đúng ý tưởng "Yahoo Pipes Reborn with AI" (`W2-C4`) | ? Chưa có bằng chứng khoảng trống cụ thể mà `n8n` + `changedetection.io` không giải được | ✅ Dễ làm | **STAY DEAD** | **2 / 3 / 3 / 1 / 2** — Impact 2 (trùng `n8n`); Tech 3 (canvas + LLM); Design 3 (node UI); Innovation 1 (`GhostPipes` đã thắng Kiroween 2025); Presentation 2 (bị so sánh trực diện tiền lệ) |
| **C-P1** | Google Reader → gom/khử trùng sự kiện đa nguồn (cross-source event dedup) | ✅ `RSSNext/Folo` (39.390★) còn Issue #780 mở về tự xóa bài trùng; `Feedly Pro+` thu $144/năm; `NewsBlur` lệch đồng bộ web/mobile (`W2-C10`). **Nhưng tiền lệ chí mạng:** `Watcher` (`Virgo-Alpha/Watcher`) đã nộp đúng hạng mục Resurrection Google Reader ở Kiroween 2025 (`W2-C5`) | ◐ User `Folo` mở #780/#4393; user `r/rss` phàn nàn giá Feedly/Inoreader và thiếu RSS Reddit | ✅ 30–50 bài RSS công khai | **WEAK / STAY DEAD** *(cho Kiroween)* | **2 / 3 / 3 / 1 / 2** — Impact 2 (`Folo`/`Inoreader`/`Feedly` quá mạnh); Tech 3 (embedding/clustering); Design 3 (3-column reader); Innovation 1 (`Watcher` đã nộp Kiroween 2025); Presentation 2 (khó vượt cái bóng `Watcher` + `Folo`) |

---

## 2. Phân tích chi tiết từng ý tưởng

### C30 — Chuyển mã đoạn chữ TCVN3 / VNI / VIQR → Unicode
- **Đối thủ mạnh nhất (2025–2026):**
  - `UniKey Toolkit` (Windows, chuẩn phổ biến nhất tại Việt Nam).
  - `UniTextKit` (`https://unitextkit.top/en/vietnamese-encoding-converter/`, cập nhật `2026-11-01`, **ĐÃ XÁC MINH** `W2-C2`): chạy hoàn toàn trên trình duyệt.
  - `TrizenX/viparse` (`viparse.fix()` và MCP tool `repair_garbled_vietnamese`, MIT, 2026-10, **ĐÃ XÁC MINH** `W2-C1`).
  - `u-convert` / `vietnamese-conversion` trên GitHub.
- **Chỗ yếu cụ thể (Q1):** `UniTextKit` giới hạn 200.000 ký tự UTF-16, bắt chọn tay nguồn/đích, không tự tách văn bản trộn nhiều bảng mã, và không phục hồi chữ hoa `.Vn…H` bị mất. `ftfy` không hỗ trợ TCVN3/VNI (`W2-C11`).
- **Ai bị khổ (Q2):** Không tìm thấy bằng chứng người dùng năm 2025–2026 gặp bế tắc khi chuyển mã *đoạn text dán tay* (vốn đã được UniKey/web converter xử lý).
- **Kế hoạch demo không phần cứng & nguồn dữ liệu (Q3):** Dán text TCVN3/VNI hỗn hợp; dữ liệu tự tạo. Tuy nhiên không đủ sức nặng để thi riêng.
- **Rủi ro lớn nhất:** Bị giám khảo đánh giá là tiện ích nhỏ đã có quá nhiều công cụ miễn phí.
- **Phép thử rẻ nhất đổi phán quyết:** Tìm ≥3 thread 2025–2026 chứng minh người dùng bỏ cuộc với UniKey/UniTextKit vì text trộn mã mà `viparse.fix()` cũng hỏng (ước tính 1 giờ; khó xảy ra).

### C31 — Chuyển mã hàng loạt file Word / Excel / HTML cũ sang Unicode
- **Đối thủ mạnh nhất (2025–2026):**
  - `TrizenX/viparse` (tạo 2026-06-30, push 2026-10-24, 5★, MIT, **ĐÃ XÁC MINH** `W2-C1`): hỗ trợ `.doc`, `.xls`, `.ppt`, `.docx`, `.xlsx`, `.pptx`, RTF, PDF nhưng **chỉ xuất text/Markdown/JSON cho RAG**, không ghi lại file Office giữ nguyên định dạng.
  - `UnicodeConverter` (`vietunicode.sourceforge.net`, **ĐÃ XÁC MINH** `W2-C3`): công cụ Java/.NET cũ, tự ghi cảnh báo lỗi/chậm khi file Word có nhiều text box.
  - Add-in Excel (`A-Tools`, `Uconvert`, VBA macro).
- **Chỗ yếu cụ thể (Q1):** Có khoảng trống thật giữa `viparse` (chỉ trích xuất RAG) và `UnicodeConverter` (Java/.NET cũ kỹ, hay lỗi text box) trong bài toán **chuyển đổi tại chỗ giữ nguyên công thức Excel, bảng biểu, header/footer/comment**.
- **Ai bị khổ (Q2):** **CHƯA ĐẠT.** Tìm kiếm tiếng Việt 2025–2026 chỉ ra các bài hướng dẫn dùng UniKey/A-Tools/VBA, chưa tìm được ca người thật (văn thư, kế toán, cơ quan lưu trữ) kêu cứu công khai trong 2025–2026 về mất công thức/text box khi chuyển batch `.doc`/`.xls`.
- **Kế hoạch demo không phần cứng & nguồn dữ liệu (Q3):** Tạo 5 file `.doc`/`.xls`/`.xlsx` chứa công thức `SUM`/`IF`, comment, header dùng `.VnTime` + `VNI-Times` trộn lẫn. Chạy side-by-side: `viparse` mất hết công thức/layout (chỉ ra Markdown), `UnicodeConverter` lỗi/bỏ qua → công cụ mới xuất `.xlsx`/`.docx` Unicode giữ nguyên công thức.
- **Rủi ro lớn nhất:** Quy mô người dùng hẹp (chỉ Việt Nam) và Q2 chưa có bằng chứng hành vi năm 2025–2026.
- **Phép thử rẻ nhất đổi phán quyết:** Chạy `UnicodeConverter` trên 5 file `.doc`/`.xls` thật có text box + công thức + bảng mã trộn (~2 giờ) để đo tỷ lệ hỏng thực tế, và hỏi 2–3 kế toán/văn thư.

### C32 & Biến thể mở rộng — Multi-Script Legacy-Font PDF & Document Resurrection
*(Gộp phần lõi giá trị của C30 + C31 + C32 và mở rộng ra đa chữ viết Nam/Đông Nam Á)*

- **Tại sao không giữ C32 chỉ riêng tiếng Việt?**
  `TrizenX/viparse` (2026, MIT) đã giải quyết phần lớn bài toán tiếng Việt cho RAG (`0.986` diacritic accuracy trên 96 tài liệu, `0.973` trên 3 bản scan thật, **ĐÃ XÁC MINH** `W2-C1`). Nếu chỉ làm cho tiếng Việt, sản phẩm đụng trực diện `viparse` và tầm ảnh hưởng quốc tế thấp.
- **Đối thủ mạnh nhất ở biến thể đa chữ viết (2025–2026):**
  - **Parser PDF/RAG tổng quát (`Docling`, `Unstructured`, `pypdf`, `pdf.js`):** Phụ thuộc `/ToUnicode` CMap; khi thiếu/hỏng CMap hoặc dùng font legacy ánh xạ lên ASCII, chúng trả về **mojibake âm thầm** không báo lỗi (`W2-C7`, `W2-C8`).
  - **Sửa mojibake tổng quát (`ftfy`):** Chỉ sửa lỗi giải mã Unicode sai (UTF-8 đọc nhầm CP1252/CP1258), bất lực trước font legacy ánh xạ ASCII (`W2-C11`).
  - **Công cụ từng chữ viết rời rạc:**
    - Việt: `TrizenX/viparse` (5★, 2026-10, chỉ tiếng Việt, **ĐÃ XÁC MINH** `W2-C1`).
    - Bangla: `Abdur-Rahim-sheikh/legacy-font-converter` (1★, push 2024-12, chỉ Bangla SutonnyMJ/Nikosh, **ĐÃ XÁC MINH** `W2-C6`).
    - Khmer: `danhhong/limon_unicode_converter` (6★, push 2020-11, ngừng cập nhật, **ĐÃ XÁC MINH** `W2-C6`).
    - Ấn Độ: `deepakkamboj/indianlanguageconverter` (0★, push 2026-02, web dán chữ Kruti Dev/Chanakya/Preeti, không xử lý PDF/batch, **ĐÃ XÁC MINH**).
    - Myanmar: `DagonMetric` (Android app, cập nhật 09/2026) / `Rabbit-Converter` (thư viện theo ngôn ngữ, chỉ Zawgyi).
    - Sửa ToUnicode: `thomasSong03/pdf-tounicode-fix` (0★, push 2026-08, chỉ sửa chữ toán học thành Hangul).
- **Chỗ yếu cụ thể (Q1):** Không có công cụ nguồn mở hợp nhất nào vừa **(1) tự phát hiện mojibake âm thầm theo từng đoạn/span** trong PDF & Office đa chữ viết (Việt, Hindi, Khmer, Myanmar, Bangla), vừa **(2) phục hồi bằng bảng ánh xạ glyph/bảng mã hoặc VLM/OCR fallback khi thiếu `/ToUnicode`**, vừa **(3) xuất RAG Markdown sạch + PDF/A có lớp text tìm kiếm được**.
- **Ai bị khổ (Q2):**
  - Kỹ sư làm RAG/search & lưu trữ số tại Nam/Đông Nam Á: `viparse-corpus` (2026) chứng minh parser chuẩn chỉ đạt `0.008` độ chính xác dấu tiếng Việt (`W2-C8`); `mozilla/pdf.js#19907` (2025-05) lỗi chữ dịch ASCII trên PDF (`W2-C7`); `xberg-io/xberg#2536` (2026-11) lỗi OCR tiếng Anh ghi đè lớp chữ Khmer (`W2-C7`); Meta ngừng chuyển đổi tự động Zawgyi↔Unicode từ 26/06/2025 khiến kho dữ liệu Myanmar cũ tiếp tục lỗi hiển thị (**SUY LUẬN**, `W2-C9`).
  - *Thừa nhận trung thực:* Mức độ quan tâm trên GitHub của từng công cụ đơn lẻ hiện rất thấp (0–6★), nên sức hút phụ thuộc vào việc định vị đúng bài toán **"Làm sạch tài liệu legacy đa chữ viết cho AI/RAG & lưu trữ"** thay vì "công cụ đổi font".
- **Kế hoạch demo không phần cứng & nguồn dữ liệu (Q3):**
  - **Dữ liệu hợp lệ:** Tập public-domain từ `TrizenX/viparse-corpus` (Việt) + tự tạo PDF không `/ToUnicode` CMap (nhúng font legacy mã mở/tự do như `.VnTime`, `Kruti Dev 010`, `Limon`, `Zawgyi-One`) với ground truth Unicode biết trước.
  - **Demo side-by-side (30 giây):** Đưa cùng bộ PDF đa chữ viết vào `pypdf`/`Docling` + `ftfy` → ra rác ký tự, RAG vector search tìm 0 kết quả. Đưa vào **hệ thống của mình** → phát hiện từng vùng chữ viết/bảng mã hỏng → phục hồi Unicode NFC 95–99%+ (đo `diacritic_accuracy` & `syllable_accuracy`), trả lời đúng câu hỏi RAG và xuất PDF/A tìm kiếm được.
- **Rủi ro lớn nhất:** Bảng ánh xạ cho Indic (Kruti Dev/Chanakya có nhiều quy tắc sắp xếp lại dấu phụ/nguyên âm *matra*) và Khmer Limon phức tạp hơn TCVN3; nếu làm quá nhiều chữ viết trong 4 ngày dễ bị hổng độ chính xác. Cần khóa cứng phạm vi demo 3–4 chữ viết có thư viện đối chứng tốt (Việt TCVN3/VNI + Myanmar Zawgyi + Khmer Limon + Hindi Kruti Dev).
- **Phép thử rẻ nhất đổi phán quyết:** Dựng prototype Python 1 ngày chạy trên 4 PDF tổng hợp (Việt, Hindi, Khmer, Myanmar) thiếu `/ToUnicode` và đo tỷ lệ khôi phục so với `Docling` + `ftfy`; nếu không vượt ngưỡng ≥90% `syllable_accuracy` trên ít nhất 3/4 chữ viết thì thu hẹp hoặc dừng.

### A-P1 — Yahoo! Pipes → Visual Explainable Pipelines & Self-Repairing Extractors
- **Đối thủ mạnh nhất (2025–2026):**
  - **`GhostPipes` (Kiroween 2025 Winner):** Mô tả chính xác là *"Yahoo Pipes Reborn with AI Intelligence"* — kéo thả node, nối ống trực quan, AI gợi ý & khớp mẫu thông minh (`W2-C4`, **TRANH CÃI** do mới đọc từ tóm tắt tìm kiếm Devpost).
  - **`Watcher` (`Virgo-Alpha/Watcher`, Kiroween 2025):** Dùng LLM chuyển mô tả tự nhiên thành selector Playwright tự trích xuất (`W2-C5`, **ĐÃ XÁC MINH**).
  - **`n8n` + Firecrawl / Jina AI + `changedetection.io`:** Đã tích hợp trích xuất ngữ nghĩa bằng LLM (không phụ thuộc CSS selector cứng) và trợ lý `Self-healing` tự sửa workflow lỗi.
- **Chỗ yếu cụ thể (Q1):** Không tìm thấy khoảng trống rõ ràng mà `n8n + Firecrawl` hoặc `GhostPipes` chưa làm.
- **Ai bị khổ (Q2):** Chưa có bằng chứng người dùng cần thêm một bản sao Yahoo! Pipes mới ngoài `n8n` và `GhostPipes`.
- **Rủi ro lớn nhất:** Đụng trực diện nhà vô địch Kiroween 2025 (`GhostPipes`). Giám khảo sẽ chấm Innovation = 1.
- **Phép thử rẻ nhất đổi phán quyết:** Mở trực tiếp trang Devpost của `GhostPipes` trên trình duyệt người dùng; chỉ mở lại nếu `GhostPipes` thực chất không có bộ trích tự sửa hay pipeline giải thích được (xác suất rất thấp).

### C-P1 — Google Reader → Cross-Source Event Deduplication
- **Đối thủ mạnh nhất (2025–2026):**
  - **`Watcher` (`Virgo-Alpha/Watcher`, Kiroween 2025 Resurrection):** Đã tái hiện đúng giao diện 3 cột Google Reader (J/K/M/S, folders, unread, stars) + biến trang SPA thành RSS (`W2-C5`, **ĐÃ XÁC MINH**).
  - **`RSSNext/Folo` (39.390★, push 2026-11-23, **ĐÃ XÁC MINH**):** Trình đọc RSS AI mã nguồn mở, có tóm tắt, dịch đa ngôn ngữ, gom nhóm AI.
  - **`Feedly Pro+` ($144/năm) & `Inoreader Pro` & `NewsBlur`:** Feedly có AI dedup (>85% trùng lặp) và tìm kiếm đa ngôn ngữ 15 thứ tiếng; Inoreader có bộ lọc trùng theo luật; NewsBlur có story clustering.
- **Chỗ yếu cụ thể (Q1):** `Folo` vẫn còn Issue #780 mở từ 10/2024 về tự động xóa bài trùng tiêu đề/nội dung (`W2-C10`); `Feedly Pro+` đắt ($144/năm). Tuy nhiên, `Watcher` đã dùng đúng chủ đề "Resurrection Google Reader" tại Kiroween 2025.
- **Ai bị khổ (Q2):** User `Folo` (#780, #4393) và người dùng `r/rss` than phiền paywall $144/năm.
- **Kế hoạch demo không phần cứng & nguồn dữ liệu (Q3):** Lấy 30–50 bài RSS công khai từ nhiều báo cùng đưa 1 sự kiện → gom nhóm & khử trùng.
- **Rủi ro lớn nhất:** Làm tính năng bổ sung cho `Folo` hoặc lặp lại `Watcher` tại Kiroween không đủ sức nặng Resurrection/Innovation để thắng giải.
- **Phép thử rẻ nhất đổi phán quyết:** Kiểm tra xem gom tin đa nguồn/đa ngôn ngữ có đủ tạo một sản phẩm khác biệt hoàn toàn với `Watcher` và `Folo` không (khó, vì `Feedly Leo` đã có).

---

## 3. Top picks trong phạm vi W2 (tối đa 2)

Chỉ có **1 ứng viên đạt ngưỡng REVIVE** từ phạm vi W2:

1. **Multi-Script Legacy-Font PDF & Document Resurrection** *(biến thể mở rộng của C32, gộp C30/C31)*
   - **Vì sao có thể cạnh tranh tại Kiroween:**
     - **Đúng tinh thần Resurrection (4–5/5):** Hồi sinh kho tài liệu thập niên 1990–2000 bị kẹt trong các font "hack bảng mã ASCII" đã chết (TCVN3, VNI, Kruti Dev, Limon, Zawgyi) thành dữ liệu sạch cho AI/RAG và lưu trữ số hiện đại.
     - **Tầm ảnh hưởng quốc tế (Potential Impact 4/5):** Thay vì chỉ giải quyết cho Việt Nam như C32 gốc, phiên bản đa chữ viết nhắm vào hàng tỷ tài liệu hành chính, tòa án, báo chí cũ ở Nam Á và Đông Nam Á (Ấn Độ, Myanmar, Campuchia, Bangladesh, Việt Nam).
     - **Demo side-by-side cực rõ (Presentation 4/5):** Đưa cùng 1 PDF không `/ToUnicode` vào `Docling`/`pypdf` → ra rác ký tự và RAG trả lời sai/trống; đưa vào hệ thống mới → phục hồi văn bản sạch + PDF/A tìm kiếm được + RAG trả lời đúng. Không cần phần cứng.
     - **Kiro fit tốt:** Đặc tả từng bảng mã/script bằng Kiro specs & steering docs, sinh bộ kiểm thử đối chứng tự động (như cách `viparse` dùng `test_skill.py`).

*(Không chọn ứng viên thứ 2 vì C30, C31, A-P1, C-P1 đều trượt cổng Q2 hoặc đụng tiền lệ trực tiếp Kiroween 2025.)*

---

## 4. Debate log & Failures

### Debate log
- Đã đọc `k4/signals.md`, `w1/signals.md`, `w3/signals.md` và ghi phản biện vào `RUN/w2/challenges.md`:
  - `→ K4-C2`: Phân tích điểm khác biệt giữa soft-404 audit nội bộ (`benhoyt/soft404`) và link chết dạng `redirect-to-root` trong bài viết/bookmark cũ (`discussions.apple.com`).
  - `→ W1-C5`: Xác nhận mô hình đụng tiền lệ Kiroween 2025 tương tự giữa `Faxi`/`BlueKai` (W1) và `GhostPipes`/`Watcher` (W2).
- Kiểm tra `orca orchestration check`: chưa có tin nhắn từ Coordinator tại mốc 09:29.

### Failures / Giới hạn kiểm chứng
- **Trang Devpost của `GhostPipes`:** `curl` tới `https://devpost.com/software/ghostpipes` chỉ trả về `<title>Devpost</title>` (trang động/chặn bot hoặc slug khác), chưa đọc được chi tiết từng node của `GhostPipes` trực tiếp từ trang gốc → giữ nhãn `TRANH CÃI` cho `W2-C4`.
- **Link `elevenmyanmar.com`:** URL đoán cho bài Meta ngừng hỗ trợ Zawgyi ngày 26/06/2025 trả về 404 → giữ nhãn `SUY LUẬN` cho `W2-C9`, không nâng lên `ĐÃ XÁC MINH`.
- **Prompt injection:** Không phát hiện dấu hiệu prompt injection trong các trang đã tải.


---

## Cập nhật sau COORD-W2-1 (2026-11-29T09:33+07:00)

Sau khi kiểm chứng 6 điểm phản biện từ Coordinator `COORD-W2-1` (giữ nguyên lịch sử phía trên, chỉ bổ sung đính chính và hạ phán quyết bên dưới):

1. **Điều chỉnh bằng chứng `pdf.js#19907` và `xberg#2536`:**
   - `pdf.js#19907` (2025-05-08) đóng `not_planned` (WONTFIX — `Snuffleupagus` xác nhận trình xem PDF/Adobe/PDFium không sửa PDF thiếu `/ToUnicode`, **ĐÃ XÁC MINH**). Giữ làm bằng chứng Q1.
   - `xberg#2536` (2026-11-05) đóng `completed` (**đã sửa upstream**, **ĐÃ XÁC MINH**). Loại khỏi danh sách bằng chứng Q2 còn hiệu lực.
2. **Đánh giá đối chứng OCR (render PDF → ảnh → OCR):**
   - Với PDF chữ rõ, **VLM-OCR** (`DeepSeek-OCR 2`, `Qwen-VL`, `Netra-OCR`), **Surya OCR** và **Google Cloud Document AI** năm 2026 đã vượt qua hoàn toàn rào cản thiếu `/ToUnicode` ở mọi chữ viết; ngay `viparse` cũng đo được Tesseract trên trang render đạt `0.990` `diacritic_accuracy`.
   - Ánh xạ bảng mã chỉ còn lợi thế ở **(a) file Office không phải ảnh** (giữ công thức Excel `.xls`/`.xlsx`) và **(b) chi phí/tốc độ ở quy mô 10.000+ trang** ($0 CPU so với GPU/API VLM). Với người dùng PDF thông thường, OCR hiện đại đã **"đủ tốt"**.
3. **Kiểm tra lại Q2 (bằng chứng người dùng phổ thông 2025–2026):**
   - Tìm kiếm lại trên Reddit, Stack Overflow, Super User, Quora (2025–2026) không tìm thấy ca người dùng phổ thông ngôi thứ nhất nào than phiền về `Kruti Dev`/`Chanakya`/`Bijoy`/`SutonnyMJ`/`TCVN3`/`VNI`/`Zawgyi`/`Limon` (chỉ có 1 thread Stack Overflow 04/2025 về `/ToUnicode`).
4. **Rút bỏ thông tin không nguồn & chấm lại điểm:**
   - **Rút bỏ** cụm *"hàng tỷ tài liệu"* (không có nguồn).
   - **Hạ điểm biến thể đa chữ viết C32:** từ `4 / 4 / 3 / 4 / 4` xuống **`2 / 4 / 3 / 3 / 3`** (Impact **2** vì mọi repo ngách chỉ 0–6★ và Q2 yếu; Innovation **3** vì VLM-OCR/Surya đã giải phần lớn bài toán PDF, chỉ còn ngách Office giữ công thức + batch chi phí $0).
   - **Hạ phán quyết biến thể đa chữ viết C32:** từ `REVIVE` → **`WEAK`**.
   - **Kết luận chung của phạm vi W2 sau hiệu đính:** **0 ý tưởng đạt `REVIVE`** (`C32 đa chữ viết` và `C31` là `WEAK`; `C30`, `A-P1`, `C-P1` là `STAY DEAD`).
5. **`GhostPipes`:** Vẫn chưa mở được URL trang dự án riêng trên Devpost để đọc danh sách node cụ thể; giữ nhãn **`TRANH CÃI`** cho `W2-C4`.
