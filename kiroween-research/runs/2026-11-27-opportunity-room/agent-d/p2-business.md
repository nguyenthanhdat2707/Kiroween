# Agent D: Pha P2, kinh doanh và red-team (O1 Forum afterlife, O2 Device afterlife, O3 school search)

- Ngày truy cập: 2026-11-27. Khoảng 27 lượt search/fetch/curl.
- Nhãn: **ĐÃ XÁC MINH** (đọc trực tiếp nguồn, hoặc tải JSON gốc của Discourse Meta bằng curl) / **SUY LUẬN** / **GIẢ THUYẾT** / **CHƯA RÕ**.
- Kỹ thuật: WebFetch bị Discourse Meta trả 403, nên tôi lấy dữ liệu qua endpoint `https://meta.discourse.org/t/<id>.json`. Ngày và tên người viết trong mục 1 lấy thẳng từ JSON gốc.
- Trang không đọc được: leginfo.legislature.ca.gov (Cloudflare challenge), calmatters.digitaldemocracy.org (403), toàn văn bài Fight to Repair về FULU (paywall).

---

## 1. Kill condition của O1: tìm ≥3 operator thật bị chặn khi muốn đóng hoặc lưu forum

### 1.1 Các ca độc lập trong 2025–2026, lời ngôi thứ nhất của operator

| # | Ca | Ngày | Vai trò người nói | Rào cản | Kết cục | Nhãn |
|---|---|---|---|---|---|---|
| 1 | **Ricardo_Viteri**, Discourse Meta #396731 "Archiving Discourse into a Website" | 2026-02-22 | Chủ forum hơn 10 năm | **Chi phí** (tự trả hosting nhiều năm; "there are some hosting costs that I need to cover") cộng **không biết cách** chuyển sang site tĩnh | Được trỏ tới công cụ cộng đồng; người trả lời tự nói "I don't know if the tools provided in those still work"; thread có 3 bài, 174 lượt xem | ĐÃ XÁC MINH |
| 2 | **manuel (nhân viên Discourse)**, Meta #387820 "The Community Lifecycle: From Launch to Legacy" | 2025-11-08 và 2025-11-10 | Từng xây nhiều cộng đồng | **Công sức/kỹ thuật**: "every community I have ever played a role in building is gone. No archives"; "there are no good options to transition a community from a dynamic platform to a static archive"; "trying it in practice showed me how complex it actually is. I think it's too hard for individual communities to solve from scratch" | Kêu gọi nền tảng hỗ trợ giai đoạn lưu trữ | ĐÃ XÁC MINH |
| 3 | **Ubuntu Forums (Canonical)**, discourse.ubuntu.com #72167 | 2025-11-14 → 2026-03-17 | ian-weisser (người trong cộng đồng Ubuntu) và aaronprisk (nhân viên Canonical, SUY LUẬN theo vai trò) | **GDPR** ("stymied by GDPR") cộng **giờ kỹ sư** (Canonical không muốn host phần mềm cũ) | Forum offline; hứa export lên GitHub, chưa có ngày | ĐÃ XÁC MINH (pass 1) |
| 4 | **Mozilla Discourse "Big Discourse Tidy Up"**, discourse.mozilla.org #147280 | 2026-01-26 → 2026-02-15 | plwt, làm "With the support of Mozilla staff" | **Giới hạn công cụ**: archive bị chặn vì subcategory lồng nhau, có lỗi khi di chuyển, có subcategory không tìm được. Kế hoạch ban đầu: "we are going to delete a lot of old content" | Sau phản đối từ cộng đồng thì chuyển sang di chuyển vào khu archive | ĐÃ XÁC MINH |
| 5 | **eisammy**, Meta #387820 | 2025-11-09 | Admin một instance | Không có công cụ, nên **tự lưu cả instance lên Wayback mỗi ngày**, chạy thủ công cho tới khi đóng | Workaround thủ công | ĐÃ XÁC MINH (ca yếu, vì không nói bị chặn) |
| 6 | **Tilt Forums** (pass 1) | 2026-06-30 | Chủ site (gdd) | Tự làm thủ công HTML/MD/JSON và export cho từng người dùng | Thành công | ĐÃ XÁC MINH. Đây là ca *không bị chặn*, nhưng là bằng chứng về công sức |

Ca cũ hơn, dùng để thấy vấn đề kéo dài: Nition 2016 (#62664, nhân viên Jeff Atwood trả lời "much harder than you'd think... haven't built that yet"); AquaL1te 2021 (#210644); Memrise 2023 (#285449, tranh luận GDPR: Communiteq/RGJ nói lưu bản tĩnh khi không có đồng ý của chủ là "probably illegal", và ảnh profile là PII); mcmcclur 2017 (tự viết công cụ vì phải đóng forum lớp học định kỳ).

**Đếm:** **4 ca độc lập mạnh trong 2025–2026** (1, 2, 3, 4), cộng 1 ca yếu (5) và 1 ca thành công nhưng tốn công (6). Tôi đã đặt ngưỡng ≥3 nên **D-01 không bị kill** ở cổng này. ĐÃ XÁC MINH là số ca. SUY LUẬN: số ca nhỏ, chỉ đủ để giữ, chưa đủ để coi là thị trường.

**Theo loại rào cản:**
- Công sức/công cụ: 3 ca (2, 4, 1).
- Chi phí: 1 ca (1). Digital Press, khoảng 42 USD/tháng, chỉ có qua snippet của Agent A nên không tính.
- **GDPR: chỉ 1 ca trong 2025–2026 (Ubuntu).** Ca Memrise là tranh luận năm 2023.

→ SUY LUẬN: thông điệp chính của D-01 nên là **"đóng có lưu trữ trong vài phút, không cần kỹ sư"**. Không nên dựng thông điệp chính quanh GDPR. Ẩn danh hóa chỉ là tính năng phụ, giúp gỡ chặn ở các ca như Ubuntu.

### 1.2 Giải pháp đã có (đối thủ / substitute)

| Giải pháp | Loại | Ngày / giá | Ghi chú | Nhãn |
|---|---|---|---|---|
| **mcmcclur/ArchiveDiscourse**, Meta #62614 "A basic Discourse archival tool" | Miễn phí, mã nguồn mở, dùng Discourse API → HTML tĩnh | Đăng 2017; **cập nhật 2026-05-22 "largely with Codex"**; 15.342 lượt xem, 167 like | **Đối thủ trực tiếp gần nhất.** Còn hạn chế: hướng tới forum lớp học toán, không có search, không giữ redirect, không ẩn danh hóa. Phần mô tả hạn chế là SUY LUẬN, tôi chưa chạy thử | ĐÃ XÁC MINH là tồn tại và có cập nhật |
| Fork kitsandkats/ArchiveDiscourse (2019); Diegorb1329/broad_listening_eth (2025-04-30) | Miễn phí, công cụ scrape | — | Phân mảnh, không rõ còn chạy | ĐÃ XÁC MINH qua Meta |
| **Discourse hosting: "archive the site in read-only mode for perpetuity"** | **Trả phí**, giá không công bố | HAWK (nhân viên) nói ngày 2025-11-09: "we obv can't do that for free because there is an ongoing cost" | Bằng chứng **nền tảng đã bán đúng nhu cầu này**, nhưng ở dạng giữ instance động. manuel nói đây "not the same as archiving". Trang pricing không liệt kê gói này | ĐÃ XÁC MINH là lời nhân viên; giá CHƯA RÕ |
| wget / HTTrack / grab-site / Archive Team | Miễn phí | — | HTTrack lỗi với thread nhiều trang (adrelanos 2020) | ĐÃ XÁC MINH qua Meta |
| Dịch vụ "forum sunset" thương mại có giá công khai | — | — | **Không tìm thấy** (pass 1 và pass này) | ĐÃ XÁC MINH là không tìm thấy |
| Gợi ý "cùng Internet Archive làm chuẩn lưu forum" (Jonathan5, 2025-11-08) | Ý tưởng | — | Chưa ai làm. CHƯA RÕ | ĐÃ XÁC MINH là đề xuất |

**Red-team:** khoảng trống không phải "chưa có công cụ" mà là **"công cụ có rồi nhưng manh mún, gắn với một nền tảng, không có search, redirect hay ẩn danh hóa, và không ai bảo trì như sản phẩm"**. Một bản demo hackathon chỉ "Discourse → HTML" sẽ trùng ArchiveDiscourse. Khác biệt cần thấy được: (a) nhiều nguồn vào (Discourse JSON, XenForo/phpBB dump, hoặc chỉ một WARC); (b) giữ URL cũ hoặc sinh bản đồ redirect; (c) có search tĩnh; (d) ẩn danh hóa và cho thành viên tự export; (e) đóng gói WARC/metadata để giao cho IA hoặc thư viện. SUY LUẬN.

---

## 2. O1: người trả tiền thay thế

| Người trả tiền tiềm năng | Bằng chứng (ngày) | Mức tin | Đánh giá |
|---|---|---|---|
| **Nền tảng forum (Discourse/CDCK, Communiteq...)** | Nhân viên Discourse công khai nhận khoảng trống (2025-11-08) và đang bán read-only vĩnh viễn có phí (2025-11-09). Giá Discourse công khai: Starter 20 USD/tháng (theo tóm tắt search, chưa đối chiếu); Pro 100 USD, Business 500 USD (pass 1, ĐÃ XÁC MINH) | ĐÃ XÁC MINH là lời nhân viên | **Người trả tiền khả dĩ nhất.** Có động cơ giữ khách (doanh thu nhỏ nhưng kéo dài thay vì mất khách hẳn) và động cơ thương hiệu (tránh hình ảnh "nền tảng làm mất lịch sử cộng đồng"). Tuy vậy, nền tảng sẽ tự build nếu thấy đáng, nên với một startup thì đây là *rủi ro bị nuốt* hơn là khách hàng. SUY LUẬN |
| **Thư viện / Internet Archive (Community Webs, Archive-It)** | Community Webs: Mellon 750.000 USD (bài IA không ghi ngày) và 1,13 triệu USD (2020-12-08); hơn 175–275 thư viện. IMLS LG-259947-OLS-26: **297.100 USD, FY2026**, cho IA và Council of State Archivists làm "CWGov" (thông tin chính quyền địa phương). Archive-It 500–2.100 USD/năm/128 GB (pass 1) | ĐÃ XÁC MINH qua trang IMLS và tóm tắt search | Có ngân sách cho **lưu trữ web theo nhiệm vụ địa phương hoặc chính quyền**. Một forum cộng đồng địa phương có thể lọt vào phạm vi Community Webs. Forum game hoặc forum hỗ trợ của vendor thì khó. Kênh khả thi: forum → WARC → bộ sưu tập Archive-It của thư viện. SUY LUẬN |
| **Grant cho công cụ mã nguồn mở** | NLnet NGI Zero Commons Fund: đợt tiếp theo hạn **2027-01-03** (banner nlnet.nl, ĐÃ XÁC MINH); trang không ghi khoảng tiền, nên quy mô CHƯA RÕ. Năm 2025 có tài trợ Open Terms Archive, một dự án kiểu lưu trữ (tóm tắt search). Webrecorder: Mellon 600.000 USD (2016), khoảng 1 triệu USD (2018), Filecoin Foundation 1,3 triệu USD (2022); IMLS/Mellon trả cho subcontract 30.000 USD (2022) | ĐÃ XÁC MINH (cũ), CHƯA RÕ cho 2024–2026 | **Không tìm thấy grant 2024–2026 nào cho công cụ lưu forum.** Có một kênh khả thi và có hạn rõ: NLnet 2027-01-03, *sau* hackathon. SUY LUẬN |
| Nhà phát hành game đóng forum chính thức | GGG: "No... no plans" (FAQ 2026-06-09) | ĐÃ XÁC MINH | Không trả tiền |
| Quỹ mã nguồn mở (Canonical, Mozilla) | Ubuntu: không muốn tốn giờ kỹ sư; Mozilla: ban đầu chọn xóa | ĐÃ XÁC MINH | Có thể *dùng* công cụ miễn phí, nhưng không có bằng chứng sẽ trả tiền |
| Doanh nghiệp đang *migrate* community | PTC, Atlassian trả tiền để giữ redirect (pass 1) | ĐÃ XÁC MINH qua CX Today | Thị trường migration đã có người chơi lớn |

**Kết luận O1 (SUY LUẬN):** người dùng thì có thật (≥4 ca operator), người trả tiền thì vẫn yếu. Mô hình hợp lý nhất cho bài nộp: **công cụ mã nguồn mở hoặc công ích**, có câu chuyện bền vững rõ ràng gồm (1) xin grant NLnet hoặc tổ chức tương tự; (2) đầu ra WARC chuẩn để thư viện hoặc IA nhận; (3) có thể thành add-on cho host forum. Không nên tuyên bố "SaaS có doanh thu".

---

## 3. O2: Device afterlife, ai trả tiền

| Người trả tiềm năng | Bằng chứng (ngày) | Nhãn | Đánh giá |
|---|---|---|---|
| **Hộ gia đình qua Home Assistant** | Open Home Foundation năm 2025: **doanh thu 8,84 triệu CHF**, hơn **2,28 triệu hộ** đang dùng (tăng 28%), nguồn thu từ license thương mại và donation (factsheet báo cáo thường niên 2025, phát hành 2026-06-11). Home Assistant Cloud khoảng 65 USD/năm (aggregator, CHƯA RÕ). Ngày 2026-10-02 đổi tên thành "Home Assistant Link"; Nabu Casa ghi "The majority of profits from subscriptions now fund the Open Home Foundation"; dùng đúng hình ảnh thiết bị Big Tech thành "paperweights" | ĐÃ XÁC MINH (OHF, HA blog) | **Bằng chứng mạnh rằng hộ gia đình trả tiền cho việc giữ thiết bị độc lập khỏi cloud vendor.** Nhưng người hưởng tiền là **đối thủ đã thống trị và đã sở hữu câu chuyện "hồi sinh thiết bị"** |
| **Quỹ bounty phi lợi nhuận (FULU Foundation, Louis Rossmann)** | Chương trình bounty **100.000 USD** để "liberate bricked and hobbled hardware" (Fight to Repair, 2025-10-29); bounty Ring **10.000 USD**, có community matching, ngày 2026-02-20 (aitopics/lavx; một nguồn ghi 20.000 USD) | ĐÃ XÁC MINH là công bố; **chưa thấy bounty nào được trả**, CHƯA RÕ | **Người trả tiền thật cho đúng loại việc "hồi sinh thiết bị"**, nhưng trả cho *hack hoặc reverse-engineer thiết bị cụ thể*, không cho sản phẩm UX |
| PIRG / Consumer Reports / iFixit | Vận động SB-898, viết hướng dẫn ("Reclaiming control: How open-source communities are rescuing dead devices", PIRG; CR "The Last Hurrah..."). Không thấy chi tiền cho công cụ | ĐÃ XÁC MINH là có vận động; chi tiêu CHƯA RÕ | Kênh phân phối và đồng minh truyền thông, không phải người trả |
| Repair café, đô thị, công ty bảo hiểm | Search không ra liên hệ với thiết bị thông minh | CHƯA RÕ | Không có bằng chứng |

**Pháp quy (cầu do luật tạo ra):**
- **California SB-898:** không đối chiếu được trên leginfo (Cloudflare chặn), CalMatters 403. Billtrack50 ghi "Dead"; CalMatters (qua snippet) ghi held under submission ngày 2026-08-13 (pass 1). Kết luận: **rất có thể đã chết trong phiên 2025–26.** SUY LUẬN có cơ sở. Kể cả nếu thành luật, nó chỉ yêu cầu *công bố* thời hạn hỗ trợ (tối thiểu 5 năm theo tóm tắt), không bắt vendor mở thiết bị.
- **Massachusetts S.3190/H.5114:** báo cáo ủy ban ngày 2026-07-22; chưa thấy được thông qua. **New York S.8507:** công bố năm 2025, chưa thấy tiến triển. **Colorado:** search không ra. CHƯA RÕ.
- **EU Cyber Resilience Act:** thời hạn hỗ trợ tối thiểu 5 năm; nghĩa vụ chính áp dụng từ **2027-12-11**, chỉ cho sản phẩm đưa ra thị trường từ ngày đó, **không hồi tố** (BCLP, Pinsent Masons, Commission 2026-07-27; ĐÃ XÁC MINH qua tóm tắt search, chưa đọc nguyên văn Điều 13/71). **Không giúp gì cho Wemo hay Sony đời cũ.**
- → Không có luật năm 2026 nào tạo ra người mua bắt buộc. ĐÃ XÁC MINH là không tìm thấy.

**Bằng chứng phản bác O2:** Home Assistant và pywemo đã điều khiển cục bộ được, và theo Agent C, setup/reset không cần cloud (commit 2026-11-24). Bose tự mở API. OHF đã lấy câu chuyện "paperweights". Thiết bị rẻ, mua mới thì nhanh hơn. Demo cần phần cứng thật. FULU trả tiền cho hack, không trả cho UX.

**Kết luận O2 (SUY LUẬN):** O2 là ứng viên **duy nhất có bằng chứng hộ gia đình trả tiền ở quy mô lớn** (OHF 8,84 triệu CHF), nhưng dòng tiền đó đã chảy về đối thủ mạnh. Gap thật hẹp: UX cho người không chuyên, kiểu "thiết bị của tôi còn cứu được không, cứu bằng cách nào". Phần này hợp làm **nội dung hoặc công cụ dẫn người dùng vào Home Assistant**, không hợp làm doanh nghiệp độc lập.

---

## 4. O3: biến thể nào Securly/GoGuardian chưa phủ? (một đoạn)

Học khu và bang đã trả tiền cho **nguồn tham khảo được tuyển chọn, không phải AI**: Project MUSE cho trường phổ thông 2.095 USD/năm (2026); TeachingBooks 575 USD/trường; JSTOR tính theo số học sinh; State Library of Kansas thu hẹp hợp đồng Infobase toàn bang xuống một sản phẩm vì ngân sách (trang Infobase, ngày chưa kiểm). ĐÃ XÁC MINH qua tóm tắt search. Vậy "danh mục nguồn không-AI cho bài nghiên cứu" **đã là một thị trường có chủ** (Gale, EBSCO, ProQuest, LibGuides của thủ thư, thư viện ảo cấp bang). Một biến thể có thể chưa ai phủ là **lớp tìm kiếm không-AI gom các database học khu đã mua với danh sách web mở do thủ thư duyệt**, chạy trên Chromebook. Nhưng phần này trùng với discovery layer của vendor (EBSCO Discovery...; hiểu biết chung, CHƯA RÕ cho K-12 năm 2026), chu kỳ mua dài, và cần tuân thủ FERPA/COPPA. Ngân sách đang bị cắt (ví dụ Kansas) là tín hiệu *ngược*. **Kết luận (SUY LUẬN): không tìm thấy biến thể nào vừa chưa bị phủ vừa có người trả. Giữ O3 làm đối chứng business, không theo đuổi.**

---

## 5. Phán quyết cập nhật

| Cơ hội | Kết quả cổng | Người trả tiền | Phán quyết (SUY LUẬN) |
|---|---|---|---|
| **O1 / D-01, Forum sunset kit** | **Qua cổng ≥3**: 4 ca operator mạnh trong 2025–26 (Ricardo 2026-02-22, manuel 2025-11-08, Ubuntu 2025-11→2026-03, Mozilla 2026-01/02) | Yếu. Nền tảng (Discourse bán read-only có phí, giá không công bố), grant (NLnet hạn 2027-01-03), thư viện (Community Webs, CWGov 297.100 USD FY2026, nhưng không dành cho forum) | **GIỮ, có điều kiện**: định vị mã nguồn mở/công ích; phải khác ArchiveDiscourse (bản cập nhật 2026-05) ở đa nguồn, redirect, search, ẩn danh hóa, WARC. Thông điệp chính là công sức, không phải GDPR (GDPR chỉ có 1 ca). Kill mới: nếu ArchiveDiscourse đã làm được search và redirect → loại |
| **O1 / C-01, dead-link resolver** | Không đánh giá thêm | Không có | Giữ làm *tính năng* của D-01 (redirect), không đứng riêng |
| **O2, Device afterlife** | Có người trả thật (OHF 8,84 triệu CHF; FULU 100.000 USD bounty) nhưng tiền chảy về đối thủ hoặc trả cho việc hack | Hộ gia đình (qua Home Assistant), quỹ bounty | **GIỮ cho Resurrection fit, KHÔNG phải business**. Chỉ đáng làm nếu có thiết bị thật và gap UX "còn cứu được không" chưa bị Home Assistant phủ. Không có luật 2026 tạo cầu (SB-898 gần như chắc đã chết; CRA từ 2027-12 và không hồi tố) |
| **O3, School search** | Payer thật nhưng đã bị phủ (Securly, database tuyển chọn) | Học khu, bang | **Đối chứng**, không theo đuổi |

Đề xuất thứ tự cho bài nộp (SUY LUẬN): **O1/D-01 > O2 > O3**. Lý do: O1 có người dùng operator được xác minh, dữ liệu demo sạch (export Tilt hoặc một Discourse tự dựng), và không cần phần cứng. O2 hấp dẫn về chủ đề nhưng rủi ro demo cao và đối thủ đã sở hữu câu chuyện.
