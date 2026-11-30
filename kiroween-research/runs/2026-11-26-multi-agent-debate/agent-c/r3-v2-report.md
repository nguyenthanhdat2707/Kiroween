# R3 / V2 — Synergy có ship được trong giới hạn và giấy phép không? (Agent C)

Ngày 27/11/2026. Pre-registration: [`r3-v2-prereg.md`](r3-v2-prereg.md) (viết trước phép đo; Deviation nối cuối). Bằng chứng nhỏ: [`r3-evidence/`](r3-evidence/) (`measure-log.jsonl`, `variants.json`, `licences.json`, mã đo). Tệp lớn: `RUN/scratch/agent-c/v2/`. Mọi thực thi chạy qua `RUN/coordinator/run-isolated.sh` (không mạng).

**Trạng thái: `partial`.** Đạt < 100 MiB không mất dữ liệu và vẫn qua oracle đã khóa. Chưa đạt ≤ 50 MB bằng đường đã kiểm trong trình duyệt. RAM vẫn > 1,3 GB. Giấy phép: trường license đã xác minh, tính phân phối chung CHƯA RÕ.

## 1. Kết luận ngắn

- **EXPERIMENT, ĐÃ XÁC MINH:**
  - Không biến thể **raw** lossless nào xuống dưới 100 MiB. Nhỏ nhất là V3 (bỏ mọi index phụ): 137,2 MB.
  - **Nén lưu trữ thì đạt:** ngay cả DB gốc không đổi gzip -9 chỉ còn **76,5 MB** (< 104.857.600 B).
  - Hai biến thể nén đã chạy thật trong trình duyệt bằng `DecompressionStream('gzip')`: V4 (V3.gz, 54,6 MB) và V4b (V2.gz, 71,4 MB). **Cả hai giữ 9/10 oracle khóa**, chỉ #3 trượt như E5, và 8b/10b đều pass.
- **≤ 50 MB:** chỉ đạt với **brotli -q 9 trên V3 = 45,0 MB**, mới đo kích thước, chưa kiểm giải nén trong trình duyệt. Với gzip thì không biến thể lossless nào ≤ 50 MB (V3.gz = 54,6 MB). Không chạy tập con lossy vì điều kiện kích hoạt V5 (không có tệp lưu trữ < 100 MiB) không xảy ra.
- **Cái giá:**
  - V3 làm trang gene/motif/expression chậm **20–30 lần** (#2: 46 → 1.445 ms).
  - V2 (bỏ 5 index theo luật đăng ký) không chậm, nhưng chỉ nhỏ hơn V0 7,6%.
- **Đề xuất ship (SUY LUẬN):** V2.gz hoặc V0.gz. Tổng tải giảm từ 227 MB còn khoảng 88 MB, cold start tăng khoảng 0,4 s do giải nén, request không chậm. V0.gz chưa chạy trong trình duyệt; V4b (V2.gz) đã chạy.

## 2. Bảng trước/sau (trung vị 3 lần chạy; loopback, không phải mạng thật)

| Biến thể | Tệp lưu trữ (B) | gzip -9 | brotli -q 9 | Cold start ms | Giải nén/tải DB ms | Peak JS heap MB | Peak RSS Chromium MB | Byte tải | Oracle | Req #2 ms |
|---|---|---|---|---|---|---|---|---|---|---|
| V0 gốc | 211.009.536 | 76.473.628 | 60.247.320 | 1.365 | 352 | 642,2 | 1.567 | 227.280.045 | 9/10 (#3) | 46 |
| V1 VACUUM | 210.415.616 | 75.937.235 | không đo (dừng) | 1.270 | 332 | 640,5 | 1.550 | 226.686.125 | 9/10 (#3) | 47 |
| V2 bỏ 5 index (R-idx) | 194.920.448 | 71.440.851 | 56.446.562 | 1.056 | 271 | 594,3 | 1.507 | 211.190.957 | 9/10 (#3) | 45 |
| V3 bỏ mọi index phụ | 137.232.384 | 54.567.086 | **45.040.683** | 943 | 162 | 423,3 | 1.350 | 153.502.893 | 9/10 (#3) | **1.445** |
| **V4** = V3.gz, gunzip trong trình duyệt | **54.567.086** | — | — | 1.417 | 665 | 448,4 | 1.344 | **70.837.595** | 9/10 (#3) | 1.391 |
| **V4b** = V2.gz (post-hoc) | **71.440.851** | — | — | 1.784 | 960 | 594,3 | 1.519 | **87.711.360** | 9/10 (#3) | 45 |

Nguồn số liệu: `r3-evidence/measure-log.jsonl` (mỗi lần chạy một dòng) và `variants.json` (kích thước, integrity, số dòng).

- **V1–V3:** `PRAGMA integrity_check = ok`; 16/16 bảng khớp số dòng V0; 4 view còn nguyên. Chạy lại oracle-expected.sh và oracle-sup.sh của E5 trên từng tệp cho **0 khác biệt** so với 27 giá trị đã khóa.
- **Thời gian từng request** (V3/V4 so với V0):
  - #2: 46 → 1.391–1.445 ms;
  - #3: 53 → 1.189–1.395 ms;
  - #4: 30 → 647–893 ms;
  - #10: 26 → 543–566 ms;
  - #9: 77 → 321–383 ms.
- Nguyên nhân (SUY LUẬN): bỏ `idx_promoter_motif_*` và `idx_sample_gene_gene_id` buộc quét toàn bảng 1,6 triệu và 1,1 triệu dòng.

**So với E5:**
- Byte tải V0 = 227.280.045 B, hơn E5 405 B vì harness `app-v.html` dài hơn.
- Peak JS heap 642 MB, khớp E5 (641,7). RSS 1.567 MB, so với E5 1.722; lần chạy đầu của tôi là 1.733 MB.
- Cold start 1,37 s so với E5 3,0 s. Máy hôm nay tải nhẹ hơn, nên **chỉ so sánh tương đối trong run này**.

## 3. Mục tiêu

| Mục tiêu | Đạt? | Với cái giá |
|---|---|---|
| Tệp < 100 MiB, lossless, qua oracle khóa | **Có (EXPERIMENT)**: V4 54,6 MB và V4b 71,4 MB chạy trong trình duyệt, 9/10. V0.gz 76,5 MB có kích thước đạt nhưng chưa chạy trong trình duyệt | Cold start +0,05 s (V4) đến +0,4 s (V4b); thêm khoảng 25 dòng mã harness/app shell để gunzip. Đây không phải sửa mã Synergy |
| Tệp ≤ 50 MB | **Chưa đã kiểm**: chỉ V3.br 45,0 MB, chưa thử giải nén brotli trong trình duyệt | V3 chậm 20–30× ở trang chi tiết; cần đường giải nén brotli (CHƯA RÕ) |
| Peak RSS ≤ 1 GB (A-C18) | **Không** | Thấp nhất 1.342 MB (V4). DB vẫn nằm cả trong heap JS lẫn FS Wasm |
| Tổng tải ≤ 50 MB | **Không** | Thấp nhất 70,8 MB (V4). Riêng `.wasm` PHP là 13,7 MB |

## 4. Kiểm kê giấy phép (DESK + đọc tệp; không kết luận pháp lý)

| Thành phần | Giấy phép quan sát | Nguồn | Nhãn |
|---|---|---|---|
| Mã Synergy (`www/LICENSE`) | MIT, © 2014 Niklas Mähler | tệp trong bản sao | ĐÃ XÁC MINH |
| CodeIgniter `CI_VERSION = 3.0-dev`, `www/system/` | **168/168** tệp PHP có header "Open Software License version 3.0" | `licences.json` | ĐÃ XÁC MINH |
| `www/application/` (config/template của CI) | 22 tệp header **AFL-3.0**, 34 tệp không header (mã của tác giả, theo MIT gốc) | `licences.json` | ĐÃ XÁC MINH |
| Văn bản OSL đi kèm | Header CI ghi "bundled … in license.txt / license.rst", nhưng **không có** tệp này trong `www/`; tệp giấy phép duy nhất là `www/LICENSE` (MIT) | `licences.json` | ĐÃ XÁC MINH (thiếu tệp) |
| `@php-wasm/*` 3.1.66 (web, web-7-4, universal, logger, progress, scopes, stream-compression, fs-journal, web-service-worker), `@wp-playground/common` | `GPL-2.0-or-later`; `@php-wasm/util` có `license: null` trong package.json nhưng tệp LICENSE là GPL v2 | `pkgs/*/package.json`, LICENSE | ĐÃ XÁC MINH |
| `@php-wasm/web@0.1.18` (chỉ dùng cho thử PHP 5.6 ở E4, không trong đường V2) | `(GPL-2.0-or-later OR MPL-2.0)`, không có tệp LICENSE | package.json | ĐÃ XÁC MINH |
| `ini` 4.1.2 / `wasm-feature-detect` 1.8.0 | ISC / Apache-2.0 | package.json | ĐÃ XÁC MINH |
| Giấy phép của mã C bên trong `.wasm` (PHP, SQLite, libxml…) | Không kiểm | — | CHƯA RÕ |
| `mysql2sqlite` (công cụ chuyển đổi, **không** ship trong gói chạy) | Tệp không có header giấy phép; repo upstream `dumblob/mysql2sqlite` = MIT (GitHub API, 27/11/2026) | API | ĐÃ XÁC MINH |
| Dữ liệu (Zenodo 4320979) | `cc-by-4.0`; mô tả "the associated application has now reached the end of its life" | Zenodo API, 27/11/2026 | ĐÃ XÁC MINH |

**Câu hỏi ranh giới phân phối (CHƯA RÕ):**

1. **Tải riêng.** Runtime GPL (`@php-wasm`) là tệp JS/Wasm tách biệt, được trình duyệt tải và *thông dịch* mã PHP OSL/MIT. Mã ứng dụng không liên kết vào binary GPL. Đây là kịch bản "interpreter chạy chương trình".
2. **Gộp.** Cả hai nằm chung một repo công khai và một gói BagIt, tức phân phối tổng hợp.
3. **Shim GPL trong lớp ứng dụng.** Nếu thêm MySQL-on-SQLite (GPL-2.0) vào lớp PHP (C-C5), mã GPL được `require` cùng tiến trình với mã OSL. Đây là trường hợp gần "kết hợp" hơn cả.

Tôi không đưa kết luận pháp lý. Việc có thể làm mà không cần kết luận (SUY LUẬN):
- bổ sung văn bản OSL-3.0 / AFL-3.0 / GPL-2.0 / CC-BY-4.0 vào NOTICE;
- tách thư mục runtime GPL khỏi mã ứng dụng;
- không gộp shim GPL nếu chưa có ý kiến.

**Phụ, không đổi kết luận:** Zenodo API cho thấy bản dump có 54 lượt tải (53 unique) và 574 lượt xem kể từ 2020. Đây là tín hiệu nhu cầu yếu cho C-C19, chỉ là thống kê kho, không phải hành vi người dùng app.

## 5. Claim được kiểm

| Claim | Kết quả | Bằng chứng |
|---|---|---|
| **A-C18** (≤ 40–50 MB nén **và** ≤ 1 GB RAM bằng VACUUM/index/nén, hoặc tập con) | **refuted** cho nhánh lossless | Nén lossless thấp nhất có kiểm trình duyệt là 54,6 MB; brotli 45,0 MB chưa kiểm trình duyệt. RSS thấp nhất 1.342 MB > 1 GB. VACUUM chỉ giảm 0,3%. Nhánh tập con chưa thử |
| **B-C18** (tập con ≤ 50 MB giữ được truy vấn cốt lõi) | **unresolved** | Không chạy V5 (điều kiện kích hoạt đã đăng ký không xảy ra) |
| **C-C14** (211 MB > 100 MiB/tệp, cần LFS / host ngoài / tập con) | **supported** về ràng buộc; **refuted** về hệ quả "cần" | Raw lossless thấp nhất 137 MB > 100 MiB. Nhưng gzip-at-rest + gunzip trong trình duyệt đạt < 100 MiB mà không cần LFS hay tập con (V4, V4b) |
| **C-C15** (OSL-3.0 + GPL, tương thích CHƯA RÕ) | **supported** (đủ dữ kiện); tương thích **unresolved** | 168 tệp OSL-3.0, 22 AFL-3.0, php-wasm GPL-2.0-or-later; thiếu tệp văn bản OSL trong gói |
| **C-C5** (phần giấy phép: shim MySQL-on-SQLite GPL-2.0) | **unresolved** | Không thử shim trong V2; ranh giới (3) ở §4 |
| **D-C29** | **unresolved / không đánh giá** | Tôi không có văn bản claim này trong tệp được phép đọc ở vòng này; không suy đoán nội dung |

## 6. Sai lệch, thất bại, an ninh

- **Sai lệch:** xem mục Deviation trong prereg (V0 thử khói bị ghi đè, V4b post-hoc, brotli chỉ đo kích thước).
- **Thêm:**
  - Nén V1 bị **dừng giữa chừng** (TaskStop) để không tranh CPU với lần đo V4. `v1.db.gz` đã xong (75.937.235 B); `v1.db.br` (40,4 MB) là **tệp dở, không hợp lệ**, không dùng.
  - Tệp trung gian `work-v2.db` và `work-v3.db` còn trong scratch; không xóa, theo luật không xóa.
- **Thất bại:**
  - không đo được tải qua mạng thật;
  - không thử V0.gz trong trình duyệt;
  - không thử giải nén brotli;
  - không chạy V5.
- **An ninh:**
  - Mọi `sqlite3`/`gzip`/`brotli`/Chromium/php-wasm và evaluate.py chạy qua `run-isolated.sh`.
  - Host chỉ `cp`, `sha256sum`, đọc tệp, và 2 request API (GitHub `dumblob/mysql2sqlite/license`, Zenodo 4320979).
  - sha256 của `TV/.../synergy.db` và bản sao vẫn là `95ebe6bf…e647` sau thí nghiệm.
  - Không gặp nội dung chứa chỉ dẫn nhắm vào agent.
- **Phiên bản:** Chromium 158.0.8127.36; `@php-wasm/web-7-4@3.1.66` (PHP 7.4.33); SQLite (Python, trong sandbox) 3.54.1.
