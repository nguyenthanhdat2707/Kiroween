# Đánh giá lại Vòng 4 (Chung kết) — Agent A

**Ngày:** 2026-11-27 · **Vai trò:** Agent A (đã tiếp quản và hoàn tất V1 EXPERIMENT) · **Nguyên tắc:** Bằng chứng thực nghiệm R3 (V1, V2) đi trước suy luận bàn giấy (V4) và ý kiến mô hình; không tự nâng điểm kết quả V1 của chính mình; giữ nguyên bất đồng có căn cứ.

---

## 1. Cập nhật lập trường sau R3 (`kept` / `changed` / `withdrawn`)

| Claim R1/R2 | Trạng thái | Bằng chứng R3/R2 làm thay đổi |
|---|---|---|
| `A-C18` (VACUUM/nén/subset đưa Synergy ≤ 50 MB và ≤ 1 GB RAM; giữ 10/10 oracle ở tập con 200 gene) | **withdrawn** | **V2 EXPERIMENT** (`agent-c/r3-v2-report.md`): `VACUUM` chỉ giảm 0,3%; bỏ hết index phụ còn 137,2 MB và chậm 20–30×; mọi biến thể lossless đều có peak RSS ≥ 1.342 MB (DB giải nén nằm cả trong JS heap và Emscripten MEMFS — khớp `B-C21`, `D-C24`). Bù lại, V2 mở đường thắng sạch cho giới hạn 100 MiB GitHub: `V2.gz` = **71,4 MB** giải nén bằng `DecompressionStream('gzip')`, không chậm (45 ms), giữ 9/10 oracle khóa. Rút ý sai về tập con 200 gene giữ 10/10 oracle cũ (`D-C24`). |
| `A-C17` (Tổng quát hóa ngoài `n=1`) | **changed** | **V1 EXPERIMENT** (`agent-a/r3-v1-report.md`): hỗ trợ ở mức **cốt lõi kỹ thuật cho `n=2`** trên PHP+MySQL (Kant TSI: 6/6 SQL-derived 3/3 lần lặp, 4/6 live-derived + 2/6 drift có chứng cứ, 1 hunk code + 1 config, 429 ms, 26,06 MB). **Điểm yếu của chính V1:** thất bại 6/6 ở lần chạy gốc tới khi vá 2 điểm SAPI harness (`chdir`, `output_buffering=4096`); Kant đang sống (không phải app chết); còn 3 truy vấn MySQL-specific ngoài 6 route mẫu (`information_schema`, `LIMIT 1,18446744073709551615`, `CHAR_LENGTH`); chưa chứng minh cho WordPress/Laravel/Python/C-extension. |
| `A-C11`, `A-C19` (AI tạo giá trị đo được ở vá K3a & nháp oracle; R1 chấm AI 3,5/5) | **changed** | **V1 EXPERIMENT + V4 DESK + phê bình R2 (`C`, `D`):** R1 đã chấm điểm cho giả thuyết chưa kiểm. V1 cho thấy 100% nút thắt trên app #2 là **plumbing tất định** (`chdir`, `output_buffering`, polyfill PHP 8→7.4), không cần AI runtime. V4 xác nhận phán quyết giá trị thuộc con người, không tự động hóa được. Hạ mạnh vai trò AI xuống tùy chọn ngoài runtime (hoặc cắt hẳn). |
| `A-C9`, `A-C10` (K3a→K3b là fallback mặc định; chạy cổng giá trị trước mọi thứ) | **changed** | **V4 DESK** (`agent-b/r3-v4-report.md`) + `D-C6`/`D-C36`: rơi mặc định sang K3b gây **2 ca thành công giả** (`V4-06` Derrida mất Solr+IIIF, `V4-01` Synergy E3). Đồng thời V4 lộ chi phí thừa nếu phân tích giá trị trước trên 12/18 ca vô vọng → phải đặt **Cổng điều kiện cứng tất định (retired/rights/size/daemons) TRƯỚC Cổng giá trị cốt lõi**. |
| `A-C23` (Dùng Kiro hooks làm cổng chặn runtime) | **changed** | Chấp nhận `B-C23`: Kiro specs/steering/hooks là công cụ phát triển trong IDE (`/.kiro`); cổng chặn thực thi phải nằm trong mã CLI/ứng dụng độc lập của pipeline. |
| `A-C13` (Agent không được tìm hiện vật thiếu) | **changed** | Chấp nhận `D-C25`: cho phép tìm có giới hạn trên kho công khai (Zenodo/GitHub/Wayback) kèm kiểm hash/schema/quyền; vẫn cấm bịa dump riêng hay gửi thư tự động. |
| `A-C22` (`container2wasm` chậm 10–100×) | **withdrawn** (con số) | Chấp nhận kiểm nguồn của C: README ghi "chậm do giả lập bổ sung", không có con số 10–100×. |
| `A-C1`, `A-C2`, `A-C6`, `A-C14`, `A-C20`, `C-C15` | **kept** | Càng vững hơn sau R2/R3: DHQ 2019 (`C-C27`) chỉ ra đối thủ thật ở KDL là "zip dump + backup" (29 dự án) và công thẩm định; Zenodo Synergy chỉ có 53 lượt tải duy nhất từ 2020 (V2); V2 xác nhận 168/168 file `www/system/` mang header **OSL-3.0** (thiếu tệp toàn văn OSL) cạnh `@php-wasm` **GPL-2.0-or-later** → tương thích phân phối chung vẫn **CHƯA RÕ**. |

---

## 2. Chấm điểm lại bộ phương án chung (thang 0–5, chuẩn hóa theo bằng chứng R3)

Trọng số giữ nguyên (Practical 20%, Feasibility 20%, Reusability 15%, Orig/Repro 15% = trung bình 2 nửa điểm, Hackathon Fit 15% theo 5 tiêu chí 20% của `rules.md`, MVP Scope 10%, AI Value 5%). Chi tiết từng ô và claim/bằng chứng trong [`r4-scores.json`](r4-scores.json).

| Phương án | Practical (20%) | Feas. (20%) | Reus. (15%) | Orig / Repro (15%) | Hack. Fit (15%) | MVP (10%) | AI (5%) | **Tổng (0–5)** | **Bỏ AI (0–5)** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`E1+`** (Hard gates → Value-First → K3a / K3b_direct / Req / Refuse + V1/V2 core + E2) | 3,5 | 4,0 | 3,5 | 4,0 / 4,5 (**4,25**) | 4,5 | 3,5 | 1,0 | **3,74** | **3,88** |
| **`E1`** (Fidelity ladder PHP+MySQL K3a→K3b + E2, 0 AI runtime) | 3,0 | 4,0 | 3,0 | 3,5 / 4,5 (**4,00**) | 4,0 | 3,5 | 0,0 | **3,40** | **3,58** |
| **`RW`** (D-E: Recipe workbench, 1 adapter K3a) | 3,0 | 4,0 | 2,5 | 3,0 / 4,5 (**3,75**) | 3,5 | 4,0 | 0,5 | **3,29** | **3,43** |
| **`A`** (Baseline: Synergy K3a + E2, 0 AI) | 3,0 | 4,5 | 1,5 | 3,0 / 4,0 (**3,50**) | 3,5 | 4,5 | 0,0 | **3,23** | **3,39** |
| **`B`** (Multi-strategy K3a/K3b/K1 tất định, 0 AI) | 2,5 | 2,5 | 3,0 | 2,0 / 4,0 (**3,00**) | 2,5 | 2,0 | 0,0 | **2,48** | **2,61** |
| **`C`** (Giả thuyết người dùng: Multi-strategy K3a/K3b/K1 + AI) | 2,5 | 2,0 | 3,0 | 3,0 / 2,0 (**2,50**) | 2,5 | 1,5 | 1,5 | **2,33** | **2,37** |
| **`D`** (Agent AI tự trị đầu–cuối) | 1,5 | 1,0 | 2,0 | 2,5 / 1,0 (**1,75**) | 1,5 | 1,0 | 1,0 | **1,44** | **1,46** |

*Lưu ý hiệu chuẩn:* Dù tôi đã hạ mạnh điểm AI của `E1+` (từ 3,5 ở R1 xuống **1,0**) và hạ Practical/Reusability về đúng mức chứng cứ R3 (3,5 / 3,5), **`E1+` vẫn dẫn đầu rõ rệt cả khi có AI (3,74) lẫn khi loại AI hoàn toàn (3,88 vs Baseline A 3,39)** — thắng nhờ kỹ thuật tất định đã kiểm ở V1/V2 và cổng giá trị V4, không nhờ thổi phồng AI.

---

## 3. Phán quyết cuối cùng & So sánh với Baseline `A`

- **Giả thuyết gốc của người dùng (Option `C` — pipeline đa chiến lược K3a/K3b/K1 có AI):** **`NO-GO`** (**2,33** / **2,37** bỏ AI, thua sâu Baseline `A` **3,23** / **3,39**). Bằng chứng R1–R3 chốt dứt điểm: K1 đã bị bác bỏ ở E1 và xung đột giấy phép PhET; chỉ 2/17 ứng viên E3 đủ đầu vào; V1 chứng minh lỗ hổng app #2 là plumbing SAPI tất định chứ không cần AI router; 7,5 ngày không thể xây an toàn 3 engine.
- **Phương án ưu tiên (`E1+` tinh chỉnh theo V1/V2/V4):** **`CONDITIONAL GO`** (**3,74** / **3,88** bỏ AI), vượt Baseline `A` ở 4 điểm cụ thể đã có chứng cứ:
  1. **Thoát `n=1` có kiểm chứng:** V1 chứng minh lõi `mysql2sqlite` + `php-wasm 7.4` + SAPI plumbing chạy được app PHP+MySQL thứ hai (Kant TSI 6/6 SQL, 3/3 lần lặp); V4 cho thấy mở rộng sạch sang `K3b_direct` (AUTOTYP) và `request_missing_artifacts`/`refuse` (Derrida, ECCE).
  2. **Giải quyết giới hạn 100 MiB GitHub mà không hy sinh tốc độ hay dữ liệu:** V2 chứng minh `V2.gz` (71,4 MB, 0 chậm, 9/10 oracle khóa) giải nén trực tiếp trong trình duyệt bằng `DecompressionStream('gzip')` — Baseline `A` nguyên bản (211 MB) không đẩy thẳng được lên GitHub theo `rules.md`.
  3. **Tránh thành công giả:** V4 chứng minh `E1+` giảm rủi ro thành công giả từ 2 → 0 (`V4-06` Derrida) và tránh thử K3a vô ích (`V4-05` AUTOTYP) so với `E1`.
  4. **Đủ độ gọn cho Kiroween:** Chỉ thêm ~0,5 ngày cho `value-profile.json` + 4 luật cổng giá trị tất định so với `E1`, nâng rõ tiêu chí *Innovation*, *Potential Impact* và *Presentation* trong 5 tiêu chí 20% của `rules.md`.
- **Điều kiện cổng của `E1+` (nếu trượt → lùi về Baseline `A` + `V2.gz` + sửa E2):** (1) Gói BagIt E2 cho **chính Synergy** vượt kiểm thử khôi phục độc lập offline (chưa kiểm ở R3 — `D-C4`); (2) Xử lý sạch tách biệt ranh giới phân phối và văn bản giấy phép `NOTICE.md` (OSL-3.0, AFL-3.0, GPL-2.0, MIT, CC-BY-4.0 — V2 `C-C15`); (3) Bản web `V2.gz` chạy mượt trên kiểm thử mạng/máy đích (ghi minh bạch RAM ~1,5 GB trên Fidelity Card).

---

## 4. Kiến trúc MVP khuyến nghị (`E1+` tinh chỉnh) & Kế hoạch đến 05/12/2026 05:00 VN

### Kiến trúc & phân vai (Tất định vs Con người vs AI)
```text
[1. Intake + SHA-256 (Tất định)]
   → [2. Hard Eligibility Gates (Tất định: retired? SPDX rights? size/gzip? external daemons?)]
       ├─ vi phạm cứng → REFUSE (mã lý do rõ)
   → [3. Value Profile Gate (Con người ký duyệt; AI tùy chọn nháp ngoại tuyến)]
       ├─ thiếu dump/giấy phép/xác nhận giá trị → REQUEST_MISSING_ARTIFACTS
       ├─ 100% MUST-HAVE là data_access_query → K3B_DIRECT (SQLite + Datasette Lite)
       ├─ MUST-HAVE cần app_behaviour & khả thi Wasm → K3A (php-wasm 7.4 + SAPI plumbing + ≤15 hunk)
       └─ MUST-HAVE đụng thành phần mất (Solr/IIIF/MEME lõi) hoặc K3a trượt & cấm hạ mục tiêu → REFUSE
   → [4. Pre-registered Oracle Runner 3× (Tất định; tách SQL-derived vs Archival/Live diff)]
   → [5. Two-Layer Fidelity Card (Số liệu tất định + ánh xạ value_id + chú giải có duyệt)]
   → [6. BagIt E2 Package tách runtime GPL / app OSL-MIT + kiểm khôi phục độc lập (Tất định)]
```
- **Lớp SAPI plumbing tái sử dụng (từ E5 + V1 + V2):** `php.chdir(scriptDir)` mỗi request; `output_buffering = 4096`; `auto_prepend_file` nạp polyfill PHP 8→7.4 (`str_contains`, `str_ends_with`, `str_starts_with`); `php.setSpawnHandler()` trả HTTP 501 sạch thay vì treo 400s; `mysql2sqlite` + bộ kiểm số dòng 100% + khôi phục `/*!50001 VIEW`; `V2.gz` + `DecompressionStream('gzip')` phía trình duyệt.
- **Đóng góp Kiro (cho tiêu chí *Technological Implementation*):** Lưu trọn bộ Kiro specs (schema `intake.json`, `value-profile.json`, `fidelity-card.json`, luật Router), steering rules và hooks kiểm tra chất lượng build/test trong `/.kiro/` — **nhưng mọi cổng kiểm tra chạy sản phẩm phải là mã CLI/web độc lập**.
- **Cắt thẳng khỏi MVP:** K1 (Flash/Ruffle); `MySQL-on-SQLite` GPL-2.0 (`C-C5`); Pyodide cho framework Python phức tạp; AI tự trị/AI router/AI chấm oracle; upload mã lạ công khai trên server; `container2wasm`; tập con lossy (không cần nữa nhờ `V2.gz` 71,4 MB < 100 MiB!).

### Kế hoạch 7,5 ngày (27/11 – 04/12/2026, nộp trước 05/12 05:00 VN)

| Ngày | Công việc cụ thể | Cổng kiểm soát |
|---|---|---|
| **27/11** | Chốt Kiro specs/steering/hooks (`/.kiro`) cho `intake.json`, `value-profile.json`, `fidelity-card.json`; hoàn thiện CLI tất định (Hard Gates → Value Router → DB Converter + khôi phục VIEW + nén `V2.gz`). | Bộ test 18 ca V4 pass 100% tự động. |
| **28/11** | Đóng gói lớp runtime `php-wasm 7.4` thống nhất (SAPI `chdir`, `output_buffering=4096`, `auto_prepend_file` polyfill, `setSpawnHandler`, `DecompressionStream` cho `V2.gz`); xác minh lại Synergy (`V2.gz`, 9/10) và Kant TSI (6/6 SQL). | Cả 2 app chạy qua **cùng 1 shell runtime** không sửa harness riêng. |
| **29/11** | Tích hợp nhánh `K3b_direct` (Datasette Lite / SQLite viewer cho AUTOTYP CLDF 12 MB `CC-BY-4.0`) + ca từ chối minh bạch (Derrida `REFUSE`) + Oracle Runner 3× xuất `fidelity-card.json`. | Đủ 3 kết cục thật (`K3a` Synergy, `K3b_direct` AUTOTYP, `REFUSE` Derrida). |
| **30/11** | Xây bộ đóng gói BagIt E2 cho Synergy (tách rõ thư mục runtime GPL vs payload app OSL/MIT, đủ toàn văn `NOTICE.md` OSL/AFL/GPL/MIT/CC-BY-4.0, sửa 6 lỗi `RESTORE.md` của W4). | **Cổng bắt buộc:** chạy kiểm thử khôi phục độc lập offline cho gói Synergy E2. |
| **01/12** | Kiểm thử khôi phục E2 lần 2 sau sửa tài liệu; **xin 4.000 Kiro credits trước hạn 02/12 03:00 VN**; nếu Wayback trực tuyến, tải cố định ≥ 20 capture Synergy bổ sung đối chứng lịch sử (tùy chọn). | E2 restore Synergy đạt 100% offline. |
| **02/12** | Xây giao diện web tĩnh sạch, gọn (1 luồng: chọn ca / xem Hard Gates & Value Profile → mở app sống trong origin tách biệt hoặc K3b/Refuse → xem Fidelity Card & tải gói E2). | Chạy sạch trên trình duyệt lạnh, 0 request mạng ngoài. |
| **03/12** | Đo tốc độ tải thực tế (`V2.gz` 71,4 MB), hoàn thiện tài liệu tiếng Anh, viết bài trình bày cách dùng Kiro (kèm chứng cứ thật từ `/.kiro`), kiểm tra repo GitHub công khai (< 100 MiB/tệp). | Clean clone từ GitHub chạy mượt. |
| **04/12** | Quay video YouTube < 3 phút (Synergy chết → E1+ cổng giá trị → Synergy chạy thật offline + AUTOTYP K3b_direct + Derrida REFUSE → tải gói E2), kiểm URL live, nộp sớm ≥ 6 giờ trước 05/12 05:00 VN. | Nộp xong trước 04/12 23:00 VN. |

---

## 5. AI thực sự thuộc về đâu (và không thuộc về đâu) sau V1 và V4?

Bằng chứng R3 cho câu trả lời rất dứt khoát (**EXPERIMENT + DESK**):
- **Nơi AI KHÔNG thuộc về:**
  1. **Hard Eligibility Gates & Strategy Router:** 100% tất định (V4 xác nhận luật tất định phân loại sạch 18/18 ca và bắt lỗi cổng cứng trước).
  2. **SAPI/DB Compatibility Plumbing:** V1 chứng minh các lỗi thực tế trên app #2 (`chdir`, `output_buffering=4096`, `str_contains`/`str_ends_with` polyfill) cùng lỗi E5 (`setSpawnHandler`, khôi phục `/*!50001 VIEW`) đều là **plumbing tất định dùng lại được** — không cần AI.
  3. **Phán quyết giá trị cốt lõi & chấm điểm Oracle:** V4 xác nhận giá trị cốt lõi là quyết định chuẩn tắc của *designated community*/operator (AI dễ thiên lệch về phần chạy được), còn lỗi #3 E5 chứng minh AI tự viết/chấm oracle gây sai lệch vòng tròn.
  4. **Đóng gói BagIt E2 & số liệu Fidelity Card:** bắt buộc tất định để bảo toàn tính tái lập.
- **Nơi AI CÓ THỂ thuộc về (ngoài đường găng MVP, không bắt buộc trong runtime):**
  1. **Lúc xây dựng sản phẩm (Build-time — Kiro IDE):** dùng Kiro specs, steering, hooks và agent để xây, kiểm toán hợp đồng và tái cấu trúc pipeline (trực tiếp đáp ứng `rules.md` §4 mà **không cần nhúng AI vào runtime sản phẩm**).
  2. **Trợ lý ngoại tuyến tùy chọn (Offline Draft Copilot — chỉ bật nếu ablation chứng minh lợi ích):** (a) đọc README/paper để **nháp danh sách giả thuyết giá trị** có trích `file:line` cho con người sửa/ký; (b) đề xuất **diff vá SQL đặc thù** (≤ 15 hunk) cho phần mà bộ chuyển đổi tất định chưa phủ (như `SQL_CALC_FOUND_ROWS`, `CHAR_LENGTH`), bắt buộc qua duyệt người và oracle khóa trước.

---

## 6. Bất đồng chưa giải quyết & Các thí nghiệm tiếp theo nhỏ nhất

### Bất đồng giữ nguyên với từng agent
- **Với Agent C (`C-C5` — shim `MySQL-on-SQLite` GPL-2.0):** Dù chính V2 của C xác nhận 168/168 file `www/system/` mang OSL-3.0 (không tương thích GPL-2.0 theo FSF) và V1 cho thấy Kant dùng PDO prepared statements (mà `MySQL-on-SQLite` chưa hỗ trợ), C vẫn giữ hướng shim GPL này ở `C-E1`. Tôi bác bỏ việc nhúng thư viện PHP GPL-2.0 vào mã ứng dụng OSL-3.0; chỉ giữ vá tối thiểu hoặc shim MIT/BSD và tách biệt hoàn toàn runtime `@php-wasm` ở tầng thông dịch.
- **Với Agent D (`RW` / `D-E` — khóa cứng 1 adapter K3a, đẩy K3b sang tương lai):** Tôi không đồng tình việc cắt `K3b_direct` khỏi MVP. E4 đã chứng minh `Datasette Lite` chạy offline sẵn sàng, và V4 (`V4-05` AUTOTYP `CC-BY-4.0`, 12 MB) cho thấy đưa `K3b_direct` vào tốn < 0,5 ngày nhưng lại là thứ biến `E1+` từ "1 app + vỏ UI" thành chính sách bảo tồn theo giá trị có thể trình diễn thật.
- **Với Agent B (`B-C10` — AI patcher trong runtime & trật tự cổng V4):** Tôi giữ lập trường chặt hơn B về AI: sau V1 và V4, chưa có bằng chứng cho AI trong runtime nên MVP **cắt AI khỏi runtime** (chỉ giữ Kiro build-time); đồng thời phải đảo **Hard Eligibility Gates lên trước Value Profile** để sửa nhược điểm tốn công trên 12/18 ca vô vọng mà V4 vừa phát hiện.

### Các thí nghiệm tiếp theo nhỏ nhất (trước/trong giai đoạn build)

| # | Thí nghiệm tiếp theo | Chi phí | Kết quả làm đảo quyết định nào? |
|---|---|---|---|
| **N1** | **Đóng gói & kiểm khôi phục độc lập BagIt E2 cho chính gói Synergy (`V2.gz`)** (bởi môi trường/agent sạch, 0 mạng, tách thư mục GPL vs OSL/MIT) | **2–3 giờ** | **Ưu tiên #1:** nếu trượt khôi phục offline hoặc lộ lỗi không tự sửa được trong `RESTORE.md` → **chưa được gắn nhãn E2** cho cả Baseline `A` lẫn `E1+`, phải sửa trước khi xây UI. |
| **N2** | **Kiểm chứng người dùng cho V4 (Value Crossover)** — đưa cặp Synergy `K3a` (`V2.gz`) vs `K3b` (Datasette) + AUTOTYP `K3b_direct` cho 2–3 nhà nghiên cứu/RSE đánh giá (cần duyệt liên hệ ngoài) | **4–6 giờ** | Nếu người dùng thực không cần `E1+` Value Gate hoặc chọn hoàn toàn khác dự đoán từ README (> 20% lệch) → bỏ hoàn toàn AI nháp giá trị, hạ E1+ về khai báo tay tối giản hoặc về `A`/`RW`. |
| **N3** | **Đối chứng Wayback (`≥ 20` gene Synergy tải trước khi IA online) hoặc dựng lại stack gốc (`php:5.6` + `mariadb:10.3`)** | **2–3 giờ** | Nếu lệch > 10% không giải thích được bởi drift thời điểm → hạ tuyên bố độ trung thực của Synergy từ "đã kiểm đối chứng gốc" về "chỉ kiểm nhất quán SQLite". |
| **N4** | **Đo tải mạng thật cho `V2.gz` (71,4 MB) & kiểm giải nén `brotli` (`V3.br` 45 MB) trên trình duyệt mục tiêu (máy 8 GB RAM)** | **1–2 giờ** | Nếu `V2.gz` làm sập tab trên máy 8 GB RAM (do RSS ~1,52 GB) → bắt buộc bổ sung chế độ tập con giữ FK có nhãn minh bạch trên Fidelity Card cho bản web demo. |
