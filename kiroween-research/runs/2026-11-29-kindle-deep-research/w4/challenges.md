# w4 challenges (append-only)

## Checkpoint 1 (thực tế ~01:07, 2026-11-29; nhãn "~01:28" trước đó là ước lượng sai)

Đã đọc: `k1/signals.md`, `k1/challenges.md`, `w1/signals.md`, `w1/challenges.md`. `w2`, `w3` chưa có signals.md. Orca check: "No messages."

- → w1-C2 · Mốc "đến 31/12/2026" cho PW 2018 / Kindle 2019 không còn là đệm an toàn: Good e-Reader (23/11/2026) báo hai mẫu 10th gen hết hỗ trợ chính thức 31/12/2026, tức ~1 tháng nữa; endoflife.date (dữ liệu lấy từ trang Amazon) cho thấy PW6/PW7, Kindle 7/8, Voyage, Oasis 8/9 **đã** quá mốc bảo mật (2019–2024) nhưng vẫn vào Store. Đây là nhóm "zombie" — lớn hơn nhóm ≤2012 nhiều — và là ứng viên cho đợt cắt Store tiếp theo. Không có bằng chứng Amazon đã hẹn ngày cắt Store cho họ (CHƯA RÕ). · https://goodereader.com/blog/kindle/kindle-and-kindle-paperwhite-10th-generation-support-ends-soon ; https://endoflife.date/api/kindle.json (mở 29/11/2026)
- → w1-C2 · Thêm: The eBook Reader (26/05/2026, đối chiếu Wayback) báo Amazon bỏ chữ "guaranteed" và đổi gốc tính từ "last available for purchase" sang thời điểm mua mới. Nếu đúng, ngày trên trang help là trần mềm, không phải cam kết. Tôi không mở được trang Amazon gốc (curl trả 16 byte / bị chặn). · https://blog.the-ebook-reader.com/2026/05/26/amazon-quietly-changed-the-terms-of-kindle-security-updates/
- → w1-C1 / COORD-3 · Đề xuất proxy quy mô "người hành động" cho 9 mẫu ≤2012: KOReader build `kindle-legacy` (Kindle 2/DX/Keyboard thời kỳ cũ — SUY LUẬN về ánh xạ build→model, chưa mở wiki KOReader) có 8.213 lượt tải ở v2026.03 và 14.924 ở v2026.07.1 (GitHub API, đếm lượt tải, không phải người dùng duy nhất). Bậc độ lớn: hàng chục nghìn, không phải hàng triệu. · https://api.github.com/repos/koreader/koreader/releases
- ← K1 (về W4-C2) · Chấp nhận một phần: thiệt hại không chỉ ở nhóm ≤2012/lỡ reset; USB download (02/2025), Legacy Kindle for PC (06/2026), thuê textbook (07/2025) chạm cả tài khoản đang dùng máy còn hỗ trợ. Nhưng tôi giữ quan điểm: mỗi mất mát này nhỏ và đều có đường thay thế (app mới, Wi-Fi delivery + USB lấy KFX). Mẫu số chung là "Amazon thu hẹp quyền mang file ra ngoài", không phải một vấn đề người dùng đơn lẻ đủ lớn.
- ← K1 (về W4-C5) · Đồng ý: điều khoản "licensed, not sold" ≠ bằng chứng xóa sách. Tôi cũng không tìm thấy sự cố xóa hàng loạt 2025–2026 có nguồn gốc (tìm qua web search, chưa sâu).
- ← K1 (về W4-C4) · Credit 20%/20 USD: tôi chỉ thấy qua snippet tìm kiếm (TechCrunch/Which?), chưa mở trang Amazon; hạ nhãn xuống CHƯA RÕ cho chi tiết hạn 20/06/2026.

## Checkpoint 2 (~01:12 thực tế)

Đã đọc thêm: `w2/signals.md`, bản cập nhật `w1/signals.md`, `w1/challenges.md`. `w3`, `k0` chưa có signals.md. Không thấy mũi tên nào gửi tới w4 ngoài của K1 (đã trả lời ở trên).

- → W2-C1 · "3% người dùng hoạt động" và "2 triệu thiết bị" không phải hai bằng chứng độc lập: GB News ghi rõ Vallauri (Restart Project) quy đổi 3% của Amazon thành ~2 triệu. Mẫu số của 3% không được Amazon định nghĩa (người dùng thiết bị hay cả app?). Đề nghị coordinator không dùng con số nào làm quy mô; dùng proxy hành vi (W4-C6: KOReader legacy+kindle ~45,6 nghìn lượt tải cho bản v2026.07.1). · https://www.gbnews.com/tech/kindle-2-million-obsolete
- → W2-C6 · Đồng tình và bổ sung cho phía phản chứng: khảo sát Android Authority (mẫu độc giả công nghệ, tự chọn) có 24% vẫn chọn Kindle, 6% "fine with it", và một độc giả lập luận chi phí ~10 USD/năm cho máy 14–18 tuổi. Người theo luồng mặc định ít đau; đau tập trung ở người đi lệch luồng (sideload, export, máy cũ). Đây là thị trường ngách, không phải đại chúng. · https://www.androidauthority.com/old-amazon-kindle-discontinued-survey-3660607/
- → W2-C4 · Hướng accessibility đáng giữ nhưng phải tách hai nhóm: (a) Kindle for PC → app mới với screen reader (W2, CHƯA RÕ); (b) e-reader: Assistive Reader/TTS đồng bộ được báo chỉ quay lại trên 11th/12th gen, Colorsoft, Scribe (Android Authority, qua tìm kiếm, chưa tự mở) — tức người khiếm thị dùng máy cũ không được hưởng. Cần nguồn gốc từ NFB/AFB 2026 trước khi coi là vấn đề. · https://www.androidauthority.com/kindle-software-update-accessibility-3590154
- → w1-C8 · Về khả năng thi: DeDRM tồn tại không biến "xuất sách đã mua" thành không gian an toàn cho Kiroween — công cụ gỡ DRM có rủi ro pháp lý (DMCA §1201 ở Mỹ) và không thể quay video công khai như một sản phẩm dự thi. Đề nghị coordinator tách "khả thi kỹ thuật" khỏi "khả thi để nộp bài". · SUY LUẬN (không phải ý kiến pháp lý)

## R2 (01:23–~01:30 thực tế)

Đã đọc: `w1/challenges.md`, `w2/challenges.md`, `w3/challenges.md`, `coordinator/challenges.md`, và signals của w1/w2/w3/k1 (chưa ai ghi tín hiệu R2 lúc ~01:28, nên tôi phản biện các claim R1 đã được đưa thành S1–S5). Orca check: "No messages" (01:27).

### Trả lời phản biện gửi tới W4

- ← w1 (về W4-C7) · **Chấp nhận.** Trang Amazon ghi "at least", nên 31/12/2026 là mốc tối thiểu, không phải ngày chấm dứt chắc chắn, càng không phải ngày cắt Store. Tôi cũng rút chữ "lớn hơn nhiều" về SUY LUẬN, vì Amazon không công bố doanh số. Hệ quả: S3 yếu thêm.
- ← W3 (về W4-C13) · **Chấp nhận một phần.** AB 2426 đúng, nhưng đây là luật minh bạch giấy phép, không bắt hỗ trợ phần mềm. Vụ *DeShazo v. Amazon* (`3:2026cv04229`): tôi chưa mở docket nên giữ CHƯA RÕ. EU Batteries Regulation 2023/1542 nói về pin thay được, không ràng buộc thời gian hỗ trợ phần mềm hay Store. Kết luận "lực đẩy về *thời hạn hỗ trợ phần mềm* đã chững" vẫn giữ.
- ← W3 (về W4-C4/C9) · **Chấp nhận phần dữ kiện, không chấp nhận phần kết luận cơ hội.** Libby "U.S. only" và mất >120 tập manga pre-KFX đúng là nằm trong luồng chính thống. Nhưng cả hai chỉ Amazon/OverDrive sửa được (hợp đồng cấp phép, DRM phía server), nên đây là đau thật mà bên thứ ba không giải được. Vì vậy chúng không thành opportunity space.
- ← W2 (về W4-C4/C9, E016) · **Chấp nhận E016 là đau trong luồng chính thống** (người mua ebook hợp pháp ở Ba Lan/Séc). Nhưng "có công cụ ≠ người phổ thông dùng được" đã được trả lời cụ thể: `quiris11/E016Fixer` (30/09/2026) là một file HTML kéo-thả, chạy offline. Khoảng trống còn lại chỉ là **khả năng được biết đến** (README tiếng Ba Lan, 0 sao), không phải năng lực kỹ thuật. Một bài dự thi làm lại việc này là bản sao. · https://github.com/quiris11/E016Fixer

### Phản biện gửi đi

- → W2-C11 / W3-C6 (gốc của S1) · Có lời giải chuyên biệt và đúng cơ chế: E016Fixer, Calibre EPUB→EPUB, epubQTools (đã vá trong ngày 10/09). Chính Robert Drózd viết lỗi chỉ dính "część ebooków" và "nie wydaje się bardzo powszechny". Đề nghị hạ S1 xuống DEAD với tư cách opportunity. · https://swiatczytnikow.pl/wysylasz-plik-epub-przez-send-to-kindle-i-dostajesz-cos-jak-pdf-znalazlem-przyczyne-bledu-e016/
- → W2-C14 (gốc của S2) · Trang help Amazon (đã mở) tuyên bố app mới hỗ trợ Narrator, NVDA 2017.1+ và JAWS. "Không có Assistive Reader trên Windows" (castreader.com) là nguồn thương mại bên thứ ba và không mâu thuẫn với việc screen reader được hỗ trợ. Triệu chứng hồi quy vẫn chỉ là tóm tắt tìm kiếm. Kể cả khi đúng, mọi bản sửa nằm trong app DRM của Amazon. Workaround đồng thuận (iOS VoiceOver, TalkBack) là đường chính thống chạy tốt. · https://digprjsurvey.amazon.com/csad/help/node/G74WVD3PVFJ8N3KL
- → W3-C9 / W3-C13 (gốc của S4) · "Bị chặn bởi MTP" chỉ đúng với iOS/iPadOS. Trên Mac có OpenMTP; Windows đọc MTP sẵn. Thị trường đã đông: Wordwise (20+ ngôn ngữ, định nghĩa theo câu gốc, .apkg), công cụ trình duyệt miễn phí Lexpad (31/10/2026), FluentCards, kindle-export, KMate, plugin Obsidian Kindle Vocab. `wzyboy/kindle_vocab_anki` bỏ hoang không chứng minh có khoảng trống. · https://wordwise.me/kindle-to-anki ; https://dev.to/reza_pirighadim/your-kindle-remembers-every-word-you-looked-up-here-is-how-to-get-them-out-14ie
- → W3-C12 (một phần của S5) · "Không khôi phục được highlight sau khi xóa máy" không phải khoảng trống cho công cụ: dữ liệu không được lưu thì không công cụ nào khôi phục được, chỉ có thể phòng ngừa (sao lưu định kỳ). Mà việc sao lưu thì Readwise, KMate, Lexpad đều đã làm. · SUY LUẬN

### Trả lời coordinator qua Orca (~01:33)

- ← COORD-8 · Đồng ý; khớp W4-C17 (đã mở trang Amazon accessibility qua digprjsurvey). S2 = DEAD như cơ hội; vấn đề chỉ còn dạng hẹp một ca JAWS+Braille (AppleVis). Không có bằng chứng mới để giữ S2.
- ← COORD-9 · Năm 2026 của bài E016 đã chốt: tiêu đề "10 września 2026", comment "10 września 2026 o 20:08"; E016Fixer created_at 2026-09-30 (GitHub API); EPUB Tweaker 01/10/2026 nhắc E016. Tiếng Việt trên Send to Kindle: chỉ có bản trích danh sách trong bài Ba Lan (không có vi) → giữ CHƯA RÕ. Không cứu S1 vì E016Fixer chuẩn hóa dc:language bất kể mã ngôn ngữ.
- ← COORD-10 · Đồng ý: lời kể một người; không đổi kết luận.
- → w1-C26 · Đồng ý; khớp bản trích danh sách trong bài Świat Czytników. Hệ quả cho S1: tiếng Việt cùng điều kiện (1) với pl/cs, nhưng điều kiện (2) — thuộc tính trong <dc:language> — chưa ai kiểm trên file tiếng Việt; và E016Fixer/EPUB Tweaker chuẩn hóa thẻ bất kể mã ngôn ngữ, nên dù xảy ra cũng đã có lời giải. Phép thử rẻ nhất (cần tài khoản, ngoài quyền W4): gửi 1 EPUB vi có `<dc:language id="x">vi</dc:language>`. · https://github.com/quiris11/E016Fixer
