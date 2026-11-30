# R3 / V2 — Pre-registration (Agent C)

Viết 2026-11-27, **trước mọi phép đo** của V2. Không sửa sau khi đo; sai lệch ghi ở mục "Deviation" có ngày, nối vào cuối.

## Câu hỏi
Synergy hồi sinh có xuống dưới 100 MiB/tệp (GitHub) và lý tưởng ≤ 50 MB mà vẫn qua **10 oracle E5 đã khóa** không? Tác động lên tải, RAM, thời gian? Tổ hợp giấy phép có phân phối được không? Claim: A-C18, B-C18, C-C14, C-C15, C-C5 (phần giấy phép), D-C29.

## Đầu vào (bản sao, `WD = RUN/scratch/agent-c/v2/`)
- `WD/db/synergy.db` sao từ `TV/scratch/w3/e5run/db/synergy.db`. sha256 bản gốc = bản sao = `95ebe6bf3896a9fe2fcc69cde4eed2deebe140eb1469a4ac8de7558a4afbe647`, 211.009.536 B (đã kiểm trước khi viết tệp này).
- Sao nguyên trạng từ `TV/scratch/w3/e5run/`: `www/`, `pkgs/`, `harness/` (drive.py, srv.py), `shims/`, `tools/`, `app.html`, `filelist.json`. Sao `TV/w3/e5/harness/` → `WD/e5harness/` (evaluate.py, oracle-expected.sh…).
- Oracle khóa: `TV/w3/e5/oracle-preregistered.md`. Giá trị kỳ vọng: `TV/w3/e5/evidence/oracle-expected.txt` + `oracle-expected-supplementary.txt` (sao vào `WD/oracle/`). **Không đổi giá trị kỳ vọng cho mọi biến thể lossless.**
- Runtime: `@php-wasm/web-7-4@3.1.66` (PHP 7.4.33), Chromium hệ thống (ghi version từ drive.py), như E5.

## Ranh giới thực thi
Mọi lệnh `sqlite3`, `gzip`, `brotli` trên DB, mọi Chromium/php-wasm, evaluate.py và script đo của tôi chạy qua `RUN/coordinator/run-isolated.sh WD …`. Host chỉ `cp`, `sha256sum`, đọc tệp.

## Thay đổi harness (chỉ mã đo, không phải mã app)
- `WD/app-v.html` = bản sao `app.html`, sửa đúng hai điểm: (1) URL DB lấy từ tham số `db` (mặc định `synergy.db`), vẫn ghi vào `/db/synergy.db` trong FS Wasm (config app không đổi); (2) nếu `gz=1`, tải tệp `.gz` và giải nén trong trình duyệt bằng `DecompressionStream('gzip')` trước khi ghi. Không đổi PLAN request, không đổi mã app, không đổi patch E5.
- `WD/bytes.py` (mã của tôi): tổng byte tải = tổng kích thước tệp của mọi `GET … 200` trong `results/<run>.srv.log` (cùng phương pháp E5 `download-bytes.json`).

## Biến thể (mỗi biến thể là một tệp mới trong `WD/db/`; không ghi đè `synergy.db`)
| ID | Mô tả | Loại |
|---|---|---|
| V0 | `synergy.db` nguyên trạng (baseline đo lại) | — |
| V1 | `VACUUM INTO` từ V0 | lossless |
| V2 | V0, bỏ index theo luật R-idx dưới đây, rồi `VACUUM INTO` | lossless (dữ liệu); hiệu năng có thể đổi |
| V3 | V0, bỏ **mọi** index phụ không-unique (giữ PK/autoindex), rồi `VACUUM INTO` | lossless dữ liệu; cận dưới kích thước; hiệu năng có thể xấu |
| V4 | Nén lưu trữ: tệp `.gz` (gzip -9) của biến thể lossless nhỏ nhất đạt 10/10, giải nén phía trình duyệt (`gz=1`) | lossless; đo thêm chi phí giải nén |
| V5 | **Chỉ chạy nếu** không biến thể V1–V4 nào có tệp lưu trữ < 100 MiB: tập con giữ FK theo luật R-sub | lossy |

**Luật R-idx (V2), cố định trước khi đo:** bỏ index phụ không-unique X nếu (i) X trùng tiền tố trái của PK/index khác cùng bảng, **hoặc** (ii) cột của X không xuất hiện trong WHERE/JOIN-điều-kiện-dẫn-đường của bảng đó trong `www/application/**` (quét tĩnh 27/11) và không thuộc mã hệ thống CodeIgniter dùng (session GC dùng `last_activity` → giữ). Áp dụng ra: bỏ `idx_corr_gene1_id` (tiền tố của PK `(gene1_id, gene2_id)`), `idx_sample_gene_sample_id` (sample_id chỉ ở ORDER BY sau lọc gene_id và JOIN tới PK `sample.id`), `idx_experiment_sample_sample_id`, `idx_experiment_sample_experiment_id` (bảng 371 dòng quét toàn bộ, JOIN đi qua PK của sample/experiment), `idx_operon_gene_operon_id` (operon_id không được app tham chiếu). Giữ mọi index khác.

**Luật R-sub (V5, nếu chạy):** giữ toàn bộ bảng tham chiếu nhỏ (genelist, motif, experiment, sample, experiment_sample, go, operon, ci_sessions); giữ gene có `id % 5 = 1`; bảng phụ thuộc lọc theo gene còn lại (promoter, promoter_motif qua promoter, sample_gene, go_gene, operon_gene, genelist_gene, corr khi **cả hai** đầu còn). Không chọn gene theo oracle.

## Phép đo (mỗi biến thể chạy trình duyệt 3 lần, báo trung vị; như E5)
- Kích thước tệp (B, MiB); `gzip -9` và `brotli -q 9` (kích thước nén; brotli có trong sandbox thì dùng, không có thì ghi rõ).
- `cold_first_page_ms`, `php_boot_ms`, `db_mounted_ms` (loopback); peak JS heap (`performance.memory`); peak tổng RSS Chromium (drive.py); tổng byte tải (bytes.py); thời gian từng request.
- Oracle: evaluate.py của E5, không sửa, trên 10 request tính điểm + 8b/10b bổ sung.
- Tính toàn vẹn dữ liệu (V1–V3): `count(*)` 16 bảng khớp V0, `PRAGMA integrity_check` = ok, và oracle-expected.sh chạy trên tệp biến thể cho cùng giá trị khóa.

## Luật pass/fail
- Biến thể lossless **đạt** nếu: 10/10 hoặc 9/10 với đúng #3 trượt như E5 (lỗi spec oracle đã biết, vẫn tính trượt), integrity ok, số dòng khớp.
- Mục tiêu "< 100 MiB" đạt nếu **tệp lưu trong repo** (raw hoặc .gz) < 104.857.600 B; "≤ 50 MB" đạt nếu ≤ 50.000.000 B.
- V5: báo oracle nào giữ được kỳ vọng khóa, oracle nào **không thể** (thành task mới, không tính pass).
- Hiệu năng không phải điều kiện pass; báo thay đổi so với V0.

## Giấy phép (desk + đọc tệp)
Đọc `www/LICENSE`, header `www/system/**` (CodeIgniter), `package.json` các gói trong `pkgs/`, header `TV/scratch/w3/e5run/db/mysql2sqlite`, metadata Zenodo dữ liệu (1 request nếu cần). Không kết luận pháp lý ngoài nguồn.

## Time box
60 phút. Hết giờ thì dừng và báo phần đã đo.

## Deviation (2026-11-27, nối thêm sau khi đo)
1. Một lần chạy V0 thử khói thủ công (tên `v0-r1`, cold 2.409 ms, 9/10) bị `measure.py` ghi đè cùng tên; không dùng trong bảng. Ba lần V0 tính điểm là của `measure.py`.
2. **Thêm sau khi thấy kết quả (không đăng ký trước):** V4b = `v2.db.gz` giải nén trong trình duyệt, vì V3 (biến thể nhỏ nhất) làm request #2/#3 chậm 20–30×. Báo riêng, gắn nhãn post-hoc.
3. Brotli chỉ đo kích thước lưu trữ (`brotli -q 9`); **không** thử giải nén brotli trong trình duyệt (không xác minh `DecompressionStream` hỗ trợ brotli trong Chromium này). Kích thước brotli chỉ là tiềm năng.
4. evaluate.py và bytes.py được gọi qua `measure.py` bên trong `run-isolated.sh` (đúng ranh giới).
