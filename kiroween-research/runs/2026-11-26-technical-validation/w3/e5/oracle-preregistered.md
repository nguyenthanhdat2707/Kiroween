# E5: oracle đăng ký trước (W3). Viết 2026-11-26 ~12:58 +07, trước khi convert DB và trước khi chạy app

Đầu vào:
- Mã nguồn: Synergy v1.0.0, Zenodo 4320999 (`maehler/Synergy-v1.0.0.zip`). md5 `4c38e443721d9eadfd671f0fa6bb3420` khớp Zenodo.
- Dump: `synergy_db_20201214.sql.gz` (md5 đã khớp ở E4).
- Runtime: PHP 7.4 (`@php-wasm/web-7-4@3.1.66`). Chỉ thử PHP 5.6 nếu 7.4 cần một thay đổi mà 5.6 tránh được.

**Giới hạn:** không có ground truth MySQL vì không có MySQL server được duyệt. Kết quả mong đợi được tính bằng SQL chạy trực tiếp trên DB SQLite đã convert, bên trong sandbox (`sqlite3` CLI hoặc PDO trong một script riêng, không đi qua code app). Vì vậy oracle kiểm tra rằng **app đọc DB SQLite đúng**. Nó không kiểm tra rằng bản convert trung thực với MySQL. Độ trung thực của bản convert chỉ được kiểm bằng số dòng mỗi bảng so với số tuple trong INSERT của dump.

**Chọn đối tượng thử bằng quy tắc** (tính trên DB đã convert, trước khi chạy app):
- G1 = gene có `id` nhỏ nhất xuất hiện trong `promoter` và có ≥ 1 dòng `promoter_motif`.
- G2 = gene có `id` lớn nhất có `refseq_id` khác NULL/rỗng và có `orf_id`.
- M1 = motif có `id` nhỏ nhất có ≥ 1 dòng `promoter_motif`.
- L1 = list `coexp%` có `name` nhỏ nhất theo thứ tự chữ cái, có ≥ 2 gene trong `genelist_gene`.

Mỗi request đi qua `index.php` gốc của app (front controller CodeIgniter), bằng `PHPRequestHandler` của php-wasm, trong một phiên trình duyệt. Cookie phiên được giữ giữa các request theo đúng thứ tự dưới đây.

| # | Request | Kết quả quan sát được mong đợi | Cách tính độc lập (SQL trên DB đã convert) |
|---|---|---|---|
| 1 | `GET /` (home) | HTTP 200, có `<title>` và nội dung của `home_view` (chuỗi tĩnh "Synergy") | Không dùng DB ngoài phiên. Chuỗi kỳ vọng lấy từ `views/home_view.php` |
| 2 | `GET /gene/details/{G1.orf_id}` | 200. Chứa `orf_id`, `refseq_id`, `definition` của G1. Số dòng bảng motif (`<a href=".../motif/details/`) = N2. Chứa 40 ký tự đầu của `promoter.sequence` | `SELECT * FROM gene WHERE id=G1`. N2 = `SELECT count(*) FROM promoter_motif pm JOIN promoter p ON p.id=pm.promoter_id WHERE p.gene_id=G1` |
| 3 | `GET /gene/details/{G2.refseq_id}` (fallback theo accession) | 200. Chứa "Details for {G2.refseq_id}" và `<td>{G2.orf_id}</td>` | `SELECT orf_id, refseq_id FROM gene WHERE id=G2` |
| 4 | `GET /motif/details/{M1.name}` | 200. Có "{U4} unique genes found". Số dòng gene (`<input type="hidden" value=`) = N4 | N4 = `count(*)`, U4 = `count(DISTINCT g.id)` từ `promoter_motif` ⋈ `motif` (name=M1) ⋈ `promoter` ⋈ `gene` |
| 5 | `POST /api/genetable` với `sEcho=1, iDisplayStart=0, iDisplayLength=10, sSearch=sll01` | JSON: `iTotalRecords` = T5, `iTotalDisplayRecords` = F5, `len(aaData)` = min(10, F5) | T5 = `count(*) FROM gene`. F5 = `count(*) FROM gene g LEFT JOIN operon_gene og ON og.gene_id=g.id WHERE g.id LIKE '%sll01%' OR g.orf_id LIKE … OR g.refseq_id … OR g.symbol … OR g.definition … OR g.category … OR g.tf LIKE '%sll01%'` |
| 6 | `GET /api/update_basket?gene={G1.id}`, rồi `GET /api/update_basket?gene={G2.id}`, rồi `GET /basket` | 200. Bảng basket liệt kê đúng {G1.orf_id, G2.orf_id} (2 dòng `gene/details/`) | Hai `orf_id` từ `gene` |
| 7 | `GET /api/load_list/{L1}`, rồi `GET /network` | `load_list` trả JSON = K7 (số gene trong L1). `/network` nhúng `var network_data = {...}`: số node = số gene khác nhau của L1 (có trong `gene`), số edge = E7 | K7 = `count(DISTINCT gene_id) FROM genelist_gene WHERE list_name=L1`. E7 = `count(*) FROM corr WHERE gene1_id IN L1 AND gene2_id IN L1 AND clr_complete > 5 AND clr_complete IS NOT NULL` |
| 8 | `GET /api/network_neighbors/{G1.orf_id}/5/clr_complete` | JSON `nodes`: số node = N8 | N8 = số id khác nhau trong {gene1_id, gene2_id} của các dòng `corr` có G1 là một đầu và `clr_complete > 5` |
| 9 | `POST /api/genelist/motif` với `sEcho=1, iDisplayStart=0, iDisplayLength=10` (`motiflist_view`, VIEW dùng REGEXP) | JSON: `iTotalRecords` = T9, `iTotalDisplayRecords` = T9, `len(aaData)` = min(10, T9) | T9 = `count(*) FROM genelist WHERE name` khớp `^…[[:digit:]]+_[[:digit:]]+$` (regexp của MySQL, không neo đầu). Tính trong sandbox bằng hàm regexp của SQLite CLI/PHP `preg_match('/[0-9]+_[0-9]+$/')` trên `SELECT name FROM genelist`, không qua view và không qua app |
| 10 | `POST /api/get_multi_flot` với `genes[]={G1.id}, complete=false` | JSON: `annot` có A10 dòng. `data[0].label` = G1.orf_id. `len(data[0].data)` = S10 | A10 = `count(*) FROM experiment_sample es LEFT JOIN sample s … LEFT JOIN experiment e …`. S10 = `count(*) FROM sample_gene WHERE gene_id=G1` |

So sánh số học: số thực so với sai số 1e-6. Chuỗi phải khớp chính xác (sau khi giải mã HTML entity nếu có).

**Tính năng ghi là `lost`, không thử** (cần Python 2.7 / MEME / `exec`):
- `motifsearch/*`
- `search/upload`
- `api/export_selection`
- `api/export_{gml,png,pdf}_network`
- `api/goenrichment`
- `api/motifenrichment`
- `api/export_plot`
- `api/run_tomtom`
- `api/export_motif_logo`

**Luật pass (sao chép từ spec, không sửa):** `pass` nếu ≥ 7/10 request trả đúng kết quả mong đợi qua **code gốc của app** (đã patch như ghi nhận), và tổng số hunk patch ≤ 15 **ngoài file config**. Ngược lại `fail`. Không chuyển tính năng sang code mới để cứu một request. Nếu app không chạy nhưng truy vấn được dữ liệu thì đó là K3b, không phải pass.

**Phép đo:**
- Kích thước DB sau convert.
- Thời gian đến trang đầu tiên khi cold start (từ lúc mở trang harness đến khi request #1 trả về, gồm boot PHP và nạp DB vào FS của Wasm).
- Thời gian mỗi request.
- Peak JS heap và peak RSS tổng của Chromium.
- Tổng số byte trình duyệt phải tải (từ log server).

## Deviation, 2026-11-26 ~13:00 +07 (appended after the expected values were computed, before the app was run)

Áp quy tắc chọn đã đăng ký thì được G1 = id 1 (`6803r01`). Gene này không có `refseq_id`/`definition`, không có edge `corr` > 5 và không có dòng `sample_gene`. Hệ quả: mong đợi của #8 (N8 = 0) và #10 (S10 = 0) là kết quả rỗng, nên phép thử yếu hơn dự định.

Cách xử lý:
- **Điểm số vẫn chấm theo quy tắc gốc, không đổi.**
- Thêm 2 request bổ sung, **không tính điểm**: #8b và #10b. Hai request này dùng G3 = gene có nhiều edge `clr_complete > 5` nhất (nếu hòa thì lấy `id` nhỏ nhất). Kết quả mong đợi tính bằng đúng SQL của #8 và #10, thay G1 bằng G3.
