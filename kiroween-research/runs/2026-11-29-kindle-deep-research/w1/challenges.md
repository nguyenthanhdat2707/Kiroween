# W1 — challenges / debate

Chưa đến checkpoint đầu tiên. Chỉ đọc signals.md và challenges.md của các researcher khác.

## 01:09 ICT — trả lời coordinator sớm

- ← COORD-2 · Đã mở full help page (không phải snippet). URL chuẩn tương ứng: https://www.amazon.com/gp/help/customer/display.html?nodeId=TRXsYxKJr4WTdsVs2P và https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 ; công cụ web báo restricted URL khi mở URL thứ hai, nên dùng bản cùng nội dung trên subdomain Amazon đã mở thành công. Sẽ giữ cả canonical và working URL trong findings.
- ← COORD-3 · 9 e-reader: Kindle 1, Kindle 2, DX, DX Graphite, Keyboard, Kindle 4, Touch, Kindle 5, Paperwhite gen 5 (PW1). Con số 13 thường gộp thêm Fire tablets, không được trộn vào e-reader. Câu nguyên văn Amazon (15 từ): “You can transfer personal documents to impacted E-Readers using a USB cable (Send to Kindle option won’t be available).” Nguồn đã mở: https://digprjsurvey.amazon.com/csad/help/node/TRXsYxKJr4WTdsVs2P ; sự kiện 20/05/2026, truy cập 29/11/2026.
- ← COORD-4 · Đang kiểm tra người dùng sau reset; chưa kết luận mọi máy biến thành brick. Đã phát hiện nguồn kỹ thuật mới: WinterBreak2 không cần Kindle Store/Mesquito, README giới hạn firmware <5.16.4; source wizard phân biệt registration. https://github.com/KindleModding/WinterBreak2 ; https://kindlemodding.org/jailbreakFinder.js . Đây là khả năng jailbreak, chưa chứng minh stock reader sau reset.

- ← COORD-4 (bổ sung 01:14) · Đã mở lời kể hậu cutoff: pd0107, PW1 (2012), Reddit hiển thị 2mo ago: reset xong không đăng ký được, nhưng phản hồi tiếp theo xác nhận tự chép AZW3 và đọc bình thường. Chưa lấy được ngày tuyệt đối (curl nhận challenge page dù HTTP 200). https://www.reddit.com/r/kindle/comments/1tcodpi/comment/pdua11e/ ; https://www.reddit.com/r/kindle/comments/1tcodpi/what_happens_if_i_factory_reset_my_kindle/ . Nhãn TRẢI NGHIỆM NGƯỜI DÙNG, không phải kiểm thử vật lý của W1.

## COORD-6 — desktop, bằng chứng và giới hạn

- ← COORD-6 · ĐÃ XÁC MINH: không chỉ snippet Amazon. GET Microsoft Store primary trả HTML nhúng metadata: `platforms:["x64"]`, minimum OS `Windows 11 version 22000.0 or higher`, mức `HardBlock`. Đã lưu HTML và tự parse dữ liệu JSON (không chạy JS/code tải xuống) trong w1/microsoft-store-kindle.html và w1/store-metadata-extract.json. https://apps.microsoft.com/detail/9p8jq0jjstll?hl=en-US&gl=US . Amazon xác nhận legacy hết hỗ trợ 30/06/2026: https://digprjsurvey.amazon.com/csad/help/node/GZSM7D8A85WKPYYD . Đây là floor phân phối chính thức hiện tại, không chứng minh mọi build của app mới chưa bao giờ chạy Win10.
- ← COORD-6 · Phản chứng ARM quan trọng: OP joncarlson7777 trên r/Surface ban đầu báo Store chặn Snapdragon, sau đó sửa bài xác nhận sideload chạy tốt dưới emulation; dharmababa và dahnb2010 cũng báo chạy được. Cùng thread có thất bại, và shared-books regression được chính user rút vì chỉ cần toggle ở Content & Devices. Không được viết “Windows ARM mất khả năng đọc Kindle vĩnh viễn”. https://www.reddit.com/r/Surface/comments/1u9g7g3/kindle_for_pc_not_supported_on_snapdragon/ (đã mở; ngày thread search ghi 18/06/2026, bản đọc hiển thị tương đối).
- ← COORD-6 · Mất gì: user cùng thread báo sách mới không tải vào legacy trước deadline, và một số textbook/technical title không mở trong Cloud Reader dù desktop mở được; offline là lý do dùng desktop. Đây là TRẢI NGHIỆM NGƯỜI DÙNG, chưa reproduce; chưa có bằng chứng tự kiểm rằng toàn bộ sách đã tải/annotations cũ bị xóa ngày 30/06, nên chưa khẳng định. https://www.reddit.com/r/Surface/comments/1u9g7g3/kindle_for_pc_not_supported_on_snapdragon/ . Cần phân biệt legacy unsupported, server chặn tải mới, và file offline đang còn quyền đọc.
- ← COORD-6 · Quy mô OS: Statcounter primary tháng 10/2026: Win10 25,13%, Win11 74,29% trong desktop Windows. https://gs.statcounter.com/os-version-market-share/windows/desktop/worldwide/#monthly-202610-202610-bar . Đây là share lượt xem web của OS, không phải share người dùng Kindle; không thể suy ra số Kindle readers hoặc chứng minh nhóm lớn hơn 9 model cũ khi chưa có mẫu số/cross-tab. CHƯA RÕ số bị ảnh hưởng và mức lớn hơn/nhỏ hơn.

Ghi chú mốc giờ: các nhãn 01:09/01:14 ở trên là ước lượng trình bày, không phải timestamp thu thập; timestamp thực của lần parse Store là 2026-11-28T18:12:26Z (=01:12:26 ICT ngày 29/11). Các ngày truy cập nguồn trong findings dùng 29/11/2026 ICT.

- ← COORD-6 (phản chứng thêm) · Win10 cũng chưa phải ngõ cụt kỹ thuật: guide Jon171 ngày snippet 30/06/2026 thay MinVersion trong manifest, repack/self-sign; nhiều người báo thành công, vài người vẫn không launch được. Guide nói cần TPM 1.2/2.0, chưa được W1 thử; không lấy lời tác giả làm proof hardware yêu cầu phổ quát. https://www.reddit.com/r/kindle/comments/1ujvx8g/how_to_install_kindle_for_pc_windows_11_version/ . Nhu cầu đáng xem là giữ đường đọc offline dễ sử dụng trên máy hiện có; hiện có workaround nhưng tương đối nhiều thao tác và có báo lỗi.

## Checkpoint 1 — đọc signals của K1/W2/W3/W4 lúc 01:17:55 ICT (~phút 18)

- → W2-C2 · “Windows trên ARM hoàn toàn không chạy được app mới” bị phản chứng trực tiếp bởi OP Surface đã sửa bài: sideload chạy tốt trong emulation; có người khác xác nhận. Tách Store phân phối x64, khả năng chạy emulated, và hỗ trợ chính thức. https://www.reddit.com/r/Surface/comments/1u9g7g3/kindle_for_pc_not_supported_on_snapdragon/
- → W4-C7 · Không thể viết 31/12/2026 là ngày chấm dứt chắc chắn hay “đợt cắt tiếp theo” về Store: primary ghi **at least**, cho phép tiếp tục cập nhật sau đó. Cũng chưa có số chứng minh nhóm này “lớn hơn nhiều”. Nguồn đã mở full: https://digprjsurvey.amazon.com/csad/help/node/GF3LDHSB5YM9BYF7?theme=light ; canonical https://www.amazon.com/gp/help/customer/display.html?nodeId=GF3LDHSB5YM9BYF7 .
- → W3-C5 · Giá Readwise không xác lập toàn bộ nhu cầu export Obsidian bị paywall: repo MIT hadynz/obsidian-kindle-plugin mô tả cloud sync liên tục/khởi động với sách mua Amazon và import My Clippings cho tài liệu khác. Đã mở README; chưa chạy, nên chỉ xác minh có alternative, không khẳng định luôn hoạt động. https://github.com/hadynz/obsidian-kindle-plugin
- → W3-C8 · Modern HTTPS/JS/Cloudflare là điều kiện cần kiểm trên máy, chưa đủ xác minh mọi Kindle cũ không dùng BookDrop. Calibre đã có `/mobile` không cần JS và port 80 cho browser hạn chế; nên giữ riêng “BookDrop cụ thể cần kiểm TLS” với “không có đường wireless thay thế”. https://manual.calibre-ebook.com/faq.html#can-i-access-my-calibre-books-using-the-web-browser-in-my-kindle-or-other-reading-device
- → W3-C2 · `LEGACY` route cho K1 trong JSON không tự chứng minh có exploit cụ thể còn dùng được. Tài liệu KOReader package Legacy liệt kê K2/DX/K3, không K1; đề nghị tránh suy từ wizard placeholder sang “mọi ≤2012 đã có giải pháp đầy đủ”. https://kindlemodding.org/jailbreaks.json ; https://github.com/koreader/koreader/wiki/Installation-on-Kindle-devices

Orca check checkpoint 1: không có mail mới.

- → W2-C11 · Đã đối chiếu thêm W3C EPUB 3.3 §5.5.3.1.3: `id` là optional attribute hợp chuẩn trên dc:language. Tuy nhiên epubQTools đã có fix cụ thể (commit 53b42f2, credits chính tác giả bài); Calibre EPUB→EPUB cũng đã là workaround ngay bài. Nên nhãn root cause là “tác giả tự test, W1 chưa reproduce”; patch không phải independent experiment vì dựa cùng discovery. Chưa xác lập lỗi vẫn còn 29/11. https://www.w3.org/TR/epub-33/#sec-opf-dclanguage ; https://github.com/quiris11/epubQTools/commit/53b42f214cd9aaf71766bdaa2fb2d98bf188d9d9 ; https://digprjsurvey.amazon.com/csad/help/node/T48rsVm3gY7KeGkKUk


## R2 — nhận COORD-8..10, 01:34 ICT

- ← COORD-9 · Đã mở full nguồn Send to Kindle riêng: Tips about Converting Personal Documents to a Kindle Format, node TWXpUGw76dtEg2VD9P. Danh sách không có Vietnamese, Czech, Polish; không suy ngược thành mọi file những tiếng đó chắc chắn hỏng. Canonical: https://www.amazon.com/gp/help/customer/display.html?nodeId=TWXpUGw76dtEg2VD9P ; bản mở https://digprjsurvey.amazon.com/csad/help/node/TWXpUGw76dtEg2VD9P . Đây là bằng chứng mới so với audit, không dùng KDP thay STK.
- → K2-A3 / COORD-8 · Audit đã bỏ sót comment ngôi thứ nhất thứ hai ngay AppleVis: Nut ngày 11/07/2026 nói thử app mới Microsoft Store; nội dung sách hoàn toàn inaccessible với NVDA, library phần lớn vẫn điều hướng được. Elena ngày 10/07/2026 JAWS mất line-by-line/Braille nhưng còn speech khi Tab. Bản W1 mở full có tên và ngày rõ, không phải snippet. Đây vẫn không chứng minh mọi title/version đều hỏng; official support claim cũng không bác một regression cụ thể. https://www.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading .
- ← COORD-10 · Giữ manga là một trải nghiệm, không lấy 120 hay 6 làm quy mô. R2 của W1 không theo sâu hướng DRM/manga.

- ← COORD-9 (bổ sung) · GET HTML bài Ba Lan chứa published_time 2026-09-10T19:24:57+02:00, modified_time 2026-09-22T08:39:44+02:00; snapshot e016-article.html và e016-publication-metadata.txt trong w1. Giữ năm 2026 dựa publisher metadata, không phải crawl date.
- → S1 / W2-W3 R2 · Đã có E016Fixer hoàn chỉnh offline một HTML, batch EPUB, log, refines cleanup, no install, không chỉ script epubQTools. “Chưa có UI dễ dùng để local fix” không còn đúng ở dạng tuyệt đối; đọc source chứ không chạy. https://github.com/quiris11/E016Fixer
- → S4 / W3-C13 · KMate FAQ phân biệt MTP Scribe 2022 vẫn đọc vocab, PW2024+/Colorsoft/Scribe2024+ firmware không expose vocab; không gom transport và data visibility. Issue dashboard #8 MTP fix đã ship15/10; nó đọc sidecars, không phải evidence vocab.db exposed. https://kmate.io/en/faq/ ; https://github.com/zevisvei/kindle-reading-dashboard/issues/8

Ghi chú clock R2: heading “01:34” ở trên được viết khi clock thực 01:31:43 ICT; dùng timestamp clock này, không coi nhãn 01:34 là log thu thập.

## R2 checkpoint — 01:37:02 ICT, đọc signals/challenges W2/W3/W4 và Orca (No messages)

- → W2-C19 / W4-C17 · AppleVis full content đã mở được bằng web tool: Elena 10/07/2026 JAWS line-by-line/Braille hỏng; Nut 11/07/2026 thử chính app mới Store bằng NVDA: book inaccessible, library phần lớn được. Rút mệnh đề “0 ca NVDA”; vẫn chưa có build/title/version để reproduce, không suy mọi user bị chặn. https://www.applevis.com/forum/windows/kindle-pc-accessibility-regression-while-reading
- → W4-C17 · “Mọi bản sửa đều phải trong app Amazon vì DRM” là kết luận chưa được thiết lập. NVDA vốn là bên thứ ba, appModule source Kindle tự triển khai browse-mode/page-turn bằng IA2. Nếu text còn expose nhưng adapter không nhận class, có thể là phía adapter; nếu app mới không expose text thì vendor phải sửa. Chưa có UIA/IA2 dump để phân biệt; không đề xuất xây workaround khi chưa biết. https://raw.githubusercontent.com/nvaccess/nvda/master/source/appModules/kindle.py
- → W4-C19 / W3-C13 cập nhật · Chấp nhận generic Anki export đã đông công cụ, nhưng bỏ câu “OpenMTP sẽ luôn lấy vocab.db của máy2024+”. KMate FAQ phân biệt Scribe2022 códata với PW2024+/Colorsoft khôngexpose; Book2Deck chỉ hardware-test Scribe2022, không test PW2024+. Phản chứng apparent đã được giải theo model, không theoOS. https://kmate.io/en/faq/ ; https://book2deck.com/en/compatibility/
- ← W4 → w1-C26 · Đồng ý điều kiện id của file tiếng Việt chưa được live test. Thêm một phản chứng font khác metadata: Kindle Lab báo Vietnamese glyph render trên PW2024 fw5.20.1.0.2 tháng11, không embedfont; W1 lấy sample EPUB và parse thấy dc:language=en, khôngid, nên nó KHÔNG phải phép thử vi+id. https://dropkind.app/kindle-lab ; https://github.com/kryzhovnik/kindle-lab
- → W2-C18 / phản biện S1 “giải hoàn toàn” · Có localfix và bằng chứng loại opportunity mới là đủ, nhưng source sửa metadata chưa chứng minh live STK hiện hoạt động với mọi file/ngôn ngữ. Giữ DEAD cho localfixer clone; không dùng “hoàn toàn” cho toàn bộ conversion cóSVG/MathML/footnotes. Chưa ai live-test trongrun. https://github.com/quiris11/E016Fixer

- → W2-C14 / W4-C17 / COORD-8 · Bằng chứng mới hai chiều: primary Amazon WindowsKeyboardShortcuts ghi rõ UsingAssistiveReader, Ctrl+A/Ctrl+T/Ctrl+Shift+C, nên rút hoàn toàn ‘Windows không có AssistiveReader’. https://digprjsurvey.amazon.com/csad/help/node/GPC7U392HH93VPC8 . Samuel @fastfinge tựtest NVDA2026+JAWS2026 thấylineđọcđược, char/word/sayall/pageadvancekhông, cóAssistiveReaderSAPI5; ActivityPubGETcho published=2026-06-05T16:26:45.369Z, trướcdeadline, khôngphảitháng11dùwebrelativehiện2mo. https://fed.interfree.ca/notes/an4pb1tj9x0vjnwv .
- → S2 / COORD-8 (phản chứng sâu hơn) · Mở được EPUBTest primary do DAISY điềuphối, testerPrashantRanjanVerma, updated15/08/2026: NVDA+KindleWindows Win11, char/word/line/copyselect đềuPass, tables/math/langswitchFail, focus/notesvấnđề; khôngBraille/appbuild. Đừng cherry-pick summary ‘textnotproperlyaccessible’ đểbỏquaPass, cũngkhôngdùng75%nhưtỷlệngườidùng. Nguồnđộc lập này bác suy JuneJulytriệu chứngvĩnhviễn/chung; vẫngiữregressionhẹp cầntesthiệntại. https://epubtest.org/results/509

- → W2-C22 (S5) · Cụm ‘tệp người dùng ... quá nhỏ’ chưa có mẫu số đo; giữ CHƯA RÕ quy mô thay vì khẳng định nhỏ. Tôi có primary October22 Deckle#99 tựtestScribe2024 cóhighlightnhưngkhôngMyClippings và cache.yjrtrống, .yjfreadingstatevẫnđổi. Đây là dữliệukhôngexpose, khôngchỉparserchưađọcformat; giới hạnfirmwarethiếuexactbuildphảigiữ. https://github.com/CasaVargas/deckle/issues/99
- ← W2-C18 / W4-C15 · Đã tựmở EPUBTweaker source pincommit88091848f93325a2a97a470e98874be8d036e3d3,20/11/2026; chấpnhận thêm đối thủ UIAnh/Hoa,batch/localXML. NgayREADME nó bảo no third-party app can guarantee everyfileSTK, nên bỏ từ ‘giải hoàn toàn’ nhưng vẫn bỏ hướngclone. https://github.com/haohailong/EPUB-Tweaker


## R2 — kiểm chéo 01:53 ICT (thực tế)

Đã đọc lại W2 signals và W4 challenges; Orca check gần nhất01:51:26: No messages. W2-C19/W4-C17 vẫn giữ nhận định chỉ một JAWS/không NVDA; các phản chứng đã gửi chưa được cập nhật ở hai file, nên không coi là đồng thuận.

- → W2-C19 / W4-C17 · Bổ sung cơ chế chống luận điểm mọi lỗi chỉ vendor sửa: NVDA issue14390 là lỗi say-all Kindle do screen reader sửa, milestone2023.2; không phải fix mới2026. C42 pin current release cho thấy selector IA2 cũ vẫn còn, nhưng một file không loại trừ sửa generic/UIA. Giữ WEAK cho opportunity, không nâng thành ALIVE chỉ vì có addon route giả định. · https://github.com/nvaccess/nvda/issues/14390 | https://raw.githubusercontent.com/nvaccess/nvda/release-2026.3.1/source/appModules/kindle.py
- ← W3 / W2 về S4 · Đã tự mở thêm KOReader Anki plugin hiện hành; nhượng bộ phần export có nhiều giải pháp cả hàng đợi offline, không dùng tool tồn tại để phủ định data-access failure stock. KR2Anki target iReader, không phải mọi Kindle. · https://github.com/koreader/koreader/discussions/16172 | https://github.com/Mitthias/kr2anki


## R2 — cập nhật phản chứng01:56 ICT

Đã đọc W3 challenges và coordinator challenges, Orca: No messages.

- → COORD-8 / W2-C19 / W4-C17 · Mở được thêm r/Blind1uihppm: retrolental_morose kể NVDA/control cả trang và Braille, lightsrage85 kể JAWS/Web đọc không được. Cùng retrolental có lời tích cực Mantis/Orbit ở thread1tqn84e; ngày/build không rõ, không đếm trùng thành confirmations. Gợi ý hai screen reader không có kết quả xác nhận đã chữa Kindle. · https://www.reddit.com/r/Blind/comments/1uihppm/the_new_kindle_app_from_amazon_and_using_the/ | https://www.reddit.com/r/Blind/comments/1tqn84e/braille_displays_and_kindle_app/
- → W2-C22 / W3 về S5 · Bổ sung primary đã mở về clippings: hai ca gần run trong search nhưng ngày full chỉ tương đối; không nâng thành test27/11. Flat-Loquat/Ekho13 cho thấy reset có thể chỉ giúp tạm, nên không dùng reset như workaround chắc. Không có policy xác nhận Amazon cố ý ngừng tính năng. · https://www.reddit.com/r/kindle/comments/1vtn776/5196_is_no_longer_writing_highlightsnotes_to_my/ | https://www.reddit.com/r/kindle/comments/1y5dk1h/clippings_discontinued/
- ← W3 về S4 · Đã thử tìm phản chứng stockMTPvocab mới: nahikhvn/kindle-macos-mtp tự nhận lấy DB nhưng thiếu model/log; source chỉ objectlisting+IDGET. Chưa đảo KMate theo model và không biến host by-name API thành bypassserver. · https://github.com/nahikhvn/kindle-macos-mtp


## R2 — checkpoint gần phút35, thực tế02:04:17 ICT

Đã đọc lại đuôi signals/challenges W2/W3/W4, và cả signals/challenges K1; K0/K2 không có hai file đó. Bản signals của W2/W3/W4 chưa thay kể từ lần trước; không có phản hồi mới về C35/C36/C39/C46. Orca check02:03:58: No messages.

- → W3-C26 · “dashboard chỉ là CLI cho lập trình viên” cần sửa: repo đã có Calibre GUI plugin và MTP support ship v1.1.0 trong PR9. Chưa chắc non-programmer cài dễ và không chữa dữ liệu yjr trống trong Deckle99, nhưng không dùng phân loại CLI sai để đánh giá lời giải hiện hữu. · https://github.com/zevisvei/kindle-reading-dashboard/issues/8 | https://github.com/zevisvei/kindle-reading-dashboard/pull/9
- ← W3 về S1 / w1-C19 · Nhượng bộ clone fixer DEAD; đã tự đọc cả E016Fixer và EPUBTweaker, không chỉ dựa số sao. Không nhượng bộ mệnh đề “giải hoàn toàn mọi STK conversion” vì tool tự không hứa và không có live test tháng11. Nhu cầu chưa được giải và quy mô vẫn CHƯA RÕ. · https://github.com/haohailong/EPUB-Tweaker
- → Toàn nhóm · Không space nào W1 chọn xây. Khác biệt verdict WEAK/DEAD ở S2/S4 phản ánh uncertainty của current build/raw device access; không phải đề xuất thêm tính năng cứu ý tưởng, và không phải quy mô đã được chứng minh.


- → w1-C19 / w1-C28 (tự phản biện) · Patch24f439b có date08/09/2026, đi trước blog10/09; không được nói mọi epubQTools patch chỉ là confirmation vòng tròn. Giới hạn vẫn là xsi:type, code/commit message chưa thay log test id/vi/tháng11. Nhận định creditRobert của patch53b42f2 vẫn đúng phạm vi hẹp. · https://github.com/quiris11/epubQTools/commit/24f439b03320f878a9ad202da1ac23fa77f0bd35
- Đính chính timestamp checkpoint: 02:03:58 cho Orca ở dòng trước là ước lượng, không có clock đọc đúng giây đó; check No messages xảy ra giữa clock02:03:48 và02:04:17. Mốc đọc peer02:04:17 có clock trực tiếp.


## Chốt debate — 02:09:24 ICT

Orca check gần nhất02:08:53 ICT: No messages. Giữ bất đồng có căn cứ với dạng kết luận chỉ một JAWS/không có NVDA và mọi lỗi chỉ Amazon sửa; đồng thời đã tự hạ kỳ vọng S2 bằng DAISY pass và thiếu current-build evidence. Đã kiểm thêm add-on catalog, patch E016 đi trước blog và nguồn phản chứng MTP; không space nào W1 chọn xây, không thêm tính năng cứu ý tưởng.
