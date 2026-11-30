# Stage 2 — Agent C cross-domain review

## Metadata

| Mục | Giá trị |
|---|---|
| Run / stage | `2026-11-26-mission-heritage-resurrection`, Stage 2 (Cross-Domain Review), miền C (Technical Research & Architecture) |
| Người viết | **Phiên Claude mới thay Agent C gốc** (Agent C gốc là Codex worker `gpt-6.1-sol`/high, hết quota). Model tự báo: `claude-sonnet-5-5`; effort không quan sát được từ trong phiên. Tôi **không** viết báo cáo Stage 1 của C; tôi rà soát và kế thừa lập trường của nó |
| Bắt đầu / kết thúc UTC | `2026-11-26T03:06:05Z` / `2026-11-26T03:12:00Z` (theo `date -u` trong phiên) |
| Đã đọc | `AGENTS.md`; `mission-instructions.md`; `brief-stage1.md`; `brief-stage2.md`; toàn bộ `agent-c/technical-architecture.md` + `summary.json`; toàn bộ `agent-a/heritage-and-experience.md` §Metadata–§Unresolved + `summary.json`; `agent-b/business-and-sustainability.md` §Metadata–§Unresolved + `summary.json`. Bảng References/sổ claim của A, B chỉ tra khi cần. **Không** đọc `cross-review/a-review.*`, `b-review.*` |
| Nguồn mới | **6 nguồn mở trực tiếp** (N01–N06) + **1 phép kiểm tái lập được** (N07: header HTTP của một file WACZ trên archive.org) + mở lại R34 của C. **0 snippet-only** |
| Thất bại | `https://www.softwareheritage.org/` lại lỗi TLS (`unable to get local issuer certificate`), không bypass TLS, C-C46 giữ UNKNOWN. Hai URL đoán của ReplayWeb.page (`/docs/embedding/cors/`, `/docs/user-guide/loading/supported-locations/`) trả 404; đã dùng URL đúng `/docs/user-guide/locations/`. `wordpress.github.io/wordpress-playground/` chỉ là redirect; đã mở trang đích. Không đo hiệu năng, bộ nhớ, tương thích hay chi phí thật |
| Không thực hiện | Không capture, crawl, emulator, chạy phần mềm lịch sử, cài gói, commit, nhắn agent khác; không sửa file Stage 1. Phép kiểm N07 chỉ là một request `Range: bytes=0-99` để đọc header, không phải capture |
| Quy ước claim | Claim mới của Stage 2 dùng tiền tố `C-S2-C<n>` để không trùng `C-C1…C-C52` của Stage 1. Nhãn theo `brief-stage1.md` §3 |

---

## 1. Answers to questions addressed to me

A đánh số câu hỏi gửi C là 6–10 (C1–C5); B đánh số 1–4. Tôi giữ nguyên số gốc.

### A-Q6 (C1) — Chạy song song hai khung replay (WACZ/Ruffle) hoàn toàn phía client có khả thi không? Bộ nhớ, xung đột Service Worker, XSS?

**Trả lời: khả thi có điều kiện cho hai khung *đều là capture*; không nên coi khung "hiện tại" là trang live.**

- **C-S2-C1 — VERIFIED (phạm vi: tài liệu dự án công bố).** Tài liệu embedding của ReplayWeb.page (R34, mở lại) nêu: thuộc tính `hideOffscreen` "useful if multiple embeds per-page"; `replayBase` để dùng chung một `sw.js` cho nhiều embed; `useRuffle` để kèm Ruffle phát Flash; `sandbox` để tăng cách ly ("prevents PDFs from loading… links opening in new windows"); và chế độ `embed="replay-with-info"` hiện "archival receipt with provenance and verification information". Như vậy **nhiều embed trên một trang** và **Flash trong replay** đã là tính năng có sẵn, không cần xây. Chưa chạy thử (P, không R).
- **Service Worker:** nhiều embed dùng chung một SW theo `replayBase`; đây là cách tài liệu khuyên, không phải xung đột. Rủi ro còn lại là **origin**: replay phải ở origin tách khỏi origin có phiên đăng nhập của catalogue (C-C34, C-C37). Thuộc tính `sandbox` là lựa chọn, nhưng có giá về fidelity (PDF, link).
- **Bộ nhớ: CHƯA RÕ.** Không có số đo. Hai collection tải on-demand bằng Range thì nhẹ hơn tải toàn bộ (`loading="eager"` tải hết file). Hai SWF chạy Ruffle đồng thời có thể nặng trên máy yếu. Cần đo (C-C41).
- **Đồng bộ thao tác giữa hai khung: CHƯA RÕ, nghiêng về khó.** Mỗi khung là iframe khác origin; trang cha không điều khiển DOM bên trong được. Đồng bộ ở mức "chọn trang/mốc thời gian" thì dễ; đồng bộ "cùng một cú click" giữa hai thời kỳ thì không có bằng chứng component hỗ trợ (không thấy API postMessage cho việc này trong R34).
- **Khung "phiên bản hiện tại" là trang live:** **C-S2-C6 — VERIFIED (phạm vi MDN).** `X-Frame-Options: DENY/SAMEORIGIN` và CSP `frame-ancestors` chặn nhúng trang vào iframe của site khác [N06]. **C-S2-C6a — INFERENCE.** Nhiều site hiện đại gửi các header này, nên khung live có thể trắng; trang live còn thay đổi theo thời gian, nên so sánh không tái lập được. Đề xuất: "hiện tại" cũng là **capture có ngày** (do nhóm hoặc chủ sở hữu tạo, nội dung có quyền), hoặc ảnh chụp + link mở tab mới, gắn nhãn "hiện tại tính đến ngày X".

### A-Q7 (C2) — Tỷ lệ tương thích thực tế của Ruffle/CheerpJ; phần nào bắt buộc giả lập nặng?

**Phần định lượng: không trả lời được.** C-C12 chỉ xác minh *tuyên bố tiến độ API* của Ruffle; tỷ lệ API đã implement không phải tỷ lệ artifact chạy đúng. C-C42 (UNKNOWN) vẫn mở. Không có nguồn nào trong cả ba báo cáo đo tỷ lệ này trên tập công cụ học thuật. Cách khép: phép thử C-C44 #2 / B-V2 (20 artifact, engine sẵn có trước, falsifier ≥80%).

**Phần định tính (INFERENCE, từ C-C12, C-C13, C-C14, C-C15 và R20/R25 của A):**
- SWF: thử Ruffle trước; có thể nhúng trong ReplayWeb.page (`useRuffle`, C-S2-C1). Phần còn hỏng thường rơi vào API AVM2 chưa đủ, phụ thuộc mạng/server, hoặc sitelock (A-C10 về Flashpoint).
- Java applet/JAR: CheerpJ có triển khai thực (PhET), nhưng **licence self-host/redistribution** hạn chế gói độc lập (C-C14). Applet cần native library thì ngoài phạm vi.
- Shockwave/Director, phần mềm desktop Windows/Mac cũ, đĩa mềm: cần emulator toàn hệ (EaaSI, hoặc Emularity/DOSBox mà A dẫn ở R20). Chi phí nhân lực cấu hình cao: 2 ngày cho một đĩa mềm (A-C11).
- Ứng dụng có backend: xem B-Q3 bên dưới.

### A-Q8 (C3) — Cơ chế tự động tạo "Provenance & Fidelity Card"?

**Trả lời: phần lớn trường có thể tính tất định từ gói; phần "chức năng giữ được" thì không tự động được.**

| Trường của thẻ | Nguồn tất định | Mức tự động |
|---|---|---|
| Hash, ngày tạo gói, phần mềm tạo, tiêu đề | `datapackage.json` của WACZ (R01) | Tự động |
| URL trang và thời điểm capture từng trang | `pages.jsonl` (R01) | Tự động |
| Độ trải thời gian giữa các resource, mã 4xx/5xx, revisit | CDX/index + header WARC (R11) | Tự động; cho biết "trang này ghép từ resource chụp cách nhau N ngày" |
| Resource bị thiếu khi xem | Không suy ra được từ gói, vì thứ không có thì không nằm trong index. Cần **replay theo kịch bản** và ghi các lần archive miss, hoặc QA của Browsertrix cho crawl làm trong Browsertrix (C-C6) | Bán tự động; phụ thuộc kịch bản |
| Engine và phiên bản (Ruffle, viewer) | Phiên bản đã pin trong `replayBase` (R34) | Tự động |
| Tác giả gói | WACZ Signing (bản nháp) [N02] | Tùy chọn; chỉ chứng minh **ai đóng gói**, không chứng minh server đã trả nội dung đó |
| Danh sách chức năng giữ được / mất | Oracle do người viết, chạy lại được (C-C33, C-C51) | Không tự động; AI chỉ đề xuất, người duyệt (C-C40) |

**C-S2-C7 — VERIFIED (phạm vi: bản nháp spec tự nêu).** Spec WACZ Signing and Verification (working draft 0.1.0) có mục tiêu chứng minh tác giả gói bằng mật mã. Chính spec nói rằng chứng minh "web server served a particular URL at a particular point in time" là **không làm được** với chuẩn web hiện có, vì TLS không cung cấp non-repudiation [N02]. Hệ quả cho A: huy hiệu "Authentic Capture" chỉ có thể nói "gói này của bên X, chưa bị sửa từ lúc ký"; không nói được "đây đúng là thứ site đã phục vụ".

**Baseline có sẵn:** `replay-with-info` của ReplayWeb.page đã hiện "receipt" về provenance và verification (C-S2-C1). Thẻ của A nên **mở rộng** receipt này bằng các trường ở bảng trên, thay vì làm mới từ đầu.

### A-Q9 (C4) — Kích thước và chi phí lưu lạnh/phục hồi của gói tự chứa so với hosting gốc (£2.000/năm SLA KDL, ~£600/năm máy chủ tĩnh)?

- **Kích thước thực: CHƯA RÕ** (C-C41). Stage 1 chỉ dùng allowance giả định: 1 GB/artifact (C-X1), 2 GB (C-X2), 5 GB (C-X3).
- **Theo kịch bản C-X1 (INFERENCE, ước tính, số học đã kiểm lại):** hạ tầng ≈ **0,084 USD/tháng/artifact** (8,37 USD/100 artifact), tức khoảng 1 USD/năm. Nếu tính nhân công giả định 25 USD/giờ thì ≈ **2,33 USD/tháng/artifact**, khoảng 28 USD/năm. Lưu lạnh Deep Archive cho 112 GB khoảng 0,111 USD/tháng (giá quảng bá); giá restore theo vùng **chưa chốt** (C-C47).
- **Không so được ngang hàng.** £2.000/năm của KDL là SLA giữ **ứng dụng sống có vá bảo mật**. £600/năm là **2 máy chủ tĩnh dùng chung cho nhiều dự án** (A-C8). Gói WACZ giữ *capture*, không giữ backend. So với máy chủ tĩnh dùng chung thì phần tiết kiệm tiền mặt nhỏ. Lợi ích chính là **bỏ được việc vá một server sống**. Đây là lý do tôi sửa cách trình bày C-C45 ở §5.

### A-Q10 (C5) — Federated discovery: làm sao giữ URL bền vững và embargo khi node cộng đồng ngoại tuyến hay đổi chủ?

**INFERENCE (mở rộng từ C-C8, C-C21, C-C37):**
- **URL bền vững** = một resolver do catalogue giữ, trỏ tới **nhiều** location và kiểm bằng hash của gói (digest trong `datapackage.json`). Khi node chính tắt, resolver chuyển sang mirror. **Nếu không có mirror thì không có persistence**; CID/hash chỉ định danh nội dung, không giữ bytes (C-C8). Vì vậy BYOS một bản (B-M5 thuần) không đáp ứng yêu cầu này. B cũng tự nêu điều đó.
- **Embargo và "chỉ thành viên"** phải được thực thi **ở nơi giữ bytes** (URL ký có hạn, xác thực ở custodian) hoặc bằng cách **không phát hành** bytes. Catalogue không thực thi được quyền truy cập của node khác. Khi bytes đã tới trình duyệt người xem thì UI không còn giấu được gì (C-C37). Gói mã hóa kèm phát khóa có hẹn giờ khả thi về kỹ thuật, nhưng khóa đã phát thì không thu hồi được, và người giữ khóa trở thành custodian thật sự.
- **Đổi chủ:** catalogue cần bản export ngoại tuyến (C-X1 recovery) và bản ghi chuyển giao custody. Đây là quy trình B quyết định; C chỉ cung cấp trường dữ liệu.

### B-Q1 — Chi phí toàn phần IA ≈ 0,13 USD/GB/năm so với Archive-It ≈ 16 USD/GB: C có xác nhận capture/QA/công cụ mới là cost driver không? Con số cho nền tảng chỉ index + player (B-M5)?

- **Hướng kết luận: đồng ý, mức INFERENCE.** Mô hình C độc lập cho cùng hướng: lưu trữ R2 0,015 USD/GB-tháng ≈ 0,18 USD/GB-năm cho một bản; capture compute ≈ 0,025 USD/job (C-C31). QA ban đầu giả định 0,5 giờ × 25 USD = **12,5 USD/artifact**; với 1 GB/artifact thì cùng bậc với 16,4 USD/GB của Archive-It. Nhân công vượt bill lưu trữ (C-C32; A-C8 về KDL cũng nói vậy).
- **Nhưng phép so 100 lần của B-C33 không đo được cost driver** (xem §3): một bên là tổng chi chia cho **kho tích lũy** (stock), bên kia là **giá năm đầu cho GB mới capture** (flow), đã gồm cam kết lưu vĩnh viễn và hỗ trợ. Sự trùng hướng là ủng hộ, không phải xác minh.
- **Con số B-M5:** xem B-Q2.

### B-Q2 — Chi phí thực của nền tảng khi chỉ giữ metadata, index, player so với host WACZ, với 1.000 artifact?

**C-S2-C9 — INFERENCE (ước tính; giá R2 [R24] và Workers [R48] do C mở ngày 2026-11-26; số học đã kiểm).**

| Kịch bản / tháng | Giả định | USD/tháng |
|---|---|---|
| Chỉ index + player tĩnh | Metadata/index ≈ 1 MB/artifact → 1 GB, nằm trong 10 GB miễn phí của R2; Workers Paid tối thiểu 5 USD | **≈ 5** (gần như toàn bộ là phí nền) |
| + host 1 bản access copy | 1 GB/artifact → 1.001 GB: `(1001−10)×0,015` | **+14,87** |
| + host 2 bản (hai tài khoản) | `2×(1001−10)×0,015` | **+29,73** |
| Nếu gói trung bình 100 MB | một bản: `(101−10)×0,015` | +1,37 |
| Đọc của explorer | 10k lượt × 50 MB, egress R2 = 0; Range nằm trong allowance (C-C30) | 0* |
| QA/onboarding một lần | 0,5 giờ × 1.000 × 25 USD (giả định C) | **12.500 một lần** |

Kết luận: chênh lệch tiền mặt giữa "chỉ index" và "host access copy" là **vài chục USD/tháng** ở quy mô 1.000 artifact. Chi phí quyết định là **nhân công onboarding/QA** và **ai giữ bản có CORS** (B-Q4). B-M5 tiết kiệm được ít tiền nhưng mất kiểm soát availability.

### B-Q3 — Với ứng dụng có backend, phần nào chạy lại được mà không cần runtime phía server?

Bốn tầng, từ chắc tới không chắc:

1. **Logic client trên dữ liệu đã tải** (sort, filter, JS/SWF chạy local) chạy được trong replay (C-C43).
2. **Truy vấn đã ghi**: chỉ trả lại đúng response đã capture. Input mới thì không (C-C23, C-C43).
3. **Có dữ liệu từ owner → chuyển sang tĩnh hoặc index phía client** (Endings, C-C7, C-X2). Chức năng được port lại, không phải bản gốc.
4. **Mới, phần Stage 1 bỏ sót: chạy chính backend gốc trong trình duyệt bằng WebAssembly.**
   - **C-S2-C4 — VERIFIED (P + I; phạm vi: hai dự án độc lập tự công bố).** Tài liệu WordPress Playground nói nó "runs entirely client-side in WebAssembly — no authentication, no backend required" [N03]. README Datasette Lite nói nó chạy "the full server-side Datasette Python web application directly in your browser" qua Pyodide. Một service worker chặn mọi request (link, GET/POST form, `fetch()`) và chuyển cho ứng dụng ASGI chạy trong Web Worker; SQLite được tải về trình duyệt [N04]. SQLite có bản WebAssembly chính thức [N05]. Hai dự án khác nhóm, khác ngôn ngữ (PHP, Python) cùng dùng một cơ chế, nên lớp cơ chế này có thật. **Chưa chạy thử với app lịch sử nào.**
   - **C-S2-C5 — INFERENCE.** Một phần app nghiên cứu/cộng đồng đã ngưng, viết bằng PHP/Python và dùng SQLite hoặc dump chuyển được sang SQLite, **có thể** chạy lại phía client nếu owner cung cấp source + data. Giới hạn: phụ thuộc MySQL/Postgres, native extension, API ngoài, trạng thái nhiều người dùng, DB lớn hơn bộ nhớ trình duyệt, phiên bản ngôn ngữ cũ (PHP 5 so với runtime Wasm hiện có: **CHƯA RÕ**), và licence. Cơ chế SW giống hệt ReplayWeb.page, nên phải dùng cùng biện pháp tách origin (C-C34).
   - Hệ quả: nhu cầu dùng **C-X3 (server runtime)** hẹp hơn Stage 1 giả định. Xem §5.

### B-Q4 — WACZ + ReplayWeb.page có cho phép "gửi bản gốc vào IA/SWH, nền tảng chỉ phát lại" mà không sao chép lại? Rào cản CORS hay giấy phép?

- **SWH: không phù hợp cho WACZ.** **C-S2-C10 — INFERENCE.** SWH công bố phạm vi là lưu **source code** và không xử lý execution (C-C17). Không có bằng chứng nào trong ba báo cáo cho thấy SWH nhận gói web archive hay dataset. Vì vậy vế "SWH giữ bản gốc" trong B-C36 chỉ đúng cho source của app (C-X2), không đúng cho WACZ.
- **IA: lưu được, nhưng phát trực tiếp thì bị chặn trong phép kiểm duy nhất.**
  - **C-S2-C2 — VERIFIED (phạm vi tài liệu).** ReplayWeb.page tải được từ mọi URL HTTP(S), "the hosting server must allow access by enabling CORS"; hỗ trợ thêm S3, Google Drive, IPFS [N01; khớp R34].
  - **C-S2-C3 — VERIFIED (phép kiểm tái lập, một item, một thời điểm).** Lúc 2026-11-26 ~03:08 UTC, metadata của item archive.org `ghost-only-somewhat-seen-wacz` liệt kê file định dạng "Web Archive Collection Zipped". Request tải file đó kèm `Origin: https://replayweb.page` và `Range: bytes=0-99` nhận `302` rồi `206 Partial Content` (`Content-Range: bytes 0-99/1331`, `Accept-Ranges: bytes`). **Cả hai response đều không có `Access-Control-Allow-Origin`** [N07]. Range hoạt động, CORS thì không.
  - **INFERENCE:** với item đó, trình duyệt sẽ chặn ReplayWeb.page đọc trực tiếp từ IA. "Gửi vào IA rồi nền tảng chỉ phát lại" khi đó cần (a) **proxy** của nền tảng (tốn băng thông và có thể bị coi là phân phối lại: câu hỏi cho B), hoặc (b) một **access copy** ở host có CORS (R2/S3 của nền tảng hoặc contributor). Không khái quát cho mọi item hay endpoint của IA khi chưa kiểm thêm.
- **Giấy phép:** việc proxy hay hotlink file IA có được điều khoản IA cho phép không là câu hỏi pháp lý cho B; C không trả lời.

---

## 2. Conflicts and proposed resolutions

| # | Trục | Xung đột | Bằng chứng mỗi bên | Đề xuất giải quyết | Rủi ro còn lại |
|---|---|---|---|---|---|
| K1 | 1 UX × kỹ thuật | A-E1 đặt **trang live hiện tại** cạnh capture trong split view | A-E1 journey; C-S2-C6 (XFO/CSP chặn iframe); C-C35 (trộn live với capture làm sai nghĩa) | "Hiện tại" cũng là **capture có ngày** trên nội dung có quyền, hoặc ảnh chụp + link tab mới, gắn nhãn ngày. Đồng bộ ở mức trang/mốc, không đồng bộ từng click | Capture "hiện tại" của site thương mại vướng quyền (B-C44); so sánh vẫn phụ thuộc có lineage hợp lệ |
| K2 | 4 Xác thực × tái dựng | A §5 gắn huy hiệu **"Authentic Capture / Cấp 0"** cho khung replay và gọi Cấp 1 là "tất định" | A §5.1, A-E1 authenticity; R08 (temporal violations); R34 (fuzzy matching rules); C-S2-C7 (chữ ký chỉ chứng minh tác giả gói); C-C35 | Tách hai nhãn: **"master nguyên bit"** (gói và hash) và **"hiển thị replay từ capture"** (khung đang xem). Thẻ hiển thị độ trải thời gian resource, số miss, fuzzy match, phiên bản engine. Không dùng chữ "tất định" khi chưa có oracle chạy lại | Người xem vẫn có thể đọc nhãn như "bản gốc"; cần A thử nhãn với người dùng |
| K3 | 1 UX × kỹ thuật | A-E2 hứa **"một nút, chạy trong trình duyệt, không đăng nhập"** cho cả Java applet và phần mềm OS cũ | A-E2; C-C14 (licence CheerpJ); C-C42 (residue chưa biết); A-C11 (2 ngày/đĩa mềm) | Giới hạn MVP vào **một họ runtime có engine OSS** (SWF + Ruffle, nhúng qua `useRuffle`). Java chỉ qua CDN cộng đồng của CheerpJ, gắn nhãn "không độc lập". OS cũ là ngoài phạm vi. Chạy phép thử residue (C-C44 #2 / B-V2) trước khi hứa | Corpus SWF học thuật có quyền rõ có thể không đủ (B-V6) |
| K4 | 2 Giá trị × kinh tế | B-C36 (M5+M3): bản gốc ở IA/SWH, nền tảng **chỉ phát lại**, không host | B-C36, B-C45; C-S2-C10 (SWH chỉ nhận source); C-S2-C3 (IA không có CORS trong phép kiểm); C-C27 | Tách **preservation copy** (gửi kho có nghĩa vụ; nền tảng chỉ giữ tham chiếu + hash) khỏi **access copy** (host có CORS + Range, chỉ cho nội dung owner đóng góp hoặc giấy phép mở). Chi phí access copy ≈ 15–30 USD/tháng cho 1.000 × 1 GB (C-S2-C9). Bằng chứng phân xử: kiểm CORS/Range trên 3 kho (IA, Zenodo, repository đại học) | Nền tảng vẫn giữ bytes nên vẫn có trách nhiệm custody; nhánh proxy có rủi ro pháp lý chưa rõ |
| K5 | 2 Giá trị × kinh tế | Cột "continuous hosting" của C (C-C45: 7.953 USD/tháng cho 100 task Fargate riêng) bị dùng như mốc tiết kiệm, trong khi A/B có mốc thật rẻ hơn nhiều | C-C31, C-C45 (chính C đã cảnh báo); A-C8 (KDL: 2 máy chủ tĩnh ~£600/năm; SLA ~£2.000/năm); B-C8 | **Hạ cột continuous xuống thành giới hạn trên.** Dùng ba mốc so sánh: máy chủ tĩnh dùng chung, VM dùng chung cho app động, SLA theo dự án. Lập luận cho C-X1/X2 chuyển từ "rẻ hơn" sang "**không còn server sống phải vá**" (C-C36, C-C38). Phân xử: hóa đơn hosting thật của 3 dự án sắp đóng (gắn với B-V3) | Lợi ích "không phải vá" khó định giá; hội đồng có thể chỉ thấy chi phí |
| K6 | 3 Tiếp cận × hạn chế | A-E3 cần **embargo / chỉ thành viên** trong mô hình federated/BYOS, trong khi replay phía client gửi toàn bộ bytes tới trình duyệt | A-E3, A-Q10; B-C38, B-C41; C-C37; §1 A-Q10 | Quyền thực thi **tại custodian** (URL ký, xác thực) hoặc **không phát hành**. Catalogue chỉ giữ metadata không nhạy cảm, kèm bản ghi "tồn tại, xin quyền truy cập". Không dùng "ẩn trong UI". Demo hackathon chỉ dùng item công khai, có quyền rõ | Custodian cộng đồng có thể không vận hành nổi xác thực; khi đó item không được mở |
| K7 | 3 Tiếp cận × pháp lý | C-X1 Stage 1 cho nền tảng giữ **hai bản sao** WACZ, trong khi B nói đặc quyền sao chép bảo tồn thuộc tổ chức di sản | C-C27; B-C40, B-C42, B-C45 | C-X1 chỉ host **nội dung owner tự đóng góp hoặc giấy phép mở**. Nội dung bên thứ ba thì **link ra** replay của kho có đặc quyền (Wayback, Arquivo.pt) mà không sao chép. Thẻ fidelity khi đó chỉ ghi được những gì kho kia công bố | Link-out mất khả năng QA/fidelity và có thể vỡ; trải nghiệm không đồng nhất |
| K8 | 4 Xác thực × AI | A cho AI viết **bình luận tiến hóa** cạnh capture (A-E1) và tóm tắt manual (A-E2); C đề xuất AI cho triage, metadata, version link (C-C40). Đầu ra AI có thể bị đọc như trường dữ kiện của thẻ | A-C14, A §5.1 Cấp 2; C-C40, C-C51 | Mọi trường **tính được** (hash, ngày, miss, engine) do code tất định sinh. AI chỉ ghi vào lớp chú giải riêng, có evidence span, có người duyệt. AI **không** được đặt "function preserved" hay mô phỏng backend thiếu. Hai bên thực chất đồng ý; xung đột chỉ nằm ở chỗ hiển thị | AI đóng góp nhỏ, có thể không đủ cho tiêu chí "meaningful AI" của Stage 3; chưa có đo so với rule-based (C-C40) |
| K9 | 5 Tham vọng × hackathon | A-E1 cần **dòng thời gian nhiều kỷ nguyên** cho nhiều dịch vụ. Quá khứ không capture lại được, còn capture có sẵn ở IA thì không sao chép hợp pháp được | A-E1; B-C44, B-V6; C-C23; C-S2-C3 | **Quyết định corpus trước UI:** tìm một lineage có quyền rõ, đã có ≥2 capture (nội dung của chính nhóm, dự án mã nguồn mở có site lưu lịch sử, hoặc chủ sở hữu đồng ý). Không có lineage như vậy trong 1–2 ngày thì A-E1 không demo được với dữ liệu thật | Lineage hợp lệ có thể không thuộc công nghệ đã khai tử, khiến anchor yếu |
| K10 | 5 Tham vọng × hackathon | C-X3 (runtime Linux on-demand) xuất hiện như một trong ba kiến trúc, trong khi không concept nào của A cần nó và còn ~8 ngày | C-C29, C-X3 MVP "khả thi có điều kiện"; A-E2 muốn tránh "máy chủ giả lập đắt đỏ"; C-S2-C4/C5 | Đưa C-X3 ra khỏi phạm vi hackathon. Nếu demo cần backend thì dùng **backend chạy trong trình duyệt** (C-X2 mở rộng, C-S2-C5) trên một app có source + SQLite. Giữ C-X3 làm hướng sau MVP cho native/legacy | App mục tiêu có thể không chuyển được sang SQLite/Wasm; khi đó demo chỉ còn capture |

---

## 3. Claims I challenge

| Claim | Nhãn gốc | Đánh giá của tôi | Lý do | Bằng chứng sẽ phân xử |
|---|---|---|---|---|
| **A-C12** | VERIFIED | INFERENCE | "Các nền tảng phổ biến nhất rơi vào hai cực" là khái quát từ hai nguồn (Wayback, Web Design Museum). Chính A liệt kê các lối giữa: Webrecorder/Conifer (replay tương tác), IA Emularity + Ruffle, Flashpoint; ReplayWeb.page có embed tương tác và Ruffle (C-S2-C1). Phần "Wayback mất JS/form/server" thì đúng theo R19 | So sánh có hệ thống các nền tảng khám phá (gồm oldweb.today, ReplayWeb.page embeds, IA software) theo lớp capture §3 của C |
| **A §5.1 Cấp 1 "tất định… kiểm tra lặp lại"** (không có ID; gắn với A-C13/A-E1) | (mô tả khung) | Quá mạnh | Replay ghép resource chụp ở nhiều thời điểm (R08), có cấu hình fuzzy matching (R34), emulator đổi phiên bản thì đổi hành vi (C-C12). Chỉ tất định khi pin engine **và** có oracle chạy lại | Chạy cùng gói trên hai phiên bản viewer/Ruffle, so kết quả oracle (C-C44 #5) |
| **A-C9 và cách A đọc nó** (A §7.2, Challenge 3: "dịch vụ miễn phí do tổ chức uy tín host rất khó bền vững") | VERIFIED (sự kiện) | Sự kiện đúng; diễn giải thiếu | B-C11 ghi lý do Rhizome nêu là **không còn tích hợp được công cụ Webrecorder mới**: nợ bảo trì kỹ thuật, không chỉ thiếu tiền. Điều này khớp C-C36 (bảo trì và an ninh của OSS không bằng 0) | Bài giải trình của Rhizome (A Unresolved #3) |
| **B-C33** | INFERENCE | INFERENCE, nhưng tỷ lệ "~100 lần" không đo cost driver | Tử số và mẫu số khác loại: tổng chi/kho tích lũy (stock) so với giá năm đầu/GB mới capture, đã gồm lưu vĩnh viễn và hỗ trợ (flow). Hướng kết luận vẫn được mô hình C ủng hộ (§1 B-Q1) | Chi phí biên lưu trữ của IA (không công khai) hoặc đo giờ QA thật cho 10 artifact (C-C44 #4) |
| **B-C36** | HYPOTHESIS | Giữ HYPOTHESIS; hai giả định kỹ thuật bên trong sai hoặc chưa đúng | (1) SWH không nhận WACZ (C-S2-C10). (2) "Nền tảng chỉ phát lại từ IA" bị chặn CORS trong phép kiểm (C-S2-C3). Nền tảng gần như chắc phải giữ access copy hoặc chạy proxy | Kiểm CORS/Range trên 3 kho; xin ý kiến điều khoản IA về hotlink/proxy (B) |
| **B §6 B-M5 "Cost driver thấp ở phía nền tảng"** | (giả định, Q-C2) | Đúng về tiền mặt; thiếu điều kiện | Rẻ thật (≈5 USD/tháng chỉ index, C-S2-C9), nhưng chỉ khi custodian phục vụ CORS + Range + HTTPS. Phần lớn host tự quản của contributor không mặc định làm vậy (R34) | Mẫu WACZ chia sẻ công khai: tỷ lệ URL còn sống **và** có CORS (mở rộng B-V4) |

---

## 4. Overlooked alternatives and counterevidence

1. **Backend chạy trong trình duyệt (cả A, B và C Stage 1 đều bỏ sót).** WordPress Playground (PHP/Wasm), Datasette Lite (Python/Pyodide + SQLite), SQLite Wasm chính thức (C-S2-C4). Đây là lối giữa C-X2 (port tĩnh) và C-X3 (server). Nó trả lời đúng khoảng trống mà B §7 nói là "có thể chưa bị IA/Flashpoint/Ruffle lấp": app có backend. Rủi ro an ninh và compute chuyển sang sandbox trình duyệt của người xem, không nằm trên hạ tầng nền tảng. Chưa có bằng chứng chạy được app *lịch sử* nào.
2. **Tính năng có sẵn của ReplayWeb.page mà A đề xuất như mới:** nhiều embed trên một trang, Ruffle tích hợp, receipt provenance/verification (`replay-with-info`), sandbox iframe (C-S2-C1). Thẻ Provenance & Fidelity của A nên là **phần mở rộng** của receipt này.
3. **Link-out tới replay của kho có đặc quyền** (Wayback, Arquivo.pt) thay vì sao chép. Chi phí lưu trữ bằng 0 và rủi ro pháp lý thấp nhất (B-C45). Mất QA/fidelity và kiểm soát availability. Ba báo cáo chưa so sánh phương án này với B-M5.
4. **Phản chứng cho "chỉ index, không host":** IA không trả CORS trong phép kiểm (C-S2-C3); SWH ngoài phạm vi WACZ (C-S2-C10).
5. **Phản chứng cho "chữ ký = xác thực lịch sử":** spec ký WACZ tự nói không chứng minh được server đã phục vụ gì (C-S2-C7). Điều này bổ sung nhận định của A về C2PA (A §5.2).
6. **Conifer đóng vì không tích hợp được công cụ mới** (B-C11): bằng chứng rằng **bảo trì phần mềm** là chi phí sống còn. Một nền tảng tự fork viewer/crawler sẽ chịu đúng rủi ro này. Vì vậy C-C39 ("không xây replay engine mới") còn có lý do vận hành, không chỉ lý do novelty.

---

## 5. Changes to my own Stage 1 judgment

"Của tôi" ở đây là các claim và deliverable của **Agent C gốc**. Tôi không viết lại lập trường của C trong file Stage 1. Mọi thay đổi ghi ở đây, kèm bên kích hoạt.

### Nhãn claim

**Không đổi nhãn claim nào của C.** Lý do: tôi kiểm lại toàn bộ số học §7 (C-C31, C-C45, C-C47) bằng Python và kết quả khớp: 0,0987408 USD/h; X3 84,76; continuous 7.208,08 + 365; điểm hòa vốn 2.576 session; chênh 46,34 USD. Các VERIFIED mà phát hiện mới của tôi chạm tới (C-C5, C-C12, C-C34) vẫn đúng phạm vi đã giới hạn, và R34 mở lại khớp với C-C5. Một ghi chú phạm vi, **không** đổi nhãn: câu "không cần sáng chế 'ZIP web archive' mới" trong C-C4 (VERIFIED) thực chất là suy luận và đã được tách riêng ở C-C39 (INFERENCE). Nên đọc C-C4 chỉ ở phần dữ kiện về định dạng (successor review).

### Thay đổi về cách trình bày và phạm vi claim (nhãn giữ nguyên)

| Claim | Thay đổi | Kích hoạt |
|---|---|---|
| **C-C45** (INFERENCE) | Cột "continuous 100 task riêng" hạ xuống **giới hạn trên**, không còn là mốc so sánh chính. Mốc chính là máy chủ tĩnh dùng chung (£600/năm), VM dùng chung và SLA (£2.000/năm/dự án). Lập luận đổi từ "rẻ hơn" sang "không còn server sống phải vá" | **A** (A-C8), **B** (B-C8), successor review |
| **C-C26** (HYPOTHESIS) | Thang leo X1 → X2 → X3 thêm một bậc: **backend gốc chạy trong trình duyệt** (Wasm) nằm trong X2, trước khi cân nhắc X3 | **B** (B-Q3), successor review (C-S2-C4/C5) |
| **C-C27** (HYPOTHESIS) | "Hai custodian R2" đổi thành **preservation copy ở kho có nghĩa vụ** (nếu kho nhận loại đó) **+ access copy có CORS** chỉ cho nội dung owner hoặc giấy phép mở. Nội dung bên thứ ba thì link out | **B** (B-C36, B-C45), C-S2-C3 |
| **C-C51** (HYPOTHESIS) | Metadata profile thêm phân biệt **"master nguyên bit"** và **"hiển thị replay"**, độ trải thời gian resource, fuzzy match, chữ ký tác giả gói (tùy chọn). Ánh xạ sang 4 cấp xác thực của A | **A** (A §5.1, A-Q8) |
| **C-C46** (UNKNOWN) | Không đổi. Đã thử lại seed SWH, vẫn lỗi TLS | successor review |

### Deliverable

| ID | Thay đổi | Lý do | Kích hoạt |
|---|---|---|---|
| **C-X1** | **revised** | Thêm chế độ tham chiếu kho bảo tồn + access copy có CORS; chỉ host nội dung owner/giấy phép mở; dùng `useRuffle` và `replay-with-info` có sẵn; "hiện tại" phải là capture có ngày | B (B-C36, B-C45, B-Q4); A (A-Q6, A-Q8) |
| **C-X2** | **revised** | Thêm họ adapter "backend gốc trong trình duyệt" (PHP/Python + SQLite qua Wasm) bên cạnh Ruffle/static. MVP vẫn chỉ **một** profile | B (B-Q3); successor review |
| **C-X3** | **revised (thu hẹp)** | Chỉ dành cho artifact đã thất bại ở X2 (native, multi-service, DB server bắt buộc). Không concept nào của A cần nó; không khuyến nghị cho phạm vi hackathon. **Không withdrawn**, vì vẫn là phương án đúng cho phần mềm legacy ngoài MVP | A (A-E2); successor review |

---

## 6. Positions I keep despite challenge

Chưa có agent nào phản bác trực tiếp C ở Stage 1 (A, B không đọc C). Các lập trường dưới đây được giữ trước những giả định ngầm ngược chiều trong A/B:

1. **Không cần định dạng hay replay engine mới** (C-C39). A-Q9 hỏi "định dạng đóng gói tự chứa nhẹ nhất". Câu trả lời vẫn là WACZ (+ BagIt/OCFL khi bàn giao nhiều file). Conifer càng củng cố điều này (§4.6).
2. **Một capture công khai không phục hồi backend**, và AI không được lấp phần đó (C-C23, C-C40). A (Challenge 2, A-C14) và B (§7) đồng ý; giữ nguyên.
3. **Phải có ít nhất một bản có CORS + Range do bên có trách nhiệm giữ.** BYOS một bản không đảm bảo persistence (C-C27, C-C21). B tự nêu phản chứng này; tôi thêm bằng chứng kỹ thuật (C-S2-C3).
4. **Nhân công > lưu trữ** (C-C32). Được A-C8 và B-C33 củng cố; giữ.
5. **Không cho upload tùy ý rồi chạy ngay trong MVP** (C-C38). A-E3 (cộng đồng tự đóng gói) không đổi điều này: ingest vẫn phải qua quarantine và giới hạn.
6. **Cổng Resurrection cần một artifact/runtime đã khai tử ở tâm demo** (C-C52). Khớp với A (theme anchor) và B-C39 (2).

---

## 7. Coherent combinations for convergence

Không chấm điểm, không thiết kế sản phẩm. Chỉ là các tổ hợp không mâu thuẫn kỹ thuật, làm đầu vào cho Coordinator.

### Tổ hợp 1 — A-E2 + B-M3 (+ B-M5) + C-X2 (profile SWF/Ruffle; capture bối cảnh dùng C-X1)

- **Vì sao khớp:** A-E2 cần "một nút, không server giả lập đắt". C-X2 với Ruffle chạy hoàn toàn phía client, có thể nhúng trong replay (`useRuffle`). B-M3 cho kho có nghĩa vụ giữ bản gốc; B-M5 cho access copy rẻ (≈15 USD/tháng/1.000 GB).
- **Xung đột còn chặn:** corpus SWF học thuật có quyền rõ (B-V6, A-B4); residue Ruffle chưa đo (C-C42, C-C44 #2); kho nào nhận preservation copy (B-V5).
- **Anchor Resurrection:** Adobe Flash EOL 31/12/2020 (A-E2).

### Tổ hợp 2 — A-E1 (thu hẹp vào kỷ nguyên công nghệ đã khai tử) + B-M5 (+ B-M3) + C-X1

- **Vì sao khớp:** split view của nhiều WACZ là tính năng có sẵn (C-S2-C1). Chi phí nền tảng thấp (C-S2-C9). Bình luận AI tách lớp (K8).
- **Xung đột còn chặn:** cần một lineage nhiều mốc capture có quyền rõ (K9); "hiện tại" không thể là iframe live (K1); CORS của kho gốc (K4); nhu cầu explorer chưa chứng minh (B-V1, A-C15).
- **Anchor Resurrection:** có điều kiện, chỉ khi lineage chứa Flash/applet (nhúng Ruffle). Không có thì anchor yếu.

### Tổ hợp 3 — A-E3 + B-M3 (+ B-M5) + C-X1 (quyền truy cập thực thi tại custodian)

- **Vì sao khớp:** đóng gói trước khi tắt, bằng WACZ. Kho cộng đồng hoặc tổ chức giữ bytes và thực thi quyền. Catalogue chỉ giữ metadata (K6).
- **Xung đột còn chặn:** consent, dữ liệu cá nhân và quyền được quên (B-C41, B-C43); embargo không thực thi được ở catalogue; anchor yếu.
- **Anchor Resurrection:** `null` ở dạng tổng quát. Chỉ có khi gắn với một nền tảng/định dạng đã khai tử cụ thể (A-E3 tự nêu).

C-X3 không xuất hiện trong tổ hợp nào vì không concept nào của A cần server-side execution (K10).

---

## 8. New references

Truy cập ngày **2026-11-26 UTC**. Vector điểm theo thứ tự Authority / Technical Evidence / Mechanism / Context / Freshness / Reproducibility / Bias (0–5); weighted = Σ(weight × score / 5), weights 20/20/20/15/10/10/5. R34 (ReplayWeb.page Embedding) **không** phải nguồn mới; tôi đã mở lại nó cho C-S2-C1.

| Ref ID | URL | Title | Publisher | Pub date | Accessed | Opened directly / snippet | Claims | 7 scores | Weighted | Source Reliability | Reference Relevance |
|---|---|---|---|---|---|---|---|---|---:|---|---|
| N01 | https://replayweb.page/docs/user-guide/locations/ | Supported Location URLs — Replay Webpage Docs | Webrecorder | n.d.; live docs | 2026-11-26 | opened directly | C-S2-C2 | 5/4/5/5/4/4/3 | 90 | H: tài liệu chính thức về yêu cầu CORS | H: điều kiện của BYOS / phát từ kho khác |
| N02 | https://specs.webrecorder.net/wacz-auth/0.1.0/ | WACZ Signing and Verification (working draft 0.1.0) | Webrecorder | n.d.; draft | 2026-11-26 | opened directly (qua redirect từ `/latest/`) | C-S2-C7 | 4/3/4/4/3/3/4 | 72 | M: bản nháp, chưa là chuẩn | H: giới hạn của "authentic" và chữ ký |
| N03 | https://developer.wordpress.org/playground/ | WordPress Playground documentation | WordPress.org | n.d.; live docs | 2026-11-26 | opened directly | C-S2-C4, C-S2-C5 | 5/3/4/5/5/3/3 | 82 | H cho tuyên bố dự án; không test app lịch sử | H: backend PHP chạy trong trình duyệt |
| N04 | https://raw.githubusercontent.com/simonw/datasette-lite/main/README.md | Datasette Lite — README | Simon Willison / datasette-lite (repo chính thức) | n.d.; nhánh main | 2026-11-26 | opened directly | C-S2-C4, C-S2-C5 | 4/4/5/5/5/4/4 | 89 | H: mô tả cơ chế chi tiết bởi tác giả; dự án cá nhân | H: app Python server-side + SQLite trong trình duyệt qua SW |
| N05 | https://sqlite.org/wasm/doc/trunk/index.md | sqlite3 WebAssembly & JavaScript Documentation Index | SQLite project | n.d.; trunk docs | 2026-11-26 | opened directly | C-S2-C4 | 5/4/4/4/4/4/5 | 85 | H: dự án gốc | M: thành phần, không phải ứng dụng hoàn chỉnh |
| N06 | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Frame-Options | X-Frame-Options | MDN Web Docs | n.d.; live docs | 2026-11-26 | opened directly | C-S2-C6 | 5/4/5/5/5/5/5 | 96 | H: tham chiếu nền tảng web | H: giới hạn của khung "live hiện tại" |
| N07 | https://archive.org/metadata/ghost-only-somewhat-seen-wacz/files và `https://archive.org/download/ghost-only-somewhat-seen-wacz/GHOST%20-%20Only%20Somewhat%20Seen.wacz` | Phép kiểm header: metadata item + `Range` request kèm `Origin` | Internet Archive (server); phép kiểm do tôi thực hiện | quan sát ~03:08 UTC | 2026-11-26 | reproducible check (curl), không phải snippet | C-S2-C3 | 3/4/4/5/5/5/5 | 84 | M: một item, một thời điểm | H: phân xử trực tiếp B-Q4 / B-C36; không khái quát cho mọi endpoint IA |

**Thử nhưng không dùng làm evidence:** `https://www.softwareheritage.org/` (TLS: unable to get local issuer certificate; trùng failure của C Stage 1 và B); `https://replayweb.page/docs/embedding/cors/` (404); `https://replayweb.page/docs/user-guide/loading/supported-locations/` (404); `https://wordpress.github.io/wordpress-playground/` (redirect, đã mở trang đích N03).
