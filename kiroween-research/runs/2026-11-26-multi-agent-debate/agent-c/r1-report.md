# Round 1 — Agent C: Phân tích độc lập pipeline hồi sinh đa chiến lược

Ngày 26/11/2026. Nhãn: **ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ**. Claim ID `C-Cn` chi tiết trong `r1-claims.json`; nguồn trong `r1-sources.md`.

## 0. Kết luận ngắn

- **Giả thuyết nguyên dạng (C: pipeline AI đa chiến lược K3a|K3b|K1 + router): NO-GO.** K1 không chia sẻ giai đoạn hồi sinh nào với K3 (C-C2) và đã mất giá trị "cứu chức năng" (C-C3). Router không có ground truth để kiểm (C-C12). Phần AI đáng giá nhất (vá mã) có thể bị lớp tương thích tất định thay thế (C-C4, C-C5).
- **Đề xuất: E1 — "Thang độ trung thực" cho đúng một lớp stack (PHP + MySQL dump), lõi tất định, AI tùy chọn có cổng oracle. CONDITIONAL GO**, so với baseline A (K3a + E2), với 3 điều kiện dạng phép thử (§7).
- Phát hiện mới trong vòng này, thay đổi cách nhìn bài toán:
  1. **Wayback có ≥ 500 trang `gene/details` của Synergy do runtime gốc trả về** (2018–11/2020, trước ngày dump 14/12/2020) (C-C7, ĐÃ XÁC MINH qua CDX). Đây là oracle khác biệt với **hệ gốc**, thứ E5 thiếu (C-C8).
  2. **WordPress "MySQL on SQLite"** (GPL-2.0, PHP 7.2+) đã giả lập `SQL_CALC_FOUND_ROWS`/`FOUND_ROWS()` và dịch `REGEXP` (C-C4, ĐÃ XÁC MINH trong mã nguồn). 6/8 hunk của E5 nằm đúng ở đây.
  3. **DB SQLite 211 MB vượt giới hạn 100 MiB/tệp của GitHub** (C-C14), trong khi rules bắt buộc repo công khai có toàn bộ tài sản.

## 1. Vấn đề thật và người dùng

| Vai trò | Ai | Bằng chứng | Còn chưa biết |
|---|---|---|---|
| **Người vận hành hồi sinh** (người dùng chính của pipeline) | Lab DH/RSE, thư viện đại học, PI giữ dự án hết grant | KDL ~100 dự án kế thừa, SLA ~£2.000/năm/dự án (B-C48, A-C8 từ corpus, **không kiểm lại** trong vòng này) | Có ai dùng/trả tiền cho công cụ ngoài (H0 vẫn đứng) |
| Người dùng app được hồi sinh | Nhà nghiên cứu cần tra cứu lại (vd. sinh học *Synechocystis*) | **Không có.** Dữ liệu Synergy vẫn tải được trên Zenodo; giá trị gia tăng là giao diện/truy vấn đã liên kết, chưa ai xác nhận cần (C-C19) | Bất kỳ tín hiệu hành vi nào |

**Ràng buộc cung (C-C1, ĐÃ XÁC MINH):** E3 tìm trong 5 nguồn, chỉ **2/17** ứng viên có đủ source + dump + giấy phép + không phụ thuộc dịch vụ ngoài. Phần lớn app DH thiếu dump khớp schema hoặc phụ thuộc Solr/Elasticsearch/IIIF. **SUY LUẬN:** nút thắt của "pipeline tổng quát" không phải kỹ thuật chuyển đổi mà là **đầu vào đủ điều kiện hiếm**. Một pipeline nhiều nhánh tối ưu cho chỗ không phải nút thắt.

## 2. Các phương án A–E

| | Mô tả | Ưu | Nhược | Khả thi đến 05/12 |
|---|---|---|---|---|
| **A** Baseline | K3a + E2 cho Synergy | Đã chạy 9/10 (E5); gói phục hồi đã kiểm độc lập (E2); demo thật | n = 1, quy trình thủ công; neo theme "dịch vụ chết" vừa phải; 227 MB | Cao |
| **B** Pipeline tất định | Router luật + K3a/K3b/K1 | Lặp lại được; không rủi ro LLM | Thực chất là 3 công cụ sau một menu (C-C2); K1 không thêm giá trị (C-C3); demo 3 nhánh trong < 3 phút loãng | Trung bình |
| **C** Giả thuyết | B + AI ở router, discovery, vá, fidelity card | Câu chuyện AI hấp dẫn | Router không kiểm được (C-C12); AI-oracle đã sai 1/10 ở E5 (C-C9); thêm bất định, giảm tái lập | Thấp–trung bình |
| **D** Agent tự trị | Agent tự tìm, chọn, hồi sinh | Phô diễn mạnh | Discovery gãy ở tầng quyền/xã hội (C-C13); phải tải + chạy mã lạ; tiền lệ vi phạm `eval()` ở E4 (C-C18) | Rất thấp |
| **E1** Thang độ trung thực, 1 lớp stack | Intake tất định → chuyển DB có kiểm view → runtime php-wasm + lớp tương thích → oracle khác biệt với Wayback → tụt bậc K3b nếu cần → Fidelity Card → gói E2 | Giữ lõi đã chứng minh của A; thêm tái sử dụng **có thể đo**; oracle với hệ gốc | Cần app thứ hai để chứng minh tái sử dụng; lớp tương thích chưa thử (C-C5) | Trung bình–cao, có kill rule |
| **E2** Playbook Kiro-native | Không AI trong sản phẩm; spec/steering/hooks của Kiro là quy trình hồi sinh, Kiro agent vá mã khi build | Điểm "Kiro usage" rõ | Sản phẩm giống bộ công cụ dev hơn app; vá mã không tái lập | Cao |

## 3. Câu hỏi trọng tâm

**Người dùng phải cung cấp gì?** Source (hash), dump DB, giấy phép code + data (SPDX), và **nguồn oracle**: URL lưu trữ (Wayback/WARC) hoặc cặp request–kỳ vọng. Gợi ý runtime là tùy chọn (phát hiện được). **SUY LUẬN**: không thể bỏ chủ sở hữu; mọi lời hứa "giữ chức năng" cần owner-assisted (architecture-tradeoffs §1).

**Agent có tự tìm/xin phần thiếu được không?** Tìm được phần *công khai*: bản phát hành Zenodo, CDX Wayback (vòng này tôi tìm được ≥ 500 capture trong 2 truy vấn). **Gãy ở:** dump không công bố (15/17 ứng viên E3 trượt chủ yếu vì vậy), giấy phép mâu thuẫn (PhET, NTS), và mọi yêu cầu gửi ra ngoài cần người duyệt (C-C13). "Missing Artifact Request" nên là **mẫu thư/checklist sinh tất định**, không phải agent gửi thư.

**Ngoài Synergy?** Hỗ trợ được (SUY LUẬN): PHP 5.2/7.4+ + MySQL dump, đọc là chính, một người dùng, không shell, không dịch vụ ngoài, DB vài trăm MB trở xuống. **Không:** Python 2 (Pyodide chỉ có 3.14, E4), app cần Solr/ES/IIIF, extension C, trạng thái ghi nhiều người, xác thực, app gọi shell cho tính năng lõi. Python 3/Pyramid chạy được ở mức runtime (E4) nhưng cần nâng pin phụ thuộc: CHƯA RÕ cho app thật.

**Giai đoạn nào cần AI?** Xem bảng §4.4. Tóm tắt: router, quét shell (C-C23), chuyển DB, đo, Fidelity Card đều tất định. AI chỉ có lý do ở **đề xuất bản vá cho phần lớp tương thích không phủ**, và chỉ khi có oracle chặn (C-C10, C-C17).

**Kiểm hành vi khi runtime gốc đã chết?** Ba tầng oracle, ghi rõ loại trong Fidelity Card:
1. *SQL-derived* (E5): chỉ chứng minh app đọc DB đã chuyển đúng (C-C8).
2. *Archival differential* (mới): so trường trích từ trang Wayback do runtime gốc phục vụ với trang hồi sinh, cùng gene ID (C-C7). Giới hạn: dữ liệu capture 2019 có thể khác dump 12/2020; HTML Wayback bị rewrite; chuỗi version động. Cần đăng ký trước luật trích trường.
3. *Live differential* (hiệu chuẩn): chạy cùng công thức trên một app **còn sống** (Kant TSI, C-C24) để đo tỷ lệ sai khác của chính phương pháp.

**Runtime, sandbox, an ninh, giấy phép:** php-wasm 7.4 (GPL-2.0-or-later), mạng tắt, origin riêng không cookie. Spawn handler trả lỗi ngay thay vì treo (C-C6). Mọi nội dung lưu trữ coi là dữ liệu; AI không đọc nó như chỉ dẫn. **Giấy phép:** lõi CodeIgniter 3.0-dev là AFL/OSL-3.0, php-wasm và MySQL-on-SQLite là GPL-2.0. Tương thích khi phân phối chung: **CHƯA RÕ** (C-C15); phải ghi vào Fidelity Card và hỏi trước khi phát hành gói.

**Giá trị thêm có đáng độ phức tạp?** Với C: không, trên bằng chứng hiện có. Với E1: đáng nếu app thứ hai đi qua cùng công thức trong ≤ 1 ngày (phép thử X3).

**MVP khả thi?** E1 khả thi với kill rule ngày 2; C và D không (§6).

## 4. Mười vấn đề pipeline

**4.1 Một pipeline hay ba công cụ sau menu?** K3a và K3b dùng chung đầu vào (source + dump) và chung giai đoạn chuyển DB; K3b là **bậc tụt** khi K3a trượt. K1 nhận SWF nhị phân, chạy Ruffle, không chuyển DB, không vá; chung với K3 chỉ ở **hợp đồng đầu ra** (card + gói) (C-C2). Kết luận: K3a→K3b là một pipeline thật; K1 là menu. Bỏ K1 khỏi MVP.

**4.2 Hợp đồng vào/ra (đề xuất):**

| Đầu vào (`intake.json`) | Bắt buộc? |
|---|---|
| `source`: URL/DOI + sha256 | có |
| `data_dump`: URL/DOI + sha256 + engine/version (đọc từ header dump) | có (không có → chỉ bậc T3) |
| `licences`: code, data (SPDX) + bằng chứng (URL) | có |
| `oracle_sources`: danh sách URL Wayback/WARC hoặc cặp request–kỳ vọng | có ≥ 1 |
| `declared_scope`: tính năng kỳ vọng mất | tùy chọn |
| `runtime_hint`, `entry_point` | tùy chọn (phát hiện được) |

| Fidelity Card (đầu ra; **(T)** = tính tất định, **(R)** = người/AI duyệt, tách lớp) |
|---|
| `tier`: T0 mã gốc không vá / T1 mã gốc + vá / T2 chỉ dữ liệu (K3b) / T3 chỉ capture / T4 không hỗ trợ + mã lý do (T) |
| `runtime_original` (vd. PHP 5 + MariaDB 10.3.25) vs `runtime_resurrected` (php-wasm 7.4.33 + SQLite 3.51, có hash gói) (T) |
| `shims`: lớp tương thích + phiên bản + giấy phép (T) |
| `patches`: số hunk ngoài config, danh sách diff, mỗi diff là một tổn thất (T) + lý do (R) |
| `conversion`: số dòng từng bảng so với dump, đối tượng bị bỏ/tạo lại (vd. 4 VIEW) (T) |
| `features_lost`: route + nguyên nhân (shell, Python 2, dịch vụ ngoài) từ quét tĩnh (T) |
| `oracle`: loại (SQL-derived / archival / live), pass n/m, số lần chạy, lỗi spec oracle đã biết (T) |
| `performance`: byte tải, cold start, peak RAM (T) |
| `restore_test`: có/không, độc lập?, ai, ngày (T) |
| `licence_compat`: kết quả + câu hỏi mở (R) |
| `annotations`: chú giải AI/người, có trích nguồn và người duyệt (R) |

**4.3 Người dùng cung cấp / agent phát hiện:** xem §3. Agent phát hiện được: ngôn ngữ, framework, driver DB, lệnh shell, đối tượng SQL đặc thù, capture Wayback, kích thước. Không phát hiện được: quyền, dump chưa công bố, ý nghĩa nghiệp vụ của kỳ vọng.

**4.4 Router: AI, luật hay lai?** **Luật** (C-C11). Tín hiệu đều rời rạc và đọc được: magic byte SWF (`FWS/CWS/ZWS`), marker framework (`system/core/CodeIgniter.php`), header dump (`-- MariaDB dump`), danh sách lệnh shell, SPDX giấy phép. Tiền lệ: repo2docker chọn buildpack theo thứ tự cố định của tệp cấu hình. AI không có gì để thêm khi tín hiệu rõ, và làm giảm tái lập.

**4.5 Kiểm router chọn đúng?** Với n = 1 mỗi chiến lược, không có phép đo thống kê (C-C12). Tập kiểm rẻ nhất đã có sẵn: **17 ứng viên E3 có nhãn lý do loại** (`w2/results.csv`). Router luật phải tái tạo quyết định đủ/không đủ điều kiện và mã lý do (X4, ~1 giờ). Đúng chiến lược hồi sinh thì chỉ kiểm được bằng cách chạy thật.

**4.6 Fallback/thất bại:** thang T0→T4, mỗi bậc có time box. T1 trượt oracle dưới ngưỡng → T2 (Datasette Lite trên DB đã chuyển; lưu ý E4: sẵn sàng 22–25 s, giới hạn truy vấn 1 s mặc định, chưa thử ở 211 MB, C-C25) → T3 liên kết capture Wayback → T4 với mã lý do (`NO_DUMP`, `EXT_SERVICE`, `PY2`, `LICENCE_NC_ND`…). Không bao giờ âm thầm hạ bậc: card ghi bậc đạt được.

**4.7 Kỹ thuật, an ninh, giấy phép, chi phí:** 227 MB tải, 1,7 GB RSS (C-C20); 211 MB > 100 MiB/tệp GitHub (C-C14) → cần VACUUM/bỏ index (chưa thử), tập con có ghi rõ, hoặc host ngoài + hash. Thực thi mã lịch sử chỉ trong trình duyệt, mạng tắt. Giấy phép: C-C15. Chi phí LLM của C/D: chưa đo; với E1 gần 0 khi lớp tương thích phủ hết.

**4.8 Đổi mới thật so với công cụ hiện có (§5):** không ai trong danh sách tôi tìm được làm **cả ba**: chạy *mã gốc* của app nghiên cứu *đã chết* phía client, **kiểm khác biệt với capture lưu trữ của chính runtime gốc**, và ghi tổn thất vào card tính tất định kèm gói phục hồi đã kiểm độc lập (C-C16, GIẢ THUYẾT do tìm kiếm giới hạn). Từng mảnh riêng đều đã có.

**4.9 MVP khả thi?** E1: có, nếu bỏ K1, router AI, discovery tự động. C: chỉ ở dạng giả (AI trang trí). D: không.

**4.10 Kiến trúc tốt hơn?** E1: đảo trọng tâm từ "chọn chiến lược" sang "**tối đa hóa độ trung thực rồi chứng minh nó**". Thay vá mã bằng AI bằng **shim tầng runtime** (MySQL-on-SQLite, spawn handler), để mã gốc giữ nguyên càng nhiều càng tốt (T0 > T1). Nếu X1 thành công, Synergy có thể từ 8 hunk xuống 0–1, đổi hẳn câu chuyện độ trung thực.

## 5. Giải pháp tương tự

| Công cụ | Làm gì | Có phủ phương án? |
|---|---|---|
| [WordPress Playground / php-wasm](https://developer.wordpress.org/playground/developers/architecture/wasm-php-overview/) | PHP trong trình duyệt; spawn handler | Runtime của K3a; không có intake/oracle/card; tập trung WordPress |
| [MySQL on SQLite](https://github.com/WordPress/sqlite-database-integration) | Lớp giả lập MySQL trên SQLite, API PDO | Thay phần lớn vá SQL; GPL-2.0; chưa hỗ trợ prepared statement; view: CHƯA RÕ |
| [Datasette Lite](https://github.com/simonw/datasette-lite) | SQLite trong trình duyệt | = K3b |
| Ruffle, Flashpoint | Phát lại Flash | = K1 (E1 bác bỏ giá trị cứu) |
| [EaaSI](https://web.library.yale.edu/node/166827) | Giả lập cả hệ điều hành, dịch vụ | Mức trung thực cao hơn nhưng server-side, nặng; không phải client-side cho app web |
| [ReproZip/ReproServer](https://arxiv.org/abs/1808.01406) | Trace + đóng gói môi trường đang chạy, phát lại trên cloud | Cần **hệ gốc còn chạy** để trace; không áp dụng cho app đã chết |
| [repo2docker](https://repo2docker.readthedocs.io/en/latest/architecture/) | Chọn buildpack theo tệp cấu hình | Tiền lệ router tất định; server-side container |
| [Rector](https://getrector.com) | Nâng cấp PHP bằng luật AST | Thay một phần vá AI cho lỗi tương thích PHP 5→7 |
| [Google LLM migrations](https://arxiv.org/abs/2501.06972) | Di chuyển mã bằng LLM có người duyệt | Chứng minh AI vá mã được khi có kiểm thử; codebase sống, không phải app chết |
| AWS Transform (corpus) | Hiện đại hóa mainframe có AI | Khác miền; trả phí, doanh nghiệp |

## 6. MVP đề xuất (E1)

- **Kiến trúc:** `intake.json` → Intake checker (T) → DB converter + kiểm số dòng/view (T) → Runner php-wasm + shim (T) → Oracle runner: SQL-derived + archival differential (T) → Ladder (T) → Fidelity Card generator + viewer (T, lớp chú giải R) → BagIt + restore test bởi agent khác họ.
- **AI:** không nằm trong luồng chạy. Kiro agent là công cụ build và (tùy chọn) đề xuất vá khi oracle trượt; mọi vá lưu thành diff và tính vào card. Nếu X1 thành công, nói thẳng trong bài viết rằng AI không cần cho Synergy.
- **Demo (< 3 phút):** trang Synergy chết (timeout) → capture Wayback 2019 → cùng URL chạy lại trong trình duyệt → bảng khác biệt trường-theo-trường với capture → Fidelity Card (bậc, shim, tính năng mất) → tải gói, người khác phục hồi.
- **Cắt:** K1, router AI, discovery tự động, gửi thư tự động, Python 2/MEME, upload, multi-user.

| Ngày | Việc | Kill / quyết định |
|---|---|---|
| 27/11 | X1 (shim) + X2 (Wayback 30 trang) + X5 (kích thước DB) | X2 lệch > 10% không giải thích được → hạ lời hứa độ trung thực |
| 28/11 | X3: app thứ hai (Kant TSI) qua cùng công thức, time box 1 ngày | Trượt → về A+ (Synergy, card, ladder), bỏ lời "tái sử dụng" |
| 29/11 | Spec Kiro; intake checker, converter, runner, oracle runner | |
| 30/11 | Card generator + viewer; bậc T2 | |
| 01/12 | Gói E2 + restore test độc lập; xin Kiro credits trước 02/12 03:00 | |
| 02/12 | UI/Design, hosting tài sản lớn (LFS/ngoài + hash) | |
| 03/12 | Video, bài viết, bằng chứng specs/steering/hooks | |
| 04/12 | Đệm, nộp trước 05/12 05:00 | |

## 7. Phán quyết

**CONDITIONAL GO cho E1; NO-GO cho giả thuyết C nguyên dạng; D: NO-GO.** So với A, E1 chỉ hơn khi:
1. **X3:** app PHP + MySQL thứ hai đạt ≥ 7/10 oracle với ≤ 15 hunk trong ≤ 1 ngày. Trượt → làm A, không gọi là pipeline.
2. **X2:** ≥ 90% trường đã đăng ký trùng giữa trang hồi sinh và capture Wayback trên ≥ 30 gene chọn bằng luật. Trượt → card phải ghi "chưa chứng minh trung thực với hệ gốc".
3. **X5:** gói demo tải được từ repo/host công khai trong giới hạn GitHub hoặc có phương án host + hash.

Nếu cả ba trượt, A là lựa chọn đúng: ít hơn, đã chạy.

## 8. Phép thử nhỏ nhất

| # | Phép thử | Giờ | Kết quả đảo kết luận nào |
|---|---|---|---|
| X1 | Synergy trên php-wasm + MySQL-on-SQLite (driver PDO của CI), mã app không vá SQL | 2–3 | 0 hunk SQL → giá trị AI vá mã ≈ 0 cho ca này, đẩy E1 lên T0/T1 sạch hơn; trượt (prepared statement, view, CI 3.0-dev) → giữ vá, AI có vai trò |
| X2 | Oracle khác biệt Wayback, ≥ 30 gene | 2–3 | Xác nhận/bác độ trung thực với hệ gốc |
| X3 | App thứ hai (Kant TSI, còn sống → có live differential) | 4–8 | Tái sử dụng: E1 vs A |
| X4 | Router luật trên 17 ứng viên E3 | 1 | ≥ 16/17 → router không cần AI |
| X5 | VACUUM/bỏ index/tập con DB | 1 | Khả thi hosting và thiết bị giám khảo |
| X6 | Agent khác họ, chỉ có oracle trượt, đề xuất vá Synergy chưa shim; so số hunk/thời gian với E5 | 2 | Đo giá trị AI thật thay vì ý kiến |

## 9. Giả định chưa kiểm (dạng bác bỏ được)

| Giả định | Phép thử rẻ nhất bác bỏ nó |
|---|---|
| H1 Công thức Synergy tổng quát cho app PHP + MySQL khác | X3 trượt |
| H2 Capture Wayback so được với output hồi sinh | X2: trường trích không ổn định hoặc dữ liệu 2019 ≠ dump 2020 trên > 10% |
| H3 Shim thay được vá SQL | X1: lỗi prepared statement/view |
| H4 Router luật đủ | X4 < 16/17 |
| H5 Có người vận hành muốn dùng | Thư hỏi KDL/tác giả Synergy (cần người dùng duyệt; không chạy trước hạn) |
| H6 Giấy phép OSL-3.0 + GPL phân phối chung được | Đọc FSF/OSI về OSL-3.0 và hỏi; hoặc tránh bằng cách không gộp shim GPL |
| H7 Giám khảo chấp nhận demo 100–227 MB | X5 + thử tải trên mạng thật |

## 10. Điểm (chi tiết trong `r1-scores.json`; thang 0–5)

| | Giá trị | Khả thi | Tái dùng | Ori/Rep | Hackathon | MVP | AI | **Tổng** | **Không AI** |
|---|---|---|---|---|---|---|---|---|---|
| A | 3 | 5 | 1 | 3/4 → 3,5 | 3 | 5 | 0 | **3,23** | **3,39** |
| B | 3 | 3 | 3 | 2/4 → 3,0 | 3 | 3 | 0 | 2,85 | 3,00 |
| C | 3 | 2 | 3 | 3/2 → 2,5 | 3 | 2 | 2 | 2,58 | 2,61 |
| D | 2 | 1 | 3 | 3/1 → 2,0 | 2 | 1 | 2 | 1,85 | 1,84 |
| **E1** | 3 | 4 | 3 | 4/4 → 4,0 | 4 | 4 | 1 | **3,50** | **3,63** |
| E2 | 3 | 4 | 3 | 3/3 → 3,0 | 3 | 4 | 0 | 3,15 | 3,32 |

Điểm là dự đoán có điều kiện của một agent, không phải điểm giám khảo. Khoảng cách E1–A (0,27) nhỏ, và phụ thuộc X2/X3.

## 11. Thất bại và giới hạn của vòng này

- Truy vấn CDX thứ hai trả "Internet Archive: Temporarily Offline". Truy vấn thứ ba thành công nhưng chạm `limit=500`, nên số trang thực ≥ 500, **chưa đếm hết**. Tôi **chưa mở nội dung** capture nào, nên tính so sánh được là CHƯA RÕ.
- Chưa đọc kỹ `validation/living-legacy-lab…`, `behavioral-capability…`, `research-log.md`; chỉ lướt sổ ý tưởng hành vi.
- Không gặp nội dung tải về nào chứa chỉ dẫn nhắm vào agent.
