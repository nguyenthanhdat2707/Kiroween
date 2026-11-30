# Agent D: Kinh doanh và red-team (Pass 1)

- Ngày truy cập mọi nguồn: 2026-11-27. Khoảng 34 lượt search/fetch/curl.
- Nhãn: **ĐÃ XÁC MINH** (đã đọc trang nguồn hoặc tự kiểm tra bằng curl) / **SUY LUẬN** / **GIẢ THUYẾT** / **CHƯA RÕ**.
- Nhiều nguồn được đọc qua WebFetch, tức là qua bản tóm tắt của một model nhỏ. Trước khi trích vào bài nộp, cần mở lại bản gốc.
- Trang không đọc được: answeroverflow.com/pricing (429), support.wiki.gg/wiki/Help:Benefits (404), bài "Google Jail" trên weirdgloop.org (404 theo URL đoán; chỉ đọc được qua aggregator zeli.app), automaton-media.com (chỉ lấy được tiêu đề), CDX API của Wayback (429), wiki.archiveteam.org/Apple_Support_Community (404).
- Câu hỏi trọng tâm: **ai dùng, ai trả tiền**. Ở mỗi ứng viên, tôi cố tìm bằng chứng phản bác trước.

---

## Kết luận nhanh (đọc phần này trước)

1. **A-01 (Apple Support Community) đã có người làm đúng ý tưởng "hồi sinh".** Mirror không chính thức "Apple Community Archive" (discussions-apple.com) đã chạy. Mirror giữ nguyên path URL, có tìm kiếm, hiển thị level/điểm của người đăng, và công bố kế hoạch mở lại đăng bài, cho người dùng nhận lại tài khoản cũ bằng "Sign in with Apple" (bài thông báo đề ngày 2026-11-12). **ĐÃ XÁC MINH** (tự curl trang thông báo `/announcements/archive-mirror/`). Ngoài ra, Wayback có snapshot ngày **2026-11-16** cho 2/3 thread tôi thử (Wayback availability API). **ĐÃ XÁC MINH.** Vì vậy, nếu một đội hackathon xây "archive + tìm kiếm cho Apple Community", họ đang cạnh tranh với một sản phẩm đã sống và với Archive Team.
2. **A-04 (RPG Maker) vẫn đúng như mô tả:** FAQ chính thức hiện vẫn ghi "No. There are currently no plans to provide a public archive or backup", ngày đóng 2026-12-11 (JST). **ĐÃ XÁC MINH** (curl thread FAQ, đăng 2026-06-09). Một bài Automaton nói GGG "looking into options for archiving", nhưng tôi chỉ đọc được tiêu đề và FAQ chưa thay đổi, nên tin này **CHƯA RÕ**. Cộng đồng đã tự di cư sang RPG Refuge (rpg-refuge.com, hơn 700 người vào Discord trong 1 tuần) và tuyên bố "archival concerns are covered". Archive Team cũng được cho là đang crawl. Tức là khoảng trống "lưu trữ" đang được lấp. Phần còn trống là "làm cho bản lưu dùng được" (tìm kiếm, gắn phiên bản engine), nhưng chưa có ai được chứng minh là sẽ trả tiền cho việc đó.
3. **Người trả tiền mạnh nhất trong cụm forum là doanh nghiệp đang *di chuyển* community, không phải đang *đóng* nó.** Doanh nghiệp trả tiền thật cho nền tảng community: Discourse Pro 100 USD/tháng, Business 500 USD/tháng (ĐÃ XÁC MINH, discourse.org/pricing). Khách Khoros kể về hóa đơn vượt hạn mức "hundreds of thousands of dollars" (FeverBee 2026-07-01, lời kể, chưa kiểm chứng). Khi *migrate*, họ chi tiền để giữ redirect URL (PTC chuyển sang Gainsight, Atlassian sang Higher Logic; CX Today 2026-10-11). Còn khi *đóng*, họ chọn xóa (Apple, Google Nest, GGG). **SUY LUẬN:** doanh nghiệp đóng community thường không muốn trả tiền để giữ nó. Họ có lý do chủ động để xóa: rủi ro câu trả lời sai mang thương hiệu, GDPR, chi phí kỹ sư. Ubuntu Forums là ví dụ trực tiếp: GDPR và chi phí kỹ sư làm kế hoạch lưu trữ read-only bị kẹt từ 11/2025, đến 2026-03-17 vẫn chưa xong (ĐÃ XÁC MINH, discourse.ubuntu.com).
4. **Mô hình kinh doanh khả thi nhất trong vùng này là "quảng cáo trên lưu lượng tìm kiếm"** (Weird Gloop: "500 million pageviews a month of video game wikis, with like 8 staff"; Answer Overflow: hosting miễn phí, dự kiến có quảng cáo). Mô hình này cần SEO tích lũy nhiều tháng, mà Weird Gloop ghi nhận domain mới bị "Google Jail" tới 1 năm. **Không thể chứng minh trong hackathon 8 ngày.**
5. Reddit RSS (A-02): người dùng có thật, nhưng **không có đường hợp lệ** để giải bằng sản phẩm bên thứ ba. Thị trường dữ liệu Reddit có tồn tại (Data365, Apify...), nhưng đó là B2B scraping, rủi ro ToS cao và không hợp với tinh thần hackathon.

---

## A-01 — Apple Support Community (đóng 2026-11-20)

### 1. Ai hưởng lợi / ai dùng / ai trả tiền
- **Người dùng:** người dùng Mac/iPhone gặp lỗi hiếm, nhất là trên thiết bị và OS cũ; tình nguyện viên lâu năm. Một bình luận mô tả nơi này là chỗ "perfect place to discuss strange edge case problems" (Mulder, bình luận trên mjtsai.com, 2026-11). ĐÃ XÁC MINH là trích dẫn; độ đại diện CHƯA RÕ.
- **Người trả tiền tiềm năng:**
  - *Apple:* đã chủ động đóng và không nói gì về archive. MacRumors 2026-11-19 viết "our understanding" là bài sẽ bị xóa (ĐÃ XÁC MINH). Apple là người trả tiền gần như bằng 0. SUY LUẬN.
  - *Người dùng cá nhân:* không thấy bằng chứng nào cho thấy người dùng trả tiền cho một kho lời giải hỗ trợ Apple. Các lựa chọn thay thế đều miễn phí: MacRumors Forums, r/applehelp, Wayback, mirror. CHƯA RÕ, nhưng nghiêng về không.
  - *Quảng cáo:* mirror discussions-apple.com không nêu cách kiếm tiền (ĐÃ XÁC MINH qua WebFetch). Mô hình quảng cáo trên traffic SEO là khả thi trên lý thuyết, giống Weird Gloop, nhưng lại phụ thuộc vào việc dùng nội dung của người khác. GIẢ THUYẾT.
  - *Grant/archive:* Archive Team là tình nguyện (warrior phân tán; zeli.app tóm tắt, ĐÃ XÁC MINH một phần), không có ngân sách.
- **Bằng chứng chi tiêu thực:** không tìm thấy.

### 2. Chi phí và trách nhiệm pháp lý
- **Thương hiệu:** "Apple" là nhãn hiệu. Một domain kiểu `discussions-apple.com` hay bất kỳ giao diện bắt chước Apple nào đều có rủi ro UDRP hoặc khiếu nại nhãn hiệu. SUY LUẬN, cơ chế phổ biến. Mirror hiện có nêu rõ "not affiliated with Apple". Riêng kế hoạch "Sign in with Apple, nhận lại tài khoản cũ" của họ còn có rủi ro bị nhầm là phishing. SUY LUẬN.
- **Bản quyền:** bài đăng thuộc người dùng, Apple có license. Bên thứ ba re-host thì không có license nào. Nếu ở Mỹ, cần DMCA agent và quy trình takedown. SUY LUẬN.
- **Dữ liệu cá nhân:** có profile, tên hiển thị, đôi khi số serial hoặc email trong bài. Có 8 site ngôn ngữ, trong đó có người dùng EU, nên GDPR áp dụng (yêu cầu xóa). Ngoại lệ "archiving in the public interest" theo Art.17 tồn tại, nhưng một dự án hackathon khó dựa vào. SUY LUẬN, xem thêm Ubuntu bên dưới.
- **Hosting:** "probably hundreds of thousands of posts" là ước tính của một người bình luận (MacRumors 2026-11-11). Dạng text tĩnh thì chi phí thấp, cỡ vài chục USD/tháng. SUY LUẬN.

### 3. Go-to-market
- Kênh vào duy nhất là **link gãy**: blog, Reddit, StackExchange trỏ về `discussions.apple.com/thread/<id>`, nay 301 sang support.apple.com (ĐÃ XÁC MINH bằng curl hôm nay). Ai sở hữu "URL cũ → bản lưu" thì giữ được traffic. Mirror hiện có đã chiếm đúng vị trí này bằng cách giữ path, chỉ cần đổi domain.
- Cửa sổ: thời điểm báo chí chú ý là 10–20/11, **đã qua**. SUY LUẬN.

### 4. Đối thủ / thay thế
- **Apple Community Archive (discussions-apple.com):** có tìm kiếm, duyệt theo chuyên mục, giữ profile/level/điểm, sắp mở lại đăng bài. ĐÃ XÁC MINH qua homepage và trang thông báo (2026-11-12). Lưu ý: 2 thread tôi thử theo path gốc (`/thread/3216122`, `/thread/256203361`) trả **404** trên mirror, nên độ phủ chưa đầy đủ. ĐÃ XÁC MINH (curl). Mirror tự nói "Discussions are still being added".
- **Wayback / Archive Team:** snapshot 2026-11-16 có cho 2/3 thread thử. ĐÃ XÁC MINH (availability API). Khớp với tin Archive Team chạy grab trước ngày đóng. Mức phủ tổng thể CHƯA RÕ.
- **AI chatbot:** rất có thể đã được huấn luyện trên chính nội dung này. GIẢ THUYẾT.
- **Cộng đồng khác:** MacRumors Forums, r/applehelp. **Lựa chọn "không làm gì":** người viết tech uy tín cho là chấp nhận được (xem mục 5).

### 5. Bằng chứng phản bác mạnh nhất
- Adam Engst (TidBITS): "Frankly, I don't think the closing of the Apple Support Community is a great loss." Jason Snell: "These message boards were an embarrassment for Apple." Christina Warren: "almost nothing of value was lost." (mjtsai.com 2026-11-11, có cập nhật tới 2026-11-20.) ĐÃ XÁC MINH là trích dẫn. Đây là ý kiến, không phải số liệu.
- Nguồn AppleInsider (qua Gallagher, mjtsai): Apple "hasn't even been reading those forums for at least the last five years". Điều này cho thấy giá trị với Apple đã thấp từ lâu.
- Nội dung đã được 2 bên lưu (Wayback và mirror). Vậy **dữ liệu không mất hẳn**, phần còn thiếu chỉ là chất lượng tìm kiếm.

### 6. Điều kiện loại bỏ (kill)
- K1: mirror discussions-apple.com hoặc Wayback phủ trên khoảng 80% thread mẫu ngẫu nhiên → không còn gì để "cứu". Có thể kiểm bằng mẫu 50 ID trong pass 2.
- K2: sản phẩm chỉ khác mirror ở chỗ "tìm kiếm bằng AI" → khác biệt không đủ cho tiêu chí Innovation.
- K3: không tìm được người dùng thật nào (dù chỉ vài người trên Reddit hoặc forum) than mất một thread cụ thể sau 20/11.
- K4: phải dùng tên hoặc thương hiệu Apple trong demo thì rủi ro trình bày và pháp lý không đáng.

### 7. Phán đoán (SUY LUẬN)
- (a) Sứ mệnh: **thấp–trung bình**. Đã có người lưu; giá trị bị chính giới chuyên môn đặt nghi vấn.
- (b) Khả năng build trong hackathon: **cao** về kỹ thuật (Wayback có sẵn), nhưng **thấp** về khác biệt.
- (c) Resurrection fit: **trung bình–cao** về câu chuyện. Đối thủ đã kể trước câu chuyện "We saved the Apple Support Community".

---

## A-04 — Forum sở thích/modding đóng cửa (RPG Maker, Tilt, The Helper, Digital Press...)

### 1. Ai hưởng lợi / ai dùng / ai trả tiền
- **Người dùng:** người làm game RPG Maker cần plugin, tutorial, tương thích engine cũ; modder; người sưu tầm.
- **Quy mô RPG Maker:** 45.600 thread, 1,4 triệu bài (nhiều báo trích, 06/2026). Hơn 700 người vào Discord di cư trong 1 tuần (forum.godotengine.org, bài 2026-06-23). ĐÃ XÁC MINH qua WebFetch.
- **Người trả tiền tiềm năng:**
  - *Gotcha Gotcha Games/Komodo:* đã chọn xóa. FAQ (đăng 2026-06-09, kiểm lại 2026-11-27) ghi: "this data will be deleted when the forum closes" (ĐÃ XÁC MINH). Một thread trên RPG Maker Guild (2026-06-12 → 08-12) cho biết nhân viên "lack the authority" để chuyển nội dung, vì đây là vấn đề sở hữu forum giữa Komodo và GGG (ĐÃ XÁC MINH là nội dung thread, chưa phải xác nhận chính thức). Vậy người chủ không trả tiền.
  - *Cộng đồng:* tự host bằng tiền túi. Chi phí ước tính trong thread: XenForo Cloud khoảng 60 USD/tháng; tự host kèm S3 khoảng 400 USD/tháng (godotengine forum 06/2026). ĐÃ XÁC MINH là con số được nêu, chưa kiểm báo giá. Có thảo luận về "finances and monetization" ngày 2026-06-25, chi tiết CHƯA RÕ.
  - *Người bán asset/plugin:* ví dụ Komodo Store có sản phẩm mà thông tin tương thích nằm trên forum (Durant, thread Guild). Đây là người có động cơ kinh tế để giữ nội dung. GIẢ THUYẾT, chưa thấy họ chi tiền.
  - *Tilt Forums:* chủ site tự làm archive tĩnh (HTML/Markdown/JSON), chuyển rulesheet sang GitHub Pages; chi phí hosting được mô tả là "small but have only risen" (tiltforums.com, 2026-06-30). ĐÃ XÁC MINH. Không có ai trả tiền; người vận hành tự gánh.
- **Bằng chứng chi tiêu thực:** chỉ có chi phí tự gánh nhỏ (60–400 USD/tháng). **Không có thị trường dịch vụ "archive forum đóng cửa" có giá công khai.** Search không ra; chỉ có dịch vụ *migrate* sang XenForo từ khoảng 150 USD cho dưới 1 triệu bài (bài quảng cáo trên xenforo.com/community, ngày chưa kiểm) và hướng dẫn DIY bằng HTTrack/grab-site (Discourse Meta). ĐÃ XÁC MINH qua tóm tắt search.

### 2. Chi phí và trách nhiệm pháp lý
- **Bản quyền:** tutorial, sprite, plugin có tác giả riêng. Một người dùng nói không chia sẻ sprite trên nền tảng mới vì sợ bị "repackage and resell" (thread Guild, 08/2026). ĐÃ XÁC MINH. Re-host tệp đính kèm, ảnh, plugin của bên thứ ba có rủi ro takedown cao hơn nhiều so với re-host text. SUY LUẬN.
- **GDPR:** Ubuntu Forums là tiền lệ trực tiếp. Tình nguyện viên đã convert DB nhưng "stymied by GDPR"; Canonical không muốn tốn giờ kỹ sư. Ngày 2026-03-17 nhân viên Canonical nói đang export lên GitHub, chưa có ngày (discourse.ubuntu.com, các bài từ 2025-11-13 đến 2026-04-16). ĐÃ XÁC MINH. Ngay cả chủ sở hữu hợp pháp có ý muốn lưu cũng mất nhiều tháng.
- **License phần mềm:** có thread vBulletin nói archive public cần license thứ hai. ĐÃ XÁC MINH qua snippet; độ chính xác hiện tại CHƯA RÕ.
- **Hosting:** text forum vài GB, chi phí thấp. Tệp đính kèm và ảnh là phần đắt. SUY LUẬN.

### 3. Go-to-market
- Kênh: chính cộng đồng di cư (RPG Refuge, Discord, Save-Point, Guild). Thời điểm: 2026-12-11, **trùng hackathon**. Đây là điểm mạnh duy nhất có thời hạn cứng.
- Cửa sổ đóng nhanh: sau 12/11, sự chú ý giảm. Cộng đồng đã tự tổ chức từ 06/2026 (5 tháng). SUY LUẬN: khi hackathon kết thúc, những gì có thể cứu đã được cứu hoặc đã mất.

### 4. Đối thủ / thay thế
- Archive Team ("crawlers" trên rpgmakerweb, theo snippet), Wayback (homepage có snapshot 2026-11-15; thread chưa kiểm được vì CDX 429), Save-Point, RPG Refuge, RPG Maker Guild chính thức.
- Discord Server Web Pages và indexing (từ 12/2026) xử lý một phần cho nội dung mới (Agent A, GamingOnLinux 2026-10-29).
- AI chatbot cho câu hỏi RPG Maker MV/MZ. Mức đáp ứng CHƯA RÕ.
- Forum vẫn đang online read-only hôm nay (curl 200). Người cần nội dung vẫn tự lưu được tới 11/12.

### 5. Bằng chứng phản bác mạnh nhất
- Tilt: "traffic and discussion here has slowed, to the point where it is now almost non-existent" (2026-06-30). Giá trị đã đi trước khi forum đóng.
- RPG Maker: cộng đồng tự giải quyết, chủ forum mới tuyên bố "archival concerns are covered" (godotengine forum 06/2026).
- Nội dung chủ yếu phục vụ phiên bản engine cũ (VX Ace, MV), có thể đã lỗi thời. Nhu cầu truy vấn thực CHƯA RÕ.

### 6. Điều kiện loại bỏ
- K1: có dump/bản lưu công khai của RPG Maker trước 12/12 (Archive Team WARC hoặc cộng đồng) → phần "lưu" đã xong; chỉ còn lớp tìm kiếm.
- K2: không lấy được dữ liệu hợp lệ để demo. Dùng WARC của Archive Team cho dự án công khai cần xem điều khoản; crawl riêng một forum sắp đóng là hành vi gây tải.
- K3: không có người dùng nào (Discord RPG Refuge, r/RPGMaker) nói cần tìm nội dung cũ sau khi đóng.
- K4: sản phẩm thực chất là "chatbot RAG trên forum dump", không có lý do để người dùng mở nó thay vì ChatGPT.

### 7. Phán đoán (SUY LUẬN)
- (a) Sứ mệnh: **trung bình**. Mất mát có thật và có thời hạn, nhưng người chủ không trả tiền và cộng đồng đã tự lo phần lớn.
- (b) Khả năng build: **trung bình–cao**, nếu dùng được một bản lưu công khai (Tilt JSON là nguồn sạch nhất vì do chủ site phát hành).
- (c) Resurrection fit: **cao**. Forum/BBS, sự kiện ngày 11/12, "hồi sinh" kho tri thức.

---

## A-02 — Reddit RSS (tắt 2026-11-13) và public API (đóng 03/2027)

### 1. Ai dùng / ai trả tiền
- **Người dùng:** người đọc qua RSS reader, mod dùng bot Python, nhà nghiên cứu. Reddit thừa nhận: "If you use RSS for feeds outside of a community you moderate, there is no replacement" (TechRepublic, The Next Web, TechCrunch 2026-09-30). ĐÃ XÁC MINH qua nhiều nguồn tóm tắt.
- **Người trả tiền:**
  - *Người dùng RSS:* có tiền lệ trả tiền cho reader (Unread, Inoreader, NewsBlur đều có gói trả phí; số liệu giá chưa kiểm trong pass này). Nhưng họ trả cho reader, không trả cho "Reddit-to-RSS". CHƯA RÕ.
  - *Doanh nghiệp/nghiên cứu:* có thị trường "Reddit data API" bên thứ ba (Data365, Apify, apiserpent...). Con số "0,24 USD/1.000 call" chỉ do vendor trích, Reddit không công bố. ĐÃ XÁC MINH là có vendor bán. Đây là B2B scraping, rủi ro ToS.
  - *Reddit:* trả tiền cho dev chuyển sang Devvit (1 triệu USD, 1.000 USD/app, hạn 2026-11-30; Agent A). Đây là "người trả" duy nhất có thật, nhưng chỉ trả cho app chạy *trong* hệ của Reddit.
- **Bằng chứng chi tiêu thực cho vấn đề người dùng:** không có.

### 2. Chi phí và trách nhiệm pháp lý
- Bất kỳ cách nào "tạo lại RSS" từ bên ngoài (scrape, dùng token người dùng để tổng hợp) đều đi ngược đúng chính sách Reddit vừa siết. Rủi ro bị chặn hoặc nhận cease-and-desist cao. Chi phí proxy chống chặn cũng tăng. SUY LUẬN.
- Hướng dùng token OAuth của người dùng: tới 2027-01-12 app chưa đăng ký bị cắt, và Reddit đã ngừng nhận đơn từ 2026-10-31. Vậy một app mới **không thể đăng ký API** nữa. ĐÃ XÁC MINH là mốc thời gian (TechRepublic). Hệ quả cho app mới là SUY LUẬN có cơ sở mạnh.

### 3. Go-to-market
- Người dùng tập trung trong cộng đồng feed reader (forum NewsBlur, Inoreader, Unread). Thời điểm di cư là 13/11, đã qua. SUY LUẬN.

### 4. Đối thủ / thay thế
- Bỏ Reddit; Lemmy (có RSS); old.reddit khi đăng nhập; Devvit Discord Relay cho mod; email digest của chính Reddit. Search không tìm thấy workaround nào của Inoreader/NewsBlur/Feedly (ĐÃ XÁC MINH là không tìm thấy, không có nghĩa là không tồn tại).

### 5. Bằng chứng phản bác mạnh nhất
- Không có số liệu về số người dùng RSS. Reddit coi đây là chi phí chấp nhận được. Người dùng có thể dùng app chính chủ khi đã đăng nhập.
- "Hồi sinh RSS" chung chung đã có nhiều sản phẩm (RSS.app, RSS-Bridge, RSSHub). Agent C nên kiểm tra. Các công cụ này cũng đang bị Reddit chặn. GIẢ THUYẾT.

### 6. Điều kiện loại bỏ
- K1: không có đường truy cập hợp lệ cho app mới (đã gần như đúng).
- K2: demo phải scrape Reddit → vi phạm ToS và hủy hình ảnh trước giám khảo.
- K3: nếu chuyển thành "RSS cho mọi nền tảng đóng" thì trùng RSSHub/RSS-Bridge.

### 7. Phán đoán (SUY LUẬN)
- (a) Sứ mệnh: **thấp** với tư cách sản phẩm (không ai trả tiền, không có đường hợp lệ).
- (b) Khả năng build: **thấp** nếu phải dùng dữ liệu Reddit thật một cách hợp lệ.
- (c) Resurrection fit: **cao** về câu chuyện (RSS), **thấp** về khả thi.

---

## B-01 (mô hình chung) — Community hỗ trợ của nhà sản xuất đóng cửa: ai trả tiền để giữ?

Các ca (Agent B): Apple, Google Nest (xóa 2026-06-30, "past posts will no longer be available", Android Authority; ĐÃ XÁC MINH qua tóm tắt search), SimpliSafe, OnePlus, Salesforce, Keycloak, rOpenSci (rOpenSci có blog 2026-02-23).

| Người trả tiềm năng | Bằng chứng | Đánh giá |
|---|---|---|
| **Nhà sản xuất (chủ community)** | Có chi tiền lớn cho nền tảng khi community còn sống: Discourse 100/500 USD/tháng, Enterprise tùy giá (ĐÃ XÁC MINH); Khoros có hóa đơn vượt hạn mức tới "hundreds of thousands" (FeverBee 2026-07-01, lời kể); Gartner: số yêu cầu tư vấn về customer community tăng 33% từ 04/2025 đến 03/2026 (vendor Gainsight trích, chưa kiểm). Khi *migrate*, họ trả tiền để giữ redirect (PTC, Atlassian; CX Today 2026-10-11). Khi *đóng*, họ xóa (Apple, Google, GGG). | SUY LUẬN: người mua có tiền, nhưng **đúng lúc đóng cửa thì họ có động cơ ngược**. Gainsight còn khuyên "migrate as little as possible" vì nội dung cũ làm hại search và AI answer. Đây là phản bằng chứng mạnh: theo chính ngành community, nội dung cũ là *nợ*, không phải tài sản. |
| **Nền tảng forum (Discourse/XenForo/Invision/Gainsight)** | Có dịch vụ migration trả phí (Invision "convert", Communiteq). Không thấy gói "sunset/archive" công khai. Discourse Pricing không nhắc chế độ archive (ĐÃ XÁC MINH). | GIẢ THUYẾT: tính năng "đóng có trách nhiệm" (export tĩnh, redirect, ẩn danh hóa GDPR) có thể là add-on bán cho chủ forum. Chưa có bằng chứng ai mua. |
| **Người dùng cuối** | Không có. Lời khuyên phổ biến là tự in PDF. | Không trả. |
| **Thư viện/archive** | Archive-It (Internet Archive): Basic 500 USD/năm cho 128 GB, 800 USD/năm cho 256 GB (flyer 2022); COPPUL 2,100 USD cho 128 GB (2024–25). ĐÃ XÁC MINH qua tóm tắt search. | Thư viện trả tiền cho *công cụ crawl tổ chức*, cho bộ sưu tập theo nhiệm vụ của họ (đại học, chính quyền). Không thấy ví dụ thư viện trả tiền để lưu forum hỗ trợ của doanh nghiệp. CHƯA RÕ. |
| **Archive Team / tình nguyện** | Làm miễn phí. | Đối thủ miễn phí, không phải khách hàng. |

- **Tín hiệu nhu cầu phía chủ forum:** thread Discourse Meta "Anyone else seeing a drastic drop in community activity for Support forums?" có khoảng 122 phản hồi. Một admin thấy mức giảm khớp với Google Core Update 05/2026, tức không hẳn do AI. ĐÃ XÁC MINH qua tóm tắt search, chưa đọc toàn thread. Phần này phản bác nhẹ giả thuyết "AI giết forum".
- **Phán đoán B-01 (SUY LUẬN):** (a) sứ mệnh trung bình: vấn đề lặp lại ≥7 lần/năm, nhưng người có tiền không muốn giữ; (b) build: dạng công cụ cho operator (xem D-01) làm được; (c) fit: cao.

---

## B-03 — Wiki rời Fandom sang host độc lập

- **Ai trả tiền / mô hình đã chứng minh:**
  - Weird Gloop: "500 million pageviews a month of video game wikis, with like 8 staff", "no outside investors or debt", "owned by wiki nerds" (blog weirdgloop.org; các bài 2024-10-10 → 2026-10-21). ĐÃ XÁC MINH qua WebFetch feed. Blog **không nói cách kiếm tiền**. Có MoU với Minecraft và có sự tham gia của Riot khi chuyển wiki LoL, nên có thể có hợp đồng với nhà phát triển game. Một nguồn aggregator gọi Weird Gloop là "nonprofit", mâu thuẫn với "owned by its own staff". CHƯA RÕ.
  - wiki.gg: hosting miễn phí; công ty vì lợi nhuận (indie.io); quảng cáo từ game của indie.io và đối tác (support wiki, theo tóm tắt search). ĐÃ XÁC MINH một phần.
  - Fandom: quảng cáo nặng. Đây chính là lý do để rời.
  - **Kết luận:** người trả tiền là **nhà quảng cáo, và có khi nhà phát triển game**, qua traffic. Mô hình đã chứng minh ở quy mô lớn, nhưng **thị trường đã có 2–3 người chơi giỏi** (Weird Gloop, wiki.gg, WikiTeq).
- **Người dùng của "công cụ chuyển hướng":** Indie Wiki Buddy có khoảng 76.560 người dùng trên Firefox và "100,000+" trên Chrome (AMO/Chrome Web Store, số theo thời điểm crawl, ngày chưa rõ). ĐÃ XÁC MINH qua tóm tắt search. Nhu cầu có thật, nhưng **đã có sản phẩm miễn phí, mã nguồn mở, đang được dùng**.
- **Rào cản:** "Google Jail": domain mới bị chôn tới 1 năm, workaround là dùng subdomain của host lâu năm (Weird Gloop blog 2026-08-17 qua zeli.app). ĐÃ XÁC MINH một phần. Con số "90% wiki mới bị ảnh hưởng" chỉ có ở bản tiếng Nga, CHƯA RÕ.
- **Rủi ro pháp lý:** nội dung CC BY-SA cho phép fork hợp pháp. Đây là điểm hiếm hoi pháp lý *thuận lợi* trong cả danh sách. Fandom có tiền lệ chặn admin và repost (Plagiarism Today 2026-07-21, Agent B).
- **Kill:** sản phẩm hackathon chỉ là "Indie Wiki Buddy thứ hai" hoặc "host wiki thứ tư" → loại.
- **Phán đoán (SUY LUẬN):** (a) trung bình (đã có người phục vụ tốt); (b) trung bình; (c) **thấp–trung bình**, vì Fandom không phải công nghệ lỗi thời.

---

## B-06 — Tri thức bị khóa trong Discord

- **Đối thủ chính, Answer Overflow:** mã nguồn mở (MIT, khoảng 2.000 sao, khoảng 2.600 commit; GitHub). Index các kênh help của Discord lên Google. Admin server chọn kênh; **không có cơ chế đồng ý của từng người dùng** (ĐÃ XÁC MINH qua README). Được dùng bởi các server lớn (Valorant, Cloudflare, C#, Nuxt). Site tự nhận "hundreds of communities". Trang giá trả 429. Theo directory bên thứ ba: miễn phí trên answeroverflow.com, có quảng cáo, có gói enterprise tự host theo domain riêng. CHƯA RÕ giá.
- **Đối thủ thứ hai, chính Discord:** Server Web Pages (từ 2026-11-16, server ≥1.000 thành viên) và index tin nhắn kênh công khai từ giữa 12/2026; EU/UK/CA mặc định tắt (Agent A, GamingOnLinux 2026-10-29).
- **Ai trả tiền:** Answer Overflow cho thấy tới nay **người chủ server không trả tiền** cho việc index (mô hình miễn phí kèm quảng cáo). Doanh nghiệp dev-tool có thể trả cho gói domain riêng. GIẢ THUYẾT.
- **Pháp lý:** công khai chat vốn được coi là riêng tư hoặc bán riêng tư thì gặp vấn đề đồng ý và GDPR. Đó là lý do Discord tắt mặc định ở EU. Self-bot export vi phạm ToS Discord. SUY LUẬN.
- **Kill:** Discord tự index (12/2026) cộng với Answer Overflow đã phủ → phần "làm cho tìm thấy được" đã bị hai bên chiếm. Phần còn lại là "di dời lịch sử khỏi Discord" (Discord Ferry đã làm cho Stoat).
- **Phán đoán (SUY LUẬN):** (a) thấp–trung bình; (b) cao; (c) trung bình. Mảng này đông nhất.

---

## A-03 / B-04 — Báo chí chặn Wayback (ngắn)

- **Người trả tiền tồn tại:** thư viện trả cho Archive-It (500–2.100 USD/năm mỗi gói 128 GB, xem trên); publisher trả cho lưu trữ tuân thủ (Pagefreezer, MirrorWeb..., nêu tên theo hiểu biết chung, **chưa kiểm giá**, CHƯA RÕ).
- **Phản bác:** vấn đề nằm ở *quyền* (robots.txt, hợp đồng license AI), không ở công nghệ. Tới 06/2026 chưa có thỏa thuận publisher–IA nào. IA tự vận động bằng thư ngỏ (blog.archive.org 2026-06-01) và kiến nghị của Fight for the Future (2026-05-03) (ĐÃ XÁC MINH qua tóm tắt search). Một công cụ lưu trữ thay thế sẽ đụng đúng nỗi lo của publisher.
- **Kill:** cần dữ liệu báo có bản quyền để demo → loại.
- **Phán đoán (SUY LUẬN):** (a) trung bình, (b) thấp, (c) thấp–trung bình.

## A-05 — Strava API bị khóa sau subscription (ngắn)

- **Bằng chứng trả tiền mạnh nhất trong cả danh sách nằm ở đây, nhưng là phản bằng chứng cho cơ hội:** vận động viên nghiệp dư *đã* trả tiền. Intervals.icu Supporter 4 USD/tháng (intervals.icu/pricing, ĐÃ XÁC MINH qua tóm tắt search). Subscription Strava khoảng 11,99 USD/tháng (một bài forum, CHƯA RÕ). Strava yêu cầu dev Standard tier có subscription từ 2026-06-01 (mới) và 2026-06-30 (cũ). Tức là chi phí để một dev hobby tiếp tục là một subscription Strava, khoảng 12 USD/tháng: **thấp**. Người dùng có đường khác (export, Garmin/Coros trực tiếp, Ride with GPS).
- **Kill:** chi phí chuyển đổi của người dùng chỉ khoảng 12 USD/tháng hoặc một lần export → không có nỗi đau đáng kể.
- **Phán đoán (SUY LUẬN):** (a) thấp, (b) trung bình, (c) thấp.

## A-06 — Báo địa phương (một đoạn)

Người hưởng lợi rõ (cư dân, sử gia địa phương, gia phả), nhưng người trả tiền là quỹ báo chí và tổ chức từ thiện (kiểu Press Forward, Knight). Đây là hiểu biết chung, **chưa kiểm số liệu 2026, CHƯA RÕ**. Dòng tiền này tài trợ *tòa soạn và nhà báo*, không tài trợ công cụ phần mềm của một đội hackathon. Dữ liệu chủ yếu có bản quyền (kho bài của báo) hoặc nằm trên microfilm ở thư viện. Thứ có thể demo được là tài liệu công cộng (biên bản họp hội đồng địa phương), nhưng nó không còn là "Resurrection" mà là civic-tech. Phán đoán (SUY LUẬN): (a) cao về sứ mệnh nhưng không phải bài toán phần mềm; (b) thấp; (c) thấp–trung bình.

## A-07 — Blog công thức và AI Mode (một đoạn)

Người chịu thiệt là creator (doanh thu quảng cáo giảm tới 80% theo lời họ kể, Bloomberg 11/2025). Người dùng cuối thì có thay thế miễn phí và tiện hơn (AI Overview, video). Creator có thể trả tiền cho công cụ khôi phục traffic, nhưng thị trường đó là SEO/membership (Substack, Patreon, app riêng), đông và không cần "hồi sinh" công nghệ cũ. Tôi không tìm thêm bằng chứng 2026 trong pass này. Phán đoán (SUY LUẬN): (a) thấp–trung bình, (b) trung bình, (c) thấp.

## B-05 — Dữ liệu liên bang Mỹ (một đoạn)

Người trả tiền là quỹ và đại học (ICPSR/DataLumos, thư viện đại học, FAS). Lực lượng tình nguyện lớn: Data Rescue Project hơn 800 người theo Guardian (qua Agent B, chưa kiểm). Thị trường đông, chủ đề nhạy cảm chính trị, chỉ ở Mỹ. Một đội hackathon khó thêm giá trị ngoài "diff phiên bản dataset", và cần dữ liệu đúng. Phán đoán (SUY LUẬN): (a) trung bình, (b) trung bình, (c) thấp–trung bình.

## B-07 — DB tham chiếu hobby (IPDB, Myrient) (một đoạn)

Mô hình "một người duy trì, hết tiền hoặc kiệt sức" lặp lại. Bằng chứng duy nhất về tiền là gián tiếp: Myrient đóng vì chi phí storage (Agent B), SteamDB được Nexus Mods mua (CHƯA RÕ). Người trả tiền tiềm năng là cộng đồng qua Patreon/donation, nhưng không có số liệu. Bằng chứng về IPDB đến từ nguồn có xung đột lợi ích (Kineticist). Phán đoán (SUY LUẬN): (a) thấp, (b) trung bình, (c) trung bình.

---

## Cơ hội mới đề xuất

### D-01 — "Sunset kit" cho người vận hành forum/community đóng cửa có trách nhiệm

- **Vấn đề:** người vận hành muốn đóng mà vẫn giữ tri thức, nhưng bị chặn bởi 3 thứ: (1) chi phí kỹ sư, (2) GDPR, (3) không biết export thế nào. Bằng chứng:
  - Ubuntu Forums: DB đã convert nhưng "stymied by GDPR"; Canonical không muốn tốn giờ kỹ sư; 4 tháng sau mới có kế hoạch export lên GitHub, chưa có ngày (ĐÃ XÁC MINH).
  - Tilt Forums: chủ site tự làm thủ công HTML/MD/JSON kèm export cá nhân (ĐÃ XÁC MINH).
  - GGG: lý do không lưu là quyền sở hữu và nhân sự (thread Guild, ĐÃ XÁC MINH là lời kể).
  - Khoros: export đầy đủ "harder than it should be", có khách bị tính phí export (FeverBee, lời kể).
  - Discourse Meta có thread "Recommended way to close and archive a Discourse forum" mà câu trả lời là HTTrack (ĐÃ XÁC MINH qua tóm tắt search).
- **Sản phẩm (GIẢ THUYẾT):** nhận export DB hoặc dump Discourse/XenForo/phpBB, sinh ra archive tĩnh tìm kiếm được, giữ path URL hoặc bản đồ redirect. Ẩn danh hóa theo quy tắc (Discourse Meta có tranh luận rằng ẩn danh profile có thể đủ cho Art.17; đây là thảo luận cộng đồng, không phải phán quyết). Xuất WARC/JSON để giao cho Internet Archive. Tạo export cá nhân cho từng thành viên (như Tilt).
- **Người dùng:** admin forum, cả tình nguyện lẫn doanh nghiệp. **Người trả tiền:** doanh nghiệp đóng hoặc migrate community (đã có ngân sách nền tảng), host forum (dưới dạng add-on), hoặc grant kiểu bảo tồn số. **Chưa có bằng chứng ai đã mua dịch vụ "sunset"**: search không ra dịch vụ nào có giá công khai. Đây vừa là khoảng trống, vừa là cảnh báo rằng có thể không có thị trường.
- **Phản bác:** chủ community doanh nghiệp *muốn* xóa (nội dung cũ là nợ, theo khuyến nghị của Gainsight); forum tình nguyện không có tiền; Archive Team làm miễn phí từ bên ngoài.
- **Kill:** (1) không tìm được ≥3 admin forum thật (Discourse Meta, XenForo community) nói sẽ dùng; (2) không có dump hợp lệ để demo. Tilt JSON công khai có thể là nguồn demo sạch; cần kiểm license.
- **Phán đoán (SUY LUẬN):** (a) trung bình, người dùng là operator nên rõ hơn người dùng cuối; (b) **cao**, vì là công cụ chuyển đổi dữ liệu thuần, demo được bằng dump công khai; (c) cao, đúng "hồi sinh forum/BBS thành web tĩnh bền vững".

---

## Bổ sung theo yêu cầu coordinator (sau khi đọc A pass 2 và B pass 2)

### Cập nhật cụm forum: "không có quy trình bàn giao" và RPG Refuge
- Agent A pass 2 tách ra 4 nguyên nhân đóng cửa khác nhau: chiến lược của Apple; GGG gom nền tảng; admin hết thời gian; tiền host khoảng 42 USD/tháng (Digital Press). Điểm chung là **không có quy trình bàn giao hay lưu trữ**. Điều này củng cố D-01: vấn đề nằm ở phía operator, không phải ở người đọc.
- **RPG Refuge tự bỏ tiền (60–400 USD/tháng)** là bằng chứng người trả tiền *thật* duy nhất trong cụm. Nhưng cần đọc đúng: họ trả cho **một cộng đồng sống mới**, không trả cho việc lưu trữ cái cũ. SUY LUẬN: tiền đi theo cộng đồng còn hoạt động. Một sản phẩm thuần "archive" sẽ không lấy được dòng tiền này. Sản phẩm chỉ có cơ hội nếu gắn vào khoảnh khắc di cư, tức là giúp cộng đồng mới khởi động bằng tri thức cũ.
- Ca Digital Press (mất forum vì khoảng 42 USD/tháng) cho thấy: với forum nhỏ, chi phí giữ một bản tĩnh gần như bằng 0 (static hosting miễn phí hoặc vài USD). Thứ thiếu là *công cụ và thời gian*, không phải tiền. Điều này vừa củng cố D-01 (làm cho việc đóng có lưu trữ trở nên dễ, mất vài phút), vừa **chặn mô hình thu phí** (chủ forum vốn không có tiền). SUY LUẬN.

### Red-team đề xuất pivot của B: phục vụ "người giữ tri thức" (operator, tình nguyện viên, archivist) thay vì người đọc cuối
- **Lập luận của B:** Gartner (n=3.566, khảo sát 02–03/2026, Dataconomy 2026-07-06): khách hàng "about 3 times more likely" dùng GenAI bên ngoài so với chatbot của vendor. Người đọc cuối đã chuyển sang AI, nên phục vụ họ là đánh vào thị trường đang co lại.
- **Điểm đúng:** khớp với bằng chứng của tôi. Người đọc cuối không trả tiền ở bất kỳ ca nào (A-01, A-04, B-01). Thứ mất với người đọc thì đã có thay thế miễn phí (mirror, Wayback, AI). Operator là nhóm có hành động cụ thể và có thể tìm được (Discourse Meta #405401 có khoảng 122 phản hồi; Ubuntu, Tilt, RPG Refuge).
- **Phản biện 1, operator *đang đóng* là người dùng tệ:** đã quyết định rời đi, ít thời gian, có khi muốn xóa (Gainsight khuyên "migrate as little as possible"; Apple, Google, GGG chọn xóa). Tần suất dùng: **một lần duy nhất trong đời forum**. Không có retention, khó thành sản phẩm. SUY LUẬN.
- **Phản biện 2, tình nguyện viên và archivist đã có công cụ miễn phí và mạnh:** Archive Team (warrior, grab-site), Wayback, Browsertrix/Webrecorder, HTTrack, DiscordChatExporter, Discord Ferry. Thư viện thì dùng Archive-It có trả phí. Một công cụ mới phải tốt hơn hẳn ở một điểm hẹp: GDPR/ẩn danh hóa hoặc giữ URL/redirect. Đây là những điểm chưa thấy công cụ nào giải gọn. ĐÃ XÁC MINH là có tiền lệ Ubuntu bị chặn vì GDPR; "chưa ai giải" là SUY LUẬN từ việc search không ra.
- **Phản biện 3, câu chuyện trình bày:** "công cụ cho admin" khó demo cảm xúc bằng "người dùng tìm lại câu trả lời". Giám khảo chấm Impact và Presentation. Cách giảm rủi ro: demo *cả hai đầu*. Admin thả dump vào, vài phút sau người đọc mở URL cũ và vẫn thấy câu trả lời. SUY LUẬN.
- **Phản biện 4, Gartner không nói AI trả lời *đúng*:** B tự ghi bài báo không có tỷ lệ giải quyết thành công. Như vậy nhu cầu "nguồn gốc có thể trích dẫn" cho AI vẫn có thể còn. Nhưng không có số liệu, nên CHƯA RÕ. Điều này không đủ để biện minh cho hướng phục vụ người đọc.
- **Kết luận red-team (SUY LUẬN):** pivot sang operator hợp lý *về người dùng*, nhưng **không giải được câu hỏi ai trả tiền**. Operator đang đóng cửa không có ngân sách; operator doanh nghiệp có ngân sách nhưng muốn xóa. Nhóm có cả tiền lẫn động cơ giữ nội dung là **operator đang *di chuyển* nền tảng** (PTC, Atlassian chi tiền để giữ redirect). Đó là thị trường dịch vụ migration đã có người chơi (Gainsight, Higher Logic, Discourse migration, Khoros migration miễn phí tới 31/12/2026). Với hackathon, nên định vị là công cụ công ích/mã nguồn mở, và nói thẳng rằng mô hình bền vững là add-on cho host forum hoặc grant, chưa được kiểm chứng. Kill: nếu pass 2 không tìm được ≥3 operator thật nói "tôi đã muốn lưu nhưng bị chặn vì GDPR/công sức" thì pivot này yếu.

### A-08 — Thiết bị nhà thông minh mất chức năng khi vendor tắt cloud (Wemo, Bose, Sony)
- **Sự kiện:** Wemo tắt cloud/app ngày 2026-01-31; thiết bị đã gắn HomeKit trước đó vẫn chạy cục bộ; từ sau ngày đó không cài HomeKit mới được; một số model Thread được miễn (trang hỗ trợ Belkin; 9to5Google 2026-01-26). ĐÃ XÁC MINH qua tóm tắt search. Các mốc của Bose và Sony theo Agent A.
- **Ai trả tiền?**
  - *Hộ gia đình:* thiết bị rẻ (ổ cắm thông minh vài chục USD; hiểu biết chung, chưa kiểm giá 2026). Phương án thay thế rẻ nhất là **mua thiết bị mới**, thường rẻ hơn công sức để cứu. SUY LUẬN. Ngoại lệ là thiết bị đắt (loa Bose, receiver Sony, hàng trăm USD), nơi việc cứu có giá trị kinh tế. Nhưng Bose đã tự mở API, còn với Sony thì phần mất là ứng dụng streaming, không phải chức năng loa.
  - *Người dùng Home Assistant:* đã có công cụ. Integration Wemo được ghi là "local push", không cần cloud. Rủi ro còn lại là *cài đặt ban đầu* vẫn cần app (thread community.home-assistant.io). ĐÃ XÁC MINH là thảo luận của người dùng. Hệ Home Assistant có nguồn thu từ người dùng (subscription Nabu Casa; giá và số người đăng ký **chưa kiểm trong pass này**, CHƯA RÕ). Đây là bằng chứng người dùng kỹ thuật *có* trả tiền cho điều khiển cục bộ, nhưng họ trả cho Home Assistant, một đối thủ đã thống trị.
  - *Thợ sửa / tổ chức e-waste:* không tìm thấy bằng chứng chi tiêu. CHƯA RÕ.
  - *Cơ quan quản lý:* SB-898 (California, công bố thời hạn hỗ trợ) được Consumer Reports, PIRG, CDT ủng hộ; CalChamber và CTA phản đối. Billtrack50 ghi "Dead", CalMatters ghi "held in committee / under submission" (phiên 08/2026). ĐÃ XÁC MINH qua tóm tắt search, chưa đối chiếu leginfo. Như vậy lối thoát bằng chính sách đã **thất bại trong năm 2026**. Điều này làm tăng nhẹ giá trị của giải pháp từ phía cộng đồng, nhưng đồng thời cho thấy không có người mua tổ chức nào bị luật bắt buộc.
- **Pháp lý/chi phí:** reverse-engineer giao thức cục bộ để dùng với thiết bị của chính mình nhìn chung rủi ro thấp. Thay firmware có thể dính DMCA §1201 ở Mỹ. SUY LUẬN, cần luật sư nếu đi xa.
- **Phản bằng chứng mạnh nhất:** Home Assistant cùng hệ tích hợp cục bộ đã giải gần hết cho nhóm người biết kỹ thuật. Nhóm không biết kỹ thuật thì mua thiết bị mới rẻ hơn. Bose cho thấy vendor có thể tự mở API khi bị phản ứng.
- **Demo hackathon:** cần phần cứng thật (Wemo/Bose/Sony) để chứng minh, nếu không chỉ là mô phỏng. Rủi ro build và trình bày cao.
- **Kill:** (1) không có thiết bị thật để demo; (2) mọi model mục tiêu đều đã có integration Home Assistant chạy cục bộ; (3) giá thay thế thiết bị dưới khoảng 30 USD.
- **Phán đoán (SUY LUẬN):** (a) sứ mệnh trung bình (e-waste, quyền người tiêu dùng, nhưng không có người trả tiền); (b) build **thấp–trung bình** (phụ thuộc phần cứng); (c) Resurrection fit **rất cao** ("hồi sinh thiết bị đã chết"). Đây là ứng viên có fit chủ đề mạnh nhất, nhưng khả năng build yếu nhất.

### B-08 — Trường K-12 và AI Overviews (một đoạn)
Đây là ứng viên duy nhất có **người mua tổ chức với ngân sách định kỳ đã được chứng minh**. Học khu Mỹ đã mua bộ lọc web: bảng giá Securly cho Texas DIR là 7,00 USD/license/năm cho 1–500 license, xuống 3,50 USD cho 5.001–10.000 license (bảng giá do Securly đăng); Stillwater Public Schools (Oklahoma) ký Securly khoảng 55.688 USD/năm trong 3 năm, thay cho hợp đồng GoGuardian và Gaggle riêng lẻ (civiciq.com). ĐÃ XÁC MINH qua tóm tắt search, chưa mở tài liệu gốc. Nhưng chính điều này là phản bằng chứng cho cơ hội. **Securly đã thêm tính năng chặn AI Overviews/AI Mode từ 2026-11-04** (Agent B, qua EdSurge). Học khu mua qua hợp đồng nhiều năm, chu kỳ bán hàng dài, và có yêu cầu bảo mật dữ liệu học sinh (FERPA/COPPA, đây là SUY LUẬN), mà một đội hackathon không đáp ứng được. Extension miễn phí đã có (Fairfax, Niles). Google còn có thể đã lùi một phần (GovTech, CHƯA RÕ). Phán đoán (SUY LUẬN): (a) sứ mệnh trung bình; (b) build cao (extension); (c) fit trung bình, theo nghĩa "hồi sinh search 10 link xanh". Nhưng một bản demo sẽ chỉ là phiên bản kém của một tính năng Securly đã bán. Kill: nếu không khác biệt được ở *sư phạm* (ví dụ dạy đánh giá nguồn) thì sản phẩm trùng Securly và extension miễn phí.

---

## Việc nên làm ở pass 2 (đề xuất)

1. Lấy mẫu khoảng 50 thread ID của Apple Community, kiểm độ phủ của mirror và Wayback (K1 của A-01).
2. Tìm bằng chứng người dùng thật than mất nội dung *sau* ngày đóng (Apple sau 20/11, Google Nest sau 30/06). Nếu không có thì cả cụm B-01 yếu.
3. Kiểm license và tính khả dụng của archive JSON của Tilt Forums làm dữ liệu demo cho D-01.
4. Đọc toàn bộ thread Discourse Meta #405401 và "Recommended way to close and archive" để tìm admin có nhu cầu thật.
