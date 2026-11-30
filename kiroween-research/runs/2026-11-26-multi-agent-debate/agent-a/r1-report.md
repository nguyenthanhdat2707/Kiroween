# Báo cáo Vòng 1 — Agent A: Phản biện giả thuyết Pipeline Đa Chiến Lược

**Ngày:** 2026-11-26 · **Agent:** A (`A-C1`–`A-C24`) · **Phán quyết:** **NO-GO** cho giả thuyết gốc (Option C: gộp K3a + K3b + K1 có AI router/discovery); đề xuất **Option E1** (*Pipeline Hạ Cánh Không Máy Chủ K3a → K3b cho web app CSDL*, bỏ K1, router tất định, AI copilot giới hạn, Kiro hooks, gói E2), **CONDITIONAL GO** qua 3 phép thử Ngày 1–2; nếu trượt, lùi về **Baseline A (K3a + E2 + sửa 3 lỗi E5)**.

---

## 1. Vấn đề thực và nhu cầu người dùng

Giả thuyết đang trộn lẫn hai persona khác biệt (**ĐÃ XÁC MINH**, `A-C1`):
- **Operator / Custodian:** kỹ sư phòng lab DH/RSE, PI, thủ thư đại học giữ các web app hết grant (King's Digital Lab có ~100 dự án, SLA ~£2.000/năm/dự án, hosting tĩnh ~£600/năm; NBDC Nhật Bản giữ 89 CSDL sinh học — `B-C48`, `A-C8`). Nỗi đau thực: **tắt server sống phải vá bảo mật (PHP 5, Python 2, MySQL)** mà vẫn giữ được truy vấn tương tác.
- **Explorer / End-user:** học giả, sinh viên cần tra cứu dữ liệu hoặc chạy lại mô phỏng đã đóng trên trình duyệt, biết rõ gì còn chạy và gì đã mất.

**Bằng chứng đã có:** Khoản chi SLA tổ chức là có thật (`A-C1`); K3a + E2 đã chứng minh khả thi kỹ thuật trên Synergy (`A-C4`, `A-C7`). **Còn thiếu / CHƯA RÕ:** chưa có bằng chứng hành vi cho cổng khám phá mới (`B-C26`, `A-C1`), chưa ai cam kết trả tiền cho công cụ bên ngoài (H0, `A-C1`), và chưa rõ lab/tác giả có chấp nhận mất tính năng phụ (Python 2/MEME) cùng dung lượng client nặng để đổi lấy việc tắt server hay không (`A-C24`).

E3 chỉ ra nút thắt cấu trúc: chỉ **2/17** ứng dụng nghiên cứu cũ quét qua KDL, CLLD, Princeton-CDH, Zenodo có đủ source + dump CSDL nạp được + giấy phép công khai (Synergy MIT/CC-BY-4.0 và NTS Apache-2.0/CC-BY-NC-ND-2.0) (`A-C2`). **SUY LUẬN (`A-C3`):** sản phẩm phải là công cụ **owner-assisted decommissioning** (chủ sở hữu nộp repo + dump + giấy phép), không thể là cổng công khai "dán URL web chết để hồi sinh tự động".

---

## 2. Đánh giá các phương án (A–E) và hướng đề xuất

| Phương án | Cốt lõi | Ưu điểm | Nhược điểm & rủi ro | Khả thi 8 ngày |
|---|---|---|---|---|
| **A (Baseline)** | K3a + E2 riêng Synergy (0 AI) | Đã chứng minh E5 (9/10) + E2 (9/9) (`A-C4`, `A-C7`); gọn, dễ đánh bóng UX/video | Cứng hóa `n=1` (`A-C17`); nặng 227 MB / 1,7 GB RAM; không có nhánh thoái lui K3b | **Cao** (mốc so sánh) |
| **B** | Pipeline K3a/K3b/K1 tất định (0 AI) | Tái lập cao, kiểm toán sạch, không ảo giác router (`A-C10`) | Kéo theo K1 đã bị falsifier E1 bác bỏ + xung đột giấy phép PhET (`A-C6`, `A-C9`); vá K3a thuần luật tĩnh dễ gãy | **Thấp–TB** |
| **C (Giả thuyết gốc)** | Pipeline K3a/K3b/K1 có AI trợ giúp | AI có ích ở khâu vá mã K3a (`A-C11`) | Thực chất là 2–3 công cụ sau 1 menu (`A-C9`); gánh rủi ro K1; AI ở Router/Discovery giảm tái lập (`A-C10`); quá tầm 8 ngày (`A-C21`) | **Thấp** |
| **D** | Agent AI tự trị đầu–cuối | Linh hoạt lý thuyết nhiều stack | Mất tái lập; rủi ro prompt injection / thực thi mã cũ ngoài sandbox (`A-C14`); dễ bịa logic thay vì giữ mã gốc | **Rất thấp** |
| **E1 (Đề xuất)** | **Pipeline K3a → K3b cho web app CSDL** (bỏ K1); xương sống tất định + AI Patch/Oracle Copilot + Kiro hooks + E2 | Chung xương sống dữ liệu, K3b là tầng thoái lui tự nhiên (`A-C9`); sửa 3 lỗi E5 (treo shell, mất VIEW, dung lượng); khai thác sâu Kiro (`A-C23`) | Chưa thử trên app #2 (`A-C17`); giảm DB 211 MB chưa đo (`A-C18`); lợi thế AI patch vs script tĩnh chưa đo (`A-C19`) | **Cao (có điều kiện)** — cổng lùi về A cuối Ngày 2 |
| **E2 (Thay thế)** | Container-to-Wasm (`container2wasm` / `v86`) + E2 | Không sửa mã gốc; lý thuyết giữ cả MySQL/Python 2/MEME (`A-C22`) | Ảnh nặng hàng trăm MB–GB, giả lập QEMU/Bochs chậm 10–100×, nguy cơ tràn RAM cao; chưa thử (`A-C22`) | **Thấp** |

**Hướng đề xuất:** **Option E1**, có đường lùi bắt buộc về **Baseline A** nếu trượt cổng Ngày 1–2.

---

## 3. Trả lời các câu hỏi trọng tâm & 10 vấn đề tranh luận

### 3.1. 10 vấn đề đặc thù của pipeline

1. **Một pipeline chung K3a/K3b/K1 hay ba công cụ sau một menu?** — **SUY LUẬN (`A-C9`):** K3a và K3b là **một pipeline thật** (chung Intake, Static Discovery, chuyển đổi/kiểm đếm SQLite, Fidelity Card, BagIt; K3b là tầng thoái lui khi K3a thất bại). **K1 (SWF + Ruffle) là loài khác hẳn**: đầu vào nhị phân SWF, không DB/SQL/AST, kiểm chứng bằng tọa độ ảnh, đã bị E1 bác bỏ và vướng xung đột giấy phép PhET (`A-C6`). Gộp K1 tạo thành "hai công cụ sau một menu".
2. **Hợp đồng đầu vào / đầu ra chung & Fidelity Card:** — **SUY LUẬN (`A-C16`, `A-C23`):**
   - *Input (`intake-manifest.json`):* `app_id`, `mode` (`owner_submission | verified_open_archive`), `source` (`path_or_url`, `sha256`, `licence_spdx`), `database` (`path_or_url`, `format`: `mysql_dump|pg_dump|sqlite|csv_dir`, `sha256`, `licence_spdx`), `runtime_hints` (`language`, `version`, `framework`, `entry`), `oracle_hints` (`routes`, `forbidden_features`), `constraints` (`max_patch_hunks`: 15, `max_web_download_mb`: 50, `allow_subset_for_web`).
   - *Output (BagIt RFC 8493):* `bagit.txt`, `bag-info.txt`, `manifest-sha256.txt`, `tagmanifest-sha256.txt`, `data/original/` (bitstream bất biến), `data/access/` (Wasm runtime pin SHA-256 + app đã vá + SQLite + spawn-handler shim), `data/patches/all.diff`, `data/oracle/` (spec + kết quả 3 lần chạy), `data/fidelity-card.json`, `data/RESTORE.md`, `data/NOTICE.md`.
   - *Fidelity Card (`fidelity-card.json`, tách 2 lớp — `A-C11`, `architecture-tradeoffs.md` §0.5):* (a) `deterministic_facts`: `input_hashes`, `chosen_strategy` (`K3a|K3b|UNSUPPORTED`), `router_rule_id`, `runtime_engine_pinned`, `db_integrity` (`tables_matched`, `rows_matched`, `views_recovered`, `subset_applied`), `patch_summary` (`code_hunks`, `config_hunks`, `diff_sha256`), `oracle_result` (`passed`, `total`, `runs_identical`, `ground_truth_type`), `lost_features` (route + nguyên nhân tĩnh), `performance` (`download_bytes`, `cold_start_ms`, `peak_rss_mb`), `restore_verified`, `licences`; (b) `human_reviewed_notes` (tùy chọn do AI nháp, bắt buộc `approved_by_human: true` + trích `file:line`).
3. **Người dùng nộp gì vs agent tự khám phá / yêu cầu?** — **ĐÃ XÁC MINH (`A-C2`) + SUY LUẬN (`A-C13`):** Người dùng bắt buộc nộp source, dump dữ liệu khớp schema, xác nhận giấy phép (mã + dữ liệu), và 2–3 route cốt lõi. Hệ thống tự khám phá tất định: ngôn ngữ, framework, driver DB, số bảng/dòng/VIEW, lời gọi shell/dịch vụ ngoài (`exec`, `popen`, Solr, IIIF), `LICENSE`. **Agent không được tự tìm mảnh thiếu trên Internet**: 15/17 app E3 không công bố dump tương thích hoặc lệch schema (AUTOTYP 2015 vs 2023) / mâu thuẫn giấy phép (NTS, PhET) (`A-C2`, `A-C6`). Agent chỉ sinh **Missing Artifact Request có cấu trúc** (chỉ rõ dòng config tham chiếu DB/tệp nào bị thiếu) gửi lại operator (`A-C13`).
4. **Strategy Router: AI, quy tắc tất định hay hybrid?** — **SUY LUẬN (`A-C10`):** **100% quy tắc tất định.** Định tuyến phụ thuộc điều kiện cứng đo được (giấy phép mở? PHP 5–8 / Python 3 thuần? có dịch vụ ngoài bắt buộc như Solr/IIIF? kích thước DB?). Router AI giảm tái lập, dễ ảo giác và khó kiểm toán.
5. **Kiểm chứng Router chọn đúng chiến lược:** — **SUY LUẬN (`A-C2`, `A-C10`):** Dùng **bộ test nhãn chuẩn 15 hồ sơ từ E3 (`w2/results.csv`)** — ví dụ Synergy → `K3a`, Derrida (Solr + derived CSV) → `K3b`/`UNSUPPORTED_K3a`, NTS (`CC-BY-NC-ND-2.0`) → `LICENCE_BLOCKED`, Open Context (2,8–4,8 GB) → `SIZE_EXCEEDED`, La Sfera (thiếu LICENSE + dump) → `MISSING_ARTIFACT` — yêu cầu 100% pass, cộng kiểm chứng đầu cuối trên ≥ 2 app thật (1 `K3a`, 1 `K3b`).
6. **Xử lý fallback, thất bại và app không hỗ trợ:** — **SUY LUẬN (`A-C4`, `A-C5`, `A-C9`):** Khi K3a vượt 15 hunk, lỗi runtime Wasm hoặc oracle < 70%, pipeline hạ sạch xuống **K3b** trên đúng DB SQLite đã kiểm số dòng. Với tính năng gọi shell cục bộ trong K3a, cài tất định `php.setSpawnHandler()` trả HTTP 501 sạch thay vì treo 400s (`A-C5`) và ghi vào `lost_features`. Ca thiếu quyền / API ngoài chết / đa người dùng ghi chung: dừng sớm ở Discovery, tuyệt đối không dùng AI giả lập backend (`C-C40`).
7. **Kỹ thuật, an ninh, giấy phép và chi phí:** — **ĐÃ XÁC MINH (`A-C4`, `A-C5`, `A-C8`) + SUY LUẬN (`A-C14`):** `php-wasm` thiếu `mysqli`, PHP 5.6 chỉ còn ở gói 2023 bỏ bảo trì thiếu `mbstring`/`iconv`; Pyodide chỉ có Python 3.14, không Python 2 (`A-C8`). An ninh: chạy chuyển đổi/test trong bubblewrap/container không mạng (vì `agy --sandbox` không phải ranh giới thật và E4 từng dính `eval()` trên PyPI metadata); trình duyệt dùng origin tách biệt, 0 cookie, chặn mạng ngoài, pin SHA-256 engine; chặn prompt injection từ mã cũ (`architecture-tradeoffs.md` §5). Giấy phép tách bạch mã/dữ liệu/framework; demo chỉ dùng tầng (a). Chi phí vận hành tĩnh rẻ (~8–30 USD/tháng), **chi phí thật là nhân công kiểm duyệt** (≥ 20× hạ tầng); lập luận đúng là "bỏ server sống phải vá bảo mật".
8. **Đổi mới thực sự so với công cụ hiện có:** — **SUY LUẬN (`A-C15`, `A-C16`):** Từng mảnh đã có (WordPress Playground, Datasette Lite, BagIt, Rector), nhưng chưa công cụ nào nối khép kín **K3a backend Wasm gốc → thoái lui K3b → oracle đăng ký trước → Fidelity Card hai lớp minh bạch tổn thất → gói BagIt E2 tự phục hồi độc lập**.
9. **Khả thi MVP trong ~8 ngày (hạn 05/12/2026 05:00 VN)?** — **SUY LUẬN (`A-C20`, `A-C21`):** Option C (kèm K1) là **KHÔNG**. Option E1 (chỉ K3a → K3b) là **KHẢ THI** nếu cắt K1, giữ 2 ca demo thật (Synergy K3a + 1 ca K3b/app #2) và khóa kill rule cuối Ngày 2.
10. **Có kiến trúc nào tốt hơn giả thuyết?** — **SUY LUẬN (`A-C21`, `A-C22`, `A-C23`):** **Option E1** tốt hơn rõ rệt cả Option C lẫn Baseline A; **Option E2 (`container2wasm`/`v86`)** mạnh hơn trên lý thuyết về độ trung thực không vá mã nhưng không khả thi UX/RAM trong 8 ngày.

### 3.2. Các câu hỏi trọng tâm bổ sung

- **Hỗ trợ app ngoài Synergy:** — **SUY LUẬN (`A-C2`, `A-C8`, `A-C17`):** *K3a hợp:* PHP 5.6–8.x (CodeIgniter, PHP thuần, WordPress, Slim) hoặc Python 3.x thuần nhẹ, SQL (MySQL/SQLite/PostgreSQL qua SQLite/PGlite), read-mostly/single-user, DB bản web ≤ 50–100 MB. *Rơi K3b:* Python 2.7, C-extension nặng không wheel Wasm, phụ thuộc Solr/ES/IIIF nhưng có dump SQL/CSV sạch. *Không hỗ trợ:* ghi trạng thái đa người dùng, phụ thuộc API ngoài/OAuth/GPU đã chết, DB đa GB không cắt tập con, thiếu quyền.
- **Khâu cần AI vs tất định:** — **SUY LUẬN (`A-C10`, `A-C11`):** *Tất định:* Intake, Hash, Licence gate, Static Scanner, Router, DB Converter + đếm 100% dòng/VIEW, Spawn-handler, Oracle Runner, số liệu Fidelity Card, BagIt E2. *AI giới hạn (có người duyệt):* (1) đề xuất patch SQL/code tối giản ở K3a (ví dụ `SQL_CALC_FOUND_ROWS`, `REGEXP` view); (2) gợi ý ứng viên oracle từ controller/route và nháp chú giải văn xuôi Fidelity Card.
- **Kiểm chứng hành vi khi runtime gốc đã mất:** — **ĐÃ XÁC MINH (`A-C12`) + SUY LUẬN:** Ghi trung thực cấp độ oracle lên Fidelity Card: *Cấp 1* (như E5, không có MySQL gốc): khớp 100% bảng/dòng/view + oracle SQL trực tiếp trên SQLite đã convert chạy lặp 3/3 lần; *Cấp 2* (khi operator dựng được Docker gốc trước lúc tắt server): **differential testing** bắn cùng request vào container gốc và bản Wasm, so kết quả ngữ nghĩa. AI không bao giờ tự chấm pass/fail (bài học oracle #3 của E5, `A-C12`).
- **Giá trị gia tăng vs độ phức tạp so với Baseline A:** — **SUY LUẬN (`A-C23`):** Option C không đáng (phức tạp từ K1/AI router làm giảm điểm tổng). Option E1 **đáng** vì giải quyết điểm chết `n=1`, khắc phục 3 lỗi thực nghiệm E5 và tận dụng Kiro specs/hooks mà vẫn giữ cổng lùi về Baseline A.

---

## 4. Các giả định chưa được kiểm chứng (falsifiable)

| ID | Giả định | Phép thử rẻ nhất để bác bỏ | Ngưỡng bác bỏ |
|---|---|---|---|
| `A-C17` | E1 chạy được trên app thực #2 ngoài Synergy (hoặc rơi sạch sang K3b) | Chạy E1 trên 1 app PHP/SQL sạch #2 (ví dụ Kant DB `CC-BY-4.0`, 6 MB) + 1 ca thoái lui K3b (3–4 giờ) | Trượt cả K3a lẫn K3b hoặc cần > 15 hunk cho app đơn giản |
| `A-C18` | Bản web Synergy giảm được từ 227 MB / 1,7 GB RAM xuống mức dùng mượt | Thử `VACUUM` + lọc index phụ + nén Brotli/gzip; dự phòng tập con xác định 200 gen giữ 10/10 oracle | Tải nén > 80 MB hoặc RAM > 1,2 GB và tập con làm gãy đồ thị/oracle |
| `A-C19` | AI patch copilot giúp sửa lỗi K3a tốt/nhanh hơn quy tắc tất định | Đối chứng (ablation) script tất định vs script + AI patch trên Synergy và app #2 | Script tất định ngang AI ở cả 2 app, hoặc AI liên tục tạo patch sai/vượt hunk |
| `A-C1`/`A-C24` | Lab DH/RSE hoặc tác giả Synergy chấp nhận bản Wasm mất tính năng phụ để tắt server | Gửi link demo + 3 câu hỏi ngắn cho tác giả Synergy và 2–3 kỹ sư KDL/Endings | 0 phản hồi tích cực hoặc tất cả chọn xuất tĩnh/Zenodo |

---

## 5. Các giải pháp hiện có tương tự

| Giải pháp | Chức năng chính | URL (truy cập 26/11/2026) | Có phủ phương án đề xuất? |
|---|---|---|---|
| **Archivematica** | Pipeline OAIS microservices (SIP → Normalize → AIP/DIP) | `https://www.archivematica.org/` | **Không:** chuẩn hóa tệp tĩnh, không chạy web app động trong Wasm. |
| **EaaSI** | Giả lập OS/phần cứng trên server, truy cập qua trình duyệt | `https://www.softwarepreservationnetwork.org/eaasi` | **Không:** cần hạ tầng server sống liên tục, trái mục tiêu không máy chủ. |
| **Webrecorder / ReplayWeb.page** | Phát lại bản chụp web WARC/WACZ phía trình duyệt | `https://replayweb.page` | **Không phủ backend:** chỉ phát request đã ghi, không truy vấn SQL động (`C-C23`). |
| **Endings / staticSearch** | Biến dự án DH thành HTML5 + JSON tĩnh không server | `https://endings.uvic.ca` | **Một phần:** phải tĩnh hóa/viết lại, không giữ backend gốc hay truy vấn SQL. |
| **Ruffle & Flashpoint** | Giả lập Flash Wasm & kho >190k mục Flash | `https://github.com/ruffle-rs/ruffle` · `https://flashpointarchive.org/` | **Đã phủ K1** (xác nhận qua falsifier E1 trên 27/27 PhET SWF). |
| **WordPress Playground (`php-wasm`)** | Chạy PHP + SQLite phía trình duyệt qua Wasm | `https://github.com/wordpress/wordpress-playground` | **Chỉ là tầng runtime:** thiếu DB converter kiểm đếm, oracle, Fidelity Card, BagIt E2. |
| **Datasette Lite & PGlite** | Khám phá SQLite trên Pyodide; PostgreSQL Wasm (< 3 MB gzip) | `https://github.com/simonw/datasette-lite` · `https://github.com/electric-sql/pglite` | **Là khối xây K3b / DB layer:** Datasette không chạy mã app gốc; PGlite tiềm năng cho app Postgres sau MVP. |
| **`sql.js-httpvfs`** | Truy vấn SQLite read-only qua HTTP Range không tải cả tệp | `https://github.com/phiresky/sql.js-httpvfs` | **Chỉ cho JS `sql.js`:** hữu ích cho K3b DB lớn, chưa cắm thẳng vào C `sqlite3` của `php-wasm`. |
| **`container2wasm` / `v86` / `CheerpX`** | Chạy Linux container / OS x86 trong trình duyệt qua Wasm | `https://github.com/ktock/container2wasm` · `https://cheerpx.io` | **Phủ Option E2**, nhưng nặng dung lượng, chậm giả lập hoặc thương mại (CheerpX). |
| **Rector & OpenRewrite** | Refactoring tự động dựa trên AST cho PHP / Java | `https://github.com/rectorphp/rector` | **Hỗ trợ bước vá K3a**, không phải pipeline bảo tồn/đóng gói/oracle. |
| **AWS Transform & Copilot Modernization** | Agent AI trích rule và chuyển hệ thống lớn lên cloud hiện đại | `https://aws.amazon.com/transform/faq/` · `https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/dotnet-overview` | **Khác mục tiêu:** hiện đại hóa lên server cloud mới, không bảo tồn không máy chủ hay xuất E2. |
| **ReproZip & RO-Crate** | Đóng gói tái lập thực nghiệm CLI (`.rpz`) & metadata FAIR | `https://www.reprozip.org/` · `https://www.researchobject.org/ro-crate/` | **Gần lớp E2:** ReproZip cần unpack chạy Linux/Docker, không chạy web app ngay trên trình duyệt. |

---

## 6. Đề xuất MVP (Option E1) & Kế hoạch 8 ngày (đến 05/12/2026 05:00 VN)

- **Kiến trúc & chiến lược:** *Legacy Web-App Decommissioning Pipeline* gồm **K3a** (PHP gốc trên `php-wasm` 7.4 + SQLite + `setSpawnHandler`) và **K3b** (thoái lui tự động sang khám phá SQLite tĩnh). **Cắt thẳng:** K1/Flash/Ruffle, Pyodide chạy framework Python phức tạp, upload công khai trên server, crawler, `container2wasm`, AI tự sửa không duyệt.
- **Tất định vs AI & Kiro:** Toàn bộ lõi Intake, Static Discovery, Rule Router, DB Converter (kèm khôi phục VIEW + đếm 100% dòng), Spawn-handler, Oracle Runner (3 lần), số liệu Fidelity Card và BagIt E2 là **tất định**. AI chỉ nháp patch tối giản (≤ 15 hunk, diff bắt buộc duyệt) và gợi ý ứng viên oracle/chú giải. Dùng **Kiro specs + steering + hooks (`/.kiro`)** làm cổng kiểm soát chất lượng (chặn đóng gói khi > 15 hunk, còn `shell_exec` chưa có handler, hoặc thiếu kết quả oracle JSON).
- **Câu chuyện Demo (< 3 phút):** (1) Nỗi đau web app nghiên cứu *Synergy* chết khi hết grant; (2) Chạy pipeline: Discovery/Router tất định bắt `mysqli`, 4 VIEW, lệnh shell gây treo → chọn K3a (chiếu nhanh 1 ca phụ thuộc Solr rơi sạch sang K3b); (3) Mở Synergy chạy thật trong trình duyệt offline (tra gen, đồ thị mạng, mở trang Python 2 nhận thông báo tổn thất sạch thay vì treo); (4) Xem **Fidelity Card** (oracle, diff, tính năng mất) và tải **gói BagIt E2** chạy độc lập.

| Ngày | Mục tiêu cụ thể & cổng kiểm soát |
|---|---|
| **Ngày 1 (27/11)** | Chạy phép thử **T1** (tối ưu DB Synergy `VACUUM`/index/nén/subset < 50 MB) và **T2** (`setSpawnHandler` + khôi phục VIEW tự động). Chốt chế độ Full DB vs Verified Subset cho web demo. |
| **Ngày 2 (28/11)** | Khóa `/.kiro` specs/steering/hooks cho hợp đồng JSON; chạy **T3** (bộ test 15 ca E3 + app #2 / ca K3b) và **T4** (ablation AI patch). **Kill rule:** nếu app #2 thất bại, thu gọn còn Synergy K3a + 1 ca K3b dữ liệu thật. |
| **Ngày 3 (29/11)** | Xây xong CLI pipeline tất định: Intake, Static Scanner, Rule Router, DB Converter + VIEW + row check, Spawn-handler shim. |
| **Ngày 4 (30/11)** | Xây mô-đun AI Patch/Oracle Copilot có diff review + Oracle Runner 3 lần lặp + xuất `fidelity-card.json` hai lớp. |
| **Ngày 5 (01/12)** | Xây bộ đóng gói BagIt E2 (sửa 6 lỗi `RESTORE.md` từ W4) + kiểm thử khôi phục độc lập offline. *(Hạn xin Kiro credits: 02/12 03:00 VN.)* |
| **Ngày 6 (02/12)** | Xây giao diện web tĩnh gọn (Pipeline Inspector + Live Synergy trong origin/worker cô lập + Fidelity Card + Download E2). |
| **Ngày 7 (03/12)** | Kiểm thử đầu cuối offline (0 request ngoài, kiểm giấy phép/`NOTICE.md`), tối ưu tốc độ tải và thiết kế UX. |
| **Ngày 8 (04/12)** | Quay video < 3 phút trên thiết bị mục tiêu, hoàn thiện bài viết cách dùng Kiro (`/.kiro`), kiểm repo GitHub công khai + URL live, nộp trước hạn 05/12 05:00 VN ≥ 6 giờ. |

---

## 7. Phán quyết về giả thuyết sản phẩm & So sánh Baseline (K3a + E2)

- **Giả thuyết gốc (Option C — gộp K3a + K3b + K1 có AI):** **NO-GO.** K1 mang thêm falsifier E1 và xung đột giấy phép mà không dùng chung lõi kỹ thuật (`A-C6`, `A-C9`); AI ở Router/Discovery làm yếu tính tái lập (`A-C10`); phạm vi vượt 8 ngày khiến Option C (**2,91**) thua cả Baseline A (**3,30** / **3,47** excl. AI).
- **Hướng đề xuất (Option E1 — K3a → K3b chuyên biệt + Kiro hooks + E2):** **CONDITIONAL GO** (**4,04** / **4,07** excl. AI), vượt Baseline A nhờ thoát khỏi bẫy `n=1` bằng tầng thoái lui K3b, sửa 3 lỗi thực nghiệm E5, chuẩn hóa hợp đồng + Fidelity Card hai lớp và phô diễn thực chất Kiro hooks (`A-C23`).
- **3 điều kiện kiểm thử để giữ E1 (nếu trượt → lùi về Baseline A + sửa 3 lỗi E5):** (1) Tải bản web Synergy ≤ 50 MB nén (hoặc tập con xác định đạt 10/10 oracle, công bố minh bạch) và peak RSS ≤ 1,0 GB; (2) Router đạt 100% trên 15 ca E3 và ≥ 1 ca thứ hai ngoài Synergy chạy thông qua K3a hoặc K3b trước cuối Ngày 2; (3) Gói BagIt E2 do pipeline xuất vượt qua kiểm thử khôi phục độc lập offline (0 mạng, 100% checksum, ≥ 9/10 oracle).

---

## 8. Các phép thử nhỏ nhất làm đổi quyết định

| # | Phép thử | Chi phí | Kết quả lật quyết định |
|---|---|---|---|
| **T1** | `VACUUM` + lọc index thừa + nén Brotli/gzip `synergy.db` (211 MB) + thử tập con 200 gen | **2–3 giờ** | Full DB nén ≤ 40 MB & RAM ≤ 1 GB → giữ full DB trên web; nếu > 80 MB / > 1,5 GB → bắt buộc Verified Subset trên web + full DB trong E2. |
| **T2** | Cài `php.setSpawnHandler()` + khôi phục tự động `/*!50001 VIEW` cho `mysql2sqlite`, chạy lại E5 | **2 giờ** | `motifsearch/*` trả lỗi sạch không treo + 4 VIEW tự động 100% → xác nhận lõi tất định K3a; nếu không bắt được backtick → bắt buộc quét/vá AST. |
| **T3** | Chạy khung E1 trên app PHP/SQL sạch #2 (ví dụ Kant DB `CC-BY-4.0`, 6 MB) + 1 ca K3b | **4 giờ** | App #2 đạt oracle ≤ 15 hunk → xác nhận vượt `n=1` (**GO E1**); nếu thất bại → lùi về Baseline A + nhánh K3b minh họa. |
| **T4** | So sánh AI patch copilot vs quy tắc tĩnh trên Synergy + app #2 | **2 giờ** | Nếu AI không vượt quy tắc tĩnh → bỏ AI khỏi runtime sản phẩm (chỉ giữ Kiro lúc xây, đúng luật Kiroween). |

---

## 9. Bảng chấm điểm các phương án (A–E) theo Rubric

Trọng số: Practical value 20% · Technical feasibility 20% · Reusability 15% · Originality & reproducibility 15% (trung bình 2 điểm thành phần) · Hackathon fit 15% (5 tiêu chí 20% của `rules.md`: Impact, Kiro Implementation, Design, Innovation, Presentation) · MVP scope & cost 10% · Real value of AI 5%. Lý do chi tiết và claim ID từng ô nằm trong [`r1-scores.json`](r1-scores.json).

| Phương án | Practical (20%) | Tech Feas. (20%) | Reusability (15%) | Orig. / Repro. (15%) | Hackathon Fit (15%) | MVP Scope (10%) | AI Value (5%) | **Tổng (0–5)** | **Tổng bỏ AI (0–5)** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **E1** (K3a→K3b + AI copilot giới hạn + E2) | 4,0 | 4,0 | 4,0 | 4,0 / 4,5 (**4,25**) | 4,5 | 3,5 | 3,5 | **4,04** | **4,07** |
| **A** (Baseline: Synergy K3a + E2) | 3,0 | 4,5 | 1,5 | 3,5 / 4,5 (**4,00**) | 3,5 | 4,5 | 0,0 | **3,30** | **3,47** |
| **B** (K3a/K3b/K1 tất định, 0 AI) | 3,0 | 3,0 | 3,5 | 3,0 / 4,5 (**3,75**) | 3,0 | 2,5 | 0,0 | **2,99** | **3,14** |
| **C** (Giả thuyết gốc: K3a/K3b/K1 + AI) | 3,0 | 2,5 | 3,5 | 3,5 / 3,0 (**3,25**) | 3,0 | 2,0 | 3,0 | **2,91** | **2,91** |
| **E2** (`container2wasm`/`v86` + E2) | 3,0 | 2,0 | 4,0 | 3,0 / 4,0 (**3,50**) | 2,5 | 2,0 | 0,0 | **2,70** | **2,84** |
| **D** (Agent AI tự trị đầu–cuối) | 1,5 | 1,5 | 2,5 | 2,5 / 1,0 (**1,75**) | 2,0 | 1,5 | 2,0 | **1,79** | **1,78** |
