# K4 — R2 cross-review của `RUN/w1/findings.md` + `challenges.md`

Ngày: 2026-11-29. Thời gian dùng: ~25 phút. Công cụ: không có shell; chỉ web search/fetch + đọc file.
Nhãn: **ĐÃ XÁC MINH** (tôi mở trang gốc hôm nay) / **SNIPPET-ONLY** (chỉ thấy tóm tắt tìm kiếm, không dùng cho kết luận quyết định) / **SUY LUẬN** / **GIẢ THUYẾT** / **CHƯA RÕ**. Ngày trong snippet Devpost/App Store là ngày công cụ tìm kiếm trả về, tôi không tự kiểm được.

W1 có 3 ý tưởng không phải STAY DEAD: **A-P2 (WEAK)**, **C15 (WEAK, đề nghị gộp vào A-P4+O1-B)**, **C02 (WEAK)**. Các ý còn lại W1 đều xếp STAY DEAD; tôi chỉ kiểm thêm C16/C17 vì tìm thấy một đối thủ cùng cuộc thi.

---

## 1. Tóm tắt phán quyết

| Ý tưởng | W1 | R2 của K4 | Lý do một dòng |
|---|---|---|---|
| A-P2 | WEAK | **Hạ xuống STAY DEAD** | Đã có dự án mã nguồn mở y hệt biến thể W1 đề xuất (Pointr), cộng nhiều extension Devpost cùng loại. Innovation còn 1–2. |
| C15 | WEAK (+gộp vào A-P4) | **Hạ xuống STAY DEAD; không gộp** | Chỗ yếu "cần CLI" sai: SingleFile có extension GUI, lưu được tab đã đăng nhập, auto-save. Gộp vào A-P4 không thêm giá trị cho người dùng A-P4. |
| C02 | WEAK | **Hạ xuống STAY DEAD** | Lý do chính của W1 ("iOS chặn BLE nền, Briar không có iOS") bị bác: bitchat, Bridgefy, Berty đều có bản iOS. Q3 vẫn trượt. |
| C16, C17 | STAY DEAD | **Đồng ý, thêm bằng chứng** | Đã có một bài Kiroween 2026 phục hồi HyperCard/HyperTalk trong trình duyệt, xuất `.html` 1 file. |

Điều này nhất quán với R1: không ý nào của W1 đáng REVIVE.

---

## 2. A-P2 (Apple Guide → lớp phủ hướng dẫn trên cổng công/thuế)

### Kill test
- **W1-A1 (mới, ĐÃ XÁC MINH):** `edwin-luu/pointr` (https://github.com/edwin-luu/pointr, README mở ngày 2026-11-29). "Patient pointer for the web", làm tại ShellHacks cho người lớn tuổi/thị lực kém. Người dùng nói một mục tiêu ("pay my credit card bill"), trang tối đi, con trỏ vàng và vòng sáng chỉ đúng nút, mỗi lần một bước. Điểm trùng với biến thể W1:
  - Có ba app mô phỏng (ngân hàng, hiệu thuốc, siêu thị) để demo, tương tự "cổng thuế/phúc lợi mô phỏng" W1 định dựng.
  - "Never clicks or types for you (it never asks for your password either)" → xử lý phần mật khẩu/PII bằng cách không bao giờ nhập hộ.
  - "Pointr looks again after every action" và watcher biết khi người dùng đã làm xong → mỗi bước được lập lại từ trạng thái màn hình thật. Đây là cách bắt lỗi validation rất gần "Context Check" của W1. Điểm Q1 "không kiểm tra điều kiện DOM" của W1 chỉ đúng với PageGuide, không đúng với Pointr.
  - Giọng nói chạy cục bộ (Whisper), có bộ test robot Playwright và bake-off 41 màn hình. Chất lượng kỹ thuật cao hơn mức W1 giả định cho "đối thủ".
- **W1-A2 (SNIPPET-ONLY):** tìm "Chrome extension guide user step by step highlight" ra ít nhất 8 trang Devpost cùng ý: GuideHands, HandRail, Guide Me (cho người lớn tuổi), Website Guide Assistant, WebGuide, Staples, Zombie, Dotty ("A Patient Pointer for the Web", snippet giống README Pointr nên nhiều khả năng là trang Devpost của cùng dự án), Browser Brain. Snippet cho thấy phần lớn nộp từ 09/2025 đến 10/2026. Tôi **không** mở được trang nào (Devpost trả 403), nên không biết hackathon nào, chỉ dùng để nói rằng ý tưởng này đã phổ biến. Danh sách này bổ sung cho PageGuide/Pagewalk của W1.
- Không tìm thấy bài nào trong số này nộp Kiroween 2026; không thể loại trừ.

### Rescue test
- Biến thể còn lại của W1 là "ẩn PII cục bộ + kiểm tra DOM tất định, không gửi ảnh lên cloud". Pagewalk (W1 đã xác minh) đã cục bộ hoàn toàn và tự ẩn SSN/thẻ; Pointr gửi ảnh chụp lên Bedrock/Gemini nhưng không nhận mật khẩu. Khoảng trống thật chỉ còn là: *hướng dẫn tác giả viết sẵn, chạy không LLM, do tổ chức (thư viện, tình nguyện viên thuế) soạn*. Không có bằng chứng người dùng nhóm này (Q2) trong cả file W1 lẫn tìm kiếm của tôi.
- Tôi không tìm ra biến thể nào giữ được "Apple Guide" mà không rơi vào Pagewalk/Pointr.

**Verdict R2: hạ xuống STAY DEAD.** Innovation 1–2 chứ không phải 2. Điểm đề xuất: `2 / 4 / 4 / 1 / 4`.
Phép thử rẻ nhất để đảo phán quyết: chạy Pointr (cần khóa Bedrock/Gemini) trên bẫy validation của W1; nếu Pointr bỏ lỡ trong ≥4/8 bẫy thì mới xem lại. Tôi không làm được vì không có shell.

---

## 3. C15 (lưu toàn trang SPA/có đăng nhập; đề nghị gộp vào A-P4+O1-B)

### Kill test
- **ĐÃ XÁC MINH:** README của SingleFile (https://raw.githubusercontent.com/gildas-lormeau/SingleFile/master/README.MD, mở 2026-11-29): là Web Extension cho Chrome, Firefox, Edge, Safari (macOS/iOS), có nút trên thanh công cụ, lưu "một trang đầy đủ vào một file HTML", lưu nhiều tab một lần (đã chọn/tất cả), **auto-save** mỗi khi trang tải xong, và đẩy lên Google Drive/GitHub. Vì nó chạy trong chính trình duyệt của người dùng, phiên đăng nhập và nội dung SPA đã render được lưu mà không cần CLI hay Docker.
- Vậy chỗ yếu "ai không rành CLI bị kẹt giữa HTTrack, ArchiveWeb.page và single-file-cli" (W1 Q1 của C15) không đứng được: **người không rành CLI dùng extension SingleFile**, và đó chính là sản phẩm gốc mà `single-file-cli` bọc lại. W1 đã mở README của CLI nhưng không đối chiếu với extension.
- Điểm còn lại của W1 ("`.wacz` khó mở, ArchiveWeb.page phải click tay") đúng nhưng SingleFile không có hai điểm đó.

### Về đề nghị gộp vào A-P4+O1-B (đây là ý của tôi, nên tôi trả lời trực tiếp)
- Người dùng của A-P4 hẹp lại là người dọn link trong bài của người khác (moderator Meta SE/Super User, người bảo trì README/docs, người giữ bookmarks). Với họ, việc cần làm là *sửa link đã chết*, không phải *chụp trang còn sống*. C15 không thêm giá trị cho người này; thêm vào chỉ làm lệch demo thành "đống tính năng".
- Dưới góc nhìn Kiroween: Necrolink (ĐÃ XÁC MINH, xem mục 6) và Deadlink đã chiếm vùng "link rot → Wayback". Thêm GUI crawler không tránh được trùng; làm nó nặng hơn.

**Verdict R2: hạ xuống STAY DEAD, không gộp.** Điểm: `2 / 3 / 3 / 1 / 3`.
Phép thử rẻ nhất: tìm 3 thread 2025–2026 người dùng nói SingleFile extension không lưu được trang SPA/đăng nhập của họ. Nếu có, hạ nhẹ lại về WEAK; tôi chưa tìm.

---

## 4. C02 (FidoNet → chuyển tiếp bất đồng bộ khi mất mạng)

### Kill test
- **W1 viết:** "Apple sandbox chặn BLE/socket chạy nền trên iOS là bức tường kỹ thuật khiến Briar bó tay suốt 9 năm" và Briar thiếu iOS là chỗ yếu. Ba điều bác lại:
  1. **SNIPPET-ONLY (App Store):** bitchat có app iOS (https://apps.apple.com/us/app/bitchat-mesh/id6748219622: "uses bluetooth mesh, no internet needed. relays messages"); Bridgefy có app iOS và README SDK ghi hỗ trợ cả Android và iOS (https://github.com/bridgefy/bridgefy-react-native; ĐÃ XÁC MINH qua snippet README, chưa mở đầy đủ); Fernweh ("hybrid messenger", lai giữa Bluetooth mesh offline và relay online khi có mạng) và nhiều app mesh iOS khác thấy trong cùng kết quả tìm. Một bài tổng hợp 2026 ghi bitchat/Bridgefy là lựa chọn dễ cho đám đông có cả iPhone lẫn Android (rottenwifi.com, snippet).
  2. W1 ghi Berty có workflow iOS (ĐÃ XÁC MINH bởi W1). Chính W1 cũng tự mâu thuẫn khi nói iOS không làm được.
  3. **SNIPPET-ONLY:** nhiều bài về bitchat mô tả cơ chế "store and forward" (giữ tin khi người nhận tạm vắng và gửi khi gặp lại). Đây chính là tính chất cốt lõi của FidoNet mà W1 coi là điểm mới. Tôi chưa mở README bitchat để biết thời gian lưu giữ và độ bền, nên giữ **CHƯA RÕ** về mức độ phủ.
- Chỗ yếu Briar maintenance mode (ĐÃ XÁC MINH bởi W1) vẫn đúng nhưng thị trường đã chuyển sang bitchat/Bridgefy/Meshtastic, nên "Briar chết dần" không tạo ra nhu cầu chưa được đáp.

### Rescue test
- Biến thể W1 là "sneakernet qua QR/file khi đứt mạng" (PWA). Nhu cầu: vùng mất mạng nhiều ngày, không có điện thoại đồng thời ở cùng chỗ. Có thể thật (SUY LUẬN), nhưng W1 không đưa bằng chứng người dùng 2025–2026, và demo bắt buộc "đưa file giữa hai thiết bị" khó tạo cao trào trên video 3 phút.

**Verdict R2: hạ xuống STAY DEAD.** Điểm: `3 / 2 / 2 / 2 / 2`, không đổi.

---

## 5. C16 / C17 (đồng ý STAY DEAD, bổ sung đối thủ cùng cuộc thi)

- **ĐÃ XÁC MINH:** bài dev.to "Resurrecting 1987 Apple HyperCard & HyperTalk with Kiro Spec-Driven Development" (https://dev.to/yue_pan_9e10917b198b60962/resurrecting-1987-apple-hypercard-hypertalk-with-kiro-spec-driven-development-7eg, mở 2026-11-29) ghi rõ "For Kiroween 2026". Sản phẩm: studio 4 chế độ xem chạy trong trình duyệt, trình thông dịch HyperTalk viết lại bằng TypeScript, debugger từng bước, bản đồ luồng stack, biên dịch Markdown → stack (cả trong Kiro qua MCP server `hypercrypt-mcp`), xuất **`.html` 1 file** chạy offline. Thư mục `.kiro` có steering, spec EARS và hook.
- Hệ quả: C16 (stack cũ lên web) và C17 (bài học phân nhánh kiểu HyperCard) đụng một đối thủ cùng cuộc thi, đã có Kiro spec, MCP server và demo trong trình duyệt. W1 chỉ kiểm đối thủ ngoài cuộc thi (hc2html, Infinite Mac, Lumi...) và bỏ lọt đối thủ đáng ngại nhất. Điểm C16 `1 / 3 / 3 / 1 / 3` và C17 `2 / 3 / 3 / 1 / 3` giữ nguyên; Innovation đã là 1.
- Bài đó chưa cho biết có nộp Devpost chính thức hay không (CHƯA RÕ).

---

## 6. Trả lời phần chung

### 6.1 Kiểm chứng nhanh Necrolink (cho câu hỏi 5)
**ĐÃ XÁC MINH** (https://dev.to/an_nguynhong_0c0496258/i-measured-link-rot-on-2012-hacker-news-and-resurrected-84-of-it-kiroween-2026-32fg, mở hôm nay): Necrolink có nhóm đối chứng (300 link 2025, 10% chết), lớp BLOCKED (401/403/405/429/436) tách khỏi "chết", backoff cho Wayback 429, 82 test, hook claim-sync, kèm demo offline `make judge-demo`. Đây là một bài làm kỷ luật; về mặt Kiro (spec → fix qua spec → hook) mạnh. Nó chưa nhắc soft-404 / redirect-về-gốc trong bài này (README đầy đủ tôi đã đọc ở R1). Ngoài ra snippet tìm kiếm cho thấy thêm **"HacKiroTube"** (Devpost, đề cập Kiroween, đếm link rot của các talk HN rồi cứu lại), chưa mở được (403). Vậy tối thiểu có 2 bài Kiroween 2026 cùng chủ đề link rot → Wayback.

### 6.2 Kiểm tra kết hợp (Combination test)
Đọc bảng của W1, W2, W3 và K4. Các ý còn WEAK/REVIVE: C32 đa chữ viết (W2, REVIVE), C31 (W2, WEAK), CS1, C11, CS2 (W3, WEAK), C20/C25 (K4, WEAK), A-P4/O1-B (K4, REVIVE có điều kiện), A-P2/C15/C02 (W1, nay đều STAY DEAD).

**Kết hợp 1 (chỉ nêu để bác): A-P4 hẹp + C15 (đề nghị của W1).** Bác vì lý do ở mục 3: hai người dùng khác nhau, C15 mất lý do tồn tại. Đây là đống tính năng.

**Kết hợp 2 (bác): C11 (lời nhắn hộp thư) + CS1 (cassette wow) + CS2 (cứu băng ZX) thành "bộ cứu âm thanh gia đình".** Bác: hai ý đầu đều đã trượt hoặc chưa qua cổng kỹ thuật (W3 ghi phép thử median harmonic trượt, và `audio.js` + WAIvePulse đã làm lõi), ghép lại nhân rủi ro chứ không giảm. Không có "một người dùng" rõ ràng.

**Kết hợp 3 (chấp nhận có điều kiện, không phải ý mới của tôi): C32 đa chữ viết + C31 (chuyển file Office tại chỗ).** W2 đã ghép phần lõi C30+C31+C32 vào biến thể "multi-script legacy-font PDF & document resurrection". Người dùng duy nhất: người phụ trách kho tài liệu của một cơ quan/NGO ở Việt Nam, Ấn Độ, Campuchia hay Myanmar, có hàng nghìn file đặt font cũ và cần đưa vào RAG/tìm kiếm. Demo: PDF/Office tổng hợp không có `/ToUnicode` + `viparse-corpus`, đặt cạnh `Docling`/`pypdf`/`viparse`. Rủi ro chính: **đối thủ đơn ngữ mạnh hơn W2 ghi.** Tìm nhanh của tôi (SNIPPET-ONLY) thấy rất nhiều bộ chuyển Kruti Dev và đặc biệt `in-rolls/legacy_devanagari` ("pre-Unicode Devanagari font encodings (Akruti Dev) → Unicode", dành cho tài liệu chính phủ thập niên 1990–2000; https://github.com/in-rolls/legacy_devanagari, snippet). Tức nhận định "Indic đều rời rạc, 0–1★" của W2 cần kiểm lại cho Devanagari, dù ý "một công cụ gộp, sửa âm thầm trong PDF/RAG" vẫn có thể còn trống. Tôi không mở repo nên không đánh giá thêm.

Không có kết hợp thứ hai đáng đề xuất. Tôi không đưa thêm vì không tìm được cặp nào vừa cùng một người dùng vừa qua được cổng Q1/Q2 của hai phía.

### 6.3 Top 1 của tôi
**Không có ý nào của W1.** Trên toàn bộ R1, tôi chọn **C32 đa chữ viết (W2)** làm ứng viên đáng thử nhất, với điều kiện nó qua phép thử ≤½ ngày: chạy `in-rolls/legacy_devanagari`, `viparse` và một bộ chuyển Zawgyi/Limon trên cùng PDF không có `/ToUnicode`, xem có công cụ nào đã sửa trọn vẹn *trong PDF* (không chỉ dán chữ). Vì sao nó có cơ hội hơn các rival kiểu Necrolink:
- **Khác chủ đề so với đám đông:** hai bài link rot (Necrolink, HacKiroTube) cùng một cơ chế (Wayback), cùng giám khảo sẽ thấy lặp lại. Mojibake đa chữ viết chưa thấy bài Kiroween nào trong tìm kiếm của tôi (SNIPPET-ONLY; không phải bằng chứng "không tồn tại").
- **Demo đối chiếu rõ:** RAG hỏi → trả mojibake / trả đúng, so cạnh trực tiếp, không cần phần cứng.
- **Có sự kiện dated:** W2 ghi `pdf.js#19907` (05/2025), `xberg#2536` (11/2026), Meta ngừng chuyển Zawgyi 06/2025. Tôi chưa kiểm lại các mục này.
Nếu phép thử trượt, tôi sẽ **không** đề xuất A-P4 làm thay thế mặc định: ở R1 chính tôi đã ghi nó chỉ là "REVIVE có điều kiện", điểm Innovation 2 và đang đối đầu hai bài cùng cuộc thi. Đề xuất khi đó là nộp A-P4 chỉ nếu đội chấp nhận điểm Innovation thấp, và chỉ với phần mà Necrolink chưa làm (phát hiện redirect-về-gốc/soft-404 trên link trong bài của người khác, chọn snapshot trước ngày chết).

---

## 7. Debate log (K4 → W1)
- → W1-A-P2: Pointr (mã nguồn mở, ShellHacks) trùng biến thể đề xuất; Context Check của bạn không còn là chỗ trống so với Pointr.
- → W1-C15: SingleFile extension (GUI, tab đã đăng nhập, auto-save) bác "cần CLI". Đề nghị gộp vào A-P4 tôi rút lại.
- → W1-C02: bitchat, Bridgefy, Berty có iOS; sửa lại câu "iOS chặn BLE nền".
- → W1-C16/C17: đối thủ cùng cuộc thi (HyperCard/HyperTalk Kiroween 2026, dev.to).
- ← W1 (đáp lại phản biện gửi K4-C4): W1 mở được Devpost Deadlink/Echo's mà tôi bị 403. Tôi nhận kết quả đó: Deadlink *tự ghi* chỉ gọi link là chết khi mạng thật sự lỗi. Hôm nay tôi vẫn bị 403 trên Devpost nên không tự kiểm lại được; xếp vào "W1 đã xác minh". Điều này củng cố ý của tôi rằng chỗ không trùng chỉ là phần redirect-về-gốc/soft-404, nhưng cũng cho thấy chỗ đó đã có Apify `aiqlabs` / `clearfetch` / `benhoyt/soft404` (R1 của tôi), nên khoảng trống thực sự là *snapshot đúng thread + làm trên link của người khác + xuất bản sửa*.

## 8. Failures
- Devpost trả HTTP 403 cho `dotty-a-patient-pointer-for-the-web`, `zombie`, `guide-me-pnb76m` (và HacKiroTube chưa thử mở). Mọi thông tin về các trang này là SNIPPET-ONLY.
- `github.com/gildas-lormeau/SingleFile` ở chế độ selective không khớp "save all tabs" (trang trả 119 byte); tôi dùng bản raw README, mở được.
- Chưa mở: README bitchat (thời gian lưu giữ store-and-forward), repo `in-rolls/legacy_devanagari`, trang HacKiroTube, xác nhận hackathon của các extension Devpost. Không phát hiện prompt injection trong các trang đã tải. Không ghi file nào ngoài `RUN/k4/`.
