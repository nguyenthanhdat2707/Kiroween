# Kindle Room — nghiên cứu sâu Kindle (run 29/11/2026)

Điểm đọc chính duy nhất của run này. Coordinator (Claude Code) cập nhật trong lúc các agent làm việc. Bằng chứng chi tiết nằm trong thư mục riêng của từng agent (`w1/` … `k1/`), có liên kết ở từng mục.

**Cách đọc:** đọc phần **Kết quả** ngay dưới đây (khoảng 5 phút). "Trạng thái" và "Diễn biến" ghi lại quá trình chạy theo thời gian. "Hồ sơ" ở cuối để tra bằng chứng và phản biện chi tiết.

## Kết quả

### Tóm tắt 1 phút

- **Kết luận: Kindle không phải một cơ hội đáng theo đuổi cho Kiroween.** Năm agent nghiên cứu độc lập (Codex, hai Gemini, Claude Opus, Kiro/Grok) đi từ năm góc khác nhau và cùng đi đến kết luận này. Không ai bị ép đồng thuận; xem phần "Bất đồng" bên dưới.
- Lý do gói trong một câu của W2: **lỗi nào bên thứ ba sửa được hợp pháp thì cộng đồng đã viết công cụ miễn phí trong vài tuần; lỗi nào nằm ở DRM, firmware hay máy chủ Amazon thì bên thứ ba không sửa được.** Ví dụ rõ nhất: lỗi E016 xuất hiện 10/09/2026, đến 30/09 và 01/10 đã có hai công cụ sửa (E016Fixer, EPUB Tweaker).
- Không gian "ít tệ nhất" nếu buộc phải chọn: **S5, dữ liệu đọc của người đọc** (highlight, ghi chú, collection xuyên Kindle cũ, Kobo, KOReader). Vẫn chỉ ở mức WEAK vì đông đối thủ (Readwise, KMate, Lexpad, BookFusion).
- Kiro đóng góp thật trong vòng này: kiểm toán độc lập bằng hai model khác họ đã **bác một hướng (S2)** mà một agent khác đang đánh giá cao; và là worker duy nhất có giới hạn quyền được công cụ thực thi. Kiro cũng có hạn chế, được ghi bên dưới.

### Phát hiện nghiên cứu

**Bức tranh thực tế (đã xác minh, trừ khi ghi khác):**

| Sự kiện | Ngày | Ai bị ảnh hưởng | Đường thay thế |
|---|---|---|---|
| 9 e-reader ≤2012 mất Store, đăng ký **và Send to Kindle**; USB personal documents vẫn chạy | 20/05/2026 | Chủ Kindle 1, 2, DX, DX Graphite, Keyboard, 4, Touch, 5, Paperwhite 1 | KOReader, Calibre, đọc sách đã tải; đừng reset (nhưng reset không biến máy thành gạch: có người reset PW1 vẫn chép AZW3 đọc được) |
| Kindle for PC bản cũ hết hỗ trợ; app mới chỉ chạy Windows 11 x64 | 30/06/2026 | Người dùng Windows 10, Windows on ARM; người có sách định dạng cũ (một người kể mất 120+ manga) | Kindle for Web, app điện thoại, workaround repack/giả lập (cho người rành kỹ thuật) |
| Tải EPUB/PDF chính thức cho sách KDP mà tác giả xác nhận không DRM | từ 20/01/2026 | Người mua sách indie | Đây là lối thoát hợp pháp duy nhất, hẹp; sách cũ cần tác giả bấm xác nhận từng tựa |
| Kindle 10 và Paperwhite 10 có cập nhật bảo mật **ít nhất** đến 31/12/2026; Amazon bỏ chữ "guaranteed" | mốc 31/12/2026 | Chủ máy 2018–2019 | Đây là sàn bảo mật, **không phải** ngày cắt Store; ngày cắt Store chưa được công bố |
| Libby gửi sách thư viện sang Kindle chỉ ở Mỹ | trang cập nhật 03/09/2026 | Người đọc thư viện ngoài Mỹ | Kobo/Boox |
| Tiếng Việt, Séc, Ba Lan **không** có trong danh sách ngôn ngữ chuyển đổi tài liệu cá nhân của Send to Kindle | trang Amazon, không ghi ngày | Người đọc EPUB tiếng Việt qua Send to Kindle | Calibre, E016Fixer, EPUB Tweaker |

**Quy mô:** không có con số nào truy được. "3% người dùng hoạt động" (Amazon nói với Engadget) và "2 triệu thiết bị" (Restart Project quy đổi từ 3%) là cùng một chuỗi nguồn. Proxy tốt nhất là lượt tải KOReader cho gói Kindle đời cũ: 17k → 31k → 45,6k mỗi bản phát hành (K2 kiểm độc lập ra cùng số). Đó là lượt tải, không phải số người.

**Phát hiện mà run 27/11 không thấy:**
1. Đợt cắt 20/05 gồm cả Send to Kindle, và đúng 9 e-reader (con số 13 gộp máy Fire).
2. "DRM chặn hết" là quá thô: có EPUB DRM-free chính thức từ 20/01/2026, và công cụ gỡ DRM vẫn được cập nhật đến 11/2026 (nhưng rủi ro pháp lý, không dùng cho bài dự thi).
3. Đợt cắt Kindle for PC 30/06/2026 là một sự kiện riêng, chạm cả người dùng đang có máy còn hỗ trợ.
4. Kobo, nơi nhiều người muốn chuyển sang, cũng làm mất hiển thị dữ liệu đọc (bản beta 6.0, 09/2026) và đưa Send to Kobo vào gói trả phí (11/2026).
5. Amazon hỗ trợ máy lâu hơn B&N (14–18 năm so với ~11 năm cho Nook).
6. Firmware Kindle 2024 trở đi chặn đọc `vocab.db` (theo FAQ của KMate); MTP chỉ là lớp truyền tải.

### Opportunity spaces

| ID | Không gian | Kết quả R2 (W1 / W2 / W3 / W4) | Lý do quyết định | Phép thử rẻ nhất có thể làm đổi kết quả |
|---|---|---|---|---|
| S1 | EPUB ngôn ngữ ngoài danh sách bị Send to Kindle làm hỏng (E016) | WEAK / DEAD / DEAD / DEAD | E016Fixer (30/09), EPUB Tweaker (01/10, cập nhật 20/11), Calibre, epubQTools đã sửa đúng cơ chế; tác giả bài gốc nói lỗi "không có vẻ phổ biến" | ≥5 báo cáo E016 mới sau 01/10/2026 mà các công cụ trên không sửa được |
| S2 | Người khiếm thị dùng Kindle trên Windows sau 30/06/2026 | WEAK / DEAD / DEAD / DEAD (cơ hội) | Amazon nói app mới hỗ trợ NVDA, JAWS, Narrator. Có **hai** lời kể ngôi thứ nhất trên AppleVis (JAWS 10/07, NVDA 11/07/2026) nên lỗi có thể là thật, nhưng chỉ Amazon sửa được | Một người dùng NVDA đọc liên tục 2 trang trên app hiện tại. Nếu hỏng: làm báo lỗi/advocacy, không phải sản phẩm |
| S3 | Đợt cắt tiếp theo (Kindle 2013–2019) | — / DEAD / DEAD / DEAD | 31/12/2026 là sàn bảo mật; thread forum duy nhất có 0 trả lời; chỉ Amazon biết ngày cắt Store | Amazon công bố ngày cắt Store cho nhóm 2013–2019 |
| S4 | Vocabulary Builder → Anki cho người học ngoại ngữ | WEAK / DEAD / … / DEAD | Máy ≤2023: ≥6 công cụ (Wordwise, Lexpad, FluentCards, KMate…). Máy 2024+: firmware chặn, bên thứ ba bất lực | Đọc được `vocab.db` hợp pháp trên máy 2024+ |
| S5 | Dữ liệu đọc (highlight, ghi chú, collection) | — / WEAK / WEAK / WEAK | Đau thật nhưng rải rác; Readwise ($96–120/năm), KMate, Lexpad, BookFusion, KOReader. Khoảng trống hẹp: firmware 5.19.6–5.20.2 ngừng ghi `My Clippings.txt` cho sách sideload (W2, chưa kiểm chéo) | Lấy 3 file thật (`My Clippings.txt`, `KoboReader.sqlite`, sidecar KOReader), thử với KMate, Lexpad, Calibre; nếu cùng hỏng ở một ca tái hiện được thì S5 sống ở mức hẹp |

Độ hợp Kiroween (W4, tách khỏi giá trị thực): không gian hợp nhất (S5, rồi S4: demo được không cần tài khoản, có lõi logic để viết spec và property test) lại chính là không gian **đông đối thủ nhất**. Không gian ít đối thủ nhất (S2) thì không xây được. W4 đọc đây là dấu hiệu "Kindle" không tạo lợi thế đổi mới cho bài dự thi.

### Bất đồng còn giữ

- **W1 vs W2/W4 về S1, S4:** W1 giữ WEAK (chưa ai kiểm lỗi còn xảy ra tháng 11, chưa biết người nào chưa được công cụ hiện có giải); W2, W4 gọi DEAD. Cơ sở khác nhau: W1 không chấp nhận "đã có công cụ" thay cho "đã giải xong cho người dùng"; W2, W4 cho rằng khoảng trống còn lại là phân phối/SEO, không phải phần mềm mới.
- **W1 vs K2 về S2:** K2 (Kiro) báo "không có lời kể NVDA nào"; W1 tìm được lời kể NVDA thứ hai trong cùng thread AppleVis mà K2 bỏ sót. Kết luận chung vẫn là "không phải cơ hội sản phẩm", nhưng S2 không bị bác hoàn toàn như K2 viết.
- **W3:** đề xuất thêm "preflight an toàn cho máy ≤2012" (gom kiến thức rải rác thành một luồng kiểm tra trước) như không gian Resurrection đúng nghĩa; chính W3 tự đánh giá là mỏng và nhóm người dùng đang thu hẹp.

### Đánh giá Kiro

**Kiro đã làm gì (bằng chứng trong thư mục `k0/`, `k1/`, `k2/`, `coordinator/`):**

| Vai | Cấu hình | Kết quả kiểm chứng được | Hạn chế quan sát được |
|---|---|---|---|
| K0 — Kiro tự nghiên cứu Kiro | Custom agent, Claude Sonnet 5.5, headless V3, chỉ ghi trong `k0/` | Bản đồ năng lực Kiro + kế hoạch build/nộp bài ([kiro-strategy](k0/kiro-strategy.md)); phát hiện giải Best Demo chưa có trong ghi chú cũ | Bị Devpost chặn (HTTP 403); không đọc được file ngoài tên đoán; phần lớn trang docs chỉ đọc 8.192 ký tự đầu |
| K1 — nghiên cứu dịch vụ quanh Kindle | Custom agent, **Grok 4.7** (họ model không có ở các worker khác) | Phát hiện EPUB DRM-free của KDP, đổi tên Kindle+, giới hạn KDP 2 tựa/tuần ([findings](k1/findings.md)) | Xong sau ~10 phút, trước khi đọc được W2, W3; một lỗi ngày (2026 thay vì 2025); lúc đầu gán nhãn "đã xác minh" cho snippet tìm kiếm (coordinator bác ở COORD-1) |
| K2 — kiểm toán độc lập | Agent cha Sonnet 5.5 + 2 **sub-agent song song** trên GPT-5.6 Terra và Claude Haiku 5.5, không biết kết quả của nhau | Kiểm 9 claim trong ~6 phút, **bác dạng tuyệt đối của S2** bằng trang trợ năng Amazon, xác nhận tiếng Việt không có trong danh sách KDP, tìm bằng chứng Wayback 2023 cho việc Amazon bỏ chữ "guaranteed" ([audit](k2/audit.md)) | Bỏ sót lời kể NVDA thứ hai (W1 bắt được); hai verifier dùng cùng loại công cụ fetch nên "độc lập" ở mức model, chưa ở mức công cụ |

**An toàn có cưỡng chế (đã thử, không chỉ đọc docs):**
- Ba agent Kiro chỉ có `read`, `write`, `web`; không có shell; quyền ghi giới hạn trong thư mục riêng bằng `permissions` trong agent config.
- Thử nghiệm của coordinator (`coordinator/execution-log.md`): với `--trust-all-tools`, luật deny **không** chặn được ghi ra ngoài và đọc `~/.config`; không dùng cờ trust thì headless từ chối mọi thao tác chưa được allow. Vì vậy các agent chạy không cờ trust. Đây là một phát hiện về Kiro đáng ghi vào bài viết dự thi (khác với tài liệu nói deny luôn thắng; nguyên nhân chưa rõ, có thể do cú pháp luật).

**Chi phí:** 38,31 / 4.000 credits sau K0, K1, K2 và các phép thử (K2 chiếm ~15).

**Đáng tiếp tục ở giai đoạn sau:**
1. Giữ mẫu **agent kiểm toán với sub-agent khác họ model** làm bước bắt buộc trước mỗi quyết định lớn; bổ sung một verifier dùng công cụ fetch khác để độc lập thật sự.
2. Khi build: specs (requirements → Analyze Requirements → design → tasks) commit trước mã; steering về kỷ luật bằng chứng; hook PreToolUse chặn ghi ngoài repo và hook ghi log tool; property test cho lõi logic nếu có. Đây là các mục K0 xếp vào "giá trị thật"; Powers tự tạo, Crew bot, nhiều MCP không liên quan bị K0 xếp vào "trang trí".
3. Ghi lại thật thà hạn chế của Kiro (deny + trust-all-tools, Devpost 403, K2 bỏ sót) trong bài viết: tiêu chí Technological Implementation hỏi nguyên văn "Was there experimentation?".

### Kết luận và đề xuất

**Đề xuất: dừng hướng Kindle.** Bằng chứng không ủng hộ việc dành 5 ngày còn lại cho nó.

Bằng chứng sẽ làm đổi kết luận:
- Một ca hỏng chung, tái hiện được, ở dữ liệu đọc mà KMate, Lexpad và Calibre đều không xử lý (S5).
- ≥5 báo cáo E016 mới mà các công cụ hiện có không sửa được (S1).
- Amazon công bố ngày cắt Store cho Kindle 2013–2019 trước hạn nộp (S3).

Về sở thích đọc sách của bạn: đó là lợi thế khi làm sản phẩm (hiểu người dùng, demo có hồn), nhưng vòng này không tìm được vấn đề nào để lợi thế đó phát huy. Nếu bạn vẫn muốn ở lại lĩnh vực đọc sách, S5 là điểm xuất phát duy nhất còn đáng kiểm, và cần phép thử với 3 file thật trước khi viết dòng mã nào.

Các hướng còn lại từ run trước (O1-B sửa link forum chết, O2 thiết bị bị bỏ rơi) vẫn nằm ở `runs/2026-11-27-opportunity-room/opportunity-room.md`.

---

## Trạng thái

**R1 (01:00–01:25) gần xong; R2 bắt đầu 01:25.** Các agent tự kết thúc R1 sau 10–20 phút thay vì 50 phút, nên R2 yêu cầu dùng hết thời gian để tự bác bỏ lựa chọn của mình.

| Agent | Model / đường chạy | R1 | R2 |
|---|---|---|---|
| W1 | Codex GPT-6.1-Sol high | Xong ([findings](w1/findings.md), [mechanism-checks](w1/mechanism-checks.md)) | Xong ([r2](w1/r2.md)) |
| W2 | agy Pro, Gemini 4 Hydrogen High | Xong ([findings](w2/findings.md)) | Xong ([r2](w2/r2.md)) |
| W3 | agy API key, Gemini 4 Neon High | Xong ([findings](w3/findings.md)) | Xong ([r2](w3/r2.md)) |
| W4 | Claude Opus 5.5 high | Xong ([findings](w4/findings.md)) | Xong ([r2](w4/r2.md)) |
| K1 | **Kiro**, Grok 4.7 | Xong ([findings](k1/findings.md)) | — |
| K0 | **Kiro**, Claude Sonnet 5.5 | Xong ([kiro-strategy](k0/kiro-strategy.md)) | — |
| K2 | **Kiro** auditor, Sonnet 5.5 + 2 sub-agent (GPT-5.6 Terra, Claude Haiku 5.5) | — | **Xong** sau ~6 phút ([audit](k2/audit.md)) |

Kiro đã dùng ~23/4000 credits sau R1.

### 5 không gian vấn đề đang kiểm ở R2

| ID | Không gian | Vì sao còn sống sau R1 | Vì sao có thể chết |
|---|---|---|---|
| S1 | EPUB tiếng không nằm trong danh sách của Amazon (Ba Lan, Séc… có thể cả tiếng Việt?) bị Send to Kindle biến thành trang cố định, không chỉnh cỡ chữ (lỗi E016, 09/2026) | Hợp pháp, không đụng DRM, cơ chế cụ thể, người đi đúng luồng chính thống cũng gặp | Amazon có thể vá phía server; Calibre và `epubQTools` có thể đã sửa được; quy mô chưa rõ |
| S2 | ~~Người khiếm thị dùng JAWS/NVDA mất đường đọc Kindle trên Windows sau 30/06/2026~~ **(bị K2 bác ở dạng tuyệt đối, 01:32)** | Kindle for PC cũ hỗ trợ NVDA chính thức; app mới không có Assistive Reader (đã xác minh) | Triệu chứng lỗi chỉ thấy qua tóm tắt tìm kiếm (nguồn gốc bị chặn); DRM chặn mọi lớp đọc bên thứ ba |
| S3 | Đợt cắt tiếp theo: Kindle/Paperwhite đời 10 hết hỗ trợ 31/12/2026; máy 2013–2019 đã quá mốc bảo mật | Nhóm lớn hơn nhiều so với ≤2012; người dùng không lập kế hoạch được | Chưa có bằng chứng người dùng tìm thông tin này; dễ chỉ là trang tra cứu |
| S4 | Người học ngoại ngữ: Vocabulary Builder/tra từ/highlight → Anki, bị MTP chặn trên máy 2024–2026 | Hợp với người đọc sách ngoại văn (gồm người Việt); script cũ bỏ hoang | Có thể đã có công cụ mới; quy mô chưa rõ |
| S5 | Dữ liệu đọc (highlight, ghi chú, collection) bị mất hoặc kẹt | Đau thật (Kobo 2026, Whispersync) | Readwise, BookFusion, KMate, KOReader đã phủ phần lớn |

## Diễn biến mới nhất

_(cập nhật theo thời gian, mới nhất ở trên)_

- **01:55** — **W1 xong, run kết thúc.** W1 giữ S1, S2, S4 ở WEAK (bản sao công cụ E016 hay Anki: DEAD) và không chọn space nào để xây. W1 tìm thêm phản chứng cho chính mình ở S2: bài kiểm EPUBTest tháng 8 cho thấy đọc ký tự, từ, copy vẫn đạt, trái với các lời kể tháng 6–7. Nếu có thêm một phép kiểm ngoài run, W1 ưu tiên kiểm lại đọc kỹ thuật và chữ nổi trên bản app hiện hành, như một việc kiểm chứng, không phải sản phẩm. Ghi nhận an toàn: một trang MobileRead công khai chứa khóa riêng của người đăng; W1 không chép, không dùng, dừng đọc (coordinator kiểm: không có khóa nào trong thư mục run).
- **01:45** — W2, W3 gửi worker_done. W3: S1–S4 DEAD, S5 WEAK, kết luận NONE; thêm Thorium Reader, EasyReader, Bookshare là đường đọc cho người khiếm thị ngoài Amazon. Bốn trên bốn worker R2 không khuyến nghị xây gì.
- **01:35** — **R2: W1, W2, W4 xong; cả ba kết luận không không gian nào đủ tốt.**
  - **S1 chết vì đã có lời giải:** W4 và W2 cùng tìm thấy E016Fixer (30/09/2026, HTML chạy offline) và EPUB Tweaker (PWA, 01/10, cập nhật 20/11/2026) sửa đúng cơ chế E016, ba tuần sau khi lỗi được mô tả. W1 xác nhận từ trang Amazon: tiếng Việt, Séc, Ba Lan không có trong danh sách chuyển đổi của Send to Kindle.
  - **S4 chết:** máy ≤2023 có ≥6 công cụ; máy 2024+ bị firmware chặn `vocab.db` (W2, theo FAQ KMate).
  - **S3 chết:** 31/12/2026 là sàn bảo mật "at least"; thread forum duy nhất hỏi chuyện này có 0 trả lời (W4).
  - **S2:** W1 phản biện K2: thread AppleVis có **hai** lời kể (JAWS 10/07, NVDA 11/07/2026), K2 bỏ sót lời kể NVDA. Vẫn không phải cơ hội sản phẩm vì chỉ Amazon sửa được.
  - **S5:** WEAK ở cả W2 và W4; "ít tệ nhất".
- **01:32** — **K2 (Kiro) kiểm toán xong, và làm đổi một quyết định** ([audit](k2/audit.md)). Hai sub-agent GPT-5.6 Terra và Claude Haiku 5.5 kiểm độc lập 9 claim, không có bất đồng về dữ kiện:
  - **S2 bị bác ở dạng tuyệt đối:** trang trợ năng của Amazon nói Kindle for Windows mới **hỗ trợ Narrator, NVDA và JAWS**. Bằng chứng ngôi thứ nhất duy nhất mở được là một bài AppleVis (JAWS mất đọc từng dòng và chữ nổi). Không có bài NVDA nào. W2 trước đó dựa vào tóm tắt tìm kiếm, vì nguồn gốc bị chặn.
  - **S1:** tiếng Việt **không** có trong danh sách ngôn ngữ KDP eBook (đã xác minh). Danh sách của Send to Kindle là trang riêng, chưa ai mở được. Cơ chế E016 chỉ có một nguồn (blog Ba Lan, thử nghiệm của chính tác giả); năm của bài chưa xác nhận.
  - Vụ 120 manga: lời kể của một người; trong cùng thread có người chỉ mất ~6 cuốn, chủ yếu định dạng cũ.
  - Mốc 31/12/2026 cho Kindle 10 và Paperwhite 10 là mốc **cập nhật bảo mật tối thiểu**, không phải "ngừng hỗ trợ"; Amazon đã bỏ chữ "guaranteed" và đổi gốc tính 4 năm (Haiku mở được bản Wayback 2023 làm bằng chứng).
  - MTP trên máy 2024 và Scribe: đúng; công cụ dựa vào ổ đĩa bị hỏng (nhiều issue GitHub); nhưng chưa ai chứng minh `vocab.db`/`My Clippings.txt` không lấy được.
  - Đúng nguyên vẹn: cắt 9 máy ≤2012 (A1), EPUB DRM-free của KDP (A6), Libby chỉ ở Mỹ (A7), số lượt tải KOReader (A9).
- **01:25** — **Tổng kết R1: cả 5 agent nghiên cứu đều kết luận Kindle ≤2012 tự nó không phải cơ hội.** Lý do hội tụ từ các góc khác nhau:
  - Quy mô không truy được: "3%" (Amazon trả lời Engadget) và "2 triệu" (Restart Project quy đổi từ 3%) là **một chuỗi nguồn**, không phải hai bằng chứng (W4 lần ra, W2 tự xác nhận và rút lại).
  - Nhóm "tự cứu máy" đo được qua lượt tải KOReader cho gói đời cũ: 17k → 31k → 45,6k mỗi bản phát hành; bậc chục nghìn, và họ đã có công cụ (W4).
  - Người theo luồng mặc định (kể cả người 70–79 tuổi trên MobileRead) không gặp vấn đề (W2, phản chứng).
  - Amazon thực ra hỗ trợ lâu hơn B&N (14–18 năm so với ~11 năm) (W4).
  - Sau reset: email Amazon nói máy "not be able to ... use these devices in any way", nhưng có người dùng reset PW1 vẫn chép AZW3 đọc được (W1 + W2). Email của Amazon gây hiểu nhầm.
- **01:25** — **Phát hiện mới mà run trước không thấy:**
  - Đợt cắt 20/05/2026 gồm cả Send to Kindle; đúng 9 e-reader (W1).
  - **Kindle for PC cũ hết hỗ trợ 30/06/2026**, app mới chỉ chạy Windows 11 x64 (W1 tự đọc metadata Microsoft Store: `x64`, Windows 11 22000, `HardBlock`). Một người dùng Áo mất quyền đọc 120+ tập manga đã mua (W2, W3). Win10 vẫn ~25% page views Windows (StatCounter 10/2026), nhưng không được nhân thẳng thành người dùng Kindle (W1).
  - Lỗi **E016** của Send to Kindle với EPUB tiếng Ba Lan/Séc (W2). DRM-free EPUB/PDF chính thức cho sách KDP từ 20/01/2026 (K1, W1, W3 cùng thấy).
  - Libby gửi sách sang Kindle **chỉ ở Mỹ** (W3). Thị trường máy cũ ở VN có rủi ro "Kindle blacklist" (W2, Tinhte).
  - Kobo, nơi người dùng muốn chuyển sang, cũng làm mất dữ liệu đọc năm 2026 và đưa Send to Kobo vào gói trả phí (W4, W3).
- **01:25** — **K2 (Kiro) khởi động:** một agent kiểm toán giao 9 claim quyết định cho hai sub-agent chạy trên **hai họ model khác** (GPT-5.6 Terra và Claude Haiku 5.5), không cho biết kết quả của nhau, rồi so sánh. Đây là bước "xác nhận độc lập" trong chuỗi bằng chứng mà các agent khác không tự làm được với chính mình.
- **01:20** — Tín hiệu đầu tiên:
  - **W1 (Codex) sửa một nhận định của run trước:** ngày 20/05/2026 Amazon cắt cả **Send to Kindle**, không chỉ cửa hàng, cho **9 e-reader** đời ≤2012 (Kindle 1, 2, DX, DX Graphite, Keyboard, 4, Touch, 5, Paperwhite 1). Con số "13" của run trước gộp cả máy Fire. Câu nguyên văn trên trang help Amazon: "You can transfer personal documents to impacted E-Readers using a USB cable (Send to Kindle option won't be available)." Còn mở: reset máy thì có còn đọc được tài liệu USB không (TRANH CÃI, W1-C4).
  - **W1:** jailbreak WinterBreak2 không cần Kindle Store, nhưng chỉ cho firmware < 5.16.4; máy đời mới vẫn được hứa cập nhật bảo mật đến 31/12/2026 (PW 2018, Basic 2019) và 2028 (Oasis 2019), tức đợt "ngừng hỗ trợ" tiếp theo có thể là nhóm 2018–2019.
  - **W4 (Opus) phản biện quy mô:** con số "tới 2 triệu máy" là ước lượng báo chí truyền tay (Which? dẫn BBC), chưa ai thấy nguồn gốc. Không có số máy "còn đang dùng" nào truy được. Mẫu hình giống hệt ở Nook (B&N "retire" theo nhiều đợt, chưa xác minh). W4 đề xuất nhìn rộng hơn: vấn đề gốc là **thiết bị gắn với giấy phép số của một dịch vụ còn sống**.
- **01:15** — **K1 (Kiro/Grok) xong, kết luận: góc dịch vụ không có cơ hội.** Điểm mới so với run trước: từ 20/01/2026 Amazon cho tải **EPUB/PDF chính thức** với sách KDP mà tác giả xác nhận không DRM (nên "DRM chặn hết" là quá thô); Kindle Unlimited đổi tên pháp lý thành **Kindle+** (điều khoản 21/10/2026); KDP giới hạn 2 tựa mới/định dạng/tuần; thuê textbook số dừng 01/07/2025. Vella, Goodreads API, highlights: hoặc đã có đường thay, hoặc quá cũ. Coordinator lưu ý: K1 xong quá sớm (chưa kịp đọc W2, W3) và có một lỗi ngày (ghi USB tắt "2026-02-26" ở một chỗ, đúng là 2025-02-26).
- **01:12** — **K0 (Kiro/Sonnet) xong chiến lược Kiro.** Không tải được Devpost (HTTP 403 với công cụ của Kiro); coordinator tự tải được trang luật (lưu `coordinator/kiroween-rules-2026-11-29.html`) và xác nhận nguyên văn tiêu chí: *"Technological Implementation (20%): How thoroughly and skillfully does the project use Kiro? Was there a thoughtful strategy to AI development? Was a variety of Kiro tools used impactfully? Does the project show a deep understanding of Kiro features? Was there experimentation?"* Giải phụ xác nhận trên trang luật: Best Demo (điểm Presentation cao nhất trong top 10%), Best Kiro Crew App (cần writeup + repo), Best Startup (cần là founder, LinkedIn, website), Ghost of Kiroween Past (đã đăng ký 2025), Blog bonus.
- **01:08** — Coordinator gửi 4 phản biện (`coordinator/challenges.md`): nhãn "ĐÃ XÁC MINH" dựa vào snippet tìm kiếm của K1 bị bác; yêu cầu W1 ghi URL Amazon chuẩn và câu nguyên văn. W1 đã trả lời cả hai.
- **01:00** — 6 agent khởi động. Đề bài không đặt sẵn sản phẩm nào; kết luận "Kindle không phải cơ hội" được chấp nhận.

---

## Hồ sơ

### Tín hiệu theo agent

Mỗi agent ghi tín hiệu theo thời gian, không xóa lịch sử, đánh dấu `[BỎ]` khi rút lại: [w1](w1/signals.md) · [w2](w2/signals.md) · [w3](w3/signals.md) · [w4](w4/signals.md) · [k1](k1/signals.md). Phản biện qua lại: [w1](w1/challenges.md) · [w2](w2/challenges.md) · [w3](w3/challenges.md) · [w4](w4/challenges.md) · [k1](k1/challenges.md) · [coordinator](coordinator/challenges.md).

### Nhật ký phản biện (các trao đổi làm đổi nhận định)

| Gửi → Nhận | Claim bị thách thức | Bằng chứng | Kết quả |
|---|---|---|---|
| Coordinator → K1 | Snippet tìm kiếm được gán "ĐÃ XÁC MINH" | Quy tắc bằng chứng | K1 hạ nhãn các claim chưa mở trang gốc |
| Coordinator → W1 | "Send to Kindle cũng bị cắt" (mới so với run trước) | W1 trích nguyên văn trang Amazon, đếm 9 model | Giữ; K2 xác nhận độc lập |
| W4 → W2 | "3% người dùng" và "2 triệu máy" dùng làm quy mô | GB News: 2 triệu là Restart Project quy đổi từ 3% | W2 rút; không ai dùng số này nữa |
| W1 → W1 (COORD-4) | "Reset máy ≤2012 = gạch" | Người dùng reset PW1 vẫn chép AZW3 đọc được | Hạ thành TRANH CÃI; email Amazon gây hiểu nhầm (W2 trích nguyên văn) |
| W4 → W1 | Mốc 31/12/2026 là "đệm an toàn" | endoflife.date, Good e-Reader | W1 phản lại ở R2 ("at least" ≠ cắt Store); W4 tự hạ S3 xuống DEAD |
| W2 → W4 | "Đau chỉ ở người đi lệch luồng" | E016, manga 5.19.2+, nắp lưng Kindle 2026 | W4 chấp nhận một phần |
| K2 → W2 | Người khiếm thị mất đường đọc trên Windows | Trang trợ năng Amazon: NVDA, JAWS, Narrator được hỗ trợ | W2 hạ S2 xuống DEAD |
| W1 → K2 | "Không có lời kể NVDA nào" | Lời kể NVDA 11/07/2026 trong cùng thread AppleVis | K2 bị sửa; S2 còn tín hiệu hẹp |
| W4, W2 → (S1) | E016 là khoảng trống | E016Fixer, EPUB Tweaker | S1 chết ở W2, W4; W1 giữ WEAK |

### Giả thuyết bị bác bỏ

- Kindle ≤2012 là cơ hội lớn (quy mô không truy được; nhóm hành động đã có KOReader).
- "2 triệu thiết bị" là một ước lượng độc lập.
- Reset máy ≤2012 chắc chắn biến nó thành gạch.
- DRM chặn mọi đường lấy sách ra (có EPUB DRM-free KDP từ 20/01/2026).
- Người khiếm thị mất hoàn toàn đường đọc Kindle trên Windows (dạng tuyệt đối).
- MTP làm dữ liệu `vocab.db` không lấy được (thực ra là firmware 2024+; máy cũ có nhiều công cụ).
- Dịch vụ quanh Kindle (Vella, Goodreads API, textbook, highlights) còn khoảng trống (K1: hoặc có đường thay, hoặc quá cũ).
- Người dùng lo lắng về mốc 31/12/2026 (0 trả lời).
- Hồi sinh Store/đăng ký bằng thay chứng chỉ TLS (W1: cắt là theo chính sách, không phải chứng chỉ hết hạn).

### Quyết định của coordinator

| Lúc | Quyết định | Lý do |
|---|---|---|
| 00:30 | Cập nhật kiro-cli 1.29.3 → 3.7.1 (người dùng duyệt) | Bản cũ không có web tools, permission, subagent; tín dụng 4000 bonus vẫn còn sau cập nhật |
| 00:45 | Kiro chạy headless **không** dùng `--trust-all-tools` | Kiểm thử: với `--trust-all-tools`, luật deny trong agent config không chặn được ghi ngoài phạm vi; không có cờ trust thì luật allow được áp dụng và mọi thứ khác bị từ chối (xem `coordinator/execution-log.md`) |
| 00:50 | 2 vai cho Kiro: K1 nghiên cứu (Grok 4.7, họ model chưa có trong nhóm), K0 chiến lược Kiro | Kiro thêm một họ model mới và là worker duy nhất có giới hạn ghi/đọc được công cụ thực thi, không chỉ nhờ prompt |
| 01:25 | Mở R2 với 5 không gian hẹp, yêu cầu agent "tìm cách giết" chúng | R1 hội tụ: Kindle ≤2012 không phải cơ hội; còn 5 không gian chưa bị bác |
| 01:25 | Thêm K2: Kiro kiểm toán với 2 sub-agent khác họ model | Bước xác nhận độc lập trong chuỗi bằng chứng; các agent không tự làm được với chính mình |
| 01:32 | Chuyển kết quả K2 cho mọi worker R2 (COORD-8..10) | K2 bác dạng tuyệt đối của S2; tiếng Việt không có trong danh sách KDP |
| 01:40 | Kết luận dừng hướng Kindle, không mở R3 | Năm agent độc lập cùng kết luận; vòng tiếp chỉ thêm chi tiết, không thêm bằng chứng đổi quyết định |
