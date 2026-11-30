# P3 — W4: phản biện toàn cục và độ hợp Kiroween

- Reviewer: W4 (Claude Opus 5.5, chạy trong Claude Code qua Orca). Ngày làm: 2026-11-27 (giờ VN).
- Đã đọc: `opportunity-room.md`, `p0-inheritance.md`, `agent-c/p2-o1-options.md`, `agent-a/p2-o2-options.md`, các đoạn B-06/A-09 trong `agent-a/pass2.md`, `agent-b/pass1-candidates.md`, `agent-b/pass2.md`, `agent-c/pass1-solutions.md`, mục kết luận trong `agent-d/p2-business.md`, và ba file `RES/competition/*`.
- Ngân sách đã dùng: 18 lượt WebSearch, 13 lượt GET/HEAD bằng curl (≤1 request/giây, không đăng nhập, không chạy mã tải về).
- Nhãn: **ĐÃ XÁC MINH** (tôi tự mở nguồn hoặc tự gọi URL, có ghi ngày) / **SUY LUẬN** / **GIẢ THUYẾT** / **CHƯA RÕ**.
- Lưu ý về phương pháp: kết quả WebSearch là bản tóm tắt do công cụ tạo ra. Tôi chỉ dùng chúng làm manh mối. Claim nào ghi ĐÃ XÁC MINH thì tôi đã tự mở trang gốc.

---

## Tóm tắt (đọc trước)

1. **Không có ứng viên nào bị loại sai** đến mức phải mở lại. B-06 (Discord) nên chuyển hẳn sang REJECTED nếu đứng riêng. A-09 (Kindle) nên là một dòng dữ liệu trong O2, không phải cơ hội riêng.
2. **Thử vùng khác:** tìm được một ứng viên mới, hợp Resurrection rất sát chữ: **N1 "Publisher afterlife"**. Microsoft gỡ Publisher khỏi Microsoft 365 từ 2026-10-01. Có lời kể ngôi thứ nhất (một giáo viên có "thousands of documents") và có người trả tiền cho công cụ chuyển đổi. Nhưng **chỗ trống đã bị lấp trong 6–8 tuần qua**: có ít nhất 9 công cụ, trong đó Affinity miễn phí và LibreOffice/Scribus miễn phí, cộng thêm nhiều công cụ trình duyệt mới vài tuần tuổi. N1 **không mạnh hơn O1/O2**.
3. **Độ hợp Kiroween:** luật hiện hành ghi Resurrection là "Bring your favorite **dead technology** back to life". O2 (thiết bị chết) khớp chữ "dead technology" nhất. O1 khớp vừa: forum là dịch vụ bị đóng, không phải công nghệ lỗi thời. Hướng B của C ("hồi sinh link chết") khớp yếu nhất về chữ nhưng dễ demo nhất. Skeleton Crew là hạng mục đáng cân nhắc nếu gộp O1 và O2 trên cùng một lõi "sunset registry + resolver" (GIẢ THUYẾT, xem mục 3).
4. **Câu hỏi cuối:** không có cơ hội nào đủ tốt **như một cơ hội sứ mệnh hay business** (không ai trả tiền, người dùng hẹp hoặc vô hình). Có **hai hướng đủ tốt để làm bài hackathon có điều kiện**: O1-B (sửa link chết hàng loạt) và O2-A+B (tra cứu thiết bị và đếm ngược). Cả hai còn những phép thử bác bỏ chưa chạy.

---

## 1. Kiểm claim (claim → nguồn gốc → xác nhận độc lập → kiểm cơ chế)

| ID | Claim (từ room/P2) | Chuỗi bằng chứng của tôi | Kết luận |
|---|---|---|---|
| W4-C1 | X-22: link thread Apple cũ bị 301 về trang chủ `support.apple.com` | Tôi tự gọi `curl -I https://discussions.apple.com/thread/254351747`: nhận `HTTP/1.1 301`, `Location: https://support.apple.com`, `Date: Fri, 27 Nov 2026 08:17:56 GMT`. ĐÃ XÁC MINH cho 1 URL. Tôi không đo lại cả mẫu 35 URL. | **CONFIRMED** (ở mức ví dụ; số 35/35 là của C) |
| W4-C2 | X-22: Wayback có snapshot `20261116113054` cho thread đó | Tôi tự gọi `archive.org/wayback/available?url=discussions.apple.com/thread/254351747` và nhận `"status":"200","available":true,"timestamp":"20261116113054"`. ĐÃ XÁC MINH 2026-11-27. | **CONFIRMED** |
| W4-C3 | Tiện ích Wayback chính thức chỉ gợi ý bản lưu khi mã ≥400 | Tôi đọc mã nguồn: `internetarchive/wayback-machine-webextension`, nhánh master, `webextension/scripts/background.js`. Dòng 465: `chrome.webRequest.onCompleted` kèm `details?.statusCode >= 400`. Dòng 520: cần thêm `settings.not_found_setting`. ĐÃ XÁC MINH 2026-11-27. Cơ chế (SUY LUẬN): với chuỗi 301 → 200, `onCompleted` của main frame nhận mã cuối là 200, nên không kích hoạt. **Chỗ đứt chuỗi:** chưa thử trong trình duyệt thật, và bản trên Chrome Web Store có thể khác nhánh master. | **CONFIRMED** về mã nguồn; hành vi thực tế **UNRESOLVED** |
| W4-C4 | C giả định link checker (lychee) coi 301→200 là "OK" | README của lychee (raw GitHub, 2026-11-27): có "Handle redirects: yes", `--max-redirects`, `--accept <codes>`. **Không** có tính năng phát hiện soft-404 hay "redirect về trang chủ" nào được ghi. SUY LUẬN: mặc định lychee đi theo redirect và báo 200 là thành công. Muốn bắt 301 thì phải đặt `--max-redirects 0`, nhưng khi đó mọi redirect hợp lệ cũng bị báo lỗi, rất nhiễu. Tôi **không chạy** lychee vì luật cấm cài đặt. | **WEAKENED → nghiêng về đúng**; phép thử của C vẫn chưa chạy |
| W4-C5 | B-06: Discord chỉ đưa lên web tin từ giữa 12/2026; server ≥1.000 thành viên; EU/UK/CA/BR/AU/KR mặc định tắt | Blog Discord "Making Content from Discoverable Servers Easier to Discover", Kelsey Duncombe-Smith, **2026-10-27**. Có nguyên văn: "Messages from before mid-December 2026 aren't included, regardless of your setting"; "at least 1,000 members"; các vùng trên "off by default". Phát hiện thêm: **Channel Summaries** (AI tóm tắt) "focus on active conversations from November 16, 2026, onwards", và Discord tự mô tả việc này là "bringing back what made forums great". ĐÃ XÁC MINH 2026-11-27. | **CONFIRMED.** Thêm phản bác: chính Discord đang chiếm câu chuyện "hồi sinh forum" cho nội dung mới |
| W4-C6 | Luật: 4 hạng mục, 5 tiêu chí ngang trọng số, video < 3 phút, hạn 2026-12-04 14:00 PT | Tôi tự tải `kiroween.devpost.com/rules` (HTTP 200, 2026-11-27). Đúng nguyên văn: Resurrection "Bring your favorite dead technology back to life. Reimagine obsolete tech with today's innovations or solving tomorrow's problems"; 5 tiêu chí mỗi tiêu chí 20%; video "less than three (3) minutes"; Submission Period kết thúc December 4, 2026, 2:00 pm PT. ĐÃ XÁC MINH. **Thông tin mới không thấy trong `RES/competition/rules.md`:** có bonus **Best Startup Project 10.000 USD**, cần "Eligible Startup Profile" (founder, LinkedIn, website startup). Giải Overall (30k/20k/10k) xét trên mọi hạng mục. | **CONFIRMED**, kèm bổ sung |
| W4-C7 | Tiêu chí Potential Impact hỏi "Would someone actually use this?" | Nguyên văn trong rules §6 (như trên). Đây là điểm yếu chung của O1 và O2, vì người dùng chưa được quan sát trực tiếp. ĐÃ XÁC MINH. | **CONFIRMED**, và đây là rủi ro lớn nhất của cả run |
| W4-C8 | X-06 (cũ): "A-01 bị hạ vì mirror đã làm" | Bị X-22 bác (mirror 0/35). Room đã ghi nhận nhưng bảng mục 3 vẫn để "Đã có mirror không chính thức (X-06)". SUY LUẬN: dòng này dễ gây hiểu lầm, nên sửa thành "mirror chỉ có thread 2026; Wayback 86%". | **WEAKENED** (claim cũ trong bảng) |
| W4-C9 | D-01 qua cổng loại với 4 ca operator (X-18) | Tôi không mở lại 4 nguồn này. | **UNRESOLVED** (không kiểm) |
| W4-C10 | X-20: Wemo Ops Center 5.6.0, khoảng 3,7k lượt tải | Tôi không gọi lại GitHub API. | **UNRESOLVED** (không kiểm) |

---

## 2. Có ứng viên nào bị loại sai không?

Tôi xem lại 10 dòng "Đã loại" và 2 dòng UNRESOLVED.

- **Không có dòng nào bị loại sai đến mức phải mở lại.** Lý do loại của A-02/B-02 (không có đường dữ liệu hợp lệ), A-03/B-04 (vướng quyền dữ liệu), A-05 (nỗi đau khoảng 12 USD/tháng), B-07 (đã có OPDB) đều là cổng then chốt. Theo AGENTS.md thì không thêm tính năng để cứu ý tưởng đã trượt cổng.
- **Hai lý do loại yếu, nhưng tôi vẫn giữ kết quả loại:**
  - **A-10 (app xe đời cũ):** "đã có OVMS" chỉ đúng cho Nissan Leaf, không đúng cho Lexus Enform. Nhưng demo cần xe thật hoặc API riêng của hãng, nên khả năng build ≤2. Giữ loại.
  - **A-07 (blog công thức):** loại vì "không có dữ liệu 2026" là lý do về độ phủ của nghiên cứu, không phải bằng chứng phản bác. Nhưng câu chuyện traffic giảm không phải mất giá trị (theo luật chung), và nó không hợp Resurrection. Giữ loại.
- **B-06 (Discord): đề xuất chuyển sang REJECTED khi đứng riêng; giữ làm nguồn đầu vào phụ cho O1.** Bằng chứng ở W4-C5:
  1. Discord tự làm phần nội dung mới, kèm AI summary, và tự dùng câu chuyện "bringing back what made forums great".
  2. Phần còn trống (lịch sử trước 12/2026) chỉ lấy hợp lệ được qua bot do admin cài hoặc export do admin chạy. Self-bot vi phạm ToS (C pass 1).
  3. Công khai chat cũ cần sự đồng ý của người viết. Rủi ro quyền riêng tư cao hơn forum, vì chat được viết với kỳ vọng là riêng tư.
  4. Answer Overflow đã có. Tài liệu indexing của họ trả **429**, nên tôi không kiểm được nó có index lịch sử cũ hay không (CHƯA RÕ).
  - Điều sẽ làm tôi đổi ý: có ≥3 admin server Discord thật (2026) nói muốn công khai lịch sử cũ và đã có sự đồng ý của thành viên.
- **A-09 (Kindle ≤2012): không bị loại sai, nhưng không nên là cơ hội riêng.** Mọi đường giá trị (tải sách mới, đăng ký lại sau reset) đều chạm DRM và tài khoản Amazon. Phần làm được hợp lệ (KOReader, Calibre sideload, cảnh báo "đừng reset/deregister") chỉ là **một dòng dữ liệu trong O2-A/B**. Đây là SUY LUẬN từ `agent-a/pass2.md`; tôi không kiểm lại TechCrunch.

---

## 3. Điểm mù: thử vùng khác (18 lượt tìm kiếm)

### 3.1 Đã tìm ở đâu, thấy gì

| Vùng | Truy vấn chính | Thứ tìm thấy (trạng thái kiểm chứng) | Đánh giá nhanh |
|---|---|---|---|
| Thư viện | e-book app ngừng 2026 | Hoopla/Libby bị cắt hợp đồng (Johannesburg 06/2026, Wicomico 06/2026, Kern 01/2026); app thư viện Leon County bị nhà cung cấp ngừng. Chỉ qua tóm tắt search | Nguyên nhân là ngân sách và hợp đồng, không phải công nghệ. Loại |
| Giao thông | transit app ngừng 2026 | **TextMarks** (SMS giờ xe buýt, 20 năm) tắt 2026-11-01; Swiftly tiếp nhận nhưng **bỏ tính năng đăng ký nhận tin và luồng SMS cho paratransit** (theo trang hỗ trợ Swiftly, qua tóm tắt search; tôi chưa mở). Guelph OnYourWay ngừng 2026-07-27; MuniMobile ngừng bán vé 2026-09-01 | Phần cốt lõi đã được Swiftly giữ. Chỗ trống (SMS chủ động cho người không có smartphone/paratransit) có thể có thật, nhưng người dùng khó quan sát và cần hợp đồng với agency. GIẢ THUYẾT, yếu |
| Trợ năng | app trợ năng ngừng 2026 | Chỉ thấy ca cũ (FlickType 2021, Soundscape 2023, AppleVis 2024). ScribeMe có thread AppleVis 2026-05-14 nhưng không rõ chuyện gì | Không có tín hiệu 6 tháng. Loại |
| Dịch vụ công số | government site shut down 2026 | Phần lớn là ca 2025 (climate.gov, trang IG, dữ liệu liên bang), trùng B-05 | Đã có trong bảng loại |
| Giáo dục | edtech end of life 2026 | **Microsoft Publisher EOL 10/2026**; Windows 11 SE hết hỗ trợ 2026-10-13; Imagine Galileo nghỉ 2026-09-01; One Stop English đóng 06/2026; Duolingo for Schools ngừng 2027-07-31 | Publisher được đào sâu ở 3.2. Windows 11 SE là biến thể của O2 (máy vẫn chạy, chỉ mất bản vá; ChromeOS Flex/Linux đã có): GIẢ THUYẾT, chưa kiểm |
| Y tế cộng đồng | clinic portal shut down 2026 | Chỉ thấy vụ hack (MediMap NZ 02/2026, Manage My Health) và sự cố IT, không có ca ngừng do suy giảm | Loại; vùng nhạy cảm và khó có dữ liệu hợp lệ |
| Công cụ sáng tạo | creative software discontinued 2026 | Adobe Animate: tuyên bố ngừng 2026-03-01, rồi **đảo ngược**. FAQ Adobe (cập nhật 2026-06-08, qua tóm tắt search) ghi "maintenance mode… no plans to discontinue". Adobe Aero ngừng | Animate không còn là ca mất. Loại |
| Bản đồ | Google Maps feature removed 2026 | Chỉ có Timeline 2025 | Ngoài cửa sổ 6 tháng. Loại |
| Phi lợi nhuận | volunteer tool shutting down 2026 | Reach Volunteering (UK, 45 năm) read-only 2026-11-24, đóng 2026-11-30; Kambeo ngừng 2026-03-30; Flipcause phá sản | Reach là một ca nữa thuộc họ O1 (nền tảng cộng đồng đóng không có quy trình lưu trữ). Chưa mở nguồn gốc. Chỉ tăng tần suất sự kiện cho O1 |
| Dịch vụ chung | shutting down December 2026 export data | Weebly đóng ở 67 nước (đăng nhập hết sau 2026-12-26, qua blog bên thứ ba), Interseller, Chroma Cloud, Google Jules | **Weebly** có thể là ca "site nhỏ mất nhà" đáng xem, nhưng tôi chỉ thấy qua blog của vendor chuyển đổi. CHƯA RÕ; không đủ thời gian kiểm |

### 3.2 Ứng viên mới N1: "Publisher afterlife" (Microsoft Publisher bị gỡ)

- **Hệ thống:** Microsoft Publisher, phần mềm dàn trang cho người không chuyên, ra đời 1991. Định dạng `.pub` chưa bao giờ được Microsoft công bố.
- **Người dùng:** giáo viên, nhà thờ, hội nhóm, doanh nghiệp nhỏ làm newsletter, tờ rơi, chứng nhận, lịch. Các phòng IT đại học (W&M, UW-Madison, WashU, ODU, Waterloo, MUN) đều ra thông báo.
- **Giá trị từng có:** kho mẫu tài liệu dùng lại nhiều năm, sửa ít chữ mỗi năm.
- **Phần suy giảm (ĐÃ XÁC MINH, support.microsoft.com, trang "Microsoft Publisher will no longer be supported after October 2026", mở 2026-11-27):**
  - "Microsoft 365 subscribers will not be able to access Publisher on or shortly after October 1, 2026."
  - Bản perpetual hết hỗ trợ ngày 2026-10-13.
  - Microsoft chỉ đưa hai đường: lưu thành PDF (chỉ để xem), hoặc PDF → Word, kèm cảnh báo "layout may vary… particularly if the document includes many graphics". Script PowerShell chuyển hàng loạt **cần Publisher còn cài**.
  - Microsoft tự gợi ý "third-party conversion tool".
- **Tín hiệu người dùng (ĐÃ XÁC MINH, Microsoft Q&A 5759957, mở 2026-11-27):** một giáo viên viết ngày 2026-02-04: "I have thousands of documents in Publisher some of which I change each year with different information such as student's names and dates… Canva is NOT comparable. Word is not the answer… Saving things in PDF is not going to help". Thread ghi "Same question (20+)". Câu trả lời được gợi ý: Affinity (miễn phí).
  - Đây là **lời kể ngôi thứ nhất**, thứ O1 (người đọc cuối) và O2 (hộ không chuyên) đều thiếu.
  - Nhưng đây là **một** bài viết. Không chứng minh được độ phổ biến.
- **Cách xử lý hiện tại (ĐÃ XÁC MINH qua Office Watch "Every Way to Open .pub Files since Publisher Died in 2026", ngày 2026-11-08; và "How to Open Publisher Files Now That Microsoft Killed Publisher", ngày 2026-10-14):**
  - Miễn phí trên desktop: LibreOffice Draw (libmspub; tài liệu chính thức chỉ phủ Publisher 98–2010; một newsletter 16 trang ra "about 90 percent correct"; chuyển hàng loạt bằng `soffice --headless`), **Affinity** (miễn phí, nhập Publisher 97 trở lên thành file sửa được; bảng thành chữ thường, mất viền và gradient), Scribus 1.6.6 (04/2026, cải thiện phần nhập).
  - Trình duyệt: **PubOut** (xem và lưu PDF, xử lý trên máy), **Pubwork** (xem, sửa, chuyển). Office Watch ghi "most are only weeks old".
  - Trả phí: PubKeep 149 USD, Korva (miễn phí hoặc 49 USD), CorelDRAW. Có người bán dịch vụ chuyển đổi trên Fiverr, và Markzware/ConvertAPI/Aspose bán cho tổ chức (qua tóm tắt search).
- **Khoảng trống còn lại (SUY LUẬN):**
  - Không phải chuyện "mở file" nữa. Chỗ trống là **"biến kho .pub thành mẫu dùng lại được"**: phân loại hàng nghìn file, đánh dấu file nào chuyển lỗi, tách các trường thay đổi hằng năm (tên, ngày) thành mẫu có biến, rồi xuất sang công cụ người dùng thật sự dùng.
  - Lời giáo viên chỉ đúng vào việc này. Nhưng Affinity cộng mail-merge, hoặc Word cộng mail-merge, có thể đã đủ.
- **Bằng chứng phản bác (mạnh):**
  1. Có ≥9 công cụ, trong đó 3 công cụ miễn phí trưởng thành.
  2. Nhiều công cụ trình duyệt mới vài tuần tuổi, tức là **đúng loại sản phẩm một đội hackathon sẽ làm** đã có người làm trước. Rủi ro trùng với các bài nộp Kiroween khác cao (SUY LUẬN).
  3. Chất lượng chuyển đổi phụ thuộc vào libmspub, không phải công sức của đội. Tiêu chí Technological Implementation chấm cách dùng Kiro, không chấm parser.
  4. Người có bản perpetual vẫn mở được file.
- **Điều chưa biết:** số người dùng Publisher còn hoạt động; tỷ lệ file chuyển hỏng; người dùng không chuyên có tìm ra Affinity hay LibreOffice không (đây là phép thử "Google 3 phút", giống O2).
- **Kết luận:** N1 **không mạnh hơn O1/O2**. Nó có bằng chứng người dùng và người trả tiền tốt hơn, nhưng khoảng trống đã gần đóng trong 6–8 tuần qua. Tôi xếp nó sau O1-B và O2.

---

## 4. Độ hợp Kiroween theo luật hiện hành

Luật (W4-C6): Resurrection = "dead technology back to life… obsolete tech with today's innovations". Frankenstein = ghép các công nghệ tưởng không hợp nhau. Skeleton Crew = khung mã gọn, kèm **hai ứng dụng khác nhau** dựng trên nó. Costume Contest = app bất kỳ nhưng có giao diện "haunting" thật bóng bẩy, phục vụ chức năng.

| Ứng viên | Resurrection | Frankenstein | Skeleton Crew | Costume Contest | Video < 3 phút chứng minh toàn luồng? |
|---|---|---|---|---|---|
| **O1 / D-01** (sunset kit cho admin) | Vừa. Forum đóng là một **dịch vụ** bị tắt, không hẳn "obsolete tech". Hồi sinh thành archive tĩnh là gần với "lưu trữ" hơn "hồi sinh" | Thấp | Thấp | Có thể (giao diện "nghĩa địa forum"), nhưng giao diện không phải điểm mạnh | **Khó.** Dump → archive → search → redirect → ẩn danh → WARC là 6 bước. Phải cắt xuống 2–3 bước mới vừa 3 phút |
| **O1 / B của C** (sửa link chết hàng loạt) | Vừa đến yếu. "Hồi sinh link" là chơi chữ; công nghệ chết ở đây là Jive forum của Apple | Vừa: SE API + Wayback CDX/availability + GitHub PR/diff | Vừa (xem dòng gộp) | Thấp | **Dễ.** Dán một câu hỏi Ask Different → thấy link về trang chủ → công cụ tìm snapshot 2026-11-16 → xuất diff, cộng số "30/35 cứu được". Khoảng 90 giây, dữ liệu thật và hợp lệ (CC BY-SA 4.0) |
| **O2** (tra cứu + đếm ngược) | **Cao nhất.** Wemo/Nest/Neato là đúng "dead technology"; cộng đồng có đường cứu | Thấp | Vừa (xem dòng gộp) | Có thể, nhưng không hợp hơn Resurrection | **Được, nhưng một phần.** Tra "Wemo F7C063" → đường cứu; "ecobee Switch+" → checklist kèm .ics: khoảng 2 phút. **Không** chứng minh được việc cứu thiết bị thật nếu không có phần cứng; nếu dùng fauxmo thì phải nói rõ là mô phỏng |
| **N1** (Publisher) | Cao, sát chữ ("obsolete tech") | Thấp | Thấp | Thấp | Dễ (thả file → xem → bản sửa được), nhưng Innovation thấp vì đã có ≥9 công cụ |
| **Gộp O1+O2: "Afterlife registry"** (GIẢ THUYẾT của tôi) | Vừa | Thấp | **Cao về hình thức:** lõi chung = sổ "thứ đã chết" (domain forum, SKU thiết bị) + bộ phát hiện soft-404/EOL + resolver tới đường cứu. Hai app: (1) sửa link forum chết cho người biên tập, (2) tra cứu thiết bị chết cho hộ gia đình | Thấp | Khó hơn: cần 2 demo trong 3 phút, mỗi app khoảng 70 giây. Rủi ro là cả hai đều làm nông |

Có hạng mục nào hợp hơn Resurrection không?
- Với O1-B: **Skeleton Crew có thể hợp bằng hoặc hơn**, nhưng chỉ khi đội thật sự muốn làm hai app. Đây là SUY LUẬN. Overall 1st năm 2025 (InteractionKit) thuộc Skeleton Crew, theo `RES/competition/winners-analysis.md`, nhưng không suy ra xác suất từ đó.
- Với O2 và N1: **Resurrection vẫn hợp nhất.**
- Tôi không thấy Costume Contest hay Frankenstein hợp hơn cho ứng viên nào.

Theo 5 tiêu chí ngang trọng số (dự đoán có điều kiện, không phải điểm của giám khảo):
- **Potential Impact** là điểm yếu chung. Câu "Would someone actually use this?" chưa có câu trả lời quan sát được cho cả O1 lẫn O2.
- **Innovation:** O1-B có khác biệt kiểm chứng được (W4-C3, W4-C4). O2 có khác biệt dạng "gộp thông tin", nên dễ bị xem là một trang wiki.
- **Design/Presentation:** O2 kể chuyện dễ nhất (hộ gia đình, thiết bị "chết"). O1-B demo trung thực nhất (dữ liệu thật, ví dụ 23 ngày tuổi).

---

## 5. Chấm (a)(b)(c)

(a) = giá trị lâu dài cho người dùng thật; (b) = khả năng build tới 2026-12-05 (còn khoảng 7 ngày, Kiro credits hạn 2026-12-02 03:00 VN); (c) = độ hợp hạng mục.

| Cơ hội | (a) Sứ mệnh | (b) Buildability | (c) Hạng mục |
|---|---|---|---|
| **O1 / D-01** sunset kit | **3**: 4 ca operator thật (theo D, tôi chưa kiểm), nhưng việc chỉ làm một lần, không có người trả tiền, và đã có ArchiveDiscourse | **2**: đa định dạng + search + redirect + ẩn danh + WARC là quá nhiều cho 7 ngày; thu về 1 định dạng thì đụng ngay ArchiveDiscourse | **3, Resurrection**: hồi sinh dịch vụ đã đóng thành archive, gần "lưu trữ" hơn "hồi sinh" |
| **O1 / B** sửa link chết hàng loạt | **2**: người dùng hẹp (người biên tập SE, maintainer docs); vô dụng khi chưa có bản lưu (Fitbit 0/9) | **4**: SE API + Wayback API + diff, dữ liệu CC BY-SA, ví dụ thật; không cần ghi lên SE | **3, Resurrection** (hoặc **3, Skeleton Crew** nếu gộp): "dead link" không hẳn là "dead technology" |
| **O2** tra cứu + đếm ngược | **3**: hộ gia đình thật và 39% chỉ biết tin từ hãng (CR, qua snippet), nhưng nặng việc bảo trì dữ liệu, khoảng 10 sự kiện/năm, và một trang wiki tốt có thể đủ | **4** nếu chỉ tra cứu/checklist, không cần phần cứng; **2** nếu muốn demo cứu thiết bị thật | **4, Resurrection**: khớp chữ "dead technology" nhất |
| **N1** Publisher afterlife (mới) | **3**: người dùng đông, có lời kể ngôi thứ nhất và người trả tiền, nhưng ≥9 công cụ đã phủ phần lớn | **3**: dựa vào libmspub (LibreOffice headless hoặc bản WASM, CHƯA RÕ); khác biệt "mẫu dùng lại" khó làm tốt trong 7 ngày | **4, Resurrection**, nhưng Innovation thấp và nguy cơ trùng bài nộp khác cao |

---

## 6. Xếp hạng, phương án thay thế mạnh nhất, và điều làm đổi thứ tự

**Xếp hạng của tôi (cho bài hackathon, không phải cho business):**
1. **O1-B**: sửa link chết hàng loạt, A làm lớp hiển thị, phần phát hiện soft-404 làm lõi. Lý do: chỉ hướng này có cùng lúc số đo thật, dữ liệu hợp lệ, khác biệt kiểm chứng được ở mã nguồn đối thủ (W4-C3), và demo trung thực dưới 2 phút.
2. **O2-A+B**: tra cứu thiết bị và đếm ngược. Hợp hạng mục nhất và kể chuyện tốt nhất, nhưng khoảng trống có thể chỉ là chuyện "SEO/wiki".
3. **O1 / D-01**: người dùng thật nhất (operator), nhưng không vừa 7 ngày.
4. **N1 Publisher**: thị trường đã đông trước khi kịp vào.

**Bất đồng D-01 với B (X-22):** tôi đứng về **B cho hackathon**, về **D-01 cho sứ mệnh dài hạn**. Lý do: chỉ D-01 cứu được ca như Fitbit, nhưng D-01 không demo trọn được trong 3 phút và 7 ngày.

**Phương án thay thế mạnh nhất:** **"Afterlife registry" theo Skeleton Crew**, tức một lõi dùng chung và hai app (O1-B và O2-A). Lõi chung có thật: phát hiện "thứ đã chết nhưng trả về 200" (forum 301 về trang chủ; thiết bị mà trang hãng bảo đem tái chế), rồi resolve tới đường cứu. GIẢ THUYẾT; rủi ro là làm nông cả hai.

**Bằng chứng sẽ làm đổi thứ tự:**
- Nếu tiện ích Wayback (bản trên store) **đã** gợi ý snapshot cho URL 254351747, hoặc lychee/IABot đã có tính năng phát hiện soft-404 → hạ O1-B xuống dưới O2.
- Nếu phép thử "Google 3 phút" của O2 cho kết quả **dưới 5/10** thiết bị tìm được đường cứu → nâng O2 lên hạng 1. Nếu **≥8/10** → loại O2.
- Nếu có ≥3 người biên tập hoặc maintainer thật (Meta Ask Different, issue GitHub) than phiền về link discussions.apple.com chết → nâng (a) của O1-B lên 3.
- Nếu ArchiveDiscourse đã có search và redirect → loại D-01 (đây là kill condition của D).
- Nếu ≥4/10 người dùng Publisher không chuyên không tìm ra hoặc không dùng nổi Affinity/LibreOffice, và việc "tách mẫu có biến" là nỗi đau lặp lại (không chỉ một giáo viên) → nâng N1 lên ngang O2.

---

## 7. Câu hỏi cuối: có cơ hội nào đủ tốt không?

- **Như một cơ hội sứ mệnh hoặc business: không.** Không cơ hội nào có cùng lúc người dùng được quan sát trực tiếp, khoảng trống chưa ai lấp, và người trả tiền.
  - O1: người trả tiền yếu (X-07, X-19).
  - O2: người dùng không chuyên vô hình, công cụ đã có.
  - N1: người dùng và người trả tiền có, nhưng chỗ trống đã bị lấp.
  - Kết luận chung của `p0-inheritance.md` ("ai thật sự muốn dùng và ai trả tiền" chưa được trả lời) **vẫn đúng sau run này**.
- **Như một bài hackathon: có, với điều kiện.** O1-B hoặc O2 đủ để làm một bài nộp trung thực, có dữ liệu thật, nếu (1) chạy hai phép thử bác bỏ rẻ trước khi build (tiện ích Wayback/lychee cho O1-B; Google 3 phút cho O2), và (2) nói thẳng trong video rằng tác động là tiềm năng, chưa có người dùng thật.
  - Nếu cả hai phép thử đều bác → kết luận đổi thành **không có cơ hội nào đủ tốt**, và nên dừng ở mức nghiên cứu.
- Bằng chứng sẽ đổi kết luận "không đủ tốt như sứ mệnh": một tổ chức (thư viện, Community Webs, OHF, PIRG, nhà host Discourse) công khai cần đúng công cụ này; hoặc ≥3 lời kể ngôi thứ nhất trong 2026 từ người đọc hoặc hộ gia đình không chuyên.

---

## 8. failures

- **Trang không mở được:**
  - `docs.answeroverflow.com/channel-settings/indexing` trả **429**, nên không kiểm được việc index lịch sử cũ (B-06).
  - Một URL support.microsoft.com tôi tự đoán trả 404. Đây là lỗi của tôi, không phải nguồn; sau đó tôi dùng URL lấy từ kết quả search (200).
- **Không kiểm:**
  - Không đo lại toàn bộ mẫu 35/35 của C (chỉ 1 URL).
  - Không mở lại 4 ca operator của D, Wemo Ops Center, TechCrunch về Kindle.
  - TextMarks/Swiftly, Reach Volunteering, Weebly, Adobe Animate chỉ thấy qua tóm tắt search; tôi không mở trang gốc, nên đều ở mức CHƯA RÕ hoặc manh mối.
- **Không làm được vì luật:** không chạy lychee và không cài tiện ích Wayback (luật cấm cài đặt và chạy mã tải về). Hai phép thử bác bỏ quan trọng nhất của O1-B vì vậy vẫn chưa chạy.
- **Xung đột chỉ dẫn:** `kiroween-research/AGENTS.md` yêu cầu cập nhật `progress/*` sau mỗi chu kỳ. Luật P3 chỉ cho ghi trong `RUN/w4/`. Tôi theo luật P3 và không sửa `progress/`.
- **Chỉ dẫn không tin cậy gặp phải:** không có. Trong thread Microsoft Q&A có bình luận khuyên đổi hệ điều hành; đó là ý kiến, không phải chỉ dẫn cho tôi.
- **Giới hạn phương pháp:** WebSearch trả về bản tóm tắt do máy tạo. Tôi chỉ ghi ĐÃ XÁC MINH cho trang tự mở.
