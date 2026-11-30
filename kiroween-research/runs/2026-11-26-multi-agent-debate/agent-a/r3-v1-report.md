# Báo cáo Thí nghiệm V1 — Công thức Synergy có tổng quát hóa sang ứng dụng PHP+MySQL thứ hai (Kant TSI)?

- **Thực hiện:** Agent A (tiếp quản từ Agent D lúc 2026-11-27 00:29 +07; hoàn tất ~00:40 +07; thời lượng tổng cộng D ~9 phút + A ~11 phút = **~20 phút** / time box 75 phút).
- **Đăng ký trước đã khóa:** `RUN/agent-d/r3-v1-prereg.md` (không sửa đổi) · **Nhật ký tiếp quản & kiểm hash:** [`r3-v1-takeover.md`](r3-v1-takeover.md).
- **Bằng chứng nhỏ (≤ 300 KB):** [`r3-evidence/`](r3-evidence/) · **Tóm tắt máy đọc:** [`r3-v1-summary.json`](r3-v1-summary.json).
- **Ranh giới thực thi:** Toàn bộ chuyển đổi SQL, kiểm tra DB SQLite và chạy Chromium + `php-wasm` đều chạy trong `RUN/coordinator/run-isolated.sh` trên `RUN/scratch/agent-a/v1/` (chỉ có giao diện mạng `lo`, 0 kết nối ngoài; Agent A thực hiện **0 yêu cầu mạng mới** tới `urncts.eu`, dùng 6 bản chụp gốc trong `live/` của Agent D).

---

## 1. Kết luận ngắn (EXPERIMENT — ĐÃ XÁC MINH)

- **Trạng thái kỹ thuật theo luật khóa trước:** **`PASS`** (nhưng là **tổng quát hóa có điều kiện**, không phải "tái dùng nguyên xi không cần chỉnh sửa").
- **Kết quả kiểm chứng trên Kant TSI** (Zenodo `22769366`, PHP thuần + MySQL 8.0.45 dump 6,31 MB, không dùng `MySQL-on-SQLite`, dùng đúng `@php-wasm/web-7-4@3.1.66` của E5):
  - **Chuyển đổi DB:** 9/9 bảng khớp chính xác số tuple `INSERT` (`urndata`: 1.892, `workdata`: 14, v.v.), 0 VIEW/TRIGGER/PROCEDURE bị bỏ sót, `PRAGMA integrity_check = ok`, `foreign_key_check = []`, 14/14 chuỗi có dấu nháy `\'` (`Kant's Werke...`) giữ nguyên (`r3-evidence/conversion.json`, `r3-evidence/a-db-verify.json`).
  - **Chạy Baseline chỉ đổi DSN (`a-baseline-dsn`):** **0/6 HTTP 200** (0/6 SQL, 0/6 live) — cả 6 route lỗi HTTP 500 vì `PHPRequestHandler` của `php-wasm` **không tự `chdir` vào thư mục chứa script** (`/www/plain`) khiến `require('../config.php')` thất bại, đồng thời `output_buffering = 0` mặc định gây `PHP Warning: Cannot modify header information` ở `/plain/stats.php` → `doccount.php:2` (`r3-evidence/a-baseline-dsn-evaluation.json`).
  - **Chạy sau khi sửa 2 điểm SAPI trong harness (`a-sapi-only`, 0 hunk mã app):** **4/6 HTTP 200** (4/6 SQL pass, 3/6 live pass), bóc tách chính xác lỗi **PHP 8.0 API không có trên PHP 7.4.33** ở route #5 (`str_ends_with()`) và route #6 (`str_contains()`) (`r3-evidence/a-sapi-only-evaluation.json`).
  - **Chạy sau khi thêm 1 hunk polyfill PHP 8 (`a-patched-r1`, `r2`, `r3`):**
    - **SQL-derived oracles:** **6/6 PASS** ở cả **3/3 lần chạy** (hash SHA-256 của cả 6 response giống hệt nhau từng byte qua cả 3 lần chạy, 0 PHP warning/error).
    - **Live-derived oracles (`urncts.eu`):** **4/6 PASS** ở cả **3/3 lần chạy** (Route #2, #3, #4, #6 đạt). **2/6 không khớp live (#1 và #5)** đã được chứng minh bằng dữ liệu dump thô là do **độ trôi phiên bản dữ liệu (version drift)** giữa dump Zenodo ngày 2026-09-15 và bản sống `urncts.eu` ngày 2026-11-27, không phải lỗi chuyển đổi hay lỗi app (`r3-evidence/a-db-verify.json`, `r3-evidence/a-patched-r1-evaluation.json`).
  - **Tổng số patch:** **1 hunk config** (`config.php`), **1 hunk mã nguồn app** (`functions.php`, giới hạn khóa trước ≤ 15 hunk), và **2 hunk nâng cấp SAPI harness dùng lại được** (`app.html`: `chdir` theo thư mục script + `output_buffering = 4096`).
  - **Hiệu năng nhẹ hơn Synergy rất nhiều:** cold start đến trang đầu trung vị **429 ms** (Synergy: 3.020 ms), tải về **26,06 MB** (Synergy: 227,3 MB), peak JS heap **26,4 MB** (Synergy: 641,7 MB), peak RSS tổng Chromium **1.134 MB** (chỉ tăng ~117 MB trên nền idle 1.017 MB), thời gian mỗi request **5–18 ms**.

---

## 2. Kết quả từng Oracle (tách bạch Live-derived vs SQL-derived — EXPERIMENT, ĐÃ XÁC MINH)

| # | Route | Baseline DSN (`a-baseline-dsn`) | Chỉ sửa SAPI (`a-sapi-only`) | Sau vá 3 lần (`a-patched-r1..r3`) — SQL | Sau vá 3 lần — Live (`urncts.eu`) | Giải thích sai khác live (nếu có) |
|---|---|---|---|---|---|---|
| 1 | `GET /plain/stats.php` | 500 (CWD + header warning) | 200 · SQL **PASS** · Live FAIL | **PASS** (3/3, `1892` text URNs) | **FAIL** (live: `402` text URNs) | **Drift có chứng cứ:** `kant.sql` gốc có đúng `1892` tuple `INSERT INTO urndata` (`conversion.json`), còn live `urncts.eu` gom hạt thô hơn (`402`). `Document URNs: 14` và `Daterange: 2023\t2023\t1` khớp 100%. |
| 2 | `GET /plain/doclanguages.php` | 500 (CWD) | 200 · SQL **PASS** · Live **PASS** | **PASS** (3/3) | **PASS** (3/3) | Khớp từng byte (`deu 7 / deu,fra 1 / deu,lat 3 / lat 3`). |
| 3 | `GET /plain/editions.php?urnfilter=B01P06` | 500 (CWD) | 200 · SQL **PASS** · Live **PASS** | **PASS** (3/3) | **PASS** (3/3) | Khớp chính xác 2 dòng `B01P06.Text:` và `B01P06.Trans:`. |
| 4 | `GET /plain/label.php?urn=urn:cts:kant:B01P06.Text:` | 500 (CWD) | 200 · SQL **PASS** · Live **PASS** | **PASS** (3/3) | **PASS** (3/3) | Khớp từng byte (`... (2023, lat)`). |
| 5 | `GET /plain/firsturn.php?urn=urn:cts:kant:B01P06.Text:` | 500 (CWD) | 500 (`str_ends_with` undefined) | **PASS** (3/3, `...:1.1`) | **FAIL** (live: `...:1`) | **Drift có chứng cứ:** trong `kant.baseline.db` (`a-db-verify.json`), dòng `...:1` có `text = NULL`, còn văn bản nằm ở nút con `...:1.1`..`1.4`; query `WHERE text IS NOT NULL LIMIT 1` trả đúng `...:1.1`. |
| 6 | `GET /plain/passage.php?urn=urn:cts:kant:B01P06.Text:1` | 500 (CWD) | 500 (`str_contains` undefined) | **PASS** (3/3) | **PASS** (3/3) | Chuỗi chuẩn hóa khớp 100% cả 3 cụm khóa trước. Ghi nhận drift cấu trúc XML: dump dùng `<hi>` không bọc `<p>`, live bọc `<p><hi>`. |

---

## 3. Bảng phân loại từng bước so với công thức Synergy (E5)

| Bước trong quy trình | Phân loại tái sử dụng | Chi tiết thực nghiệm trên Kant TSI | Thời gian (ước tính bước) |
|---|---|---|---|
| 1. Kiểm kê & tải Zenodo + khóa hash + kiểm giấy phép | **REUSED with changes** | Quy trình tải/checksum giống E5; phát hiện điểm mới: metadata Zenodo là `CC-BY-4.0` còn `LICENSE.txt` trong zip là `MIT` (phải tách bạch hai nguồn quyền). | ~3 phút (D) + ~1 phút kiểm lại (A) |
| 2. Quét tĩnh mã nguồn & dump (`static-inventory`) | **REUSED with changes** | Tái dùng mẫu quét `shell_literal` / `mysql_specific` của E5 (Kant: 0 shell call), **nhưng phải bổ sung mẫu quét PHP 8 API** (`str_contains`/`str_ends_with` tại 30 vị trí/19 tệp) và nhận diện kiến trúc multi-entry (`plain/*.php`, `cts/`, `dts/`). | ~2 phút (D) |
| 3. Chọn route & lấy ground truth từ live site (`urncts.eu`) | **NEW manual work** | Synergy đã chết nên không có bước này; ở Kant cần đọc mã route, chọn 6 endpoint đại diện và kiểm drift giữa dump Zenodo và live. | ~3 phút (D) |
| 4. Chuyển đổi MySQL → SQLite (`mysql2sqlite` commit `d14d22ad` + `sqlite3`) | **REUSED unchanged from Synergy** | Chạy nguyên bản `awk -f tools/mysql2sqlite` (0,18 s) + `sqlite3` (0,96 s), `rc=0`, `stderr=""`; 9/9 bảng khớp tuyệt đối số dòng, không có VIEW nào bị bỏ sót. | ~1 phút (D) + ~1 phút kiểm độc lập (A) |
| 5. Cấu hình DB driver sang SQLite (`config.php`) | **REUSED with changes** | Cùng ý tưởng đổi driver như `database.php` của Synergy, nhưng vị trí và cú pháp PDO đặc thù từng app (`new PDO('sqlite:/db/kant.db')`, 1 config hunk). | ~1 phút (D) |
| 6. Chạy ứng dụng trong `php-wasm` 7.4 + Chromium headless (`app.html`, `drive.py`, `srv.py`) | **REUSED with changes** | `pkgs/` 7.4.33, `srv.py`, `drive.py` tái dùng nguyên bản; **nhưng `app.html` của E5 thất bại 6/6 trên Kant** vì Synergy dùng 1 front controller `/index.php` còn Kant là multi-entry PHP trong thư mục con → buộc bổ sung `php.chdir(scriptDir)` và `setPhpIniEntries({output_buffering:'4096'})` (nâng cấp plumbing có thể tái dùng chung cho mọi app PHP!). | ~4 phút (D baseline + A chẩn đoán & sửa SAPI) |
| 7. Vá tương thích mã nguồn app | **NEW manual work** | Lỗi khác hoàn toàn Synergy: Synergy cần 8 hunk (backtick shell + `REGEXP` + `SQL_CALC_FOUND_ROWS`); Kant cần **0 hunk SQL** trên 6 route nhưng cần **1 hunk PHP 8→7.4 polyfill** (`str_contains`, `str_ends_with`) trong `functions.php`. *(Lưu ý: nếu mở rộng sang toàn bộ app, phải đặt polyfill qua `auto_prepend_file`/`config.php` vì nhiều file không require `functions.php`.)* | ~2 phút (A) |
| 8. Đánh giá 6 oracle (3 lần lặp) & kiểm drift | **REUSED with changes** | Cấu trúc chạy lặp 3 lần + chấm tự động tái dùng từ E5, nhưng bộ so sánh (`evaluate.py`) và chứng minh drift phải viết/điều chỉnh theo ngữ nghĩa riêng của từng ứng dụng (CTS/TEI XML). | ~2 phút (A) |
| 9. Xác nhận giá trị cốt lõi & phân giải drift / ngữ nghĩa ứng dụng | **NOT AUTOMATABLE** | Cần phán đoán của người hiểu miền/bảo tồn để phân biệt "khác live do lỗi chuyển đổi" với "khác live do drift phiên bản dump Zenodo", và để xác định 6 route nào đại diện cho giá trị cốt lõi của app. | Lồng trong bước 3 & 8 |

---

## 4. Thống kê Patch Hunk & Giới hạn ngoài 6 route đã kiểm

| Tệp | Số hunk | Phân loại | Mô tả |
|---|---:|---|---|
| `www/config.php` | 1 | `config` (không tính vào trần 15 hunk mã) | Đổi PDO DSN `mysql:host=localhost;...` → `sqlite:/db/kant.db` (`r3-evidence/kant-app.diff`). |
| `www/functions.php` | 1 | `app-specific` / `php-version-polyfill` (tính: **1 hunk**) | Thêm polyfill chuẩn PHP 8.0 cho `str_contains()` và `str_ends_with()` với guard `function_exists`. |
| `app.html` (harness) | 2 | `reusable-sapi-plumbing` (không phải mã app) | `U.setPhpIniEntries(php, {output_buffering:'4096'})` và `php.chdir(scriptDir)` trước mỗi request (`r3-evidence/harness-sapi.diff`). |

**Các rủi ro ngoài 6 route mẫu (từ quét tĩnh `static-inventory.json` & `a-db-verify.json` — ĐÃ XÁC MINH):**
1. **3 truy vấn đặc thù MySQL ở route ngoài mẫu:** `versiondata.php:15` dùng `information_schema.tables`; `fancy/db_getFancyPassage.php:65` dùng `LIMIT 1,18446744073709551615`; `plain/structure.php:20` dùng `CHAR_LENGTH(text)` (SQLite dùng `LENGTH`). Chưa chạy các route này, nên **không** kết luận 100% toàn bộ Kant đều chạy không lỗi.
2. **Rủi ro ngữ nghĩa `LIKE ... \_` của SQLite:** Kant dùng `str_replace("_", "\_", ...)` kết hợp `LIKE ?` không có mệnh đề `ESCAPE '\'`. Trên Kant không phát sinh lỗi vì `a-db-verify.json` xác nhận **0/14 `workdata` và 0/1.892 `urndata` chứa dấu `_`**, nhưng với bất kỳ bộ dữ liệu CTS nào có `_` trong URN, SQLite sẽ khớp sai!
3. **Phạm vi polyfill:** 19 tệp gọi `str_contains`/`str_ends_with`, trong đó một số tệp (như `plain/clonemetadata.php`, `plain/urnlanguages.php`) chỉ `require('../config.php')` chứ không `require('../functions.php')`. Để tổng quát cho toàn app cần đưa polyfill vào `auto_prepend_file` của `php.ini` trong harness.

---

## 5. Phán quyết về giả thuyết "Công thức Synergy tổng quát hóa" (DESK + EXPERIMENT)

- **Phán quyết: HỖ TRỢ CÓ ĐIỀU KIỆN (hỗ trợ tái sử dụng hạ tầng `php-wasm` + `mysql2sqlite`, BÁC BỎ kỳ vọng "chạy thẳng không đụng tay").**
  - **Điều được chứng minh (EXPERIMENT — ĐÃ XÁC MINH):** Cốt lõi kỹ thuật của E5 (`mysql2sqlite` + `@php-wasm/web-7-4@3.1.66` + Chromium harness) thực sự chạy được một ứng dụng PHP+MySQL thứ hai **khác hoàn toàn kiến trúc** với Synergy (PHP thuần đa điểm vào + PDO prepared statements + MySQL 8.0.45 dump, thay vì CodeIgniter 3 + `mysqli` + MariaDB 10.3.25) với **6/6 SQL-derived oracle pass (3/3 lần chạy)**, **4/6 live-derived pass** (2/6 drift đã chứng minh), chỉ cần **1 hunk mã polyfill + 1 hunk config** trong tổng ~20 phút và trọng lượng trình duyệt rất nhẹ (**26 MB tải, 429 ms cold start**).
  - **Bài học kiến trúc cực quan trọng cho E1/E1+ (SUY LUẬN từ EXPERIMENT):** Hai lỗi đầu tiên làm sập 6/6 route của Kant (`chdir` cho multi-entry PHP và `output_buffering = 4096`) **không nằm trong bài học của Synergy**, chứng minh rằng mỗi lớp kiến trúc PHP mới làm lộ lỗ hổng SAPI mới trong harness — nhưng cả hai đều là **plumbing tất định dùng lại được** cho mọi app sau (cùng với `auto_prepend_file` cho polyfill PHP 8 và `setSpawnHandler` từ E5!). Điều này củng cố mạnh **E1/E1+ thiên về lớp plumbing tất định vững chắc** hơn là phụ thuộc AI đoán lỗi.
- **Điều `n = 2` (Synergy + Kant) KHÔNG chứng minh được:**
  1. Không chứng minh tỷ lệ thành công trên quần thể app PHP+MySQL lớn hơn (chưa thử WordPress/Drupal/Symfony/Laravel hay app cần C-extension `gd`/`imagick`/`intl`/`curl` hoặc ghi file/session phức tạp).
  2. Không chứng minh cho bất kỳ stack nào ngoài PHP+MySQL (Python/Django/Pyramid trên Pyodide vẫn chưa có ca thực nào chạy được).
  3. Không chứng minh cho toàn bộ mọi route của chính Kant (3 lỗi SQL đặc thù MySQL ở `versiondata.php`, `fancy/`, `structure.php` nằm ngoài 6 route).
  4. Không chứng minh router chiến lược đúng, AI tốt hơn quy tắc tất định, khả năng đóng gói/khôi phục độc lập E2 cho app PHP (chưa kiểm), tính tương thích pháp lý GPL-2.0 (`php-wasm`) + MIT/OSL-3.0, hay nhu cầu/sẵn sàng trả tiền của người dùng thực (H0).
