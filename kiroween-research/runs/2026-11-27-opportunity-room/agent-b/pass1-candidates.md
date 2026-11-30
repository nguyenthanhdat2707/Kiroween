# Agent B — Pass 1: Trải nghiệm & nhu cầu chưa được đáp ứng

- Ngày truy cập mọi nguồn: 2026-11-27
- Phạm vi: ~32 lượt search/fetch. Nhiều trang trả về 403 (Kotaku, TechRepublic, Discourse Meta, Fast Company, Gadget Hacks, Microsoft Tech Community, Kineticist 429). Với các trang đó, nội dung chỉ được biết qua snippet/tóm tắt của công cụ search → được ghi rõ là "qua snippet search", **không** coi là đã đọc toàn văn.
- Nhãn: ĐÃ XÁC MINH (đã đọc trang nguồn trực tiếp) / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ.
- Bỏ qua các chủ đề đã nghiên cứu (Stack Overflow, CodeProject, DaniWeb, Yahoo Answers/Groups, PhET, research web apps, family story/photo, Pinterest DIY).
- Xếp hạng theo độ mạnh bằng chứng (cao → thấp).

---

## B-01 — Cộng đồng hỗ trợ của nhà sản xuất đóng cửa và xoá kho lưu trữ (làn sóng 2026)

- **Hệ thống + nhóm người dùng cụ thể:** Apple Support Community (~28 năm), Google Home/Nest Community, SimpliSafe Community, OnePlus North American Community, Salesforce Trailblazer Community, Keycloak Discourse, rOpenSci forum. Người dùng: chủ thiết bị gặp lỗi hiếm (edge case), người hỗ trợ IT gia đình/doanh nghiệp nhỏ, tình nguyện viên trả lời lâu năm ("power posters").
- **Tình huống cụ thể:** Người dùng gặp một thông báo lỗi lạ trên Mac/iPhone hoặc thiết bị Nest, Google ra một thread cũ có lời giải từ người dùng khác; tình nguyện viên lâu năm muốn tiếp tục giúp/giữ lại công sức của mình.
- **Giá trị từng có và phần suy giảm/mất:** Kho "long tail" các lỗi hiếm và workaround do người dùng viết, có thể tìm qua search engine; URL được trích dẫn ở khắp nơi. Nay: chuyển read-only rồi offline; Apple không nói rõ có giữ archive hay không; Google Nest báo bài cũ "sẽ không còn khả dụng", huy hiệu/xếp hạng không chuyển sang hệ mới.
- **Tín hiệu thực tế:**
  - Apple: read-only từ 2026-11-10, đóng vĩnh viễn 2026-11-20 (MacRumors 2026-11-10; Michael Tsai blog 2026-11-11 — ĐÃ XÁC MINH qua mjtsai.com). Tsai: "it's not totally clear" nhưng hiểu là Apple xoá dữ liệu ngày 20/11. Người dùng lâu năm Ernst Mulder "quite upset"; Louie Mantia: Apple nay đưa "no help at all" cho một thông báo lỗi cụ thể. Apple lý do: "a careful evaluation of strategy and customer needs", không có thay thế, chỉ trỏ sang MacRumors Forums, r/applehelp, getsupport.apple.com.
  - Google Home/Nest: bài cũ và dữ liệu tài khoản bị xoá (Android Authority: Google nói "past posts will no longer be available"; nhiều nguồn ghi 2026-06-30, có nguồn ghi tháng 5 — ngày CHƯA RÕ). Không có archive công khai; lời khuyên phổ biến: tự print-to-PDF (qua snippet search; 9to5Google 2026-05-12).
  - SimpliSafe đóng community 2026-06-30, lý do hội thoại chuyển sang mạng xã hội/Reddit (qua snippet search, trang support.simplisafe.com).
  - OnePlus NA Community đóng 16/08 (2026, qua snippet TechRepublic; khuyên dùng Save Page Now, "không đảm bảo").
  - Salesforce Trailblazer read-only 2026-10-30; Keycloak forum archive-only 9/2026, shut down 12/2026 (keycloak.org 2026-07); rOpenSci forum closing (2026-02-23) (qua snippet search).
  - Cơ chế nền: thread Discourse Meta "Anyone else seeing a drastic drop in community activity for Support forums?" — nhiều operator báo hoạt động giảm hằng tháng, nghi do AI là "first port of call" (qua snippet; ngày CHƯA RÕ, nhiều khả năng 2026).
  - **Recurrence:** ≥7 sự kiện đóng/xoá độc lập trong 2026 (Apple, Google Nest, SimpliSafe, OnePlus, Salesforce, Keycloak, rOpenSci) + 1 thread operator đa người. Đây là sự kiện do nhà vận hành công bố, không chỉ ý kiến lẻ.
- **Cách họ tự xoay xở hiện nay:** Tự lưu thread bằng PDF/copy; Save Page Now trên Internet Archive; mirror tự phát "Apple Community Archive" (discussions-apple.com, giữ nguyên path URL để đổi domain); Archive Team (theo một bình luận: wiki + kênh IRC #badapple); chuyển sang MacRumors/Reddit.
- **Hậu quả:** Link cũ trong blog/bài hướng dẫn/câu trả lời khác thành 404; lời giải cho lỗi hiếm biến mất (đặc biệt cho thiết bị cũ không còn được hãng hỗ trợ); tình nguyện viên mất "sở thích" và lịch sử đóng góp; AI assistant mất nguồn dữ liệu tươi (SUY LUẬN).
- **Khoảng trống nghi ngờ (SUY LUẬN):** (1) Công cụ "redirect + tra cứu" cho URL forum đã chết → bản lưu trữ (Wayback/mirror) theo path; (2) kho lời giải lỗi thiết bị cũ có thể tìm kiếm, gắn model/OS version, độc lập với nhà sản xuất; (3) bộ công cụ cho operator đóng forum có trách nhiệm (export chuẩn, handoff cho archive).
- **Điều chưa biết + phản bác + giới hạn:**
  - CHƯA RÕ: Apple đã thực sự xoá sau 20/11 chưa (không tìm thấy báo cáo sau 20/11). Archive Team đã crawl được bao nhiêu.
  - Phản bác: Jason Snell gọi các board là "an embarrassment for Apple"; Christina Warren: "almost nothing of value was lost" (cả hai trên mjtsai.com) — chất lượng trả lời thấp, nhiều hướng dẫn sai. Fast Company có bài "why closing it makes sense" (403, không đọc được). Cộng đồng độc lập (MacRumors, Reddit) vẫn tồn tại.
  - Giới hạn: phần lớn tin là báo công nghệ/blog; không có số liệu về số người thực sự phụ thuộc.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Rất khớp — "hồi sinh" kho tri thức hỗ trợ đã chết thành dạng tìm kiếm/khôi phục link, mang giá trị thật cho thiết bị cũ.

---

## B-02 — Reddit khoá dần truy cập mở: RSS (13/11/2026), Public Data API (3/2027), old.reddit chỉ cho người đăng nhập, chặn Wayback

- **Hệ thống + nhóm người dùng cụ thể:** Reddit. (a) Người dùng RSS reader/app tổng hợp tin; (b) moderator dùng bot Python (PRAW) và công cụ ngoài; (c) nhà nghiên cứu/social listening; (d) người đọc không đăng nhập dùng Reddit như "kho câu trả lời" và người dùng old.reddit; (e) người lưu trữ.
- **Tình huống cụ thể:** Mod một subreddit lớn vận hành bot ~300.000 dòng Python để xử lý hàng trăm nghìn hành động mod; người đọc theo dõi subreddit qua RSS; người tìm câu trả lời qua Google → thread Reddit, không có tài khoản.
- **Giá trị từng có và phần suy giảm/mất:** Reddit từng đọc được không cần tài khoản, theo dõi qua RSS, lập trình qua API, lưu trữ trên Wayback. Nay: RSS dừng 2026-11-13; ngừng nhận đơn API mới 2026-10-31; đóng truy cập với app chưa đăng ký từ 2027-01-12; đóng toàn bộ public Data API tháng 3/2027; old.reddit chỉ cho người đăng nhập đã dùng trong 6 tháng; hướng tới "primarily logged-in experience".
- **Tín hiệu thực tế:**
  - PPC Land 2026-10-04 (ĐÃ XÁC MINH): mốc thời gian trên; Reddit: "If you use RSS for feeds outside of a community you moderate, there is no replacement."; >14.000 app/bot đăng ký; Devvit là TypeScript, không hỗ trợ Python — Reddit: "we don't currently have it on our roadmap"; một mod báo 551.703 hành động mod người trong 6 tháng và ~300k dòng Python; Repost Sleuth không có đường đi vì nhu cầu compute; một dev nói đàm phán hợp đồng mất 5 tháng; post mod có 751 bình luận sau 4 ngày.
  - Privacy Guides 2026-10-30 (ĐÃ XÁC MINH): Reddit chặn Internet Archive; old.reddit chỉ cho người đăng nhập; trích CEO: "better for our ads business".
  - TechCrunch 2026-09-30, Slashdot (103+ bình luận), 9to5Mac 2026-10-01, Michael Tsai 2026-10-06, The Next Web, AlternativeTo 2026-10, Digital Trends (old.reddit), Android Authority (59% người dùng hoạt động truy cập không đăng nhập — qua snippet). Dev app Unread: nhiều khách hàng dùng RSS Reddit (qua snippet).
  - **Recurrence:** 1 sự kiện gốc (thông báo của Reddit) nhưng phản ứng từ ≥8 nguồn độc lập + thread mod/dev với hàng trăm bình luận.
- **Cách họ tự xoay xở hiện nay:** Chuyển bot sang Devvit (viết lại bằng TypeScript), Discord Relay cho cảnh báo mod; ký hợp đồng thương mại; dùng Arctic Shift (kế thừa Pushshift) và scraper Apify cho dữ liệu lịch sử; đăng nhập để dùng old.reddit; frontend thay thế (Redlib — ảnh hưởng CHƯA RÕ).
- **Hậu quả:** Mod tình nguyện phải viết lại công cụ hoặc bỏ (rủi ro burnout — SUY LUẬN); nghiên cứu học thuật mất nguồn dữ liệu miễn phí; người đọc RSS mất kênh; tri thức trên Reddit khó trích dẫn/lưu trữ hơn (Wayback bị chặn).
- **Khoảng trống nghi ngờ (SUY LUẬN):** Công cụ cá nhân "theo dõi subreddit không cần RSS" (rủi ro ToS cao); công cụ giúp mod di chuyển bot Python → Devvit; chỉ mục tri thức công khai từ dump hợp pháp. Phần lớn khoảng trống bị chặn bởi chính sách nền tảng → khó giải bằng sản phẩm bên thứ ba.
- **Điều chưa biết + phản bác + giới hạn:**
  - CHƯA RÕ: RSS đã thực sự tắt 13/11 chưa (không thấy báo cáo sau ngày đó); mốc 3/2027 có phải cuối cùng không (Reddit không cam kết).
  - Phản bác: Reddit có quỹ di chuyển ($1.000/app, tổng $1M), Devvit Developer Funds, miễn trừ cho đối tác (app trợ năng, client mobile); lý do chống scraping AI là có thật. Người đăng nhập vẫn dùng được.
  - Giới hạn: đây là vấn đề "mới đang xảy ra", hậu quả thực tế chưa đo được. Bất kỳ sản phẩm nào lách chính sách đều rủi ro pháp lý.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Khớp về chủ đề "RSS / web mở đang chết" nhưng hồi sinh trên chính Reddit gặp rào ToS; hợp hơn nếu hồi sinh RSS như phương thức chung.

---

## B-03 — Wiki cộng đồng rời Fandom: bản cũ bỏ hoang vẫn xếp hạng cao, đánh lừa người đọc; nền tảng chống lại người rời đi

- **Hệ thống + nhóm người dùng cụ thể:** Fandom (Wikia). Biên tập viên/admin tình nguyện của wiki game/fandom lớn (GTA, Minecraft, RuneScape, Warcraft, Hollow Knight, Zelda, Tardis, Trails/Ys); người đọc tra cứu qua Google.
- **Tình huống cụ thể:** Admin GTA Wiki (3/2026) chuyển sang gta.wiki vì quảng cáo và hạn chế tuỳ biến; bản Fandom cũ (~23.000 bài) không còn người đóng góp nhưng vẫn online và vẫn được Google xếp trên. Người đọc tìm thông tin game mới gặp trang lỗi thời.
- **Giá trị từng có và phần suy giảm/mất:** Fandom từng là hosting miễn phí, dễ tìm; nay bị chê quảng cáo nặng, tính năng AI, popup; khi cộng đồng rời đi, bản cũ thành "xác sống" cạnh tranh SEO với bản mới.
- **Tín hiệu thực tế:**
  - Plagiarism Today 2026-07-21 (ĐÃ XÁC MINH): GTA Wiki rời Fandom 3/2026; nội dung bài mới (DLC Kortz Center Heist) bị chép gần nguyên văn lên bản Fandom cũ; Fandom repost nội dung, cấm admin cũ sửa, bác bỏ khiếu nại bản quyền, chỉ đảo ngược sau khi báo chí đưa tin. Tác giả nêu Fandom từng tìm cách chặn xoá wiki đã chuyển, cấm link sang site mới, hạn chế admin cũ.
  - Kotaku (3/2026, 403 — qua snippet), Weird Gloop đăng hướng dẫn rời Fandom (3/2026, qua snippet), GamesRadar (Trails/Ys rời Fandom; ngày CHƯA RÕ), Minecraft Wiki (2025).
  - Cơ chế SEO: bài Weird Gloop/OSRS Wiki — Google "continues to rank the increasingly stale Fandom results first"; RuneScape Wiki hồi phục 95% traffic sau 1 năm; HN: Warcraft Wiki "out-SEO'd by Fandom" (qua snippet; ngày của các nguồn này có thể cũ hơn 2026).
  - **Recurrence:** ≥6 cộng đồng wiki lớn rời đi (nhiều năm, 2 trường hợp trong 2026), ≥3 nguồn độc lập mô tả vấn đề SEO bản cũ.
- **Cách họ tự xoay xở hiện nay:** Tự host MediaWiki hoặc qua Weird Gloop/WikiTeq; vận động người đọc; extension trình duyệt chuyển hướng Fandom → wiki độc lập (ví dụ "Indie Wiki Buddy" — GIẢ THUYẾT, chưa kiểm chứng trong pass này); tự theo dõi đạo văn.
- **Hậu quả:** Người đọc nhận thông tin sai/lỗi thời; editor kiệt sức vì vừa xây site mới vừa đánh nhau với nền tảng cũ; GTA Wiki nói không đủ nguồn lực theo đuổi vi phạm CC.
- **Khoảng trống nghi ngờ (SUY LUẬN):** Công cụ phát hiện "bản sao lỗi thời" và chuyển hướng người đọc tới bản sống; công cụ theo dõi sao chép nội dung CC giữa wiki; bộ migrate + SEO handoff cho wiki tình nguyện.
- **Điều chưa biết + phản bác + giới hạn:**
  - Phản bác: Fandom vẫn hosting miễn phí cho hàng trăm nghìn wiki nhỏ; nhiều wiki độc lập "fizzled out" (Weird Gloop tự thừa nhận); RuneScape Wiki chứng minh có thể thắng lại SEO.
  - Giới hạn: nguồn chủ yếu là báo game và nhà cung cấp hosting có lợi ích thương mại (WikiTeq, Weird Gloop). Không có số liệu ranking 2026.
  - Lưu ý chồng lấn: extension redirect đã tồn tại → Agent C nên kiểm tra.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Trung bình — giá trị "hồi sinh" là đưa người đọc về bản wiki sống; ít tính "công nghệ lỗi thời" hơn.

---

## B-04 — Wayback Machine bị báo chí (đặc biệt báo địa phương) chặn: nhà báo, nhà nghiên cứu, sử gia địa phương mất bản lưu

- **Hệ thống + nhóm người dùng cụ thể:** Internet Archive Wayback Machine như tầng lưu trữ của báo chí. Người dùng: phóng viên địa phương, thủ thư báo chí, nhà nghiên cứu, người trích dẫn (Wikipedia — SUY LUẬN, nguồn không nêu).
- **Tình huống cụ thể:** Phóng viên địa phương cần bài cũ của một tờ báo đã đổi CMS hoặc đóng cửa; trước đây có thể lấy từ Wayback, nay báo chặn crawler từ robots.txt.
- **Giá trị từng có và phần suy giảm/mất:** Bản lưu dài hạn cho báo địa phương không có ngân sách lưu trữ; nay >340 trang báo địa phương hạn chế Internet Archive.
- **Tín hiệu thực tế:**
  - Nieman Lab 2026-05-20 (ĐÃ XÁC MINH): mẫu 382 site, 342 site địa phương, 93% ở Mỹ, hạn chế crawler; >200 nhà báo ký kiến nghị ủng hộ archive; phóng viên B.J. Mendelson: "Without the Internet Archive" công việc "would be incredibly difficult to do"; thủ thư Edward McCain: chặn "threatens one of the most effective ways that we capture and store news content for the long term". Không publisher nào xác nhận AI đã scrape qua Wayback.
  - Nieman Lab 2026-01 (NYT, Guardian, USA Today Co. chặn), Marketplace 2026-04-21, Fortune 2026-04-15, Hackaday 2026-06-08, Tom's Hardware (23 outlet) — qua snippet. Mark Graham (Wayback): "collateral damage".
  - **Recurrence:** ≥6 nguồn tin độc lập trong 1/2026–6/2026, 1 đo lường hệ thống (Nieman Lab).
- **Cách họ tự xoay xở hiện nay:** Kiến nghị; archive.today (không chắc chắn); tự lưu cá nhân; thư viện địa phương (CHƯA RÕ).
- **Hậu quả:** Mất bản ghi lịch sử địa phương khi báo đóng cửa/đổi CMS (tiền lệ: The Hook >22.000 bài mất năm 2022; hai báo Massachusetts mất hàng nghìn bài năm 2024 — sự kiện cũ, dùng làm cơ chế).
- **Khoảng trống nghi ngờ (SUY LUẬN):** Lưu trữ "có kiểm soát" do thư viện/cộng đồng địa phương giữ, không công khai cho AI crawler (dark archive + truy cập có điều kiện) — một phương án dung hoà mối lo của publisher.
- **Điều chưa biết + phản bác + giới hạn:**
  - Phản bác: publisher có động cơ hợp lý (đòn bẩy cấp phép AI); robots.txt không có nghĩa bản cũ đã bị xoá khỏi Wayback.
  - Giới hạn: chưa có số liệu đo người dùng cuối thực sự bị ảnh hưởng; Wikipedia link rot chỉ là suy luận.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Trung bình — giá trị cao nhưng giải pháp phụ thuộc thoả thuận với publisher, khó demo trong hackathon.

---

## B-05 — Sản phẩm dữ liệu liên bang Mỹ bị chấm dứt/sửa đổi: người dùng dữ liệu mất chuỗi thời gian

- **Hệ thống + nhóm người dùng cụ thể:** Cổng dữ liệu liên bang (NOAA Billion-Dollar Disasters, USAID DHS, USDA NASS surveys, National Law Enforcement Accountability Database, BEA tables, 350 chuỗi PPI…). Người dùng: nhà nghiên cứu, hạt/quận, nông dân, doanh nghiệp, sinh viên.
- **Tình huống cụ thể:** Nhà nghiên cứu cần chuỗi thời gian tiếp nối; dữ liệu ngừng thu thập hoặc biến số bị xoá (ví dụ gender identity, race/ethnicity), không có bản trước–sau.
- **Giá trị từng có và phần suy giảm/mất:** Dữ liệu chính thức, liên tục, miễn phí; nay 28 sản phẩm dữ liệu bị chấm dứt có tài liệu (tính đến 7/2026).
- **Tín hiệu thực tế:**
  - FAS 2026-08-10 (ĐÃ XÁC MINH): tracker 28 data product; "When data like those end, they simply end."; một số được dựng lại ngoài chính phủ (Climate Central dựng lại mô hình Billion-Dollar Disasters; DHS có tài trợ ngoài).
  - Data Rescue Project (>800 tình nguyện viên, theo Guardian — qua snippet), ICPSR DataLumos, UVA Library "Where's the data??" 2026 (403), đánh giá sơ bộ: 49% trong 232 dataset bị sửa đáng kể, chỉ 13% có ghi chú (qua snippet, nguồn gốc CHƯA RÕ).
  - **Recurrence:** ≥5 tổ chức độc lập (FAS, ICPSR/UMich, UVA, MIT Libraries, Data Rescue Project) ghi nhận; nhưng sự kiện chủ yếu bắt đầu 2025.
- **Cách họ tự xoay xở hiện nay:** Data Rescue Project, DataLumos, End of Term Archive, Gov Wayback; tìm bản sao ở thư viện đại học; dựng lại mô hình bằng dữ liệu công khai.
- **Hậu quả:** Mất khả năng so sánh theo thời gian, quyết định chính sách thiếu căn cứ; mất mát "vô hình cho tới khi ai đó cần" (FAS).
- **Khoảng trống nghi ngờ (SUY LUẬN):** Chỉ mục hợp nhất "dataset X giờ ở đâu, phiên bản nào, có bị sửa không" (diff giữa bản rescue và bản hiện hành).
- **Điều chưa biết + phản bác + giới hạn:**
  - Phản bác: FAS cho rằng con số "3.000 dataset bị xoá" thường được trích là không có ý nghĩa; nhiều trang đã được khôi phục; đã có nhiều sáng kiến tình nguyện (cạnh tranh trực tiếp).
  - Giới hạn: chủ đề chính trị, chỉ ở Mỹ; dữ liệu bị hạn chế không thể lưu trữ từ ngoài.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Trung bình-thấp — rất có giá trị nhưng nhạy cảm chính trị và đã đông người làm.

---

## B-06 — Tri thức cộng đồng bị khoá trong Discord; làn sóng rời Discord 2026 (age verification) làm lộ rõ vấn đề di dời lịch sử

- **Hệ thống + nhóm người dùng cụ thể:** Discord như thay thế forum cho cộng đồng hobby/game/dự án. Người dùng: admin server muốn di chuyển; thành viên cần tìm lại câu trả lời cũ; người mới đến từ search engine.
- **Tình huống cụ thể:** Sau thông báo xác minh tuổi toàn cầu (thông báo 9/2/2026, triển khai dự kiến 3/2026), admin muốn chuyển sang Stoat/Matrix/Discourse nhưng mất lịch sử; người tìm kiếm không thấy nội dung Discord trên web.
- **Giá trị từng có và phần suy giảm/mất:** Forum xưa: chỉ mục công khai, dài hạn. Discord: không index, tìm kiếm khó; chuyển đi mất tính liên tục.
- **Tín hiệu thực tế:**
  - Discord age verification: search "Discord alternatives" tăng ~10.000% (Windows Central), Stoat quá tải (TechRadar), TechCrunch 2026-03-01 "best Discord alternatives" — qua snippet.
  - Discord Ferry (PyPI, ĐÃ XÁC MINH): công cụ chuyển server Discord → Stoat, bản đầu tiên ghi nhận 2026-03-01, bản 3.7.9 ngày 2026-11-26 (phát triển rất tích cực); giới hạn: tốc độ ~8–10 giờ/100.000 tin, reaction thành text, tối đa 100 emoji.
  - Lịch sử cơ chế (cũ hơn 6 tháng): Umbraco (2025) "too closed… doesn't end up being searchable"; Appwrite; Brickset; Algorand; Kotaku 2021 "Please stop closing forums and moving people to Discord".
  - Thread Discourse Meta về việc age verification có tạo cộng đồng Discourse mới (403, qua snippet).
  - **Recurrence:** ≥4 nguồn 2026 về làn sóng rời đi; ≥5 nguồn cũ về mất khả năng tìm kiếm. Bằng chứng trực tiếp 2026 về *mất tri thức* (không chỉ rời đi) còn mỏng.
- **Cách họ tự xoay xở hiện nay:** DiscordChatExporter, Discord Ferry, Answer Overflow / Linen-style index (GIẢ THUYẾT — chưa kiểm chứng), chuyển Q&A về Discourse, ghim tin quan trọng.
- **Hậu quả:** Câu hỏi lặp lại, tình nguyện viên trả lời lại cùng một câu (burnout — SUY LUẬN); cộng đồng phân mảnh giữa nhiều nền tảng.
- **Khoảng trống nghi ngờ (SUY LUẬN):** Biến export Discord thành kho Q&A/forum tĩnh tìm kiếm được (có xử lý quyền riêng tư/đồng ý).
- **Điều chưa biết + phản bác + giới hạn:**
  - Phản bác: Discord nói nhiều người không cần xác minh; phần lớn người dùng có thể ở lại; Discord có forum channel. Meta community team cho rằng forum vẫn mạnh hơn cho chia sẻ tri thức (tức là thay thế đã có).
  - Giới hạn: quy mô rời đi thực tế chưa đo; quyền riêng tư khi công khai chat là rào cản lớn; ToS Discord với self-bot/export.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Khớp tốt — "hồi sinh forum công khai" từ dữ liệu chat; nhưng cần Agent C kiểm tra Answer Overflow và tương tự.

---

## B-07 — Cơ sở dữ liệu tham chiếu của hobby bị đóng băng hoặc đóng cửa (IPDB, Myrient)

- **Hệ thống + nhóm người dùng cụ thể:** Internet Pinball Database (IPDB) — người sưu tầm/sửa máy pinball; Myrient — kho bảo tồn game retro (đóng 2026-03-31 vì chi phí lưu trữ).
- **Tình huống cụ thể:** Người sưu tầm tra máy pinball mới (2024–2025) hoặc gửi bổ sung; email gửi IPDB không được trả lời; người bảo tồn game mất nguồn tải lớn.
- **Giá trị từng có và phần suy giảm/mất:** IPDB từng là tham chiếu chuẩn; số thay đổi 2024 chỉ 612 (giảm 93% so với 2020), 2025 là 968 (qua snippet Kineticist — 429, không đọc được).
- **Tín hiệu thực tế:** Kineticist "Is IPDB dying" (ngày CHƯA RÕ, có dữ liệu tới 31/12/2025); thread Pinside về email không trả lời (cũ); Myrient: Hackaday 2026-02-27, TechSpot, Kotaku (chi phí RAM/storage tăng); SteamDB bán cho Nexus Mods vì founder burnout (qua snippet, ngày CHƯA RÕ). **Recurrence:** IPDB chủ yếu 1 nguồn có xung đột lợi ích (Kineticist vận hành DB cạnh tranh); mô hình "người duy trì đơn lẻ kiệt sức/hết tiền" lặp lại ở ≥3 site.
- **Cách họ tự xoay xở hiện nay:** OPDB (có API, không thay thế 1:1), DB của Kineticist, Pinside; với Myrient: Internet Archive, mirror.
- **Hậu quả:** Dữ liệu mới không được ghi nhận, tri thức nằm trong forum rời rạc; phụ thuộc vào một người duy trì.
- **Khoảng trống nghi ngờ (SUY LUẬN):** Mô hình "đóng góp phân tán + chuyển giao cho người kế nhiệm" cho DB hobby một người duy trì.
- **Điều chưa biết + phản bác + giới hạn:** Phản bác: đã có thay thế (OPDB, Kineticist); Kineticist có xung đột lợi ích. Giới hạn: bằng chứng yếu, ngách hẹp.
- **Fit sơ bộ với Resurrection (SUY LUẬN):** Khớp chủ đề nhưng ngách nhỏ, bằng chứng yếu.

---

## Vùng đã tìm nhưng ít kết quả (pass 1)

- Facebook Groups bị cấm hàng loạt: chỉ có sóng 6/2025 và một ca 11/2025 (NZ, 73.000 thành viên); không tìm thấy sự kiện 2026.
- Imgur/link ảnh hỏng trong forum cũ: chủ yếu 2023 + thread rate-limit Discourse 12/2025; không có tín hiệu 2026 mới.
- Goodreads: than phiền kéo dài nhưng không có sự cố 2026 cụ thể; thay thế (StoryGraph, Hardcover) được đánh giá ổn → phản bằng chứng cho "nhu cầu chưa đáp ứng".
- Google Maps reviews: khiếu nại 2026 chủ yếu từ chủ doanh nghiệp (review biến mất), không phải người dùng mất niềm tin — để pass 2.
- goo.gl: Google đã đảo ngược một phần (8/2025); không có đo lường tác động 2026.
- UK Online Safety Act: phần lớn đóng cửa 2025; báo cáo Big Brother Watch 9/2026 (qua snippet) — có thể đào thêm ở pass 2.
- Wikipedia: lượt xem người giảm ~8% (2025); CEO (Axios 2026-10-02) nói ít người đọc → ít editor, nhưng không có số liệu editor 2026.
- App shutdown (Pocket 2025, Wondery 2026, Copilot Podcasts 2026-08-18): tác động nhỏ, có thay thế.

## Gợi ý cho pass 2
- Kiểm tra sau-20/11 trạng thái Apple Support Community và độ phủ của mirror/Archive Team.
- Tìm thread Reddit/HN của chính người dùng (không phải báo) cho B-01 và B-02.
- Agent C: kiểm tra Indie Wiki Buddy, Answer Overflow, Apple Community Archive mirror, Arctic Shift.
