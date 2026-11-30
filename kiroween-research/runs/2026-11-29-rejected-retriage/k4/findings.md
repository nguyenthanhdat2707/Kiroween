# K4 findings: kho lưu trữ, thư viện, bộ sưu tập cá nhân, link (29/11/2026)

Phạm vi: A-P4 + O1-B (gộp), C20 + C25 (gộp), C21, C22, C24, C40. Mọi URL truy cập ngày 2026-11-29 (trừ khi ghi khác). Công cụ của tôi không có shell, nên chưa chạy lychee hay API Wayback thật; những chỗ cần chạy được ghi là GIẢ THUYẾT hoặc "phép thử rẻ nhất".

## 1. Bảng kết luận

Điểm 1–5: Impact / Tech (Kiro) / Design / Innovation / Presentation.

| Ý tưởng | Biến thể làm sắc | Q1 chỗ yếu | Q2 ai khổ | Q3 demo | Verdict | Điểm |
|---|---|---|---|---|---|---|
| **A-P4 + O1-B** link "chết nhưng máy tưởng sống" | **Thu hẹp**: "Cứu thread" cho ca Apple Support Community đóng 20/11/2026. Phát hiện 301→gốc/soft-404, chọn bản Wayback **chụp trước ngày chết**, kiểm tiêu đề/thread ID khớp, xuất bản sửa cho người duyệt. Đặt cạnh lychee/Raindrop | ◐ Đúng với công cụ tổng quát (Raindrop, lychee). **Trượt** với công cụ chuyên dụng (Apify aiqlabs, clearfetch đã bắt 301→gốc và soft 404) | ✅ Sự kiện 20/11/2026, đã xảy ra, có người sửa tay (Meta SE/Super User) | ✅ URL từ Stack Exchange API/dump (CC BY-SA) + Wayback; không phần cứng | **REVIVE có điều kiện** (hẹp). Rủi ro lớn: đông đối thủ cùng cuộc thi | 3 / 3 / 3 / **2** / 3 |
| **C20 + C25** thẻ mục lục | (a) delta với catalog online; (b) duyệt theo thứ tự xếp thẻ; (c) mới: "thẻ có gì mà bản ghi không có" (ghi chú tay, mã người biên mục, dấu kiểm duyệt) | ✗ cho (a) và (b): Convert-a-Card (BL), pipeline Thụy Điển đã làm (a); Copyright Office VCC có (b). ◐ cho (c) | ◐ Berlin 8/2025–2/2026: sử gia, nhà nghiên cứu nguồn gốc phản đối hủy thẻ; nói thẻ có thông tin chưa chuyển sang số | ◐ Dữ liệu có (BPL CC0, ~410k thẻ). Thiếu cặp thẻ↔bản ghi có đáp án | **WEAK** | 3 / 3 / 3 / 2 / 3 |
| C21 Mukurtu | không | không tìm thấy | không | — | **STAY DEAD** | — |
| C22 Palm | no-device: file Palm Desktop .DAT/.DBA → CSV/vCard/iCal | ✗ đã có công cụ chuyển file | ✗ chỉ thread cũ | ✅ nhưng vô nghĩa | **STAY DEAD** | 1 / 2 / 2 / 1 / 2 |
| C24 microfiche | no-device: hậu xử lý ảnh microfilm đã quét (Chronicling America) | ✗ chính LOC đang OCR lại | ◐ | ✅ | **STAY DEAD** | 2 / 3 / 3 / 1 / 3 |
| C40 Tropy | không | không tìm thấy | không | ✗ không có khay mẫu | **STAY DEAD** | — |

## 2. Từng ý tưởng

### 2.1 A-P4 + O1-B: link chết mà máy tưởng sống

**Đối thủ mạnh nhất (2025–2026) và chỗ họ làm được hay không**

| Công cụ | Làm được | Bằng chứng | Nhãn |
|---|---|---|---|
| Raindrop.io Pro "Broken links" | Cờ link hỏng theo 3 chế độ: Basic (404/410), Default (+DNS không phân giải), Strict (+chậm, lỗi server, quá nhiều redirect). **Không có chế độ so nội dung** | https://help.raindrop.io/broken-links | ĐÃ XÁC MINH (K4-C1) |
| lychee | README liệt kê "Handle redirects", `--max-redirects` mặc định 10. Tôi **không** thấy cờ soft-404/homepage-redirect trong README (chỉ tìm theo từ khóa "redirect", một phần README) | https://github.com/lycheeverse/lychee/blob/master/README.md | ĐÃ XÁC MINH một phần; coordinator nêu thêm `--suggest`, `--archive` (tôi chưa mở) |
| Linkwarden, Karakeep | Lưu bản sao trang (PDF/ảnh/monolith) để chống link rot. README không nói quét link hỏng định kỳ hay phát hiện soft-404 | https://github.com/linkwarden/linkwarden/blob/main/README.md ; https://github.com/karakeep-app/karakeep | snippet-only; **CHƯA RÕ** về scanner |
| Pinboard, ArchiveBox | Pinboard: gói archiving trả phí (HN, 2024, snippet). Không tìm thấy tài liệu về soft-404. ArchiveBox chưa tra | https://news.ycombinator.com/item?id=41533958 | CHƯA RÕ |
| Apify `aiqlabs/dead-link-checker` | **Đã bắt**: 301→trang chủ ("redirect_to_home"), 200 mà nói "not found" ("soft_404"), gợi ý đích từ sitemap, trả `waybackUrl`. Hạn chế: 1 user tổng, IA chặn IP Apify (cần proxy), đầu vào là *site của bạn*, không phải danh sách link trong bài của người khác | https://apify.com/aiqlabs/dead-link-checker | ĐÃ XÁC MINH |
| Apify `clearfetch/broken-link-checker` | Soft 404, chuỗi redirect, cert hết hạn; 4 user tổng | https://apify.com/clearfetch/broken-link-checker | ĐÃ XÁC MINH |
| `benhoyt/soft404` | Cài đặt thuật toán Bar-Yossef 2004 (thử URL ngẫu nhiên cùng thư mục, so nội dung). Tác giả: có thể đã "bit rot" | https://github.com/benhoyt/soft404 | ĐÃ XÁC MINH |
| Wayback Machine Link Fixer (WordPress) | Tự chuyển người đọc sang bản lưu khi link chết (PCMag, 2/2026). Chưa rõ cách xử lý soft-404 | https://uk.pcmag.com/website-app-building-tools/163026/hate-dead-links-the-wayback-machine-has-the-wordpress-plug-in-for-you | snippet-only |
| `404-to-archive` (Chrome) | Có tùy chọn "conservative soft-404 detection" | https://chromewebstore.google.com/detail/404-to-archive/ilhdcbmihmkonlnoofjfiiomnjhaahli | snippet-only |
| **Necrolink (Kiroween 2026)** | Đo link rot HN 2012, cứu từ Wayback, nhóm đối chứng, lớp BLOCKED. README không nhắc soft-404/redirect-về-gốc | https://github.com/luongs3/necrolink | ĐÃ XÁC MINH |
| **Deadlink (Devpost, ~19/11/2026)** | Web app phía client: dán URL/bookmarks → bản Wayback. Trang 403, chưa xác định có thuộc Kiroween | https://devpost.com/software/deadlink-resurrect-the-dead-web | snippet-only |
| "Echo's of the Dead Web" (Kiroween 2025) | Chrome extension khôi phục link chết qua Wayback | https://devpost.com/software/echo-s-of-the-dead-web | snippet-only |

Kết luận Q1: chỗ yếu "công cụ chỉ nhìn mã HTTP" **đúng với công cụ phổ thông**, nhưng **phần phát hiện soft-404/redirect-về-gốc không còn là chỗ trống**: ít nhất hai actor Apify, một CLI từ 2004 và có thể một extension đã làm. Chỗ trống còn lại (GIẢ THUYẾT, chưa kiểm): (i) tách rõ "bản Wayback đúng thread" khỏi "bản Wayback chụp sau khi site bắt đầu redirect"; (ii) làm việc trên **link nằm trong bài của người khác** (SE, README, bookmark) thay vì site của chính mình; (iii) xuất ra bản sửa đưa người duyệt. Chưa thấy công cụ nào được tôi mở làm cả ba.

Bằng chứng ngược cần ghi: một dự án khác thử luật "redirect cùng site, đích sâu ≥2 cấp" và nó làm **tệ hơn** việc coi mọi redirect là sống (66 redirect gán nhãn tay; https://github.com/navyag02/link-rot-checker; README tác giả, không rõ ngày; ĐÃ XÁC MINH). Trong cùng README: thử tay 10 lỗi dai dẳng, 5 mở bình thường trong trình duyệt, 2 bị chặn, 3 chết. Nên phải so nội dung/tiêu đề, và phải tách "bị chặn bot" khỏi "chết" (Necrolink cũng làm vậy).

**Ai khổ (Q2)**
- **Apple Support Community đóng 20/11/2026.** Read-only từ 10/11; 21/11 mọi `discussions.apple.com/*` redirect về `support.apple.com`; bài viết nói nhiều thread đã có trên Wayback nhưng "không phải thread nào cũng lưu" (https://thetechhacker.com/news/apple-support-community-closed-where-to-get-help/, bài thứ cấp, kiểm ngày 21/11; ĐÃ XÁC MINH nội dung bài, chưa mở thông báo gốc của Apple/MacRumors).
- Meta Stack Exchange #420464 và Meta Super User #17741 thảo luận cách xử lý; một trả lời nói cách thông thường là lưu IA trước rồi sửa bài trỏ sang IA (https://meta.stackexchange.com/questions/420464/ ; https://meta.superuser.com/questions/17741/ ; snippet-only vì trang 403). Số liệu 6.008 bài SE / 3.541 issue GitHub là của coordinator, tôi chưa kiểm lại.
- Người dùng bookmark/Pocket: Pocket đóng 8/7/2025; hạn xuất 8/10/2025, một số bài ghi 12/11/2025 (nguồn thứ cấp, mâu thuẫn ngày) (https://www.cloudspress.com/mozilla-shut-down-pocket-what-happened-to-your-saved-articles-and-what-to-use-instead/ , snippet-only). Nhu cầu "link trong kho cũ chết thầm" vẫn là SUY LUẬN; tôi không tìm được lời người dùng ngôi thứ nhất nói đúng điều này.
- Bài của chính Wayback/Pew: 38% trang web 2013 không còn truy cập được sau 10 năm (PCMag, snippet-only).

**Demo không phần cứng, đặt cạnh nhau (Q3 ✅)**
- Dữ liệu: gọi Stack Exchange API (GET công khai) hoặc dump CC BY-SA lấy ~50–200 link `discussions.apple.com/thread/...` trong câu trả lời Super User/Ask Different. Dữ liệu hợp lệ, thuộc về bài đã công khai.
- Cột A (có sẵn): lychee mặc định và/hoặc Raindrop mặc định → "sống" (GIẢ THUYẾT vì chưa chạy; chắc chắn với HTTP 301→200 là cách lychee mô tả, coordinator đã nêu). Cột B (công cụ mới): "chết 20/11/2026; bản tốt nhất 2026-11-0x; tiêu đề khớp; bản sửa".
- Chỉ số: độ đúng thread (so tiêu đề bản lưu với tiêu đề trong bài chứa link), % link có bản trước ngày chết, % link mà cột A báo sai.
- Kiro: spec EARS + steering "mỗi con số phải có nhóm đối chứng" (cùng ý với Necrolink, nên đừng giống); hooks.

**Rủi ro lớn nhất**
1. Đông: Necrolink (cùng cuộc thi, đã có nhóm đối chứng và spec), Deadlink, Apify actors. Điểm Innovation tối đa 2 nếu không có góc rõ.
2. Resurrection fit: "hyperlink" đã được Necrolink chiếm khung; "diễn đàn đóng cửa" là dịch vụ chết hơn là công nghệ chết.
3. Giả định dữ liệu: nếu Wayback thiếu bản trước 10/11 cho phần lớn thread (bài nói "không phải thread nào cũng"), demo yếu.
4. Wayback có thể chặn/giới hạn tốc độ (Necrolink phải giãn 1,2 giây giữa lệnh gọi, tránh 429).

**Phép thử rẻ nhất sẽ đổi verdict (≤1 giờ)**
- Lấy 50 link Apple từ SE; với mỗi link gọi API availability/CDX của Wayback (≤1 req/giây); đếm tỷ lệ có bản 200 trước 10/11/2026 và tiêu đề khớp. Dưới ~60% → hạ xuống WEAK; từ 80% → giữ. (Lệnh CDX thử của tôi bị timeout 30 giây, nên **chưa có số nào**.)
- Chạy lychee `--suggest --archive wayback` trên 20 link: nếu ra đúng bản lưu → hạ (như coordinator đã nêu).

### 2.2 C20 + C25: thẻ mục lục

**Đối thủ mạnh nhất**
- **British Library Convert-a-Card**: Transkribus (CER 1,8% trên thẻ Pinyin đã huấn luyện), trích title/author/shelfmark bằng regex, tra WorldCat qua Z39.50 để biết đã có bản ghi chưa, app Streamlit cho biên mục viên chọn; LibCrowds crowdsourcing (2015–2019) đã sunset (https://web.archive.org/web/20250805102551/https://blogs.bl.uk/digital-scholarship/2023/09/convert-a-card-past-present-and-future-of-catalogue-cards-retroconversion.html ; https://github.com/britishlibrary/convert-a-card). ĐÃ XÁC MINH. Đây **chính là** biến thể (a), và chính BL nói nhiều tài liệu "chỉ tìm được qua thẻ giấy".
- **Thụy Điển (Gothenburg, Lund, Uppsala → Libris, LIBER 2025)**: slide liệt kê các bước "Matching Metadata with Existing Catalog Records" và "Managing metadata with no existing match", dùng mô hình AI và LLM đa phương thức (https://zenodo.org/records/16037875; snippet-only, PDF không tải qua công cụ).
- **Copyright Office Virtual Card Catalog**: ảnh xếp theo thứ tự thẻ, "enhanced browse" trên OCR thô (https://copyright.gov/vcc/faq.html; snippet-only) → phủ biến thể (b).
- LOC By the People (crowdsourcing; chưa mở lại), SBB (Berlin): VLM pilot ~200k thẻ (coordinator nêu; tôi tìm được các trang SBB nhưng chưa thấy chi tiết VLM).

**Chỗ yếu có bằng chứng?**
- Cho (a) delta so với catalog online: **không còn chỗ trống rõ**. BL và Thụy Điển đều có bước so khớp.
- Mới thấy (c): SBB tuyên bố mọi tiêu đề đã nằm trong StabiKat và thẻ giấy ở Friedrichshagen "không còn ai hỏi" (https://blog.sbb.berlin/makulierung_zettelkataloge/, ĐÃ XÁC MINH). Nhưng một symposium của SBB đầu 2/2026 được nhắc là nêu rằng **không phải mọi thông tin trên thẻ đã được chuyển**: số nhỏ chỉ người biên mục, mục kiểm duyệt, mã số/đánh dấu màu, quan trọng cho nghiên cứu nguồn gốc (https://www.rbb24.de/kultur/beitrag/2026/02/berlin-staatsbibliothek-zettel-kataloge-digitalisierung-interview.html, ĐÃ XÁC MINH; nguồn: phỏng vấn Ulrich Schneider, lời người tham dự chứ không phải biên bản symposium). Phản đối từ sử gia/nhà nghiên cứu nguồn gốc, SBB lùi một bước ("vorerst", gia hạn 1 năm). Đây là Q2 ngôi thứ ba, 2025–2026, có ngày.
- Chỗ yếu của giải pháp hiện có khi áp (c): pipeline OCR hiện tại tập trung title/author/shelfmark. Phần "lớp ghi chú tay + dấu hiệu" chưa thấy công cụ làm (CHƯA RÕ, tôi chỉ tìm vài truy vấn).

**Dữ liệu và Q3**
- BPL Rare Books: ~410.000 thẻ, 386 ngăn, JPG + OCR Tesseract 5, **CC0** (https://huggingface.co/datasets/biglam/bpl-card-catalog; ĐÃ XÁC MINH). Hạn chế: README của dataset tự ghi OCR yếu với chữ tay, ký tự đặc biệt, bố cục phức tạp. Với BPL, thẻ là catalog chính (https://guides.bpl.org/rarebooks/book-search), nên **không có catalog online để so delta**.
- Catalog có API công khai cho phép tra (Open Library `search.json`, LoC SRU) là SUY LUẬN, tôi chưa thử; nhưng so thẻ BPL với catalog của thư viện khác chỉ trả lời "thư viện khác có sách này không", không phải "thẻ này thiếu trong catalog của chính nó".
- Demo (c) khả thi theo hướng: VLM đọc thẻ → trường chuẩn + **lớp chú thích tay** so với OCR Tesseract có sẵn của IA; đo trên ~50 thẻ tự gán nhãn. Không có "bản ghi online" làm đáp án nên không đo được điều mà Berlin lo (mất thông tin khi chuyển).

**Verdict: WEAK.** Biến thể (a)(b) bị phủ. Biến thể (c) có nhu cầu dated nhưng không có cặp thẻ↔bản ghi hợp lệ để chứng minh phần "mất". Phép thử rẻ nhất: tìm một thư viện đã công bố **cả** ảnh thẻ **và** bản ghi MARC tương ứng cùng giấy phép mở (ví dụ trong công bố dữ liệu của Thụy Điển/BL; chưa tìm). Có cặp ≥200 thẻ → đáng cân nhắc lại.

**C25** (sửa tay OCR): LOC By the People và LibCrowds làm; không có chỗ yếu mới. Gộp vào C20, không đứng riêng.

### 2.3 C21, C22, C24, C40 (ngắn)

- **C21 Mukurtu**: tôi **không** nghiên cứu thêm. Hồ sơ cũ giữ nguyên: Mukurtu đã có cultural protocols, công nghệ thẻ mục lục không phải lõi. STAY DEAD.
- **C22 Palm, biến thể không thiết bị**: file Palm Desktop xuất được từ chính Palm Desktop ("Export vCard File", CompanionLink KB https://www.companionlink.com/support/kb/Export/Back_up_Palm_Desktop_data) và có `palm2csv.com` đọc Datebook/To Do Archive sang CSV/ICS (https://www.palm2csv.com/). Bằng chứng nhu cầu chỉ là thread JustAnswer cũ (ngày trong snippet là ngày tải lại, không đáng tin). STAY DEAD.
- **C24 microfiche, biến thể không thiết bị**: LOC **tự** tái xử lý OCR cho Chronicling America bằng Tesseract + hậu xử lý riêng, đã làm lại hơn 170.000 trang (blog 4/2025: https://blogs.loc.gov/headlinesandheroes/2025/04/ocr-reprocessing, ĐÃ XÁC MINH), và công bố quy trình OCR mới 9/2025 (snippet-only). Chủ sở hữu dữ liệu đang tự làm đúng chỗ yếu; nhà phát triển ngoài không có lợi thế. STAY DEAD.
- **C40 Tropy**: tìm "tray order / slide carousel" chỉ ra hướng dẫn kho lưu trữ (Smithsonian: giữ thứ tự khay để giữ ngữ cảnh) và dịch vụ số hóa thương mại giữ thứ tự khay (legacydigital.net), nhưng không thấy chứng cứ người dùng Tropy mất thứ tự khay. Không có khay mẫu được phép dùng. STAY DEAD.

## 3. Top picks (tối đa 2)

1. **A-P4/O1-B hẹp: "Cứu thread" cho ca Apple Support Community.** Lý do: chỉ ý trong phạm vi tôi có sự kiện mới, có ngày (20/11/2026), người khổ cụ thể (người sửa bài SE), dữ liệu hợp lệ và demo cạnh nhau rõ. Điều kiện: phải qua phép thử Wayback ≥80% ở trên, và phải chọn góc **không** trùng Necrolink (sửa hàng loạt link trong bài của người khác, chọn bản trước ngày chết, kiểm tiêu đề). Nếu không qua → WEAK. Tôi không coi đây là ứng viên mạnh: Innovation 2 và đối thủ cùng cuộc thi.
2. Không có pick thứ hai. C20 là WEAK, các ý còn lại là STAY DEAD.

## 4. Debate log

- Đọc `RUN/k1,k2,k3,k5/signals.md` ở các mốc: không tồn tại (ENOENT) tại thời điểm tôi kiểm. Chưa nhận challenge nào gửi cho K4. Đã viết các phản biện nhắm vào bản rà bàn giấy của coordinator ở `k4/challenges.md`.
- Điểm bất đồng chính với coordinator: (1) Q1 của ứng viên 1 "✅" bị hạ xuống ◐ vì công cụ chuyên dụng đã có; (2) Q2 nâng lên ✅ nhờ ca Apple; (3) R3 của C20 gỡ được về dữ liệu (BPL CC0) nhưng vẫn không có cặp để đo delta.

## 5. Failures

- Trang 403 không đọc được: Devpost Deadlink, meta.stackexchange.com/420464, meta.superuser.com/17741, superuser.com. Các nhận định về chúng chỉ dựa trên snippet tìm kiếm.
- `help.raindrop.io/backups#broken-links` không có từ "broken"; đã chuyển sang `help.raindrop.io/broken-links` (đúng).
- Wayback CDX request timeout 30 giây; chưa đo độ phủ bản lưu.
- PDF slide LIBER 2025 (zenodo) trả về `application/octet-stream`, chỉ đọc được snippet.
- Wikipedia "Link rot" và Meta IABot FAQ: tìm "soft 404"/"redirect" không có kết quả, không xác nhận hay bác bỏ khẳng định của coordinator về `REDIRECT TO ROOT` và tiện ích Wayback chỉ bắt ≥400. Tôi **không** kiểm lại hai điều này.
- Không phát hiện injection trong nội dung đã tải. Lưu ý: kết quả tìm kiếm có nhiều bài SEO/blog thứ cấp (marqly.com, mefmobile.org...) có ngày "2027" hoặc "2026" bất thường; tôi không dùng làm bằng chứng quyết định.
- AGENTS.md của kho nghiên cứu yêu cầu cập nhật `progress/*`; luật chạy này cấm ghi ngoài `RUN/k4/`, nên tôi không cập nhật; coordinator nên ghi nhận.
- Không có shell: không chạy lychee, không gọi curl; mọi mục "lychee báo sống" là GIẢ THUYẾT dựa trên mô tả của coordinator.
