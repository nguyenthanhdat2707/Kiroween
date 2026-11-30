# Các patch E5 áp lên Synergy v1.0.0 (Zenodo 4320999). Mỗi thay đổi là một tổn thất độ trung thực

Tổng cộng 10 hunk: 2 hunk trong file config (không tính) và **8 hunk code** (ngưỡng ≤ 15).

| File diff | Hunk | Tính? | Lý do (1 dòng) |
|---|---|---|---|
| `c1-config-database.diff` | 1 | không (config) | `dbdriver` đổi `mysqli` → `sqlite3` (driver có sẵn trong CI 3.0-dev); `database` = `/db/synergy.db`. Không có MySQL server trong trình duyệt |
| `c2-config-base_url.diff` | 1 | không (config) | `base_url` = `http://127.0.0.1:8765/www/` để asset tĩnh (CSS/JS) tải từ server cục bộ của harness |
| `01-header-git-describe.diff` | 1 | **có** | `` `git describe` `` (backtick → `shell_exec` → `popen`) trong header. php-wasm không có spawn handler nên **request treo vĩnh viễn**. Thay bằng chuỗi tĩnh `'v1.0.0'` (tag của bản phát hành) |
| `02-MY_Controller-regexp.diff` | 1 | **có** | SQLite không có `REGEXP`. Đăng ký hàm `regexp()` (PCRE, không phân biệt hoa thường như MySQL `utf8_general_ci`) trên kết nối, cho `motiflist_view` và `tflist_view` |
| `03-Gene_model-found_rows.diff` | 3 | **có** | Bỏ `SQL_CALC_FOUND_ROWS`. Lưu câu SQL đã lọc trước LIMIT (`get_compiled_select('', FALSE)`). Thay `SELECT FOUND_ROWS()` bằng `SELECT COUNT(*) FROM (…)` |
| `04-Genelist_model-found_rows.diff` | 3 | **có** | Giống mục trên, cho datatable của các list (go/motif/coexp/regulatory) |

**Không cần sửa:**
- `CONCAT()`: SQLite 3.51 trong php-wasm có sẵn hàm `concat()`.
- `"&#x2713;"` để trong dấu nháy kép: SQLite vẫn chấp nhận vì tính năng DQS legacy còn bật.
- `implode($genes, "','")` với thứ tự tham số cũ: PHP 7.4 chỉ báo deprecation. Lỗi bị ẩn vì host là `127.0.0.1:8765`, nên index.php chọn `production`.
- Không cần sửa gì riêng cho phiên bản PHP 7.4.

**Ngoài app (bước convert DB):**
- Tạo lại 4 VIEW (`views.sql`), vì `mysql2sqlite` âm thầm bỏ các khối `/*!50001 … VIEW */`.
- Bỏ introducer `_utf8`.
