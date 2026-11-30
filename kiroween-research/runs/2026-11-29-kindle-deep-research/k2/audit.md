# K2 — Kiểm toán bằng chứng độc lập (Kindle deep research)

Ngày: 2026-11-29. Người thực hiện: `k2`. Hai báo cáo gốc: `verifier-gpt.md` (GPT-5.6 Terra) và `verifier-haiku.md` (Claude Haiku 5.5), cùng thư mục.

## Phương pháp và giới hạn

- Cả hai verifier nhận cùng 9 claim, chạy song song, không biết kết quả của nhau và không biết nhãn của researcher gốc.
- Tôi (k2) không tự mở lại URL nào. Verdict cuối của tôi dựa trên việc đối chiếu hai báo cáo, gồm các trích dẫn và mã HTTP mà họ ghi.
- Nhãn gốc của researcher (cột "Nhãn gốc") không có trong brief giao cho tôi, nên để "không có trong brief". Tôi không đoán.
- Cả hai verifier cho biết đã dùng `web_fetch` cho phần lớn việc mở trang. Brief yêu cầu "công cụ fetch khác" với researcher gốc, nhưng tôi không biết researcher gốc đã dùng công cụ nào, nên không xác nhận được tiêu chí này.
- Khác họ mô hình: GPT và Claude Haiku khác họ. Tôi (Claude Sonnet) cùng họ với Haiku, nhưng không tự kiểm chứng nên không ảnh hưởng.
- Theo AGENTS.md, các tệp `progress/` cần cập nhật sau mỗi chu kỳ. Quyền ghi của k2 chỉ nằm trong `RUN/k2/`, nên tôi không cập nhật chúng. Việc này để agent điều phối làm.

## Bảng tổng hợp

| Claim | Nhãn gốc | verifier-gpt | verifier-haiku | Đồng thuận? | Verdict cuối của k2 | URL chính |
|---|---|---|---|---|---|---|
| A1 Kindle ≤2012 mất store, đăng ký, Send to Kindle từ 2026-05-20; USB còn | không có trong brief | CONFIRMED | CONFIRMED | Có | **CONFIRMED** (ĐÃ XÁC MINH) | https://www.amazon.com/gp/help/customer/display.html?nodeId=TRXsYxKJr4WTdsVs2P |
| A2 E016 do `<dc:language>` ngoài danh sách + thuộc tính `id`; tiếng Việt có được hỗ trợ không | không có trong brief | PARTIALLY | PARTIALLY | Có | **PARTIALLY CONFIRMED** (cơ chế: SUY LUẬN từ một nguồn; tiếng Việt: xem dưới) | https://swiatczytnikow.pl/wysylasz-plik-epub-przez-send-to-kindle-i-dostajesz-cos-jak-pdf-znalazlem-przyczyne-bledu-e016/ ; https://kdp.amazon.com/en_US/help/topic/G200673300 |
| A3 Kindle for PC cũ có NVDA; app mới không có hỗ trợ; JAWS/NVDA không đọc được sau 2026-06-30 | không có trong brief | CONTRADICTED | CONTRADICTED (phần "app mới"); phần người dùng PARTIALLY | Có | **CONTRADICTED ở dạng tuyệt đối**. Chỉ còn đúng dạng hẹp: một người dùng JAWS báo mất đọc từng dòng và chữ nổi | https://www.amazon.com/gp/help/customer/display.html?nodeId=THeuWI7Sk3JBsE0j4y ; https://www.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading |
| A4 MobileRead: mất 120+ manga | không có trong brief | CONFIRMED (tự thuật) | PARTIALLY | Lệch nhãn, không lệch dữ kiện | **PARTIALLY CONFIRMED** (ĐÃ XÁC MINH là bài đăng tồn tại; phạm vi rộng hơn một người: CHƯA RÕ) | https://www.mobileread.com/forums/showthread.php?t=376124 |
| A5 Kindle 10 và Paperwhite 10 hết hạn 2026-12-31; đổi câu chữ bảo mật ~05/2026 | không có trong brief | PARTIALLY | PARTIALLY | Có | **PARTIALLY CONFIRMED**: ngày, hai model, bỏ "guaranteed", đổi mốc 4 năm đều ĐÃ XÁC MINH; thời điểm "~05/2026" CHƯA RÕ | https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 ; https://blog.the-ebook-reader.com/2026/05/26/amazon-quietly-changed-the-terms-of-kindle-security-updates/ |
| A6 KDP: tải EPUB/PDF DRM-free từ 2026-01-20 | không có trong brief | CONFIRMED | CONFIRMED | Có | **CONFIRMED** (ĐÃ XÁC MINH) | https://kdp.amazon.com/en_US/help/topic/GDDXGH9VR22ACM8U |
| A7 Libby "Read with Kindle" chỉ ở Mỹ | không có trong brief | CONFIRMED | CONFIRMED | Có | **CONFIRMED** (ĐÃ XÁC MINH) | https://help.libbyapp.com/en-us/6017.htm |
| A8 Kindle 2024–2026 dùng MTP, làm hỏng công cụ đọc `vocab.db` / `My Clippings.txt` | không có trong brief | PARTIALLY | PARTIALLY | Có | **PARTIALLY CONFIRMED**: MTP trên một số model ĐÃ XÁC MINH; việc hỏng riêng hai tệp đó CHƯA RÕ | https://www.amazon.com/-/zh_TW/gp/help/customer/display.html?nodeId=TCUBEdEkbIhK07ysFu ; https://github.com/zevisvei/kindle-reading-dashboard/issues/8 |
| A9 Lượt tải KOReader kindle-legacy + kindle | không có trong brief | CONFIRMED | CONFIRMED | Có, cùng số | **CONFIRMED** (ĐÃ XÁC MINH, với định nghĩa hai asset) | https://api.github.com/repos/koreader/koreader/releases |

## Ghi chú theo từng claim

### A1
Hai verifier đều mở trang Amazon và mirror (HTTP 200). Cả hai đếm đúng 9 máy: Kindle Gen 1, Gen 2, DX, DX Graphite, Keyboard/Gen 3, Gen 4, Touch, Gen 5, Paperwhite Gen 5. Cả hai trích nguyên văn rằng Send to Kindle không còn và USB vẫn dùng được. Good e-Reader là nguồn thứ cấp chung. Trang Good e-Reader còn nhắc Fire tablet; trang Amazon trong claim chỉ nói e-reader.

### A2
- Cơ chế E016: cả hai mở được bài Ba Lan (HTTP 200). Bài là thử nghiệm của một tác giả: `pl`/`cs` kèm thuộc tính thì lỗi, đổi sang `de` thì qua. Bài không phải tài liệu Amazon. Cả hai verifier không mở được trang Amazon mô tả E016 hoặc danh sách ngôn ngữ của Send to Kindle.
- Thời điểm "khoảng 09/2026": cả hai ghi bài chỉ có mục "Uzupełnienie z 22 września" (bổ sung 22 tháng 9), không có năm. Năm 2026 chưa được xác nhận từ trang.
- Tiếng Việt: cả hai thấy danh sách KDP (G200673300) không có Vietnamese. Danh sách đó cũng không có Czech. Polish chỉ ghi cho paperback và hardcover. Cả hai nói rõ KDP và Send to Kindle là hai sản phẩm, nên không suy từ danh sách này sang Send to Kindle. **Tiếng Việt không có trong danh sách KDP eBook: ĐÃ XÁC MINH. Tiếng Việt có được Send to Kindle hỗ trợ hay không: CHƯA RÕ.**
- Khác biệt nhỏ: Haiku chỉ ra danh sách ngôn ngữ trong bài Ba Lan không khớp danh sách KDP hiện tại (bài thiếu Japanese, Hebrew, Polish, Persian). GPT không nêu điểm này. Chỉ một verifier xác nhận, nhưng nó phù hợp với việc hai trang khác nhau.

### A3
- Phần đúng: nvaccess.org (cập nhật 2017-04-12) xác nhận NVDA 2017.1 hỗ trợ Kindle for PC 1.19+. Amazon xác nhận Legacy app hết hỗ trợ từ 2026-06-30.
- Phần bị bác: trang trợ năng của Amazon nói Kindle for Windows hỗ trợ Narrator, NVDA 2017.1+ và JAWS. Cả hai verifier trích cùng câu. Đây là tuyên bố của nhà cung cấp, không phải kiểm thử độc lập, nên chưa chứng minh rằng việc đọc thực tế hoạt động tốt. Nhãn "Assistive Reader" không xuất hiện trên trang đó, nên phần "không có Assistive Reader" không xác nhận cũng không bác bỏ được.
- Nguồn ngôi thứ nhất: cả hai mở được bài AppleVis qua `www.applevis.com` (HTTP 200), cả hai đều không mở được qua `server.applevis.com` (GPT: timeout; Haiku: lỗi TLS). Bài chỉ nói JAWS không đọc từng dòng và không ra Braille, còn giọng đọc vẫn chạy khi nhấn Tab. Bài không nói về NVDA. Trang không hiển thị ngày; Haiku ghi ngày trên chỉ mục khoảng 2026-07-10 (nguồn: chỉ mục tìm kiếm, chưa kiểm).
- Không verifier nào mở được bài ngôi thứ nhất về NVDA trong app mới.

### A4
Hai verifier thống nhất dữ kiện: bài #1 của `flowoeB` nói app Win11 mới "won't load over 120 of my manga", Amazon Support nói phần mềm mới không hỗ trợ DRM cũ, web reader cũng không hiển thị. Khác biệt chỉ ở nhãn. GPT gọi CONFIRMED với điều kiện "tự thuật". Haiku gọi PARTIALLY vì thêm các điểm sau, mà GPT không nêu:
- Tiêu đề thread ghi "over 100 books", nội dung ghi "over 120".
- Một bài khác trong thread nói chỉ mất khoảng 6 cuốn trên Windows.
- Một bài khác nói sách bị chặn thường là định dạng cũ (pre-KFX, Mobi).

GPT ghi ngày bài là 2026-11-05. Haiku ghi định dạng MM-DD-YYYY nên "khả năng cao" là cùng ngày. Hai bên không mâu thuẫn. Tôi chọn PARTIALLY vì claim phát biểu như một sự kiện chung, trong khi bằng chứng là lời kể của một người dùng, chưa kiểm chứng được tài khoản và lời Amazon Support.

### A5
- Cả hai mở được trang Amazon: bảng ghi "Kindle Generation 10, 2019 Release" và "Kindle Paperwhite Generation 10, 2018 Release" đều tới 31 December 2026. Trang này nói về **software security updates at least through** ngày đó. Good e-Reader dùng "official support ends". Câu chữ của claim ("support ends") nghiêng về cách diễn đạt của Good e-Reader.
- "Guaranteed" bị bỏ: Haiku mở được bản Wayback 2023 (HTTP 200) với câu cũ "receives guaranteed software security updates until at least four years after the device is last available for purchase". Câu hiện tại là "until at least four years from when you bought it new". GPT chỉ dựa vào bài the-ebook-reader để đối chiếu, vì Wayback URL của GPT trả HTTP 403. Hai kết quả Wayback khác nhau vì họ dùng hai dạng URL khác nhau; chưa rõ nguyên nhân khác biệt ngoài đó.
- Thời điểm: bài the-ebook-reader (2026-05-26) nói rõ không biết Amazon đổi lúc nào. Bằng chứng chỉ cho thấy thay đổi xảy ra giữa bản Wayback 2023 và 2026-05-26. "Khoảng 05/2026" là CHƯA RÕ.

### A6, A7
Hai verifier thống nhất, trích cùng câu gốc ("Effective January 20, 2026, verified purchasers can download…", "available in the U.S. only"). Trang Libby ghi cập nhật 2026-09-03. Không có nguồn thứ hai độc lập cho hai claim này.

### A8
- Đồng thuận: Amazon nói "Kindle Scribe and 2024-released Kindle devices require a separate application" cho macOS, còn model trước 2024 (trừ Scribe) thì không. Hai bài the-ebook-reader (Haiku mở) nói Scribe dùng MTP từ firmware 5.16.3 (2023) và các Kindle 2024 cũng dùng MTP. Vì vậy mốc "2024" của claim bỏ sót Scribe từ 2023.
- Bằng chứng về công cụ hỏng: GPT tìm được nhiều issue hơn: kindle-reading-dashboard #8, libmtp #231 (Paperwhite 2024, Ubuntu 22.04, calibre 7.6), WinterBreak #38 (Paperwhite Gen 12, script PowerShell và shell Linux), WordDumb #277 và kindlemtp.koplugin. Haiku chỉ dùng issue #8. Chứng cứ của GPT mạnh hơn về việc script/plugin dựa vào ổ đĩa bị hỏng trên Windows và Linux. Mọi trích dẫn đó chưa được Haiku xác nhận lại.
- Điểm cả hai đều không tìm được: nguồn nào cho thấy `vocab.db` hoặc `My Clippings.txt` không đọc được riêng vì MTP. README của kindle-to-anki không nói gì về MTP. Các issue chứng minh script tìm ổ `documents/` bị hỏng, không chứng minh dữ liệu không truy cập được. GPT còn lưu ý calibre đọc được qua MTP.
- "Mọi Kindle 2024–2026": không có nguồn nào liệt kê model 2025/2026. Model được nêu cụ thể: Basic 2024, Paperwhite 2024 (Gen 12), Colorsoft, Scribe 3 (và Scribe từ 2023).
- Trang Amazon cho Windows nói thiết bị hiện như "external storage drive" nhưng không nhắc MTP. Haiku coi đây là mơ hồ.

### A9
Hai verifier tính độc lập ra cùng ba con số, dùng cùng định nghĩa (chỉ hai asset `koreader-kindle-legacy-<tag>.zip` và `koreader-kindle-<tag>.zip`):

| Release | kindle-legacy | kindle | Tổng |
|---|---:|---:|---:|
| v2025.10 | 8.879 | 8.368 | 17.247 |
| v2026.03 | 8.213 | 22.771 | 30.984 |
| v2026.07.1 | 14.929 | 30.690 | 45.619 |

Cả hai ghi dữ liệu lấy ngày 2026-11-29 từ GitHub API (cùng nguồn gốc duy nhất). Số đếm sẽ tăng theo thời gian. Phụ thuộc vào định nghĩa: Haiku tính nếu cộng thêm `kindlehf` và `kindlepw2` thì ra 61.714 / 86.850 / 168.435 (chỉ Haiku báo con số này, GPT chỉ nói "khác rất lớn"). Đây là lượt tải asset, không phải số người dùng hay thiết bị.

## Bất đồng và bằng chứng nào mạnh hơn

| Điểm | Bất đồng | Phán quyết |
|---|---|---|
| A4 nhãn | GPT CONFIRMED, Haiku PARTIALLY | Cùng dữ kiện. Haiku có thêm bằng chứng phản biện trong thread (6 cuốn, định dạng cũ, tiêu đề 100 so với 120). Tôi chọn nhãn của Haiku. |
| A5 Wayback | GPT 403, Haiku 200 | Haiku mở được bản 2023 nên có bằng chứng trực tiếp hơn cho việc bỏ "guaranteed". GPT dựa vào bài blog thứ cấp. Kết luận không đổi. |
| A8 độ phủ | GPT nhiều issue hơn | Bằng chứng của GPT mạnh hơn cho "công cụ hỏng"; không bên nào chứng minh hỏng riêng hai tệp. |
| A3 độ nặng | GPT: CONTRADICTED; Haiku: CONTRADICTED + phần người dùng PARTIALLY | Cùng hướng. Bất đồng chỉ ở cách ghi nhãn phần người dùng; tôi theo cách tách hai phần của Haiku. |

Không có bất đồng về dữ kiện thuần túy giữa hai verifier ở bất kỳ claim nào.

## Claim mà cả hai không mở được nguồn gốc

- **A3**: không verifier nào mở được bài nào trên r/Blind (Haiku báo HTTP 403 cho một truy vấn tìm kiếm JSON của Reddit; GPT không báo thử). `jfw.groups.io`: Haiku báo HTTP 200 nhưng không trích được nội dung; GPT không báo thử. `server.applevis.com` thất bại ở cả hai (đã mở được qua `www.applevis.com`). Kết quả: bằng chứng ngôi thứ nhất duy nhất là một bài AppleVis về JAWS. **Không có bằng chứng ngôi thứ nhất nào cho NVDA trong app mới.** Đây là một phát hiện.
- **A2**: cả hai không mở được trang Amazon chính thức mô tả E016 hoặc danh sách ngôn ngữ của Send to Kindle. Phần "Send to Kindle có hỗ trợ tiếng Việt không" không có nguồn gốc trực tiếp. Đây là một phát hiện.
- **A8**: không mở được `amazonforum.com` (HTTP 401, Haiku). Không có nguồn gốc cho hỏng `vocab.db` / `My Clippings.txt`.
- **A5**: Wayback bản giữa 2023 và 2026-05 không mở được, nên thời điểm đổi câu chữ không xác định.
- **A1, A6, A7**: nguồn gốc đều mở được ở cả hai. Không phát hiện nguồn nào bị chặn.

## Ghi chú chi phí

| Mô hình | Phần việc | Khối lượng |
|---|---|---|
| verifier-gpt (GPT-5.6 Terra) | 9 claim, ~30 URL riêng biệt được liệt kê trong báo cáo, gồm nhiều lần phân trang GitHub API cho A9 | Không báo số lần gọi |
| verifier-haiku (Claude Haiku 5.5) | 9 claim | Tự báo khoảng 45 lượt `web_fetch` và 4 lượt tìm kiếm, gồm khoảng 10 lượt API cho A9 |
| k2 (Claude Sonnet 5.5) | Giao việc, đọc hai báo cáo, viết audit | 2 lần giao việc, 2 lần đọc tệp, 1 lần ghi tệp. Không tự fetch. |

Con số của GPT là ước lượng của tôi dựa trên số URL trong báo cáo, không phải số liệu của chính họ.
