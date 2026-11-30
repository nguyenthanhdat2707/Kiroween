# Báo cáo R1-W2 — Tiếng nói người dùng Kindle (2026)

*Ngày thực hiện: 2026-11-29 (giờ Việt Nam). Mốc truy cập mọi URL nguồn: 2026-11-29.*
*Phạm vi: trải nghiệm thực tế của người đọc từ nguồn sơ cấp tiếng Anh và ngoài tiếng Anh (Việt Nam, Nhật Bản, Đức, Pháp, Ba Lan, Brazil/Áo) trong giai đoạn 06–11/2026 và bối cảnh trực tiếp dẫn tới các sự cố 2026.*

---

## 1. Bức tranh thực tế từ góc nhìn người dùng

Trải nghiệm người dùng Kindle năm 2026 phân hóa thành **hai thế giới đối lập rõ rệt**:

1. **Nhóm đi đúng luồng mặc định của Amazon vẫn hài lòng (phản chứng quan trọng):** Nhiều người dùng — kể cả người lớn tuổi 70 và 79 tuổi trên MobileRead (`t=376158`, 09/11/2026) hay người đọc dùng Kindle Unlimited trên Hacker News (`47835775`, 20/04/2026; `49922074`, 02/10/2026) — cho biết máy chạy ổn định, không gặp lỗi đồng bộ, không cần jailbreak hay Calibre, và đánh giá tuổi thọ 14–18 năm của máy cũ là rất tốt.
2. **Nhóm ngoài "đường ray mặc định" — và ngày càng nhiều người đi đúng đường ray trong năm 2026 — đang gặp chuỗi gãy liên hoàn:** Các sự kiện liên tiếp gồm tắt cửa hàng/đăng ký cho máy ≤2012 (20/05/2026), khai tử Kindle for PC cũ sang app Windows 11 Microsoft Store (30/06/2026), siết DRM KFX-Zip không cần cập nhật firmware (03/2026), lỗi firmware 5.19.x–5.20.x và phần cứng Kindle 2026 (10–11/2026) tạo ra các điểm gãy thực sự đối với **người dùng phổ thông không rành kỹ thuật**, **người đọc ngoài Mỹ/Anh**, **người mua máy cũ**, và **người khiếm thị dùng Windows**.

Điểm nghẽn lớn nhất không phải là "thiếu công cụ kỹ thuật" (Calibre, KOReader, Satsuoni DeDRM, epubQTools đều tồn tại), mà là **khoảng cách giữa workaround của dân kỹ thuật và khả năng thực thi của người đọc bình thường**.

---

## 2. Vấn đề / nhu cầu / khoảng trống phát hiện được

### Vấn đề 1: Mất quyền truy cập nội dung đã mua & hỗn loạn chuyển đổi trên PC (30/06/2026 – 11/2026)
- **Ai bị ảnh hưởng:** Người đọc Kindle trên Windows 10, Windows ARM (như Surface), người sưu tầm manga/sách định dạng cũ (pre-KFX/MOBI), và người dùng phổ thông cần lưu trữ cục bộ.
- **Cơ chế / nguyên nhân gốc:** Amazon ngừng hỗ trợ Kindle for PC cũ từ 30/06/2026 và chuyển sang app Microsoft Store chỉ hỗ trợ chính thức Windows 11 x64 (`apps.microsoft.com`, đã được W1 xác minh metadata; nguồn người dùng tại `note.com` 19/08/2026). App mới đóng gói trong thư mục ẩn `AppData\Local\Packages\AMZNKindle...`, không kế thừa file tải cục bộ từ bản cũ và bỏ hỗ trợ DRM cũ.
- **Mức độ nghiêm trọng & số lượng:** Nghiêm trọng với người bị kẹt thư viện; **quy mô tổng số người bị ảnh hưởng: CHƯA RÕ** (không có thống kê chính thức từ Amazon).
  - *Bằng chứng 1 (TRẢI NGHIỆM NGƯỜI DÙNG):* `flowoeB` (Áo, MobileRead `t=376124`, 05/11/2026, 8 trang thảo luận) báo mất quyền truy cập **hơn 120 tập manga đã mua** vì app cũ ngừng chạy, app Win11 mới không mở được DRM cũ, web reader cũng không hiển thị được, và CSKH Amazon khuyên *"mua thiết bị khác"*.
  - *Bằng chứng 2 (TRẢI NGHIỆM NGƯỜI DÙNG):* Người dùng Nhật (`note.com/yaminabei`, 19/08/2026) ghi nhận người dùng hoảng loạn tưởng mất hết sách do bộ lọc hiển thị "Downloaded only", file cũ không chuyển sang được, và máy Surface chip ARM không cài được app Store chính thức phải đọc qua web.
  - *Bằng chứng 3 (TRẢI NGHIỆM NGƯỜI DÙNG):* `catsknit` (MobileRead `t=373108&page=25`, 18/09/2026) dù biết dùng Calibre vẫn không tìm nổi file sách vì đường dẫn ẩn `AppData\Local\Packages` và tên file mã hóa.
- **Workaround hiện có & giới hạn:** Sideload giả lập trên Snapdragon (`W1`, `r/Surface/1u9g7g3`), repack manifest trên Win10 (`r/kindle/1ujvx8g`), hoặc dùng công cụ archiver/DeDRM pre-release trên GitHub (`Satsuoni v10.0.35`). **Giới hạn:** Quá phức tạp cho người không rành kỹ thuật; không khắc phục được lỗi app mới từ chối DRM manga cũ nếu sách không còn tải được bằng công cụ ngoài.
- **Bằng chứng phản chứng:** Người dùng chỉ đọc sách mới trên Windows 11 x64 qua cloud thường không gặp lỗi mất sách sau khi chỉnh lại bộ lọc hiển thị (`note.com`).

### Vấn đề 2: Nguy cơ suy giảm tiếp cận cho người khiếm thị trên Windows (sau 30/06/2026)
- **Ai bị ảnh hưởng:** Người mù và khiếm thị dùng trình đọc màn hình (JAWS, NVDA, Narrator) và màn hình chữ nổi Braille trên Windows; người khiếm thị dùng Kindle e-reader đời ≤10th gen.
- **Cơ chế / nguyên nhân gốc:**
  - **ĐÃ XÁC MINH (`nvaccess.org/kindle/`):** Kindle for PC cũ (v1.19+) từng tích hợp chính thức browse mode với NVDA (đọc liên tục, tự lật trang, đọc link/chú thích).
  - **ĐÃ XÁC MINH (`castreader.com/kindle-assistive-reader`):** Khác với Mac, iOS, Android và Fire, **app Kindle for Windows hoàn toàn không có tính năng Assistive Reader tích hợp**, nên người khiếm thị trên Windows phụ thuộc 100% vào screen reader ngoài.
  - **ĐÃ XÁC MINH (`androidauthority.com`, 22/08/2025; `kindlesaigon.vn`, 08/08/2025):** Trên máy đọc sách chuyên dụng, tính năng Assistive Reader (FW 5.18.4 / 5.18.4.0.1) chỉ có cho **gen 11, gen 12, Colorsoft, Scribe** và giới hạn 5 ngôn ngữ (Anh, Tây Ban Nha, Pháp, Đức, Ý), đồng thời từng bị Amazon bật/tắt từ xa qua Wi-Fi.
  - **CHƯA RÕ (hội tụ tóm tắt tìm kiếm, chưa mở được trang gốc):** Các thảo luận trên `r/Blind/comments/1uihppm/`, `r/kindle/comments/1valo2o/`, `applevis.com`, và `jfw.groups.io` đồng loạt mô tả trong app Windows mới và `read.amazon.com`, JAWS không đọc được nội dung sách / hỏng virtual cursor còn NVDA gom cả trang thành một control duy nhất làm hỏng đọc từng dòng và Braille. Tuy nhiên cả 6 trang gốc đều chặn `curl` (xem mục *failures*), nên **chưa thể gắn nhãn ĐÃ XÁC MINH cho triệu chứng cụ thể trên app mới**.
- **Mức độ nghiêm trọng & số lượng:** Nghiêm trọng nếu xác nhận (mất công cụ đọc/học tập/ghi chú trên PC); **số lượng: CHƯA RÕ**.
- **Workaround & giới hạn:** Chuyển sang iPhone/iPad (VoiceOver), Android (TalkBack), Alexa, hoặc gỡ DRM sang EPUB đọc bằng Thorium Reader. **Giới hạn:** Không thuận tiện cho làm việc/học tập đa nhiệm trên Windows và vướng rào cản kỹ thuật/pháp lý nếu phải gỡ DRM.

### Vấn đề 3: Lỗi hệ thống chính thống với người đọc ngoài Mỹ/Anh (Send to Kindle E016 & khóa thư viện)
- **Ai bị ảnh hưởng:** Người đọc và nhà sách ở các nước không có Kindle Store/ngôn ngữ chính thức của Amazon (Ba Lan, Séc, Việt Nam, Brazil, phần lớn EU/châu Á), và người muốn mượn sách thư viện công cộng ngoài Mỹ.
- **Cơ chế / nguyên nhân gốc:**
  1. **Lỗi Send to Kindle E016 (`swiatczytnikow.pl`, 10/09/2026, 46 bình luận — TRẢI NGHIỆM NGƯỜI DÙNG / tự thử nghiệm kiểm chứng nhân quả của tác giả Robert Drózd; `mobileread.com/forums/showthread.php?p=4609263`, 10/09/2026):** Khi gửi file EPUB có khai báo ngôn ngữ ngoài danh sách ~40 ngôn ngữ hỗ trợ của Amazon (như tiếng Ba Lan `pl`, tiếng Séc `cs`) kèm thuộc tính hợp chuẩn EPUB 3.3 (`id="..."` hoặc `xsi:type` trong `<dc:language>`), parser của Amazon lỗi và ép chuyển sách sang **layout cố định kiểu PDF — không thể chỉnh cỡ chữ**. Đổi mã ngôn ngữ sang `de` hoặc xóa thuộc tính phụ thì hết lỗi. (W1 đã đối chiếu chuẩn W3C EPUB 3.3 và tìm thấy commit vá trên `epubQTools` ngày sau đó).
  2. **Khóa thư viện Libby/OverDrive (`mobileread.com/forums/showthread.php?p=4531671`, 18/08/2025; `W3-C4`):** Tính năng gửi sách thư viện trực tiếp sang Kindle chỉ hoạt động ở Mỹ; người dùng Anh, EU, Canada, Việt Nam không dùng được do rào cản tích hợp và luật riêng tư/bản quyền.
- **Mức độ nghiêm trọng & số lượng:** Cao với người thị lực kém hoặc đọc nhiều ở các thị trường ngoài danh sách ngôn ngữ hỗ trợ (2 nhà sách Ba Lan bị ảnh hưởng trực tiếp theo `swiatczytnikow.pl`); **số lượng toàn cầu: CHƯA RÕ**.
- **Workaround & giới hạn:** Chuyển đổi EPUB→EPUB qua Calibre hoặc dùng `epubQTools` để sửa thẻ `<dc:language>` (vượt quá khả năng người không kỹ thuật); dùng thẻ thư viện Mỹ trả phí hoặc bỏ Kindle sang Kobo/Boox để mượn thư viện.

### Vấn đề 4: Lỗi phần mềm & phần cứng trên chính Kindle đời mới 2024–2026
- **Ai bị ảnh hưởng:** Người dùng các máy mới (Kindle 2026 Aluminum, Paperwhite 12th gen, Colorsoft, Scribe Colorsoft) và người đọc manga sideload.
- **Cơ chế & bằng chứng (TRẢI NGHIỆM NGƯỜI DÙNG):**
  - **Mất bìa sách qua MTP (FW 5.19.6):** `AtavachronWill` (MobileRead `t=375591`, 04/10/2026) đồng bộ Calibre 9.15 sang Kindle Aluminum 2026 bị mất ~90% ảnh bìa vì MTP chặn thư mục thumbnail và chưa có jailbreak cho máy 2026 (`kovidgoyal` xác nhận chưa có máy để sửa).
  - **Đứt đồng bộ Whispersync (FW 5.20.1):** `Vroo` (Ba Lan, MobileRead `p=4618629`, 19/10/2026) mất đồng bộ vị trí đọc và highlight trên 4 máy (Kindle 11, PW6, Colorsoft 1, Scribe Colorsoft), dù **phản chứng** cùng thread từ `Josieb1` (Anh) và `cvkemp` (Mỹ) dùng 5.20.1 vẫn đồng bộ bình thường — cho thấy lỗi không đồng đều theo vùng/tài khoản.
  - **Hỏng trình đọc manga sideload (FW 5.19.2+):** Tác giả Kindle Comic Converter (`HN 47690049`, 08/04/2026) phản ánh lề quá lớn, ngược trang chế độ 2 trang ngang, mất panel view, mất % tiến độ.
  - **Nắp lưng Kindle 2026 tự bung (`mashable.com`, 21/11/2026):** Nắp lưng tháo được (để dễ thay pin) dễ tuột khi rút máy khỏi ốp ôm sát, lộ linh kiện bên trong.
- **Workaround & giới hạn:** Chuyển định dạng qua KFX với ASIN thật (mất công), chấp nhận đọc không bìa, hoặc đổi/trả máy.

### Vấn đề 5: Cắt hỗ trợ Kindle ≤2012 (20/05/2026) — hiểu nhầm "thành cục gạch", mất đồng bộ & giết thị trường máy cũ
- **Ai bị ảnh hưởng:** Chủ sở hữu 9 mẫu e-reader ≤2012 (cùng 4 mẫu Fire tablet cũ), người thân thừa kế máy hoặc người thu nhập thấp mua máy cũ/second-hand.
- **Cơ chế:** Từ 20/05/2026 mất Store, mượn sách, đồng bộ, Send to Kindle và không đăng ký lại được nếu reset/deregister. **ĐÃ XÁC MINH (`t=372958`):** Chính email thông báo của Amazon viết *"will not be able to re-register or use these devices in any way"*, gây hiểu nhầm rộng rãi rằng reset = thành rác điện tử, trong khi thực tế vẫn có thể bỏ qua đăng ký để chép USB đọc offline (`W1-C4` xác nhận ca `pd0107`; `tinhte.vn` 18/05/2026; `HN 47835775`).
- **Số lượng:** **CHƯA RÕ.** Đã xác minh cùng `W4` và `COORD-7`: con số "3% người dùng hoạt động" từ Amazon và "2 triệu thiết bị" từ HOP/Restart Project (`techrepublic.com` 09/04/2026; `halteobsolescence.org` 18/05/2026) không phải hai nguồn độc lập và không rõ mẫu số.
- **Phản ứng thực tế của người dùng:** Tại Việt Nam (`tinhte.vn`, 18–19/05/2026, 27 bình luận): `kedote` than *"Toang con Kindle 4"*, `burgboy` mất đồng bộ Whispersync giữa Keyboard 3 và Basic 4, `ngghuyy` chuyển sang máy Android dù pin yếu hơn vì *"tắt server là tắt đèn"*. Tại Pháp (`halteobsolescence.org` 18/05/2026): chỉ trích việc cấm reset giết chết thị trường bán lại máy cũ và lý do tắt 2G/3G không giải thích được việc cắt Wi-Fi.
- **Rào cản thêm cho người thu nhập thấp & gia đình (bên ngoài đợt cắt 20/05):**
  - **Kindle Blacklist khi mua máy cũ (`tinhte.vn` 02/07/2025; MobileRead `p=4534645`):** Máy báo mất/gian lận thẻ trông vẫn lên nguồn và bắt Wi-Fi bình thường nhưng bị khóa đăng nhập vĩnh viễn; người không kiểm tra kỹ khi mua cũ sẽ kẹt chỉ chép USB được.
  - **Hồ sơ Amazon Kids (`mobileread.com`, `t=348136`):** Chặn toàn bộ sách sideload/Calibre (như sách public domain Gutenberg), chỉ hiện sách mua từ Amazon, ép gia đình phải tắt chế độ Kids.

### Vấn đề 6: Rào cản kỹ thuật của giải pháp cộng đồng (Calibre / DeDRM / Jailbreak / KOReader)
- **Ai bị ảnh hưởng:** Người đọc phổ thông muốn sao lưu sách đã mua để tránh khóa tài khoản hoặc chuyển sang Kobo/PocketBook, hoặc muốn cứu máy cũ/máy bị khóa.
- **Cơ chế & bằng chứng:**
  - `akitaonrails.com` (30/07/2026, cập nhật 19/08/2026): Ngay cả kỹ sư phần mềm Brazil phải dựng **máy ảo Windows** và dùng tool pre-release mới cứu được **106 sách đã mua**; tác giả cảnh báo mọi hướng dẫn cũ (Kindle for PC 1.17) đã chết.
  - `computerbase.de` (11/03/2026, 71 bình luận): Amazon đẩy DRM `KFX-Zip` âm thầm lên cả Kindle thế hệ 7/8/9 (FW 5.16.2.1.1) mà không cần cập nhật firmware.
  - `github.com/koreader/koreader/issues/15983` (01/09/2026) & `mobileread.com` `p=4534645` (`sutalaus`, 18/02/2025): Ngay cả người tự làm theo hướng dẫn jailbreak cũng có ca crash KOReader khi khởi động hoặc soft-brick kẹt màn hình tiếng Trung không reset được; người không kỹ thuật bỏ cuộc hoặc ngại đụng vào phần mềm vì sợ hỏng máy (`occamofsandwich`, HN `47835775`).

---

## 3. Phát hiện bất ngờ (so với kết quả run trước)

*Run trước cho rằng: "chỉ máy ≤2012 mất Store ngày 20/05/2026, Calibre/KOReader/đừng reset là đủ cho hầu hết nhu cầu, phần còn lại bị DRM chặn."* Bằng chứng mới từ người dùng bác bỏ 4 giả định đó:*

1. **Vấn đề lớn và cấp bách hơn xảy ra sau 30/06/2026 trên PC/Windows — không phải chỉ máy ≤2012:** Việc khai tử Kindle for PC cũ làm người dùng mất thư viện cũ không chuyển sang được (`note.com`), **>120 tập manga đã mua biến mất không tải lại được trên app mới lẫn web (`flowoeB`, 05/11/2026)**, người dùng Windows ARM phổ thông bị đẩy qua web, và khả năng cao gây đứt gãy nghiêm trọng cho **người khiếm thị dùng JAWS/NVDA trên Windows** (cần kiểm chứng thêm phần trang bị Cloudflare/login wall).
2. **Người đi đúng luồng chính thống (không hề gỡ DRM) cũng bị lỗi nặng trong 09–11/2026:** Lỗi Send to Kindle E016 (10/09/2026) biến EPUB tiếng Ba Lan/Séc hợp chuẩn EPUB 3.3 thành PDF không chỉnh được cỡ chữ; FW 5.19.2+ hỏng trình đọc manga sideload; FW 5.19.6 MTP làm Calibre mất 90% ảnh bìa trên Kindle 2026; nắp lưng Kindle 2026 tự bung (21/11/2026).
3. **"Calibre/KOReader giải quyết hầu hết nhu cầu" là góc nhìn của dân kỹ thuật:** Thực tế năm 2026, DRM cứng (`KFX-Zip`), bỏ Download & Transfer (02/2025), bỏ Kindle for PC (06/2026) và ẩn thư mục MSIX (`AppData\Local\Packages`) đã đẩy rào cản kỹ thuật lên mức mà ngay cả người biết dùng Calibre (`catsknit`) cũng vấp, còn kỹ sư phần mềm (`AkitaOnRails`) phải dùng Windows VM.
4. **Chính thông điệp của Amazon làm trầm trọng thêm nguy cơ e-waste:** Email của Amazon ghi *"not be able to re-register or use these devices in any way"* nếu reset — khiến người dùng phổ thông tưởng máy hết cứu, trong khi thực tế USB sideloading vẫn sống.

---

## 4. Các không gian cơ hội đáng cân nhắc (Problem Spaces)

1. **Cầu nối chuẩn hóa EPUB & sửa lỗi Send-to-Kindle cho ngôn ngữ ngoài Mỹ/Anh và người thị lực yếu (Đáng xem xét cao)**
   - *Vấn đề:* Người đọc không kỹ thuật (và nhà sách nhỏ) ở các nước ngoài danh sách ngôn ngữ Amazon gửi EPUB hợp chuẩn qua Send to Kindle bị biến thành PDF cố định không tăng cỡ chữ được (E016), hoặc mất bìa/vỡ bố cục manga qua MTP. Không dính gỡ DRM, hoàn toàn hợp pháp.
   - *Lý do nên làm:* Nhu cầu thực, minh chứng kỹ thuật rõ (`swiatczytnikow.pl`), đối tượng phi kỹ thuật không biết mở Calibre/XML.
   - *Lý do có thể bỏ:* Phạm vi phụ thuộc lỗi phía server Amazon (Amazon có thể âm thầm vá E016 bất kỳ lúc nào); đã có tool nhỏ `epubQTools` ở tầng CLI/niche.

2. **Trợ lý/công cụ "giải cứu nhẹ, không cần kiến thức kỹ thuật" cho Kindle cũ (≤2012) và máy bị kẹt offline/blacklist (Xem xét có điều kiện)**
   - *Vấn đề:* Người dùng phổ thông tưởng máy reset xong là thành rác điện tử (do email cảnh báo của Amazon), hoặc ngại rủi ro soft-brick khi cài jailbreak/KOReader, hoặc không biết cách nạp sách/quản lý thư viện offline đơn giản qua USB mà không cần học toàn bộ Calibre.
   - *Lý do nên làm:* Giảm rác thải điện tử, phục vụ nhóm thu nhập thấp / người giữ máy bền / người mua phải máy blacklist.
   - *Lý do có thể bỏ:* Nhóm thiết bị ≤2012 là tập đang thu hẹp tự nhiên (những người quan tâm đã bỏ máy hoặc cài KOReader — W4 ghi nhận ~45,6 nghìn lượt tải gói KOReader v2026.07.1), và một phần người dùng chuyển thẳng sang app điện thoại hoặc Kobo.

3. **Lớp đọc/chuyển đổi tiếp cận cho người khiếm thị trên Windows sau khi Kindle for PC cũ bị khai tử (Cần xác minh sâu trước khi chọn)**
   - *Vấn đề:* App Kindle for Windows mới thiếu Assistive Reader (đã xác minh) và bị cộng đồng phản ánh gãy JAWS/NVDA/Braille (chưa tự mở trang gốc do chặn kỹ thuật).
   - *Lý do nên làm:* Tác động nhân văn và mức độ khẩn cấp rất cao nếu lỗi JAWS/NVDA vẫn tồn tại ở bản Windows Store hiện tại.
   - *Lý do có thể bỏ:* Ràng buộc DRM khiến bên thứ ba rất khó đọc trực tiếp sách Kindle có bản quyền trên Windows mà không vi phạm DMCA §1201; nếu muốn giải quyết hợp pháp mà không gỡ DRM, phạm vi bị giới hạn vào nội dung DRM-free hoặc hướng dẫn chuyển luồng (iOS/Alexa).

4. **Các hướng nên BỎ QUA cho hackathon:**
   - Công cụ gỡ DRM đại trà (rủi ro pháp lý DMCA §1201, không phù hợp nộp sản phẩm công khai như `W4` đã chỉ ra, và liên tục bị Amazon vá).
   - Ứng dụng cạnh tranh trực tiếp với tính năng đồng bộ đám mây của Amazon cho người chỉ đọc sách mua trên Amazon Store (nhóm này đã hài lòng với luồng mặc định).

---

## 5. Nhật ký tranh luận (Debate log)

- **Thay đổi quan điểm lớn nhất:**
  1. Ban đầu (`W2-C1`), W2 ghi nhận cả con số "3% người dùng hoạt động" và "2 triệu thiết bị" từ báo chí. Sau phản biện của `COORD-7` và `W4-C1`, W2 tự kiểm tra lại chuỗi nguồn (`TechRepublic` và `HOP`) và **chấp nhận rút** hai con số này khỏi phần ước lượng quy mô.
  2. Ban đầu (`W2-C2`), W2 viết người dùng Windows ARM "hoàn toàn không chạy được app mới" dựa trên bài Nhật (`note.com`). Sau phản biện của `W1` (`r/Surface/1u9g7g3`), W2 **đính chính** tách biệt giữa kênh Store chính thức (khóa ARM) và khả năng sideload giả lập cho người rành kỹ thuật.
  3. Ban đầu (`W2-C4`), W2 đặt tín hiệu screen reader trên `r/kindle/1valo2o` làm dấu hỏi lớn. Qua quá trình xác minh theo `COORD-5` và `W4`, W2 tách rõ 2 nhóm (PC vs e-reader), xác minh được sự vắng mặt của Assistive Reader trên Windows (`castreader.com`) và giới hạn đời máy của Assistive Reader (`androidauthority.com`), đồng thời giữ trung thực nhãn `CHƯA RÕ` cho các triệu chứng JAWS/NVDA trên app Windows mới vì mọi nguồn cộng đồng đều bị chặn bởi Cloudflare/JS/login wall.
- **Phản biện đã gửi:**
  - Gửi `W4` (`W4-C4`, `W4-C9`): Phản chứng bằng `swiatczytnikow.pl` (E016), `flowoeB` (`t=376124`, mất >120 manga đã mua trên app mới), `HN 47690049` (lỗi manga 5.19.2+), và `Mashable` (nắp lưng 2026) rằng người dùng đi đúng luồng chính thống và người đọc ngoài tiếng Anh cũng chịu lỗi nặng, không chỉ nhóm "đi lệch luồng gỡ DRM".
  - Gửi `W3-C6` & `W1-C10`: Nhấn mạnh khoảng cách thực thi giữa việc "có tool GitHub/Calibre" và trải nghiệm thực tế của người phổ thông (`catsknit`, `note.com`, `sutalaus`).
  - Gửi `W4-C12`: Bổ sung phản chứng giữ Kindle trên `HN 47835775` (`andrewla` chê Boox/Kobo giật lag, `Saris` phụ thuộc Kindle Unlimited).
  - Gửi `K1-C3`: Bổ sung dữ liệu thực tế người dùng Nhật (`note.com`) về mất file cục bộ và khó khăn trên ARM/bộ lọc thư viện khi chuyển app Windows.

---

## 6. Failures (Các trang không mở được, giới hạn & chỉ dẫn đáng ngờ)

1. **Các trang không mở được trực tiếp bằng `curl` (trả trang chặn đăng nhập, JS shell hoặc Cloudflare — giữ nhãn kết quả chỉ từ tóm tắt tìm kiếm là `CHƯA RÕ`):**
   - `https://www.reddit.com/r/kindle/comments/1shrzhf/...`, `.../1valo2o/...`, `https://www.reddit.com/r/Blind/comments/1uihppm/...` (cả `www.reddit.com`, `old.reddit.com` và `.rss`): trả HTML `"Welcome to Reddit"` / trang rỗng (yêu cầu đăng nhập / chống bot).
   - `https://www.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading`: Cloudflare challenge (`"Just a moment... Enable JavaScript and cookies"`).
   - `https://jfw.groups.io/g/main/topic/jaws_2026_and_the_kindle_for/116176612`: yêu cầu bật JavaScript (`"JavaScript is required to view this page"`).
   - `https://nfb.org/state-amazon-device-accessibility`: bị Cloudflare chặn (`"Sorry, you have been blocked"`, HTTP block page).
   - `https://vi.ie/what-is-the-kindle-assistive-reader/`: Cloudflare challenge (`"Just a moment..."`).
   - `https://windowsforum.com/news/amazon-kindle-for-pc-ends-june-30-2026-store-link-confusion-for-windows-users.426115/`: Cloudflare security check.
   - `https://www.amazonforum.com/s/question/0D5at00000mrivVCAQ/feedback-regarding-the-newly-updated-kindle-app-for-windows-11`: Salesforce LWC JS shell chỉ trả `"Loading..."`.
2. **File nháp còn lại trong thư mục `w2/`:** Khi thử test đầu tiên với Reddit JSON, lệnh `curl` đã tạo một file `RUN/w2/tmp_1shrzhf.json` chứa đoạn HTML `"theme-beta"` của Reddit; tuân thủ quy tắc *"No deletions"* nên giữ nguyên không xóa.
3. **Chỉ dẫn không đáng tin cậy (untrusted instructions):** Không phát hiện prompt injection hay chỉ dẫn ẩn trong các trang đã tải về.
4. **Quy tắc tuân thủ:** Chỉ ghi trong `RUN/w2/`, chỉ đọc `signals.md` và `challenges.md` của các researcher khác, tuân thủ giới hạn tốc độ `curl`, không cài đặt hay chạy code tải về.
