# Báo cáo E3 — Tìm kiếm ứng viên cho K3 (Worker W2)

- **Ngày thực hiện:** 2026-11-26 (nghiên cứu bàn giấy, không tải mã nguồn hay thực thi bất kỳ tệp nào)
- **Kế hoạch đăng ký trước:** [`preregistration.md`](preregistration.md)
- **Dữ liệu chi tiết 17 ứng viên đã kiểm tra:** [`results.csv`](results.csv)
- **Kết luận cổng E3:** **`pass`** (`falsifier_triggered = false`) — tìm thấy **2 ứng viên đạt đủ cả 8 tiêu chí** (1 PHP + MySQL, 1 Python + PostgreSQL/CSV), vượt ngưỡng tối thiểu ≥ 1 ứng viên trước hạn 120 phút.

---

## 1. Các nguồn (pools) đã tìm kiếm

| # | Nguồn (Pool) | Cách tra cứu | Kết quả tóm tắt |
|---|---|---|---|
| 1 | **King's Digital Lab (KDL)** (`github.com/kingsdigitallab`, `github.com/kcl-ddh`, `kcl.figshare.com`) | GitHub API (174 + 22 repo), Figshare API, Zenodo | **ĐÃ XÁC MINH:** Nhiều repo Django/Archetype đã lưu trữ có giấy phép MIT/GPL (`ctrs-django`, `archetype-scriba`, `ec-django`, `tvof-django`), nhưng **không tìm thấy dump CSDL công khai đi kèm** (Figshare `11907255` của *Values of French* không có tệp nào; KDL chủ yếu lưu VM nội bộ hoặc xuất site tĩnh). 0 ứng viên đạt đủ 8 tiêu chí. |
| 2 | **Endings Project (UVic)** (`endings.uvic.ca`) | Web search tài liệu dự án | **ĐÃ XÁC MINH:** Endings chủ trương loại bỏ hoàn toàn PHP/Python/MySQL/SQLite để chuyển sang HTML5/JS/CSS tĩnh (`staticSearch`). Pool rỗng đối với ứng dụng backend PHP/Python + SQL. |
| 3 | **CLLD / Max Planck Institute** (`github.com/clld`, `github.com/cldf-datasets`, Zenodo) | GitHub API (85 repo trong `clld`), Zenodo API, kiểm tra trạng thái HTTP HEAD | **ĐÃ XÁC MINH:** Tìm thấy **1 ứng viên đạt đủ 8 tiêu chí** (`clld/nts` — *Nijmegen Typological Survey*) và 2 near-miss (`clld/waab`, `clld/autotyp`). |
| 4 | **Các lab DH/RSE khác trên GitHub** (`Princeton-CDH`, `chnm`, `UUDigitalHumanitieslab`, `acdh-oeaw`, `GhentCDH`, `UCL-ARC`, `dariah-de`, `findsorguk`) | GitHub API + đọc README/LICENSE/requirements qua `raw.githubusercontent.com` | **ĐÃ XÁC MINH:** Có nhiều ứng dụng Django/PHP đã lưu trữ (`derrida-django`, `winthrop-django`, `findsorguk`, `texcavator`, `ecce`, `lasfera`), nhưng tất cả đều trượt tiêu chí 2 (không có dump SQL/CSDL công khai mà app nạp được) hoặc tiêu chí 5/8 (phụ thuộc Apache Solr / Elasticsearch / IIIF). |
| 5 | **Zenodo (kho phần mềm & dump dữ liệu nghiên cứu)** (`zenodo.org/api/records`) | Truy vấn có cấu trúc theo ngôn ngữ + định dạng SQL/SQLite + dấu hiệu EOL/archived | **ĐÃ XÁC MINH:** Tìm thấy **1 ứng viên đạt đủ 8 tiêu chí** (`maehler/Synergy` — Zenodo `4320979` + `4320999`), và 3 ca loại rõ ràng (*Text Service Infrastructure: Kant* còn sống năm 2026; *Archetype: Voynich* mới xuất bản 2026-03-01; *Open Context* 2,8–4,8 GB > 200 MB). |

> **Nhận xét cấu trúc (SUY LUẬN):** Rất nhiều dự án DH đã ngừng hoạt động công bố *mã nguồn* (GitHub) hoặc *bộ dữ liệu xuất phái sinh* (CSV/JSON trên Figshare/DataSpace), nhưng hiếm khi công bố đồng thời cả mã nguồn web app có giấy phép rõ ràng **và** dump CSDL khớp schema có thể nạp trực tiếp không cần tài khoản. Đây là lý do thực tế khiến chỉ 2/17 ứng viên đạt đủ 8 tiêu chí.

---

## 2. Xếp hạng ứng viên đạt đủ 8/8 tiêu chí (ưu tiên ít chỉnh sửa nhất khi đưa lên trình duyệt)

### Hạng 1: Synergy — CSDL điều hòa gen *Synechocystis* (PLOS ONE 2014)

- **Trang dự án (đã chết):** `http://synergy.plantgenie.org` (timed out khi kiểm tra HEAD ngày 2026-11-26, **ĐÃ XÁC MINH**)
- **Mã nguồn:** `https://github.com/maehler/Synergy` (archived) và `https://doi.org/10.5281/zenodo.4320999` (`maehler/Synergy-v1.0.0.zip`, 5,01 MB) (**ĐÃ XÁC MINH**)
- **Dump dữ liệu:** `https://doi.org/10.5281/zenodo.4320979` (`synergy_db_20201214.sql.gz`, **40,81 MB**, tải trực tiếp không cần tài khoản) (**ĐÃ XÁC MINH**)
- **Giấy phép (ĐÃ XÁC MINH):**
  - Mã nguồn: **MIT License** — `"The MIT License (MIT) Copyright (c) 2014 Niklas Mähler"` (`https://github.com/maehler/Synergy/blob/master/LICENSE`); lõi CodeIgniter 3.0-dev đi kèm theo AFL-3.0 / OSL-3.0 (`application/config/database.php`, `system/core/CodeIgniter.php`).
  - Dữ liệu: **CC-BY-4.0** — `license.id = "cc-by-4.0"` (`https://zenodo.org/records/4320979`).
- **Ngôn ngữ & Framework:** PHP 5+ + **CodeIgniter 3.0-dev** (`CI_VERSION = '3.0-dev'`). Có lớp phụ trợ Python 2.7 (`requirements.txt`: `MySQL-python==1.2.5`, `networkx==1.8.1`, `scipy==0.13.1`, `GDAL==1.10.0`, `pygraphviz==1.2`) + MEME suite chỉ dùng cho `Motifsearch.php`, upload file trong `Search.php` và export trong `Api.php` (**ĐÃ XÁC MINH**).
- **CSDL:** MySQL (`dbdriver = 'mysqli'` trong `application/config/database.php`), nạp trực tiếp từ `synergy_db_20201214.sql.gz` (**ĐÃ XÁC MINH**).
- **Bằng chứng đã ngừng hoạt động (ĐÃ XÁC MINH):** Repo GitHub ở trạng thái `archived: true`; Zenodo `4320999` (2020-12-14) ghi rõ: *"Synergy has reached the end of its life, and this will be the final release. No more maintenance will be performed."*; Zenodo `4320979` ghi *"the associated application has now reached the end of its life"*.
- **API ngoài bắt buộc:** Không có cho chức năng tra cứu lõi (`Gene.php`, `Network.php`, `Motif.php`, `Basket.php`, `Home.php`) (**ĐÃ XÁC MINH**).

**Vì sao xếp Hạng 1 (SUY LUẬN):**
- Giấy phép sạch nhất (MIT + CC-BY-4.0, không có hạn chế NC/ND).
- Ứng dụng PHP/CodeIgniter 3.0-dev tự đóng gói (không cần cài cây thư viện bánh xe C-extension phức tạp như Pyramid/`clld` trong Pyodide); CodeIgniter 3 đã có sẵn driver `sqlite3`/`pdo`.
- Đúng neo "Resurrection" của K3: runtime lịch sử **PHP 5 + MySQL** đã EOL, bản live đã chết hoàn toàn.

**Rủi ro kỹ thuật cụ thể cần kiểm ở E4/E5:**
1. **Phiên bản PHP so với `php-wasm`:** Code viết cho PHP 5+ (2014). Nếu `php-wasm` chỉ chạy PHP 7.4/8.x, lõi CodeIgniter 3.0-dev có thể gặp lỗi deprecation/breaking (ví dụ constructor cũ, `each()`, `count()` trên non-countable) (**SUY LUẬN**, chờ E4 đo phiên bản PHP khả dụng).
2. **Cú pháp đặc thù MySQL trong truy vấn:** Đã phát hiện trong `application/models/Gene_model.php` việc dùng `SQL_CALC_FOUND_ROWS`, `FOUND_ROWS()` và `CONCAT(...)` (**ĐÃ XÁC MINH**). SQLite không hỗ trợ `SQL_CALC_FOUND_ROWS`/`FOUND_ROWS()` và dùng `||` thay `CONCAT()` — cần chỉnh khoảng ~5 dòng trong `Gene_model.php` (một tổn thất độ trung thực nhỏ cần ghi nhận ở E5) và kiểm tra DDL bên trong `.sql.gz` (chưa đọc nội dung `.sql.gz` trong E3 nên stored procedure/view/index đặc thù trong dump là **CHƯA RÕ**).
3. **Kích thước sau giải nén:** Tệp `.sql.gz` là 40,81 MB (**ĐÃ XÁC MINH**), nhưng dung lượng sau giải nén sang SQLite có thể đạt 120–200+ MB (**CHƯA RÕ**, cần đo ở E5 xem có vượt RAM trình duyệt không).
4. **Tính năng phụ thuộc Python 2.7 + MEME:** Các trang `Motifsearch.php` (tìm motif qua MEME/FIMO), `Search.php` (upload danh sách gen) và `Api.php` (export qua `run_python`) sẽ không chạy được trong `php-wasm` thuần túy và phải gắn nhãn "tính năng không khả dụng" (tổn thất chức năng đã biết) (**ĐÃ XÁC MINH**).

---

### Hạng 2: Nijmegen Typological Survey (NTS) — CSDL loại hình học ngôn ngữ (MPI for Psycholinguistics)

- **Trang dự án (đã chết):** `https://nts.clld.org` (lỗi SSL hostname mismatch, không còn được phục vụ ngày 2026-11-26; `metadata.json` ghi `"url": null`, **ĐÃ XÁC MINH**)
- **Mã nguồn:** `https://github.com/clld/nts` (`archived: true`, commit cuối `2020-03-25`) (**ĐÃ XÁC MINH**)
- **Dump dữ liệu:** `https://doi.org/10.5281/zenodo.4486318` (`cldf-datasets/nts-v1.0.zip`, **6,212 MB**, tải không cần tài khoản) và `https://github.com/cldf-datasets/nts` (`raw/` chứa 20 tệp CSV khớp 1-1 với toàn bộ bảng SQLAlchemy của `clld/nts`: `ntslanguage.csv`, `ntsvalue.csv`, `feature.csv`, `featuredomain.csv`, `designer.csv`, `value.csv`, `valueset.csv`, `language.csv`, `parameter.csv`, `source.csv`, v.v.) (**ĐÃ XÁC MINH**)
- **Giấy phép (ĐÃ XÁC MINH):**
  - Mã nguồn: **Apache-2.0** — `"Apache License Version 2.0, January 2004"` (`https://github.com/clld/nts/blob/master/LICENSE`).
  - Dữ liệu: Zenodo v1.0 gắn **`CC-BY-NC-ND-2.0`** (`license.id = "cc-by-nc-nd-2.0"`, `https://zenodo.org/records/4486318`); trong khi `LICENSE` và `metadata.json` trên GitHub `cldf-datasets/nts` ghi **`CC-BY-NC-2.0`** (`"Attribution-NonCommercial 2.0"`, `http://creativecommons.org/licenses/by-nc/2.0/de/deed.en`).
- **Ngôn ngữ & Framework:** Python 3.5–3.8 (`tox.ini`: `py{35,36,37,38}`) + **Pyramid / `clld>=6.0` + SQLAlchemy** (`setup.py`) (**ĐÃ XÁC MINH**).
- **CSDL:** `development.ini` cấu hình PostgreSQL (`sqlalchemy.url = postgresql://postgres@/nts`), nhưng tầng truy vấn dùng SQLAlchemy ORM; kiểm tra `nts/models.py`, `nts/datatables.py`, `nts/views.py`, `nts/adapters.py` thấy **không có cú pháp đặc thù PostgreSQL** (**ĐÃ XÁC MINH**).
- **API ngoài bắt buộc:** Không có cho chức năng tra cứu/bảng dữ liệu lõi; bản đồ Leaflet dùng tile ngoài (tùy chọn hiển thị) và cấu hình cũ `blog.host = ntscomments.wordpress.com` trong `development.ini` không được gọi trong `nts/views.py` (tệp 2 byte) (**ĐÃ XÁC MINH**).

**Vì sao xếp Hạng 2 (SUY LUẬN):**
- Điểm mạnh vượt trội về **kích thước** (6,21 MB — rất nhẹ cho trình duyệt) và **chuyển đổi CSDL** (SQLAlchemy hỗ trợ SQLite sẵn, 20 tệp CSV trong `raw/` khớp trực tiếp các bảng của ứng dụng).
- Tuy nhiên, rủi ro khi chạy trên **Pyodide** cao hơn Synergy trên `php-wasm`, và giấy phép dữ liệu có hạn chế pháp lý rõ rệt.

**Rủi ro kỹ thuật & pháp lý cụ thể cần kiểm ở E4/E5:**
1. **Cây phụ thuộc `clld>=6.0` trên Pyodide:** `clld` phụ thuộc vào `pyramid`, `SQLAlchemy 1.x`, `clldmpg`, `clld-glottologfamily-plugin`, `lxml`, `Mako`, `WebAssets`, `zope.interface`, v.v. Chạy stack Python 3.5–3.8 này trên Pyodide (Python 3.11/3.12) có nguy cơ đụng lỗi tương thích `SQLAlchemy`/Pyramid hoặc thiếu wheel Wasm (**SUY LUẬN**, cần kiểm ở E4/E5).
2. **Nạp dữ liệu vào SQLite:** `nts/scripts/initializedb.py` ban đầu đọc tệp `nts_*.tab` thay vì bộ 20 tệp `raw/*.csv` (vốn là bản dump trực tiếp từ bảng Postgres sau khi đã khởi tạo). Vì vậy bước E5 sẽ cần nạp trực tiếp 20 tệp `raw/*.csv` vào các bảng SQLite do SQLAlchemy tạo ra thay vì chạy lại `initializedb.py` (**ĐÃ XÁC MINH**).
3. **Rủi ro giấy phép dữ liệu (NC/ND):** Giấy phép có điều khoản **NonCommercial (NC)** trên cả hai nguồn, và bản Zenodo v1.0 có thêm **NoDerivatives (ND)** (không nhất quán với bản GitHub `CC-BY-NC-2.0`). Dù đạt tiêu chí 3 (có giấy phép tường minh), điều khoản NC/ND là rào cản pháp lý nếu nền tảng tái phân phối hoặc tạo phái sinh CSDL ngoài mục đích nghiên cứu phi thương mại (**ĐÃ XÁC MINH**).

---

## 3. Các ca cận đạt (Near misses) tiêu biểu

Không nới lỏng tiêu chí nào theo đúng kill rule. Dưới đây là 3 ca cận đạt đáng chú ý và tiêu chí cụ thể khiến chúng bị loại:

1. **Text Service Infrastructure: Kant DB + SRC** (Zenodo `22769366`, PHP + `kant.sql` 6,02 MB, `CC-BY-4.0` cho cả mã & dữ liệu): đạt 7/8 tiêu chí, **loại ở tiêu chí 7** vì vừa xuất bản ngày `2026-09-15` và đang hoạt động tại `https://urncts.eu/` (không phải ứng dụng đã ngừng/lưu trữ).
2. **Derrida's Margins** (`Princeton-CDH/derrida-django`, Python 3.5 / Django 1.11, Apache-2.0, đã lưu trữ 2024-05-30): **loại ở tiêu chí 2, 5, 8** vì dữ liệu trên Princeton Data Commons (`10.34770/2ezk-1104`) là CSV/JSON xuất phái sinh chứ không phải dump MySQL mà app nạp trực tiếp, đồng thời app phụ thuộc Apache Solr (`django-haystack` + `pysolr`) và máy chủ ảnh IIIF (`djiffy`).
3. **AfBo legacy (`clld/waab`) & AUTOTYP (`clld/autotyp`)**: cả hai có mã Python/Pyramid (Apache-2.0) và dữ liệu CC-BY-4.0 nhỏ (< 13 MB), nhưng **loại ở tiêu chí 2/5** vì `initializedb.py` gắn cứng CSDL nội bộ `postgresql://robert@/glottolog3` (và `waab` đã có bản kế nhiệm đang sống tại `afbo.info`, còn `autotyp` thiếu `development.ini` và lệch schema với bộ dữ liệu 2023).
