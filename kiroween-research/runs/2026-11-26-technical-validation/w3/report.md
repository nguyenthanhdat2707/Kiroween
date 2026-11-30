# Báo cáo E4 — Khả thi runtime trình duyệt cho K3 (Worker W3)

- **Ngày:** 2026-11-26, 12:15–12:50 +07 (~35 phút / time box 120 phút)
- **Đăng ký trước:** [`preregistration.md`](preregistration.md) (viết trước mọi phép đo, không sửa sau)
- **Dữ liệu:** [`results.csv`](results.csv) (1 dòng / runtime × test × lần chạy), [`summary.json`](summary.json), trung vị trong [`evidence/results-metrics.json`](evidence/results-metrics.json), JSON thô + log server/Chromium từng lần chạy trong [`evidence/results/`](evidence/results/)
- **Harness (công cụ đo, không phải mã sản phẩm):** [`harness/`](harness/)
- **Môi trường:** mọi thực thi nội dung tải về chạy trong `coordinator/sandbox/run-isolated.sh scratch/w3/run` (bwrap, không mạng), Chromium **158.0.8127.36** headless (`--no-sandbox`, như quy định), server HTTP stdlib trên 127.0.0.1. Gói tải về chỉ nằm trong `scratch/w3/quarantine/`; sha256 trong [`evidence/sha256-artifacts.txt`](evidence/sha256-artifacts.txt).

## Kết luận

**`status: pass`** (`falsifier_triggered: false`).

- **K3a (backend gốc trong Wasm), mức runtime:** **PHP 5.6.40** boot trong trình duyệt và phục vụ một request GET (`/index.php?p=sll00`, `$_GET` → PDO-SQLite → HTML, HTTP 200), cả 3/3 lần chạy (**ĐÃ XÁC MINH**, `evidence/results/php-5.6-req*.json`). Đây là cùng major version với Synergy (PHP 5, 2014). PHP 5.2, 7.2, 7.4 và 8.3 cũng đạt test này (**ĐÃ XÁC MINH**). Python 3.14.2 (Pyodide 314.0.8) chạy **Pyramid 2.1** (cùng framework với NTS) và Flask 3.1.3, cả hai qua SQLAlchemy 2.0.48 + SQLite, HTTP 200 (**ĐÃ XÁC MINH**).
- **Giới hạn quan trọng:** đây mới là *runtime* chạy một script thử 21 dòng, **chưa phải mã Synergy/CodeIgniter thật**. Việc chạy app thật là E5. Bản PHP 5.6 chỉ có trong gói **cũ năm 2023, không còn bảo trì** (`@php-wasm/web@0.1.18`). Gói hiện hành chỉ có 5.2 (legacy), 7.2/7.3 (dừng ở 3.0.42) và 7.4–8.5.
- **K3b (dữ liệu trong Datasette Lite):** chạy được offline với SQLite tổng hợp 10 MB và 100 MB, cả 5 truy vấn đều trả kết quả khớp oracle `sqlite3` trên host (**ĐÃ XÁC MINH**). Theo luật đăng ký trước, K3b **không** tính vào pass.

## Q1 — php-wasm: phiên bản PHP nào nạp được

| PHP | Nguồn gói | Có sẵn? | Kết quả trong trình duyệt (script / request) | Bằng chứng |
|---|---|---|---|---|
| 5.2.17 | `@php-wasm/web-5-2@3.1.66` ("legacy") | Có, hiện hành | pass / pass (3/3) | `php-5.2*.json` |
| **5.6.40** | `@php-wasm/web@0.1.18` (2023-04-11) | Chỉ trong gói cũ; `@php-wasm/web-5-6` → npm **E404** | **pass / pass (3/3)** | `php-5.6*.json`, `php-wasm-registry.txt` |
| 7.0, 7.1 | — | **Không** có gói hiện hành (E404). Chỉ có file trong `@php-wasm/web@0.1.18` (không chạy thử) | không thử | `php-wasm-registry.txt` |
| 7.2.34 | `@php-wasm/web-7-2@3.0.42` (cũng có 7-3@3.0.42) | Có, nhưng không còn trong loader 3.1.66 | pass / pass (3/3) | `php-7.2*.json` |
| 7.4.33 | `@php-wasm/web-7-4@3.1.66` | Có | pass / pass (3/3) | `php-7.4*.json` |
| 8.3.36 (8.0–8.5 có gói) | `@php-wasm/web-8-3@3.1.66` | Có | pass / pass (3/3) | `php-8.3*.json` |

`SupportedPHPVersions` trong `@php-wasm/universal@3.1.66` là `8.5…7.4`, kèm `LegacyPHPVersions = ["5.2"]` (**ĐÃ XÁC MINH**, trích trong `evidence/php-wasm-registry.txt`).

Chế độ request: trung vị 3 lần (`evidence/results-metrics.json`). Boot = từ lúc trang chạy đến khi runtime sẵn sàng; request = ghi file PHP, tạo DB 1.000 dòng, 3 truy vấn, render.

| PHP | boot ms (min–max) | request ms | peak JS heap MB | peak RSS tổng chromium MB (idle = 1017) |
|---|---|---|---|---|
| 5.2 | 762 (594–834) | 501 | 5.1 | 1101 |
| 5.6 | 490 (339–491) | 897 | 1.8 | 1070 |
| 7.2 | 1704 (1551–2152) | 740 | 21.5 | 1132 |
| 7.4 | 869 (712–950) | 372 | 9.2 | 1145 |
| 8.3 | 966 (917–1007) | 536 | 10.5 | 1151 |

Extension nạp sẵn (**ĐÃ XÁC MINH**, `php-*-ext.json`). Có ở mọi bản: `PDO` + `pdo_sqlite`. Có ở 5.6/7.2/7.4/8.3: class `sqlite3`. **Không bản nào có `mysqli`.** Bản 5.6 (2023) thiếu `mbstring`, `iconv`, `dom`, `libxml`, `openssl`, `curl`. Bản 5.2 có `SQLite` (v2) và `pdo_sqlite`, không có `sqlite3`.

## Q2 — Pyodide

- **Phiên bản:** Pyodide 314.0.8 → `sys.version` = **3.14.2** (**ĐÃ XÁC MINH**, `pyodide-*.json`; `pyodide-lock.json` `info.python = 3.14.2`).
- **Python 2:** không có (**SUY LUẬN** mạnh, bằng chứng gián tiếp). Changelog Pyodide chỉ ghi CPython 3.x, mục sớm nhất là "Upgrades Pyodide to CPython 3.7.4" (v0.15.0). Bản 0.12 đã nhắc PEP 562 (một tính năng của Python 3.7). Không gói npm hay lock nào ghi Python 2. Hệ quả: các script phụ Python 2.7 của Synergy (MEME / `run_python`) không thể chạy trên Pyodide (**SUY LUẬN**).
- **Request có DB qua framework** (WSGI gọi trực tiếp, không dùng service worker; trung vị 3 lần):

| Stack | HTTP | boot + request đầu (ms, min–max) | trong đó core / +packages / +wheels (lần 1) | request ms | peak JS heap MB | peak RSS MB |
|---|---|---|---|---|---|---|
| Flask 3.1.3 + Werkzeug 3.1.9 + SQLAlchemy 2.0.48 | 200 ×3 | 39068 (23780–44215) | 18926 / 21440 / 25171 | 574 | 27.7 | 1156 |
| Pyramid 2.1 + WebOb 1.8.11 + SQLAlchemy 2.0.48 | 200 ×3 | 30242 (25116–31091) | 8598 / 10085 / 12696 | 66 | 32.3 | 1189 |

- **Workaround cho Pyramid** (**ĐÃ XÁC MINH** là cần): `zope.interface` không có wheel thuần Python hay wheel Wasm trên PyPI và không có trong Pyodide. Harness phải chép mã nguồn pure-Python từ sdist 8.7 vào trong sandbox (`zope_interface_c = false`). Pyramid cũng đòi `setuptools<82`, trong khi Pyodide có sẵn 82.0.1, nên phải dùng wheel 81.0.0.
- Boot của Pyodide dao động lớn (core 8,6–18,9 s) trên máy đang chịu tải (RAM trống ~5 GB). Thời gian tuyệt đối là **SUY LUẬN** về mức độ, không phải benchmark.
- Mức áp dụng cho NTS (**SUY LUẬN**): NTS viết cho Python 3.5–3.8. Pyodide chỉ có 3.14, nên `clld>=6.0` và các pin cũ (SQLAlchemy 1.x) nhiều khả năng phải nâng phiên bản. Cây phụ thuộc đầy đủ của `clld` chưa được thử (**CHƯA RÕ**).

## Q3 — Datasette Lite (K3b)

Datasette Lite commit `a20740d0`, Datasette **1.0a44** (resolve giống mặc định của Datasette Lite: bản mới nhất, kể cả pre-release), Pyodide 314.0.8. DB tổng hợp: bảng `obs` (117k / 1,17M dòng, có index trên `gene`) và bảng `gene` (5k dòng); kích thước 10.170.368 B và 100.589.568 B. Mỗi DB chạy 3 lần; bảng dưới là trung vị.

| DB | sẵn sàng ms (min–max) | count | indexed `=` | LIKE scan | GROUP BY | ORDER BY+LIMIT | peak RSS MB |
|---|---|---|---|---|---|---|---|
| 10 MB | 24900 (13500–27604) | 174 | 77 | 185 | 365 | 116 | 1243 |
| 100 MB | 22600 (10600–25600) | 212 | 46 | 1114 | 3478 | 637 | 1502 |

- Kết quả khớp oracle `sqlite3` trên host: 117000/1170000 dòng; `g00042` 18/232 dòng; LIKE 57/640; 371 nhóm (**ĐÃ XÁC MINH**).
- Peak RSS tăng khoảng +226 MB (10 MB) và +485 MB (100 MB) so với idle (**ĐÃ XÁC MINH** về số đo; RSS cộng dồn nhiều tiến trình nên đếm trùng trang nhớ chia sẻ, chỉ dùng để so sánh tương đối).
- **Peak JS heap của Datasette Lite là CHƯA RÕ:** `performance.memory` chỉ đo main thread của shell (1,7 MB), còn Python chạy trong Web Worker.
- Ở 100 MB, GROUP BY mất ~3,5 s. Datasette mặc định cắt truy vấn ở 1 s, nên harness đã nâng giới hạn lên 60 s để đo được. Với cấu hình mặc định, truy vấn này sẽ bị ngắt (**SUY LUẬN** từ số đo).
- Thời gian sẵn sàng của 10 MB và 100 MB gần như nhau, nên chi phí chính là Pyodide + cài Datasette, không phải nạp DB qua loopback (**SUY LUẬN**; mạng thật chưa đo).

## Phép đo thêm: dump Synergy (chỉ tải và đọc text, không thực thi)

Chi tiết: [`evidence/synergy-dump-stats.txt`](evidence/synergy-dump-stats.txt).

- `synergy_db_20201214.sql.gz`: 42.787.365 B, md5 `0c483fc0…3833` **khớp Zenodo** (**ĐÃ XÁC MINH**).
- **Giải nén: 151.078.282 B (151,1 MB) < 200 MB**, nên đóng tiêu chí 6 của E3 (**ĐÃ XÁC MINH**). Dump là MariaDB 10.3.25, DB `synergy2`.
- `grep -c 'CREATE TABLE'` = 20. Trong đó 16 là bảng thật: `ci_sessions, corr, experiment, experiment_sample, gene, genelist, genelist_gene, go, go_gene, motif, operon, operon_gene, promoter, promoter_motif, sample, sample_gene`. 4 cái còn lại là placeholder `/*!50001` của **VIEW** MySQL: `coexplist_view, golist_view, motiflist_view, tflist_view`.
- Engine: 16 InnoDB, 4 MyISAM.
- Số dòng xấp xỉ (đếm tuple trong extended INSERT): tổng **~3,31 triệu**. Lớn nhất: `promoter_motif` 1.640.269; `sample_gene` 1.142.309; `corr` 298.137; `genelist_gene` 129.884; `go_gene` 55.628; `motif` 21.848 (21,9 MB INSERT); `gene` 3.599.
- VIEW dùng cú pháp riêng của MySQL: `regexp` và introducer `_utf8'…'`. SQLite không có `REGEXP` mặc định.

## Phiên bản khớp với mục tiêu E3 và thay đổi code cần (SUY LUẬN, chưa thử — thuộc E5)

**Synergy trên PHP 5.6 (`@php-wasm/web@0.1.18`) hoặc 7.4 (gói hiện hành):**

1. Không có `mysqli`, nên `application/config/database.php` phải đổi sang driver `sqlite3` hoặc `pdo` (SQLite) của CI3. Cần kiểm tra bản CI 3.0-dev có sẵn hai driver này hay không.
2. Phải viết lại `SQL_CALC_FOUND_ROWS` / `FOUND_ROWS()` (thành `COUNT(*)` riêng) và `CONCAT()` (thành `||`) trong `Gene_model.php`.
3. Phải chuyển dump sang SQLite: bỏ `ENGINE`, xử lý `/*!…*/`, viết lại 4 VIEW (`regexp` cần `PDO::sqliteCreateFunction`, hoặc dùng `GLOB`/`LIKE`), bỏ `_utf8`.
4. Bản 5.6 thiếu `mbstring` và `iconv`. CI3 thường kiểm tra extension trước khi dùng, nhưng tác động thực tế là **CHƯA RÕ**.
5. Nếu dùng 7.4/8.x thay vì 5.6: code CI 3.0-dev năm 2014 có thể gặp lỗi tương thích PHP 7 (**CHƯA RÕ**).
6. Motif search (MEME), upload/export qua Python 2.7 không chạy được.

**NTS trên Pyodide (Python 3.14):** cần nâng pin phụ thuộc và chép zope.interface pure-Python như trong Q2. Chỉ dùng để kiểm khả thi runtime, vì giấy phép dữ liệu là NC/ND.

## Sai lệch so với kế hoạch và hạn chế (đầy đủ trong `summary.json`)

- **Shim qua import map, không sửa file gói:**
  - PHP 5.6 (0.1.18) và PHP 7.2 (3.0.42) dùng kiểu import `.wasm` của bundler nên trình duyệt không nạp trực tiếp được.
  - `ini@4.1.2` là CommonJS nên được bọc ESM.
  - PHP 7.2 chạy qua `@php-wasm/universal@3.1.66` dù gói được build cho 3.0.42.
- **Datasette Lite:** sửa 2 dòng (Pyodide URL cục bộ, chỉ mục micropip cục bộ) và chèn 1 script đo (`harness/dsl/datasette-lite-harness.patch`). Mirror PyPI do resolver tự viết của W3 tạo, nên tập phụ thuộc có thể khác micropip khi chạy online.
- **Bộ nhớ:** không đo được bộ nhớ Wasm của Web Worker riêng rẽ. RSS tổng là thước đo thô.
- **Phạm vi test:** script thử nghiệm dùng dữ liệu tổng hợp, không dùng mã hay dữ liệu Synergy/NTS. Không lần chạy nào kết nối mạng (sandbox không có network namespace ra ngoài; log server chỉ có 127.0.0.1).

**Lỗi đã gặp:**
- Lần đầu PHP 7.2 báo `Failed to fetch dynamically imported module`; đã sửa bằng shim, sau đó pass.
- GitHub API trả 403 do giới hạn tốc độ; chuyển sang `git ls-remote` / clone và raw file.
- Resolver mirror bị `KeyError` do tên gói chưa chuẩn hóa; đã sửa và chạy lại.
- Không gặp nội dung tải về nào chứa chỉ thị.
