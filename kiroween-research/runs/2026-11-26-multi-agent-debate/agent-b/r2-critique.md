# Phản biện Vòng 2 — Agent B

**Lập trường Vòng 2:** Giữ **NO-GO** cho giả thuyết đầy đủ **C** (`K3a | K3b | K1`); đánh giá **CONDITIONAL GO** cho **E1+ (Value-Driven Preservation)** khi giữ gọn ở cổng khai báo giá trị cốt lõi trước khi chọn `K3a / K3b / refuse`. Tôi nâng cấp `B-E1` thành **`B-E1+`** (tích hợp cổng giá trị cốt lõi E1+, đối chứng Wayback từ `C-E1`, xử lý giới hạn 100 MiB GitHub và kiểm E2 riêng cho Synergy).

---

## Phê bình Agent A (`A-E1` và `A-E2`)

1. **Sai sót kỹ thuật ở `A-C18` (Gzip/Brotli không giảm RAM):** A đề xuất nén Brotli/gzip `synergy.db` để giảm 1,72 GB RSS xuống ≤ 1 GB. Kiểm tra trực tiếp `w3/e5/report.md` cho thấy peak JS heap đạt 641,7 MB vì DB giải nén nằm đồng thời trong JS và Emscripten MEMFS (`B-C21`, ĐÃ XÁC MINH). Nén HTTP chỉ giảm băng thông tải, không giảm RAM sau giải nén; chỉ `VACUUM`, bỏ index hoặc cắt tập con mới giảm RAM.
2. **Nhầm mẫu thử ở `A-C17` (Kant DB đang sống):** A đề xuất thử `A-E1` trên Kant DB (`CC-BY-4.0`, 6 MB) làm app đã ngừng thứ hai. Tra `w2/results.csv` dòng 4 cho thấy Kant DB + SRC mới xuất bản 2026-09-15 và đang chạy tại `https://urncts.eu/` (`B-C22`, ĐÃ XÁC MINH). Kant chỉ dùng để hiệu chuẩn (`C-C24`), không chứng minh được khả năng hồi sinh app đã chết.
3. **Trộn ranh giới công cụ build (Kiro) với sản phẩm runtime (`A-C23`):** `A-E1` đặt Kiro hooks làm cổng chặn trong luồng pipeline của người dùng. Theo `rules.md` §4, Kiro specs/hooks là công cụ phát triển trong IDE; cổng kiểm tra tất định phải nằm trong mã CLI/app độc lập của pipeline (`B-C23`, SUY LUẬN).
4. **Điểm mạnh của A:** `A-C5` bắt đúng `php.setSpawnHandler()`; `A-C15`/`A-C22` đối chiếu chuẩn `PGlite`, `sql.js-httpvfs` và `container2wasm` (tra web xác nhận `qemu-wasm` thường cấp `-sTOTAL_MEMORY=2300MB`, khẳng định `A-E2` quá nặng cho 8 ngày); dùng 15 ca `w2/results.csv` kiểm router là rất thực tế.

---

## Phê bình Agent C (`C-E1` và `C-E2`)

1. **Quá lạc quan ở `C-C5` ("0 hunk mã app" qua `MySQL on SQLite`):** Mở trực tiếp `README.md` của `WordPress/sqlite-database-integration` (`packages/mysql-on-sqlite`) và `all.diff`: đúng là thư viện này (GPL-2.0) giả lập PDO MySQL và `REGEXP`/`SQL_CALC_FOUND_ROWS` (`C-C4`, ĐÃ XÁC MINH), nhưng **chưa hỗ trợ prepared statements, parameter binding, multi-statement**, và `C-C5` tự ghi `@TODO` ở bộ tái tạo `VIEW` (`B-C24`, ĐÃ XÁC MINH). Hơn nữa Synergy (CI 3.0-dev) dùng `dbdriver='sqlite3'`, chưa có bằng chứng chạy trực tiếp `WP_MySQL_On_SQLite` với 0 hunk sửa driver.
2. **Phát hiện đắt giá ở `C-C7` và `C-C14`:** Tôi đã truy vấn trực tiếp Wayback CDX và xác nhận có các bản chụp HTTP 200 của `synergy.plantgenie.org/gene/details/*` từ 2019 đến `2020-11-28` (`B-C25`, ĐÃ XÁC MINH) — nguồn oracle gốc mà cả A, B, D đều bỏ sót (dù khả năng đọc HTML ổn định còn `CHƯA RÕ`). Đồng thời `C-C14` phát hiện `synergy.db` 211 MB vượt giới hạn 100 MiB/tệp của GitHub trái với `rules.md`.
3. **Xung đột giấy phép `C-C15`:** Kiểm tra npm xác nhận `@php-wasm/web-7-4@3.1.66` là `GPL-2.0-or-later`, còn CI 3.0-dev là `AFL-3.0/OSL-3.0` (`B-C26`, ĐÃ XÁC MINH). Nhét thêm `MySQL on SQLite` (`GPL-2.0`) vào mã PHP có rủi ro xung đột GPL-2.0 vs OSL-3.0; giữ tách rời runtime `php-wasm` sẽ an toàn hơn.
4. **Hạ thấp AI hơi cực đoan:** C chấm `real_value_of_ai = 1` cho `C-E1` vì tin `X1` (`MySQL on SQLite`) sẽ thay hoàn toàn vá mã. Nếu `X1` vướng VIEW/driver CI, AI đề xuất bản vá có oracle chặn vẫn có giá trị đo được.

---

## Phê bình Agent D (`D-E` và lập luận R1)

1. **Mâu thuẫn phán quyết `D-C21`:** D gọi C là `CONDITIONAL GO` với 5 điều kiện nặng trong khi tự chấm C chỉ `50,25/100` (thua Baseline A `60,75/100`) và nhận định C không kịp 8 ngày. Về bản chất lập luận của D là **NO-GO** cho C trước hạn 05/12.
2. **Quá bảo thủ ở `D-E`:** D cắt cả K3b lẫn app thứ hai, biến `D-E` thành "Baseline A kèm UI 3 bước" (`reusability = 2,5` D tự chấm thiếu bằng chứng khi vẫn `n=1`). Điều này làm yếu điểm *Innovation* so với `B-E1+`.
3. **Điểm sắc bén của D:** `D-C2` chỉ rõ E5 không có ground truth MySQL; `D-C4` nhắc đúng **E2 chưa từng kiểm thử độc lập trên gói Synergy** (mới kiểm 3 SWF); `D-C12` phân biệt đúng `seanmorris/php-wasm` với `@php-wasm/web`.

---

## E1+ (Value-Driven Preservation)

### 1. "Xác định giá trị cốt lõi trước → chọn K3a / K3b / refuse" tốt hơn "K3a, lùi K3b" ở đâu?

**Có, tốt hơn về logic quyết định**, miễn bước xác định giá trị giữ gọn ở khai báo đầu vào có người duyệt (`B-C27`, SUY LUẬN). Chính sách `K3a → lùi K3b` mặc định coi chạy mã là đích và biến mọi ca hỏng thành bảng SQLite. **E1+** đảo ngược: xét *năng lực người dùng thực sự dựa vào* trước khi tốn công vá mã hoặc xuất ra bản K3b mất hồn.

**Khác biệt quyết định trên Synergy và danh sách E3 (`w2/results.csv`):**

| Ứng viên (`w2/results.csv`) | Giá trị cốt lõi thực tế | `K3a → lùi K3b` | `E1+` |
|---|---|---|---|
| **Synergy** (hàng 2, `MIT + CC-BY-4.0`) | (a) Tìm motif MEME; (b) Đồ thị Cytoscape `/network` + tra gene; (c) Chỉ lấy bảng | Mặc định **K3a** (đạt 9/10 SQLite, mất MEME); nếu quá hunk lùi **K3b** | Khai báo cốt lõi = MEME → **REFUSE**; = đồ thị/tra cứu → **K3a** (cấm lùi K3b vì Datasette mất Cytoscape); = truy vấn bảng → thẳng **K3b** (bỏ qua 8 hunk + 1,7 GB RAM). |
| **NTS** (hàng 3, `Apache-2.0 + CC-BY-NC-ND-2.0`) | Lọc/tra cứu bảng đặc trưng ngôn ngữ (20 CSV sạch, 6,21 MB) | Thử ép `clld`/Pyramid lên Pyodide 3.14 (rất dễ gãy theo E4) trước khi rơi **K3b** | Nếu bỏ rào cản NC-ND, **E1+ chọn thẳng K3b** ở 6,21 MB; thực tế cả hai đều **REFUSE** do `CC-BY-NC-ND-2.0`. |
| **Derrida's Margins** (hàng 7) & **Texcavator** (hàng 15) | Tìm kiếm toàn văn Solr/ES gắn trình xem trang sách IIIF / kho báo | Thất bại K3a → có thể đẩy CSV phái sinh vào **K3b** | **REFUSE** (Archive-only): CSV trong Datasette làm mất liên kết ảnh IIIF và tìm kiếm toàn văn cốt lõi. |
| **AfBo (`waab`)** (hàng 5) & **La Sfera** (hàng 17) | Đã có bản thay thế đang sống (`afbo.info`, `performant-software`) | Thất bại kỹ thuật `NO_DUMP` | **REFUSE** ngay ở cổng giá trị: sản phẩm chưa chết, không có giá trị hồi sinh. |

### 2. Kiểm tra phản biện `D-C6` của Agent D

Phán quyết: **`partly` (Đúng một phần)** (`B-C28`, SUY LUẬN).

- **Phần ĐÚNG:** E5 chứng minh K3a giữ controller CI, `/basket`, đồ thị Cytoscape (494 node, 778 edge) và Flot; còn K3b (`Datasette Lite` ở E4) chỉ mở truy vấn bảng SQLite. Chuyển K3a → K3b thực sự **đổi mục tiêu** từ *hành vi ứng dụng* sang *truy cập dữ liệu* (khớp DPC Handbook & KDL `B-C8`, phân biệt "data migration / gỡ front-end" là sản phẩm lưu trữ khác mức). Không được coi K3b tương đương K3a.
- **Phần SAI / QUÁ ĐÀ:** Ngay K3a ở E5 cũng chỉ bảo tồn bán phần (mất Python 2/MEME). Bảo tồn là thang bậc (như T0–T4 của `C-E1`), không phải 0/1. K3b vẫn là **tầng hạ bậc hợp lệ** khi K3a thất bại kỹ thuật, miễn theo luật E1+: người vận hành ký duyệt đổi mục tiêu (`app_behaviour → data_access_only`) và Fidelity Card ghi minh bạch phần mất thay vì âm thầm chuyển.

### 3. Vai trò của AI trong E1+: nhận diện giá trị cốt lõi & sinh oracle

- **Tất định:** Quét route/controller, bảng/view SQL, dung lượng, dịch vụ ngoài (`Solr`, `MEME`, `exec`) và thống kê URL Wayback CDX.
- **AI (chỉ đề xuất):** Đọc code, README, bài báo (PLOS ONE) và trang cũ để (a) gợi ý 3–5 luồng cốt lõi kèm `file:line`, (b) nháp bộ oracle ứng viên.
- **Con người (bắt buộc):** Chốt `must_have_workflows` (quyết định chuẩn tắc, AI không tự đoán) và khóa duyệt oracle trước khi chạy.
- **Chế độ lỗi chính:** (1) *Tự ra đề – tự chấm:* AI viết sai spec oracle như lỗi #3 E5 (`C-C9`) hoặc sửa kỳ vọng khớp đầu ra lỗi; (2) *Ảo giác giá trị từ README cũ* quảng cáo tính năng ít dùng; (3) *Prompt injection* trong mã nguồn lịch sử.
- **Đo hiệu quả AI:** Thử nghiệm A/B trên 6–8 dự án E3 giữa *Checklist + trích route tĩnh* với *AI đề xuất giá trị & oracle* (có người duyệt), đo: độ phủ luồng cốt lõi so với nhãn chuyên gia, tỷ lệ chọn nhầm K3b/K3a, tỷ lệ lỗi spec oracle và số phút rà soát của người dùng.

### 4. Điều kiện đầu vào và quy tắc từ chối (`REFUSE`)

- **Người dùng phải cung cấp:** `preservation_objective` (`app_behaviour | data_access_only`), 2–5 `must_have_workflows`, ngưỡng tổn thất chấp nhận được (tính năng phụ, giới hạn MB), source + dump khớp schema + giấy phép hợp lệ + nguồn oracle (nếu có).
- **Pipeline PHẢI `REFUSE` khi:** (1) Thiếu quyền, vướng `NC-ND` (NTS), xung đột giấy phép (PhET) hoặc dữ liệu nhạy cảm (`findsorguk`); (2) Có `must_have_workflow` phụ thuộc dịch vụ chết/runtime không giả lập được (`Solr/IIIF`, `Python 2/MEME` nếu bắt buộc, ghi đa người dùng); (3) K3a hỏng khi mục tiêu bắt buộc là `app_behaviour` và operator từ chối hạ xuống `K3b`; (4) Thiếu dump SQL khớp schema (15/17 E3) hoặc vượt RAM không cắt tập con được (`Open Context` 2,8–4,8 GB); (5) Dịch vụ đang sống (`Kant`, `waab`, `La Sfera`), trừ làm mẫu hiệu chuẩn.

---

## Điều tôi đã bỏ sót ở Vòng 1

1. **Trần 100 MiB/tệp của GitHub (`C-C14`):** Tôi chỉ nêu 227 MB nặng RAM/mạng, sót mâu thuẫn với `rules.md` khi `synergy.db` là 211 MB.
2. **Oracle Wayback CDX (`C-C7`):** Đã bỏ qua nguồn ≥ 500 capture `gene/details/` của Synergy (2019–2020) làm đối chứng runtime gốc.
3. **`MySQL on SQLite` & bẫy giấy phép `GPL-2.0 vs OSL-3.0` (`C-C4`, `C-C15`):** Sót góc độ pháp lý giữa `php-wasm`/driver GPL-2.0 và CI 3.0-dev AFL/OSL-3.0.
4. **Nén Brotli/gzip không giảm RAM (`w3/e5/report.md`):** Tách rạch ròi giảm dung lượng tải (nén/LFS) với giảm RAM (`VACUUM`, bỏ index, subset).
5. **E2 chưa kiểm trên Synergy (`D-C4`):** E2 mới chứng minh trên 3 SWF, chưa chạy kiểm khôi phục độc lập cho chính Synergy.
6. **Kant TSI đang sống (`w2/results.csv`):** Dùng được cho hiệu chuẩn (`C-C24`), không tính là ca hồi sinh app đã chết (`A-C17`).

---

## Các thí nghiệm có thể bác bỏ (chỉ chạy ở vòng được phép)

| Thí nghiệm | Giờ | Kết quả làm đổi quyết định |
|---|---|---|
| **E-V1:** Thử `MySQL on SQLite` + `setSpawnHandler()` trên Synergy | 2–3h | 0–1 hunk đạt ≥ 9/10 oracle → bỏ AI vá SQL, dùng shim tất định; lỗi PDO/VIEW → giữ AI patcher có duyệt. |
| **E-V2:** Kiểm nội dung ≥ 20 trang Wayback Synergy vs `php-wasm` | 2h | ≥ 90% trường khớp → mở khóa oracle hệ gốc; vỏ rỗng / lệch > 20% → bỏ giả định Wayback oracle. |
| **E-V3:** `VACUUM` + bỏ index + tập con ≤ 50 MB trên `synergy.db` | 2h | Giữ đủ oracle với RAM < 900 MB và tệp < 100 MiB → giải nút thắt GitHub `C-C14` và UX `B-C18`. |
| **E-V4:** Đóng gói & khôi phục độc lập BagIt E2 cho Synergy | 2–3h | Đóng lỗ hổng `D-C4`; trượt → không được gắn nhãn "độc lập phục hồi" cho A lẫn `B-E1+`. |
| **E-V5:** Chạy `B-E1+` trên 1 app PHP/MySQL đã ngừng #2 + ablation AI | 4h | Đạt ≤ 15 hunk & AI thắng checklist → chốt `B-E1+`; thất bại → lùi về `Baseline A` / `D-E`. |
