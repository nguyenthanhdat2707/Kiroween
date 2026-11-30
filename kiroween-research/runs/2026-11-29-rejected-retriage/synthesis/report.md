# R3 — Red team + tổng hợp: Re-triage các ý tưởng bị loại (29/11/2026)

Người viết: synthesis (R3). Người đọc: chủ dự án. Hạn Kiroween: 05/12/2026 05:00 giờ VN. Hạn xin Kiro credits: 02/12/2026 03:00.
Nguồn: R1 và R2 của W1, W2, W3, K4, ghi chú coordinator, và 7 spot-check tôi tự chạy hôm nay (xem Phụ lục).

## Tóm tắt 5 dòng

1. **Không có ý nào đạt REVIVE.** Ba ý còn đáng xét đều là WEAK: C32 đa chữ viết, A-P4 "cứu thread Apple", CS1 de-wow cassette.
2. Xung đột C32 đã gỡ. W2 hạ C32 dựa trên hai lý do. Lý do "OCR đủ tốt" **sai số liệu**: viparse-corpus đo Tesseract đạt 0,933 dấu (tối đa 0,967), còn đường ánh xạ đạt 0,982. Lý do "không có người dùng ngôi thứ nhất 2025–2026" **vẫn đúng**. Kết quả: C32 giữ WEAK, nhưng là WEAK tốt nhất.
3. A-P4 có sự kiện thật (tôi kiểm lại hôm nay: `discussions.apple.com/*` trả 301 về `support.apple.com`). Nhưng nó trùng chức năng với Necrolink, bài cùng cuộc thi. Không phép thử nào sửa được điểm Innovation này.
4. CS1 gần như chết: audiojs dewow v0.3.1 (23/11/2026, miễn phí, chạy trong trình duyệt) đã làm lõi. Phép thử sơ bộ của W3 làm hỏng cả file sạch.
5. Khuyến nghị: sáng 30/11 chạy song song phép thử C32 (≤½ ngày) và phép thử A-P4 (≈1 giờ). Nếu C32 đạt thì build C32. Nếu cả hai trượt, **đừng build từ kho ý tưởng bị loại**; quay lại ứng viên chính ngoài run này.

## Bảng kết luận

Thứ tự điểm: Impact / Tech (có Kiro) / Design / Innovation / Presentation.

| Hạng | Ý tưởng (biến thể đã thu hẹp) | Verdict | Điểm | Lý do chính một dòng |
|---|---|---|---|---|
| 1 | **C32 đa chữ viết**: tự phát hiện và sửa mojibake âm thầm do font legacy (TCVN3/VNI, Akruti/Kruti Dev, Zawgyi, Limon) trong PDF/Office, xuất text sạch cho RAG | **WEAK** (nâng được nếu qua phép thử) | 2 / 4 / 3 / 3 / 3 | Chỗ yếu kỹ thuật có thật và đo được. Chưa thấy đối thủ cùng cuộc thi. Không có người dùng ngôi thứ nhất |
| 2 | **A-P4 + O1-B hẹp**: cứu link `discussions.apple.com` trong bài của người khác, chọn bản Wayback trước ngày chết, kiểm tiêu đề, xuất bản sửa | **WEAK** | 3 / 3 / 3 / 2 / 3 | Sự kiện mới, có người bị ảnh hưởng thật. Nhưng là bài link-rot thứ 2–5 trong cùng cuộc thi |
| 3 | **CS1**: sửa wow trên WAV cassette có hum đi qua băng, hum yếu, clip dài | **WEAK → nghiêng STAY DEAD** | 3 / 3 / 4 / 2 / 4 | Demo nghe A/B rất mạnh. Nhưng audiojs miễn phí đã làm lõi, và phép thử nguyên lý đã trượt |
| — | C20/C25 thẻ mục lục ("thẻ có gì mà bản ghi không có") | WEAK, **không xếp hạng** | 3 / 3 / 3 / 2 / 3 | Không có cặp thẻ ↔ bản ghi để chứng minh phần "bị mất". BL Convert-a-Card đã làm phần delta |
| — | C31, C11, CS2, A-P2, C15, C02 | STAY DEAD | — | Bị R2 bác bằng đối thủ đã xác minh (SingleFile, Pointr, tzxtools, bitchat/Bridgefy, Memora) hoặc gộp vào C32 |

---

## 1. Red team từng ý tưởng

### 1.1 C32 đa chữ viết (và tổ hợp C31 + C32)

**Gỡ xung đột.** W1 và K4 chọn C32 làm Top 1 vì đọc bảng R1 cũ của W2 (REVIVE, 4/4/3/4/4). Sau COORD-W2-1, chính W2 đã hạ C32 xuống WEAK (2/4/3/3/3). Tôi kiểm hai trụ của lần hạ đó:

| Trụ của W2 | Tôi kiểm | Kết quả |
|---|---|---|
| "Render trang rồi OCR là đủ tốt. viparse đo Tesseract đạt 0,990 dấu, cao hơn 0,986 của đường chuyển byte" | Mở `viparse-corpus/RESULTS.md`, mục "OCR, measured for the first time" | **Sai.** Tesseract trên trang render sạch đạt **0,933** dấu (96 tài liệu), **0,967** với văn xuôi, và tác giả gọi đó là *trần*. Trang bị làm xấu đạt 0,816. Đường chuyển mã đạt **0,982** trên cùng tài liệu. Bảng `.xls` qua OCR còn 0,714. Con số 0,990 trong RESULTS.md thuộc **đường chuyển mã** (PDF/RTF), không thuộc OCR. |
| "Không có người dùng ngôi thứ nhất 2025–2026 than phiền" | Không tìm lại (hết giờ). Tôi đọc README `in-rolls/legacy_devanagari` | **Vẫn đúng.** Bằng chứng mới chỉ là phía nhà phát triển: repo tạo 25/10/2026, push 22/11/2026, 1★. Tác giả viết "No maintained library covered Akruti (PyPI and GitHub, searched October 2026)" và tự dựng bảng ánh xạ từ tài liệu Ủy ban bầu cử bang Bihar năm 2001. Đây là nhà nghiên cứu dữ liệu tự làm công cụ, không phải người dùng kêu cứu. |

Kết luận về xung đột: **W1 và K4 dựa vào trạng thái cũ. W2 hạ đúng hướng nhưng vì một lý do sai.** OCR mạnh hơn (VLM, Surya) chưa ai đo trên bộ này, nên "OCR đủ tốt" vẫn chỉ là **GIẢ THUYẾT**, không phải điều đã chứng minh. Q1 kỹ thuật mạnh hơn mức W2 thừa nhận. Q2 vẫn trượt. Verdict: **WEAK, hạng 1.**

- **Lý do mạnh nhất khiến nó thua:** Không ai được chứng minh là đang khổ. Đối thủ đơn ngữ xuất hiện liên tục trong 2026: viparse (06/2026) đạt 0,999 end-to-end cho tiếng Việt, legacy_devanagari (10/2026) cho Akruti. Phần riêng của mình chỉ còn là *gộp nhiều chữ viết + tự phát hiện mã trong từng đoạn*. Giám khảo quốc tế có thể thấy đây là "bộ đổi font".
- **Lý do mạnh nhất khiến nó vẫn có thể thắng:** Đây là ý duy nhất trong run chưa thấy đối thủ cùng cuộc thi về chức năng. Lưu ý: các lượt tìm của W1/K4 chỉ ra snippet, nên đây không phải bằng chứng là không có. Demo side-by-side đo được: Docling/pypdf ra 0,008 dấu (viparse-corpus), Tesseract tối đa 0,967, công cụ mình ≥0,98. Hợp chủ đề Resurrection rất rõ: font hack-ASCII thập niên 1990 làm hỏng RAG năm 2026.
- **Tổ hợp C31 + C32 (W1, W2 đề xuất):** Chỉ nên làm nếu dư thời gian. Ý giữ công thức Excel khi đổi mã không có bằng chứng Q2. Ghép vào chỉ làm demo rộng hơn chứ không mạnh hơn.
- **Rủi ro cụ thể:** Giấy phép font legacy để dựng PDF tổng hợp là **CHƯA RÕ**. Tài liệu chính phủ Ấn Độ/Việt Nam lấy từ Internet Archive có được dùng công khai không cũng **CHƯA RÕ**. viparse-corpus là nguồn an toàn nhất cho tiếng Việt (W2 ghi MIT; tôi chưa mở file LICENSE).

### 1.2 A-P4 + O1-B: cứu link Apple Support Community

- **Lý do mạnh nhất khiến nó thua:** Trùng chức năng với bài cùng cuộc thi. Necrolink (Kiroween 2026, đã xác minh) đo link rot, cứu từ Wayback, có nhóm đối chứng, lớp BLOCKED, 82 test, spec/steering/hooks. Kỷ luật Kiro của họ đã cao. Thêm vào đó là Deadlink (Devpost ~19/11/2026) và Echo's of the Dead Web (Kiroween 2025), W1 đã mở được cả hai. Phát hiện soft-404 hay redirect-về-gốc cũng đã có sẵn ở Apify `aiqlabs`, `clearfetch` và `benhoyt/soft404`. Innovation khó vượt 2.
- **Lý do mạnh nhất khiến nó vẫn có thể thắng:** Sự kiện mới 9 ngày, kiểm được. Hôm nay tôi chạy `curl -sI` và nhận `301 → https://support.apple.com`, tức link chết nhưng máy kiểm link tưởng còn sống. Tôi grep README Necrolink với các từ soft/redirect/root/title/snapshot: không có. README chỉ nói "dead or moved". Vậy phần *chọn bản lưu trước ngày chết + kiểm đúng thread + xuất bản sửa cho link trong bài của người khác* chưa thấy Necrolink làm. Đây là **SUY LUẬN** từ README; tôi không đọc mã nguồn.
- **Đối thủ snippet-only không được dùng để quyết định:** Séance, Lychgate, Gravekeeper, HacKiroTube. Nếu chúng có thật và làm đúng phần "content drift / bản sửa", A-P4 mất nốt góc còn lại. Cần mở trang trước khi build.
- **Bỏ tổ hợp A-P4 + C15** (W2 đề xuất). K4 đã bác C15 bằng SingleFile extension (GUI, lưu được tab đã đăng nhập). Ghép vào chỉ thành đống tính năng.

### 1.3 CS1: de-wow cassette

- **Lý do mạnh nhất khiến nó thua:** Có đối chứng miễn phí, chạy trong trình duyệt, ra bản mới tuần trước. Tôi kiểm npm registry: `@audio/denoise-dewow` 0.3.1 phát hành 23/11/2026, tạo từ 28/08/2026. Nó có chế độ reference (hum/pilot), partial tracking, A/B và xuất WAV. Thêm AudioWrench (v2026.11.18) và WAIvePulse. Phép thử median-harmonic của W3 sửa sai 13,31 cents trên file sạch. Vẫn chưa có WAV cassette thật, có quyền, có hum in trên băng.
- **Lý do mạnh nhất khiến nó vẫn có thể thắng:** Chính audiojs công bố điểm yếu bằng số: hum 50 Hz ở −30 dB chỉ giảm 4,3 → 3,7 cents trên lời nói. Có người khổ ngôi thứ nhất năm 2026: kỹ thuật viên lưu trữ trên Gearspace (31/05 và 21/10/2026) dùng RX 12 không đạt. Presentation tốt nhất run: nghe trước/sau trong 10 giây.
- **Đối thủ cùng cuộc thi:** Ghost Deck và TapeBack (Kiroween 2026, W1 đã mở Devpost) chỉ là player/nhật ký giọng nói kiểu cassette. Chúng **trùng chủ đề và cách trình diễn, không trùng chức năng** phục hồi. Chúng làm giảm hiệu ứng "wow cassette" ở Presentation, nhưng không phải lý do loại.

### 1.4 C20/C25: thẻ mục lục (không xếp hạng)

- Thua vì: BL Convert-a-Card (đã xác minh) và pipeline Thụy Điển (snippet) đã làm phần "thẻ chưa có trong catalog". Biến thể (c), ghi chú tay và dấu kiểm duyệt, không có cặp dữ liệu thẻ ↔ bản ghi có đáp án để chứng minh phần bị mất.
- Có thể thắng vì: có nỗi đau có ngày (Berlin SBB, symposium 02/2026, rbb24 đã xác minh), có dữ liệu CC0 (BPL ~410k thẻ). Nhưng demo không chứng minh được đúng điều người ta lo.

### 1.5 Đối thủ cùng cuộc thi: trùng chủ đề hay trùng chức năng

| Đối thủ | Kỳ | Mức xác minh | Trùng với | Loại trùng |
|---|---|---|---|---|
| Necrolink | Kiroween 2026 | ĐÃ XÁC MINH (repo + README, coordinator và tôi) | A-P4 | **Chức năng** (link rot → Wayback) |
| Deadlink | Devpost ~19/11/2026, chưa rõ có thuộc Kiroween | W1 mở được Devpost | A-P4 | Chức năng một phần (chỉ khi mạng lỗi) |
| Echo's of the Dead Web | Kiroween 2025 | W1 mở được Devpost | A-P4 | Chức năng một phần (404 → Wayback) |
| Séance, Lychgate, Gravekeeper, HacKiroTube | Kiroween (snippet) | snippet-only | A-P4 | Không dùng để quyết định |
| Ghost Deck, TapeBack | Kiroween 2026 | W1 mở được Devpost | CS1, C11 | **Chủ đề / trình diễn**, không trùng chức năng phục hồi |
| HyperCard/HyperTalk "For Kiroween 2026" | Kiroween 2026 | K4 mở dev.to | C16, C17 (đã chết) | Chức năng |
| GhostPipes, Watcher, Faxi, BlueKai | Kiroween 2025 | Watcher, Faxi, BlueKai đã xác minh; GhostPipes còn TRANH CÃI | A-P1, C-P1, C05, C26 (đã chết) | Chức năng |
| (chưa thấy) | — | lượt tìm của W1/K4 chỉ ra snippet; synthesis không tìm thêm | C32 | — |

---

## 2. Xếp hạng cuối

1. **C32 đa chữ viết: WEAK, hạng 1** (2/4/3/3/3).
   Impact 2: chưa có người dùng ngôi thứ nhất; repo ngách 0–6★. Tech 4: phát hiện mã theo từng đoạn, ánh xạ có sắp xếp lại (matra, reph), PDF không `/ToUnicode`, Kiro spec + property test round-trip. Design 3: dễ thành CLI khô, cần UI tô màu vùng bị "ma ám". Innovation 3: gộp nhiều chữ viết và tự phát hiện là mới, từng phần riêng lẻ thì đã có. Presentation 3: RAG trả rác rồi trả đúng thì rõ, nhưng người không đọc chữ Hindi/Khmer sẽ khó cảm nhận.
2. **A-P4 + O1-B hẹp: WEAK, hạng 2** (3/3/3/2/3).
   Impact 3: sự kiện thật, người sửa bài SE/GitHub có thật. Tech 3: so tiêu đề + CDX, không khó. Design 3: bảng đề xuất sửa. Innovation 2: link-rot đã có trong cùng cuộc thi. Presentation 3: "lychee báo sống, mình báo chết" rõ nhưng giám khảo đã thấy chủ đề này.
3. **CS1: WEAK nghiêng STAY DEAD, hạng 3** (3/3/4/2/4).
   Impact 3: nhóm kỹ thuật viên chỉ còn file. Tech 3: độ tin cậy với băng thật chưa biết. Design 4: A/B + vùng tin cậy. Innovation 2: audiojs đã làm lõi. Presentation 4: nghe được ngay, nhưng vỏ cassette đã có bài khác dùng.

**Nói thẳng:** không ý nào ở đây có hồ sơ "có thể thắng" rõ ràng. Nếu ứng viên chính ngoài run này (ví dụ K3/E1+ Synergy hoặc Kindle S5 trong `ideas/retriage-2026-11-29.md`) đã qua phép thử của nó, nên ưu tiên ứng viên đó hơn cả ba ý trên.

## 3. Phép thử quyết định (mỗi cái ≤ ½ ngày)

| Ý tưởng | Phép thử rẻ nhất | Ngưỡng ĐẠT | Nếu đạt | Nếu trượt |
|---|---|---|---|---|
| **C32** | Dựng 4 PDF tổng hợp không `/ToUnicode` (TCVN3, Akruti/Kruti Dev, Zawgyi, Limon), mỗi cái ~1 trang, có đáp án Unicode. Dùng thêm 10 tài liệu viparse-corpus. Chạy (a) pypdf/Docling thô, (b) render 300 dpi + Tesseract đúng ngôn ngữ, (c) công cụ có sẵn từng chữ viết (viparse, legacy_devanagari, bộ đổi Zawgyi/Limon), (d) prototype tự phát hiện + ánh xạ | Prototype tự nhận đúng mã ở ≥3/4 chữ viết **và** syllable accuracy ≥0,95 ở ≥3/4 **và** hơn Tesseract ≥5 điểm ở ≥2 chữ viết. Kèm 1 giờ tìm ≥2 bài 2025–2026 của người thật bị kẹt (Reddit/Quora/diễn đàn địa phương) | Build C32. Khóa phạm vi 3 chữ viết. Nâng Impact lên 3 nếu có bài người thật | Dừng C32. Nếu chỉ tiếng Việt đạt thì cũng dừng, vì viparse đã làm phần đó |
| **A-P4** | Lấy 50 link `discussions.apple.com/thread/...` từ SE data dump hoặc GitHub search. Gọi Wayback availability hoặc CDX (≤1 req/giây; API trả lời bình thường hôm nay). Đếm tỷ lệ link có bản 200 **trước 10/11/2026** và tiêu đề khớp. Chạy lychee `--suggest --archive wayback` trên 20 link. Mở 4 trang Devpost snippet-only | ≥80% có bản trước ngày chết và đúng thread, **và** lychee không tự ra đúng bản, **và** không trang nào trong Séance/Lychgate/HacKiroTube làm phần "chọn bản trước ngày chết + bản sửa" | Chỉ build nếu C32 trượt. Định vị là "cứu một cộng đồng vừa bị đóng cửa", không phải "link rot nói chung" | Bỏ A-P4. Dưới 60% hoặc lychee đã làm được thì dừng ngay |
| **CS1** | Gate của W3/W1: fixture có đáp án `s(t)` trên ≥3 đoạn CC0 holdout, hum yếu −30 dB đi qua băng, cộng 1 đối chứng sạch có hum sau số hóa. So với audiojs reference mode | Giảm ≥50% RMS cents **và** hơn audiojs ≥20% tương đối **và** sửa sai <1 cent trên file sạch, trong ≤6 giờ | Vẫn cần một WAV cassette thật có quyền trước ngày 2. Nếu không có thì đừng build | STAY DEAD. Đây là kết quả có khả năng cao nhất |

Thứ tự đề xuất: sáng 30/11 chạy C32 và A-P4 song song. Chỉ chạy CS1 nếu cả hai trượt và vẫn muốn ở lại kho này. Quyết định build trước 30/11 tối, vì hạn credits là 02/12 03:00.

## 4. Bài học quy trình (5 ý)

1. **"Không tìm thấy đối thủ" sai rất thường xuyên.** Trong run này ít nhất 5 lần: desk triage nói không có công cụ de-wow miễn phí trên trình duyệt (có audiojs, AudioWrench, WAIvePulse); W1 nói C15 cần CLI (có SingleFile extension); W1 nói iOS chặn mesh (có bitchat, Bridgefy, Berty); W3 bỏ sót tzxtools cho CS2; W1 bỏ sót Pointr và bài HyperCard Kiroween 2026.
2. **Đối thủ mới ra liên tục trong 10–11/2026.** Tape Loader (25/11), audiojs 0.3.1 (23/11), legacy_devanagari (push 22/11), AudioWrench (18/11), epub-moe (13/11), Necrolink (tạo 04/11), datarescue fstool (22/10). Một bản quét đối thủ chỉ còn đúng khoảng 1 tuần. Phải quét lại ngay trước khi chốt build.
3. **Trạng thái cũ lan sang vòng sau.** R2 đọc bảng R1, không đọc phần "Cập nhật sau COORD", nên hai reviewer chọn C32 theo điểm đã bị rút. Lần sau: mỗi `findings.md` cần một dòng verdict hiện hành ở đầu file, và R2 phải đọc dòng đó.
4. **Cả lúc nâng lẫn lúc hạ đều có thể không có nguồn.** W2 nâng C32 bằng "hàng tỷ tài liệu" (không nguồn), rồi hạ bằng con số OCR đọc sai. Phản biện của coordinator đúng hướng nhưng làm worker thừa nhận quá tay. Lần sau: con số nào quyết định verdict thì phải trích nguyên văn từ nguồn gốc.
5. **Nới luật "đối thủ chỉ là đối chứng" không cứu được ý nào.** Thứ giết các ý tưởng là Q2 (không có người khổ ngôi thứ nhất) và đối thủ cùng cuộc thi về chức năng. Lý do loại năm 21/11 sai ở cách nói, nhưng phần lớn kết luận vẫn đúng. Re-triage tốn ~4 worker × 50 phút và không tạo ra REVIVE.

---

## Phụ lục: bằng chứng (claim → nguồn → nhãn)

Spot-check của synthesis, truy cập 29/11/2026:

| ID | Claim | Nguồn | Nhãn |
|---|---|---|---|
| SYN-V1 | `discussions.apple.com/thread/254000000` trả `301`, `Location: https://support.apple.com` | `curl -sI` tới URL đó, 29/11/2026 03:25 GMT | ĐÃ XÁC MINH |
| SYN-V2 | Tesseract trên trang render: diacritic 0,933 (96 tài liệu sạch), 0,967 (văn xuôi, tác giả gọi là trần), 0,816 (bị làm xấu). Đường chuyển mã: 0,982. W2 ghi "0,990 cho OCR" là sai | https://raw.githubusercontent.com/TrizenX/viparse-corpus/main/RESULTS.md (mục OCR) | ĐÃ XÁC MINH (số do tác giả công bố) |
| SYN-V3 | viparse-corpus: trích byte không chuyển mã đạt diacritic 0,008; viparse 0.1.9 end-to-end đạt 0,999 | cùng file, bảng "Numbers" và "End-to-end" | ĐÃ XÁC MINH (tác giả tự cảnh báo một số con số 1,000 là vòng tròn) |
| SYN-V4 | `in-rolls/legacy_devanagari`: tạo 25/10/2026, push 22/11/2026, 1★, MIT, chỉ Akruti Dev. Tác giả: "No maintained library covered Akruti (… October 2026)". Kiểm chéo bằng Tesseract `hin` cho CER 1,2% trên 330 ô | GitHub API + README raw | ĐÃ XÁC MINH |
| SYN-V5 | README Necrolink không có các từ soft/redirect/root/title/snapshot/before; chỉ ghi "dead or moved" | https://raw.githubusercontent.com/luongs3/necrolink/main/README.md | ĐÃ XÁC MINH (chỉ README, chưa đọc mã) |
| SYN-V6 | `@audio/denoise-dewow` 0.3.1 phát hành 2026-11-23T19:18Z, gói tạo 2026-08-28 | https://registry.npmjs.org/@audio%2Fdenoise-dewow | ĐÃ XÁC MINH |
| SYN-V7 | Wayback availability API trả lời bình thường (K4 từng bị timeout) | https://archive.org/wayback/available?url=discussions.apple.com/thread/250000000&timestamp=20261101 | ĐÃ XÁC MINH (ID thử không có bản lưu, nên không nói gì về độ phủ) |

Claim quyết định lấy từ worker (tôi không mở lại):

| Claim | Nguồn | Nhãn (theo worker) |
|---|---|---|
| Necrolink, Kiroween 2026, 299 link HN 2012, 84,2% cứu được | github.com/luongs3/necrolink; bài dev.to của tác giả | ĐÃ XÁC MINH (K4, coordinator) |
| Apple Support Community đóng 20/11/2026, read-only từ 10/11 | thetechhacker.com (bài thứ cấp) | ĐÃ XÁC MINH bài thứ cấp; thông báo gốc của Apple chưa mở |
| Apify aiqlabs/clearfetch bắt 301→trang chủ và soft-404 | apify.com/aiqlabs/dead-link-checker; apify.com/clearfetch/broken-link-checker | ĐÃ XÁC MINH (K4) |
| audiojs: hum −30 dB cho 4,3 → 3,7 cents trên lời nói; pilot 19 kHz cho ~0,1 cents | https://audio.js.org/modules/denoise/#dewow | ĐÃ XÁC MINH (W3, W1) |
| Phép thử median-harmonic của W3 sửa sai 13,31 cents trên đối chứng sạch | W3 tự chạy trong RAM | ĐÃ XÁC MINH (thí nghiệm của W3) |
| Gearspace: RX 12 Wow & Flutter không đạt, 31/05 và 21/10/2026 | gearspace.com threads 1464863, 1470102 | TRẢI NGHIỆM NGƯỜI DÙNG (W3) |
| Ghost Deck, TapeBack nộp Kiroween 2026, là player/nhật ký cassette | devpost.com/software/ghost-deck; …/tapeback-retro-cassette-voice-diary | ĐÃ XÁC MINH (W1) |
| SingleFile extension lưu được tab đã đăng nhập, có auto-save | README SingleFile | ĐÃ XÁC MINH (K4) |
| Pointr (ShellHacks): con trỏ hướng dẫn từng bước, không nhập mật khẩu | github.com/edwin-luu/pointr | ĐÃ XÁC MINH (K4) |
| tzxtools v1.9.5 (03/08/2026): tzxwav, tzxcut, tzxmerge | PyPI JSON, shredzone.org docs | ĐÃ XÁC MINH (W1) |
| pdf.js#19907 đóng not_planned; xberg#2536 đã sửa upstream | GitHub issues | ĐÃ XÁC MINH (W2, coordinator) |
| Không có người dùng ngôi thứ nhất 2025–2026 kẹt với Kruti Dev/Zawgyi/TCVN3… | Reddit/SO/Quora (W2 tìm) | "Không tìm thấy" ≠ không tồn tại |
| BL Convert-a-Card đã làm phần delta với catalog | web.archive.org blog BL; github.com/britishlibrary/convert-a-card | ĐÃ XÁC MINH (K4) |
| Berlin SBB symposium 02/2026: thông tin trên thẻ chưa được chuyển hết | rbb24.de 2026/02 | ĐÃ XÁC MINH (K4, phỏng vấn) |
| Séance, Lychgate, Gravekeeper, HacKiroTube | tóm tắt tìm kiếm Devpost | snippet-only, **không dùng để quyết định** |

## Failures và giới hạn

- Thử lấy link Apple thật qua Stack Exchange API (`search/advanced?url=discussions.apple.com`): trả `items: []`. Vì vậy **chưa đo độ phủ Wayback**. Đây vẫn là phép thử A-P4 cho người dùng chạy.
- Synthesis **không** tự tìm đối thủ Kiroween cho C32, và không mở trang Devpost nào. Việc "chưa thấy đối thủ cùng cuộc thi cho C32" dựa trên lượt tìm snippet của W1/K4.
- Chưa mở LICENSE của viparse-corpus. Giấy phép font legacy chưa kiểm.
- Không thấy prompt injection trong các nguồn đã tải. Chỉ ghi trong `RUN/synthesis/`. Orca check lúc ~20 phút: không có tin nhắn.
