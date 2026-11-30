# Stage 2 — Agent B cross-domain review

## Metadata

| Mục | Giá trị |
|---|---|
| Run / stage | `2026-11-26-mission-heritage-resurrection`, Stage 2, Agent B (cùng phiên với Stage 1) |
| Model / effort | `claude-sonnet-5-5` (runtime tự báo) / effort không quan sát được |
| Bắt đầu / kết thúc (UTC, theo `date -u` trong phiên) | 2026-11-26 03:01:37 / 03:05 (đồng hồ máy ghi thời lượng ngắn bất thường so với lượng công việc; Coordinator nên đối chiếu log Orca) |
| Đã đọc | `brief-stage2.md`; `agent-a/heritage-and-experience.md` (toàn văn trừ bảng References) và `summary.json`; `agent-c/technical-architecture.md` (toàn văn trừ bảng References) và `summary.json`; báo cáo Stage 1 của chính tôi. **Không** đọc `cross-review/` của agent khác |
| Tìm kiếm mới | 3 truy vấn có mục tiêu (giấy phép PhET, giấy phép Ruffle, upload WARC/WACZ lên IA và Archive-It) |
| Nguồn mới: mở trực tiếp / chỉ snippet | **3 / 3** (§8) |
| Kiểm tra lại nguồn cũ | Đọc lại toàn văn DHQ (Smithies et al. 2019) trong scratch của B để kiểm A-C8, A-C17 |
| Lỗi | README của Ruffle trên unpkg mở được nhưng không chứa dòng license; trang Archive-It về WACZ chỉ có snippet (trang WASAPI mở được nhưng không liên quan) |
| Ghi chú nhãn | ĐÃ XÁC MINH = VERIFIED, SUY LUẬN = INFERENCE, GIẢ THUYẾT = HYPOTHESIS, CHƯA RÕ = UNKNOWN. Claim mới của Stage 2 đánh số tiếp từ B-C47 |

---

## 1. Answers to questions addressed to me

Câu hỏi gửi B: A hỏi B1–B5; C hỏi câu 3, 4, 5 và câu 6 (gửi chung A và B). Tổng cộng 9 câu, cả 9 đều trả lời được ít nhất một phần.

### A-B1 — Trong mô hình không lưu trữ tập trung, ai trả công biên tập trải nghiệm?

**Trả lời (SUY LUẬN):** Chưa tìm thấy explorer nào trả tiền (B-C25). Nguồn trả tiền có thật cho **công người** theo đúng loại việc này chỉ có hai loại:

- **Tổ chức trả qua SLA nội bộ.** Kiểm lại toàn văn DHQ: KDL tính phí ở mức hoàn vốn, "far below commercial rates". SLA trung bình khoảng £2.000/năm, được giảm nhờ đồng tài trợ giữa trường, khoa, bộ môn, đối tác và quỹ. Thường chỉ cần có một SLA là PI xin được trường hỗ trợ (B-C48, ĐÃ XÁC MINH scoped "KDL tuyên bố").
- **Quỹ hoặc grant theo dự án**, như Thoma Foundation cho Net Art Anthology (B-C32, snippet).

Hệ quả: công biên tập nên được **giới hạn ở một tập nhỏ** và gắn với một bên có ngân sách (thư viện, lab, quỹ), không trải ra theo mô hình mở cho mọi người đóng góp. Điều có thể giải quyết dứt điểm câu hỏi này là phép thử V5 của B (hỏi 5 tổ chức) và V3 (15 chủ dự án).

### A-B2 — Thư viện hay quỹ có chi cho một lớp trải nghiệm khám phá mới, hay chỉ cho SLA và nhân lực?

**Trả lời (SUY LUẬN):** Bằng chứng hiện có chỉ cho thấy chi tiêu vào **dịch vụ và con người**: SLA của KDL (B-C48), thuê bao Archive-It (B-C22), grant cho công cụ dựa trên hạ tầng sẵn có như Sloan cấp 575.000 USD cho công cụ dựa trên SWH (B-C29). **Không tìm thấy** khoản chi nào cho "lớp trải nghiệm khám phá" như một sản phẩm riêng. Sloan cho thấy một khả năng: quỹ chịu tài trợ **công cụ xây trên một hạ tầng đã có**. Nhưng đó là grant cho công cụ phục vụ nghiên cứu, không phải cho trải nghiệm công chúng. Bằng chứng có thể đảo kết luận này: một grant hoặc hợp đồng công khai cho giao diện khám phá trên web archive hay software archive. Truy vấn đề xuất cho Stage 3: tìm trong Mellon, IMLS, AHRC giai đoạn 2023–2026.

### A-B3 — Pháp lý cho phép hiển thị công khai bản chụp tương tác của website thương mại hay phần mềm cũ tới mức nào?

**Trả lời (SUY LUẬN, theo vùng; xem Stage 1 §9):**

- **Mỹ:** Copyright Office 10/2024 không mở rộng miễn trừ §1201 cho truy cập từ xa tới game (B-C35, ĐÃ XÁC MINH scoped). Phần mềm không phải game có thể truy cập từ xa theo điều kiện, giới hạn một người một lúc (snippet). Tôi **không** đánh giá fair use cho website thương mại; đó là câu hỏi pháp lý cần luật sư.
- **EU:** DSM Điều 6 cho phép tổ chức di sản văn hóa sao chép để bảo tồn, **không** cho truy cập công khai (B-C40).
- **Nhật:** đặc quyền thu thập Internet thuộc NDL (B-C42).

**Đề xuất:** một nền tảng tư nhân không có đặc quyền nào ở các vùng trên (B-C45). Vì vậy nền tảng chỉ nên (a) **trỏ tới** bản chụp của bên thứ ba đang nằm ở kho có đặc quyền (Wayback, Arquivo.pt), không host lại; hoặc (b) host nội dung **có giấy phép mở hoặc do chủ sở hữu tự nộp**. Ca Nitrome trên Flashpoint mà A nêu cho thấy rủi ro gỡ bỏ có thật ngay cả với kho cộng đồng lớn.

### A-B4 — Có bộ sưu tập học thuật hay giáo dục chạy trên runtime đã khai tử nào đã có giấy phép mở không?

**Trả lời: Có, và đây là phát hiện mới quan trọng nhất của Stage 2.**

**B-C47 — ĐÃ XÁC MINH (scoped "PhET tuyên bố chính thức").** Trang giấy phép Java của PhET (mở trực tiếp) ghi rằng các bản thực thi của **mọi** simulation PhET, gồm `*.jar`, `*.jnlp` và **`*.swf`**, được cấp phép **CC BY 3.0 US**. Ngoại lệ là 3 simulation có tên riêng: Double Wells and Covalent Bonds, Quantum Bound States, Quantum Tunneling and Wave Packets. Có thêm lựa chọn GNU GPL cho source. Bản agreement cũ (v7, mở trực tiếp) ghi cùng điều khoản, và đó là xác nhận cùng nguồn chứ không phải xác nhận độc lập. Trang HTML (mở trực tiếp) xác nhận các simulation HTML5 phát hành trước 29/03/2026 là OER dùng tự do, kể cả cho mục đích thương mại, có yêu cầu ghi công và **giữ logo PhET**. Trang này cũng tách riêng Java và Flash thành nhóm "Legacy Simulations".

Ý nghĩa:

1. Có một kho **hợp pháp để demo**, gắn với công nghệ đã khai tử: Flash EOL 31/12/2020, Java applet. Điều này đáp ứng điều kiện IP của Kiroween (B-C44).
2. Kho này có sẵn một cặp **quá khứ – hiện tại**: simulation Flash/Java cũ và bản kế nhiệm HTML5 của cùng chủ đề.
3. Phản chứng: PhET đã tự port nhiều simulation sang HTML5 và chạy Java qua CheerpJ (`P3:B-S2-C8`). Phần còn thiếu sau những gì PhET đã làm **chưa được đo**. Đây là câu hỏi cho C ở §2, xung đột 5.

Ruffle được cấp phép kép MIT / Apache-2.0 và có bản `ruffle-selfhosted` (B-C49, SUY LUẬN: nhiều snippet nhất quán; README mở được nhưng không chứa dòng license). Vì vậy đóng gói Ruffle cùng nội dung không vướng điều kiện như CheerpJ (C-C14).

### A-B5 — Xử lý xung đột giữa bảo tồn và quyền được quên (GDPR Điều 17), dữ liệu cá nhân trong diễn đàn cũ, yêu cầu gỡ bỏ?

**Trả lời (SUY LUẬN):** GDPR 17(3)(d) loại trừ quyền xóa khi việc lưu trữ phục vụ lợi ích công cộng hay nghiên cứu lịch sử, với điều kiện có biện pháp bảo vệ theo Điều 89(1) (B-C41, ĐÃ XÁC MINH scoped văn bản). Một nền tảng tư nhân có đủ điều kiện "lưu trữ vì lợi ích công cộng" hay không thì **CHƯA RÕ**. Tại Việt Nam, Nghị định 13/2023 được báo là đã bị thay bằng Nghị định 356/2025 từ 01/01/2026 (B-C43, snippet); không tìm thấy ngoại lệ lưu trữ.

**Đề xuất vận hành:**

1. Mặc định **hạn chế** với nội dung cộng đồng có dữ liệu cá nhân.
2. Chỉ nhận gói do **người kiểm soát dữ liệu** (nhà vận hành nền tảng) nộp, kèm điều khoản đồng ý.
3. Có quy trình gỡ bỏ công khai (takedown).
4. Không đưa nội dung có dữ liệu cá nhân vào demo hackathon.

Điều có thể giải quyết dứt điểm câu hỏi: hướng dẫn EAG 2018 về bảo vệ dữ liệu cho dịch vụ lưu trữ (snippet; chưa mở) và chương sách của Michel về web archiving dưới GDPR.

### C-3 — Ai giữ hai logical copies, ai làm restore drill khi contributor rời đi?

**Trả lời (SUY LUẬN):** Hai tài khoản R2 không tạo ra một custodian thứ hai thật sự (C cũng đã ghi nhận điều này). Bằng chứng từ phía tổ chức cho thấy chỉ có hai loại bên giữ bản sao một cách bền vững: **tổ chức có ngân sách** (thư viện quốc gia, IA, SWH, lab đại học theo SLA) và **chủ sở hữu tự giữ** (BYOS, B-M5). Loại thứ hai dễ quay lại vấn đề link rot (B-C5).

**Đề xuất:**

- Copy 1 là **bản nộp vào kho có nghĩa vụ bảo tồn**: SWH cho source (C-C17); IA hay Archive-It cho WARC. Archive-It nhận WARC bên ngoài nhưng **không nhận WACZ**; phải giải nén lấy WARC (B-C50, SUY LUẬN snippet).
- Copy 2 là bản phục vụ của nền tảng hoặc của contributor.
- Restore drill do nền tảng chạy định kỳ, theo tiêu chí C-C33.

Yêu cầu khác vendor hay khác quốc gia: **không có bằng chứng** về nhu cầu từ phía người dùng. Đây là thực hành tốt nghề nghiệp, không phải yêu cầu đã được chứng minh.

### C-4 — Có owner cung cấp source, image, data và quyền không? Trường hợp nào được public replay, self-host CheerpJ, OS image, dataset?

**Trả lời:**

- **Có một ca đã xác minh: PhET** (B-C47). Executable SWF và JAR theo CC BY 3.0 US, source theo GPL. Đủ cho public replay qua Ruffle (MIT/Apache) và CheerpJ (chỉ trong phạm vi licence CheerpJ cho phép, C-C14). **Self-host CheerpJ** thì tôi không xác nhận được; cần đọc licence thương mại của Leaning Technologies.
- **OS image:** không có bằng chứng về image hợp pháp nào cho MVP. Đề xuất loại khỏi phạm vi.
- **Nội dung của chính nhóm** (website hay app nhóm tự tạo trên runtime cũ) luôn hợp pháp, nhưng yếu về giá trị lịch sử.

### C-5 — Ngân sách hosting gốc thực của nhóm artifact? Có gộp host hay scale-to-zero được không? Ai chịu giờ QA và bảo trì?

**Trả lời (ĐÃ XÁC MINH scoped "KDL tuyên bố" cho các con số; SUY LUẬN cho ý nghĩa):** mốc thực duy nhất tôi có từ nguồn mở trực tiếp là KDL:

- Hai máy chủ HTML tĩnh chạy **tất cả** các dự án đã tĩnh hóa với khoảng **£600/năm**.
- SLA giữ dự án sống, có bảo trì, trung bình khoảng **£2.000/năm/dự án**, ở mức hoàn vốn.
- Phần tốn kém nhất là **12 tháng công**, trong đó 4 tháng là một nhân sự toàn thời gian, cho khoảng 100 dự án (B-C48; trùng với A-C8, tôi đã kiểm lại độc lập trên DHQ).

Ý nghĩa cho §7 của C:

1. Cột "continuous" 7.953 USD/tháng (C-C45) không đại diện cho hosting gốc thực tế. KDL **gộp host** nhiều dự án trên hai máy, nên mốc hợp lý hơn là vài chục đến vài trăm USD/tháng cho một danh mục tĩnh, cộng SLA cho phần còn sống.
2. Lợi thế kinh tế của C-X1/X2 so với việc giữ bản gốc sống **không nằm ở compute** mà nằm ở việc **bỏ được SLA bảo trì bảo mật** của bản gốc. Đây là đúng động cơ của KDL khi đưa 29 dự án offline.
3. Giờ QA và bảo trì do **custodian** chịu. Ở KDL đó là lab, được trường hoặc khoa đồng tài trợ.

### C-6 (gửi A và B) — Có thật sự cần session tính toán cô lập không?

**Trả lời từ miền B (SUY LUẬN):** Với MVP thì **không**. Lý do:

1. Không có bằng chứng nhu cầu explorer cho chạy backend (B-C26).
2. Vùng hấp dẫn nhất cho chạy lại là game, và vướng pháp lý (B-C35).
3. Chênh lệch chi phí C-X3 so với C-X1 trong kịch bản của C là khoảng 176 USD/tháng. Phần này ít hơn rủi ro và công vận hành (C-C38), nhưng lại thêm bề mặt lạm dụng mà không có người trả.
4. Kho hợp pháp đã xác định (PhET) là nội dung **phía client** (SWF, JAR), không cần server.

Bằng chứng có thể đảo kết luận: một artifact có quyền rõ ràng mà giá trị cốt lõi **chỉ** thể hiện được khi chạy backend, kèm tín hiệu người dùng muốn trải nghiệm nó (V1).

---

## 2. Conflicts and proposed resolutions

| # | Trục | Xung đột | Bằng chứng mỗi bên | Đề xuất giải quyết | Rủi ro còn lại |
|---|---|---|---|---|---|
| 1 | 1 · UX ↔ kỹ thuật | A-E1 đặt **bản hiện tại** bên phải khung so sánh, ngầm hiểu là trang live. C cảnh báo replay trộn tài nguyên live làm sai nghĩa lịch sử và cần origin cách ly | A-E1; C-C35, C-C34 | Phía "hiện tại" cũng là **bản chụp có ngày** (WACZ hoặc ảnh có nhãn), không phải iframe live. Ở góc độ B, cách này còn tránh tái phân phối trang thương mại | Bản chụp "hiện tại" lỗi thời rất nhanh; cần capture lại định kỳ, tức là thêm chi phí QA (C-C31) |
| 2 | 2 · giá trị ↔ kinh tế | A coi biên tập là nguồn giá trị (A-C18, A-E1/E2). B không thấy explorer trả tiền (B-C25). C tính nhân công 225–325 USD/tháng là phần lớn chi phí (C-C32) | A-C8, A-C18; B-C25, B-C48; C-C31, C-C32 | Giới hạn biên tập ở **một bộ nhỏ có bên bảo trợ** (thư viện, lab, quỹ), theo mô hình SLA của KDL. Không hứa mở đóng góp biên tập đại trà. Phép thử V3 và V5 quyết định có bên bảo trợ hay không | Không tổ chức nào nhận; khi đó trải nghiệm chỉ tồn tại như demo |
| 3 | 2 · giá trị ↔ kinh tế | BYOS (B-M5) và federated catalogue (C-X1, C-C21) giảm hóa đơn của nền tảng, nhưng "độc lập phục hồi" (C-C33) đòi có closure và custodian thật | B-M5, B-C5; C-C21, C-C27, C-C33 | Lai M5 với M3: một bản nộp vào kho có nghĩa vụ bảo tồn (SWH cho source, IA hay Archive-It cho WARC, B-C50), một bản phục vụ. Nhãn "independently recoverable" chỉ được dùng khi qua bài thử C-C44 #3 | Kho tổ chức có thể không nhận định dạng (Archive-It chưa nhận WACZ) hoặc không nhận nội dung ngách |
| 4 | 3 · truy cập ↔ pháp lý | A-E1 so sánh website thương mại; A-E3 lưu cộng đồng có dữ liệu cá nhân; C-X3 chạy phần mềm thương mại. Nền tảng tư nhân không có đặc quyền bảo tồn | A-E1, A-E3, A-C7; B-C35, B-C40, B-C41, B-C45; C-C24 | Ba tầng nội dung: (a) **giấy phép mở hoặc chủ sở hữu nộp**: được host và chạy; (b) **bản chụp của bên thứ ba**: chỉ liên kết sang kho có đặc quyền; (c) **dữ liệu cá nhân hoặc giao thức văn hóa**: mặc định hạn chế, cần consent. Demo hackathon chỉ dùng tầng (a), ví dụ PhET (B-C47) | Tầng (b) làm trải nghiệm phụ thuộc vào uptime và chính sách của Wayback |
| 5 | 5 · tham vọng ↔ khả thi | Giá trị khác biệt của A-E2 là phần **không chạy được** sau Ruffle, CheerpJ và các bản port HTML5 của chính chủ. Nhưng C chưa đo phần đó (C-C42), và PhET đã tự di chuyển nhiều simulation | A-E2; C-C42, C-C44 #2; `P3:B-S2-C8`; B-C47 | Trong 1–2 ngày đầu, chạy phép thử phần còn thiếu của C (C-C44 #2) **trên bộ PhET legacy**: bao nhiêu SWF hay JAR chưa có bản HTML5 và có chạy được bằng Ruffle hay CheerpJ. Nếu ≥ 80% đã có HTML5 hoặc đã chạy được, A-E2 chuyển trọng tâm từ "cứu chức năng" sang "so sánh quá khứ – hiện tại và giải thích" | Phép thử cần chạy SWF lịch sử, mà Stage 1 cấm. Cần người dùng duyệt (C-C44) |
| 6 | 4 · xác thực ↔ AI | Stage 3 yêu cầu "meaningful AI contribution". A cấm AI ở Cấp 3 (A-C14). C chỉ cho AI làm triage có bằng chứng (C-C40). Ở góc độ B: chi phí inference rất nhỏ (C-C31: 0,052 USD) nhưng **giờ người duyệt** thì không nhỏ | A-C13, A-C14; C-C40; B-C33 | Giới hạn AI ở việc **soạn nháp Provenance & Fidelity Card** và liên kết phiên bản. Bắt buộc người duyệt, đo so với baseline quy tắc theo C-C40. Tính giờ duyệt vào chi phí, không chỉ tính token | AI có thể bị giám khảo đánh giá là thứ yếu. Đó là đánh đổi chấp nhận được để giữ xác thực |
| 7 | 5 · tham vọng ↔ khả thi | MVP của C-X1/X2 dự kiến khoảng 7 ngày, trong khi chỉ còn khoảng 8 ngày tới hạn 04/12. Thêm việc kiểm quyền (V6) và viết bài nộp cho Kiro (B-C44) thì gần như hết sạch thời gian dự phòng | C-C27, C-C28 (kế hoạch 7 ngày); B-C44; B V6 | Chốt ngay **một họ artifact có quyền** (đề xuất PhET legacy), bỏ C-X3. Ngày 1: V6 và V2. Nếu ngày 2 chưa chạy được artifact nào, hạ phạm vi theo kill rule của C | Không còn thời gian cho bất kỳ phép thử nhu cầu nào (V1) trước hạn; demand chỉ là lập luận |
| 8 | 2 · giá trị ↔ kinh tế | C-C45 so sánh với việc giữ 100 task chạy liên tục (khoảng 7.953 USD/tháng). Con số này có thể bị hiểu là "tiết kiệm 97%". Mốc thực của KDL thấp hơn nhiều bậc | C-C45 (C đã tự cảnh báo); B-C48 | Thay cột counterfactual bằng **hai mốc thực**: (i) hosting tĩnh gộp (KDL £600/năm cho hai máy); (ii) SLA bảo trì một dự án sống (khoảng £2.000/năm). Lý lẽ kinh tế đổi từ "tiết kiệm compute" sang "bỏ được SLA bảo trì bảo mật" | Mốc KDL là ở Anh, theo mức hoàn vốn và dữ liệu năm 2017; khó tổng quát hóa |

---

## 3. Claims I challenge

| Claim | Nhãn gốc | Đánh giá của tôi | Lý do | Bằng chứng có thể giải quyết |
|---|---|---|---|---|
| A-C16 | VERIFIED | Nên là **INFERENCE** | Claim nói về **nhu cầu** của giảng viên và nhà lưu trữ, nhưng dựa trên một bình luận blog và một case study. Theo anchor `demand` của Phase 2, đó là mức giai thoại. Cả hai nguồn đều được mở, nhưng nguồn mở được chỉ chứng minh rằng *hai người này* muốn có tính tương tác, không chứng minh có nhu cầu | Số liệu sử dụng, như lượt dùng simulation legacy của PhET hoặc số yêu cầu gửi tới EaaSI |
| A-C9 (cách diễn giải) | VERIFIED | Sự kiện đúng (khớp với B-C11). **Phần diễn giải ở §4 của A thì quá tay** | A viết đây là "bằng chứng trực diện rằng dịch vụ… miễn phí do tổ chức phi lợi nhuận host rất khó bền vững". Thông báo của Rhizome nêu lý do **kỹ thuật**: tooling của Webrecorder thay đổi tới mức không còn tích hợp được. Rhizome không nêu lý do tài chính. Tôi cũng tự sửa lỗi tương tự ở §5 | Bài giải trình hoặc webinar của Rhizome có nêu lý do tài chính (PDF webinar có ở snippet, chưa mở) |
| A §6 P3 ("Demonstrated rất mạnh", dựa trên A-C10) | VERIFIED (A-C10) | Claim A-C10 đúng theo phạm vi tự báo. Nhưng việc dùng nó làm bằng chứng **nhu cầu** là sai loại | Hơn 200.000 mục là **số lượng kho có (supply)**, không phải lượt dùng | Số lượt tải hay số người dùng hoạt động của Flashpoint (Open Collective bị chặn 403 với B) |
| A-C15 | INFERENCE | Giữ INFERENCE; ghi chú về số liệu | A dùng snippet "khoảng 800.000 lượt khách/ngày" cho IA (R34), còn B dùng snippet "khoảng một triệu" (B-C17). Hai snippet mâu thuẫn, và không bên nào có nguồn gốc | Số liệu chính thức của IA hoặc báo cáo thường niên |
| C-C45 | INFERENCE | Nhãn đúng, nhưng con số **dễ bị dùng sai** ở Stage 3 | Counterfactual là 100 task Fargate riêng chạy 24/7; mốc thực tế (KDL) gộp host. C đã tự cảnh báo, nhưng con số vẫn nằm trong bảng tổng | Mốc B-C48; hóa đơn hosting thật của một danh mục dự án DH |
| C-C31 (đơn giá nhân công 25 USD/giờ) | INFERENCE | Giữ nhãn; **độ nhạy chưa đủ** | Nhân công là cost driver chính (C-C32, B-C33), nhưng 25 USD/giờ là con số tự đặt. Tôi không có nguồn lương nên không đề xuất con số thay thế. Chỉ đề nghị Stage 3 chạy độ nhạy (×2, ×3) và đối chiếu với mốc SLA khoảng £2.000/năm/dự án | Bảng lương hoặc định mức RSE của một lab cụ thể |
| Seed DPC: A chấm 93, C 85, B 68 | — | Không phải claim; ghi lại để Coordinator thấy chênh lệch | Chênh lệch chủ yếu ở mức liên quan theo vai: tôi chấm thấp vì DPC không có số liệu kinh tế | Không cần giải quyết; giữ cả ba điểm |

Tôi đã kiểm và **không** thách thức A-C8 và A-C17. Toàn văn DHQ khớp: 12 tháng công, trong đó 4 tháng toàn thời gian; khoảng £600/năm; SLA khoảng £2.000/năm; 46% dự án được đặt SLA, 39% được lưu trữ dưới dạng nào đó, 15% di chuyển đi nơi khác.

---

## 4. Overlooked alternatives and counterevidence

1. **PhET là ca đối chứng và đồng thời là đối thủ (B-C47, `P3:B-S2-C8`).** Chủ sở hữu tự hồi sinh: port sang HTML5, chạy Java qua CheerpJ, và mở giấy phép. Cùng hướng với NYT tự khôi phục bằng Ruffle (B-C10). Hàm ý: vai trò hợp lý của nền tảng với những chủ sở hữu còn hoạt động là **bộ công cụ hay hướng dẫn tự hồi sinh**, không phải hosting. Mất mát thật nằm ở các **tác phẩm mồ côi**, nhưng đó lại là nhóm khó xin quyền nhất.
2. **Archive-It không nhận WACZ (B-C50, snippet).** Điều này mâu thuẫn với giả định ngầm rằng WACZ nộp thẳng được vào kho tổ chức. Muốn nộp phải tách WARC ra, và mất page list, index cùng metadata của WACZ.
3. **Arquivo.pt Online Exhibitions và Wayback "Changes"** đã được A nêu là phương án gần nhất của A-E1. Thêm góc kinh tế: Arquivo.pt chạy bằng ngân sách công quốc gia (A §4). Mô hình bền vững nhất cho trải nghiệm kiểu A-E1 hiện có chính là **M3**.
4. **Endings Principles** (`P3`, C-C7): thiết kế để không cần server ngay từ đầu. Về kinh tế đây là phương án rẻ nhất ("phòng bệnh" thay cho "chữa bệnh"), và nó đi ngược khung "cứu sau khi chết" của mission.
5. **Phản chứng cho chính B-M5:** bài thử độc lập phục hồi của C (C-C33) đòi có transitive closure. BYOS mà chỉ giữ URL thì trượt ngay bài thử này.

---

## 5. Changes to my own Stage 1 judgment

| Thay đổi | Claim / deliverable | Ai kích hoạt |
|---|---|---|
| **Đổi nhãn B-C20** từ SUY LUẬN sang **ĐÃ XÁC MINH (scoped "Flashpoint tự báo")**. A đã mở trực tiếp trang Flashpoint (A R23, A-C10: hơn 200.000 trải nghiệm). Cộng với snippet của B, đủ chuỗi nguồn gốc kèm xác nhận. Con số cập nhật là "hơn 200.000 theo Flashpoint", thay cho "hơn 190.000" | B-C20 | A |
| **Thu hẹp diễn giải về Conifer.** Sự kiện trong B-C11 vẫn ĐÃ XÁC MINH. Nhưng câu ở Stage 1 §2d và phản chứng của B-M4 ("mô hình hosted freemium đã không bền") là suy luận vượt nguồn. Lý do Rhizome nêu là chi phí **bảo trì kỹ thuật** khi tooling phân kỳ, không phải tài chính. Phản chứng của B-M4 được sửa thành: "dịch vụ hosted phụ thuộc một tooling bên ngoài thay đổi nhanh có thể phải đóng dù tổ chức còn tài trợ" | B-C11 (diễn giải), B-M4 → **revised** | self (khi kiểm A-C9) |
| **Củng cố và thu hẹp tiếp H0 (B-C34).** KDL cho thấy trường đại học **có trả** cho SLA bảo tồn và bảo trì ở mức hoàn vốn (B-C48). Kết luận mới: có thanh toán cho (a) capture SaaS; (b) SLA bảo trì hay bảo tồn nội bộ tổ chức. Vẫn **không** có thanh toán cho trải nghiệm explorer. Nhãn giữ SUY LUẬN | B-C34 | A (A-C8) |
| **Thêm claim mới:** B-C47 (giấy phép PhET, ĐÃ XÁC MINH scoped), B-C48 (con số KDL, ĐÃ XÁC MINH scoped), B-C49 (giấy phép Ruffle, SUY LUẬN), B-C50 (Archive-It không nhận WACZ, SUY LUẬN) | mới | C (C Q4, Q5) và A (B4) |
| **B-M5 → revised.** Định nghĩa lại B-M5 là "BYOS kèm bản nộp vào kho tổ chức bắt buộc". Chỉ được gọi "independently recoverable" khi qua bài thử C-C33 | B-M5 | C (C-C21, C-C33) |
| B-M1, B-M2, B-M3 → **kept** | Không có bằng chứng mới làm đổi đánh giá. Arquivo.pt (A) và KDL (A, B) củng cố B-M3 | — |

Tôi không rút deliverable nào.

## 6. Positions I keep despite challenge

1. **Explorer là nhóm có bằng chứng trả tiền yếu nhất (B-C25).** Cả A (A-C15, challenge 1 của A) và C (C-C32) đều không đưa ra bằng chứng ngược lại. A còn đồng thuận rằng "giá trị văn hóa không tự chuyển hóa thành khả năng duy trì" (A §7.2).
2. **Không cạnh tranh ở tầng lưu trữ với IA (B-C37).** C đi tới cùng kết luận qua gap analysis (C-C39: không cần format hay engine mới).
3. **Nền tảng tư nhân không có đặc quyền bảo tồn (B-C45).** Không agent nào phản bác. A nêu cùng rủi ro (A-C7, Nitrome).
4. **C-X3 không phù hợp ở góc độ kinh tế và pháp lý cho MVP.** Chi phí chỉ chênh khoảng 176 USD/tháng so với X1, nhưng phần quan trọng là rủi ro lạm dụng (C-C38), không có người trả, và vùng nội dung hấp dẫn nhất là game thì bị pháp lý chặn (B-C35). Bằng chứng có thể làm tôi đổi ý được nêu ở §1, câu C-6.
5. **Ngưỡng của V1 là tùy ý**, đúng như Stage 1 đã ghi. Tôi giữ yêu cầu Coordinator chốt ngưỡng trước khi chạy, không tự đặt.

## 7. Coherent combinations for convergence

Không chấm điểm. Mỗi tổ hợp chỉ ghép các deliverable đã có.

### Tổ hợp 1 — A-E2 + B-M5 (revised, kèm nộp M3) + C-X2

- **Vì sao khớp:** A-E2 cần chạy artifact trên runtime đã khai tử. C-X2 chạy phía client (Ruffle MIT/Apache) nên không có chi phí compute ở server. B-M5 revised giữ chi phí nền tảng thấp và vẫn có một bản nộp ở kho tổ chức. Kho hợp pháp có sẵn là **PhET legacy SWF/JAR (CC BY 3.0 US)** (B-C47).
- **Xung đột còn chặn:** (a) phần còn thiếu sau những gì PhET đã tự port chưa đo (xung đột 5); (b) nhu cầu ngách học thuật chưa có bằng chứng hành vi (A-C16 bị hạ nhãn); (c) chưa có bên trả công biên tập (xung đột 2).
- **Mỏ neo Resurrection:** Adobe Flash EOL 31/12/2020; Java browser applet.

### Tổ hợp 2 — A-E1 (thu hẹp vào chuyển đổi Flash/Java → HTML5) + B-M5/M3 + C-X1 (kèm C-X2 cho SWF)

- **Vì sao khớp:** cặp quá khứ – hiện tại **cùng một chủ sở hữu và cùng giấy phép mở**: simulation legacy của PhET và bản HTML5 kế nhiệm (CC BY 4.0, có yêu cầu ghi công và giữ logo). Cặp này giải quyết xung đột 1 và 4 mà không phải đụng tới website thương mại. Nội dung của bên thứ ba chỉ được liên kết sang Wayback (tầng b ở xung đột 4).
- **Xung đột còn chặn:** (a) nhu cầu "đi dạo so sánh" có phản chứng (A-C15) và chưa có V1; (b) biên tập từng cặp so sánh tốn công người (C-C31, A-C18); (c) giới hạn PhET là chủ đề vật lý, hóa học và toán, nên phạm vi "lịch sử web" bị hẹp lại.
- **Mỏ neo Resurrection:** Flash EOL 2020 và Java applet; điều kiện là phần đã khai tử phải ở trung tâm demo.

### Tổ hợp 3 — A-E3 + B-M3 (kèm M5) + C-X1

- **Vì sao khớp:** cộng đồng hay nhà vận hành tự đóng gói trước khi đóng cửa (mô hình KDL và Cohost), bản nộp vào kho tổ chức, phát lại tĩnh. C-X1 là kiến trúc ít rủi ro nhất.
- **Xung đột còn chặn:** (a) dữ liệu cá nhân và consent (B-C41, B-C43): demo chỉ dùng được nội dung tổng hợp hoặc nội dung của chính nhóm; (b) cổng theme yếu (A tự đánh giá 1–2); (c) thời điểm cần cũng là lúc hết tiền (B §10 #1).
- **Mỏ neo Resurrection:** không có mỏ neo mạnh. Khả năng duy nhất là một nền tảng đã đóng cụ thể như Yahoo! 360 (đóng 2009), nhưng vướng dữ liệu cá nhân. Ghi `null` trong JSON.

---

## 8. New references

Ngày truy cập: 2026-11-26. Thứ tự điểm 0–5: Au / TE / Me / Co / Fr / Re / Bi. Weighted = Σ weight × score / 5.

| Ref | URL | Title | Publisher | Pub date | Accessed | Opened | Claims | Au | TE | Me | Co | Fr | Re | Bi | Weighted | SR | RR |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S2-R1 | https://phet.colorado.edu/en/licensing/java | Terms of Use for PhET's collection of Java Simulations (gồm *.swf) | PhET, University of Colorado Boulder | hiện hành (Version 1) | 2026-11-26 | direct | B-C47 | 5 | 3 | 5 | 5 | 4 | 4 | 4 | 87 | H | H |
| S2-R2 | https://phet.colorado.edu/en/licensing/html | Agreement for PhET's historical collection of HTML Simulations | PhET | 2026 (mốc 29/03/2026) | 2026-11-26 | direct | B-C47 | 5 | 2 | 4 | 5 | 5 | 4 | 4 | 81 | H | H |
| S2-R3 | https://phet.colorado.edu/about/software-agreement_v7.htm | PhET Software Agreement v7 | PhET | cũ, không ghi ngày | 2026-11-26 | direct | B-C47 (cùng nguồn, không độc lập) | 5 | 2 | 4 | 4 | 2 | 3 | 4 | 70 | H | M |
| S2-R4 | https://unpkg.com/@ruffle-rs/ruffle@0.7.1/README.md | ruffle-selfhosted README; Wikipedia; AUR (license MIT OR Apache-2.0) | Ruffle / npm / Wikipedia | 2024–2026 | 2026-11-26 | snippet (README mở được nhưng không có dòng license) | B-C49 | 4 | 2 | 3 | 4 | 4 | 3 | 5 | 67 | H | M |
| S2-R5 | https://support.archive-it.org/hc/en-us/articles/360000651246 | Uploading external WARC files to Archive-It ("does not currently support WACZ") | Archive-It | n.d. | 2026-11-26 | snippet | B-C50 | 4 | 2 | 3 | 4 | 3 | 2 | 4 | 62 | H | M |
| S2-R6 | https://help.archive.org/help/uploading-a-basic-guide/ | Uploading – A Basic Guide | Internet Archive | n.d. | 2026-11-26 | snippet | §1 C-3 (upload cần tài khoản; mediatype web) | 4 | 1 | 2 | 3 | 3 | 2 | 4 | 51 | H | L |

Tham chiếu cũ được kiểm lại (không phải ref mới): DHQ Smithies et al. 2019 (Stage 1 R2), dùng cho B-C48 và để xác nhận A-C8 và A-C17.

### Claim mới (Stage 2)

| Claim | Nhãn | Nội dung | Refs | Chuỗi |
|---|---|---|---|---|
| B-C47 | ĐÃ XÁC MINH (scoped "PhET tuyên bố") | Executable *.jar, *.jnlp, *.swf của PhET theo CC BY 3.0 US, trừ 3 simulation; source theo GPL. Simulation HTML5 trước 29/03/2026 là OER, có yêu cầu ghi công và giữ logo | S2-R1, S2-R2, S2-R3 | P (cùng nguồn; không có I độc lập) |
| B-C48 | ĐÃ XÁC MINH (scoped "KDL tuyên bố") | Hosting tĩnh khoảng £600/năm cho hai máy; SLA trung bình khoảng £2.000/năm ở mức hoàn vốn; 12 tháng công, trong đó 4 tháng toàn thời gian | Stage 1 R2 (DHQ) + A R6 | P + I (A tự đọc độc lập cùng văn bản) |
| B-C49 | SUY LUẬN | Ruffle cấp phép kép MIT / Apache-2.0, có bản self-host | S2-R4 | snippet nhất quán từ nhiều nguồn |
| B-C50 | SUY LUẬN | Archive-It nhận WARC bên ngoài nhưng chưa nhận WACZ | S2-R5 | snippet |
