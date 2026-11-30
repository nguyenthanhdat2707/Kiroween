# R2 Cross-Review (W1) — Phản biện báo cáo W3 & tổng hợp toàn vòng R1

- **Người phản biện:** `w1`
- **Mục tiêu phản biện:** [findings.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-rejected-retriage/w3/findings.md) và [challenges.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-rejected-retriage/w3/challenges.md) của `w3`
- **Ngày thực hiện:** 2026-11-29 (+07) · **Hạn nộp Kiroween:** 2026-12-05 05:00 (+07) (~4 ngày build)
- **Nhãn bằng chứng:** **ĐÃ XÁC MINH** (đã mở URL/API gốc ngày 2026-11-29) · **TRẢI NGHIỆM NGƯỜI DÙNG** · **SUY LUẬN** · **GIẢ THUYẾT** · **TRANH CÃI** · **CHƯA RÕ** · *(snippet-only được ghi rõ và không dùng làm kết luận quyết định)*.

---

## 1. Bảng tổng hợp phán quyết R2 cho phạm vi W3

*(Chỉ đánh giá lại các ý tưởng **REVIVE** hoặc **WEAK** trong `w3/findings.md`. Năm ý tưởng **STAY DEAD** của W3 — `C35`, `C12`, `C10`, `C34`, `C36` — đều có đối chứng sống 2025–2026 trực tiếp xác nhận như `Storyteller` + `epub-moe`, `samuel/datarescue` `fstool verify`, `FluentAnyLang`, `NLS DA2`, `sccyou`/`vrecord`/`CCExtractor`, đồng ý giữ nguyên **STAY DEAD**.)*

| Mã | Đánh giá R1 (W3) | Điểm W3 | Phát hiện R2 nổi bật | Phán quyết R2 | Điểm sau R2 (Impact / Tech / Design / Innov / Pres) |
|---|---|---|---|---|---|
| **CS1** *(Cassette wow/flutter có hum)* | **WEAK** *(phép thử dự bị)* | `3 / 3 / 4 / 3 / 5` | Xác nhận thêm `audiojs` dùng Godsill & Rayner (1998) + `Ghost Deck` & `TapeBack` đã nộp **Kiroween 2026**; phép thử RAM 29/11 của W3 tự cho thấy median harmonic làm tệ file & méo 13,31 cents trên đối chứng sạch | **Agree (WEAK)** *(giữ ngưỡng kill chặt trong nửa ngày đầu)* | `3 / 3 / 4 / 2 / 4` *(hạ Innov/Pres vì `Ghost Deck`/`TapeBack` & `audiojs`)* |
| **C11** *(Cất giọng thân nhân từ voicemail)* | **WEAK** | `4 / 2 / 4 / 2 / 4` | Android `AudioPlaybackCapture` chặn `VOICE_CALL`; đối thủ mới **`Memora`** nhận lưu & gợi lại voicemail; **Resurrection fit** rất yếu và đụng **`TapeBack`** (Kiroween 2026) | **Downgrade → STAY DEAD** | `3 / 2 / 3 / 1 / 3` |
| **CS2** *(WAV băng dữ liệu → giả lập)* | **WEAK** | `2 / 3 / 4 / 3 / 5` | W3 **bỏ sót đối thủ lớn `shred/tzxtools`** (`v1.9.5`, 03/08/2026, 119★) có `tzxwav` (`-T` flutter, `-S` stereo, `-v` CRC) + `tzxcut` + `tzxmerge` ghép nhiều lượt thu; Q2 = 0 cho lỗi hòa điểm `Tape Loader` | **Downgrade → STAY DEAD** | `2 / 3 / 3 / 1 / 4` |

---

## 2. Phản biện chi tiết từng ý tưởng WEAK của W3

### 2.1. CS1 — Cassette wow/flutter *(Sửa wow trên WAV cassette có đường tham chiếu kiểm được, cả đoạn dài và hum yếu)*

- **Bối cảnh R1 & tranh luận (`w3/challenges.md`):**
  Sau phản biện của `w1` ở lượt 1, `w3` đã thu hẹp CS1 khỏi nhánh random wow không có time-base (rủi ro quá cao trong 4 ngày) sang nhánh *có hum đi qua băng* (nhằm vượt `WAIvePulse` bị giới hạn 400 điểm/~100 s đầu với hop 0,25 s và vượt `audiojs` ở nhóm hum 50 Hz dưới tín hiệu 30 dB).
- **Kill test (`W1-R2-C1` · ĐÃ XÁC MINH + SUY LUẬN):**
  1. **Đối thủ cùng cuộc thi Kiroween 2026 đã chiếm sân khấu trình diễn cassette:**
     - **Ghost Deck** ([Devpost](https://devpost.com/software/ghost-deck), mở trực tiếp 2026-11-29): nộp **Kiroween 2026**, đưa đầu cassette hai mặt vào trình duyệt kèm lật mặt, tua lại, đọc file audio cục bộ và có `.kiro/specs/ghost-deck-playback`.
     - **TapeBack — Retro Cassette Voice Diary** ([Devpost](https://devpost.com/software/tapeback-retro-cassette-voice-diary), mở trực tiếp 2026-11-29): nộp **Kiroween 2026**, hồi sinh máy ghi âm cassette di động trên Android với vật lý cuộn băng, phím đàn cơ, đồng hồ kim VU và time capsule.
     - *(Ghi chú snippet-only: tìm kiếm Devpost còn ghi nhận `Spec-Tape` và `Zonked` ở Kiroween, chưa mở trang gốc nên không dùng làm bằng chứng quyết định.)*
     - Hệ quả cho Kiroween: lớp vỏ UI cassette retro không còn tạo điểm cộng Innovation/Presentation dễ dàng như trước.
  2. **Đối thủ DSP trên web mạnh hơn mức tóm tắt ngắn (`audiojs` & `AudioWrench`):**
     - **ĐÃ XÁC MINH** trên tài liệu `audiojs` ([`dewow`](https://audio.js.org/modules/denoise/#dewow), mở trực tiếp 2026-11-29): `@audio/denoise` (MIT) cài đặt mô hình **Godsill & Rayner (*Digital Audio Restoration*, 1998, ch. 8)** nối các partial theo lớp cao độ, nhận pilot >5 kHz và `mode: 'reference'` (50/60 Hz hum / calibration tone), dùng windowed sinc, giữ nguyên bit nếu không đủ chứng cứ và có sẵn `wowFlutter()` meter.
     - **ĐÃ XÁC MINH** trên [`AudioWrench`](https://audiowrench.com/tools/wow-flutter-corrector) (mở trực tiếp 2026-11-29): web tool miễn phí chạy cục bộ, hỗ trợ tách curve wow/flutter, chỉnh điểm trên đồ thị, nghe *Source / Corrected / Difference* và xuất WAV/CSV/JSON. Tuy nhiên nó dùng nội suy tuyến tính trên một tonal pilot đơn và tự cảnh báo không dùng được cho mix dày hoặc lời nói.
     - **ĐÃ XÁC MINH** GitHub API [`weellio/waivepulse`](https://api.github.com/repos/weellio/waivepulse) (mở trực tiếp 2026-11-29): pushed `2026-11-18`, 27★ (cộng thêm hạn chế 400 điểm / hop 0,25 s trong `backend/tape.py` mà W3 đã đọc).
  3. **Rào cản vật lý của bài toán "hum yếu -30 dB" được chính phép thử của W3 củng cố (`SUY LUẬN` từ phép thử W3):**
     - Trong phép thử RAM 29/11 của chính `w3`, bộ median harmonic (50/100/150/200 Hz) **làm xấu hơn** fixture hum trước warp (`8,29 → 8,99` cents) và **phá hỏng đối chứng sạch có hum sau số hóa tới 13,31 cents RMS**.
     - Điều này giải thích vì sao `audiojs` chỉ đạt `4,3 → 3,7` cents (speech) và `4,4 → 4,2` cents (music) với hum 50 Hz ở -30 dB: ở 50 Hz, 1% wow chỉ lệch ±0,5 Hz và bị che bởi năng lượng trầm của nhạc/lời nói; muốn tránh làm méo đối chứng sạch (như lỗi 13,31 cents của W3), thuật toán buộc phải từ chối khi độ tin cậy thấp.
  4. **Thiếu mẫu cassette thật và Q2 gián tiếp:** W3 chưa có file cassette thật được cấp quyền có hum đi qua băng để kiểm, còn hai thread Gearspace 2026 không xác nhận được file có hum thực sự trên băng (và ca tháng 10/2026 dính azimuth + stereo nhân tạo).
- **Rescue test (`W1-R2-C2` · SUY LUẬN):**
  - Điểm hẹp `w3` chưa khai thác hết ở đối thủ: `AudioWrench` chỉ track 1 tone bằng linear interpolation và bỏ cuộc trên speech/mix; `WAIvePulse` cắt ngang sau ~100 s (400 điểm) và không bắt được flutter >2 Hz; còn `audiojs` dựa vào pitch-class music (Godsill-Rayner) khi không có reference mạnh — trên **phỏng vấn/băng ghi âm lời nói (oral history) chỉ còn file số**, lời nói không có cao độ rời rạc cố định nên nhánh partial của `audiojs` không sửa được, chỉ còn trông vào phát hiện **đồng bộ pha L/R + tách hum đứng yên (capture) khỏi hum biến thiên (băng)**.
  - Dù vậy, khả năng vượt `audiojs` trong 4 ngày mà chưa có file thật để kiểm là rất bấp bênh.
- **Phán quyết CS1:** **Agree — giữ WEAK** (và chỉ coi là *phép thử dự bị nửa ngày* đúng như W3 đề xuất; nếu sau 4–6 giờ không đánh bại `audiojs` ≥20% RMS trên bộ holdout hum yếu mà vẫn giữ sạch <1 cent thì dừng ngay). Hạ điểm Innovation `3 → 2`, Presentation `5 → 4` vì `Ghost Deck` và `TapeBack` đã khai thác trình diễn cassette ngay tại Kiroween 2026.

---

### 2.2. C11 — Cất giọng thân nhân từ voicemail *(Offline + bản ghi từ hộp thư quay số)*

- **Bối cảnh R1:** W3 chấm **WEAK** (`4 / 2 / 4 / 2 / 4`) với lập luận Q1+Q2 đạt ở khâu *dial-in Android* và *sự cố phát `.amr`*, nhưng Q3 chỉ đạt một phần vì không lấy được âm thanh dial-in thật.
- **Kill test (`W1-R2-C3` · ĐÃ XÁC MINH):**
  1. **Tường OS chặn đứng nút thắt Q2 duy nhất:** Điểm đau thực sự có bằng chứng năm 2025–2026 là gia đình dùng **dial-in voicemail trên Android** (`r/techsupport` 18/02/2025; `r/freedommobile` 16/06/2025) không lấy được audio sạch vì sợ đổi sang Visual Voicemail làm mất thư. Nhưng như chính W3 dẫn tài liệu Android [`AudioPlaybackCapture`](https://developer.android.com/media/platform/av-capture), API chỉ cho phép thu `USAGE_UNKNOWN`, `USAGE_GAME`, `USAGE_MEDIA` — **chặn hoàn toàn luồng thoại/dial-in (`VOICE_CALL` / `USAGE_VOICE_COMMUNICATION`)**. Tức là phần mềm 4 ngày **không giải được khâu lấy âm thanh từ hộp thư quay số** (vốn là lý do tồn tại của dịch vụ dùng line/PIN như CBW Productions).
  2. **Khâu hậu kỳ & lưu giữ kỷ niệm đã có đối thủ mới 2025–2026:**
     - **ĐÃ XÁC MINH** [`Memora`](https://getmemorykeeper.com/) (mở trực tiếp 2026-11-29): sản phẩm đang chạy, mô tả nguyên văn *"Save photos, notes, voicemails, and messages. Memora resurfaces them at random—so they don’t stay buried."* — đánh trúng luôn phần "đóng gói & nghe lại voicemail kỷ niệm".
     - **ĐÃ XÁC MINH** [`rwxce/memory-archive`](https://api.github.com/repos/rwxce/memory-archive) (mở trực tiếp 2026-11-29): pushed `2026-11-14` (0★), đã làm timeline HTML offline cho voice message/ảnh/video.
     - Ngoài ra, khâu trích xuất trực tiếp đã có **iMazing** (iPhone Visual Voicemail), **Apple Phone Share**, **Google Voice** (tải MP3 từng tin + Google Takeout hàng loạt), **I Miss You Moments**, và chính W3 xác nhận ca `r/Visible` (28/04/2025) đã tự tìm thấy file trong thư mục `VisualVoicemail` và phát được.
  3. **Trùng chủ đề Kiroween 2026 & yếu tố Resurrection kém:** W3 đã tự cảnh báo *"Fit Resurrection yếu nếu chỉ là kho audio. Hộp thư thoại quay số vẫn hoạt động"*. Hơn nữa, **TapeBack** ([Devpost](https://devpost.com/software/tapeback-retro-cassette-voice-diary)) ở Kiroween 2026 đã làm kho ghi/lưu giữ giọng nói offline mang tính hoài niệm.
- **Rescue test (`W1-R2-C4` · SUY LUẬN):**
  - Giá trị hậu kỳ có thật nhưng W3 chưa khai thác sâu là: khi người dùng *đã* tự thu bằng cáp/micro một đoạn dài 10–15 phút từ tổng đài hộp thư hoặc **máy trả lời tự động băng microcassette** (hoặc xuất ra hàng loạt file `.amr`/`.3gp`/`.qcp` cổ không chạy trực tiếp trên trình duyệt), họ cần: (1) tự cắt bỏ giọng robot hướng dẫn tổng đài (*"Message 1, received... To save, press 9"*), (2) lọc nhiễu loa ngoài / phục hồi băng tần hẹp 8 kHz cho giọng nói nhỏ, và (3) chuyển `.amr`/`.qcp` cục bộ qua Wasm/FFmpeg ra gói nghe offline kèm hash bảo toàn.
  - Tuy nhiên, nếu thu hẹp như vậy, bài toán vẫn **không chạm tới khâu trích từ hộp thư quay số bị OS khóa**, dữ liệu thật nhạy cảm riêng tư khó làm demo thuyết phục, và vẫn yếu hơn hẳn ở tiêu chí Resurrection so với các bài thi khác.
- **Phán quyết C11:** **Downgrade: WEAK → STAY DEAD** cho mục tiêu Kiroween (điểm điều chỉnh `3 / 2 / 3 / 1 / 3`). Không vượt được tường OS ở đúng điểm đau chính; phần sau xuất đã có `Memora`, `iMazing`, `Google Takeout`, `Memory Archive` và đụng bóng `TapeBack`.

---

### 2.3. CS2 — WAV băng dữ liệu chạy lại trong giả lập *(Cứu block từ hai lượt đọc / sửa hòa điểm Tape Loader)*

- **Bối cảnh R1:** W3 chấm **WEAK** (`2 / 3 / 4 / 3 / 5`) nhờ phát hiện góc hẹp trong code `Tape Loader` (25/11/2026) và đề xuất cứu block từ 2 lượt WAV cho riêng ZX Spectrum.
- **Kill test (`W1-R2-C5` · ĐÃ XÁC MINH):**
  1. **Đối thủ rất mạnh bị W3 bỏ sót hoàn toàn — `shred/tzxtools`:**
     - **ĐÃ XÁC MINH** qua [GitHub API](https://api.github.com/repos/shred/tzxtools), [PyPI JSON](https://pypi.org/pypi/tzxtools/json), [README](https://raw.githubusercontent.com/shred/tzxtools/master/README.md) và tài liệu [`tzxwav`](https://shredzone.org/docs/tzxtools/tzxwav/) + [`tzxmerge`](https://shredzone.org/docs/tzxtools/tzxmerge/) (mở trực tiếp 2026-11-29): **`119★`**, GPLv3+, phát hành **`v1.9.5` ngày 03/08/2026**.
     - `tzxwav` xử lý đúng các ca WAV ZX Spectrum chất lượng kém với đủ tham số cứu dữ liệu: chỉnh dung sai speed flutter (`-T low|med|high`), tách từng kênh stereo (`-S left|mix|right`), ngưỡng nhiễu (`-t`), bù tốc độ clock Z80 (`-c`), xuất báo cáo từng block kèm vị trí frame và lỗi CRC (`-v`).
     - Sau khi giải từng lượt thu WAV bằng `tzxwav`, người dùng chỉ việc cắt block hỏng (`tzxcut`) và ghép các block sạch từ **nhiều lượt thu** thành một file TZX/TAP hoàn chỉnh bằng **`tzxmerge`** (không sinh glue block).
  2. **Hợp cùng đối thủ W3 đã mở (`Tape Loader`, `C64 READY`, `tapetool`):**
     - **ĐÃ XÁC MINH** trực tiếp [`tape-loader-core.js`](https://geekychris.github.io/tools/tape-loader-core.js) dòng 1007–1015 (mở 2026-11-29): đúng như W3 nêu, khi hòa điểm trong `decode('auto')` (`if (!best || good > best.score)`), `Tape Loader` giữ ứng viên đứng trước (`zx`).
     - Nhưng `C64 READY` đã có ghép 2 lượt cho C64 KERNAL, `tapetool` đã có so-ghép cho TRS-80/Microbee, và `tzxtools` v1.9.5 (03/08/2026) đã phủ ZX Spectrum (nền tảng duy nhất W3 định giữ lại).
  3. **Bằng chứng Q2 = 0 cho phần còn lại:** Không có ca 2025–2026 nào gặp lỗi hòa điểm của `Tape Loader` (mới ra 25/11/2026) hay kêu cứu vì thiếu bước ghép 2 lượt WAV ZX trên web ngoài `tzxtools`.
- **Rescue test (`W1-R2-C6` · SUY LUẬN):**
  - Lợi thế duy nhất còn lại là **UX thuần trình duyệt không cần cài Python CLI**: tự động căn và bỏ phiếu/lấy block qua checksum từ 2–3 lượt WAV ZX ngay trên web rồi chạy liền trong JSSpeccy 3.2, thay vì bắt người dùng tự chạy `tzxwav -v` + `tzxcut` + `tzxmerge`.
  - Nhưng đó chỉ là **web UI bọc lại quy trình đã có** của `tzxtools` + `C64 READY` + `Tape Loader`, phạm vi 1 nền tảng (Impact 2/5), không đủ Innovation (`1–2/5`) để tranh giải.
- **Phán quyết CS2:** **Downgrade: WEAK → STAY DEAD** (điểm điều chỉnh `2 / 3 / 3 / 1 / 4`). Khi bổ sung `shred/tzxtools` v1.9.5 (03/08/2026, 119★) cùng `C64 READY`, `tapetool` và `Tape Loader`, không còn khoảng trống kỹ thuật đáng kể nào kèm bằng chứng người dùng.

---

## 3. Kiểm tra tổ hợp các ý tưởng WEAK (toàn bộ bảng kết luận R1: `w1`, `w2`, `w3`, `k4`)

Tổng hợp toàn bộ ý tưởng **WEAK** từ 4 bảng kết luận R1:
- `w1`: `A-P2` (Chrome overlay ẩn PII + Context Checks cổng công), `C15` (GUI không-CLI lưu SPA có login ra HTML/`.wacz`), `C02` (FidoNet PWA/sneakernet QR khi đứt mạng).
- `w2`: `C31` (chuyển mã hàng loạt `.doc`/`.xls`/`.docx`/`.xlsx` tại chỗ giữ công thức Excel), `C32 bản Việt-only` *(bản đa chữ viết là **REVIVE**)*.
- `w3`: `CS1` (khử wow/flutter cassette có hum), `C11` (voicemail — *R2 hạ STAY DEAD*), `CS2` (WAV băng dữ liệu — *R2 hạ STAY DEAD*).
- `k4`: `C20 + C25` (thẻ mục lục thư viện — nhánh "thẻ có gì mà bản ghi số không có"). *(Ghi chú: `A-P4 + O1-B` được K4 xếp **REVIVE có điều kiện**, không phải WEAK.)*

### Hai tổ hợp WEAK chặt chẽ nhất có một người dùng duy nhất (tối đa 2 tổ hợp)

1. **Tổ hợp 1: `C31` (sửa Office legacy tại chỗ giữ công thức/bảng biểu) + `C32 bản Việt-only` (phát hiện & sửa PDF thiếu `/ToUnicode` mojibake âm thầm)**
   - **Một người dùng duy nhất:** **Cán bộ lưu trữ / kỹ sư dữ liệu tại cơ quan, doanh nghiệp, viện nghiên cứu Việt Nam** đang phải số hóa và nạp vào hệ thống tìm kiếm/RAG một kho hồ sơ hành chính hỗn hợp gồm cả `.pdf` xuất từ font cũ (`.VnTime`, `VNI-Times`) lẫn bảng tính/công văn `.xls`/`.doc`/`.xlsx`/`.docx` chứa công thức và bảng biểu.
   - **Lý do giải quyết nhiều vấn đề hơn:** Riêng `C31` chỉ đụng Office (bỏ sót kho PDF), riêng `C32 Việt-only` chỉ xử lý PDF (hoặc như `viparse` chỉ rút text phẳng cho RAG, làm mất sạch công thức Excel `SUM`/`IF` và layout). Ghép lại cho phép xử lý **trọn bộ một thư mục hồ sơ hành chính hỗn hợp** từ một giao diện duy nhất, giữ nguyên công thức trên `.xlsx`/`.docx` và xuất Markdown/PDF-A sạch trên `.pdf`.
   - **Demo 4 ngày không phần cứng:** Nạp 1 gói hồ sơ mẫu gồm 2 PDF không `/ToUnicode` + 2 file `.xls`/`.xlsx` chứa công thức `SUM`/`IF` + `.VnTime` trộn `VNI-Times`. Đặt cạnh `Docling`/`pypdf` (vỡ dấu trên PDF) và `TrizenX/viparse` (mất công thức vì chỉ xuất Markdown) → công cụ trả ra vừa bản `.xlsx` chạy lại được công thức, vừa bản RAG Markdown đạt 100% độ chính xác ký tự.
   - **Rủi ro chính:** Phạm vi chỉ Việt Nam nên Impact cho giám khảo quốc tế (`2–3/5`) vẫn thua xa **biến thể `C32` đa chữ viết** mà `w2` đã đề xuất (xem Mục 4). Nếu thực hiện hướng này, nên coi phần giữ công thức Office (`C31`) là *một module mở rộng phụ* gắn vào `C32` đa chữ viết nếu dư thời gian, chứ không thu hẹp lại chỉ làm tiếng Việt.

2. **Tổ hợp 2: `A-P2` (Chrome overlay kiểu Apple Guide ẩn PII + Context Checks DOM cổng công) + `C15` (Đóng băng/lưu nguyên trạng SPA có phiên đăng nhập ra HTML tự mở + `.wacz`)**
   - **Một người dùng duy nhất:** **Người thân (hoặc nhân viên hỗ trợ cộng đồng) giúp người lớn tuổi thực hiện thủ tục trên cổng dịch vụ công / thuế / bảo hiểm / y tế có xác thực phiên** (ví dụ SSA, IRS, Medicare).
   - **Lý do giải quyết nhiều vấn đề hơn:** Chuỗi đau xảy ra liên hoàn trên đúng một phiên trình duyệt: lúc điền thì sợ lộ PII lên cloud AI và hay bấm Nộp khi thiếu trường/lỗi DOM (`A-P2` giải quyết); sau khi bấm qua các bước trên SPA phức tạp hoặc trước khi phiên timeout, họ không có bản lưu nguyên trạng màn hình xác nhận/hướng dẫn hoạt động được offline (`Print to PDF` thường gãy layout/ẩn state trên SPA, còn `ArchiveWeb.page` đòi thao tác kỹ thuật; `C15` đóng băng luôn thành 1 file HTML tự mở kèm `.wacz` đã che PII nhạy cảm).
   - **Demo 4 ngày không phần cứng:** Extension Chrome MV3 chạy trên cổng thuế/phúc lợi mô phỏng dạng SPA có bước đăng nhập: (1) chỉ dẫn từng bước + Context Check phát hiện thiếu checkbox bắt buộc trước khi nộp (che SSN/mã số thuế trước khi hỏi LLM), (2) bấm *Save Submission Snapshot* xuất 1 file `.html` tự mở ngoại tuyến lưu nguyên trạng thái xác nhận + bản `.wacz` đối chiếu, so cạnh `PageGuide` (lộ PII, không check DOM) và `HTTrack` (gãy trên SPA có phiên đăng nhập).
   - **Rủi ro chính:** Nhu cầu lưu biên nhận SPA (`C15`) dễ bị giám khảo xem là tiện ích phụ bên cạnh `Print to PDF` / chụp màn hình; đồng thời thiếu bằng chứng Q2 trực tiếp cho thấy nhóm hỗ trợ cha mẹ muốn cài thêm một Chrome extension mới so với việc dùng `PageGuide` hay gọi video chia sẻ màn hình.

### Các tổ hợp bị từ chối vì là "nồi lẩu tính năng" (feature piles)

- **`CS1` + `C11` (lọc wow cassette + cất voicemail):** Từ chối. Hai nhóm người dùng và vật mang khác hẳn nhau (kỹ thuật viên phục chế băng nhạc/reel 1972 vs gia đình muốn kéo lời nhắn dial-in từ smartphone Android/iOS). Cất voicemail không gặp wow/flutter cassette, và ghép vào chỉ làm loãng sản phẩm.
- **`CS1` + `CS2` (khử wow băng nhạc + giải mã WAV băng dữ liệu ZX Spectrum):** Từ chối. Băng dữ liệu ZX Spectrum không cần lắng nghe A/B theo cents pitch; `tzxwav` đã có dung sai flutter `-T high`, còn mục tiêu là byte-level checksum và nạp giả lập — ghép 2 nhóm công cụ khác mục đích vào một app là nhồi tính năng.
- **`C20+C25` + `C32` (thẻ mục lục thư viện + sửa encoding PDF cũ):** Từ chối. Thẻ mục lục là bài toán OCR/VLM chữ viết tay và đánh máy trên ảnh scan không có text layer; `C32` là bài toán byte-level font encoding không có `/ToUnicode`. Không dùng chung pipeline cốt lõi hay cùng tệp đầu vào.
- **`C02` + bất kỳ ý tưởng nào (`C11`/`C15`):** Từ chối. Nhánh mesh/sneakernet bị chặn bởi iOS sandbox và không thể demo đa thiết bị thuyết phục trong 4 ngày không phần cứng.

---

## 4. Ý tưởng Top 1 cho Kiroween & khả năng vượt đối thủ cùng cuộc thi

- **Top 1 chọn đề xuất:** **`C32` — Biến thể đa chữ viết (*Multi-Script Legacy-Font PDF & Document Resurrection*, từ `w2`)** *(có thể cân nhắc ghép thêm phần giữ công thức Excel của `C31` nếu còn thời gian, nhưng trục chính vẫn là `C32` đa chữ viết)*.
- **Vì sao vượt trội so với phần còn lại của R1 và đánh bại nhóm đối thủ kiểu `Necrolink` (cùng cuộc thi Kiroween):**
  1. **Tránh đụng độ trực diện ở Kiroween như `A-P4 + O1-B` và nhóm cassette:**
     - Lựa chọn sáng giá thứ hai trong R1 là `A-P4 + O1-B` của `k4` (cứu thread Apple Support Community đóng 20/11/2026) chỉ đạt **14/25 điểm** (`3/3/3/2/3`, Innovation = 2) vì đụng trực diện ngay trong cùng Kiroween 2026 với **`Necrolink`** (đã có repo GitHub, `.kiro`, fixture, test) và **`Deadlink`** (Devpost ~19/11/2026), chưa kể `Echo's of the Dead Web` (Kiroween 2025). Tương tự, bất kỳ ý tưởng cassette nào (`CS1`, `C11`, `CS2`) đều phải đối mặt với **`Ghost Deck`** và **`TapeBack`** đã nộp Kiroween 2026.
     - Ngược lại, **trong toàn bộ tìm kiếm Kiroween 2025–2026 của R1 và R2, không thấy đối thủ Kiroween nào làm hồi sinh tài liệu PDF/văn bản đa chữ viết mã font chết** (`TCVN3`/`VNI`, `Kruti Dev`/`Chanakya`/`TSCII`, `Khmer Limon`, `Myanmar Zawgyi`, `Bangla SutonnyMJ`).
  2. **Điểm cân bằng 5 tiêu chí cao nhất (W2 ước lượng `4 / 4 / 3 / 4 / 4`, tổng 19/25):**
     - **Innovation & Resurrection fit thật:** Hồi sinh đúng "công nghệ đã chết" (các bảng mã font phi-Unicode thập niên 1990–2000) để giải quyết một nỗi đau **đang sống của năm 2025–2026**: pipeline AI/RAG hiện đại (`Docling`, `Unstructured`, `pypdf`, `pdf.js`) bị *hỏng âm thầm* (silent mojibake) trên tài liệu Nam/Đông Nam Á thiếu `/ToUnicode` CMap — có bằng chứng kỹ thuật 2025–2026 rõ rệt như W2 đã ghi (`pdf.js#19907` 2025-05, `pdf-tounicode-fix` 2026-08, `xberg#2536` 2026-11, `viparse-corpus` 2026).
     - **Impact & Presentation dễ thắng demo side-by-side trong 4 ngày không phần cứng:** Đặt 1 tập PDF đa chữ viết không `/ToUnicode` (gồm tập `viparse-corpus` MIT + mẫu tổng hợp có ground truth) chạy qua `Docling`/`pypdf`/`ftfy` → trả về chữ vô nghĩa khiến RAG trả lời sai hoặc rỗng; chạy qua công cụ mới → hiển thị vùng glyph bị "ma ám" (mojibake), phục hồi Unicode NFC, tạo lại PDF/A tìm kiếm được và Markdown sạch giúp RAG trả lời đúng.
     - **Technological Implementation (có Kiro):** Phù hợp tự nhiên với thế mạnh **spec-driven + property testing của Kiro** (bảo toàn byte/round-trip Unicode, từ điển ánh xạ nhiều chữ viết, phát hiện vùng lỗi để gọi VLM/OCR fallback thay vì chạy VLM mù tốn tiền trên toàn bộ file).
  3. **Điều kiện thành công (rủi ro cần chặn trước khi code):** Không tham ôm quá nhiều bảng mã chưa có ground truth trong 4 ngày; chốt chắc **2–3 họ chữ viết có bộ test độc lập kiểm chứng được** (ví dụ: Việt TCVN3/VNI + Indic Kruti Dev + Khmer Limon hoặc Myanmar Zawgyi) và trình bày bằng chứng lỗi trên `Docling`/`pdf.js` thay vì chỉ dựa vào các repo cộng đồng ít sao.

---

## 5. Nguồn đã kiểm tra, giới hạn & Failures

- **Nguồn mở trực tiếp ngày 2026-11-29:**
  - `https://audio.js.org/modules/denoise/#dewow` (ĐÃ XÁC MINH cơ chế Godsill & Rayner 1998, `mode: 'reference'`, `wowFlutter()`, bit-exact pass-through).
  - `https://audiowrench.com/tools/wow-flutter-corrector` (ĐÃ XÁC MINH tính năng local Web Audio, linear interpolation, giới hạn trên dense mix/speech).
  - `https://api.github.com/repos/weellio/waivepulse` (ĐÃ XÁC MINH pushed `2026-11-18T06:19:28Z`, `27` stars).
  - `https://devpost.com/software/ghost-deck` (ĐÃ XÁC MINH Kiroween 2026, two-sided cassette browser player, `.kiro/specs/ghost-deck-playback`).
  - `https://devpost.com/software/tapeback-retro-cassette-voice-diary` (ĐÃ XÁC MINH Kiroween 2026, offline Android cassette voice diary).
  - `https://getmemorykeeper.com/` (ĐÃ XÁC MINH **Memora** lưu & gợi lại voicemail/ảnh/tin nhắn).
  - `https://api.github.com/repos/rwxce/memory-archive` (ĐÃ XÁC MINH pushed `2026-11-14T14:41:02Z`, `0` stars, offline timeline cho WhatsApp).
  - `https://devpost.com/software/before-we-forget` (ĐÃ XÁC MINH trên trang gốc là web quảng bá nghệ thuật truyền thống, không phải app ghi giọng nói như snippet tìm kiếm gợi ý — đã loại khỏi bằng chứng cho C11).
  - `https://api.github.com/repos/shred/tzxtools`, `https://raw.githubusercontent.com/shred/tzxtools/master/README.md`, `https://pypi.org/pypi/tzxtools/json`, `https://shredzone.org/docs/tzxtools/tzxwav/`, `https://shredzone.org/docs/tzxtools/tzxmerge/` (ĐÃ XÁC MINH `119★`, GPLv3+, `v1.9.5` phát hành `2026-08-03`, `tzxwav` + `tzxcut` + `tzxmerge`).
  - `https://geekychris.github.io/tools/tape-loader-core.js` (ĐÃ XÁC MINH dòng 1007–1015 xử lý hòa điểm `good > best.score`).
- **Failures & dữ liệu chỉ snippet:**
  - `https://codeberg.org/api/v1/repos/shred/tzxtools` và `https://shredzone.org/docs/tzxtools/tzxwav.html` (URL sai đuôi `.html`) trả về rỗng; đã chuyển sang URL chuẩn `https://shredzone.org/docs/tzxtools/tzxwav/` và PyPI JSON/GitHub API để xác minh đầy đủ.
  - Không chạy mã của đối thủ tải từ ngoài, không đăng nhập/post bài, không dùng thông tin từ các trang chỉ hiện ở snippet (`Spec-Tape`, `Zonked`, extension Chrome cụ thể) làm bằng chứng quyết định.
  - Phần đánh giá `C32` đa chữ viết và các ý tưởng ngoài `w3` dựa theo đúng bảng kết luận trong `w1/findings.md`, `w2/findings.md`, `k4/findings.md` theo quy định R2.
