# Tiếp quản V1 (Agent A tiếp quản từ Agent D)

- **Thời điểm tiếp quản:** 2026-11-27 00:29 +07 (time box 75 phút, kết thúc trước 01:44 +07).
- **Nhiệm vụ:** Hoàn tất thí nghiệm V1 (Kant TSI trên `@php-wasm/web-7-4@3.1.66`) theo đúng bản đăng ký trước đã khóa của Agent D tại `RUN/agent-d/r3-v1-prereg.md` (không sửa tệp của Agent D, không đổi giá trị kỳ vọng đã khóa).
- **Thư mục làm việc độc lập:** `RUN/scratch/agent-a/v1/` (sao chép nguyên trạng bằng `cp -a` từ `RUN/scratch/agent-d/v1/` lúc 00:30 +07; không sửa bất kỳ tệp nào trong `RUN/scratch/agent-d/` hay `TV/`).

## 1. Hiện vật kế thừa và đối chiếu SHA-256 (kiểm độc lập lúc 00:30–00:31 +07)

| Hiện vật | Kích thước (B) | SHA-256 Agent A tự đo | Khớp `r3-v1-prereg.md` của D? |
|---|---:|---|---|
| `scratch/agent-d/quarantine/kant.sql` | 6.309.469 | `9dd75bd3b28b594c0016c7e98eb98b6d07b6bb6a954b1c7d89430e21bf30589f` | **KHỚP** |
| `scratch/agent-d/quarantine/src_package.zip` | 1.528.912 | `1b5c89117c0a4bd86e9a8e6e4c760d6e24a89462a7f9adb56178b87c7e4efdaa` | **KHỚP** |
| `tools/mysql2sqlite` (bản E5 `d14d22ad`) | — | `2c8bcdb6bb9f46714dc5dab5177bc84bd939a67331b733a6d3a648b5eb587a70` | **KHỚP** |
| `pkgs/php-wasm-web-7-4-3.1.66/index.js` | — | `2f4293a43e587ae850e6c20a47b90084511e2e71a0871f36b07535daea8d08de` | **KHỚP** |
| `pkgs/php-wasm-web-7-4-3.1.66/asyncify/7_4_33/php_7_4.wasm` | — | `fe9aaacbe1740fc2937fcd58c7196f658d56a8ec605820c8efec1a7241cf051c` | **KHỚP** (`conversion.json`) |
| `pkgs/php-wasm-web-7-4-3.1.66/jspi/7_4_33/php_7_4.wasm` | — | `c33f41d88ba19cdff27301c90a63821711b287bd932ba03bc388376d666d07db` | **KHỚP** (`conversion.json`) |
| `db/kant.baseline.db` (DB SQLite sau convert của D) | 6.717.440 | `590ae9ddb2d89825ef3c68330f3b615ad827625c5a52a9be077248fc8b3633bf` | Ghi nhận mốc kế thừa |

- **Kiểm tra diff mã nguồn `source/src_package` vs `www/`:** Chỉ duy nhất tệp `www/config.php` khác bản gốc (đổi PDO DSN sang `sqlite:/db/kant.db`). Mọi tệp PHP còn lại trong `www/` còn nguyên bản từ `src_package.zip`.
- **Kiểm tra live captures (`live/*.txt`):** Đủ cả 6 tệp tương ứng 6 route khóa trước (`live-stats.txt`, `live-languages.txt`, `live-editions.txt`, `live-label-root.txt`, `live-firsturn.txt`, `live-passage.txt`), đều đọc được đầy đủ. Dự kiến **0 yêu cầu mạng mới** tới `urncts.eu`.

## 2. Thành phần kế thừa vs không tái sử dụng trực tiếp làm kết quả cuối

- **Kế thừa trực tiếp:**
  - Bản đăng ký trước đã khóa của D (`RUN/agent-d/r3-v1-prereg.md`), 6 tệp live capture trong `live/`, bộ gói `pkgs/` và `tools/mysql2sqlite` từ E5, tệp `db/kant.baseline.db` và `expected-sql.json` (nhưng Agent A sẽ chạy script kiểm độc lập trong sandbox để tự xác nhận số dòng, integrity, cấu trúc URN và giá trị kỳ vọng SQL trước khi công nhận).
  - Các script harness `harness/srv.py`, `harness/drive.py`, `harness/evaluate.py` (đã đọc toàn văn và xác nhận khớp spec).
- **Không tái sử dụng trực tiếp làm kết quả đo cuối cùng của Agent A:**
  - `results/baseline-dsn.json` và `results/baseline-dsn-req-*.json` do D chạy trước khi dừng: giữ nguyên làm tham chiếu chẩn đoán (cho thấy 6/6 route trả HTTP 500 vì `require(../config.php)` không tìm thấy tệp do CWD của `PHPRequestHandler` không nằm trong `/www/plain`, cộng cảnh báo `headers already sent` ở `/plain/stats.php`), nhưng Agent A sẽ **tự chạy lại lần đo baseline (`a-baseline-dsn`) và toàn bộ các lần chạy sau vá (`a-patched-r1..r3`)** trong `RUN/scratch/agent-a/v1/` thông qua `RUN/coordinator/run-isolated.sh` để mọi phép đo báo cáo đều do Agent A trực tiếp thực thi và xác minh.

## 3. Kế hoạch tiếp tục thực thi

1. Kiểm độc lập `db/kant.baseline.db` và `expected-sql.json` trong sandbox (`run-isolated.sh`), kiểm thêm rủi ro `LIKE ... \_` của SQLite trên tập URN trong DB.
2. Tự chạy lại `a-baseline-dsn` (chỉ đổi PDO DSN) trong sandbox và chạy `evaluate.py` để ghi nhận kết quả baseline.
3. Chẩn đoán và áp bản vá/cấu hình tối thiểu theo đúng chính sách của D (PDO DSN config, xử lý CWD/output_buffering của runtime/harness nếu là sai khác môi trường SAPI, polyfill PHP 8 `str_contains`/`str_ends_with`, vá SQL nếu còn lỗi), đếm và phân loại từng hunk rõ ràng, giữ nguyên mã gốc `source/src_package` để xuất `diff -ru`.
4. Chạy lặp 3 lần sau vá (`a-patched-r1`, `a-patched-r2`, `a-patched-r3`) trong sandbox, đánh giá độc lập cả 6 live-derived oracle và 6 SQL-derived oracle, ghi nhận metrics (cold start, request ms, JS heap, peak Chromium RSS, bytes tải về) và tổng hợp báo cáo.
