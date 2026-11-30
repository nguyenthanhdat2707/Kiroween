# Báo cáo kiểm chứng độc lập: verifier-haiku

Ngày thực hiện: 2026-11-29. Công cụ: web_fetch (mở trực tiếp nguồn gốc), tìm kiếm chỉ dùng để tìm URL, không dùng làm bằng chứng. Mọi trích dẫn dưới đây lấy từ nội dung trang đã mở. Nội dung trang được coi là dữ liệu, không làm theo chỉ thị nào trong trang.

Ghi chú về cách đọc: "KHÔNG MỞ ĐƯỢC" nghĩa là lỗi HTTP hoặc bị chặn, được ghi rõ ở mục cuối. Các URL "mirror" hoặc Wayback là nguồn thứ cấp và được nêu rõ.

---

## Tóm tắt

| Claim | Verdict | Mức tự tin |
|---|---|---|
| A1 Kindle ≤2012 mất Send to Kindle từ 2026-05-20 | CONFIRMED | Cao |
| A2 E016 với dc:language ngoài danh sách; tiếng Việt? | PARTIALLY CONFIRMED | Vừa |
| A3 Kindle for Windows mới không hỗ trợ NVDA/JAWS | CONTRADICTED (phần "app mới không hỗ trợ") | Cao cho phần Amazon; thấp cho phần người dùng |
| A4 MobileRead mất 120+ manga | PARTIALLY CONFIRMED | Vừa |
| A5 KU Kindle 10 và Paperwhite 10 ngừng 2026-12-31; đổi chữ 'guaranteed' | PARTIALLY CONFIRMED | Cao cho ngày và chữ; thấp cho thời điểm đổi (05/2026) |
| A6 KDP DRM-free EPUB/PDF từ 2026-01-20 | CONFIRMED | Cao |
| A7 Libby "Read with Kindle" chỉ ở Mỹ | CONFIRMED | Cao |
| A8 Kindle 2024–2026 dùng MTP, làm hỏng công cụ vocab.db | PARTIALLY CONFIRMED | Vừa |
| A9 Lượt tải KOReader kindle-legacy + kindle | CONFIRMED (số liệu tự tính) | Cao |

---

## A1. Kindle ≤2012: mất store, đăng ký và Send to Kindle từ 2026-05-20

**Verdict: CONFIRMED.** Mức tự tin: cao.

URL đã mở:
- https://www.amazon.com/gp/help/customer/display.html?nodeId=TRXsYxKJr4WTdsVs2P: HTTP 200, mở được.
- https://digprjsurvey.amazon.com/csad/help/node/TRXsYxKJr4WTdsVs2P: HTTP 200, mở được. Đây là mirror. Nội dung giống bản chính.

Trích dẫn:
- "Effective May 20, 2026, Amazon will end support for Kindle E-Readers released in 2012 or earlier." (bản chính)
- "You can transfer personal documents to impacted E-Readers using a USB cable (Send to Kindle option won't be available)." (bản chính)

Khớp với claim:
- Ngày 2026-05-20: khớp.
- Số máy: 9 dòng trong bảng (Kindle 1st, 2nd; DX; DX Graphite; Keyboard 3rd; Kindle 4th; Touch; Kindle 5th; Paperwhite 5th). Khớp với con số 9.
- Phạm vi: "released in 2012 or earlier" khớp với "≤2012".
- Mất registration: trang nói "You'll not be able to register these devices to an Amazon account." Khớp.
- Mất mua/mượn/tải sách mới: trang nói "not be able to purchase, borrow, or download new books". Claim nói "store access", cách diễn đạt này đủ đúng.
- Send to Kindle: trang nói rõ không còn. Khớp.
- USB vẫn dùng được: trang nói có thể chuyển tài liệu cá nhân bằng cáp USB. Khớp.

Xác nhận độc lập: Good e-Reader, https://goodereader.com/blog/kindle/kindle-and-kindle-paperwhite-10th-generation-support-ends-soon (HTTP 200), nói: "Amazon ended Kindle Store purchasing, borrowing, and downloading support for Kindle e-readers and Fire tablets released in 2012 or earlier on May 20, 2026". Đây là nguồn khác, nhưng vẫn là bài viết báo chí về trang Amazon.

Lệch: không có. Ghi chú: trang Amazon cũng nói Fire tablet trong bài Good e-Reader, nhưng trang Amazon chỉ nói Kindle e-reader.

---

## A2. E016: dc:language ngoài danh sách + thuộc tính id thành PDF-like; tiếng Việt?

**Verdict: PARTIALLY CONFIRMED.** Mức tự tin: vừa.

URL đã mở:
- https://swiatczytnikow.pl/wysylasz-plik-epub-przez-send-to-kindle-i-dostajesz-cos-jak-pdf-znalazlem-przyczyne-bledu-e016/: HTTP 200, mở được.
- https://kdp.amazon.com/en_US/help/topic/G200673300 (Book Supported Languages, trang chính thức): HTTP 200, mở được.
- https://www.amazon.com/kindlepersonaldocuments (Send to Kindle, trang chính thức): HTTP 200, mở được. Trang này liệt kê định dạng file, không liệt kê ngôn ngữ.

Trích dẫn (bài báo, tiếng Ba Lan): "Podsumowując moje testy: problem wywołuje kombinacja nieobsługiwanego przez Send to Kindle języka i dodatkowych atrybutów w elemencie <dc:language>." (Dịch: tóm lại, lỗi do sự kết hợp ngôn ngữ không được Send to Kindle hỗ trợ với các thuộc tính thêm trong phần tử dc:language.)

Trích dẫn (KDP, chính thức): "eBook content uploaded in an unsupported language won't display properly on Kindle devices and will be removed from sale."

Khớp với claim:
- Thông báo E016 "delivered it with its original layout preserved (similar to PDF)" có trong bài báo. Tôi không mở được trang trợ giúp E016 của Amazon, nên không kiểm chứng được phía Amazon.
- Cơ chế "ngôn ngữ ngoài danh sách + thuộc tính" khớp với các thử nghiệm trong bài. Bài báo cho thấy: `pl` kèm `id="language1"` lỗi; sửa thành `<dc:language>pl</dc:language>` thì đi qua; đổi `pl` thành `de` (vẫn kèm thuộc tính) cũng đi qua; `cs` (Séc) lỗi.

Lệch hoặc yếu:
- Bằng chứng là một người viết với một số file thử nghiệm. Bài báo tự nhận: "Na razie nie błąd nie wydaje się bardzo powszechny" (lỗi này chưa phổ biến). Bài cũng nói không thấy báo cáo trên diễn đàn tiếng Anh.
- Bài báo không ghi năm. Mục "Uzupełnienie z 22 września" không cho biết năm, nên claim "khoảng 09/2026" chưa được xác nhận trực tiếp.
- Danh sách ngôn ngữ trong bài báo không khớp với trang KDP hiện tại. Bài báo không có Japanese, Hebrew, Polish, Persian. Trang KDP có các mục này. Danh sách của bài báo có vẻ cũ.
- Bài báo cho rằng Polish bị nhận nhầm là tiếng Anh. Đây là suy đoán của tác giả, không có nguồn chính thức.

**Tiếng Việt:** KHÔNG có trong danh sách ngôn ngữ eBook của KDP (trang G200673300). Danh sách có Afrikaans, Alsatian, Arabic (chỉ eBook), Basque, Bokmål, Breton, Catalan, Chinese (Traditional) (chỉ eBook), Cornish, Corsican, Danish, Dutch, Eastern Frisian, English, Finnish, French, Frisian, Galician, German, Gujarati, Hebrew, Hindi, Icelandic, Irish, Italian, Japanese, Latin, Luxembourgish, Malayalam, Manx, Marathi, Northern Frisian, Norwegian, Nynorsk, Persian, Polish (chỉ paperback và hardcover), Portuguese, Provençal, Romansh, Scots, Scottish Gaelic, Spanish, Swedish, Tamil, Ukrainian (chỉ paperback và hardcover), Welsh, Yiddish. Không có Vietnamese và không có Czech.

Ý nghĩa cho claim: Polish eBook không nằm trong danh sách eBook của KDP (chỉ paperback). Czech và Vietnamese không nằm trong danh sách. Điều này cho thấy tiếng Việt nằm ngoài danh sách eBook KDP. Trang KDP không nói riêng về Send to Kindle, nên tôi không khẳng định Send to Kindle có cùng danh sách.

Nguồn khác về tiếng Việt: các kết quả Quora trong tìm kiếm nói Kindle hỗ trợ sách tiếng Việt. Tôi không mở các trang này, và chúng không phải nguồn chính thức, nên không dùng làm bằng chứng.

---

## A3. Kindle for PC cũ có NVDA; app Windows mới không có Assistive Reader; NVDA/JAWS không đọc được sau 2026-06-30

**Verdict: CONTRADICTED** cho ý "app Windows mới không có hỗ trợ trình đọc màn hình". Phần người dùng báo cáo: PARTIALLY CONFIRMED. Mức tự tin: cao cho phần Amazon; thấp cho phần người dùng.

URL đã mở:
- https://www.nvaccess.org/kindle/: HTTP 200, mở được.
- https://www.amazon.com/gp/help/customer/display.html?nodeId=THeuWI7Sk3JBsE0j4y (trang chính thức về trợ năng của Kindle for Windows): HTTP 200, mở được.
- https://www.applevis.com/forum: HTTP 200, mở được (trang chỉ mục).
- https://www.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading: HTTP 200, mở được. Đây là bài đăng người dùng thật, không có ngày hiển thị trên trang.
- https://applevis.com/forum/windows/kindle-web-reader-windows-someone-managed-use-it: HTTP 200, mở được. Liên quan đến web reader, không phải app mới.
- https://server.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading: KHÔNG MỞ ĐƯỢC. Lỗi chứng chỉ TLS (hostname không khớp).
- https://jfw.groups.io/g/main/topics: trả về 200 nhưng không trích được nội dung ("Could not extract readable content").
- https://www.reddit.com/r/Blind/search.json?...: HTTP 403 (Blocked).

Trích dẫn:
- NVDA (nvaccess.org, "Last update: 12 April 2017"): "NVDA 2017.1 supports the enhanced accessibility functionality available in Amazon Kindle for PC version 1.19 and later."
- Amazon (trang trợ năng, Kindle for Windows): "Kindle for Windows supports the Narrator screen reader that's built into Windows 11, NVDA 2017.1 or higher and JAWS screen reader on Windows computers."
- Amazon: "The Legacy Kindle app (previously called Kindle for PC) isn't supported as of June 30, 2026."
- AppleVis (người dùng): "Is it me, or latest Kindle for PC lost accessibility?" Bài nói với JAWS, không nói NVDA: "you basically have speech working, it reads a page whenever you press the Tab key".

Khớp:
- Legacy Kindle for PC hỗ trợ NVDA browse mode từ v1.19 (NVDA 2017.1): khớp với nvaccess.org. Trang này được cập nhật lần cuối năm 2017.
- Legacy app ngừng hỗ trợ 2026-06-30: khớp với trang Amazon.

Mâu thuẫn:
- Trang Amazon hiện tại nói app Kindle for Windows hỗ trợ NVDA 2017.1 trở lên và JAWS. Điều này mâu thuẫn trực tiếp với ý "app mới không có hỗ trợ trình đọc màn hình". Trang không dùng cụm "Assistive Reader". Chỉ mục tìm kiếm ghi ngày 2026-06-30 cho trang này, nhưng tôi không thấy ngày trên chính trang.
- Bài AppleVis là người dùng thật, nhưng: (a) không nói app mới hay bản nào; (b) nói về JAWS, không nói NVDA; (c) mô tả mất khả năng đọc từng dòng và đọc chữ nổi, còn giọng đọc vẫn chạy. Đây là suy giảm chức năng, không phải "không đọc được nội dung". Bài có ngày trên chỉ mục khoảng 2026-07-10 nhưng trang không hiển thị ngày.
- Không mở được bài nào trên r/Blind, và jfw không trích được nội dung. Không tìm được bài nào của người dùng nói NVDA không đọc được app mới.

---

## A4. MobileRead: mất 120+ manga sau khi Kindle for PC cũ ngừng

**Verdict: PARTIALLY CONFIRMED.** Mức tự tin: vừa.

URL đã mở:
- https://www.mobileread.com/forums/showthread.php?t=376124: HTTP 200, mở được.

Trích dẫn (bài đầu, người dùng gốc): "the new win11 app on my z13 tablet won't load over 120 of my manga." Và: "amazon support told me that there is nothing that can be done because the new software won't support the old drm".

Khớp:
- Số lượng: nội dung bài nói "over 120" manga. Tiêu đề nói "over 100 books".
- Ai nói: một người dùng, tự mô tả là người mua khoảng 1.000 sách (bài #6).
- Không đọc được trong app Windows mới: khớp.
- Web reader không hiển thị: bài nói "the web reader won't display them either". Khớp với báo cáo của người dùng.
- Hỗ trợ Amazon không sửa được: đây là lời người dùng kể lại. Tôi không thấy bằng chứng từ phía Amazon.

Lệch hoặc yếu:
- Chỉ là một người. Bài #11 nói mất khoảng 6 cuốn trên Windows. Bài #15 nói sách bị chặn thường là định dạng cũ (pre-KFX, Mobi), không phải toàn bộ thư viện. Claim không nói phạm vi này.
- Ngày bài: "11-05-2026". Diễn đàn dùng định dạng MM-DD-YYYY nên có khả năng là 2026-11-05. Trang không nói rõ, nên tôi ghi là khả năng cao.

---

## A5. Kindle 10 và Paperwhite 10 hỗ trợ đến 2026-12-31; đổi "guaranteed" và mốc bắt đầu khoảng 05/2026

**Verdict: PARTIALLY CONFIRMED.** Mức tự tin: cao cho ngày và chữ "guaranteed"; thấp cho thời điểm đổi (05/2026).

URL đã mở:
- https://goodereader.com/blog/kindle/kindle-and-kindle-paperwhite-10th-generation-support-ends-soon: HTTP 200, mở được.
- https://blog.the-ebook-reader.com/2026/05/26/amazon-quietly-changed-the-terms-of-kindle-security-updates/: HTTP 200, mở được.
- https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 (trang chính thức): HTTP 200, mở được.
- https://web.archive.org/web/2023/https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 (Wayback, nguồn thứ cấp): HTTP 200, mở được.

Trích dẫn:
- Amazon (hiện tại): "We'll support your device with software security updates until at least four years from when you bought it new, from Amazon as the seller, on Amazon.com".
- Wayback 2023 (cũ): "Your Kindle E-reader receives guaranteed software security updates until at least four years after the device is last available for purchase on our websites."
- Amazon (hiện tại, bảng): "Kindle Generation 10, 2019 Release ... 31 December, 2026" và "Kindle Paperwhite Generation 10, 2018 Release ... 31 December, 2026".
- Good e-Reader: "official support ends on December 31st, 2026".
- The-ebook-reader: "It's unclear when Amazon changed the terms".

Khớp:
- Ngày 2026-12-31 cho hai model: khớp với trang Amazon.
- Hai model: khớp. Lưu ý: Kindle Generation 10 (2019) và Kindle Paperwhite Generation 10 (2018) đúng là hai dòng trong bảng.
- Bỏ "guaranteed": khớp. Trang hiện tại có câu "the update period is not a guarantee", trang 2023 có "guaranteed".
- Mốc bắt đầu 4 năm: khớp. Cũ là "after the device is last available for purchase"; mới là "from when you bought it new". Đây là thay đổi đã xác nhận từ bản 2023 và bản hiện tại.

Lệch hoặc yếu:
- "Support ends": trang Amazon dùng "Software Security Updates at Least Through 31 December, 2026". Good e-Reader dùng "official support ends". Cách diễn đạt của claim nghiêng về "support", trong khi Amazon nói về cập nhật bảo mật, với cụm "at least".
- Thời điểm đổi "khoảng 05/2026": không xác nhận được. Bài blog ngày 2026-05-26 nói rõ "It's unclear when Amazon changed the terms", và chỉ có bản Wayback 2023 làm mốc so sánh. Không có bản Wayback nào giữa 2023 và 2026 được mở.

---

## A6. KDP: EPUB/PDF DRM-free từ 2026-01-20; sách trước 2025-12-09 cần xác nhận; sách mượn bị loại

**Verdict: CONFIRMED.** Mức tự tin: cao.

URL đã mở:
- https://kdp.amazon.com/en_US/help/topic/GDDXGH9VR22ACM8U: HTTP 200, mở được (nguồn chính).

Trích dẫn: "Effective January 20, 2026, verified purchasers can download the EPUB and PDF files of your confirmed DRM-free books."

Khớp:
- Từ 2026-01-20: khớp.
- Sách trước 2025-12-09 phải xác nhận từng đầu: trang nói "For books you published prior to December 9, 2025 where you did not apply DRM, Amazon will not automatically provide the EPUB/PDF download option... You must explicitly confirm this choice". Khớp.
- Mượn bị loại: trang nói "Customers who borrowed your books through Kindle+ or other services can't download the EPUB/PDF files". Khớp.

Lệch: không có.

---

## A7. Libby "Read with Kindle" chỉ có ở Hoa Kỳ

**Verdict: CONFIRMED.** Mức tự tin: cao.

URL đã mở:
- https://help.libbyapp.com/en-us/6017.htm: HTTP 200, mở được. Trang ghi "Last updated: September 03 2026".

Trích dẫn: "You can read most Libby books on a Kindle ereader (available in the U.S. only)."

Khớp: khớp hoàn toàn. Trang dùng bước "Tap Read With... Tap Kindle", nên cụm "Read with Kindle" đúng.

Lệch: không có. Đây là trang trợ giúp của Libby, không phải của Amazon.

---

## A8. Kindle đời 2024–2026 dùng MTP, làm hỏng công cụ đọc vocab.db và My Clippings.txt

**Verdict: PARTIALLY CONFIRMED.** Mức tự tin: vừa.

URL đã mở:
- https://www.amazon.com/connectmykindle (trang chính thức, Connect, Browse, and Transfer Files): HTTP 200 sau chuyển hướng 301 từ amazon.com.
- https://blog.the-ebook-reader.com/2024/11/01/how-to-connect-kindles-to-macs-to-transfer-connect-via-usb/: HTTP 200, mở được.
- https://blog.the-ebook-reader.com/2023/09/01/kindle-scribe-now-supports-mtp-instead-of-usb-mass-storage-after-update/: HTTP 200, mở được.
- https://github.com/zevisvei/kindle-reading-dashboard/issues/8: HTTP 200, mở được.
- https://dev.to/reza_pirighadim/your-kindle-remembers-every-word-you-looked-up-here-is-how-to-get-them-out-14ie: HTTP 200, mở được. Đây là bài có nhúng quảng cáo của tác giả, không phải nguồn chính.
- https://github.com/aziule/kindle-to-anki: HTTP 200, mở được. README không nói gì về MTP hay lỗi.
- https://www.amazonforum.com/forums/devices/kindle-legacy-forums/457412-...: HTTP 401, không mở được.

Trích dẫn:
- Amazon: "Kindle Scribe and 2024-released Kindle devices require a separate application, such as our Send to Kindle app for Mac OS, which now supports USB file transfers."
- Amazon (Mac): "Kindle device models released earlier than 2024 (except for Kindle Scribe) don't require a separate application to transfer files."
- The-ebook-reader 2024: "they now use MTP (Media Transfer Protocol) instead of USB mass storage when connecting them to a computer".
- The-ebook-reader 2023: "With firmware version 5.16.3, the Kindle Scribe now uses MTP (Media Transfer Protocol) instead of USB mass storage".
- dev.to (không rõ model): "Plug the Kindle into your computer with its USB cable. It opens like a USB drive."

Khớp:
- MTP thay USB mass storage trên các Kindle mới năm 2024 (Basic 2024, Paperwhite 12, Colorsoft) và Scribe: khớp với the-ebook-reader 2024, và khớp với Amazon ở chỗ 2024-released Kindle cần app riêng trên Mac.
- Model cũ hơn 2024 (trừ Scribe) không cần app riêng trên Mac: khớp với Amazon. Điều này gián tiếp cho thấy model cũ vẫn dùng cách truyền thông thường (mass storage).
- Nền tảng: Windows có MTP sẵn, theo the-ebook-reader 2024 ("Windows computers work with MTP natively"). Mac không có MTP sẵn, nên cần app của Amazon hoặc bên thứ ba. Khớp.

Lệch hoặc yếu:
- Claim nói "2024–2026". Scribe đã dùng MTP từ firmware 5.16.3 năm 2023, nên khoảng thời gian bắt đầu sớm hơn 2024 đối với Scribe.
- Amazon trên trang Windows viết: "Kindle devices appear as an external storage drive on the computer's desktop when you first connect them via USB." Câu này chưa rõ, vì không nhắc MTP và mâu thuẫn với các nguồn khác ở chỗ "external storage drive". Trang vẫn nói Kindle hiện là "Kindle" trong File Explorer, không có ký tự ổ đĩa, phù hợp với MTP.
- Chưa tìm được bằng chứng gốc nào cho ý "làm hỏng công cụ đọc vocab.db / My Clippings.txt". Dev.to mô tả việc mở vocab.db qua USB như một ổ đĩa và không nói tới MTP, không nêu model. Đây không phải bằng chứng cho hay chống lại claim.
- Bằng chứng gần nhất: issue zevisvei/kindle-reading-dashboard #8 (https://github.com/zevisvei/kindle-reading-dashboard/issues/8, HTTP 200): plugin Calibre không tự phát hiện được Kindle Scribe 3, Colorsoft và Paperwhite 2024+ vì các máy này kết nối qua MTP. Đây là lỗi của một plugin Calibre, không phải công cụ vocab.db hay My Clippings. Bài này cũng nói "extract_highlights.py reports 'no annotations' (KFX books use .yjr)". Đây là lỗi định dạng khác, không phải MTP.
- Không mở được amazonforum (401), nên không dùng bài đó.

Kết luận cho A8: phần MTP trên Kindle 2024+ được xác nhận bởi nguồn gốc (Amazon, the-ebook-reader). Phần "làm hỏng công cụ vocab.db và My Clippings" chưa được xác nhận bởi nguồn nào tôi mở được.

---

## A9. KOReader: download_count cho kindle-legacy + kindle (v2025.10 ~17k; v2026.03 ~31k; v2026.07.1 ~45.6k)

**Verdict: CONFIRMED** (số liệu tự tính). Mức tự tin: cao. Ngày lấy dữ liệu: 2026-11-29. Số đếm thay đổi theo thời gian, nên số dưới đây là ảnh chụp tại thời điểm lấy.

URL đã mở:
- https://api.github.com/repos/koreader/koreader/releases?per_page=100: HTTP 200, JSON quá lớn (2,87 MB), không dùng để đếm.
- https://api.github.com/repos/koreader/koreader/releases/tags/v2025.10, /tags/v2026.03, /tags/v2026.07.1: HTTP 200. Mỗi JSON cũng quá lớn (37–58 KB), nên chỉ dùng để lấy id release: v2025.10 = 258992881, v2026.03 = 281710684, v2026.07.1 = 363481925.
- https://api.github.com/repos/koreader/koreader/releases/258992881/assets?per_page=100: HTTP 200, đầy đủ (29.825 byte).
- https://api.github.com/repos/koreader/koreader/releases/281710684/assets?per_page=12&page=1, page=2, page=3: HTTP 200. Page 3 rỗng, nên đã đủ (21 asset).
- https://api.github.com/repos/koreader/koreader/releases/363481925/assets?per_page=12&page=1, page=2, page=3: HTTP 200. Page 3 rỗng.

Định nghĩa "gói kindle": tôi chỉ tính hai file có tên đúng `koreader-kindle-legacy-<tag>.zip` và `koreader-kindle-<tag>.zip`, đúng như claim nêu.

Số đếm (download_count):

| Release | kindle-legacy zip | kindle zip | Tổng | Claim |
|---|---|---|---|---|
| v2025.10 | 8.879 | 8.368 | 17.247 | ~17k: khớp |
| v2026.03 | 8.213 | 22.771 | 30.984 | ~31k: khớp |
| v2026.07.1 | 14.929 | 30.690 | 45.619 | ~45.6k: khớp |

Ghi chú về định nghĩa: nếu tính cả `kindlehf` và `kindlepw2` (đều chứa chữ "kindle"), số sẽ lớn hơn nhiều:
- v2025.10: 8.879 + 8.368 + 24.288 + 20.179 = 61.714
- v2026.03: 8.213 + 22.771 + 26.739 + 29.127 = 86.850
- v2026.07.1: 14.929 + 30.690 + 27.227 + 95.589 = 168.435

Claim chỉ đúng khi định nghĩa "gói kindle" là chỉ hai gói `kindle-legacy` và `kindle`. Nếu người dùng gọi cả kindlehf/kindlepw2 là "gói kindle" thì con số khác hẳn.

Lệch hoặc yếu: không có với định nghĩa của claim. Đây là số đếm tải về, không phải số người dùng duy nhất.

---

## Nguồn không mở được

| URL | Kết quả | Ghi chú |
|---|---|---|
| https://server.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading | Lỗi TLS | Hostname không khớp chứng chỉ. Đã mở bản www.applevis.com thay thế. |
| https://www.reddit.com/r/Blind/search.json?q=kindle%20windows%20app%20NVDA&restrict_sr=1&sort=new&limit=10 | HTTP 403 (Blocked) | Không tìm được bài r/Blind |
| https://jfw.groups.io/g/main/topics | HTTP 200 nhưng không trích được nội dung | Không đọc được chủ đề JFW |
| https://www.amazonforum.com/forums/devices/kindle-legacy-forums/457412-media-device-mtp-and-camera-ptp-usb-problems-on | HTTP 401 | Không đọc được bài về MTP |
| https://www.applevis.com/forum/assistive-technology | HTTP 200 nhưng là trang chỉ mục | Không có chủ đề về Kindle |
| https://www.amazon.com/gp/help/customer/display.html?nodeId=... (một số trang Amazon có chuyển hướng 301 khi gọi qua amazon.com không có www) | Chuyển hướng bị từ chối khi dùng origin khác | Đã gọi lại với www.amazon.com |

Các nguồn không mở được này không ảnh hưởng đến kết luận chính. Đặc biệt A3 vẫn chưa có bài gốc nào của người dùng NVDA về app mới.

## Chi phí ước tính

Mỗi claim: 1–4 lần mở trang chính, cộng khoảng 6 lần tìm kiếm cho A2, A3, A8. Claim A9 cần khoảng 10 lần gọi API vì JSON bị cắt, nên phải phân trang. Tổng cộng khoảng 45 lượt web_fetch và 4 lượt tìm kiếm. Không dùng công cụ shell, không ghi thêm file nào ngoài file này.
