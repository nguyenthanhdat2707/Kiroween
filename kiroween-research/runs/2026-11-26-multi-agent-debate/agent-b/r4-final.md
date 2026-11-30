# Báo cáo Đánh giá Cuối (Vòng 4) — Agent B

**Phán quyết cuối:** **NO-GO** cho giả thuyết gốc **Option C** (pipeline AI đa chiến lược `K3a | K3b | K1`). **CONDITIONAL GO** cho phương án ưu tiên **`E1+` (Value-First, một họ stack PHP+MySQL, lõi tất định + `V2.gz` + E2)** với điểm tổng **3,96 / 5,00** (**4,12** khi loại AI), vượt Baseline `A` (**3,26** / **3,43**) — nhưng hạ điểm `real_value_of_ai` xuống **1/5** sau bằng chứng thực nghiệm V1 và kiểm chứng bàn giấy V4.

---

## 1. Cập nhật quan điểm sau Vòng 3 (`kept / changed / withdrawn`)

| Claim gốc (R1/R2) | Trạng thái | Bằng chứng R3 làm thay đổi hoặc giữ nguyên |
|---|---|---|
| `B-C17` (chưa rõ K3a tổng quát ngoài `n=1`) | **changed** | **V1 (`EXPERIMENT`)** chứng minh công thức `mysql2sqlite` + `php-wasm 7.4` chạy được app thứ 2 kiến trúc khác hẳn (**Kant TSI**: PHP thuần đa điểm vào + PDO prepared statements + MySQL 8.0.45), đạt 6/6 SQL-derived (3/3 lần) và 4/6 live-derived (2/6 drift có chứng cứ), chỉ sửa **1 hunk config + 1 hunk polyfill** + **2 sửa đổi SAPI harness** (`chdir`, `output_buffering=4096`). Tổng quát hóa được xác nhận cho `n=2` ở mức cơ chế lõi, nhưng **chưa** cho app đã ngừng thứ 2, framework lớn (WordPress/Laravel) hay ghi dữ liệu. |
| `B-C18` (chưa rõ giảm 227 MB / 1,72 GB RSS xuống ≤50 MB qua subset/nén) | **changed** | **V2 (`EXPERIMENT`)** bác bỏ mục tiêu ≤1 GB RAM bằng đường lossless (`min RSS = 1.342–1.567 MB`), nhưng giải quyết dứt điểm trần **<100 MiB GitHub** không mất dữ liệu bằng `gzip -9` + `DecompressionStream('gzip')`: **`V4b (V2.gz)`** còn **71,4 MB** lưu trữ (87,7 MB tải, 45 ms req #2, +0,4 s cold start, giữ **9/10 oracle**). Nhánh cắt tập con lossy (`V5`) chưa chạy. |
| `B-C10` (AI hữu ích nhất ở vá mã ≤15 hunk + nháp oracle) | **changed** (thu hẹp mạnh) | **V1** cho thấy toàn bộ rào cản mới trên app #2 là **plumbing SAPI tất định** (`chdir`, `output_buffering`) và polyfill PHP 8→7.4 cơ học, không cần AI. **V4** cho thấy chốt giá trị cốt lõi và phân giải drift không tự động hóa được bằng AI. Không có ablation chứng minh AI thắng tất định → bỏ AI khỏi đường chạy bắt buộc. |
| `B-C6` (tất định không đủ thiếu lớp ngữ nghĩa) | **changed** | Sửa lại: chuyển đổi tất định thiếu là ở **SAPI harness** (`chdir`, `output_buffering`, `setSpawnHandler`) và **tái tạo `VIEW` SQL**, những thứ đều có thể khắc phục bằng kỹ thuật tất định mà không bắt buộc LLM. |
| `B-C16` / `B-C20` (`B-E1+` dùng AI proposer) | **changed** | Nâng cấp thành **`E1+` lõi tất định**: bỏ K1, thêm cổng cứng (`sống / quyền / cỡ`) chạy **trước** lập hồ sơ giá trị theo phát hiện của **V4**, dùng **`V2.gz`** của **V2**, dùng plumbing `chdir`/`output_buffering` của **V1**, và tách AI ra thành công cụ dev/nháp tùy chọn. |
| `B-C5` (nhãn số Ruffle & bối cảnh KDL) | **changed** | Tiếp thu rà soát R2 của Agent A & C: số 77.723 user Ruffle là `SUY LUẬN (snippet)`, còn DHQ (KDL) cho thấy 29 dự án bị đưa sang **"zip dump"** — đối thủ thực sự của K3a/K3b tại custodian. |
| `B-C3` (E2 đã kiểm độc lập) | **changed** | Giới hạn rõ theo `D-C4` và `r3-evidence.md`: E2 đạt 9/9 trên 3 SWF, **chưa từng kiểm khôi phục độc lập cho Synergy**. |
| `B-C12` (thiếu MySQL gốc chỉ kiểm được nhất quán SQLite) | **kept** (tinh chỉnh) | Với app đã chết chưa kiểm Wayback HTML (Synergy), oracle vẫn là nhất quán nội bộ SQLite; với app có đối chứng sống (Kant, V1), live differential phát hiện được version drift (`1.892` vs `402` text URNs). |
| `B-C27`, `B-C28` (lợi thế `E1+` & đánh giá `D-C6`) | **kept** (với giới hạn DESK) | **V4 (`DESK`)** xác nhận `E1+` triệt tiêu rủi ro thành công giả từ 2 xuống 0 (`Derrida`, `Synergy E3`) và đi thẳng `K3b_direct` ở `AUTOTYP`, nhưng còn chờ kiểm chứng người dùng thực và bị lộ chi phí phân tích thừa trên 12/18 ca nếu không chạy cổng cứng trước. |

---

## 2. Chấm điểm bộ phương án chung (thang 0–5; chi tiết trong `r4-scores.json`)

Ngoài 7 phương án bắt buộc (`A, B, C, D, E1, E1+, RW`), tôi thêm **`X` (Curated Multi-Case Showcase)**: một ứng dụng web tĩnh trình diễn sẵn các ca đã chuyển đổi & kiểm chứng offline bằng CLI + Kiro (`Synergy V2.gz` K3a, `AUTOTYP` K3b, `Derrida` card từ chối trung thực, `Kant` hiệu chuẩn) kèm gói E2 tải về, **không** mở cổng upload/chạy mã lạ trực tuyến cho người dùng cuối.

| Phương án | Practical (20%) | Tech Feas. (20%) | Reusability (15%) | Orig. / Repro. (15%) | Hackathon (15%) | MVP Scope (10%) | AI Value (5%) | **`weighted_total`** | **`excl_ai`** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **`E1+`** (Value-First, PHP+SQL, tất định, E2) | **4,0** | 4,0 | **4,0** | 4,0 / 4,5 → **4,25** | **4,5** | 4,0 | 1,0 | **3,96** | **4,12** |
| **`X`** (Curated Showcase đa ca, 0 upload sống) | 3,5 | **4,5** | 3,0 | 3,5 / 4,5 → **4,00** | 4,0 | **4,5** | 0,5 | **3,73** | **3,89** |
| **`E1`** (Fidelity Ladder, PHP+SQL, tất định, E2) | 3,5 | 4,0 | 3,5 | 3,5 / 4,5 → **4,00** | 3,5 | 4,0 | 1,0 | **3,60** | **3,74** |
| **`RW`** (Recipe Workbench `D-E`, `n=1` Synergy) | 3,0 | **4,5** | 2,0 | 3,0 / 4,5 → **3,75** | 3,5 | **4,5** | 0,5 | **3,36** | **3,51** |
| **`A`** (Baseline: K3a + E2 cho Synergy) | 3,0 | **4,5** | 1,5 | 3,0 / 4,5 → **3,75** | 3,5 | **4,5** | 0,0 | **3,26** | **3,43** |
| **`B`** (Pipeline 3 chiến lược, tất định) | 2,5 | 3,0 | 3,0 | 2,0 / 4,0 → **3,00** | 2,5 | 2,5 | 0,0 | **2,63** | **2,76** |
| **`C`** (Giả thuyết gốc: 3 chiến lược + AI) | 2,5 | 2,0 | 3,0 | 3,0 / 2,0 → **2,50** | 2,5 | 1,5 | 1,5 | **2,33** | **2,37** |
| **`D`** (Agent AI tự trị đầu–cuối) | 1,5 | 1,0 | 2,0 | 2,5 / 1,0 → **1,75** | 1,5 | 1,0 | 1,0 | **1,44** | **1,46** |

---

## 3. Phán quyết về Giả thuyết C và Phương án đề xuất (`E1+`)

- **Giả thuyết người dùng (`Option C`):** **`NO-GO` dứt khoát.** Bằng chứng tổng hợp từ E1 (bác bỏ K1), E3 (chỉ 2/17 ứng viên đạt chuẩn), V1 (lỗi thực là plumbing SAPI chứ không phải chọn chiến lược bằng AI), và V4 (không gom K1+K3 vào một đường ống có ý nghĩa) cho thấy mô hình đa chiến lược có AI làm phức tạp hóa vấn đề sai chỗ và không kịp hạn nộp 05/12/2026.
- **Phương án ưu tiên (`E1+`):** **`CONDITIONAL GO`** (tổng **3,96**, bỏ AI **4,12**). So với **Baseline `A`** (**3,26** / **3,43**):
  - `E1+` vượt `A` vì giải quyết bẫy `n=1` bằng chứng cứ thực nghiệm `V1` (chạy thật 2 kiến trúc PHP+MySQL khác nhau), giải quyết bẫy 100 MiB GitHub bằng `V2.gz` (71,4 MB), bổ sung đường đi thẳng `K3b_direct` cho dữ liệu thuần (`AUTOTYP` 12,34 MB) và ngăn thành công giả kiểu `Derrida` (`V4`).
  - **Điều kiện bắt buộc (nếu trượt → nộp `X` hoặc Baseline `A`):** (1) Gói BagIt E2 của Synergy kèm `V2.gz` phải vượt qua kiểm khôi phục độc lập offline (xóa lỗ hổng `D-C4`), và (2) giao diện 3 lớp + bản kiểm chứng chạy trơn tru trên trình duyệt trước ngày 03/12.

---

## 4. Kiến trúc MVP đề xuất, phần cắt bỏ & Kế hoạch đến 05/12/2026 05:00 VN

**Kiến trúc `E1+` tinh gọn (một họ PHP+MySQL → Wasm + fallback Datasette Lite trực tiếp):**

1. **Cổng cứng tất định (chạy TRƯỚC hồ sơ giá trị — bài học V4):** Kiểm `retirement_status` (chặn còn sống như `Kant`/`afbo`), `rights_status` (chặn `NC/ND`, thiếu LICENSE), và dung lượng (`≤200 MB` sau nén `gzip`). Nếu trượt → dừng ngay (`refuse` hoặc `request_missing_artifacts`).
2. **Khai báo giá trị cốt lõi (Con người + quét tĩnh tất định):** Static scanner liệt kê controller/route, thư viện JS đồ thị (`cytoscape`, `flot`), `VIEW`, `shell`/Python 2, dịch vụ ngoài (`Solr`, `IIIF`, `ES`). **Operator/người dùng** khai báo `value-profile.json`: `app_behaviour` vs `data_access_query`, danh sách `must_have_workflows`, và `allow_downgrade_to_data_only`.
3. **Router Giá trị tất định (`E1+`):**
   - `must_have` cần dịch vụ ngoài chết/Python 2/native → **`refuse`** (như `Derrida`).
   - Thiếu dump/quyền trên dự án đã ngừng → **`request_missing_artifacts`** (như `ECCE`).
   - Mục tiêu `data_access_query` → **`K3b_direct`** (`Datasette Lite`, như `AUTOTYP`).
   - Mục tiêu `app_behaviour` + PHP/MySQL → **`K3a` (`php-wasm 7.4`)**.
4. **Lõi chuyển đổi & Plumbing tất định (bài học E5 + V1 + V2):** `mysql2sqlite` + tái tạo `VIEW` SQL + `V2.gz` (`gzip -9` loại 5 index dư theo luật R-idx + `DecompressionStream('gzip')` phía trình duyệt); SAPI harness chuẩn gồm `php.chdir(scriptDir)`, `output_buffering=4096`, `setSpawnHandler()` trả HTTP 501 sạch, và `auto_prepend_file` polyfill PHP 8 (`str_contains`, `str_ends_with`). **Không** nhúng shim GPL `MySQL-on-SQLite` vào mã OSL/MIT của app; tách thư mục runtime `php-wasm` khỏi mã app kèm đầy đủ văn bản OSL-3.0/AFL-3.0/GPL-2.0/CC-BY-4.0 trong `NOTICE.md`.
5. **Oracle & Fidelity Card hai lớp + Gói BagIt E2:** Oracle khóa SHA-256 trước khi chạy (SQL-derived + live/Wayback nếu có, ghi rõ `baseline_absent` khi thiếu gốc); Fidelity Card tách rạch ròi số liệu tất định với ghi chú tổn thất đã duyệt; đóng gói BagIt (sửa đủ 6 lỗi `RESTORE.md` của W4).
6. **Cắt bỏ hoàn toàn khỏi MVP:** Nhánh `K1`/Flash/Ruffle, hỗ trợ Pyodide cho framework Python phức tạp (`NTS`), crawler tự tìm dump ngoài, dịch vụ upload chạy mã lạ công khai trên server, AI tự chọn chiến lược hay tự chấm oracle.

**Kế hoạch 8 ngày (từ sáng 27/11 đến hạn 05/12/2026 05:00 VN):**

| Ngày | Mục tiêu & Cổng kiểm soát |
|---|---|
| **27/11** | Khóa Kiro specs/steering/hooks (`/.kiro`) cho `value-profile.json`, cổng cứng và `fidelity-card.json`; hoàn thiện CLI plumbing V1+V2 (`V2.gz` + SAPI `chdir`/`output_buffering`/`setSpawnHandler`). |
| **28/11** | Đóng gói và **chạy kiểm khôi phục độc lập E2 cho Synergy (`V2.gz`)**; kiểm tra `AUTOTYP` trên `K3b_direct`. **Kill gate:** nếu Synergy E2 thất bại, tập trung 100% sửa đóng gói trước khi làm UI. |
| **29/11** | Xây xong bộ tạo `Fidelity Card` + `Intake/Value Gate` CLI xuất JSON tất định trên 4 ca mẫu (`Synergy`, `AUTOTYP`, `Derrida` refuse, `ECCE` missing-request) + bổ sung `NOTICE.md` đủ văn bản giấy phép. |
| **30/11** | Xây giao diện web tĩnh gọn 3 bước (Value Gate Inspector → Live Wasm Runner tách origin cho Synergy `V2.gz` & `AUTOTYP` → Fidelity Card & tải BagIt E2). |
| **01/12** | Nộp yêu cầu 4.000 Kiro credits trước hạn **02/12 03:00 VN**; thử nghiệm nhẹ với 1–2 operator/người dùng (nếu được duyệt ngoài) hoặc chạy kiểm toàn diện offline trên máy cấu hình vừa. |
| **02/12** | Kiểm thử cross-browser `DecompressionStream('gzip')`, tốc độ mạng giả lập chậm, kiểm tra lại không có request ngoài (`allowNetworking: none`). |
| **03/12** | Quay video YouTube <3 phút trên thiết bị mục tiêu (kể chuyện: `Derrida` bị K3b làm hỏng → `E1+` từ chối trung thực; `AUTOTYP` đi thẳng K3b; `Synergy V2.gz` chạy sống 9/10 + tải gói E2 khôi phục). |
| **04/12** | Hoàn thiện bài viết Kiro (`/.kiro` specs/hooks), kiểm repo GitHub công khai (<100 MiB mọi tệp nhờ `V2.gz`), nộp sớm trước 05/12 05:00 VN ≥6 giờ. |

---

## 5. Vị trí thực sự của AI (sau bài học V1 và V4)

Bằng chứng **V1** và **V4** cho thấy AI **không** nên nắm vai trò chịu tải ở bất kỳ khâu quyết định nào của sản phẩm:
1. **Không dùng AI ở Router, Cổng quyền/cỡ, hay SAPI Plumbing:** V1 chứng minh vấn đề thật khi đưa app PHP thứ 2 lên Wasm là `chdir` theo thư mục script, `output_buffering=4096` và polyfill `str_contains`/`str_ends_with` — toàn bộ là plumbing tất định 100% tái sử dụng được cho mọi app sau.
2. **Không dùng AI tự quyết Giá trị cốt lõi hoặc tự chấm Oracle:** V4 chứng minh xác định *người dùng thực sự dựa vào tính năng nào* (ví dụ Cytoscape vs MEME ở Synergy; IIIF vs CSV ở Derrida) là phán đoán chuẩn tắc của con người, còn phân biệt version drift vs lỗi chuyển đổi (`V1` #1/#5) đòi hỏi đối chứng dữ liệu gốc. AI tự viết rồi tự chấm gây vòng tròn và sai spec (E5 #3).
3. **AI chỉ thuộc về hai vị trí phụ trợ có người duyệt (và tắt được không ảnh hưởng lõi):** (a) **Trong lúc xây dựng bằng Kiro** (specs, steering, hooks, viết script kiểm và sửa mã nguồn dự án); (b) **Vai trò nháp tùy chọn** tóm tắt luồng ứng viên từ README/mã nguồn (kèm trích dẫn `file:line`) hoặc đề xuất bản vá khi vượt quá ngưỡng plumbing chuẩn — bắt buộc con người khóa oracle và duyệt diff trước khi chạy.

---

## 6. Bất đồng chưa khép lại và Thí nghiệm kế tiếp nhỏ nhất

- **Bất đồng với Agent C (`C-C5` & `X7`):** C muốn dùng `MySQL on SQLite` (GPL-2.0) để đạt 0 hunk vá SQL. Nhưng V2 cho thấy CodeIgniter có **168 tệp OSL-3.0**, và FSF xếp OSL-3.0 không tương thích GPL-2.0; việc `require` driver GPL vào mã OSL tạo rủi ro pháp lý lớn hơn nhiều so với giữ 6–7 hunk vá SQL sạch và tách riêng binary `php-wasm`. Đồng thời việc phụ thuộc Wayback CDX/Docker Hub khi chạy demo hoặc kiểm chuẩn có rủi ro mạng/offline cao.
- **Bất đồng với Agent D (`D-C19` / `RW`):** Khóa chặt sản phẩm vào `n=1` adapter Synergy là quá bảo thủ sau khi **V1** đã chứng minh công thức chạy được trên 2 kiến trúc PHP+MySQL khác nhau chỉ trong 20 phút, và **V4** cho thấy `K3b_direct` (AUTOTYP) giải quyết được các ca thuần dữ liệu mà không cần thêm adapter phức tạp.
- **Bất đồng với Agent A (`A-C18`, `A-C23`, AI score):** `V2` đã bác bỏ kỳ vọng nén làm giảm RAM (`min RSS = 1.342 MB`); ngoài ra Kiro hooks là công cụ phát triển IDE, không phải cổng kiểm trong runtime sản phẩm.

**Các thí nghiệm nhỏ nhất tiếp theo (ưu tiên thực hiện):**

| # | Thí nghiệm | Thời lượng | Kết quả làm đổi quyết định |
|---|---|---|---|
| **N1** | **Kiểm khôi phục độc lập E2 cho gói Synergy (`V2.gz`)** | **2–3 giờ** | Đạt 9/10 offline trên agent/máy sạch → mở khóa nhãn `E2` cho cả `E1+` lẫn `A`; trượt → hoãn UI để sửa hướng dẫn/harness đóng gói. |
| **N2** | **Thử chéo với Operator/Người nghiên cứu (`K3a` vs `K3b` trên Synergy & AUTOTYP)** | **4–6 giờ** | Nếu operator/nhà nghiên cứu không thấy K3a hơn zip/Datasette hay từ chối cả 1,5 GB RAM → cắt thẳng sang `X` (showcase tĩnh) hoặc thu hẹp tuyên bố Impact (`H0`). |
| **N3** | **Ablation AI vs Checklist + Plumbing trên 1 app PHP đã chết thực thụ** (vd. một app PHP/MySQL archived khác nếu tìm thấy hoặc trích một phần nhỏ) | **3–4 giờ** | Nếu AI không giảm ≥25% thời gian hoặc tự tạo sai sót → khóa chặt sản phẩm thành 100% tất định, chỉ giữ AI ở lớp phát triển Kiro. |
