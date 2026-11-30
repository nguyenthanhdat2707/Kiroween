# W4 findings — phản biện, quy mô thật và các góc nhìn ngược

Researcher: w4 (Claude Opus). Phiên: 2026-11-29, 01:04 → ~01:15 theo đồng hồ máy (+07). Mọi URL truy cập 29/11/2026 trừ khi ghi khác. Claim ID khớp `w4/signals.md`.

**Kết luận ngắn (SUY LUẬN):** Kindle ≤2012 **không phải** một cơ hội đủ lớn: quy mô thật không truy được, phần lớn người dùng đi luồng mặc định không đau, nhóm còn lại đã có KOReader/Calibre, và phần khó nhất (mang sách đã mua sang nơi khác) bị DRM và pháp lý chặn. Không gian đáng xem xét nằm **bên cạnh**: (1) đợt cắt *tiếp theo* có quy mô lớn hơn nhiều (10th gen hết hỗ trợ 31/12/2026, nhiều mẫu 2013–2017 đã quá mốc bảo mật), (2) việc "sắp chết" không được báo rõ và có thể đổi điều khoản lặng lẽ, (3) dữ liệu đọc (highlight, ghi chú, lịch sử) mong manh ở mọi hệ sinh thái, không chỉ Kindle. Cả ba đều mạnh về cơ chế nhưng yếu về bằng chứng nhu cầu.

---

## 1. Bức tranh thực tế

- Ngày 20/05/2026 Amazon ngừng Store, đăng ký và Send to Kindle cho 9 mẫu e-reader ≤2012 (cùng 4 mẫu Fire). Sách đã tải vẫn đọc; USB personal documents còn chạy. Đã deregister hoặc reset sau mốc này thì không đăng ký lại được. Nguồn: Which? (27/04/2026) **ĐÃ XÁC MINH**. Danh sách 9 mẫu và câu USB do w1 mở trực tiếp trên help Amazon.
- **Quy mô: không có con số truy được.**
  - "3% current/active users" là lời người phát ngôn Amazon trả lời Engadget. Tôi thấy nó qua tìm kiếm và qua GB News, chưa tự mở Engadget.
  - "Up to two million" **không phải số độc lập.** GB News ghi rõ đó là Ugo Vallauri (Restart Project) quy đổi từ 3% (**ĐÃ XÁC MINH** chuỗi trích dẫn, https://www.gbnews.com/tech/kindle-2-million-obsolete). Sau đó Which? dẫn lại thành "A report from the BBC" (https://www.which.co.uk/news/article/amazon-no-longer-supporting-older-kindle-models-is-your-device-affected-aZaT59a3TZmR).
  - Bloomberg/BNN (19/05/2026, qua snippet tìm kiếm; trang tôi mở không lấy được nội dung) nói không xác định được số thiết bị.
  - Amazon không định nghĩa mẫu số của 3%: chỉ thiết bị, hay có cả người dùng app. → **TRANH CÃI**. Không nên dùng con số nào làm quy mô.
- **Proxy hành vi (nhóm "hành động" thay vì mua mới hay chuyển sang app):**
  - Số lượt tải KOReader từ GitHub API cho gói `kindle-legacy` (K2/DX/K3) cộng `kindle` (K4/K5/PW1). Ánh xạ gói→model theo FAQ KindleModShelf, chỉ thấy qua snippet. Hai gói này phủ gần đúng 9 mẫu bị cắt.
  - Số lượt tải tăng từ **17.247** (v2025.10) lên **30.984** (v2026.03), rồi **45.610** (v2026.07.1, phát hành 01/08/2026). Nguồn: https://api.github.com/repos/koreader/koreader/releases. Con số **ĐÃ XÁC MINH**; cách diễn giải là **SUY LUẬN**.
  - Đây là lượt tải, gồm cả cập nhật và tải lặp, không phải số người dùng duy nhất. Bậc độ lớn là **hàng chục nghìn**, không phải hàng triệu. Mức tăng ~2,6× sau thông báo tháng 04/2026 khớp với giả thuyết "một thiểu số chuyển sang KOReader".
- **Phản ứng phổ biến nhất là rời hệ sinh thái, không phải cứu máy.**
  - Android Authority (24/04/2026, mẫu độc giả công nghệ tự chọn, **không đại diện**): ~2/3 bực bội, 6% chấp nhận được.
  - Một khảo sát khác ~6.000 người: khoảng một nửa đang tìm lựa chọn khác, ~33% muốn Kobo, 24% vẫn chọn Kindle (https://www.androidauthority.com/old-amazon-kindle-discontinued-survey-3660607/). **ĐÃ XÁC MINH** nội dung bài.

## 2. Vấn đề / nhu cầu / khoảng trống

### P1 — Máy ≤2012 mất Store (vấn đề mà run trước đã thấy)
- **Ai bị ảnh hưởng:** chủ 9 mẫu e-reader và 4 mẫu Fire. Quy mô **CHƯA RÕ** (xem mục 1).
- **Cơ chế:** dịch vụ phía server từ chối thiết bị. Giấy phép sách gắn với tài khoản và thiết bị đã đăng ký, không gắn với file.
- **Mức độ:** thấp với người còn máy đã đăng ký (vẫn đọc được, USB còn chạy). Cao với người lỡ reset/deregister, vì máy chỉ còn đọc personal documents.
  - Trải nghiệm do w1 mở: một người reset PW1 vẫn chép AZW3 và đọc được.
- **Cách xoay xở hiện có:** KOReader, Calibre, app điện thoại, mua máy mới (có giảm 20% + credit 20 USD hết hạn 20/06/2026; **CHƯA RÕ** vì tôi chưa mở trang Amazon).
- **Bằng chứng ngược (red team):**
  - Amazon đã hỗ trợ 14–18 năm, lâu hơn B&N. B&N đã retire NOOK GlowLight (2013–2024), tức cắt máy ~11 năm tuổi (https://help.barnesandnoble.com/hc/en-us/sections/26336578607131, **ĐÃ XÁC MINH**).
  - Người dùng lớn tuổi đi luồng mặc định không gặp sự cố (W2-C6).
  - Không thấy Amazon đảo ngược quyết định: 3 truy vấn, không có kết quả.
- **Đánh giá: không đáng giải** như một vấn đề riêng. Nhóm "hành động" đã có công cụ, nhóm còn lại không hành động.

### P2 — Đợt cắt tiếp theo lớn hơn, và người dùng không biết khi nào (phát hiện mới)
- **Bằng chứng:**
  - Good e-Reader (đăng 23/11/2026): Kindle 10th gen (2019) và Paperwhite 10th gen (2018) hết hỗ trợ phần mềm chính thức **31/12/2026** (https://goodereader.com/blog/kindle/kindle-and-kindle-paperwhite-10th-generation-support-ends-soon, **ĐÃ XÁC MINH** bài; chưa có xác nhận chính thức riêng từ Amazon).
  - endoflife.date lấy dữ liệu từ trang Amazon. Theo đó PW6 (2013), Kindle 7 (2014), Voyage (2014), PW7 (2015), Kindle 8 (2016), Oasis 8/9 (2016–2017) **đã quá** mốc bảo mật từ 2019–2024 nhưng vẫn dùng được Store (https://endoflife.date/api/kindle.json, **ĐÃ XÁC MINH** dữ liệu tracker).
  - The eBook Reader (26/05/2026, đối chiếu Wayback) báo Amazon bỏ chữ "guaranteed" và đổi gốc tính 4 năm từ "last available for purchase" sang "from when you bought it new" (https://blog.the-ebook-reader.com/2026/05/26/amazon-quietly-changed-the-terms-of-kindle-security-updates/, **ĐÃ XÁC MINH** bài; tôi chưa tự đối chiếu Wayback. Trang Amazon gốc bị chặn khi curl).
- **Ai bị ảnh hưởng:** chủ các mẫu 2013–2019. Các dòng này bán chạy hơn nhiều so với 2007–2012, đây là **SUY LUẬN**: Amazon không công bố doanh số, và không có số truy được.
- **Cơ chế:** "hết cập nhật bảo mật" và "cắt Store" là hai mốc khác nhau. Mốc thứ hai không được công bố trước. Mốc thứ nhất vừa bị nới định nghĩa.
  - Hệ quả là người dùng không thể lập kế hoạch: sao lưu, chọn mua máy, quyết định có reset hay không. **SUY LUẬN.**
- **Cách xoay xở hiện có:**
  - Trang help Amazon và Manage Your Devices. Theo bài The eBook Reader, hai trang này có lúc mâu thuẫn nhau.
  - endoflife.date: tracker cho dev, không viết cho người đọc sách.
  - Tin tức Good e-Reader.
  - Không tìm thấy công cụ hướng người dùng phổ thông kiểu "máy tôi còn bao lâu, cần làm gì trước khi mất gì". Tôi tìm qua web search, không sâu; "không thấy" ≠ "không có".
- **Bằng chứng ngược:**
  - Amazon chưa hẹn ngày cắt Store cho nhóm 2013–2019. Mất cập nhật bảo mật trên e-reader ít khi gây hại thực tế.
  - Dự luật California SB-898 (bắt công bố thời hạn hỗ trợ tối thiểu ≥5 năm và báo end-of-life) bị "held in committee and under submission" ngày 13/08/2026 (Digital Democracy qua tìm kiếm, **CHƯA RÕ**). Lực đẩy chính sách có tồn tại nhưng đã chững.
- **Đánh giá:** cơ chế mạnh, thời điểm tốt (31/12/2026 chỉ còn ~1 tháng). Bằng chứng nhu cầu phía người dùng: **CHƯA RÕ**.

### P3 — Quyền mang thư viện đi nơi khác (đã biết, nhưng có thay đổi 2026)
- **Thay đổi 2026:**
  - Download & Transfer via USB bị gỡ ngày 26/02/2025 (đồng thuận báo chí; K1 chưa mở được trang Amazon).
  - Từ 20/01/2026 có tải EPUB/PDF chính thức cho sách KDP được tác giả xác nhận DRM-free (K1-C6, w1-C6 đã mở trang KDP). Đây là lối thoát hợp pháp duy nhất, nhưng hẹp.
- **Ai bị ảnh hưởng:** người muốn rời Kindle, mà theo khảo sát Android Authority đây là phản ứng phổ biến nhất. Kỹ sư phần mềm vẫn phải dựng máy ảo để gỡ DRM (W2-C3).
- **Tường chặn:** DRM cùng DMCA §1201 (SUY LUẬN, không phải ý kiến pháp lý). Rules Kiroween có điều khoản bồi hoàn cho vi phạm IP. Một sản phẩm gỡ DRM không thể là bài dự thi công khai.
- **Tiền lệ đối chứng:** Sony đóng Reader Store năm 2014 và chuyển tài khoản cùng sách sang Kobo; PRS-T1/T2/T3 được cập nhật để dùng store Kobo; một số tựa không chuyển được. Nguồn: kobo.com/sonyfaq và the-ebook-reader 2014, thấy qua tìm kiếm, chưa tự mở.
  - **SUY LUẬN:** "nhận nuôi" được là nhờ định dạng chung (EPUB + Adobe DRM). Kindle không có lối đó, nên không bên thứ ba nào có thể nhận nuôi thư viện Kindle.
- **Đánh giá:** nhu cầu thật nhưng **tường pháp lý không vượt được** cho một sản phẩm. Chỉ phần hẹp là khả thi: kiểm kê "sách nào của tôi đã có lối ra hợp pháp" (KDP DRM-free, sách tự gửi, personal docs). Quy mô phần hẹp này **CHƯA RÕ** và có thể nhỏ.

### P4 — Dữ liệu đọc mong manh ở mọi hệ sinh thái (reframe)
- **Bằng chứng:**
  - Kobo 5.18.270971 và 6.0.274403 (beta) làm mất hiển thị sách, annotation, thống kê đọc và đăng nhập Libby trên Libra Colour, Clara BW, Clara Colour. Kobo nói dữ liệu còn nguyên và đang sửa (https://www.notebookcheck.net/Kobo-6-0-beta-update-renders-certain-e-readers-unusable.1409928.0.html, 27/09/2026, **ĐÃ XÁC MINH** bài).
  - Goodreads ngừng API (K1-C4/C10).
  - Máy Kindle ≤2012 mất Whispersync, nên highlight chỉ còn trong `My Clippings.txt` (SUY LUẬN từ việc mất kết nối dịch vụ; chưa thử máy). Người dùng Việt Nam phản ánh mất đồng bộ giữa máy cũ và mới (W2-C1).
- **Cơ chế:** highlight, ghi chú và tiến độ đọc là dữ liệu **của người dùng**, không bị DRM, nhưng nằm trong DB riêng của từng hãng và phụ thuộc đồng bộ đám mây.
- **Cách xoay xở hiện có:** Readwise (trả phí, phổ biến), Bookcision, export của KOReader và Calibre. Đây là đối thủ mạnh, nên khoảng trống có thể đã được lấp. Tôi **chưa kiểm tra** Readwise có hỗ trợ Kobo mới hay `My Clippings.txt` của máy cũ không.
- **Đánh giá:** hợp pháp, xuyên hệ sinh thái, demo được. Rủi ro lớn nhất: **đã được giải** (Readwise). Cần kiểm tra trước khi coi là khoảng trống.

### P5 — Accessibility và vùng kết nối kém (chỉ lướt qua, bằng chứng yếu)
- **Accessibility:** Kindle Keyboard từng là mẫu có TTS và voice guide (NCBI 2012, qua tìm kiếm). Assistive Reader được báo chỉ quay lại trên 11th/12th gen, Colorsoft, Scribe (Android Authority, qua tìm kiếm). Người khiếm thị dùng máy cũ có thể bị bỏ lại, nhưng tôi **không tìm được nguồn gốc 2026** từ NFB/AFB. **CHƯA RÕ.**
- **Vùng kết nối kém:** Worldreader đã chuyển từ Kindle sang app Android từ 2015 (worldreader.org qua tìm kiếm). Tôi không thấy bằng chứng các chương trình ở châu Phi bị ảnh hưởng bởi đợt cắt 20/05/2026. **Bác bỏ tạm thời** góc "NGO dùng Kindle cũ".

## 3. Phát hiện bất ngờ (run trước chưa thấy)

1. **"2 triệu" là số suy ra từ "3%", không phải hai nguồn** (W4-C1). Run trước và báo chí coi đây là ước lượng độc lập.
2. **Đợt cắt kế tiếp đã có ngày cho 10th gen (31/12/2026)**, và một nhóm "zombie" 2013–2017 đã quá mốc bảo mật mà vẫn dùng Store (W4-C7). Vấn đề Kindle cũ là một **dòng chảy liên tục**, không phải một sự kiện duy nhất ngày 20/05.
3. **Amazon nới định nghĩa cam kết bảo mật** khoảng tháng 05/2026 (W4-C8).
4. **Proxy hành vi có thể đo được:** lượt tải KOReader cho gói đời cũ tăng ~2,6× trong vòng một năm (W4-C6). Đây là cách đo nhóm "hành động" tốt hơn mọi con số báo chí.
5. **Kobo, nơi người dùng muốn chuyển sang, cũng làm mất dữ liệu đọc năm 2026** (W4-C12). Nhóm Kindle không phải duy nhất. Kobo vẫn cập nhật máy ~15 năm tuổi (the-ebook-reader 14/04/2026, qua tìm kiếm).
6. **Amazon không phải tệ nhất ngành:** B&N cắt máy ~11 năm tuổi, Amazon cắt máy 14–18 năm tuổi (W4-C11).

## 4. Opportunity spaces

Tách hai thang: **giá trị thực** và **độ khớp Kiroween**. Độ khớp không làm tăng giá trị thực.

| Không gian vấn đề | Giá trị thực (lý do) | Lý do tiếp tục | Lý do bỏ | Hạng mục Kiroween | Video <3 phút chứng minh trọn luồng? |
|---|---|---|---|---|---|
| A. Minh bạch "thiết bị còn bao lâu và mất gì": end-of-support cho e-reader (và thiết bị kết nối nói chung) | Trung bình. Cơ chế mạnh (P2), mốc 31/12/2026 rất gần. Bằng chứng người dùng thực sự tìm kiếm thông tin này: CHƯA RÕ | Dữ liệu công khai đã có (endoflife.date, trang Amazon). Hợp pháp. Không cần phần cứng. Mở rộng được sang Nook/Kobo | Có thể chỉ là "trang tra cứu", tác động thấp. Amazon có thể đổi trang bất kỳ lúc nào. Khó khác biệt với endoflife.date | Resurrection: yếu, vì đây là "ngăn cái chết" hơn là hồi sinh. Frankenstein: yếu | Có (nhập model → mốc → việc cần làm) nhưng khó gây ấn tượng |
| B. Dữ liệu đọc thuộc về người đọc: highlight, ghi chú, tiến độ xuyên Kindle cũ, Kobo, KOReader | Trung bình–thấp. Dữ liệu hợp pháp, có đau thật (Kobo 2026, Whispersync mất). Đối thủ mạnh: Readwise | Không DRM. Chạy được với file `My Clippings.txt` từ máy ≤2012 qua USB (cơ chế Amazon xác nhận còn chạy) | Readwise và các công cụ khác có thể đã lấp đủ. Chưa kiểm tra. Nhu cầu trả phí đã có người phục vụ | Resurrection: trung bình (máy 2007–2012 lại có giá trị qua dữ liệu của nó). Costume: tùy UI | Có: cắm máy cũ → highlight hiện ra → dùng được ở nơi khác. Nhưng judges cần máy cũ hoặc file mẫu |
| C. Kiểm kê lối ra hợp pháp của thư viện đã mua (KDP DRM-free EPUB, personal docs, sách tự gửi) | Thấp–CHƯA RÕ. Nhu cầu "rời Kindle" là thật (khảo sát AA), nhưng phần có lối ra hợp pháp có thể rất nhỏ | Thay đổi KDP 20/01/2026 là mới, ít người biết (SUY LUẬN) | Cần dữ liệu tài khoản Amazon; không có API công khai. Rất dễ trượt sang gỡ DRM, tức vướng pháp lý và rủi ro bị loại | Resurrection: yếu | Khó: cần tài khoản thật, có PII trong video |
| D. "Hồi sinh" máy Kindle ≤2012 thành thiết bị đọc mở (KOReader-style) | Thấp. Đã giải bởi KOReader và Calibre. Nhóm hành động được đo ở bậc chục nghìn và đã có công cụ | Chuyện "đồ cũ sống lại" rất hợp chủ đề Resurrection | Trùng giải pháp mạnh. Cần phần cứng cụ thể (rules: judges có thể đòi tiếp cận phần cứng không phổ biến). Không khác biệt | Resurrection: cao về hình thức | Có nhưng tốn phần cứng; trùng KOReader |
| E. Accessibility trên e-reader cũ | CHƯA RÕ. Chưa có nguồn gốc 2026 | Nếu xác minh được thì tác động cao với nhóm nhỏ | Bằng chứng hiện tại gần như bằng không | — | — |

**Khuyến nghị (SUY LUẬN):** không chọn "Kindle" làm hướng. Nếu muốn giữ lĩnh vực, A và B là hai không gian duy nhất vừa hợp pháp vừa có cơ chế đau rõ. Cả hai đều cần **bằng chứng nhu cầu** trước khi đi tiếp:
- Với A: người dùng có hỏi "máy tôi còn dùng được bao lâu" trên Reddit hoặc MobileRead quanh 31/12/2026 không.
- Với B: Readwise còn để trống những gì.

Nếu không tìm được bằng chứng đó trong 1 chu kỳ, bỏ.

## 5. Debate log

- **Ban đầu (W4-C1..C5):** tôi nghi "2 triệu" và giả định nhóm bị ảnh hưởng nhỏ, đã chuyển sang máy mới hoặc app.
- **Đổi quan điểm (có lý do):**
  - (a) Proxy KOReader cho thấy có một thiểu số đo được (~45 nghìn lượt tải mỗi bản phát hành) chọn giữ máy. Tôi rút phần "phần lớn đã nâng cấp" về GIẢ THUYẾT.
  - (b) Đợt 10th gen làm vấn đề lớn hơn tôi nghĩ, nhưng là ở *tương lai*, không phải ở nhóm ≤2012.
- **Nhận từ K1:**
  - Về W4-C2: thiệt hại dịch vụ chạm cả tài khoản đang dùng máy còn hỗ trợ (USB download, Legacy Kindle for PC, thuê textbook). **Chấp nhận một phần.** Mỗi mất mát nhỏ và có đường thay thế; mẫu số chung là việc thu hẹp quyền mang file ra ngoài.
  - Về W4-C5: điều khoản "licensed, not sold" ≠ bằng chứng xóa sách. **Đồng ý.**
  - Về W4-C4: chi tiết credit chưa mở được nguồn gốc. **Hạ nhãn xuống CHƯA RÕ.**
- **Gửi đi:**
  - → w1-C2: mốc 31/12/2026 không phải đệm an toàn; nhóm 2013–2017 đã quá mốc bảo mật; Amazon đổi điều khoản.
  - → W2-C1: 3% và 2 triệu không độc lập.
  - → W2-C6: đồng tình, bổ sung số liệu phản chứng.
  - → W2-C4: tách hai nhóm accessibility, cần nguồn gốc.
  - → w1-C8: DeDRM khả thi kỹ thuật ≠ khả thi để nộp bài.
  - → w1-C1/COORD-3: đề xuất proxy KOReader.
- **Không đồng thuận còn lại:** w1 có xu hướng mở rộng lối kỹ thuật (jailbreak, DeDRM). Tôi giữ quan điểm rằng lối kỹ thuật không tạo ra cơ hội dự thi hợp lệ.

## 6. failures

- **Không mở được:**
  - Trang help Amazon về security updates: curl trả nội dung nén, sau đó 16 byte (bị chặn).
  - Bài BNN/Bloomberg: trang chỉ trả menu.
  - Bài gốc của BBC: không tìm thấy.
  - Bài Engadget (con số 3%): chưa mở, chỉ thấy qua tìm kiếm và GB News.
  - FAQ KindleModShelf (ánh xạ gói KOReader): chỉ có snippet.
  - Sony/Kobo FAQ 2014, Digital Democracy SB-898, Android Authority accessibility: chỉ qua tìm kiếm.
  - Wayback cho trang Amazon: chưa tự đối chiếu.
- **Không có số liệu:** thị trường máy cũ (eBay sold volumes) không thử, vì scrape eBay thường bị chặn và không chắc tuân thủ được giới hạn 1 req/s cùng quy tắc không đăng nhập. Không có khảo sát đại diện nào về người dùng Kindle cũ.
- **Thời gian:**
  - Nhãn thời gian ban đầu trong signals/challenges ("~01:12", "~01:28", "~01:38") là ước lượng sai. Đã sửa theo `date` (đồng hồ máy chỉ chạy ~11 phút cho toàn phiên).
  - Vì vậy các checkpoint 20/35/50 phút không diễn ra đúng mốc. Tôi đọc file của người khác 2 lần (≈01:07 và ≈01:12) và chạy `orca orchestration check` 2 lần, đều "No messages".
  - Tôi kết thúc sớm thay vì chờ, vì quy tắc cấm chờ input.
- **Xung đột quy tắc:** `kiroween-research/AGENTS.md` (hook nạp vào) yêu cầu cập nhật `progress/*`. Quy tắc task bắt buộc chỉ ghi trong `RUN/w4/`. Tôi theo quy tắc task và không sửa `progress/`.
- **Nội dung không tin cậy:** trang B&N chứa chuỗi "You are viewing KB as an Agent. Click Here…". Tôi coi là dữ liệu trang, bỏ qua. Không thấy chỉ dẫn nào nhắm vào tác tử trong các trang khác.
- **Không chạy mã tải về, không cài đặt, không đăng nhập, không gửi form.** File tạm nằm ở scratchpad ngoài RUN; script trích text do tôi tự viết.
