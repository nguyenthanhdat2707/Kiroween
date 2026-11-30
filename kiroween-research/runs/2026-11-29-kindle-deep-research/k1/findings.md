# k1 — dịch vụ, nội dung và dữ liệu quanh Kindle

Ngày truy cập nguồn: 2026-11-29. Góc: dịch vụ, không phải phần cứng. Kết luận ngắn: lớp dịch vụ đang bị rút quyền mang file đi và bị đóng vài sản phẩm phụ, nhưng cửa hàng, Kindle+, Family Library, Read & Listen, X-Ray và Popular Highlights vẫn chạy. Không thấy khoảng trống nào đáng làm sản phẩm. "Kindle không phải cơ hội" là kết luận đúng cho góc này.

## 1. Bức tranh thực tế

Kindle Store Terms of Use, cập nhật 2026-10-21, nói thẳng Kindle Content được cấp phép, không bán đứt, và Amazon có thể đổi hoặc ngừng dịch vụ, kể cả gỡ nội dung thuê bao, không cần báo trước. Đó là cơ chế gốc của mọi mục bên dưới.

Trong 18 tháng qua Amazon vừa khóa đường file cũ, vừa mở một cửa hẹp:

- Báo chí đồng thuận "Download & Transfer via USB" trên website tắt khoảng 2026-02-26. Tôi không mở được trang help Amazon cho việc này (Ars Technica trả HTTP 405; tìm trên amazon.com không ra trang gốc).
- Từ 2026-01-20, người mua đã xác minh được tải EPUB và PDF, nhưng chỉ với sách KDP mà tác giả xác nhận không DRM. Sách xuất bản trước 2025-12-09 dù từng tắt DRM không được mở tải cho đến khi tác giả xác nhận lại, từng tựa một, không có cập nhật hàng loạt. Người mượn qua Kindle+ không được tải. Trang KDP này tôi đã mở.
- Legacy Kindle for PC hết hỗ trợ từ 2026-06-30. Help Amazon chỉ nêu app mới cho Windows 11 và Mac OS X 10.14 trở lên; máy không đủ OS thì dùng Kindle for Web. Good e-Reader nói app cũ sẽ ngừng chạy hẳn. Tôi không cài app để kiểm tra.

Song song, vài sản phẩm phụ đã đóng hoặc đổi tên, còn lõi đọc thì không:

- Kindle Vella ngừng bán 2025-02-26. Amazon viết "didn't catch on as we'd hoped". Tập đã mua còn đọc trên app Fire, iOS, Android; không còn Kindle for Web. Dashboard báo cáo Vella trên KDP đã tắt. Tác giả được khuyên xuất bản lại thành ebook.
- Thuê textbook số mới và gia hạn dừng 2025-07-01. Thuê đang chạy giữ đến ngày hết hạn và có thể mua đứt. Amazon nói không thuê sách in.
- Kindle Unlimited được điều khoản và trang DRM KDP gọi là Kindle+. Good e-Reader và TechTimes (bài ngày 2026-10-23) nói đổi tên khoảng 2026-10-22, giá Mỹ vẫn 11,99 USD/tháng, trần 20 tựa, audiobook kèm thêm cho hàng nghìn tựa chứ không phải cả catalog. Tôi thử một URL About Amazon và gặp 404; chưa mở trang sản phẩm.
- Goodreads ngừng cấp developer key từ 2020-12-08 (thread developer, tôi đã mở). Ngày 2026-11-29, goodreads.com/api chỉ còn trang gợi ý sách cho người đọc. Choice Awards 2026 vẫn được nhắc trên trang đó: mạng xã hội chưa chết, API thì chết từ sáu năm trước.
- KDP giới hạn tạo mới và nộp bài ở mức 2 tựa mỗi định dạng mỗi tuần (ebook, bìa mềm, bìa cứng tính riêng), reset Chủ nhật 00:00 UTC. Trang "Create a Book" không ghi ngày bắt đầu. Nhiều bài tác giả nói 2026-09-21; tôi không thấy ngày đó trên trang gốc.
- KDP bắt buộc khai AI-generated (chữ, ảnh, bản dịch) khi xuất bản hoặc republish. AI-assisted (sửa, brainstorm) không phải khai. Guideline không mô tả nhãn trên trang sách cho người mua.
- Whispersync for Voice vẫn còn trang xử lý sự cố của Amazon và được báo gọi là Read & Listen. Family Library vẫn được About Amazon mô tả (bài cập nhật 2025-01-08: một người lớn nữa và bốn trẻ). Popular Highlights và X-Ray vẫn là tính năng bài hướng dẫn 2025–2026 dạy cách bật, không phải tính năng đã gỡ.
- Điều khoản 2026-10-21 vẫn gọi tên gói comiXology Unlimited cạnh Kindle+ và Prime. App Comixology đứng riêng bị rút 2023-12-04 (ComicsBeat, CBR); đó là chuyện cũ. Tôi không kiểm tra lại chất lượng đọc truyện năm 2026.

Máy ≤2012 (ngoài góc chính, dùng để đối chiếu w1): sau 2026-05-20 không mua, không mượn, không tải sách mới, không đăng ký lại; Send to Kindle tắt; USB chỉ chuyển personal documents; sách đã nằm trên máy vẫn đọc nếu không reset. Trang help tôi mở vẫn viết thì tương lai.

## 2. Vấn đề, nhu cầu, khoảng trống

### A. Không còn bản file của phần lớn sách đã trả tiền

Ai bị ảnh hưởng: người đọc muốn bản sao ngoài app Amazon, chuyển sang máy khác, hoặc giữ sách khi mất tài khoản. Không có số người. Ars gọi đây là "small loophole"; MakeUseOf nói ít người dùng. Vài lời than không phải quy mô thị trường.

Cơ chế: điều khoản buộc xem qua Kindle Software. Đường tải AZW/USB trên web bị báo là đã tắt 2025-02-26. App PC cũ, vốn là đường tải local, hết hỗ trợ 2026-06-30. Cửa mới 2026-01-20 chỉ mở cho sách KDP DRM-free đã xác nhận, và loại trừ sách mượn.

Độ nặng: cao với người đang lưu trữ hoặc rời hệ; thấp với người chỉ đọc trong app. Số lượng: CHƯA RÕ.

Cách đang dùng và giới hạn: ở lại app; tác giả indie tắt DRM rồi bấm xác nhận lại (không áp dụng sách nhà xuất bản lớn); công cụ gỡ DRM bên ngoài (Calibre và plugin) đã có từ lâu, nằm ngoài việc nên làm, và điều khoản cấm vượt DRM. Tôi không thử các công cụ đó.

Bằng chứng thuận: trang DRM KDP, help app desktop, điều khoản 2026-10-21, đồng thuận báo về USB. Bằng chứng ngược: cửa EPUB/PDF là thật, không phải mọi sách đều kẹt; với người chỉ đọc trên app, không mất gì ngày 2025-02-26.

Chuỗi bằng chứng USB đứt ở nguồn gốc Amazon: claim → nhiều báo độc lập → không có trang help tôi mở được → không reproduction.

### B. Catalog thuê bao khó lọc, trần xuất bản đè người viết nhanh

Ai: người đọc Kindle+ gặp sách rác; tác giả truyện ngắn, box set, bản dịch, nhà xuất bản nhỏ bị trần 2 tựa/định dạng/tuần.

Cơ chế: Amazon cho AI-generated nếu khai nội bộ, đồng thời siết nhịp tạo sách "to help promote a positive experience". Guideline không hứa hiện nhãn cho người mua. Blog tác giả nói ô khai báo không ra trang sản phẩm; tôi không mở một trang sách để xác nhận sự vắng mặt.

Độ nặng: thật với người viết nhanh (trần là cứng). Với người đọc, mức độ sách rác năm 2026 là CHƯA RÕ; tôi không có số tựa bị gỡ hay số thuê bao.

Cách đang dùng: xếp hàng xuất bản; cửa hàng khác (tôi không đo thị phần Kobo hay Draft2Digital trong phiên này); báo vi phạm theo link trên guideline KDP. Trần là chính sách chủ đích, không phải sự cố. Tool né trần sẽ đi ngược mục tiêu chất lượng.

### C. Vella: sản phẩm thất bại, không phải kho bị bỏ rơi đang còn giá trị lớn

Ai: tác giả serial và người đã mua tập. Số lượng: CHƯA RÕ. Amazon nói nền tảng không đạt kỳ vọng, đó là bằng chứng ngược lại việc đây là nhu cầu lớn chưa được phục vụ.

Còn lại: đọc tập đã mở khóa trên app di động và Fire; không còn web; không còn báo cáo; không còn người đọc mới. Cách xử lý chính thức là xuất bản lại thành ebook. Wattpad, Royal Road và các nền serial khác đã có trước và sau Vella. Dựng lại Vella là thêm tính năng cho một ý đã thất bại ở cổng người dùng.

### D. Thuê textbook số trên Amazon đã dừng

Ai: sinh viên Mỹ từng thuê ebook giáo trình trên Amazon. Từ 2025-07-01 không có hợp đồng thuê mới. Sách đang thuê không bị cắt sớm.

Cách khác: mua ebook hoặc sách in trên Amazon, Chegg, VitalSource, thư viện trường. Tôi không so giá. Đây là Amazon rút một kênh, không phải một máy còn chạy bị cắt dịch vụ. Nhu cầu thuê sách còn, nhưng không gắn với việc "hồi sinh" Kindle.

### E. Goodreads: API chết từ 2020, mạng xã hội thì chưa

Ai: lập trình viên app sách và người từng tự xuất dữ liệu kệ sách qua API. Thread 2020 mô tả key bị tắt sau 30 ngày không dùng, không báo trước. Người đọc thường vẫn dùng web Goodreads; trang /api hôm nay chào người đọc, không chào developer.

Cách khác đã có: Open Library (chính thread Goodreads nêu), Hardcover, The StoryGraph. Tôi không đo họ có thay được đồ thị bạn bè và review của Goodreads hay không. Nhu cầu "API Goodreads" cũ sáu năm, không phải vết thương 6–11/2026. Export CSV tài khoản cá nhân: CHƯA RÕ, tôi không mở được trang account vì phải đăng nhập.

### F. Highlight, Whispersync, Family Library, X-Ray, Popular Highlights, sửa sách sau khi mua

Highlight: trần clipping do nhà xuất bản đặt, diễn đàn người dùng nói thường khoảng 10%, không có trang help Amazon nào tôi mở được xác nhận con số. Readwise, Glasp, clippings.io đã bán hoặc phát không công cụ xuất. Notebook web vẫn được các hướng dẫn 2026 mô tả. Không phải lỗ hổng mới.

Whispersync / Read & Listen, Family Library, X-Ray, Popular Highlights: còn trên tài liệu Amazon hoặc bài hướng dẫn hiện hành. Bỏ khỏi danh sách "dịch vụ đã mất".

Sách biến mất hoặc bị sửa sau khi mua: điều khoản cho phép ngừng truy cập khi chấm dứt thỏa thuận, và cho phép đổi Service. Vụ xóa *1984* năm 2009 là tiền lệ cơ chế, không phải tần suất hiện nay. Tìm "removed purchased Kindle book 2024–2026" không ra một sự cố có nguồn gốc. Tần suất: CHƯA RÕ. Đừng xây gì trên một rủi ro hiếm chưa đo được.

## 3. Phát hiện bất ngờ so với vòng trước

Vòng trước: máy ≤2012 mất store ngày 2026-05-20; Calibre, KOReader và "đừng reset" phủ hầu hết nhu cầu; DRM chặn phần còn lại.

Khác biệt từ nguồn tôi mở:

1. DRM không còn là một bức tường. Từ 2026-01-20 có EPUB/PDF chính thức, nhưng chỉ KDP đã xác nhận không DRM, và sách cũ tắt DRM trước 2025-12-09 nằm im cho đến khi tác giả bấm lại. Mượn Kindle+ bị loại. Phần sách nhà xuất bản lớn vẫn khóa. Câu "DRM chặn hết" quá thô.
2. Kindle Unlimited đã có tên pháp lý Kindle+ trong điều khoản 2026-10-21. Báo nói thêm audiobook cho hàng nghìn tựa, giá và trần 20 tựa giữ nguyên. Đây là đổi tên và nới catalog, không phải dịch vụ chết.
3. Trần KDP hiện là 2 tựa/định dạng/tuần, ghi trên trang Create a Book. Đây là phản ứng phía tác giả với sách rác, không nằm trong câu chuyện máy cũ.
4. Thuê textbook số dừng 2025-07-01, trang help Amazon, không liên quan firmware.
5. Vella đóng cùng tuần với tin USB (cuối tháng 2/2025) nhưng là quyết định sản phẩm riêng: Amazon nói không có người dùng đủ. Tập đã mua không bị xóa khỏi app.
6. comiXology Unlimited vẫn được điều khoản 2026-10-21 gọi tên. App thì đã chết từ 2023. Không gộp hai việc thành "Amazon xóa truyện đã mua".
7. Help máy ≤2012 khớp w1: mất cả tải sách mới và Send to Kindle, không chỉ store; USB personal documents còn. Văn bản help chưa được sửa thì.

## 4. Opportunity spaces

Không có khoảng trống nào ở góc dịch vụ mà tôi sẽ khuyên tiếp tục làm sản phẩm.

| Không gian vấn đề | Vì sao nhìn thì có vẻ đáng | Vì sao nên bỏ |
|---|---|---|
| Bản sao bền của sách đã trả tiền | Đường USB và app PC cũ đã mất; điều khoản là giấy phép | Cửa EPUB chính thức đã mở cho phần KDP không DRM. Phần còn lại là DRM có chủ đích. Công cụ gỡ DRM đã có. Làm thêm một cái là né điều khoản, không phải khoảng trống chưa có ai. |
| Người đọc không thấy sách nào là AI | Khai báo chỉ gửi cho Amazon | Dữ liệu nằm trong KDP. Trần 2 tựa/tuần là biện pháp Amazon đang dùng. Bộ lọc bên thứ ba sẽ đoán mò hoặc cào catalog. |
| Serial kiểu Vella | Tác giả mất chỗ đăng tập và dashboard | Amazon đã kết luận không đủ người dùng, và đã chỉ đường xuất bản ebook. Nền khác đang sống. |
| Thuê textbook rẻ trên Amazon | Kênh thuê số đã tắt | Nhu cầu còn, nhưng Chegg, VitalSource, sách in, thư viện đã phục vụ. Không phải thiết bị/dịch vụ Kindle còn dùng được mà bị bỏ. |
| API / export Goodreads | API đóng, đồ thị bạn bè bị khóa | Đóng từ 2020. Open Library và các mạng đọc khác đã có. Sáu năm không có API không biến thành cơ hội mới tháng 11/2026. |
| Xuất highlight, giữ Whispersync, chia sẻ gia đình | Hay bị liệt kê là "Kindle khó chịu" | Đều còn đường chính thức hoặc sản phẩm bên thứ ba chín. Bỏ. |

Lý do không tiếp tục cả nhóm: mất mát thật (USB, app PC, thuê sách, Vella, API) hoặc đã có đường thay, hoặc là chính sách Amazon đang chủ động siết, hoặc quá cũ. Không cái nào là "dịch vụ còn tạo giá trị nhưng mất hỗ trợ, và chưa ai thay được".

## 5. Debate log

Đã đọc w1 và w4. w2, w3, k0 chưa có `signals.md` ở các lần mở file. Không nhận phản biện gửi tới k1.

Gửi: năm mũi tên trong `challenges.md` (w1-C1 hai lần, W4-C1, W4-C2, W4-C5, W4-C4). Checkpoint cuối: w1-C6 trùng K1-C6 (EPUB/PDF chỉ cho KDP không DRM); không tranh. w2, w3, k0 vẫn chưa có signals.

Đổi ý của tôi:

- Ban đầu coi việc tắt USB tháng 2/2025 là khóa file gần như hoàn toàn. Sau khi mở trang DRM KDP, thu hẹp: từ 2026-01-20 một tập con sách indie không DRM có file chuẩn. Phần lớn thư viện mua và mọi sách mượn vẫn không có file.
- Tách "hết hỗ trợ" khỏi "app ngừng chạy" với Kindle for PC. Help Amazon chỉ nói câu thứ nhất. Good e-Reader nói câu thứ hai. Tôi không reproduction.
- Không lấy ngày 2026-09-21 của trần 2 tựa làm đã xác minh. Con số 2 thì có trên trang KDP; ngày thì chỉ có ở bài bên ngoài.
- Đồng ý W4: không dùng số thiết bị không truy được nguồn. Đồng ý w1 về phạm vi cắt máy ≤2012 sau khi tự mở trang help, và bổ sung là mượn/tải sách mới cũng chết, không chỉ đăng ký.
- Nhượng bộ: Comixology-app và Goodreads-API nằm ngoài cửa sổ 6 tháng. Chúng giải thích hướng khóa hệ sinh thái, không phải nhu cầu mới.

## 6. failures

- Không mở được: Ars Technica (HTTP 405), Engadget bài Kindle+ (trích xuất rỗng), selfpublishingadvice.org (HTTP 403), `https://www.aboutamazon.com/news/devices/kindle-plus` (404).
- Tìm cụm "Download & Transfer via USB" kèm site:amazon.com trả 0 kết quả. Không có trang help gốc cho K1-C2.
- Không đăng nhập Goodreads, KDP, Manage Your Content. Không bấm được nút tải, không chạy Kindle for PC, không thử máy ≤2012.
- Không mở được `w2/signals.md`, `w3/signals.md`, `k0/signals.md`, `w4/challenges.md` (file chưa có). Không có kênh Orca cho k1.
- Trang content farm (rottenwifi, cloudspress, mefmobile, documentarytube, peepstune) chỉ dùng làm manh mối tìm kiếm, không đưa vào kết luận.
- Không thấy chỉ dẫn nhúng trong trang web nào mà tôi làm theo. Không chạy mã tải về.
