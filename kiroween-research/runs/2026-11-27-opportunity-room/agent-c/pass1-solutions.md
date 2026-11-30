# Agent C, Pass 1: Giải pháp hiện có và khả năng can thiệp

- Ngày truy cập mọi nguồn và ngày chạy mọi kiểm tra trực tiếp: **2026-11-27**.
- Khoảng 38 lượt search/fetch/curl. Các kiểm tra trực tiếp chỉ đọc, gồm HTTP status, robots.txt, Wayback availability API và GitHub API. Tài liệu tải về nằm trong `agent-c/scratch/` và được coi là dữ liệu không tin cậy.
- Nhãn dùng trong file: **ĐÃ XÁC MINH** (tôi tự đọc hoặc tự kiểm tra) / **SUY LUẬN** / **GIẢ THUYẾT** / **CHƯA RÕ**.
- Giới hạn kỹ thuật trong phiên này:
  - (1) Wayback CDX API trả **429 Too Many Requests** cả hai lần thử, nên tôi **không đo được độ phủ** (số thread đã được lưu) của Apple và RPG Maker. Tôi chỉ kiểm tra được từng URL qua `archive.org/wayback/available`.
  - (2) `www.reddit.com` **không phân giải DNS** từ mạng của tôi, nên tôi không tự kiểm tra được RSS Reddit sau 13/11. Riêng `old.reddit.com` thì kiểm tra được.
  - (3) Bài Automaton bản tiếng Anh chỉ fetch được tiêu đề. Bản tiếng Nhật đọc được.

---

## Bảng tóm tắt

| ID | Giải pháp hiện có + trạng thái/ngày | Phần đã giải | Khoảng trống còn lại | Truy cập dữ liệu | Demo | Kiểm tra có thể bác bỏ |
|---|---|---|---|---|---|---|
| A-01 Apple | Mirror không chính thức **discussions-apple.com** (thông báo 2026-11-12): giữ nguyên path URL, có search, liệt kê 35.128 thread. Archive Team có dashboard tracker `applediscussions` và mục Deathwatch 2026-11-20. Wayback có snapshot thread cũ (2026-11-16) | Mirror có search, đổi domain là đọc được (cho phần đã khôi phục). Wayback có bản lưu từng trang | Thread cũ chưa có trên mirror (ví dụ `/thread/3216122` → 404 trên mirror nhưng có trên Wayback). URL gốc 301 về trang chủ support.apple.com, nên tiện ích Wayback (kích hoạt khi gặp 404) có lẽ không bắt được. Chưa có tìm kiếm theo đời máy/OS | Link tới Wayback/mirror: rủi ro thấp. Rehost nội dung (bản quyền của tác giả + điều khoản Apple): CHƯA RÕ, rủi ro trung bình | **M–H** (resolver) | Lấy mẫu khoảng 100 URL thread cũ từ link ngoài: nếu ≥90% đã mở được bằng cách đổi domain sang mirror hoặc qua Wayback, và mirror sẽ phủ hết, thì khoảng trống gần bằng 0 |
| A-04 RPG Maker (+ forum hobby) | FAQ chính thức (2026-06-09): "No… no plans to provide a public archive". Tweet @tkool_dev 2026-06-12 (qua Automaton): "đang điều chỉnh cách lưu trữ". **Đến 11-27 không thấy cập nhật** và FAQ vẫn giữ chữ "No". Deathwatch 2026-12-11. Mod/admin tự lưu (thông tin gián tiếp). Wayback có trang chủ (2026-11-15). Tilt Forums đã thành static archive (ĐÃ XÁC MINH) | Tilt đã giải xong. RPG Maker: một phần nội dung có lẽ nằm trên Wayback (CHƯA RÕ độ phủ) | RPG Maker: không có bản lưu chính thức có thể tìm kiếm. Tệp đính kèm/plugin bị xóa. Không có ánh xạ kiến thức sang MZ/MV. **robots.txt chặn mọi bot trừ Googlebot** | Nội dung thuộc bản quyền của từng tác giả. robots.txt cấm crawler chung. Plugin có license riêng. Demo nên dùng **bản ghi Wayback** hoặc mẫu nhỏ có trích dẫn | **M** | Hỏi KOMODO/GGG hoặc theo dõi @tkool_dev: nếu GGG phát hành bản lưu chính thức có search trước 12-11 thì khoảng trống đóng |
| A-02 Reddit RSS | RSSHub **không có route Reddit**; issue #23725 (2026-10-29) bị đóng "not_planned". RSS-Bridge có bridge Reddit, 2 issue mở 09/2026, trạng thái sau 11-13 CHƯA RÕ. Mẹo token `feed=`/`user=` (1 nguồn phụ, 2026-06-13). old.reddit `.rss` → **302 sang trang đăng nhập** (ĐÃ XÁC MINH 11-27). Lemmy RSS 200 | Lối thoát sang fediverse đã có | Không có cầu nối hợp lệ cho người đọc không phải mod | **Đỏ**: Reddit chủ động khóa; Data API đóng 03/2027; scrape vi phạm điều khoản | **L** | Nếu Reddit cấp token RSS cá nhân chính thức sau 11-13 thì gap đóng; nếu không, mọi sản phẩm đều trái ToS |
| A-03 Wayback/báo | archive.today, Perma.cc, Webrecorder/Browsertrix, Save Page Now. IA FAQ cập nhật 2026-05-19. Kiến nghị 06/2026. Không tìm thấy thỏa thuận nào sau 06/2026 | Lưu thủ công từng trang | Lưu trữ hàng loạt có sự đồng ý của publisher | **Đỏ/vàng**: publisher chặn bằng robots/Cloudflare | **L** | Một publisher lớn bỏ chặn hoặc IA công bố thỏa thuận |
| A-05 Strava | API Policy hiệu lực 2026-06-01. Tích hợp thiết bị (Garmin/Coros) không bị ảnh hưởng. Bulk export, FitTrackee/Endurain, Ride with GPS API | Lấy dữ liệu của chính mình qua export | Đồng bộ liên tục miễn phí | Xanh với export cá nhân. Vàng với API | **M** nhưng cạnh tranh đông | Người dùng có thiết bị Garmin đồng bộ thẳng thì không cần Strava API |
| B-01 mô hình | Không thấy công cụ chung nào vừa lưu trữ vừa giữ URL/search. Các mảnh rời: ArchiveBot (commit 2026-09-08), browsertrix-crawler (2026-11-26), forum-dl (2026-08-01, xuất JSONL/WARC), tiện ích Wayback (2026-10-27) | Thu thập có công cụ | Xử lý redirect "soft-404" (301 về trang chủ), tìm kiếm thống nhất qua nhiều archive, gói bàn giao cho operator | Như A-01 | **M–H** | Xem phần C-01 |
| B-03 Fandom | **Indie Wiki Buddy** hoạt động (repo cập nhật 2026-11-25, 548 sao): chuyển hướng và lọc kết quả search; ngoài ra có BreezeWiki | Người đã cài extension được chuyển sang wiki sống | Người không cài extension; thứ hạng Google; phát hiện bài bị chép ngược | CC BY-SA: mở | **M** (fit Resurrection thấp) | Thị phần extension so với lưu lượng Google: chưa có số |
| B-06 Discord | Answer Overflow (commit 2026-11-11). Discord Server Web Pages (2026-11-16) và Channel Messages (giữa 12/2026). DiscordChatExporter (2026-11-14). Discord Ferry | Nội dung **mới** từ giữa 12/2026 của server Discoverable (≥1.000 thành viên) | **Tin nhắn trước giữa 12/2026 bị loại**; server nhỏ; EU/UK/CA/BR/AU/KR mặc định tắt | Bot cần quyền admin. Self-bot vi phạm ToS. Cần sự đồng ý của người viết | **M** | Kiểm tra Answer Overflow có index lịch sử cũ của forum channel không: nếu có, khoảng trống hẹp |
| A-08 thiết bị cloud | pywemo: setup/reset **không cần cloud** (README; commit 2026-11-24). Home Assistant Wemo integration chạy local | Người kỹ thuật dùng được | Hộ không chuyên: không có app GUI để setup lại sau reset | Thiết bị của chính mình: xanh | **M** | Nếu Home Assistant đã có luồng setup Wemo bằng GUI thì gap đóng |

---

## A-01: Apple Support Community

### 1. Giải pháp hiện có

- **Mirror cộng đồng discussions-apple.com.** ĐÃ XÁC MINH bằng cách tự fetch ngày 11-27.
  - Trang chủ ghi: "An unofficial, searchable archive of questions and answers from the Apple Support Community… Discussions are still being added to the archive."
  - Bài "We saved the Apple Support Community. Here is what comes next" (Posted on Nov 12, 2026): "Every thread keeps its original URL path, so if you have an old link, just replace discussions.apple.com with discussions-apple.com."
  - Kế hoạch đã công bố: "Coming soon": đăng nhập lại bằng Sign in with Apple, tạo thảo luận mới, trả lời mọi thread đã lưu, "verification bot" để nhận lại tài khoản/level/điểm.
  - Mục `/latest/` ghi "Recently archived 35,128", 703 trang. SUY LUẬN: đây có lẽ chỉ là danh sách gần đây, không phải tổng số. Tổng số thread thì CHƯA RÕ.
  - Có RSS (`/feed.xml`). robots.txt cho phép crawl thread và chặn `/search/`.
  - **Thread cũ `/thread/3216122` → 404 trên mirror** (có thử cả dạng có dấu `/` cuối). ĐÃ XÁC MINH. Vậy mirror chưa phủ hết, ít nhất với thread cũ.
  - Người vận hành: ẩn danh, ghi "Community archive team". Mô hình tài chính và độ bền: CHƯA RÕ. Cần lưu ý rủi ro thương hiệu, vì tên miền gần giống apple.com.
- **Internet Archive Wayback.** ĐÃ XÁC MINH qua availability API.
  - `discussions.apple.com/thread/3216122` có snapshot `20261116221245`, chụp trong giai đoạn read-only.
  - Độ phủ tổng: **CHƯA RÕ**, vì CDX trả 429.
- **Archive Team.**
  - Deathwatch có dòng "2026-11-20: Apple Discussions closes after going read-only on 2026-11-10". ĐÃ XÁC MINH.
  - `tracker.archiveteam.org/applediscussions/` trả 200 và hiển thị "Applediscussions tracker Dashboard". Tuy nhiên `stats.json` trả 404, nên tôi **không biết** tiến độ hay số item đã xong. Việc tracker tồn tại cho thấy đã có dự án warrior (SUY LUẬN có cơ sở).
  - Trang wiki `Apple_Support_Community` trả 404, khớp với kết quả của Agent A.
  - WARC của Archive Team thường được đưa lên IA và phát lại qua Wayback (SUY LUẬN, theo cách Archive Team vẫn làm). Điều đó nghĩa là có bản lưu nhưng **không có search toàn văn**.
- **Thay thế "chính thức":** Apple trỏ người dùng sang getsupport.apple.com, MacRumors Forums, r/applehelp (Agent B/MacRumors). Không có bản lưu nào của Apple.

### 2. Phần đã giải và khoảng trống

- **Đã giải (cho phần đã khôi phục):** đọc được, tìm được, giữ được path. Mirror đã làm đúng ý tưởng "đổi domain" và "tìm kiếm" mà Agent A/B định đề xuất. → Một sản phẩm kiểu "Apple archive search" **đã có đối thủ trực tiếp**, chạy trước 2 tuần, và đang có kế hoạch mở lại cho đăng bài.
- **Khoảng trống còn lại:**
  1. **Độ phủ thread cũ.** Thread 3216122 có trên Wayback nhưng không có trên mirror. ĐÃ XÁC MINH với 1 mẫu; tỷ lệ chung là CHƯA RÕ.
  2. **Resolver link chết.** URL gốc trả **301 → `https://support.apple.com/`**, chứ không trả 404 (Agent A xác minh; tôi không chạy lại). Tiện ích Wayback Machine chính thức thường gợi ý bản lưu khi gặp lỗi 4xx/5xx. Một redirect 301 về trang chủ là "soft-404" nên rất có thể **không kích hoạt** gợi ý. SUY LUẬN, chưa test bằng extension thật. Người đọc blog hay StackExchange bấm link cũ sẽ chỉ thấy trang chủ hỗ trợ.
  3. **Tìm theo ngữ cảnh thiết bị cũ** (model, macOS/iOS version, đánh dấu câu trả lời đã lỗi thời). Mirror chỉ có search thông thường. Đây là GIẢ THUYẾT về nhu cầu.
- Phản bác chất lượng (Snell, Warren qua Agent B): giá trị nội dung có thể thấp.

### 3. Truy cập dữ liệu

- Tôi không đọc được Điều khoản của Apple Support Community: `discussions-kr-prz.apple.com/terms` chỉ thấy qua search. CHƯA RÕ. Thông thường người viết giữ bản quyền và cấp license cho nhà vận hành; bên thứ ba **không** có license (SUY LUẬN).
- **Chỉ trỏ link (resolver) tới Wayback/mirror:** rủi ro thấp, vì không sao chép nội dung. **Rehost và index toàn văn:** rủi ro bản quyền + thương hiệu Apple. Mirror hiện có đang gánh rủi ro này.
- Lấy dữ liệu: Wayback availability API dùng được. CDX bị rate-limit mạnh (429 ngay, kiểm tra 11-27). Mirror có robots cho phép đọc thread, nhưng không có API công khai (`/api/` bị disallow).

### 4. Giới hạn tích hợp

- CDX 429: demo phải cache và giới hạn lượng truy vấn.
- Mirror có thể thay đổi hoặc biến mất. Nó là dự án ẩn danh.

### 5. Khả thi (SUY LUẬN) và kiểm tra bác bỏ

- Resolver "URL cũ → mirror → Wayback → Archive Team" dưới dạng extension/bookmarklet + trang web: **khả thi cao**, 1–2 ngày. Nhưng câu chuyện yếu nếu mirror sớm phủ hết.
- **Kiểm tra bác bỏ nhỏ nhất:** lấy khoảng 100 URL `discussions.apple.com/thread/...` từ link ngoài (StackExchange, blog), rồi kiểm tra (a) mirror trả 200 và (b) Wayback available. Nếu (a) ≥90% thì resolver gần như vô nghĩa. Nếu (a) thấp nhưng (b) cao, resolver có giá trị. Nếu cả hai đều thấp, đây là mất mát thật, nhưng hackathon không cứu được.
- Kiểm tra thứ hai: cài tiện ích Wayback và mở 1 URL Apple cũ, xem có gợi ý bản lưu hay không.

---

## A-04: RPG Maker Forums và forum hobby đóng cửa

### 1. Giải pháp hiện có

- **Lập trường chính thức.** ĐÃ XÁC MINH bằng cách tự đọc thread "RPG Maker Web Forum Closure FAQ" (tác giả RPGMakerWeb, Jun 9, 2026), kiểm tra 11-27:
  - "Will there be an archive or backup of the forum? **No.** There are currently no plans to provide a public archive or backup…"
  - "Attachments and images… will no longer be accessible."
  - Lịch: đăng ký đóng 06-11, read-only 06-18, "Dec. 11th, 2026 (JST) – The forum will be permanently closed".
  - Thread bị khóa; bài cuối ngày Jun 18, 2026. **FAQ chưa được sửa** dù có tweet ngày 06-12.
- **Tín hiệu đảo chiều.** ĐÃ XÁC MINH qua Automaton JP, xuất bản 2026-06-12 20:38. @tkool_dev đăng trên X: 「現在、RPG Maker ForumsおよびツクールWEBフォーラムのコミュニティ資産について、アーカイブ化の方法を調整しております。」, nghĩa là "đang điều chỉnh cách lưu trữ tài sản cộng đồng". Tweet không nêu hình thức hay thời hạn. **Không tìm thấy cập nhật nào từ 06-12 tới 11-27** qua search. Đây là CHƯA RÕ, chưa thể khẳng định là không có.
  - Thread RPG Maker Guild "Concerns about Information on RPG Maker Web Forums" (2026-06-19): thành viên nói lại rằng GGG có nhắc tới "searchable archive" và đang đàm phán với công ty sở hữu forum cũ (KOMODO). Đây là thông tin gián tiếp, chưa xác minh. Admin/mod đang tự lưu "as well as they can".
- **Trạng thái site 11-27:** `forums.rpgmakerweb.com` trả 200, vẫn đọc được, sitemap cập nhật 2026-11-27. ĐÃ XÁC MINH.
- **robots.txt (ĐÃ XÁC MINH):** chỉ Googlebot được phép. `User-agent: * Disallow: /` kèm `Crawl-delay: 10`. Như vậy crawler tự viết **không được phép** theo robots.
- **Wayback:** trang chủ có snapshot `20261115184008`. Độ phủ thread: CHƯA RÕ (429).
- **Archive Team:** Deathwatch có dòng "2026-12-11: RPG Maker Forums … and ツクールフォーラム will close" (ĐÃ XÁC MINH). Tracker `/rpgmaker/` và `/rpgmakerweb/` trả 404. Có thể dự án mang tên khác hoặc chỉ chạy qua ArchiveBot: CHƯA RÕ.
- **Cộng đồng:** Save Point thông báo lưu tài nguyên (qua snippet). Thread trên Godot forum về việc "migrate" (qua snippet).
- **Tilt Forums:** `tiltforums.com` ngày 11-27 hiển thị "This is an archived post… static version of the site which has been kept online for historical purposes". ĐÃ XÁC MINH. → **Đã giải xong.** Agent A ghi đúng.
- **The Helper:** site trả 200; robots.txt cho phép `User-agent: *` và chỉ chặn bot AI (GPTBot, Google-Extended, ClaudeBot, PerplexityBot…). ĐÃ XÁC MINH. Điều này **mâu thuẫn một phần** với nhận định "hidden from search engines" của Agent A. Có thể ẩn bằng meta noindex ở phần archive, tôi chưa kiểm tra: CHƯA RÕ. Những gì chắc chắn là site chặn bot AI.
- **Công cụ chung:** ArchiveBot (pushed 2026-09-08), browsertrix-crawler (pushed 2026-11-26, 1.202 sao), forum-dl (pushed 2026-08-01, "export to JSONL, mailbox, WARC"). Tất cả đều là công cụ **thu thập**, không phải lớp tìm kiếm hay tri thức.

### 2. Phần đã giải và khoảng trống

- Đã giải: Tilt (static), một phần RPG Maker trên Wayback/Archive Team (độ phủ CHƯA RÕ).
- Khoảng trống RPG Maker (nếu GGG không phát hành gì):
  - (a) bản lưu **có thể tìm kiếm**;
  - (b) **tệp đính kèm/plugin**: tệp trên forum bị xóa, Wayback thường không lưu tệp tải xuống đầy đủ (SUY LUẬN);
  - (c) liên kết kiến thức cũ (VX Ace/MV) với engine hiện tại (MZ).
- Rủi ro cho ý tưởng: GGG có thể công bố bản lưu ngay trước 12-11, đúng lúc hackathon. Nếu vậy (a) bị xóa ngay.

### 3. Truy cập dữ liệu

- robots.txt cấm crawler chung. Bản quyền thuộc từng tác giả. Plugin có license riêng (nhiều plugin RPG Maker có điều khoản "credit / non-commercial", SUY LUẬN).
- Đường hợp lệ nhất cho demo: **truy vấn Wayback từng trang** (thay vì tự crawl site gốc) với mẫu nhỏ, hiển thị trích đoạn + link về bản lưu. Hoặc dùng nội dung do chính tác giả gửi lên (opt-in).

### 4. Giới hạn

- Hạn chót 2026-12-11 JST, sau hạn nộp bài hackathon (2026-12-05). Demo vẫn chạy với site gốc còn sống, nhưng câu chuyện "hồi sinh" cần site đã chết; thời điểm này hơi lệch.
- Crawl-delay 10 giây: tôn trọng nó thì 1,4 triệu tin không thể lấy xong trong 2 tuần.

### 5. Khả thi và kiểm tra bác bỏ

- Demo "kho tri thức có thể tìm kiếm từ bản lưu Wayback của một forum chết", dùng một tập nhỏ (vài trăm thread về plugin): **M**.
- **Kiểm tra bác bỏ:** (1) theo dõi @tkool_dev và trang RPG Maker Official, hoặc hỏi KOMODO, để biết có bản lưu chính thức trước 12-11 không. (2) Lấy mẫu 50 URL thread từ sitemap rồi kiểm tra Wayback availability. Nếu <30%, mất mát thật và nghiêm trọng nhưng demo không có dữ liệu. Nếu >80%, khoảng trống chỉ còn là khả năng tìm kiếm.

---

## A-02: Reddit RSS và API

1. **Giải pháp hiện có:**
   - **RSSHub:** issue #23725 "Alternative Reddit route… due to native RSS sunset" (mở 2026-10-29), maintainer TonyRL trả lời "There's no reddit route in RSSHub", đóng `not_planned` cùng ngày. ĐÃ XÁC MINH qua GitHub API.
   - **RSS-Bridge:** có Reddit bridge; issue mở 2026-09-09 và 2026-09-13. Hoạt động sau 11-13: CHƯA RÕ.
   - **Mẹo token cá nhân** (`?feed=…&user=…` lấy từ cài đặt tài khoản), giới hạn khoảng 1 request/phút/feed. Nguồn duy nhất là news.lavx.hu (ngày đăng 2026-06-13; bài tự mâu thuẫn về năm). Còn sống sau 11-13 hay không: CHƯA RÕ.
   - **Bazqux** dùng OAuth với Reddit API (bình luận NewsBlur 12/2023, cũ).
   - **old.reddit:** `old.reddit.com/r/rss/.rss` → 302 sang `/login/?reason=lor2`. ĐÃ XÁC MINH 11-27. Như vậy mẹo dùng old.reddit đã chết với khách chưa đăng nhập.
   - **Lemmy:** `lemmy.world/feeds/c/technology.xml` trả 200 `application/rss+xml`. ĐÃ XÁC MINH.
   - Không tìm thấy báo cáo nào sau 11-13 xác nhận hành vi thực tế. CHƯA RÕ.
2. **Đã giải / khoảng trống:** mod có Devvit Discord Relay; người đọc thường không còn đường hợp lệ. Reddit nói rõ "there is no replacement".
3. **Truy cập dữ liệu: đỏ.** Reddit chủ động khóa, Data API đóng 03/2027, scraping trái điều khoản. Mọi cầu nối đều là chơi trò mèo vờn chuột với nền tảng.
4. **Giới hạn:** yêu cầu đăng nhập; rate limit; không được cấp key API mới sau 10-31.
5. **Khả thi: L** cho bất kỳ thứ gì liên quan tới Reddit. Phiên bản an toàn hơn là "RSS cho cộng đồng mở" (Lemmy, Discourse, forum), nhưng đã có RSSHub, RSS-Bridge, Openrss. **Kiểm tra bác bỏ:** một reader lớn (NetNewsWire/Inoreader) công bố còn hỗ trợ Reddit qua OAuth người dùng sau 11-13. Nếu có thì khoảng trống đã được giải bằng con đường chính thức.

---

## A-03: Wayback bị báo chí chặn (ngắn)

- **Hiện có:** archive.today, Perma.cc, Webrecorder/Browsertrix (browsertrix-crawler pushed 2026-11-26), Save Page Now. Trang FAQ của IA "Publishers blocking the Wayback Machine" cập nhật 2026-05-19 (qua search). Kiến nghị 06/2026 (Boing Boing 2026-06-08). EFF 2026-03.
- **Không tìm thấy** thỏa thuận IA–publisher nào sau 06/2026 (search 11-27). CHƯA RÕ.
- **Khoảng trống:** lưu trữ hàng loạt có đồng ý, hoặc "dark archive" của thư viện. Đây là bài toán pháp lý và quan hệ, không phải kỹ thuật.
- **Dữ liệu: đỏ/vàng.** Lưu cá nhân thì được; lưu trữ công khai thì đi ngược ý muốn của publisher.
- **Demo: L.** **Kiểm tra bác bỏ:** kiểm tra lại robots.txt của 20 site trong danh sách Nieman. Nếu nhiều site đã bỏ chặn, vấn đề đang tự giải.

## A-05: Strava API (ngắn)

- **Hiện có:** Strava API Policy hiệu lực 2026-06-01, yêu cầu subscription (khoảng 11,99 USD/tháng theo báo chí). Dev cũ có hạn 06-30. Tích hợp thiết bị (Garmin/Coros/Amazfit) không bị ảnh hưởng. Bulk export (GPX/FIT). FitTrackee, Endurain. Ride with GPS có API miễn phí. Nguồn: qua search (strava.com/legal/api_policy, TechRadar, intervals.icu forum). Chưa đọc trực tiếp trang policy.
- **Đã giải:** người có thiết bị lấy dữ liệu thẳng từ hãng; người trả phí vẫn dùng app tự host.
- **Khoảng trống:** người dùng miễn phí muốn đồng bộ liên tục.
- **Dữ liệu:** export dữ liệu của chính mình là hợp lệ (xanh). API cho người không trả phí bị đóng.
- **Demo: M** nhưng cạnh tranh đông và fit Resurrection thấp. **Kiểm tra bác bỏ:** đa số người dùng app tự host có thiết bị Garmin/Coros không. Nếu có, họ đã có đường thay thế.

## A-06: Báo địa phương (một đoạn)

Không tìm giải pháp riêng trong pass này. Những thứ đã biết là kho báo số hóa (Chronicling America, kho thư viện bang, newspapers.com trả phí) và dự án cứu kho bài khi báo đóng cửa. Danh sách này là SUY LUẬN từ kiến thức chung, chưa xác minh trạng thái 2026. Truy cập dữ liệu bị ràng buộc bởi bản quyền publisher. Can thiệp phần mềm khó thay được vai trò nhà báo. Demo: L.

## A-07: Blog công thức × AI Mode (một đoạn)

Không nghiên cứu sâu. Đã có trình trích công thức và app quản lý công thức (Paprika, Mealie, Tandoor; trạng thái 2026 CHƯA RÕ). Khoảng trống "truy nguồn công thức AI" khó đo, và dữ liệu thuộc bản quyền từng blog. Fit Resurrection thấp. Demo: L–M.

---

## B-01: Mô hình chung "cộng đồng hỗ trợ của hãng đóng cửa"

- **Trạng thái ngày 11-27 (curl, ĐÃ XÁC MINH):**

  | Site | Kết quả |
  |---|---|
  | `googlenestcommunity.com` | 301 → `support.google.com/googlenest/community` (link sâu cũ có lẽ cũng thành soft-404, SUY LUẬN) |
  | `community.simplisafe.com` | 404 |
  | `community.oneplus.com` | 200 (có thể là site global, không phải NA: CHƯA RÕ) |
  | `discourse.keycloak.org`, `discuss.ropensci.org` | Không phản hồi hoặc DNS lỗi từ mạng của tôi (000). Có thể đã gỡ: CHƯA RÕ |
  | Salesforce Trailblazer feed | 200 |

- Archive Team Deathwatch có ghi Keycloak (read-only 09, đóng 12/2026) và rOpenSci (03/2026). ĐÃ XÁC MINH qua trang Deathwatch.
- **Có công cụ chung nào không?** Không thấy sản phẩm nào kết hợp được (thu thập + giữ URL + search + soft-404 redirect). Các mảnh rời đều đang hoạt động: ArchiveBot, Browsertrix, forum-dl, tiện ích Wayback (pushed 2026-10-27). Mirror kiểu discussions-apple.com là giải pháp riêng cho từng site. Phần "export cho operator" của Discourse/XenForo tôi chưa kiểm tra: CHƯA RÕ.
- **Kết luận (SUY LUẬN):** khoảng trống chung đáng tin nhất là **lớp phân giải link chết dạng soft-404** (xem C-01), không phải "lưu trữ", vì Archive Team và Wayback đã làm phần thu thập.

## B-03: Fandom → wiki độc lập

- **Indie Wiki Buddy:** repo `IndieWikiBuddy/indie-wiki-buddy` pushed 2026-11-25, 548 sao, không archived; repo dữ liệu cũng cập nhật 2026-11-25. ĐÃ XÁC MINH qua GitHub API. Chức năng (theo hiểu biết, SUY LUẬN): chuyển hướng từ Fandom sang wiki độc lập và lọc hoặc đẩy kết quả trên trang tìm kiếm. Ngoài ra có BreezeWiki, là frontend không quảng cáo; trạng thái 2026 CHƯA RÕ.
- **Đã giải:** người đã cài extension. **Còn lại:** đa số người đọc không cài; thứ hạng Google; phát hiện nội dung bị chép ngược sang bản Fandom (vụ GTA Wiki).
- **Dữ liệu:** CC BY-SA, nên mở. **Demo: M.** Fit Resurrection thấp. **Kiểm tra bác bỏ:** số người dùng của Indie Wiki Buddy (Chrome Web Store/AMO) so với lưu lượng search. Nếu extension đã phủ được phần lớn người dùng quan tâm thì không còn chỗ.

## B-06: Tri thức bị khóa trong Discord

- **Discord (bài blog chính thức, ĐÃ XÁC MINH, xuất bản 2026-10-27):**
  - Server Web Pages từ 2026-11-16; Channel Messages "mid-December 2026".
  - Chỉ áp dụng cho Discoverable Servers: "at least 1,000 members… at least eight weeks old".
  - "Messages from before mid-December 2026 aren't included, regardless of your setting."
  - EU, UK, Canada, Brazil, Australia, South Korea: mặc định tắt. Người dùng tuổi teen bị loại.
  - Không có API hay export cho bên thứ ba.
- **Answer Overflow:** repo pushed 2026-11-11, 2.028 sao. Các commit gần nhất gỡ PostHog/Sentry/Axiom. Đây có thể là cắt giảm chi phí; liệu dự án có đang thu hẹp không là CHƯA RÕ. Trang chủ trả 429 với curl.
- **DiscordChatExporter:** pushed 2026-11-14, 12.462 sao. **Discord Ferry:** theo Agent B, phát hành 2026-11-26.
- **Đã giải:** nội dung mới của server lớn (Discord tự làm); server có cài Answer Overflow.
- **Khoảng trống:** **lịch sử trước 12/2026**, server dưới 1.000 thành viên, người dùng ở EU/UK…, và chuyển đổi chat thành Q&A có cấu trúc.
- **Dữ liệu:** chỉ hợp lệ khi qua bot do admin cài hoặc export do admin chạy. Self-bot vi phạm ToS. Công khai chat cũ cần sự đồng ý (rủi ro quyền riêng tư cao, nhất là với GDPR).
- **Demo: M.** **Kiểm tra bác bỏ:** đọc tài liệu Answer Overflow (`docs.answeroverflow.com/channel-settings/indexing`). Nếu nó đã index cả lịch sử cũ của forum channel thì khoảng trống chỉ còn ở server không cài bot.

## B-05: Dữ liệu liên bang Mỹ (một đoạn)

Đã đông người làm: Data Rescue Project, ICPSR DataLumos, End of Term Archive, tracker của FAS (theo Agent A/B; tôi chưa kiểm tra lại trong pass này). Khoảng trống "dataset X giờ ở đâu, bị sửa gì" có thể có, nhưng nhạy cảm chính trị và đã có tổ chức chuyên trách. Dữ liệu là dữ liệu công (public domain), nên mở. Demo: M. Fit Resurrection: thấp–trung bình.

## B-07: DB hobby (IPDB, Myrient) (một đoạn)

Đã có thay thế: OPDB (có API), Kineticist DB, Pinside. Myrient có mirror và bản trên Internet Archive (theo Agent B). Tôi không xác minh thêm. License dữ liệu IPDB: CHƯA RÕ. Ngách hẹp, demo L–M.

## B-08: Google Workspace for Education, AI/Search cho K-12 (ngắn)

- **Không lấy được nguồn chính của Google** (blog của Chris Phillips, VP Education, 2026-11-03, theo báo chí). Tôi chỉ có tóm tắt từ search của nhiều outlet (tech-insider, PPC Land, Notebookcheck, Bloomberg Gov, EdWeek):
  - (1) Ngày 2026-11-03 Google công bố Gemini/Search cho tài khoản học sinh K-12 **mặc định tắt cho tới khi admin bật**, đảo lại đợt mở rộng 08/2026.
  - (2) Ban đầu báo chí hiểu là trường từ chối AI sẽ mất luôn Search. Sau đó có bài "Google softens school search rule" cho thấy admin có thể bật Search tách riêng khỏi Gemini. Tuy nhiên tính đến khoảng 11-05, **chưa có Search không kèm AI Overviews**.
  - (3) Thời điểm áp dụng mâu thuẫn: "early 2027" theo NYT qua một outlet, nơi khác ghi "chưa công bố".
  - Kết luận: các bài báo nói gì thì ĐÃ XÁC MINH ở mức tóm tắt search; trạng thái chính thức hiện tại là **CHƯA RÕ**.
- **Bộ lọc và công cụ tìm kiếm cho trẻ hiện có** (từ kiến thức chung, trạng thái 2026 CHƯA RÕ): Google SafeSearch ép qua Admin console; tham số `udm=14` ("Web" tab, không có AI Overview); extension chặn AI Overview (nhiều extension công khai, và các district như Fairfax/Niles tự viết theo Agent B); Kiddle (dựa trên Google SafeSearch); bộ lọc của trường (GoGuardian, Securly, Lightspeed); DuckDuckGo có tùy chọn tắt AI. 
- **Kiểm tra bác bỏ:** đọc bài gốc trên blog.google và trang trợ giúp Admin "Manage access to Gemini in Classroom" (support.google.com/a/answer/16291887). Nếu đã có công tắc "Search không AI Overviews" thì khoảng trống đóng.

---

## A-08: Thiết bị gia đình phụ thuộc cloud

- **Wemo (cloud tắt 2026-01-31):**
  - **pywemo** README (ĐÃ XÁC MINH qua GitHub API): "PyWeMo includes the ability to reset and setup devices, without using the Belkin app or needing to create a Belkin account. PyWeMo does not connect nor use the Belkin cloud for any functionality." Có `device.setup(ssid, password)` (chỉ WPA2/AES), các hàm reset, và ghi chú "may not work on all devices". Repo pushed 2026-11-24; release 2.1.2 ngày 2026-02-22.
  - Home Assistant có integration Wemo local, dùng pywemo. Belkin cho biết thiết bị đã gắn HomeKit trước 01-31 vẫn chạy local, nhưng **không thể** thêm vào HomeKit sau ngày đó (trang hỗ trợ Belkin, qua search).
  - **Còn hỏng:** setup lại sau factory reset chỉ làm được qua Python hoặc dòng lệnh. Không thấy GUI nào cho hộ gia đình không chuyên. Việc Home Assistant có luồng setup Wi-Fi Wemo trong UI hay không: CHƯA RÕ. Một thread trên Home Assistant forum chỉ ra rằng nhãn "Local push/polling" không cho biết thiết bị có cần cloud lúc setup lần đầu hay không.
  - **Đường cho người không chuyên:** chưa thấy. → GIẢ THUYẾT có khoảng trống: một app hoặc trang web cục bộ "cứu Wemo" bọc pywemo (khám phá thiết bị, setup Wi-Fi, gắn HomeKit qua bridge). Demo khả thi **M** nếu có thiết bị thật. Không có thiết bị thì không demo được, và đây là rủi ro lớn.
- **Sony audio (ngừng 2026-11-17):** trang hỗ trợ Sony (article 00401117/00398725, sửa lần cuối 05–06/2026, qua search): Netflix, Prime Video, Google Cast, Spotify, Pandora… bị gỡ; phát nhạc local vẫn chạy. Giải pháp hiện có: Bluetooth, AirPlay (nếu model có), cắm thêm thiết bị streaming. **Không phải bài toán phần mềm bên thứ ba:** dịch vụ do nhà cung cấp cắt ở phía server, không thể khôi phục hợp lệ. Fit thấp.
- **Bose SoundTouch:** theo Agent A, Bose giữ app local và mở API. Đây là trường hợp đã được giải bởi chính hãng. Tôi không xác minh.
- **Valetudo/OpenHAB:** Valetudo dành cho robot hút bụi (không liên quan Wemo/Sony). OpenHAB có binding Wemo (SUY LUẬN, chưa kiểm tra năm 2026).
- **Kiểm tra bác bỏ:** tìm trong Home Assistant docs/issue xem đã có config flow "set up Wemo Wi-Fi" chưa. Nếu có, khoảng trống chỉ còn ở người không dùng Home Assistant.

## A-09: Kindle đời ≤2012 (một đoạn)

Chưa nghiên cứu trong pass này (hết ngân sách). Theo kiến thức chung (SUY LUẬN), các hướng xử lý sẵn có gồm Calibre (sideload qua USB), gửi file qua email, và jailbreak/KOReader cho một số đời máy. Thông báo cụ thể của Amazon và trạng thái 2026: CHƯA RÕ. Cần xác minh ở pass 2.

## A-10: App xe hơi đời cũ (một đoạn)

Chưa nghiên cứu. Hướng xử lý có thể có (SUY LUẬN): OBD-II dongle + app bên thứ ba (Torque, Car Scanner), dự án mã nguồn mở theo hãng (ví dụ Home Assistant integration). Thường dính rào cản API riêng và điều khoản. CHƯA RÕ cho các ca cụ thể của Agent A.

---

## Ứng viên mới

### C-01: Resolver "soft-404" cho link forum hỗ trợ đã chết

- **Quan sát:**
  - (ĐÃ XÁC MINH) URL thread Apple cũ 301 về trang chủ support.apple.com (Agent A).
  - (ĐÃ XÁC MINH) `googlenestcommunity.com` 301 về `support.google.com/googlenest/community`.
  - (SUY LUẬN) Tiện ích Wayback chính thức kích hoạt khi gặp mã lỗi, nên không bắt được redirect về trang chủ.
  - (ĐÃ XÁC MINH) Bản lưu tồn tại ở nhiều nơi rời rạc (mirror cộng đồng, Wayback, Archive Team) nhưng không có điểm vào thống nhất.
- **Can thiệp (GIẢ THUYẾT):** extension hoặc trang web nhận một URL forum đã chết, gồm danh sách quy tắc theo domain (Apple, Nest, SimpliSafe, OnePlus, RPG Maker, Keycloak…), rồi thử theo thứ tự: mirror giữ path → Wayback availability → tìm theo tiêu đề. Có thể kèm "hồi sinh" bằng cách tóm tắt câu trả lời và ghi chú phiên bản OS hoặc engine.
- **Dữ liệu:** chỉ trỏ link, không rehost, nên rủi ro thấp. API Wayback availability công khai nhưng bị rate-limit (CDX 429).
- **Đối thủ cần loại trừ:** Wayback extension (chưa test với 301); "Resurrect Pages" và các extension tương tự (trạng thái 2026 CHƯA RÕ); mirror của từng site.
- **Demo: H** (1–2 ngày). Fit Resurrection: trung bình, vì là "hồi sinh link".
- **Kiểm tra bác bỏ nhỏ nhất:** cài tiện ích Wayback chính thức và mở `discussions.apple.com/thread/3216122`. Nếu nó tự gợi ý snapshot 2026-11-16 thì C-01 mất nửa giá trị. Sau đó làm phép đo 100 URL ở mục A-01.

## Nguồn chính đã dùng (truy cập 2026-11-27)

- discussions-apple.com/ , /announcements/archive-mirror/ (Nov 12, 2026), /latest/ , robots.txt
- archive.org/wayback/available?url=discussions.apple.com/thread/3216122 → snapshot 20261116221245; ?url=forums.rpgmakerweb.com → 20261115184008
- wiki.archiveteam.org/index.php/Deathwatch (redirect từ RPG_Maker_Forums); tracker.archiveteam.org/applediscussions/
- forums.rpgmakerweb.com/threads/rpg-maker-web-forum-closure-faq.183960/ (Jun 9, 2026); robots.txt; sitemap.xml
- automaton-media.com/articles/newsjp/20260612-449533/ (2026-06-12)
- guild.rpgmakerofficial.com/t/topic/1908 (2026-06-19)
- tiltforums.com/ ; thehelper.net/robots.txt
- github.com/DIYgod/RSSHub/issues/23725 (2026-10-29); GitHub API search cho RSS-Bridge
- news.lavx.hu/article/reddit-quietly-throttles-rss-feeds-users-find-authenticated-workaround (2026-06-13)
- forum.newsblur.com/t/reddit-feeds-no-longer-showing/10338?page=2 (bài cuối 2023-12-30, cũ)
- discord.com/blog/making-content-from-discoverable-servers-easier-to-discover (2026-10-27)
- GitHub API: pywemo/pywemo (README; pushed 2026-11-24), IndieWikiBuddy/indie-wiki-buddy, AnswerOverflow/AnswerOverflow, Tyrrrz/DiscordChatExporter, mikwielgus/forum-dl, webrecorder/browsertrix-crawler, ArchiveTeam/ArchiveBot, internetarchive/wayback-machine-webextension
- Chỉ qua search, chưa đọc toàn văn: bài báo B-08 (tech-insider, PPC Land, Notebookcheck, EdWeek); trang hỗ trợ Sony 00401117; Strava api_policy; Belkin Wemo support; IA FAQ publishers blocking; EFF 2026-03.
- Không truy cập được: www.reddit.com (DNS), Wayback CDX (429), answeroverflow.com (429), automaton-media.com bản EN (chỉ được tiêu đề), discourse.keycloak.org và discuss.ropensci.org (000).
