# Báo cáo E5: chạy backend gốc của Synergy trong trình duyệt (Worker W3)

- **Thời gian:** 2026-11-26, 12:49–13:31 +07 (~42 phút / time box 120 phút)
- **Oracle đăng ký trước:** [`oracle-preregistered.md`](oracle-preregistered.md). Viết trước khi convert DB. Có thêm một mục deviation ghi ngày, viết trước khi chạy app.
- **Dữ liệu:**
  - [`results.csv`](results.csv): 1 dòng cho mỗi request × lần chạy, 3 lần chạy
  - [`summary.json`](summary.json)
  - [`evidence/`](evidence/): `oracle-expected*.txt`, `oracle-eval-r{1,2,3}.json`, `metrics.json`, `download-bytes.json`, `convert-check-final-db.txt`, `patches/`, `responses/`, `screenshots/`, `hang-diagnosis/`
- **Harness:** [`harness/`](harness/)
- **Môi trường:** mọi bước convert, SQL, PHP và Chromium đều chạy trong `run-isolated.sh` (không có mạng). Trên host chỉ tải về, hash, giải nén và đọc dữ liệu (json/regex), không `eval`. Đây là luật mới sau review E4; xem mục "Tuân thủ".

## Kết luận

**`status: pass`**, ở mức **K3a**: chính mã backend gốc của Synergy (CodeIgniter 3.0-dev, 2014) chạy trong php-wasm **PHP 7.4.33** trong Chromium 158 headless, trên DB SQLite convert từ dump MySQL gốc.

- **Oracle: 9/10**, giống nhau ở cả 3 lần chạy (**ĐÃ XÁC MINH**, `evidence/oracle-eval-r*.json`). Hai request bổ sung không tính điểm (8b, 10b) cũng khớp.
- **Patch: 8 hunk code** (ngưỡng ≤ 15) và 2 hunk config. Không có thay đổi nào riêng cho phiên bản PHP, nên **không cần thử PHP 5.6**.
- Request #3 rớt **vì oracle viết sai, không phải vì app**. Oracle đăng ký chuỗi "Details for {refseq_id}", nhưng view `gene_details.php` in `orf_id` của gene. App tìm đúng gene qua accession: tiêu đề `NP_942441.1 | Synergy`, ô ORF `ssr8047`, đúng như SQL. Điểm vẫn chấm theo luật đã đăng ký (**ĐÃ XÁC MINH**, `responses/e5-final-r1-req-3.json`).

## Oracle (luật chọn và SQL trong `oracle-preregistered.md`; giá trị trong `evidence/oracle-expected.txt`)

| # | Request | Mong đợi (SQL trực tiếp) | Quan sát qua app | Kết quả |
|---|---|---|---|---|
| 1 | `GET /` | 200, title "Synergy", heading home | khớp | pass |
| 2 | `GET /gene/details/6803r01` | ORF; 111 dòng motif; 40 ký tự đầu của promoter | 111 dòng, ORF và promoter khớp | pass |
| 3 | `GET /gene/details/NP_942441.1` | "Details for NP_942441.1" và `<td>ssr8047</td>` | có `<td>ssr8047</td>`, heading là "Details for ssr8047" | **fail** (lỗi spec oracle) |
| 4 | `GET /motif/details/NP_440038.1_7` | 2 dòng, 2 gene duy nhất | 2 / 2 | pass |
| 5 | `POST /api/genetable` sSearch=sll01 | 3599 / 53 / 10 dòng | 3599 / 53 / 10 | pass |
| 6 | basket +1 +3599 → `GET /basket` | {6803r01, ssr8047} | khớp | pass |
| 7 | `load_list/coexp1` → `GET /network` | 494; 494 node; 778 edge | 494; 494; 778 (JS cytoscape gốc cũng hiện "494 nodes, 778 edges") | pass |
| 8 | `network_neighbors/6803r01/5` | 0 node | 0 | pass (kết quả rỗng) |
| 9 | `POST /api/genelist/motif` (VIEW dùng REGEXP) | 4977 / 4977 / 10 | 4977 / 4977 / 10 | pass |
| 10 | `POST /api/get_multi_flot` genes=[1] | 371 annot, 0 điểm | 371, 0 | pass (series rỗng) |
| 8b* | `network_neighbors/sll1852/5` | 379 | 379 | pass (không tính) |
| 10b* | `get_multi_flot` genes=[1313] | 371 điểm, exp đầu 0,480187646948 | khớp | pass (không tính) |

**Giới hạn của oracle:** không có ground truth từ MySQL. Oracle chỉ chứng minh rằng app đọc DB SQLite đúng như SQL trực tiếp, không chứng minh bản convert giống hệt MySQL. Bản convert được kiểm bằng số dòng (16/16 bảng khớp số tuple INSERT) và kiểm tra ngẫu nhiên các chuỗi escape.

Quy tắc chọn đã đăng ký ra G1 = gene id 1, một gene RNA không có edge, không có biểu hiện và không có refseq. Vì vậy #8 và #10 chỉ kiểm được đường xử lý "kết quả rỗng". 8b/10b bổ sung phần dữ liệu thật nhưng không tính điểm (**ĐÃ XÁC MINH**).

## Convert DB (K3a cần bước này)

- **Baseline:** `mysql2sqlite` ở commit `d14d22ad`, không sửa, chạy với gawk 5.4.1 và sqlite3 3.54.1 trong sandbox. Thời gian: awk 7,4 s, nạp 49,7 s. `rc = 0`, stderr rỗng.
- **Số dòng:** 16/16 bảng khớp đúng số tuple INSERT của dump, ví dụ `promoter_motif` 1.640.269 và `sample_gene` 1.142.309 (**ĐÃ XÁC MINH**, `convert-check-final-db.txt`).
- **Baseline làm sai:**
  - **Âm thầm bỏ cả 4 VIEW** (khối `/*!50001 … */`), không báo lỗi. Hậu quả: mọi màn hình danh sách gene list (`api/genelist/*`) sẽ hỏng (**ĐÃ XÁC MINH**).
- **Baseline làm đúng:**
  - Giữ đúng escape `\'` (ví dụ "primosomal protein N'").
  - Bỏ các tùy chọn `ENGINE`/`CHARSET`/`AUTO_INCREMENT`.
  - Giữ FOREIGN KEY.
  - Tất cả **ĐÃ XÁC MINH** bằng truy vấn kiểm tra.
- **Sửa tay (1):** tạo lại 4 VIEW từ text của dump, chỉ bỏ wrapper `/*!50001*/` và `_utf8` (`patches/db-views.sql`).
- **Kích thước DB SQLite:** **211.009.536 B (211,0 MB)**, lớn hơn file SQL text (151,1 MB) vì có 20 index. Chưa thử VACUUM hay bỏ index (**SUY LUẬN**: có thể giảm được).

## Patch app (chi tiết: `evidence/patches/README.md`; tổng: `all.diff`)

| Patch | Hunk | Lý do |
|---|---|---|
| config `database.php` | 1 (không tính) | `mysqli` → driver `sqlite3`, vốn đã có trong CI 3.0-dev |
| config `config.php` | 1 (không tính) | `base_url` trỏ về server asset cục bộ |
| 01 `views/base/header.php` | 1 | `` `git describe` `` → `'v1.0.0'` |
| 02 `core/MY_Controller.php` | 1 | đăng ký hàm `regexp()` cho SQLite, phục vụ các VIEW |
| 03 `models/Gene_model.php` | 3 | `SQL_CALC_FOUND_ROWS`/`FOUND_ROWS()` → `COUNT(*)` trên câu SQL đã lọc |
| 04 `models/Genelist_model.php` | 3 | như 03 |

Không cần sửa (**ĐÃ XÁC MINH** qua oracle):
- `CONCAT()`: SQLite 3.51 trong php-wasm có sẵn `concat()`.
- `"&#x2713;"` trong nháy kép: SQLite còn bật DQS.
- `implode($arr, $sep)` kiểu cũ: PHP 7.4 chỉ báo deprecation, và log bị ẩn ở môi trường production.
- Session cookie lưu trong DB (`ci_sessions`): ghi vào SQLite trong FS của Wasm hoạt động, basket giữ được qua các request.

## Phát hiện quan trọng: request treo khi app gọi shell

Ở lần chạy đầu, chỉ đổi config, mọi trang treo vô thời hạn (timeout 400 s, không có phản hồi).

- Console ghi: `popen(), proc_open() are unsupported on this PHP instance. Call php.setSpawnHandler()`.
- Tìm nguyên nhân bằng cách chèn `declare(ticks)` (chỉ để debug, trong bộ nhớ) và chia đôi:
  - Session, DB và controller đều chạy qua bình thường.
  - Thủ phạm là `` `git describe` `` ở dòng 42 của header.
- Như vậy php-wasm **không trả lỗi mà treo** khi gặp backtick, `exec` hay `popen` (**ĐÃ XÁC MINH**, `hang-diagnosis/`).
- Hệ quả cho K3a (**SUY LUẬN**):
  - Phải quét code app tìm lệnh gọi shell trước khi chạy.
  - Hoặc cài một spawn handler trả lỗi ngay.
  - Các tính năng Python 2 / MEME của Synergy (`run_python` → `popen`/`proc_open`) cũng sẽ treo thay vì báo lỗi nếu người dùng bấm vào. Các tính năng này được ghi `lost`.

## Phép đo (trung vị 3 lần; `evidence/metrics.json`)

- **Cold start đến trang đầu: 3.020 ms** (2.515–3.220).
  - Boot PHP: 709 ms.
  - Mount 274 file app: 1.688 ms.
  - Mount DB 211 MB: 2.409 ms.
  - Request `/`: 313 ms.
  - Tất cả qua loopback. Thời gian tải qua mạng thật là **CHƯA RÕ**; trên mạng thật, việc tải DB 211 MB sẽ chiếm phần lớn.
- **Thời gian mỗi request (ms):**
  - gene: 128
  - gene theo accession: 148
  - motif: 80
  - genetable: 246
  - basket: 68
  - load_list: 381
  - network với 494 gene: 1.479
  - neighbors: 757 (8b: 457)
  - motif lists qua VIEW REGEXP: 287
  - expression: 81
- **Bộ nhớ:**
  - Peak JS heap: **641,7 MB** (DB nằm cả trong JS lẫn trong FS của Wasm).
  - Peak RSS tổng của Chromium: **1.722 MB**, so với idle 1.017 MB đo ở E4, tức tăng khoảng 0,7 GB.
  - **SUY LUẬN:** khó dùng trên máy yếu hoặc điện thoại.
- **Tổng dung lượng phải tải: 227.279.640 B (227,3 MB)**, gồm:
  - DB: 211,0 MB
  - PHP `.wasm`: 13,7 MB
  - mã app: 1,9 MB
  - JS: 0,7 MB

  (`evidence/download-bytes.json`. Resource Timing bị giới hạn 250 mục nên không dùng.)

## K3a và K3b

Đây là **K3a**: chạy chính controller, model và view gốc (đã patch như trên). Không có tính năng nào được chuyển sang code mới. Phần bị mất gồm:
- motif search (MEME)
- upload danh sách gene
- mọi export (GML/PNG/PDF/plot/logo)
- GO/motif enrichment
- TomTom

Tất cả cần Python 2.7 hoặc MEME (ghi `lost`, không thử).

## Sai lệch, lỗi và tuân thủ

**Sai lệch:**
- Mục deviation của oracle (8b/10b).
- Oracle #9 dùng `grep -E` (POSIX ERE giống MySQL) vì regexp của sqlite3 CLI không nhận `[[:digit:]]`.
- Instrumentation ticks chỉ dùng để debug, không có trong các lần chạy tính điểm.
- Ảnh chụp màn hình được lượng tử hóa xuống 64 màu để mỗi ảnh ≤ 300 KB.

**Lỗi đã gặp:**
- Treo vì `git describe`; đã sửa bằng patch 01.
- HTTP 500 ở #5 và #9 trước patch 03/04.
- `/usr/bin/time` không có trong sandbox (rc 127); chạy lại bằng timestamp của shell.
- Oracle #3 viết sai spec.

**Tuân thủ:**
- Ở E4, `w3/harness/mirror_pypi.py` đã gọi `eval()` trên host với chuỗi lấy từ metadata PyPI. Việc này **vi phạm luật 1 và 7**; tôi xác nhận lỗi này.
- Ở E5, helper trên host (`evaluate.py`, `aggregate_e5.py`, các parser inline) chỉ dùng json, regex và stat.
