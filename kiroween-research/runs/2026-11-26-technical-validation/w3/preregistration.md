# E4 — Đăng ký trước (W3), viết 2026-11-26 ~12:36 +07, trước mọi phép đo

Nguồn nhiệm vụ: `prompts/w3-e4-spec.md` + task brief của Coordinator (mục tiêu E3: Synergy PHP 5/CI 3.0-dev/MySQL; NTS Python 3.5–3.8/Pyramid/clld/SQLAlchemy).

## Phép đo
- Môi trường: mọi thực thi trong `coordinator/sandbox/run-isolated.sh RUN/scratch/w3/run` (không mạng), Chromium headless, server HTTP cục bộ do W3 viết (stdlib) nhận kết quả qua POST /result. Thời gian = `performance.now()` trong trang; bộ nhớ = `performance.memory` (cờ `--enable-precise-memory-info`, lấy mẫu 100 ms, giá trị lớn nhất) + VmHWM tổng các tiến trình chromium từ `/proc` (lấy mẫu 0,5 s) do script harness đọc.
- Q1 php-wasm: phiên bản thử = 5.2 (`@php-wasm/web-5-2@3.1.66`, cũ nhất hiện hành), 5.6 (`@php-wasm/web@0.1.18`, bản 2023 cuối còn PHP 5.6 — gần Synergy nhất), 7.2 (`@php-wasm/web-7-2@3.0.42`), 7.4 và 8.3 (`@3.1.66`). Mỗi bản: script PHP ≤ 30 dòng, PDO SQLite: tạo bảng, insert, 3 truy vấn (COUNT, WHERE/ORDER, GROUP BY/JOIN), in HTML. Thành công = HTML chứa đủ 3 kết quả đúng giá trị mong đợi.
- 5.6/7.0/7.1: ghi "unavailable" nếu không có package hiện hành; bằng chứng = npm registry 404 / danh sách file.
- Q2 Pyodide: phiên bản Pyodide lấy theo Datasette Lite đang ghim (314.0.8), báo `sys.version`; Python 2: bằng chứng là không có bản Pyodide/ build nào chạy Py2 (danh sách lock/tài liệu) — ghi nhận rõ là bằng chứng gián tiếp. Một request GET qua Flask (WSGI, gọi trực tiếp `app.test_client()` hoặc WSGI environ, không service worker) truy vấn SQLite qua SQLAlchemy; thành công = HTTP 200 + nội dung có giá trị từ DB. Ghi thời gian boot (loadPyodide → app sẵn sàng) và peak JS heap.
- Q3 Datasette Lite (commit ghim `a20740d0`): file SQLite tổng hợp ~10 MB và ~100 MB (sinh bằng sqlite3 trên host, dữ liệu ngẫu nhiên). Đo: thời gian từ mở trang đến Datasette sẵn sàng với DB; peak bộ nhớ; thời gian 5 truy vấn cố định (count, filter đánh chỉ mục, filter không chỉ mục/LIKE, group by, order by+limit). Chỉ được sửa URL CDN/PyPI sang mirror cục bộ (ghi là deviation).
- Synergy dump: chỉ tải + md5/size + đếm `CREATE TABLE`, tên bảng, số câu `INSERT` theo bảng, kích thước giải nén. Không thực thi.

## Luật pass (sao chép, không sửa)
`pass` nếu ít nhất một runtime khớp mục tiêu E3 (cùng major version, hoặc version mà code app chạy được một cách hợp lý — nêu thay đổi code cần) boot **và** phục vụ một request có DB trong trình duyệt. Ngược lại `fail`. Phân biệt K3a (backend gốc trong Wasm) và K3b (dữ liệu trong Datasette Lite); K3b không đủ để pass.

## Luật dừng
Hết 120 phút (≈ 14:15 +07) → dừng, báo phần đã đo. Cần cài đặt/mạng ngoài phạm vi → dừng, báo.
