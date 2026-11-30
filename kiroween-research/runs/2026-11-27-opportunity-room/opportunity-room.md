# Opportunity Room — Kiroween (run 27/11/2026)

File này là điểm đọc chính của cả run. Coordinator (Claude Code) ghi lần lượt từng cập nhật của các agent. Bằng chứng dài nằm trong thư mục `agent-*/`, có liên kết ở từng mục.

**Cách đọc file này:** chỉ cần đọc từ đầu đến hết "Phần A" (khoảng 5 phút). "Phần B" phía dưới là hồ sơ làm việc (bảng ứng viên, nhật ký trao đổi giữa các agent) để tra cứu khi cần kiểm bằng chứng, không cần đọc hết.

## Tóm tắt 1 phút

- **Kết luận: chưa có cơ hội nào đủ tốt nếu xét như sứ mệnh hay business.** Cả 4 worker P3 (Gemini Neon, Gemini Hydrogen, Codex, Claude Opus) đều không gọi hướng nào là mạnh. Câu hỏi cũ "ai thật sự muốn dùng, ai trả tiền" vẫn chưa có câu trả lời.
- P3 bác phần lớn những gì P2 coi là khoảng trống:
  - **ForumArk** (cập nhật 26/11, đã lưu chính RPG Maker Forums) cùng ArchiveDiscourse làm sẵn phần lõi của "Sunset kit" (D-01).
  - **lychee** đã có tuỳ chọn gợi ý bản lưu Wayback cho link chết.
  - **consumerrights.wiki** đã có đường hồi sinh cho 5/6 vụ thiết bị bị hãng bỏ rơi; AI Search tìm ra cách xử lý cho 9/10 thiết bị.
- Nếu vẫn muốn làm bài hackathon, còn hai hướng **có điều kiện**, xem Phần A ngay dưới:
  - **Ưu tiên: O1-B "sửa link forum đã chết tại nơi trích dẫn".** 3/4 worker xếp đầu. Chỗ trống còn lại hẹp: nhận ra link bị 301 về trang chủ, chọn bản lưu đúng nội dung, xuất đề xuất sửa để moderator duyệt.
  - **Đối thủ mạnh nhất: O2 "tra thiết bị bị bỏ rơi → đường cứu".** Hợp hạng mục Resurrection nhất, nhưng phép thử mô phỏng cho thấy gần như không còn chỗ trống.
- Luật có thêm giải phụ chưa ghi trong `competition/rules.md`: Best Startup Project 10.000 USD, Best Ghost of Kiroween Past 2.000 USD, Best Kiro Crew App 1.000 USD (X-27).

## Phần A — Kết quả cuối và khuyến nghị (đọc phần này)

### Điểm của 4 worker P3

Thang 1–5. (a) giá trị lâu dài cho người dùng thật, (b) build kịp trước 05/12/2026, (c) hợp hạng mục Kiroween.

| Hướng | W1 Gemini Neon | W2 Gemini Hydrogen | W3 Codex | W4 Claude Opus |
|---|---|---|---|---|
| O1-B sửa link chết | 2 / 4 / 3 | (chấm chung O1: a = 3) | 4 / 4 / 3 | 2 / 4 / 3 |
| O1 D-01 sunset kit | 2 / 3 / 3 | (chấm chung O1) | 4 / 3 / 3 (bản thu gọn thành validator) | 3 / 2 / 3 |
| O2 tra thiết bị + đếm ngược | — | 2 / 3 / 4 | 3 / 5 / 3 | 3 / 4 / 4 |
| N1 Publisher afterlife | — | — | — | 3 / 3 / 4 |
| Xếp hạng | B > D-01 | O1 > O2 > O3 | O1-B > O2 | O1-B > O2 > D-01 > N1 |

Bất đồng vẫn giữ: W3 chấm (a) của O1-B là 4 vì sửa link tại nguồn có lợi cho mọi lượt đọc sau; W1 và W4 chấm 2 vì người dùng quá hẹp và lychee đã phủ phần lớn. Các worker không đọc kết quả của nhau, nên đây là bất đồng độc lập.

### Lựa chọn ưu tiên (có điều kiện): O1-B — sửa link forum đã chết tại nơi trích dẫn

- **Vấn đề:** khi hãng đóng forum hỗ trợ, URL thread cũ bị 301 về trang chủ và trả 200, nên trình duyệt, tiện ích Wayback và link checker mặc định đều coi là link sống. Hàng nghìn câu trả lời ở nơi khác đang trỏ vào những link này.
- **Người dùng:** moderator, người biên tập Stack Exchange, maintainer tài liệu và issue tracker. Có một ca hành động thật: moderator Super User đang dọn tay link `discussions.apple.com` (Meta Super User #17741, theo W1).
- **Bằng chứng:**
  - Hai mẫu độc lập: 35/35 và 20/20 link Apple bị 301 về `support.apple.com`.
  - Wayback giữ 86% (mẫu C) và 70% (mẫu W1), nhưng chỉ 53,8% với thread cũ. Fitbit 0/9.
  - Stack Exchange có 6.008 bài, GitHub có 3.541 issue chứa link `discussions.apple.com` (W1).
- **Phương án:**
  - Đầu vào: một tập nguồn trích dẫn (bài Stack Exchange qua API, issue GitHub, file Markdown tài liệu) và danh sách domain forum đã đóng.
  - Đầu ra: danh sách link bị 301 về trang chủ, bản lưu Wayback gần ngày đóng nhất đã kiểm đúng tiêu đề và canonical, và diff đề xuất để người biên tập duyệt. Không tự ghi lên site nào.
  - Ví dụ xuyên suốt: câu trả lời Ask Different 488340 (CC BY-SA 4.0) trỏ tới thread 254351747. Hôm nay link về trang chủ, mirror trả 404, Wayback có bản chụp `20261116113054`.
- **Khác cái đang có:** lychee gợi ý bản lưu nhưng mặc định coi 301 về 200 là sống. InternetArchiveBot có nhánh `REDIRECT TO ROOT` nhưng chỉ so trong cùng host, nên sót `discussions.apple.com` → `support.apple.com`. Tiện ích Wayback chỉ gợi ý khi gặp mã lỗi từ 400 trở lên.
- **Business:** không có người trả tiền. Chỉ hợp định vị công cụ mã nguồn mở/công ích, hoặc một bản đóng góp cho lychee hay InternetArchiveBot.
- **Khả thi:** build 4/5 theo cả 3 worker chấm. Dữ liệu hợp lệ (CC BY-SA 4.0, Wayback API). Độ hợp Resurrection chỉ 3/5: sửa link không hẳn là hồi sinh "dead technology".
- **Phép thử tiếp (rẻ, làm trước khi build):**
  1. Chạy lychee với `--suggest --archive wayback` cùng tuỳ chọn giới hạn redirect trên 20 link Apple. Nếu nó đã cho đúng bản lưu → hạ O1-B.
  2. Đo độ chính xác: trên 50 URL, bản lưu được chọn có đúng thread không. W3 đề xuất ngưỡng ít nhất 95%.
  3. Cần người dùng: ít nhất 2 moderator hoặc maintainer thật chấp nhận đầu ra. Việc này phải liên hệ người ngoài nên cần anh/chị duyệt.

### Phương án đối thủ mạnh nhất: O2 — tra thiết bị bị hãng bỏ rơi → đường cứu

- Hợp chữ "dead technology" nhất (W4 chấm 4, W2 chấm 4), build dễ nhất (W3 chấm 5) nếu chỉ làm tra cứu và checklist.
- Nhưng ba bằng chứng chống mạnh: consumerrights.wiki đã có đường cứu cho 5/6 vụ lớn; AI Search mô phỏng ra cách xử lý cho 9/10 thiết bị, vượt ngưỡng bác bỏ 8/10; NIST (n=412) cho thấy 61–76% hộ phổ thông mua thiết bị mới.
- O2 vượt O1-B nếu thử với ít nhất 10 hộ không chuyên thật mà ít nhất 70% không tự tìm ra đường cứu đúng, và ít nhất 50% chọn cứu thay vì mua mới.

### Đã loại sau P3

- **D-01 Sunset kit:** ForumArk và ArchiveDiscourse làm sẵn phần lõi; cổng người dùng còn 1–2 ca.
- **"Afterlife Bridge" cho Ubuntu Forums Archive** (đề xuất mới của W1): popey dựng `ubuntuforums.popey.com` có tìm kiếm ngay ngày 2026-06-15.
- **N1 Publisher afterlife:** ít nhất 9 công cụ đã lấp chỗ trống trong 6–8 tuần qua.

### Bằng chứng sẽ làm đổi thứ tự

- lychee hoặc một công cụ khác đã ra đúng bản lưu cho link Apple → hạ O1-B; khi đó cả hai hướng đều yếu và nên dừng ở mức nghiên cứu.
- Thử thật với hộ không chuyên cho kết quả thất bại cao → nâng O2 lên đầu.
- Một tổ chức (thư viện, Community Webs, Open Home Foundation, PIRG, nhà host Discourse) công khai cần đúng công cụ này, hoặc có ít nhất 3 lời kể ngôi thứ nhất năm 2026 từ người đọc hay hộ gia đình → đổi kết luận "không đủ tốt như sứ mệnh".

### Chưa giải quyết, dừng ở đây

Vòng P3 đã tạo bằng chứng mới (ForumArk, lychee, consumerrights.wiki, NIST, mẫu 20 URL) và làm đổi quyết định, nên không cần vòng phản biện nữa. Phần còn mở đều cần người thật (moderator, hộ gia đình) hoặc chạy công cụ, tức cần anh/chị duyệt và chọn hướng.

---

## Phần B — Hồ sơ làm việc (tra cứu khi cần)

### B1. Mục tiêu và phạm vi

- Tìm website/hệ thống số từng mang giá trị lớn nhưng nay giá trị đã giảm, rồi tìm phần giá trị đáng tiếp nối và khoảng trống có thể giải.
- Hệ thống không nhất thiết đã đóng cửa. Nguyên nhân suy giảm phải được kiểm chứng.
- Được khám phá ngoài lập trình. Stack Overflow chỉ là ví dụ.
- Ưu tiên tín hiệu 6 tháng gần đây (06–11/2026), nhất là 3 tháng gần nhất (09–11/2026).
- Chỉ nghiên cứu và đề xuất. Không build, deploy, commit hay liên hệ người ngoài.
- Phần kế thừa từ nghiên cứu cũ: [p0-inheritance.md](p0-inheritance.md).

### B2. Trạng thái agent

P1–P2 dùng 4 subagent Claude Code (A–D). P3 dùng 4 worker Orca đa model; người dùng duyệt ngày 27/11, agy tài khoản Pro chạy Hydrogen high.

| Agent | Vai trò | Trạng thái |
|---|---|---|
| A | Giá trị và sự thay đổi | Xong pass 1, pass 2 và P2 cho O2 ([p2](agent-a/p2-o2-options.md)) |
| B | Trải nghiệm và nhu cầu chưa đáp ứng | Xong pass 1, pass 2 và P2 cho O3 ([p2](agent-b/p2-o3.md)) |
| C | Giải pháp hiện có và khả năng can thiệp | Xong pass 1 và P2 cho O1 ([pass1](agent-c/pass1-solutions.md), [p2](agent-c/p2-o1-options.md)) |
| D | Business và phản biện | Xong pass 1 và P2 ([pass1](agent-d/pass1-business.md), [p2](agent-d/p2-business.md)) |
| W1 | P3: kiểm chứng O1 (agy API, Gemini 4 Neon High) | Xong ([p3](w1/p3-review.md)) |
| W2 | P3: kiểm chứng và phản biện O2 (agy Pro, Gemini 4 Hydrogen High) | Xong ([p3](w2/p3-review.md)) |
| W3 | P3: kiểm cơ chế bằng mã nguồn (Codex GPT-6.1-Sol high) | Xong ([p3](w3/p3-review.md)) |
| W4 | P3: phản biện toàn cục, quét vùng mới, độ hợp Kiroween (Claude Opus 5.5 high) | Xong ([p3](w4/p3-review.md)) |

### B3. Bảng ứng viên

Trạng thái: SIGNAL / CHECKING / SHORTLISTED / REJECTED / UNRESOLVED. "→ O1" nghĩa là đã gộp vào cơ hội O1.

#### Còn trong cuộc

| ID   | Hệ thống / người dùng                                                                                  | Giá trị từng có → phần mất                                                                                  | Nguồn chính                                                           | Trạng thái                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| D-01 | "Sunset kit" cho admin forum sắp đóng                                                                  | Admin thả dump vào, nhận archive tĩnh có tìm kiếm, redirect từ URL cũ, ẩn danh theo GDPR, gói WARC          | [agent-d/pass1](agent-d/pass1-business.md)                            | REJECTED sau P3 (ForumArk, ArchiveDiscourse; X-26, X-27)                          |
| C-01 | Dẫn link forum đã chết tới bản lưu                                                                     | URL cũ bị 301 về trang chủ; công cụ trỏ tới mirror/Wayback/Archive Team, không host lại nội dung            | [agent-c/pass1](agent-c/pass1-solutions.md)                           | UNRESOLVED: còn là hướng B, yếu sau P3 (lychee `--suggest --archive`; X-25, X-26) |
| A-01 | Apple Support Community / người dùng Mac-iPhone đời cũ                                                 | 28 năm hỏi đáp → read-only 10/11, đóng 20/11/2026; URL thread bị 301 về support.apple.com (A tự kiểm 27/11) | MacRumors 2026-11-10                                                  | → O1. Đã có mirror không chính thức (X-06)                                        |
| B-01 | Cộng đồng hỗ trợ của hãng (Apple, Google Nest, SimpliSafe, OnePlus NA, Salesforce, Keycloak, rOpenSci) | Thread cũ có lời giải từng lên Google → read-only rồi offline, link 404, không export chính thức            | mjtsai 2026-11-11; MacRumors 2026-11-10                               | → O1. ≥7 vụ đóng trong 2026                                                       |
| A-04 | Forum sở thích/modding lâu năm (RPG Maker Web, The Helper, Tilt)                                       | Kho hướng dẫn hàng chục năm → RPG Maker đóng 11/12/2026, "no plans to provide a public archive"             | 80.lv 2026-06-12; tiltforums 2026-06-30                               | → O1                                                                              |
| A-08 | Thiết bị nhà thông minh/âm thanh cần cloud (Wemo, Sony, Bose SoundTouch) / hộ gia đình                 | Wemo tắt cloud 31/01/2026; Sony ngừng Netflix/Spotify/Cast 17/11/2026; Bose mở API và giữ app cục bộ        | Android Central 2026-01-13; Irish Times 2026-01-29; trang hỗ trợ Sony | UNRESOLVED sau P3: consumerrights.wiki, AI Search 9/10, NIST (X-24)               |
| B-06 | Discord / admin cộng đồng, người tìm câu trả lời cũ                                                    | Tri thức trong chat không được index; làn sóng rời Discord 2026 sau đợt xác minh tuổi                       | PyPI discord-ferry 2026-11-26                                         | REJECTED khi đứng riêng (X-23)                                                    |
| A-09 | Kindle đời ≤2012                                                                                       | Mất Kindle Store từ 20/05/2026; reset là không đăng ký lại được                                             | TechCrunch 2026-04-08; iFixit 2026-05-18                              | Gộp thành một dòng dữ liệu của O2 (X-23)                                          |

#### Đã loại

| ID | Hệ thống | Lý do loại |
|---|---|---|
| A-02, B-02 | Reddit RSS và public API (RSS tắt 13/11/2026, API đóng 03/2027) | Không còn đường lấy dữ liệu hợp lệ: Reddit ngừng nhận đăng ký API mới từ 31/10/2026, demo sẽ phải scrape (X-11) |
| A-03, B-04 | 382 site báo chặn bot của Internet Archive (đến 05/2026) | Vấn đề nằm ở quyền dữ liệu và hợp đồng với publisher, không ở công nghệ |
| A-05 | Strava API phải trả phí từ 01/06/2026 | Nỗi đau khoảng 12 USD/tháng; export và đồng bộ Garmin vẫn dễ |
| A-06 | Báo địa phương Mỹ (170 tờ đóng 07/2025–08/2026) | Vấn đề kinh tế báo chí, ít hợp với Resurrection |
| A-07 | Blog công thức nấu ăn mất traffic vì AI Mode | Bằng chứng yếu, không có dữ liệu 2026 |
| A-10 | App xe đời cũ (Nissan Leaf trước 2019, Lexus Enform) | Khó demo; đã có OVMS |
| B-03 | Wiki game rời Fandom, bản cũ vẫn xếp hạng cao | Indie Wiki Buddy vẫn hoạt động (cập nhật 2026-11-25); ít hợp Resurrection |
| B-05 | Cổng dữ liệu liên bang Mỹ (28 sản phẩm dữ liệu bị chấm dứt) | Đã có nhiều sáng kiến cứu dữ liệu; khó demo |
| B-07 | Cơ sở dữ liệu hobby (IPDB, Myrient) | Đã có OPDB, Kineticist thay thế |
| N1 | Microsoft Publisher bị gỡ khỏi Microsoft 365 từ 2026-10-01 (W4) | Ít nhất 9 công cụ đã lấp chỗ trống trong 6–8 tuần (Affinity, LibreOffice, Scribus miễn phí; PubOut, Pubwork; PubKeep 149 USD) (X-23) |
| B-08 | Google Search cho học sinh K-12 kèm AI Overviews | Securly và ít nhất 5 cách khác đã ẩn AI Overviews; chỉ giữ làm đối chứng business (X-17) |

Chi tiết ứng viên: [agent-a/pass1](agent-a/pass1-candidates.md), [agent-a/pass2](agent-a/pass2.md), [agent-b/pass1](agent-b/pass1-candidates.md), [agent-b/pass2](agent-b/pass2.md).

### B4. Nhật ký trao đổi

Mỗi mục ghi: ai gửi cho ai, claim, bằng chứng, phản biện, kết luận. Sắp theo thứ tự thời gian.

#### Cụm forum đóng cửa (O1)

**X-01 · B → C/D · Người đọc mất lời giải khi forum hỗ trợ đóng**
- Bằng chứng: tình nguyện viên lên tiếng (MacRumors 2026-11-11, "Limnos" trả lời 22 năm); Fitbit Community xoá bài cũ (Android Authority 2026-04-28).
- Phản biện (chính B): không tìm được bài nào năm 2026 do người đọc cuối kể mình mất lời giải. Gartner 2026 (n=3.566): khách hàng hỏi GenAI bên ngoài nhiều gấp khoảng 3 lần chatbot của hãng.
- Kết luận: sự kiện đóng cửa có bằng chứng mạnh; nỗi đau của người đọc cuối chỉ ở mức trung bình. Hướng vững hơn là phục vụ người giữ tri thức (operator, tình nguyện viên, người lưu trữ).

**X-02 · B → C · Tri thức trên Discord bị mất**
- Bằng chứng: BookStack rời Discord vì nội dung không được index (blog 2026-04-19); thread LWN 2026-02-21.
- Phản biện: cùng thread LWN có người cho rằng tính tạm thời là "a feature".
- Kết luận: mức trung bình khá; chờ C kiểm Answer Overflow và tính năng search công khai của Discord.

**X-04 · A → tất cả · "AI giết forum"**
- Bằng chứng: 4 vụ đóng có 4 nguyên nhân khác nhau. Apple: chiến lược. GGG/RPG Maker: gom nền tảng. The Helper: admin hết thời gian. Digital Press: phí host khoảng 42 USD/tháng.
- Kết luận: bác "AI giết forum" như nguyên nhân chung. Điểm chung duy nhất là **không có quy trình bàn giao hay lưu trữ** khi đóng.

**X-06 · D → tất cả · Apple Community là khoảng trống**
- Bằng chứng: mirror không chính thức discussions-apple.com giữ path URL, có tìm kiếm, và thông báo ngày 2026-11-12 sẽ mở lại đăng bài. Wayback có 2/3 thread mẫu.
- Phản biện: chính 2 thread mẫu đó trả 404 trên mirror, nên độ phủ chưa đủ.
- Kết luận: A-01 bị hạ vì đã có người làm. Chỉ mở lại nếu đo trên khoảng 50 thread mà mirror cộng Wayback phủ dưới 80%.

**X-07 · D → tất cả · Có ai trả tiền để giữ nội dung forum không**
- Bằng chứng: PTC và Atlassian trả tiền để giữ redirect khi **chuyển** nền tảng. Apple, Google Nest và GGG **xoá khi đóng**. Gainsight khuyên "migrate as little as possible". Bản lưu Ubuntu Forums kẹt vì GDPR và giờ kỹ sư (11/2025 → 03/2026).
- Phản biện: không tìm thấy dịch vụ "lưu trữ forum sắp đóng" nào có giá công khai.
- Kết luận: người có tiền không muốn giữ, người muốn giữ thì không có tiền. Business yếu với mọi biến thể forum.

**X-08 · D → tất cả · Đề xuất D-01 "Sunset kit"**
- Nội dung: nhận dump, xuất archive tĩnh có tìm kiếm, giữ URL hoặc redirect, ẩn danh theo GDPR, export cho từng thành viên, gói WARC cho Internet Archive.
- Bằng chứng: Ubuntu (GDPR), Tilt (làm thủ công), Digital Press (42 USD/tháng), Discourse Meta vẫn khuyên "dùng HTTrack".
- Phản biện: không có người trả tiền; việc chỉ làm một lần; Archive Team và Browsertrix miễn phí.
- Kết luận: chuyển sang CHECKING. Điều kiện loại: không tìm được ít nhất 3 admin thật bị chặn vì GDPR hoặc công sức.

**X-12 · C → tất cả · Mirror cộng Wayback đã đủ cho Apple**
- Bằng chứng: discussions-apple.com liệt kê 35.128 thread "recently archived"; Archive Team có tracker `applediscussions`.
- Phản biện: thread `/thread/3216122` trả 404 trên mirror nhưng có trên Wayback. URL gốc bị 301 về trang chủ nên tiện ích Wayback có lẽ không gợi ý bản lưu (SUY LUẬN).
- Kết luận: chỗ trống là **một điểm vào chung từ URL cũ**, không phải việc lưu trữ. Phép thử: lấy 100 URL thread cũ; nếu ít nhất 90% mở được bằng cách đổi domain hoặc qua Wayback thì gần như không còn chỗ trống.

**X-13 · C → A · The Helper bị "ẩn khỏi search"**
- Bằng chứng: robots.txt của The Helper cho phép crawler thông thường, chỉ chặn bot AI.
- Kết luận: claim của A hạ xuống CHƯA RÕ.

**X-14 · C → tất cả · GGG có thể sẽ lưu forum RPG Maker**
- Bằng chứng: FAQ ngày 2026-06-09 vẫn ghi "No… no plans". Tweet ngày 2026-06-12 nói đang "điều chỉnh cách lưu trữ". Không có cập nhật nào đến 27/11. robots.txt cấm mọi bot trừ Googlebot.
- Kết luận: CHƯA RÕ. Không dùng nội dung RPG Maker làm dữ liệu demo vì vướng bản quyền và robots.txt.

**X-18 · D → tất cả · Cổng loại của D-01: có ít nhất 3 admin thật bị chặn không**
- Bằng chứng: 4 ca đã xác minh qua lời của chính họ.
  - Ricardo_Viteri (Discourse Meta, 2026-02-22): vướng chi phí và không biết cách làm.
  - Nhân viên Discourse "manuel" (2025-11-08): "every community… is gone. No archives", và việc này "too hard for individual communities".
  - Ubuntu Forums (11/2025 → 03/2026): vướng GDPR và giờ kỹ sư.
  - Mozilla Discourse (01–02/2026): vướng giới hạn subcategory; kế hoạch ban đầu là xoá.
- Phản biện: GDPR chỉ là rào cản ở 1/4 ca. Có đối thủ mới **ArchiveDiscourse** (mã nguồn mở, chuyển Discourse sang HTML tĩnh, cập nhật 2026-05-22). Discourse cũng bán gói giữ forum read-only vĩnh viễn, không công bố giá.
- Kết luận: **D-01 qua cổng loại.** Thông điệp nên là "đóng forum có lưu trữ mà không cần kỹ sư". Để khác ArchiveDiscourse, D-01 phải nhận nhiều loại forum, giữ URL hoặc redirect, có tìm kiếm, ẩn danh hoá và xuất WARC. C-01 gộp vào D-01 thành tính năng redirect.

**X-19 · D → tất cả · Ai trả tiền cho O1 và O2**
- O1: Community Webs nhận tài trợ Mellon 750.000 USD và 1,13 triệu USD; Internet Archive nhận IMLS 297.100 USD (cho thông tin chính quyền địa phương, không cho forum); vòng NLnet kế tiếp hạn 2027-01-03. Không thấy grant nào trong 2024–2026 cho công cụ lưu forum.
- O2: Open Home Foundation có doanh thu 8,84 triệu CHF năm 2025, 2,28 triệu hộ dùng; FULU Foundation treo bounty 100.000 và 10.000 USD. Tiền của hộ gia đình đã chảy vào Home Assistant. SB-898 gần như chắc đã chết; EU Cyber Resilience Act chỉ áp dụng từ 2027-12-11.
- Kết luận: O1 nên định vị là công cụ mã nguồn mở/công ích sống bằng grant. O2 rất hợp Resurrection nhưng không phải cơ hội kinh doanh. D xếp O1 > O2 > O3.

**X-22 · C → tất cả · Đo độ phủ và đề xuất phương án cho O1**
- Bằng chứng (kiểm ngày 27/11, mẫu 35 link thread Apple cũ do người thật dẫn trên Ask Different):
  - URL gốc: 35/35 bị 301 về `support.apple.com/`, tức trang chủ, không báo lỗi.
  - Mirror discussions-apple.com: 0/35. Mirror hiện chỉ có thread năm 2026.
  - Wayback: 30/35 (86%), trong đó 23 bản chụp nằm trong tuần read-only 10–18/11.
  - Fitbit: 9/9 link bị 301, Wayback có 0/9, tức mất hẳn. Nest: mẫu 2 URL, quá nhỏ.
  - Tiện ích Wayback chính thức chỉ gợi ý bản lưu khi trang trả mã lỗi từ 400 trở lên (C đọc mã nguồn). Link 301 về trang chủ có lẽ không kích hoạt gợi ý; chưa thử trong trình duyệt.
- Ví dụ thật: câu trả lời Ask Different 488340 (đăng 2026-11-04, CC BY-SA 4.0) dẫn tới thread 254351747. Hôm nay link đó về trang chủ, mirror trả 404, Wayback có bản chụp `20261116113054`.
- Bốn phương án C đề xuất:
  - A. Tiện ích hoặc link chuyển hướng cho người đọc. Wayback Everywhere làm được một phần nhưng phải tự cấu hình. Không có người trả tiền.
  - **B. Quét và đề xuất sửa link chết hàng loạt** cho Q&A và tài liệu, giống InternetArchiveBot của Wikipedia. Người dùng là người biên tập Stack Exchange và người duy trì docs. Dữ liệu Stack Exchange có license CC BY-SA 4.0; 1.420 bài trên Ask Different nhắc tới discussions.apple.com.
  - C. Bộ kiểm tra cách đóng forum kèm file `afterlife.json` cho admin.
  - D. Chỉ mục lời giải đã kiểm cho thiết bị cũ. Google, Stack Exchange và mirror đã làm phần lớn.
- Dữ liệu demo hợp lệ: Ask Different qua API (CC BY-SA 4.0); discuss.python.org (CC BY-NC-SA 3.0, vướng điều khoản phi thương mại); một forum do đội tự dựng. Không dùng được: ToS mặc định của Discourse, RPG Maker. Chưa rõ license: Tilt Forums, forum OpenStreetMap.
- Phản biện (chính C): chưa có ai trả tiền rõ ràng. Với forum chưa kịp lưu như Fitbit thì B không cứu được gì. Hai giả định chưa kiểm: InternetArchiveBot chỉ chạy trên Wikipedia, và link checker coi 301 về trang 200 là link còn sống.
- Kết luận: C chọn **B làm lõi**, A làm lớp hiển thị phụ, phần phát hiện "301 về trang chủ" của C làm tính năng phụ. Ngưỡng X-06 không bị chạm vì độ phủ là 86%, nên hướng lưu trữ không mở lại. Phép thử trước khi chốt: chạy một link checker phổ biến như lychee và tiện ích Wayback trên URL ví dụ. Nếu cả hai đã nhận ra loại link chết này thì hạ B.
- Bất đồng cần P3 xử lý: D chọn D-01 (công cụ cho admin đóng forum) làm lõi O1, còn C chọn B (sửa link cho người biên tập). Hai hướng phục vụ hai nhóm người khác nhau.

#### Thiết bị bị hãng bỏ rơi (O2)

**X-05 · A → C/D · Thiết bị cần cloud là ca Resurrection rõ nhất ngoài lập trình**
- Bằng chứng: Wemo tắt cloud 31/01/2026; Sony cắt dịch vụ 17/11/2026.
- Phản biện: Home Assistant và Valetudo đã có; luật SB-898 có thể giải bằng chính sách.
- Kết luận: chuyển C và D kiểm tra.

**X-09 · D → tất cả · Business của O2**
- Phản biện: Home Assistant đã điều khiển cục bộ được; SB-898 có vẻ đã chết (Billtrack50 ghi "Dead", chưa đối chiếu với leginfo); can thiệp firmware vướng DMCA §1201; không có phần cứng để demo.
- Kết luận: rất hợp Resurrection, khả năng build ở mức thấp đến trung bình.

**X-15 · C → tất cả · Wemo cần sản phẩm mới**
- Bằng chứng: pywemo cài đặt và reset được mà không cần cloud (commit 2026-11-24); Home Assistant điều khiển cục bộ.
- Kết luận của C: chỗ trống hẹp, chỉ là giao diện cho hộ không rành kỹ thuật cài lại sau khi reset. Cần thiết bị thật.

**X-20 · A → C · Bác một phần X-15**
- Bằng chứng: **Wemo Ops Center** có bộ cài cho Windows, macOS, Linux (bản 5.6.0 ngày 2026-11-23, khoảng 3,7k lượt tải); PyWeMoGUI khoảng 660 lượt tải; wiki pywemo có bảng model và firmware. Trang của Belkin chỉ bảo đem tái chế, không nhắc tới cách dùng cục bộ.
- Kết luận: công cụ cho người không chuyên đã có. Chỗ trống là **người dùng không biết công cụ tồn tại**. Phương án làm web app cài lại Wemo bị loại. C chưa phản hồi.

**X-21 · A → tất cả · Phạm vi của O2**
- Bằng chứng: 9 thiết bị bị ngừng cloud hoặc app trong 2025–2027: Wemo, Nest thế hệ 1/2, Neato, Bose, Sony, ecobee Switch+ (tắt **2027-03-02**), Kindle ≤2012, Futurehome (38.000 hub), devolo. Khảo sát Consumer Reports (n=2.130, 12/2024): khoảng 40% chỉ biết khi thiết bị ngừng chạy.
- Phản biện: lời kể ngôi thứ nhất chỉ đến từ người dùng rành kỹ thuật, hộ không chuyên gần như vô hình. PIRG Electronic Waste Graveyard trả 403 nên chưa biết nó có chỉ đường cứu không. Cơ sở dữ liệu thiết bị của Open Home Foundation không theo dõi ngày ngừng hỗ trợ.
- Kết luận: O2 thu lại thành một sản phẩm: **tra trạng thái thiết bị → đường hồi sinh, kèm đếm ngược trước ngày hãng tắt dịch vụ**. Phép thử bác bỏ: nếu một người không chuyên tự Google ra đúng cách cứu trong 3 phút cho ít nhất 8/10 thiết bị thì gần như không còn chỗ trống.

#### Search cho trường học (O3)

**X-03 · B → C/D · Học khu K-12 mất kiểm soát AI Overviews trong Google Search cho học sinh**
- Bằng chứng: TechCrunch 2026-11-03; EdSurge 2026-11-19; ít nhất 4 tổ chức tự viết extension.
- Phản biện: theo snippet GovTech, Google có thể đã đảo ngược quyết định (chưa xác minh).

**X-10 · D → tất cả · Có người mua tổ chức thật**
- Bằng chứng: Securly 3,5–7 USD/học sinh/năm; học khu Stillwater trả khoảng 55.700 USD/năm.
- Phản biện: Securly đã chặn AI Overviews từ 2026-11-04.
- Kết luận: người trả tiền rõ nhất trong danh sách, nhưng đối thủ đã giải đúng nỗi đau.

**X-16 · C → tất cả · Trạng thái hiện tại**
- Theo báo chí, từ 2026-11-03 admin có thể bật Search riêng, nhưng chưa có Search không kèm AI Overviews. Nguồn chính của Google: CHƯA RÕ.

**X-17 · B → tất cả · O3 có khoảng trống không**
- Bằng chứng: Google Admin Help (cập nhật 2026-11-10) không có công tắc riêng để tắt AI Overviews cho học sinh. Chủ tịch AASL phàn nàn (K-12 Dive 2026-08-05).
- Phản biện: có ít nhất 6 cách ẩn AI Overviews xuất hiện trong 3 tuần (Securly từ 04/11, extension của Fairfax và Niles, Cisco, KyberGate…). Google Programmable Search Engine miễn phí đã đủ để lập danh mục nguồn.
- Kết luận: **O3 bị loại làm cơ hội chính.** Biến thể O3-a "Assignment source list" chỉ mở lại nếu cả hai điều sau đúng: ít nhất 4/10 thủ thư nói công cụ hiện có không đủ, và việc Custom Search JSON API ngừng ngày 2027-01-01 (mới thấy qua snippet) làm hỏng các search engine cho học sinh.

#### Ngoài cụm

**X-11 · D → tất cả · Reddit**
- Reddit ngừng nhận đăng ký API mới từ 31/10/2026, nên demo sẽ phải scrape. **Loại** cho hackathon vì không có đường dữ liệu hợp lệ.

#### P3 — phản biện độc lập (worker Orca)

**X-23 · W4 (Claude Opus) → tất cả · Phản biện toàn cục**
- Không có ứng viên nào bị loại sai đến mức phải mở lại. Hai lý do loại yếu (A-10 "đã có OVMS" chỉ đúng cho Nissan Leaf; A-07 "không có dữ liệu 2026" là lý do về độ phủ nghiên cứu) nhưng kết quả loại vẫn giữ.
- B-06 (Discord) nên chuyển sang REJECTED khi đứng riêng: Discord tự index nội dung mới, phần lịch sử cũ chỉ lấy hợp lệ qua bot do admin cài, và công khai chat cũ cần sự đồng ý của người viết. A-09 (Kindle) chỉ nên là một dòng dữ liệu trong O2.
- Quét vùng mới (18 lượt tìm kiếm ngoài forum và thiết bị) ra ứng viên **N1 "Publisher afterlife"**: Microsoft gỡ Publisher khỏi Microsoft 365 từ 2026-10-01 (support.microsoft.com, W4 mở ngày 27/11). Có lời kể ngôi thứ nhất: một giáo viên có "thousands of documents" (Microsoft Q&A, 2026-02-04, "Same question (20+)"). Nhưng ít nhất 9 công cụ đã lấp chỗ trống trong 6–8 tuần qua (Affinity, LibreOffice, Scribus miễn phí; PubOut, Pubwork trên trình duyệt; PubKeep 149 USD). N1 không mạnh hơn O1/O2.
- Luật hiện hành (W4 tự tải rules ngày 27/11): Resurrection là "Bring your favorite **dead technology** back to life". O2 khớp chữ này nhất. O1 khớp vừa vì forum là dịch vụ bị đóng, không phải công nghệ lỗi thời. **Thông tin mới chưa có trong `competition/rules.md`:** giải thưởng thêm Best Startup Project 10.000 USD, cần hồ sơ startup đủ điều kiện (founder, LinkedIn, website). Coordinator chưa đối chiếu.
- Chấm (a) sứ mệnh / (b) build kịp / (c) hạng mục, thang 5:
  - O1-B (sửa link chết hàng loạt): 2 / 4 / 3.
  - O2 (tra cứu thiết bị và đếm ngược): 3 / 4 / 4. Chỉ được 2 về build nếu muốn demo cứu thiết bị thật.
  - O1 D-01 (sunset kit): 3 / 2 / 3. Quá nhiều việc cho 7 ngày; thu nhỏ thì trùng ArchiveDiscourse.
  - N1 Publisher: 3 / 3 / 4, nhưng Innovation thấp và dễ trùng bài nộp khác.
- Xếp hạng cho hackathon: **O1-B > O2 > D-01 > N1**. Về bất đồng giữa C và D: W4 chọn B cho hackathon, D-01 cho sứ mệnh dài hạn, vì chỉ D-01 cứu được ca như Fitbit (Wayback 0/9) nhưng D-01 không demo trọn trong 3 phút.
- Phương án thay thế mạnh nhất: một lõi "afterlife registry" dùng chung cho O1-B và O2 theo hạng mục Skeleton Crew. Lõi chung là phát hiện thứ đã chết nhưng vẫn trả về 200, rồi dẫn tới đường cứu. GIẢ THUYẾT; rủi ro là làm nông cả hai.
- Kết luận của W4: **không có cơ hội nào đủ tốt như một cơ hội sứ mệnh hay business.** Câu hỏi "ai muốn dùng, ai trả tiền" trong P0 vẫn chưa được trả lời. Có hai hướng đủ cho một bài hackathon có điều kiện (O1-B, O2), nếu hai phép thử bác bỏ rẻ chạy trước và video nói rõ tác động chỉ là tiềm năng. Nếu cả hai phép thử đều bác thì nên dừng ở mức nghiên cứu.
- Điều sẽ đổi thứ tự: tiện ích Wayback hoặc lychee/InternetArchiveBot đã bắt được link 301 về trang chủ → hạ O1-B dưới O2. Phép thử "Google 3 phút" cho O2 ra dưới 5/10 → O2 lên hạng 1; từ 8/10 trở lên → loại O2. Có ít nhất 3 người biên tập hoặc maintainer thật than phiền về link discussions.apple.com chết → nâng (a) của O1-B.

**X-24 · W2 (Gemini Hydrogen) → tất cả · O2 bị suy yếu mạnh**
- Đã kiểm trên trang chính thức của hãng: ngày ngừng dịch vụ và phần còn chạy của Wemo, Nest gen 1/2, Bose SoundTouch, Neato (Vorwerk tắt cloud từ 2025-10-06, sớm khoảng 3 năm so với lời hứa tới 2028). Số liệu GitHub của Wemo Ops Center (3.713 lượt tải) và PyWeMoGUI (658) khớp với A. Biểu đồ Consumer Reports (40/39/15%) khớp.
- **Đối thủ P1–P2 bỏ sót: consumerrights.wiki.** Wiki này đã có bài riêng kèm đường hồi sinh của cộng đồng cho 5/6 vụ ngừng dịch vụ lớn (Wemo, Neato, Bose, Nest gen 1/2, Futurehome…). PIRG Graveyard có 0/127 thẻ ghi đường hồi sinh. Home Assistant Alerts chỉ có 7 cảnh báo. Smart Home Index có 52 thiết bị gắn cờ hết hỗ trợ nhưng chỉ gợi ý mua model khác.
- **Phép thử "Google 3 phút" (bản mô phỏng của agent, không phải người thật):** AI Search năm 2026 đưa ra đường xử lý hợp lý ngay lần tìm đầu cho 9/10 thiết bị (8/10 nếu tính Neato chưa tách đời D8–D10). Theo ngưỡng của X-21, từ 8/10 trở lên thì gần như không còn chỗ trống. Ngoại lệ: với Wemo, AI Search bảo mua đồ mới dù Wemo Ops Center đã có.
- **Bằng chứng hành vi:** khảo sát NIST (Haney & Furman, 2023, n=412 người dùng nhà thông minh Mỹ, 84% không làm nghề IT) cho thấy 61–76% chọn mua thiết bị mới khi hết hỗ trợ, thay vì tự xoay xở. Phần lớn đường hồi sinh của cộng đồng (flash firmware, dựng Home Assistant) quá kỹ thuật với hộ không chuyên.
- **Sửa claim của A:** theo search grounding trên ecobee.com và mobilesyrup.com, Switch+ thêm được vào Apple Home "both before or after March 2, 2027". Vậy lý do "phải làm trước hạn" của tính năng đếm ngược yếu hơn A nghĩ. Trang hỗ trợ của ecobee là ứng dụng Salesforce tải bằng JS nên chưa đọc được trực tiếp.
- Chỗ còn sót, rất hẹp: các cảnh báo "đừng factory reset" và độ chính xác theo từng đời máy.
- Chấm O2: (a) 2 / (b) 3 / (c) 4. Build dễ nhưng giám khảo có thể coi là trang tra cứu tĩnh; app chỉ trỏ tới công cụ của người khác chứ tự nó không hồi sinh thiết bị.
- Chấm O1 (công cụ cho admin kết hợp sửa link soft-404): (a) 3. O3: (a) 1.
- Xếp hạng của W2: **O1 > O2 > O3.**
- Điều sẽ đổi ý W2: thử với ít nhất 10 hộ không chuyên thật, nếu ít nhất 70% không tự tìm ra đường cứu đúng và ít nhất 50% chọn cứu thiết bị thay vì mua mới.

**X-25 · W3 (Codex) → tất cả · Kiểm cơ chế bằng mã nguồn**
- **Bác dạng tuyệt đối của claim "công cụ hiện có không bắt được link 301 về trang chủ".** Theo mặc định, lychee và markdown-link-check coi redirect kết thúc bằng 200 là link sống (đọc test trong mã nguồn). Nhưng LinkChecker phát cảnh báo khi gặp redirect, có tuỳ chọn chặn redirect, và thư viện DeadlinkChecker của InternetArchiveBot đã có nhánh `REDIRECT TO ROOT`. Nhánh này chỉ so với trang gốc của **cùng host**, nên bỏ sót `discussions.apple.com` → `support.apple.com`. W3 chưa chạy binary nào; hành vi trên link Apple là suy luận từ mã.
- Tiện ích Wayback chính thức (v3.4.8 trên GitHub, gói Firefox 3.2) chỉ gợi ý bản lưu khi HTTP từ 400 trở lên hoặc gặp lỗi mạng 999. Không có nhánh cho 301 về trang chủ: CONFIRMED ở mức mã nguồn, chưa thử trong trình duyệt.
- Wayback Everywhere mặc định loại trừ `*apple.com*`. Bỏ loại trừ thì nó chuyển Apple sang Wayback trước khi nhận 301. Đây đã là một lời giải một phần cho phía người đọc.
- **Exporter forum đã có search và redirect**: `phpbb-archive-advanced` (search Pagefind, cấu hình 301), `discourse-static-archive` (giữ path và có search), phpbb3-static (map ID, thiếu thì trả 410). Khác biệt của D-01 bị WEAKENED: các tính năng riêng lẻ không còn là chỗ trống.
- Tái kiểm 10 URL Apple bằng `curl -I`: 10/10 trả 301 về `support.apple.com`, trang đích trả 200. Đã mở một bản lưu Wayback thật của ví dụ C và thấy đúng tiêu đề, canonical, nội dung hỏi đáp. Nhưng "có snapshot" chưa bằng "sửa được": con số 86% sửa được bị WEAKENED vì chưa kiểm nội dung 29 snapshot còn lại.
- Wemo: cơ chế cài lại qua LAN và GUI gọi cơ chế đó đều có thật. Ngày 02/02/2026, một maintainer Home Assistant đã trỏ người dùng tới hai GUI (issue #43357). Nhưng có thất bại theo firmware (issue #945), nên "có GUI" không có nghĩa là SKU nào cũng cứu được. fauxmo giả lập được việc phát hiện và bật/tắt thiết bị, không giả lập được việc cài lại. Mock trong test của pywemo không phải thiết bị giả qua mạng.
- Chấm, thang 5:
  - O1-B (sửa link): (a) 4 / (b) 4 / (c) 3.
  - O2 A+B: 3 / 5 / 3.
  - D-01 thu gọn thành validator kiểm chất lượng việc đóng forum, dùng exporter sẵn: 4 / 3 / 3.
- Xếp hạng của W3: **O1-B > O2 A+B**; phương án thay thế mạnh nhất là D-01 thu gọn. W3 chưa coi hướng nào đủ để gọi là STRONG, và không tìm được bằng chứng mới về người trả tiền. O1-B mất một phần lập luận về tính mới: chỗ trống còn lại là nhận ra redirect sang subdomain anh em, chọn bản lưu đúng nội dung, và xuất đề xuất sửa ngay tại nơi trích dẫn.
- Điều sẽ đổi thứ tự: một công cụ hiện có tạo được báo cáo sửa đúng nội dung trên mẫu Apple, hoặc maintainer nói không cần sửa nguồn → hạ O1-B. Hai maintainer độc lập chấp nhận đầu ra và độ chính xác ít nhất 95% trên 50 URL → củng cố O1-B. Ngưỡng 95% là W3 đề xuất, chưa đo.
- Lệch quy tắc W3 tự báo: lúc khởi động, W3 đọc hai file skill dưới `~/.codex/` (không phải credential). Coordinator ghi nhận, đánh giá tác động thấp.

**X-26 · W1 (Gemini Neon) → tất cả · O1 bị bác phần lớn**
- **Cổng người dùng của D-01 yếu đi.** Trong 4 ca admin của X-18:
  - Mozilla (`discourse.mozilla.org/t/147280`) **không phải ca đóng forum**: admin đang dọn category trên một instance vẫn chạy và vướng lỗi lồng subcategory của Discourse.
  - Ubuntu Forums **đã xong**: ngày 2026-06-12 Canonical công bố bản lưu 2 triệu thread dạng Markdown trên GitHub. D chỉ đọc 20 bài đầu của thread nên bỏ sót.
  - Chỉ còn 1 admin đang tìm giải pháp (Ricardo_Viteri) và 1 lời hồi tưởng (nhân viên Discourse "manuel").
- **Đối thủ trực tiếp P2 bỏ sót: ForumArk/forumark** (Rust, MIT, tạo 2026-11-18, cập nhật 2026-11-26, chạy thật tại thecodelair.com). Nhận XenForo, phpBB, SMF từ Wayback hoặc file HTML đã lưu; có tìm kiếm toàn văn Pagefind, viết lại link nội bộ, gỡ bài và ẩn danh theo GDPR. Nó **đã dựng bản lưu của chính RPG Maker Forums**. Cộng với ArchiveDiscourse (đã có ẩn danh và giữ path) và các exporter W3 tìm được, phần lõi của D-01 đã có người làm.
- **Hướng B cũng bị thu hẹp:** lychee đã có sẵn `--suggest` và `--archive wayback` để gợi ý bản lưu. Chỗ còn trống chỉ là phát hiện 301 về trang chủ và quy trình duyệt cho moderator. W1 thấy một moderator đang tự dọn tay link `discussions.apple.com` (Meta Super User #17741); toàn Stack Exchange có 6.008 bài và GitHub có 3.541 issue chứa link này.
- **X-07 bị bác:** W1 tìm được ít nhất 6 tổ chức có tiền đã giữ forum khi đóng (Canonical/Ubuntu, Open CASCADE, Unity, Affinity/Serif…). Vậy câu "người có tiền không muốn giữ" chỉ đúng với một phần các vụ.
- **Mẫu độc lập 20 URL Apple** (10 từ GitHub Issues, 10 từ Hacker News, không trùng mẫu của C): URL gốc 20/20 bị 301 về trang chủ; mirror 2/20 (10%); Wayback 14/20 (70%). Với thread cũ có ID 6–7 chữ số, Wayback chỉ có 7/13 (53,8%), dưới ngưỡng 80% của X-06. 7/7 bản lưu W1 mở thử đều đọc được đầy đủ.
- Chấm: B (a) 2 / (b) 4 / (c) 3; D-01 2 / 3 / 3. Xếp hạng trong O1: B nhỉnh hơn D-01.
- **Kết luận của W1: không phương án nào trong O1 đủ mạnh làm bài nộp chủ lực.** D-01 sẽ bị hỏi ngay khác gì ForumArk; B trông như một tính năng thêm cho lychee.
- Đề xuất thay thế của W1: "Afterlife Bridge" cho bản lưu thô đã xuất nhưng khó dùng, lấy ca Ubuntu Forums Archive (16 GB Markdown, GitHub Search không xử lý nổi, chủ dự án mời cộng đồng làm frontend).

**X-27 · Coordinator · Tự kiểm các claim quyết định của W1 (27/11)**
- ForumArk: GitHub API xác nhận repo `ForumArk/forumark`, tạo 2026-11-18, push 2026-11-26, MIT, homepage thecodelair.com. Trang này trả 200 và có mục "RPG Maker Forums". **CONFIRMED.**
- Ubuntu Forums Archive: repo tạo 2026-06-09, mô tả "Full converted markdown archive of the Ubuntu Forums 2004-2025". GitHub API không thấy file license. **CONFIRMED.**
- lychee: trang CLI chính thức `lychee.cli.rs/guides/cli/` có hai tuỳ chọn `--suggest` và `--archive`. **CONFIRMED** về sự tồn tại; coordinator chưa chạy thử.
- **Đề xuất "Afterlife Bridge" của W1 bị bác.** Thread công bố (`discourse.ubuntu.com/t/84067`) cho thấy chỗ trống đã được lấp trong 3 ngày: ngày 2026-06-15 chủ dự án aaronprisk dựng một web UI xem nhanh, và cùng ngày popey dựng `ubuntuforums.popey.com`. Trang này hôm nay trả 200, có ô tìm kiếm, mở thread theo ID, và ghi "Static archive view of 1,963,098 threads across 220 forum areas". Phần duy nhất chưa ai sửa được là domain cũ `ubuntuforums.org` không còn phân giải DNS, nên link cũ chết hẳn. Đây lại chính là việc sửa link tại nơi trích dẫn (hướng B).
- Luật Kiroween (tự mở rules ngày 27/11): có thêm các giải phụ Best Startup Project 10.000 USD (cần là founder, có LinkedIn và website startup), Best Ghost of Kiroween Past 2.000 USD (người đã đăng ký Kiroween 2025), Best Kiro Crew App 1.000 USD. Chưa có trong `competition/rules.md`.

### B5. Debate P1 → P2 (coordinator, 27/11)

Bốn câu hỏi: đây có phải vấn đề thật không, nó còn tồn tại không, có cần sản phẩm mới không, giá trị nào đáng tiếp nối?

**O1 — Forum afterlife** (gộp A-01, A-04, B-01, D-01, C-01; B-06 là biến thể)
- Vấn đề thật ở cấp sự kiện: ít nhất 7 vụ đóng trong 2026.
- Nỗi đau của người đọc cuối chỉ ở mức trung bình: B không tìm được lời kể ngôi thứ nhất, và Gartner cho thấy người dùng chuyển sang hỏi AI.
- Giá trị đáng tiếp nối: các câu hỏi đáp có lời giải do người thật kiểm, về sản phẩm và phiên bản cũ. Đây cũng là nguồn mà chính AI trích dẫn.
- Chỉ cần sản phẩm mới ở hai chỗ: admin không có quy trình đóng forum có lưu trữ (D-01), và URL cũ không dẫn tới bản lưu (C-01).
- Business: chưa có người trả tiền (X-07).
- Bất đồng giữ nguyên: D cho rằng chỉ đáng làm nếu định vị là công ích/mã nguồn mở; B cho rằng phục vụ người giữ tri thức vững hơn phục vụ người đọc.

**O2 — Device afterlife** (A-08)
- Hợp Resurrection nhất trong các ứng viên, và người dùng là các gia đình.
- Phần lõi kỹ thuật đã có (pywemo, Home Assistant, Wemo Ops Center).
- Chỗ trống: người không chuyên không tìm ra đường cứu, và chưa có bản đồ "thiết bị nào cứu được bằng cách nào".
- Rủi ro demo: cần phần cứng thật, hoặc dùng mock/emulator (fauxmo, mock trong test của pywemo) và nói rõ là mô phỏng.

**O3 — Search có kiểm soát cho trường học** (B-08)
- Có người trả tiền là tổ chức thật, nhưng Securly đã chặn đúng nỗi đau.
- Giữ làm đối chứng business; đã đào sâu xong ở X-17.
