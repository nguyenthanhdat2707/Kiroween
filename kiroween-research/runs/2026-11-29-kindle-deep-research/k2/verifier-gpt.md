# Kiểm chứng độc lập Kindle — verifier-gpt

**Ngày kiểm chứng:** 2026-11-29.  
**Cách làm:** Mỗi URL dưới đây đã được mở lại bằng `web_fetch`; nội dung web chỉ được dùng làm dữ liệu. “HTTP 200” nghĩa là `web_fetch` tải được trang; nơi công cụ trả lỗi, lỗi được ghi nguyên dạng. Trích dẫn trong ngoặc kép đều không quá 25 từ. Các bài diễn đàn/bài blog là bằng chứng về trải nghiệm hoặc phát biểu của tác giả, không tự chúng chứng minh một hành vi phổ quát của Amazon.

## A1 — Kindle phát hành năm 2012 trở về trước

**Verdict: CONFIRMED.**  
**Tự tin: cao.**

- **Nguồn gốc đã mở — HTTP 200:**
  - https://www.amazon.com/gp/help/customer/display.html?nodeId=TRXsYxKJr4WTdsVs2P
  - https://digprjsurvey.amazon.com/csad/help/node/TRXsYxKJr4WTdsVs2P (mirror Amazon; cùng nội dung, không độc lập).
  - Trích: “**Effective May 20, 2026, Amazon will end support**”.
- **Xác nhận độc lập đã mở — HTTP 200:** https://goodereader.com/blog/kindle/kindle-and-kindle-paperwhite-10th-generation-support-ends-soon. Trích: “**Amazon ended Kindle Store purchasing, borrowing, and downloading support**”.
- **Khớp/lệch:** Amazon liệt kê đúng **9** thiết bị: Kindle Gen 1, Gen 2, DX, DX Graphite, Keyboard/Gen 3, Gen 4, Touch, Gen 5, Paperwhite Gen 5. Sau 2026-05-20, chúng không còn kết nối Amazon Services; không thể mua/mượn/tải sách mới hoặc đăng ký/đăng ký lại. Trang nói rõ: “**Send to Kindle option won’t be available**”, đồng thời “**transfer personal documents … using a USB cable**” vẫn được phép. Claim khớp về ngày, số máy, phạm vi Send to Kindle và USB.
- **Bằng chứng trái chiều:** Không thấy trong các trang đã mở.

## A2 — E016, ngôn ngữ EPUB, và tiếng Việt

**Verdict: PARTIALLY CONFIRMED.**  
**Tự tin: vừa.**

- **Nguồn được nêu đã mở — HTTP 200:** https://swiatczytnikow.pl/wysylasz-plik-epub-przez-send-to-kindle-i-dostajesz-cos-jak-pdf-znalazlem-przyczyne-bledu-e016/
  - Trang không hiện ngày xuất bản trong nội dung đã tải; có “Uzupełnienie z 22 września” (bổ sung ngày 22 tháng 9).
  - Trích: “**You won’t be able to change the text size**”.
  - Trích kết luận thử nghiệm của tác giả: “**problem wywołuje kombinacja nieobsługiwanego … języka i dodatkowych atrybutów**”.
- **Nguồn chính thức KDP đã mở — HTTP 200:** https://kdp.amazon.com/en_US/help/topic/G200673300
  - Trích: “**eBook content uploaded in an unsupported language won’t display properly**”.
  - Danh sách KDP hiện hành không có **Vietnamese/tiếng Việt**. Nó còn ghi **Polish** chỉ cho “paperback and hardcover”, tức không phải KDP eBook.
- **Khớp/lệch:** Bài Swiat Czytnikow mô tả đúng hiện tượng E016 chuyển sang original/fixed layout tương tự PDF, không đổi cỡ chữ; tác giả nói đã thử EPUB có `pl`/`cs` cộng thuộc tính `id` hoặc `xsi:type` ở `<dc:language>`, và đổi thành `de` thì qua. Bài cũng nói `id` hợp lệ trong EPUB 3.3.

  Tuy vậy, đây là thử nghiệm của một tác giả, không phải tài liệu Amazon xác nhận quy tắc nhân quả chung. Tôi không mở được một trang Amazon chính thức liệt kê ngôn ngữ *Send to Kindle* để xác nhận trực tiếp rằng Polish/Czech/Vietnamese là ngoài danh sách đó. Vì thế không thể nâng thành xác nhận độc lập rằng **mọi** EPUB chuẩn có điều kiện nêu trong claim sẽ lỗi E016.

  Về tiếng Việt: **KDP eBooks: không có trong danh sách chính thức đã mở. Send to Kindle: CHƯA XÁC MINH trực tiếp bằng danh sách Amazon.** Việc KDP không liệt kê tiếng Việt không tự động là bằng chứng rằng Send to Kindle không hỗ trợ tiếng Việt.
- **Bằng chứng trái chiều/giới hạn:** Danh sách KDP và danh sách Send to Kindle là hai sản phẩm khác nhau; không được suy diễn một danh sách sang danh sách kia.

## A3 — Khả năng tiếp cận Kindle for PC/Windows

**Verdict: CONTRADICTED.**  
**Tự tin: cao cho phần hỗ trợ hiện hành; vừa cho mức độ lỗi người dùng báo cáo.**

- **Nguồn gốc NVDA đã mở — HTTP 200:** https://www.nvaccess.org/kindle/ (cập nhật 2017-04-12).
  - Trích: “**NVDA 2017.1 supports … Kindle for PC version 1.19 and later**”.
  - Phần Kindle for PC cũ có browse mode, đọc liên tục, tự lật trang, liên kết/chú thích/ghi chú. Phần này của claim đúng.
- **Nguồn Amazon hiện hành đã mở — HTTP 200:** https://www.amazon.com/gp/help/customer/display.html?nodeId=THeuWI7Sk3JBsE0j4y
  - Trích: “**The Legacy Kindle app … isn’t supported as of June 30, 2026**”.
  - Trích trái chiều: “**Kindle for Windows supports … NVDA … and JAWS**”.
  - Amazon còn mô tả đọc ký tự/từ/liên tục và điều hướng trong sách. Do đó phát biểu rộng rằng app Windows mới không có khả năng đọc nội dung bằng JAWS/NVDA bị trang chính thức hiện hành bác bỏ. Tên tính năng riêng “Assistive Reader” không xuất hiện trong trang này, nên không thể xác nhận hay bác bỏ riêng việc thiếu đúng nhãn/tính năng đó.
- **Nguồn ngôi thứ nhất độc lập đã mở — HTTP 200:** https://www.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading (ngày không hiện trong nội dung trả về).
  - Trích: “**with JAWS, it's impossible to read through a Braille display**”.
  - Người đăng nói speech vẫn đọc được một trang khi nhấn Tab, nhưng không đọc dòng-by-dòng hoặc Braille. Đây là báo cáo suy giảm chức năng cụ thể, **không** phải bằng chứng “JAWS/NVDA không thể đọc nội dung sách” hoàn toàn.
- **Bằng chứng trái chiều:** Trang Amazon trên. Chuỗi bằng chứng gãy ở việc khái quát một báo cáo lỗi JAWS/Braille thành không hỗ trợ screen reader hoặc không thể đọc nội dung.

## A4 — 120+ manga không đọc được trên Windows/web

**Verdict: CONFIRMED (như một báo cáo tự thuật của người dùng, không phải xác nhận độc lập về chính sách Amazon).**  
**Tự tin: vừa.**

- **Nguồn gốc/ngôi thứ nhất đã mở — HTTP 200:** https://www.mobileread.com/forums/showthread.php?t=376124 (bài #1 của `flowoeB`, 2026-11-05).
  - Trích: “**the new win11 app … won't load over 120 of my manga**”.
- **Khớp/lệch:** Người đăng viết Kindle for Windows cũ “stopped working”; app Windows 11 mới không tải hơn 120 manga; Amazon Support nói không thể làm gì vì phần mềm mới không hỗ trợ DRM cũ; web reader cũng không hiển thị; họ được bảo mua thiết bị khác. Đúng số lượng theo câu “over 120”, không phải con số chính xác 120. Bài #6 cùng tác giả nói đã mua khoảng 1.000 sách, nhưng claim chỉ cần phần 120+ manga.
- **Xác nhận độc lập:** Chưa có nguồn khác được mở xác minh hồ sơ hỗ trợ hoặc các sách cụ thể. Đây vẫn là tự thuật không thể kiểm tra tài khoản.
- **Bằng chứng trái chiều:** Không có bằng chứng trực tiếp; một thành viên khác suy đoán Android có thể còn hoạt động, nhưng đó không phủ định trải nghiệm Windows/web được báo cáo.

## A5 — hạn hỗ trợ Kindle Gen 10/Paperwhite Gen 10 và đổi câu chữ bảo mật

**Verdict: PARTIALLY CONFIRMED.**  
**Tự tin: cao cho hai mốc 2026-12-31; vừa cho lịch sử đổi câu chữ.**

- **Nguồn chính Amazon đã mở — HTTP 200:** https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7
  - Trích: “**Kindle Generation 10, 2019 Release — 31 December, 2026**”.
  - Bảng cũng liệt kê “Kindle Paperwhite Generation 10, 2018 Release — 31 December, 2026”. Đây là hạn **software security updates at least through**, không nói toàn bộ thiết bị hay Store sẽ ngừng hoạt động vào ngày đó.
  - Câu hiện tại: “**until at least four years from when you bought it new**”; thêm điều kiện người mua mới từ Amazon trên Amazon.com, hoặc ngày trong bảng nếu muộn hơn.
- **Nguồn độc lập đã mở — HTTP 200:**
  - https://goodereader.com/blog/kindle/kindle-and-kindle-paperwhite-10th-generation-support-ends-soon. Trích: “**official support ends on December 31st, 2026**”.
  - https://blog.the-ebook-reader.com/2026/05/26/amazon-quietly-changed-the-terms-of-kindle-security-updates/ (2026-05-26). Trích câu cũ mà tác giả chép lại: “**receives guaranteed software security updates**”.
- **Khớp/lệch:** Hai model và ngày 2026-12-31 được Amazon xác nhận trực tiếp. Bài The eBook Reader đối chiếu câu cũ “guaranteed … four years after … last available for purchase” với câu mới “four years from when you bought it new”; do đó corroborate việc bỏ “guaranteed” và thay mốc tính. Nhưng chính bài nói không xác định được lúc Amazon đổi câu chữ, vì phần lớn bản Wayback bị lỗi. Vì vậy chỉ xác nhận thay đổi **đã tồn tại vào 2026-05-26**, không chứng minh chính xác đổi “khoảng 05/2026”.
- **Bằng chứng trái chiều/giới hạn:** Lần mở trực tiếp Wayback tại https://web.archive.org/web/20231201000000id_/https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 trả **HTTP 403 Forbidden**, nên tôi không tự kiểm tra được bản cũ.

## A6 — tải EPUB/PDF KDP DRM-free

**Verdict: CONFIRMED.**  
**Tự tin: cao.**

- **Nguồn gốc KDP đã mở — HTTP 200:** https://kdp.amazon.com/en_US/help/topic/GDDXGH9VR22ACM8U
  - Trích: “**Effective January 20, 2026, verified purchasers can download**”.
  - Trích: “**Customers who borrowed your books … can't download**”.
- **Khớp/lệch:** Trang xác nhận EPUB/PDF cho người mua đã xác minh của sách DRM-free; với sách xuất bản trước 2025-12-09 không áp DRM, tác giả phải xác nhận rõ lựa chọn này. Thiết lập thay đổi từng đầu sách, không bulk. Claim phù hợp; “tác giả xác nhận” là diễn giải phù hợp của bước KDP bắt chọn DRM-free và check hộp xác nhận.
- **Xác nhận độc lập/bằng chứng trái chiều:** Không tìm được/mở thêm publisher độc lập trong thời gian; không có chứng cứ trái chiều với tài liệu KDP trực tiếp.

## A7 — Libby “Read with Kindle” chỉ ở Hoa Kỳ

**Verdict: CONFIRMED.**  
**Tự tin: cao.**

- **Nguồn gốc Libby/OverDrive đã mở — HTTP 200:** https://help.libbyapp.com/en-us/6017.htm (cập nhật 2026-09-03).
  - Trích: “**available in the U.S. only**”.
- **Khớp/lệch:** Trang nói có thể đọc phần lớn sách Libby trên Kindle e-reader, với điều kiện U.S.-only, và hướng dẫn Shelf → Loans → Read With → Kindle. Claim đúng phạm vi.
- **Xác nhận độc lập/bằng chứng trái chiều:** Không có nguồn độc lập được mở; đây là tài liệu trực tiếp của dịch vụ.

## A8 — MTP trên Kindle mới và công cụ đọc tệp nội bộ

**Verdict: PARTIALLY CONFIRMED.**  
**Tự tin: cao cho chuyển sang MTP ở một số model; vừa/thấp cho phạm vi “mọi thiết bị 2024–2026” và riêng `vocab.db`/`My Clippings.txt`.**

- **Nguồn Amazon đã mở — HTTP 200:** https://www.amazon.com/-/zh_TW/gp/help/customer/display.html?nodeId=TCUBEdEkbIhK07ysFu
  - Trích: “**Kindle Scribe and 2024-released Kindle devices require a separate application**”.
  - Amazon nói trên macOS, Kindle Scribe và Kindle phát hành năm 2024 cần USB File Manager; model trước 2024 (trừ Scribe) không cần ứng dụng riêng. Trên Windows, thiết bị xuất hiện trong File Explorer như external storage, không nhất thiết có ký tự ổ.
- **Nguồn kỹ thuật độc lập đã mở — HTTP 200:**
  - https://github.com/zevisvei/kindle-reading-dashboard/issues/8. Trích: “**connect over MTP, not USB mass-storage**”. Issue nêu Scribe 3, Colorsoft, Paperwhite 2024+ và plugin quét drive/`documents/` không tìm thấy gì.
  - https://github.com/libmtp/libmtp/issues/231. Một Paperwhite 2024, Ubuntu 22.04/calibre 7.6, lỗi mở “MTPDevice”; đây là bằng chứng nền tảng Linux bị ảnh hưởng.
  - https://github.com/KindleModding/WinterBreak/issues/38. Trích: “**connected via MTP and that breaks the script**”; người dùng nói đã thử script PowerShell Windows và shell Linux trên Paperwhite Gen 12.
  - https://github.com/xxyzz/WordDumb/issues/277. Trích: “**no longer possible for 2024 models … MTP devices**”.
  - https://github.com/danihrndzld/kindlemtp.koplugin. Trích: “**Older Kindles show up as a USB drive**”; README ghi firmware dưới 5.16 dùng USB mass storage.
  - https://github.com/MattisBeck/kindle-to-anki. Trích: “**A Kindle vocab.db file**”; dự án này đòi file `vocab.db`, nhưng README không báo lỗi MTP.
- **Khớp/lệch:** MTP được xác nhận cụ thể cho Paperwhite 2024/Gen 12, Colorsoft và Scribe 3, và Amazon mô tả thay đổi đường truyền USB của Scribe/các Kindle 2024. Có bằng chứng lỗi hoặc cần sửa công cụ trên Windows và Linux; macOS cần ứng dụng MTP/USB Manager riêng.

  Chưa có bằng chứng nguồn gốc mở được để khẳng định **tất cả** Kindle phát hành 2024–2026 đều dùng MTP, hoặc để chỉ đích danh mọi model 2025/2026. Cũng chưa có issue đã mở nào chứng minh trực tiếp rằng `vocab.db` hay `My Clippings.txt` không thể đọc được; chúng chứng minh các script/plugin dựa vào drive/mass-storage bị hỏng hoặc cần MTP-aware code. Vì vậy phần kết luận về Kindle-to-Anki và hai tệp đó chỉ được xác nhận gián tiếp.
- **Bằng chứng trái chiều/giới hạn:** MTP không có nghĩa không thể sao chép tệp. Issue dashboard nói calibre có thể đọc file bằng MTP nhưng cache của nó bỏ qua `.sdr`; plugin MTP có thể khôi phục thao tác. Claim “breaks” phải hiểu là hỏng một số tool/luồng cũ, không phải không thể truy cập dữ liệu nói chung.

## A9 — tổng `download_count` KOReader Kindle assets

**Verdict: CONFIRMED.**  
**Tự tin: cao tại thời điểm lấy dữ liệu, nhưng số đếm có thể tăng sau đó.**

- **Nguồn gốc GitHub API đã mở — HTTP 200, lấy 2026-11-29:**
  - v2025.10: https://api.github.com/repos/koreader/koreader/releases/258992881/assets?per_page=10&page=1 và https://api.github.com/repos/koreader/koreader/releases/258992881/assets?per_page=10&page=2
  - v2026.03: https://api.github.com/repos/koreader/koreader/releases/281710684/assets?per_page=10&page=1
  - v2026.07.1: https://api.github.com/repos/koreader/koreader/releases/363481925/assets?per_page=10&page=1
- **Định nghĩa áp dụng:** “`kindle-legacy` + `kindle`” được hiểu là **chính xác hai asset có hậu tố nền tảng** `koreader-kindle-legacy-<version>.zip` và `koreader-kindle-<version>.zip`. Không cộng `koreader-kindlehf-*` hoặc `koreader-kindlepw2-*`, dù chúng cũng chứa chuỗi `kindle`; nếu cộng tất cả tên chứa chuỗi này, kết quả khác rất lớn. Cách hiểu hai asset này tái tạo đúng các số xấp xỉ claim.
- **Tính lại:**

| Release | Asset được tính | `download_count` | Tổng |
|---|---|---:|---:|
| v2025.10 | `koreader-kindle-legacy-v2025.10.zip` + `koreader-kindle-v2025.10.zip` | 8.879 + 8.368 | **17.247** |
| v2026.03 | `koreader-kindle-legacy-v2026.03.zip` + `koreader-kindle-v2026.03.zip` | 8.213 + 22.771 | **30.984** |
| v2026.07.1 | `koreader-kindle-legacy-v2026.07.1.zip` + `koreader-kindle-v2026.07.1.zip` | 14.929 + 30.690 | **45.619** |

- **Trích JSON ngắn:** `"download_count":8879`; `"download_count":22771`; `"download_count":30690`.
- **Khớp/lệch:** Các tổng lần lượt xấp xỉ 17k, 31k và 45,6k, đúng claim. Đây là số lượt tải asset GitHub, không suy ra số người dùng duy nhất hay thiết bị đang hoạt động.
- **Xác nhận độc lập/bằng chứng trái chiều:** API GitHub là nguồn dữ liệu gốc duy nhất cho số đếm này; không có publisher thứ hai cần thiết hoặc phù hợp để xác nhận một counter thay đổi theo thời gian.

## Nguồn không mở được

| URL | Kết quả | Ảnh hưởng |
|---|---|---|
| https://server.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading | Timeout sau 30.000 ms | Đã mở được cùng bài qua `www.applevis.com`; không mất bằng chứng A3. |
| https://web.archive.org/web/20231201000000id_/https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 | HTTP 403 Forbidden | Không thể tự đối chiếu bản Amazon cũ cho A5; lịch sử câu chữ dựa vào bài The eBook Reader, được nêu rõ là nguồn thứ cấp. |
| https://www.mobileread.com/forums/showthread.php?t=376124 (mở lại trong lượt phụ) | Timeout sau 30.000 ms | Lượt mở đầu đã HTTP 200 và tải được toàn bộ thread A4. |

