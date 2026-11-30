# Báo cáo Phản biện Vòng 1 — Agent B

**Phán quyết ngắn:** **NO-GO** với giả thuyết pipeline đa chiến lược đầy đủ (`K3a | K3b | K1` + Discovery + Missing Request + Router). Đề xuất chuyển sang kiến trúc **E1** (Workbench **K3a PHP/MySQL → php-wasm** kèm đường lùi **K3b Datasette Lite**, cắt **K1**, dùng cổng tất định + AI đề xuất bản vá/oracle có người duyệt + **E2 BagIt**), áp cổng dừng cuối Ngày 2 để lùi an toàn về **A/E2** nếu không có ứng dụng PHP thứ hai.

---

## 1. Thực trạng vấn đề và Nhu cầu người dùng

Cần tách rạch ròi hai nhóm đối tượng vì động cơ, quyền hạn và khả năng chi trả của họ hoàn toàn khác nhau:

- **Người vận hành hồi sinh (Operator / Phòng lab DH / RSE / Thư viện / PI):** Đây là nhóm **duy nhất có bằng chứng về nỗi đau vận hành và chi tiêu nội bộ**. King's Digital Lab (KDL) tiếp nhận khoảng 100 dự án DH tích lũy trong 20 năm và phải thu SLA ~£2.000/năm/dự án (hosting tĩnh ~£600/năm) để tránh thế kẹt giữa tắt hẳn dự án, tự gánh chi phí hay chịu rủi ro bảo mật máy chủ cũ (`B-C5`, ĐÃ XÁC MINH). Tuy nhiên, nghiên cứu bảo tồn hiện có chưa ghi nhận đơn vị nào trả tiền cho một **công cụ phần mềm bên thứ ba chuyên hồi sinh chức năng app** — dòng tiền ngoài thực tế đang chảy vào *dịch vụ capture web* (Archive-It 2.100 USD/128 GB, Browsertrix) hoặc SLA nội bộ (`B-C5`, ĐÃ XÁC MINH).
- **Người dùng app đã hồi sinh (Explorer / Học giả):** Với Flash (K1), nhu cầu khám phá chung đã được Ruffle (77.723 người dùng Firefox theo snippet), Flashpoint (>190.000 mục) và Internet Archive phục vụ miễn phí; thử nghiệm E1 xác nhận 27/27 mô phỏng PhET chạy trơn tru trên Ruffle và 19/27 đã có bản HTML5 (`B-C2`, ĐÃ XÁC MINH). Với app nghiên cứu (K3a), **CHƯA RÕ** có bao nhiêu học giả thật sự quay lại truy vấn Synergy hay sẵn lòng tải 227,3 MB về trình duyệt (`B-C5`, `B-C18`).

**Hệ quả cốt lõi:** Một PI muốn cứu 1 ứng dụng PHP/MySQL cụ thể của chính mình không cần *Strategy Router* để phân loại giữa Flash và PHP. Chỉ một tổ chức quản lý danh mục đa dạng (kiểu KDL) mới cần điều phối nhiều chiến lược — nhưng xây bộ điều phối đa chiến lược khi mới có `n = 1` ứng dụng K3a chạy được (Synergy) là giải quyết bài toán quy mô trước khi chứng minh được nhu cầu và khả năng lặp lại (`B-C1`, `B-C17`).

---

## 2. Đánh giá các phương án A–E và hướng đề xuất

| Phương án | Mô tả | Ưu điểm | Nhược điểm & Rủi ro | Khả thi 8 ngày |
|---|---|---|---|---|
| **A (Baseline)** | K3a + E2 cho riêng Synergy | Đã chạy thực nghiệm 9/10 oracle (E5) và 9/9 khôi phục độc lập (E2); 0 rủi ro pháp lý (`B-C1`, `B-C3`) | Nặng (227 MB tải, 1,72 GB RAM); chỉ `n=1`; sản phẩm không dùng AI (`B-C1`, `B-C18`) | **Rất cao** |
| **B** | Pipeline đa chiến lược (`K3a\|K3b\|K1`), rule tất định, không AI | Tái lập 100%, không tốn token hay rủi ro ảo giác (`B-C9`) | Vẫn phải nối 3 động cơ rời rạc; K3a không tự vá nổi lỗi SQL/shell trên app lạ nếu thiếu AST/AI (`B-C6`, `B-C7`) | **Trung bình – Thấp** |
| **C (Giả thuyết)** | Pipeline 8 bước có AI (`Intake → Discovery → Missing → Router → K3a\|K3b\|K1 → Validation → Card → E2`) | Câu chuyện nền tảng toàn diện trên slide | K1 đã bị bác bỏ ở E1; K1/K3a/K3b không dùng chung lõi chuyển đổi; thiếu corpus (E3 chỉ ra 2/17 app); rủi ro an ninh khi nạp mã lạ (`B-C2`, `B-C4`, `B-C7`, `B-C13`) | **Rất thấp** |
| **D** | Agent AI tự trị end-to-end | Tự động hóa cao nếu lý tưởng hóa | W3 từng tự viết sai kỳ vọng oracle #3; E4 từng dính lỗi `eval()` ngoài sandbox; dễ bỏ sót lỗi mất VIEW hoặc treo shell (`B-C6`, `B-C11`) | **Không khả thi an toàn** |
| **E1 (Đề xuất)** | **Workbench K3a (PHP/MySQL → php-wasm) + Fallback K3b (Datasette Lite)**, cắt K1, cổng tất định + AI đề xuất patch/oracle + E2 + chế độ subset | Tập trung đúng khoảng trống thật; K3a và K3b dùng chung đầu vào (source + SQL → SQLite); AI đặt đúng chỗ đo được; giải bài toán 227 MB (`B-C10`, `B-C14`, `B-C16`) | Chưa chứng minh chạy tốt trên app PHP thứ hai (`B-C17`); cần cổng dừng Ngày 2 | **Cao (có điều kiện)** |
| **E2** | Showcase tuyển chọn K3a vs K3b + Gói E2 dựng sẵn bằng Kiro (không pipeline nạp mã trực tuyến) | 0 rủi ro bảo mật upload; demo tức thì, sạch sẽ cho video <3 phút (`B-C19`) | Hạn chế Reusability và Real value of AI tại runtime sản phẩm (`B-C19`) | **Rất cao** |

---

## 3. Các câu hỏi trọng tâm và 10 vấn đề tranh luận của pipeline

### A. Câu hỏi nền tảng

1. **Người dùng phải cung cấp gì?** Mã nguồn/SWF kèm file khóa phiên bản phụ thuộc (`composer.json`/`requirements.txt`), dump CSDL nhất quán schema, giấy phép phân phối/chạy lại hợp pháp (SPDX rõ ràng), URL khởi điểm/môi trường gốc, và lý tưởng nhất là 3–5 ca kiểm thử nghiệp vụ kỳ vọng (`B-C8`, ĐÃ XÁC MINH qua E3/E5).
2. **Agent có tự tìm/yêu cầu phần thiếu được không và đứt gãy ở đâu?** Agent có thể đọc README/config để báo *thiếu đúng file nào* (như tìm dump SQL hay biến cấu hình), nhưng **không thể** tự crawl hay suy luận ra dump CSDL hoặc logic backend bị đóng (`B-C8`, SUY LUẬN). Thực tế E3 cho thấy 15/17 dự án DH trượt vì thiếu dump SQL hoặc phụ thuộc Solr/IIIF/PostgreSQL nội bộ; ngoài ra agent không tự giải quyết được xung đột giấy phép như PhET hay NTS (`B-C2`, `B-C4`).
3. **Hỗ trợ lớp app nào ngoài Synergy?**
   - *Hỗ trợ khả thi:* Ứng dụng PHP 5.x–8.x kiểu monolithic/MVC nhẹ (CodeIgniter, PHP thuần, WordPress nhỏ) dùng MySQL/MariaDB dung lượng dump giải nén ≤150–200 MB, không phụ thuộc tiến trình nền/C-extension ngoài php-wasm (`B-C1`, `B-C14`, SUY LUẬN).
   - *Không hỗ trợ (loại trừ rõ):* App cần daemon ngoài (Solr, Elastic, Redis), gọi binary hệ thống/Python 2/MEME (`run_python` làm php-wasm treo vô thời hạn), app đa người dùng ghi trạng thái chia sẻ, hoặc DB vượt ngưỡng RAM trình duyệt (~1,7 GB RSS tại 211 MB SQLite) (`B-C1`, `B-C6`, `B-C18`).
4. **Khâu nào cần AI, khâu nào tất định?** Kiểm checksum/manifest, kiểm giấy phép theo danh sách cho phép, quét tĩnh `exec`/`popen`/backtick/`mysqli`/`VIEW`, điều kiện định tuyến và chấm điểm oracle + các trường số liệu của Thẻ độ trung thực **bắt buộc tất định** (`B-C9`). AI chỉ nên dùng ở vai trò **đề xuất có duyệt** (bounded proposer): viết bản vá chuyển đổi MySQL→SQLite/PHP-Wasm (≤15 hunk) và gợi ý ca oracle + tóm tắt tính năng mất có trích dòng mã (`B-C10`, GIẢ THUYẾT).
5. **Kiểm chứng hành vi khi runtime gốc đã chết?** Không có MySQL/PHP 5 gốc để so đối chứng trực tiếp, nên chỉ kiểm chứng được **tính nhất quán nội bộ**: đối chiếu số dòng mọi bảng (16/16 bảng ở E5) + kiểm tra ký tự escape, rồi chạy các request qua app Wasm so với kết quả SQL trực tiếp trên cùng SQLite đã chuyển đổi (`B-C12`, ĐÃ XÁC MINH). Nếu có log/WARC lịch sử thì đối chiếu thêm được giao diện/response cũ.
6. **Runtime, phụ thuộc, sandbox, an ninh, giấy phép:** `@php-wasm/web-7-4@3.1.66` còn được bảo trì (trái với 5.6 chỉ nằm ở gói 2023 thiếu `mbstring`/`iconv`/`openssl`/`curl`), Pyodide 314.0.8 chạy được Datasette Lite nhưng phải tăng timeout >1 s cho DB ~100 MB (`B-C1`, `B-C6`). Vì `agy --sandbox` không phải ranh giới cách ly thật và dữ liệu lịch sử có thể chứa mã độc hoặc prompt injection, hệ thống không được chạy mã người lạ nộp trên host chung; bản phát lại phía trình duyệt phải tách origin, không cookie đăng nhập và chặn mạng ra ngoài (`B-C13`, ĐÃ XÁC MINH). Giấy phép dữ liệu NC/ND (như NTS) hoặc mâu thuẫn (như PhET) phải chặn tự động trước khi đóng gói (`B-C2`, `B-C4`).
7. **Giá trị thêm có xứng với độ phức tạp không?** Với bản đầy đủ **C**, **không xứng** — thêm nhánh K1 đã bị bác bỏ và bộ Discovery tự động làm tăng gấp 3 công sức tích hợp mà không giải quyết điểm nghẽn thật (`B-C7`, `B-C16`). Với **E1**, giá trị thêm xứng đáng nếu chứng minh được tái lập trên app PHP thứ 2.
8. **Phạm vi MVP khả thi tới 05/12/2026 05:00 VN:** Khóa vào **E1** (Synergy đầy đủ/subset + 1 app PHP nhỏ thứ 2, có fallback Datasette Lite và tải gói E2 BagIt), xây bằng Kiro specs/hooks (`B-C15`, `B-C16`).

### B. 10 vấn đề tranh luận của pipeline

| # | Vấn đề | Phán quyết kỹ thuật (kèm nhãn & Claim ID) |
|---|---|---|
| 1 | Một pipeline phục vụ cả K3a, K3b, K1 hay 3 tool sau một menu? | **Ba tool sau một menu** nếu giữ K1 (`B-C7`, SUY LUẬN). Chỉ **K3a + K3b** thực sự dùng chung lõi chuyển đổi `SQL dump → SQLite`, biến K3b thành tầng fallback tự nhiên của K3a. |
| 2 | Hợp đồng Input & Output chuẩn (gồm Fidelity Card)? | **Input JSON (`intake.json`):** `{app_id, source_archive_sha256, db_dump_sha256, spdx_code_license, spdx_data_license, runtime_hint, entry_url, oracle_specs[]}`. **Output:** Gói E2 BagIt (`bagit.txt`, `manifest-sha256.txt`, `RESTORE.md`, `db.sqlite`, `patches.diff`, `harness/`) + **Fidelity Card** tách 2 phần: *Tất định* (`engine_pinned`, `patch_hunk_count`, `table_row_match`, `oracle_pass_ratio`, `lost_endpoints[]`, `download_bytes`, `cold_start_ms`, `peak_rss_mb`) và *AI có duyệt* (`loss_summary`, `citations[]`) (`B-C1`, `B-C3`, `B-C9`). |
| 3 | Người dùng cung cấp gì; agent tự phát hiện/yêu cầu gì? | Người dùng **bắt buộc cấp** source, dump DB khớp schema, giấy phép hợp lệ và duyệt oracle. Agent **chỉ quét tĩnh** cấu trúc repo, phát hiện config DB, liệt kê biến/file thiếu (ví dụ thiếu `.sql`) và cảnh báo shell/extension bị chặn (`B-C8`, `B-C9`). |
| 4 | Strategy Router: AI, tất định hay lai? | **100% tất định ở cổng phân luồng** (`B-C9`, SUY LUẬN). Ví dụ: không có source hoặc vượt ngưỡng >15 hunk / vướng daemon không vá được → chuyển **K3b (Datasette Lite)**; đạt điều kiện PHP + MySQL → thử **K3a (php-wasm)**; lỗi giấy phép / vượt RAM → **Unsupported**. |
| 5 | Kiểm chứng Router chọn đúng chiến lược bằng gì? | Tạo **tập test chuẩn 6–8 ca thật & ca bẫy** (Synergy, NTS có NC-ND, 1 app PHP nhỏ mới, 1 ca chỉ có SQL dump → K3b, 1 ca phụ thuộc Solr/Redis → Unsupported, 1 ca thiếu VIEW/có backtick) và chấm ma trận nhầm lẫn trên ground truth gắn nhãn tay (`B-C4`, `B-C6`, GIẢ THUYẾT). |
| 6 | Fallback, lỗi và xử lý app không hỗ trợ? | Thang giáng cấp tường minh: **K3a (đủ app) → K3b (chỉ giữ truy vấn dữ liệu trên Datasette Lite nếu K3a vượt ngân sách vá hoặc treo shell toàn cục) → Archive-only / Unsupported (xuất báo cáo lý do chặn rõ ràng)**. Không bao giờ lấp chức năng mất bằng AI bịa response (`B-C9`, `B-C13`). |
| 7 | Kỹ thuật, an ninh, giấy phép và chi phí? | Lỗi kỹ thuật lớn nhất: `mysql2sqlite` bỏ sót VIEW và `php-wasm` treo im lặng khi gọi shell (`B-C6`). An ninh: không chạy code lạ ngoài sandbox cô lập; replay chạy client-only trên origin riêng (`B-C13`). Chi phí hạ tầng tĩnh R2/object store rất thấp (~8–12 USD/100 gói/tháng theo mô hình C), chi phí thật là giờ kiểm duyệt (`B-C5`, `B-C14`). |
| 8 | Đổi mới thực sự so với công cụ sẵn có là gì? | Không cạnh tranh với `php-wasm`, `Datasette Lite` hay `Rector`. Đổi mới nằm ở **chu trình khép kín "chuyển đổi có ngưỡng vá → kiểm chứng oracle trước/sau → Thẻ độ trung thực định lượng mất mát → gói BagIt E2 tự phục hồi độc lập"** (`B-C14`, SUY LUẬN). |
| 9 | MVP có khả thi trong thời gian còn lại (~8 ngày)? | **Không khả thi với C**; **Khả thi với E1** nếu giữ chặt phạm vi 1 họ runtime (PHP/MySQL → php-wasm + SQLite) và có kill-gate Ngày 2 để lùi về A/E2 (`B-C16`, `B-C20`). |
| 10 | Có kiến trúc/phương pháp nào tốt hơn giả thuyết không? | Có: **E1** (Workbench một họ stack K3a + Fallback K3b) thắng **C** cả khi tính và không tính điểm AI (4,00 so với 2,525 trên thang 5) (`B-C16`, `B-C20`). |

---

## 4. Các giả định chưa kiểm chứng (có thể bác bỏ)

| ID | Giả định chưa kiểm chứng | Phép thử rẻ nhất để bác bỏ |
|---|---|---|
| `B-C17` | Quy trình K3a (≤15 hunk, oracle ≥70%) có thể lặp lại trên một app PHP/MySQL cũ khác ngoài Synergy. | Lấy 1–2 app PHP/MySQL nguồn mở nhỏ khác trên GitHub/Zenodo, thử chuyển đổi trong ≤4 giờ; nếu ≥2 app đều vượt 15 hunk hoặc hỏng do C-extension → bác bỏ tính tổng quát. |
| `B-C18` | Tập con dữ liệu (DB subsetting) của Synergy giảm kích thước xuống ≤50 MB mà vẫn chạy đúng các truy vấn biểu diễn cốt lõi. | Trích tập con 200 gene + bảng liên quan (≤2 giờ), chạy lại 10 oracle của E5; nếu hỏng khóa ngoại/biểu đồ mạng hoặc vẫn >1 GB RAM → bác bỏ giải pháp subset đơn giản. |
| `B-C10` | AI đề xuất bản vá K3a giảm thời gian và tăng số oracle đạt so với dùng thuần quy tắc (`mysql2sqlite` + regex). | Chạy đối chứng `mysql2sqlite` + script thay thế tĩnh vs AI proposer (≤3 giờ) trên Synergy + 1 app thứ hai, đếm số lỗi VIEW/treo shell bắt được. |
| `B-C5` | Có người vận hành (RSE/lab DH) hoặc học giả thật sự thấy hữu ích khi dùng bản Wasm + E2 này. | Gửi bản demo link tĩnh + câu hỏi ngắn cho tác giả Synergy hoặc 3–5 RSE/nhà nghiên cứu (nếu được duyệt phép thử ngoài); <1 phản hồi tích cực hoặc bị chê quá chậm → H0 giữ nguyên. |

---

## 5. Đối chiếu các giải pháp tương tự hiện có (truy cập 2026-11-26)

| Công cụ / Dự án | Chức năng chính | Liên kết xác minh | Đã phủ phương án nào? |
|---|---|---|---|
| **WordPress Playground / `php-wasm`** | Chạy PHP 5.2, 7.4–8.5 trong trình duyệt qua Wasm; dùng Blueprints JSON để cấu hình | [GitHub](https://github.com/WordPress/wordpress-playground) · [Docs](https://developer.wordpress.org/playground/) | Cung cấp **động cơ chạy K3a**; mới đóng gói cho WordPress, chưa tự chuyển app PHP/MySQL bất kỳ kèm oracle & E2. |
| **Datasette Lite & Pyodide** | CPython 3 trên Wasm chạy Datasette truy vấn SQLite phía trình duyệt | [Datasette Lite](https://github.com/simonw/datasette-lite) · [Pyodide](https://pyodide.org/) | Phủ **trọn vẹn K3b** (trừ bước chuyển đổi MySQL an toàn và Thẻ độ trung thực). |
| **Ruffle & CheerpJ** | Giả lập Flash SWF (Rust/Wasm) và chạy Java JAR trong trình duyệt | [Ruffle](https://ruffle.rs/compatibility) · [CheerpJ](https://cheerpj.com/docs/overview) | Phủ **trọn vẹn K1** cho Flash (E1 đã chứng minh 27/27 PhET chạy tốt); CheerpJ vướng điều kiện thương mại khi self-host. |
| **WebVM & v86** | Ảo hóa x86 Linux (CheerpX) và giả lập phần cứng x86 trong trình duyệt | [WebVM](https://webvm.io/) · [v86](https://copy.sh/v86/) | Chạy nguyên OS/container phía client nhưng tải image nặng, khởi động lâu, không giải bài toán trích tách nhẹ từng app web+DB. |
| **EaaSI & IA Emularity** | Giả lập OS/phần cứng qua trình duyệt ở quy mô tổ chức/kho lưu | [EaaSI FAQ](https://eaasi-user-handbook.readthedocs-hosted.com/en/v2021-10/resources/faq.html) · [Emularity](https://github.com/internetarchive/emularity-engine) | Giải quyết giả lập đầy đủ ở tầng hạ tầng lớn, nhưng phụ thuộc máy chủ/image nặng (ngoài phạm vi hackathon). |
| **Webrecorder / ReplayWeb.page / Browsertrix** | Thu thập và phát lại web archive (WACZ/WARC) phía client không cần server | [ReplayWeb.page](https://replayweb.page/docs/) · [WACZ](https://specs.webrecorder.net/wacz/1.1.1/) | Phủ **bảo tồn giao diện tĩnh và response đã chụp**, không phục hồi được truy vấn backend mới (`B-C8`). |
| **Archivematica & ReproZip** | Quy trình đóng gói OAIS (BagIt AIP/DIP) và gói môi trường Linux `.rpz` | [Archivematica](https://www.archivematica.org/) · [ReproZip](https://www.reprozip.org/) | Phủ **chuẩn đóng gói tổ chức và tái lập thí nghiệm CLI**, không chạy trực tiếp web app trong trình duyệt không cần cài đặt. |
| **AWS Transform, Copilot Modernization, OpenRewrite, Rector** | Agent và AST refactor nâng cấp mã doanh nghiệp (.NET, Java, COBOL, PHP) | [AWS Transform](https://aws.amazon.com/transform/faq/) · [Copilot](https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/dotnet-overview) · [OpenRewrite](https://docs.openrewrite.org/) · [Rector](https://getrector.com/) | Giải quyết nâng cấp mã để **chạy tiếp trên server/cloud mới**; không hướng tới đóng gói chạy client-side Wasm không server hay xuất gói lưu trữ E2. |

---

## 6. Đề xuất MVP tới hạn nộp (05/12/2026 05:00 VN)

- **Kiến trúc MVP (E1):** Giao diện một luồng gọn: `Intake (Source ZIP + SQL Dump + SPDX) → Cổng kiểm tất định (SPDX + quét shell/mysqli/VIEW) → Router 2 tầng (K3a php-wasm | Fallback K3b Datasette Lite | Unsupported) → AI Patch & Oracle Proposer (có người duyệt) → Trình chạy Oracle & Thẻ độ trung thực → Tải gói E2 BagIt`.
- **Những gì cắt bỏ thẳng tay:** Toàn bộ nhánh **K1 (Ruffle/Flash)**; crawler tự tìm phần thiếu trên mạng; nạp repo tùy ý trực tuyến từ người dùng công khai chưa qua kiểm duyệt (chỉ dùng corpus tuyển chọn + bản local/CLI cho người vận hành); tự trị không cần duyệt oracle.
- **Câu chuyện demo (<3 phút trên YouTube):**
  1. *Nỗi đau (30s):* Trang web nghiên cứu hết tiền tài trợ (Synergy, 2014) đã tắt; công cụ chuyển đổi thường (`mysql2sqlite` + chạy thẳng `php-wasm`) thất bại im lặng (mất 4 VIEW và treo trang).
  2. *Giải pháp & Kiro (60s):* Đưa vào Workbench xây bằng Kiro specs/steering/hooks — cổng tất định phát hiện rủi ro shell/VIEW, AI đề xuất 8 bản vá + oracle; chạy kiểm chứng 9/10 ca ngay trong trình duyệt bằng `php-wasm` (bản subset nhẹ tải nhanh + tùy chọn bản đầy đủ).
  3. *Fallback & Gói E2 (60s):* Chuyển qua một ca quá ngưỡng vá / hoặc tắt lớp PHP để trình diễn **Fallback K3b (Datasette Lite)** vẫn giữ dữ liệu truy vấn được; cuối cùng tải gói **BagIt E2** minh họa Thẻ độ trung thực ghi rõ phần giữ được và phần `lost` (Python 2/MEME).
- **Kế hoạch 8 ngày (27/11 → 04/12/2026):**
  - *Ngày 1 (27/11):* Thiết lập Kiro specs/steering/hooks trong `/.kiro`; tạo bản subset SQLite cho Synergy (≤50 MB) và đo lại 10 oracle + RSS.
  - *Ngày 2 (28/11) — **KILL GATE**:* Thử quy trình K3a trên app PHP/MySQL nhỏ thứ 2 + chạy kiểm chứng AI patcher vs baseline. Nếu app thứ 2 thất bại không rõ đường ra → **chốt lùi về E2 (Showcase K3a+K3b+E2)** ngay cuối Ngày 2.
  - *Ngày 3–4 (29–30/11):* Xây module Intake tất định, AST/regex pre-scanner, AI patch/oracle proposer (hoặc tinh chỉnh bản đóng gói E2 nếu đã lùi).
  - *Ngày 5–6 (01–02/12):* Tích hợp giao diện chạy `php-wasm` + `Datasette Lite` tách origin, xuất Fidelity Card + BagIt E2 (sửa đủ 6 lỗi tài liệu `RESTORE.md` phát hiện ở E2).
  - *Ngày 7 (03/12):* Kiểm thử khôi phục độc lập gói E2 mới xuất từ Synergy/app thứ 2; kiểm tra tuân thủ an ninh và giấy phép.
  - *Ngày 8 (04/12):* Quay video YouTube <3 phút, viết bài giải thích cách dùng Kiro, kiểm tra repo công khai, nộp trước 05/12 05:00 VN.

---

## 7. Phán quyết về giả thuyết sản phẩm

- **Phán quyết:** **NO-GO** cho giả thuyết gốc **Option C** (`K3a | K3b | K1` + Discovery Agent + Missing Artifact Request + Strategy Router).
- **Lý do trực diện:** E1 đã bác bỏ động lực cốt lõi của K1; K1/K3a/K3b là ba động cơ kỹ thuật rời rạc; E3 cho thấy nguồn app công khai đủ điều kiện rất hiếm (2/17); và 8 ngày là quá ngắn để vừa xây 3 engine vừa đảm bảo an ninh thực thi mã lạ.
- **So với Baseline K3a + E2 (Option A):** Baseline A có độ chắc chắn kỹ thuật tuyệt đối (đã đạt 9/10 oracle và 9/9 E2) nhưng yếu về tính tái sử dụng, quá nặng (227 MB/1,72 GB RAM) và thiếu giá trị AI thực chất trong sản phẩm. Chỉ nên vượt lên khỏi A bằng **Option E1 (CONDITIONAL GO)** khi thỏa mãn đồng thời 3 điều kiện kiểm thử: (1) có app PHP/MySQL thứ 2 chạy qua quy trình, (2) chứng minh AI patcher vượt công cụ tất định trên lỗi thực (VIEW/SQL dialect/shell), và (3) giảm được dung lượng demo mặc định xuống ≤50 MB qua subset hoặc nén.

---

## 8. Thí nghiệm nhỏ nhất làm đổi quyết định

| Thí nghiệm | Thời lượng | Kết quả lật quyết định |
|---|---|---|
| **T1 — Kiểm tổng quát hóa K3a trên app PHP thứ 2** | 3–4 giờ | Nếu tìm và chạy được app PHP/MySQL thứ 2 đạt ≥7/10 oracle với ≤15 hunk → giữ **E1**; nếu thất bại → lùi về **E2/A**. |
| **T2 — Tạo và đo Synergy DB subset** | 2 giờ | Nếu subset ≤50 MB vẫn qua các oracle tra cứu mạng/motif và giảm RSS xuống <800 MB → mở khóa trải nghiệm demo trực tuyến; nếu gãy khóa ngoại nặng → giữ full DB kèm cảnh báo tải. |
| **T3 — Đối chứng AI patcher vs `mysql2sqlite` + regex** | 2–3 giờ | Nếu AI không tìm/sửa được lỗi mà rule đơn giản bỏ sót (hoặc tự tạo lỗi mới) → hạ AI xuống chỉ viết chú giải/tài liệu, dùng AST/rule thuần. |
| **T4 — Phản hồi tối thiểu từ người giữ app thật (V3 thu nhỏ)** | 1 giờ gửi (+ chờ) | Nếu có sự đồng ý và góp ý thật từ tác giả Synergy hoặc 1 RSE → tăng mạnh chứng cứ *Potential Impact* cho hồ sơ dự thi. |

---

## 9. Bảng điểm đánh giá A–E theo Rubric

Ghi chú: Trọng số chuẩn gồm Practical value (20%), Technical feasibility (20%), Reusability (15%), Originality & reproducibility (15% = trung bình của Originality 0–5 và Reproducibility 0–5), Hackathon fit (15%, chiếu theo 5 tiêu chí ngang trọng số tại `RES/competition/rules.md` và cách dùng Kiro), MVP scope & cost (10%), Real value of AI (5%). Báo cáo cả tổng có AI (`weighted_total`) và không AI (`weighted_total_excl_ai`, chuẩn hóa 6 tiêu chí còn lại về 100%). Chi tiết lý do từng ô lưu trong `r1-scores.json`.

| Tiêu chí (Trọng số) | A (Baseline) | B (Rule Multi) | C (Giả thuyết) | D (Auto Agent) | E1 (K3a+K3b Workbench) | E2 (Showcase K3a+K3b) |
|---|---:|---:|---:|---:|---:|---:|
| Practical value (20%) | 3 (`B-C1,B-C5`) | 2 (`B-C2,B-C6`) | 3 (`B-C2,B-C4`) | 1 (`B-C6,B-C11`) | **4** (`B-C1,B-C5,B-C14`) | 3 (`B-C1,B-C19`) |
| Technical feasibility (20%) | **5** (`B-C1,B-C3`) | 3 (`B-C6,B-C7`) | 2 (`B-C7,B-C13`) | 1 (`B-C11,B-C13`) | 4 (`B-C1,B-C16,B-C17`) | **5** (`B-C1,B-C3,B-C19`) |
| Reusability (15%) | 2 (`B-C1,B-C3`) | 3 (`B-C6,B-C9`) | 3 (`B-C4,B-C8`) | 2 (`B-C11,B-C17`) | **4** (`B-C14,B-C17`) | 2 (`B-C3,B-C19`) |
| Originality / Reproducibility (15%) | 3 / 5 → **4,0** | 2 / 4 → **3,0** | 3 / 2 → **2,5** | 3 / 1 → **2,0** | 4 / 4 → **4,0** | 3 / 5 → **4,0** |
| Hackathon fit (15%) | 3 (`B-C1,B-C15`) | 2 (`B-C7,B-C15`) | 3 (`B-C15,B-C16`) | 1 (`B-C11,B-C15`) | **4** (`B-C10,B-C15,B-C16`) | **4** (`B-C15,B-C19`) |
| MVP scope & cost (10%) | **5** (`B-C1,B-C3`) | 3 (`B-C7,B-C16`) | 1 (`B-C13,B-C16`) | 1 (`B-C11,B-C16`) | 4 (`B-C16,B-C20`) | **5** (`B-C16,B-C19`) |
| Real value of AI (5%) | 0 (`B-C1`) | 0 (`B-C9`) | 3 (`B-C9,B-C10`) | 2 (`B-C11`) | **4** (`B-C6,B-C10`) | 1 (`B-C19`) |
| **`weighted_total` (/ 5,00)** | **3,45** | **2,50** | **2,525** | **1,35** | **4,00** | **3,65** |
| **`weighted_total_excl_ai` (/ 5,00)** | **3,63** | **2,63** | **2,50** | **1,32** | **4,00** | **3,79** |

**Nhận xét số liệu:** Khi loại bỏ yếu tố AI (`weighted_total_excl_ai`), phương án giả thuyết **C** tụt xuống dưới cả phương án không AI **B** (2,50 so với 2,63) và thua xa Baseline **A** (3,63). **E1** dẫn đầu ở cả hai thang đo (4,00 / 4,00) nhờ cắt bỏ sự phức tạp vô ích của K1 và giữ lõi AI đúng điểm tạo giá trị đo được.
