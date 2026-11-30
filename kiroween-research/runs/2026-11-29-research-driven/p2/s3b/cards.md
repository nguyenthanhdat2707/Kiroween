# P2 S3 — Cards s3b (6 item)

Người viết: s3b (Claude Sonnet 5.5, Orca worker task_2674d0c488c2). Ngày: 2026-11-29. Thời gian: ~45 phút.
Nguồn nền: `RUN/w1/findings.md` (W1-O1, O3, O4, O5), `RUN/w4/findings.md` (W4-O2), `RUN/d1/catalog.md` (D1-017..019), `RUN/d2` (D2-022), `RUN/e4` (E4-006).
Claim ID: `S3B-C<k>`. Nhãn: ĐÃ XÁC MINH / TRẢI NGHIỆM NGƯỜI DÙNG / SUY LUẬN / GIẢ THUYẾT / TRANH CÃI / CHƯA RÕ.

**Lưu ý phương pháp (trung thực):** trong khung 45 phút tôi **không** mở lại các PDF Wobbrock/Bilmes/Gajos mà W1 đã đánh dấu ĐÃ XÁC MINH; tôi tái sử dụng con số của W1 và ghi "theo W1". Những gì tôi tự mở hôm nay: abstract PubMed (efetch) của Gandolfi 2017, Shih 2016, Otte 2016; GitHub API (olli, project-gameface, parrot.py, mermaid, tìm `edgewrite`, `mycin`); trang Devpost ELIZA EXHUMED và tìm kiếm Devpost `kiroween + {voice, accessibility, parkinson, joystick, tutor, expert}`; các kết quả tìm kiếm web (đánh dấu "snippet" khi chỉ thấy qua tìm kiếm). Chưa tìm được trang chính thức Kiroween **2026** gallery; tìm Devpost trả về chủ yếu dự án 2025.

## Tóm tắt verdict

| Card | Verdict | Lý do chính (1 dòng) |
|---|---|---|
| S3B-1 Vocal Joystick / VoiceDraw web | **CONDITIONAL** | Khoảng trống thật (không công cụ maintained cho điều khiển liên tục bằng nguyên âm); điều kiện: formant/vowel classifier trên micro laptop đạt ≥85% 4 hướng trong 1 buổi spike |
| S3B-2 SUPPLE++ web re-synthesizer | **WEAK** | Va thẳng vào "accessibility overlay" (bị cộng đồng a11y phản đối) + Google NAI 2026; khó demo đáng tin trên web thật trong 4 ngày |
| S3B-3 EdgeWrite gamepad (+ Bell glove) | **CONDITIONAL (yếu)** | Không có bản web/gamepad maintained; nhưng beneficiary yếu và Microsoft đang làm bàn phím gamepad mới; điều kiện: tìm ≥3 lời kể ngôi thứ nhất người dùng joystick xe lăn/tay cầm cần gõ chữ |
| S3B-4 PLUMB/AudioGraf → Mermaid sonified | **CONDITIONAL** | Gap hẹp (olli-diagram có nền), nhưng nhu cầu có bằng chứng (TADA n=15, issue Mermaid); điều kiện: demo khác biệt rõ so với đọc mã Mermaid thô |
| S3B-5 Kinect/TeleWii PD balance → webcam | **WEAK** | Hiệu ứng nhỏ, bằng chứng low-certainty (Cochrane 2016); đụng vùng y tế (claim điều trị); Kinect thực sự chết nhưng webcam+MediaPipe rehab đã đông |
| S3B-6 MYCIN (+ Keller PSI LLM) | **WEAK** (MYCIN) / **DEAD** (PSI) | MYCIN-vs-LLM lặp lại mô thức ELIZA EXHUMED (đã thắng giải Kiroween 2025); PSI thiếu gap và người hưởng lợi |

Xếp hạng nội bộ: S3B-1 > S3B-4 > S3B-3 > S3B-2 > S3B-6 > S3B-5.

---

### S3B-1 · Vocal Joystick / VoiceDraw → web app (P1:W1-O1)

- **Research:** Bilmes et al. 2005 (HLT/EMNLP, aclanthology H05-1125); Harada, Wobbrock, Landay 2007 VoiceDraw (ASSETS '07); Harada et al. 2009 longitudinal (CHI '09). Maturity research **M2–M3** (theo W1). Số chính (theo W1, ĐÃ XÁC MINH bởi W1, tôi chưa mở lại): CHI'09 n=9 hoàn thành (5 MI, 4 NMI), 10 buổi; NMI 1.64 bits/s, MI 1.17 bits/s, chuột baseline 3.9–6.2 bits/s → **chậm hơn chuột ~3–5 lần** (S3B-C1, SUY LUẬN từ số W1). VoiceDraw: 1 họa sĩ khuyết tật (case study) — n=1 cho kết quả "3 giờ vs ~9 giờ ước tính"; con số 9 giờ là **ước tính**, không phải đo đối chứng (S3B-C2, SUY LUẬN từ mô tả W1). Replication độc lập: **không tìm thấy** (tìm web "vocal joystick vowel cursor open source"; kết quả chỉ là tin 2005–2009: washington.edu news, Scientific American podcast, Computerworld). Một bình luận blog UNC 2007 mong phần mềm được phát hành miễn phí; không có xác nhận đã phát hành (snippet, https://www.cs.unc.edu/~gb/blog/2007/10/10/vocal-joystick-uses-voice-to-surf-the-internet/).
- **"Dead" thật không?** Có, với mức chứng cứ trung bình: không thấy repo/tải về công khai của engine VJ; mọi nguồn dừng ở 2009–2011 (CHƯA RÕ về giấy phép engine gốc). Kế thừa gần nhất:
  - **Parrot.PY** (`chaosparrot/parrot.py`, MIT, 166★, push 2026-11-22 — ĐÃ XÁC MINH GitHub API 2026-11-29): điều khiển máy tính/game bằng **tiếng động rời rạc** (pop, hiss, "f" để scroll) — phân loại âm thanh rời rạc, không phải điều khiển hướng liên tục bằng âm sắc nguyên âm (snippet README tryout bundle). Đây là đối thủ sống gần nhất và cộng đồng người dùng thật (gamer khuyết tật) — làm yếu "chưa ai làm", nhưng không lấp phần continuous 2D.
  - **Google Project Gameface** (`google/project-gameface`, Apache-2.0, 631★, **archived**, push cuối 2024-08-30 — ĐÃ XÁC MINH GitHub API). Tức đối thủ mà W1 nêu là "mạnh nhất" chính nó đã bị lưu trữ (có thể chuyển sang repo/SDK khác của Google; CHƯA RÕ). **Tracky Mouse** (MIT, webcam head tracking, trackymouse.js.org) còn sống.
  - **Talon Voice**: lệnh rời rạc + tiếng ồn + eye tracker (theo W1).
- **Problem & beneficiaries:** người không dùng được tay **và** không dùng được head/face tracking tốt (liệt cổ/cơ mặt, nằm ngửa, ánh sáng kém), cần điều khiển liên tục (vẽ, kéo, game). Quy mô CHƯA RÕ. Người hưởng lợi ngôi thứ nhất: **không tìm thấy** lời kể cụ thể đòi "vowel joystick" trong thời gian có (đã tìm web; chưa tìm Reddit r/disability, Talon Slack — không truy cập được). Cộng đồng Parrot.PY/Talon tồn tại là bằng chứng gián tiếp có người dùng điều khiển bằng âm thanh (SUY LUẬN).
- **Practice status:** M0–M1 cho continuous vowel control; M4 cho điều khiển âm thanh rời rạc (Parrot.PY, Talon).
- **Why the gap exists:** (theo W1, trích PDF) engine C++/HMM gắn driver Windows, cài thủ công; bộ nguyên âm cố định xung đột phương ngữ; mỏi thanh quản; thiếu phản hồi độ tin cậy. Thêm SUY LUẬN của tôi: throughput 1.17 bits/s là quá chậm cho WIMP thường nên chỉ có giá trị khi người dùng **không có** lựa chọn nào khác → thị trường nhỏ, khó nuôi dự án nghiên cứu.
- **What changed:** Web Audio `AudioWorklet` + phân tích phổ/LPC trong JS/WASM, không cần cài; hiệu chỉnh nguyên âm cá nhân bằng k-NN/nhỏ ML trên vài giây mẫu (SUY LUẬN — kỹ thuật chuẩn, chưa đo trên micro laptop).
- **Resurrection fit:** trung thực, cao: nghiên cứu UW 2005–2011, engine không còn phát hành, nay chạy trong trình duyệt. Câu chuyện "dead research prototype" rõ hơn "dead product" nhưng vẫn hợp Resurrection.
- **4-day PoC:** web app (1) hiệu chỉnh 4 nguyên âm của người dùng (~20 s) với radar độ tin cậy; (2) chế độ con trỏ/vẽ (VoiceDraw canvas); (3) bài Fitts 2D tích hợp, xuất bits/s. Tái sử dụng: thuật toán pitch YIN (công khai), Web Audio API. Không dùng code VJ gốc.
  - **Tiêu chí falsifiable:** trên laptop phổ thông, phòng yên tĩnh, ≥85% phân loại đúng 4 hướng theo khung 20 ms sau hiệu chỉnh ≤30 s; độ trễ âm→chuyển động ≤100 ms; 1 người thử đạt ≥0.8 bits/s sau 15 phút (thấp hơn số CHI'09 vì không có huấn luyện 10 buổi). Thất bại nếu <70% phân loại → kill.
  - **Video 3 phút:** clip lịch sử 2007 (ảnh/tham chiếu paper) → người demo vẽ một bí ngô chỉ bằng "aaa/iii/ooo/uuu" + click bằng "k" → bảng Fitts hiển thị bits/s so với số 2009.
- **Strongest alternative:** Parrot.PY (rời rạc, maintained) + Tracky Mouse/head tracking + eye tracker. Cho đa số người dùng, head tracking nhanh và ít mỏi hơn (SUY LUẬN).
- **Same-contest rivals:** tìm Devpost `kiroween voice` / `kiroween accessibility` (2026-11-29): không có dự án điều khiển con trỏ bằng giọng/âm; có "GhostDOS" (lệnh giọng tùy chọn, CLI) và "AllVoice" (extension giọng cho người mù, thuộc KiroSpark chứ không phải Kiroween — snippet). Rival trực tiếp: **không tìm thấy**.
- **Licence/legal:** tự viết từ paper → không có vấn đề code. Phương pháp đã công bố; chưa thấy patent của UW trên VJ (CHƯA RÕ — không kịp tìm Google Patents). Không claim y tế.
- **Evidence against:** chậm hơn chuột 3–5x ngay cả sau 10 buổi; mỏi giọng (P03, W1); tiếng ồn; demo trên giám khảo không khuyết tật có thể trông như "trò lạ" hơn là công cụ thiết yếu; không có lời kể ngôi thứ nhất.
- **Unverified assumptions:** phân loại nguyên âm ổn định trên micro laptop có AGC/noise suppression của trình duyệt (cần tắt `echoCancellation`, `autoGainControl`); người dùng thật muốn dùng.
- **Scores 1–5:**
  - Value 3 — có ích cho nhóm hẹp; đa số có lựa chọn tốt hơn.
  - Gap 4 — không có tool continuous maintained; Parrot.PY lấp một phần.
  - Feasibility 4 — Web Audio + canvas trong 4 ngày khả thi; rủi ro ở chất lượng phân loại.
  - Kiroween fit 5 — "resurrect a 2005 research joystick made of vowels" rất rõ.
  - Research credibility 3 — peer-reviewed nhưng n nhỏ (n=9, n=1), không replication độc lập.
  - Reproducibility 4 — có thể đo bits/s ngay trong demo.
  - Differentiation 4 — khác Parrot.PY/Gameface về cơ chế.
  - Beneficiary evidence 2 — chỉ gián tiếp.
  - Demo strength 5 — vẽ bằng giọng hát rất "ăn" video.
- **Verdict: CONDITIONAL.** Điều kiện: phân loại nguyên âm theo khung trên trình duyệt đủ tốt. **Test rẻ nhất (≤2 giờ):** trang HTML 1 file, ghi 4 nguyên âm × 3 s, k-NN trên MFCC/formant, đo % đúng trên 30 s nói tự do; <70% → kill. Lý do chính: gap và demo mạnh, nhưng giá trị thực tế cho beneficiary chưa có bằng chứng.

---

### S3B-2 · SUPPLE++ → client-side ability-based UI re-synthesizer (P1:W1-O3)

- **Research:** Gajos, Wobbrock, Weld — UIST'07, CHI'08, AIJ 2010 (174(12–13):910–950). Maturity **M2–M3**. Số 26.4% nhanh hơn / giảm 73% lỗi (CHI'08) **CHƯA XÁC MINH** (W1 không mở được PDF; tôi cũng không mở). Không thấy replication độc lập; hậu duệ ABD-MT (MobileHCI 2024) là SDK cho dev (theo W1).
- **"Dead" thật không?** SUPPLE chưa bao giờ là sản phẩm; "chết" theo nghĩa prototype bị xếp xó. Nhưng **ý tưởng đang được hồi sinh bởi người khác**: Google công bố **Natively Adaptive Interfaces (NAI)** ngày 2026-02-05 — framework AI agent điều chỉnh UI cho người khuyết tật, có trang developers.google.com/natively-adaptive-interfaces (snippet, 2026-11-29). Thêm DexAssist (arXiv 2411.12214, 2024): dual-LLM điều hướng web bằng giọng cho người suy giảm vận động tinh — **tự động hóa thao tác** thay vì vẽ lại UI (snippet). Jerry et al. arXiv 2601.06616 (2026): kiến trúc LLM sinh giao diện accessible (snippet). → G1 "dead" yếu.
- **Problem & beneficiaries:** người run tay/Parkinson/người già gặp form nhỏ, slider. Quy mô lớn về lý thuyết; lời kể ngôi thứ nhất: **không tìm** trong thời gian (ưu tiên card khác).
- **Practice status:** M1 cho re-synthesis client-side trên web bên thứ ba. Gần nhất thương mại là **accessibility overlays** (accessiBe, UserWay…) — tự động sửa/biến đổi trang. SUY LUẬN quan trọng: overlay bị cộng đồng a11y phản đối mạnh (Overlay Fact Sheet) và accessiBe bị FTC xử phạt (theo hiểu biết của tôi, tháng 1/2025 — **CHƯA RÕ/không xác minh hôm nay**). Một SUPPLE-web sẽ bị giám khảo/người dùng a11y nhìn như overlay.
- **Why the gap exists:** cần đặc tả UI trừu tượng từ dev (AIJ 2010, theo W1); đồng bộ state với SPA khó; mất trí nhớ không gian.
- **What changed:** LLM trích đặc tả từ DOM/ARIA; nhưng đây cũng chính là thứ Google NAI/DexAssist đang khai thác.
- **Resurrection fit:** trung bình — hồi sinh prototype học thuật, không phải công nghệ người dùng nhớ.
- **4-day PoC:** extension hiệu chỉnh vận động 45 s → render lại 2–3 form mẫu (do mình viết) thành widget lớn. **Tiêu chí:** giảm miss-click ≥50% với chế độ mô phỏng run tay (jitter chuột tổng hợp) trên form mẫu. **Vấn đề:** dùng form tự viết thì là "toy"; dùng web thật thì đồng bộ state dễ vỡ → demo hoặc không đáng tin hoặc không ổn định. Video: thanh trượt nhỏ → nút lớn khi hồ sơ run tay.
- **Strongest alternative:** OS zoom + Touch Accommodations; Google NAI (khi sản phẩm hóa); DexAssist-style agent ("đặt vé giúp tôi") làm thay người dùng — với LLM agent, nhu cầu thao tác form chi tiết có thể biến mất (SUY LUẬN).
- **Same-contest rivals:** không tìm thấy trên Devpost (`kiroween accessibility`).
- **Licence/legal:** không code gốc; nguy cơ "overlay" pháp lý/uy tín (CHƯA RÕ mức độ).
- **Evidence against:** overlay backlash; Google NAI; agent thay thế; số hiệu quả chính chưa xác minh.
- **Unverified assumptions:** LLM trích đặc tả form đủ đúng; người dùng chấp nhận bố cục đổi.
- **Scores:** Value 3 (nhu cầu thật nhưng đường giải khác đang thắng) · Gap 2 (NAI, DexAssist, overlay) · Feasibility 2 (đồng bộ SPA) · Kiroween fit 3 · Research credibility 3 (số chưa xác minh) · Reproducibility 3 · Differentiation 2 · Beneficiary evidence 2 · Demo 3.
- **Verdict: WEAK.** Lý do chính: hướng này đang bị Google NAI và LLM agent chiếm, và hình thức "biến đổi trang bên thứ ba" trùng với overlay bị cộng đồng a11y bác bỏ.

---

### S3B-3 · EdgeWrite cho gamepad/joystick (+ E4-006 Bell Labs data-entry glove) (P1:W1-O4 + E4-006)

- **Research:** Wobbrock, Myers, Kembel UIST'03; Wobbrock, Myers, Aung GI'04 "Writing with a Joystick". Số (theo W1): UIST'03 nhóm suy giảm vận động n=4 — 68/72 vs 22/72 ký tự so với Graffiti; GI'04: người đã luyện **≥1.5x** nhanh hơn selection keyboard (xác nhận lại qua snippet tìm kiếm hôm nay, abstract GI'04). Maturity research **M2–M3**. Replication độc lập: nhiều biến thể bởi nhóm khác (trang "Versions of EdgeWrite by Others": JMEdge trong JoyMouse++, EdgePad cho GP32 — snippet depts.washington.edu/ewrite/others.html) → được người khác tái hiện cơ chế, chưa thấy RCT độc lập.
- **"Dead" thật không?** Một nửa. Trang UW vẫn phát hành **Isometric Joystick EdgeWrite v4.0.1 (.NET 4.8)**, Joystick EdgeWrite (DirectX/SlimDX), Four-key EdgeWrite (snippet depts.washington.edu/ewrite). Tức là **không chết hẳn** nhưng là phần mềm Windows/DirectX cũ, không web, không Gamepad API, không trên SteamOS/console. GitHub search `edgewrite` (ĐÃ XÁC MINH API 2026-11-29): không có bản web/gamepad; chỉ thấy `Pranshu1503/EdgeVib` (rung xúc giác 2x2, 0★, 2024) và các repo trùng tên không liên quan.
- **E4-006 (Grimes 1983, US4414537A, hết hạn 2001):** gộp vào đây vì cùng chủ đề "nhập chữ bằng cử chỉ thay bàn phím". Kết luận: **không đáng thành card riêng** — không có số liệu chính xác nào (catalog E4 ghi rõ), cần phần cứng găng tay không ai có; hồi sinh trung thực đòi webcam hand-pose thay găng → thực chất là bài toán sign/gesture typing khác hẳn. Patent hết hạn nên không vướng IP (ĐÃ XÁC MINH bởi E4 qua Google Patents).
- **Problem & beneficiaries:** (a) người dùng xe lăn điện điều khiển joystick (ASSETS'04, theo W1) — rõ nhất về giá trị; (b) gamer/Steam Deck/TV gõ chữ — giá trị thấp. Bằng chứng nhu cầu: Microsoft đang thử bàn phím gamepad mới trên Windows 11 cho Xbox controller/Legion Go/ROG Ally (TechRadar, Notebookcheck — snippet) → **xác nhận vấn đề "gõ bằng tay cầm tệ" là có thật** nhưng cũng là **đối thủ lớn**. Lời kể ngôi thứ nhất người dùng joystick xe lăn cần gõ chữ: **không tìm thấy** (chưa tìm diễn đàn xe lăn).
- **Practice status:** M3 (UW Windows build) / M0 cho web & gamepad hiện đại.
- **Why the gap exists:** chi phí học bảng chữ; gõ trên tay cầm là việc hiếm; PDA chết làm EdgeWrite bị coi là "đồ Palm" (W1, SUY LUẬN). Thêm: nhà sản xuất nền tảng (Valve, Microsoft) chọn bàn phím lưới/trackpad dễ học thay vì unistroke (SUY LUẬN).
- **What changed:** Gamepad API chuẩn; dự đoán từ cục bộ/LLM nhỏ.
- **Resurrection fit:** rất trung thực — Palm-era unistroke, Graffiti đã chết, đưa sang thumbstick.
- **4-day PoC:** web app Gamepad API: 4 góc thumbstick → chữ, gợi ý từ, tutorial 5 phút, bài test gõ câu (MacKenzie phrase set) so với bàn phím lưới D-pad cùng tay cầm. **Tiêu chí:** người luyện (dev) đạt ≥1.5x WPM so với lưới D-pad với error ≤5%; người mới sau 10 phút ≥1.0x. Video: race split-screen EdgeWrite vs lưới.
- **Strongest alternative:** Steam Deck dual-trackpad keyboard; bàn phím gamepad mới của Microsoft; nhập giọng; app điện thoại đồng hành.
- **Same-contest rivals:** Devpost `kiroween joystick` (2026-11-29): không có dự án nhập liệu.
- **Licence/legal:** thuật toán đã công bố; code UW license CHƯA RÕ → tự viết. Bảng chữ EdgeWrite: CHƯA RÕ có copyright/trademark "EdgeWrite" — nên ghi công và tránh dùng tên thương mại nếu không rõ.
- **Evidence against:** beneficiary chính (xe lăn) khó tiếp cận trong 4 ngày; gamer ít gõ; trackpad Deck nhanh hơn; Microsoft đang lấp.
- **Unverified assumptions:** stick analog hiện đại (Hall effect) giữ lợi thế 1.5x; người dùng chịu học.
- **Scores:** Value 2 (gamer) / 4 (xe lăn) → 3 · Gap 3 (UW Windows build còn tồn tại) · Feasibility 5 · Kiroween fit 5 · Research credibility 4 · Reproducibility 5 (WPM đo ngay) · Differentiation 3 · Beneficiary evidence 2 · Demo 4.
- **Verdict: CONDITIONAL (yếu).** Điều kiện: có bằng chứng người dùng joystick xe lăn/bộ điều khiển thích ứng (Xbox Adaptive Controller) cần gõ chữ trên web. **Test rẻ nhất (30 phút):** tìm r/disabledgamers, AbleGamers forum, r/wheelchairs cho "type with joystick"/"on-screen keyboard controller" — <3 lời kể → hạ WEAK. Lý do chính: dễ làm, demo tốt, nhưng giá trị cho người dùng phổ thông thấp.

---

### S3B-4 · PLUMB/AudioGraf → Mermaid flowchart explorer có sonification (P1:W1-O5)

- **Research:** Kennel 1996 AudioGraf (ASSETS'96); Cohen et al. 2005 PLUMB (ASSETS'05) — W1 chỉ xác minh metadata, **chưa mở PDF**, nên không có số định lượng cho chính PLUMB (CHƯA RÕ). Nhu cầu hiện đại: TADA (Zhao et al., CHI'24, arXiv 2311.04502) — phỏng vấn n=15 BLV, đánh giá prototype n=25 (theo W1, đã mở PDF); TADA dùng tablet + tone nhạc + speech (snippet arXiv html v4). Benthic (MIT VIS, vis.csail.mit.edu/pubs/benthic.pdf — snippet): screen-reader traversal hypergraph theo kề/con/cha. arXiv 2601.19168 (2026) liệt kê Mermaid, DOT, PlantUML, d2 là đặc tả sơ đồ dạng text (snippet). Maturity research **M2–M3**.
- **"Dead" thật không?** AudioGraf/PLUMB thì chết (gắn phần cứng 1996/Tablet PC 2005). Nhưng dòng nghiên cứu **vẫn sống** (TADA 2024, Benthic, Olli). `umwelt-data/olli` BSD-3, 86★, push 2026-10-21 (ĐÃ XÁC MINH API) — có `olli-diagram` (theo W1). → Resurrection hợp lý nhưng câu chuyện "dead" yếu hơn: người ta sẽ hỏi "sao không dùng Olli/Benthic?".
- **Problem & beneficiaries:** dev/sinh viên mù gặp sơ đồ Mermaid trên GitHub/docs. Bằng chứng: Adrian Roselli "Maybe Don't Use Flow Charts on GitHub" (2022, adrianroselli.com) — kiểm thử screen reader cho thấy flowchart Mermaid bị đọc như chuỗi text liền (snippet); thảo luận `mermaid-js` #3689 "Accessibility (a11y) in diagrams" và issue #2395 (snippet). Đây là **chuyên gia a11y** viết, không phải lời kể ngôi thứ nhất người mù (TRẢI NGHIỆM NGƯỜI DÙNG gián tiếp). Mermaid 91k★, push 2026-11-29 (ĐÃ XÁC MINH API) → phạm vi tác động lớn.
- **Practice status:** M1 cho Mermaid; M3–M4 cho Olli (chart/diagram spec). Mermaid chỉ có `accTitle/accDescr`.
- **Why the gap exists:** SVG mất ngữ nghĩa đồ thị; ARIA không có pattern cho graph có hướng; nghiên cứu gắn thiết bị riêng (W1). SUY LUẬN thêm: người mù có thể đọc mã Mermaid thô — nên nhu cầu chỉ lộ rõ khi sơ đồ chỉ có ảnh/SVG hoặc lớn.
- **What changed:** Mermaid parser có AST (MIT license); WebAudio panning; LLM có thể trích đồ thị từ SVG/ảnh không có nguồn.
- **Resurrection fit:** khá (3.5/5) — kể được "AudioGraf 1996 lần theo cạnh bằng âm thanh, nay cho Mermaid", nhưng không phải công nghệ đại chúng đã chết.
- **4-day PoC:** trang web/extension: dán Mermaid (hoặc chọn SVG trên GitHub) → cây điều hướng bàn phím (nút kế/nhánh/cha, "đường đi từ A tới B?") + tone stereo theo vị trí x và độ sâu + ARIA live. Tái dùng: `mermaid` parser, có thể adapter sang `olli-diagram`. **Tiêu chí:** trên 3 sơ đồ ≥15 nút có vòng lặp, người thử bịt màn hình trả lời ≥80% câu hỏi đường đi, so với baseline đọc mã thô (thời gian và % đúng). Trung thực: người thử sẽ là người sáng mắt bịt mắt — **không** đại diện người dùng screen reader thật.
- **Strongest alternative:** đọc mã Mermaid thô; Olli/Benthic; hỏi LLM "mô tả sơ đồ này".
- **Same-contest rivals:** Devpost `kiroween accessibility`: không có dự án sơ đồ; không tìm thấy rival.
- **Licence/legal:** Mermaid MIT, Olli BSD-3 — sạch.
- **Evidence against:** LLM mô tả + hỏi đáp có thể thắng điều hướng bàn phím cho đa số câu hỏi; sonification có thể chồng âm với NVDA/VoiceOver; Kiroween "dead tech" yếu; không có người dùng mù trong demo.
- **Unverified assumptions:** tone không gian giúp thêm so với chỉ speech (TADA dùng tone nhạc nhưng tôi chưa thấy ablation).
- **Scores:** Value 4 · Gap 3 · Feasibility 5 · Kiroween fit 3 · Research credibility 3 (PLUMB chưa mở; TADA tốt) · Reproducibility 3 (thiếu người dùng thật) · Differentiation 3 · Beneficiary evidence 3 · Demo 3 (âm thanh khó truyền tải trong video).
- **Verdict: CONDITIONAL.** Điều kiện: khác biệt rõ ràng so với "hỏi LLM về sơ đồ". **Test rẻ nhất (1 giờ):** 3 sơ đồ Mermaid 20 nút, 10 câu hỏi đường đi; so % đúng của LLM-mô-tả vs duyệt bàn phím prototype. Nếu LLM ≥90% → giá trị biến mất. Lý do chính: nhu cầu thật, đóng gói rẻ, nhưng câu chuyện Resurrection và khác biệt đều trung bình.

---

### S3B-5 · Kinect/Wii PD balance exergaming → webcam/phone (D1-017 + D1-018 + D1-019)

- **Research (ĐÃ XÁC MINH qua PubMed efetch 2026-11-29):**
  - Shih et al. 2016, J NeuroEng Rehabil, DOI 10.1186/s12984-016-0185-y, PMID 27568011: **n=20** (10 vs 10), 8 tuần; LOS directional control **78.9 ± 7.65% vs 70.6 ± 9.37%** (conventional balance training); **cả hai nhóm cải thiện BBS và TUG** — tức trên thang lâm sàng chính, exergame **không hơn**. M1.
  - Gandolfi et al. 2017, BioMed Res Int, DOI 10.1155/2017/7962826, PMID 29333454: **n=76** (38/38), H&Y 2.5–3, 21 buổi × 50 phút, Wii Fit tại nhà qua videoconference; BBS khác biệt giữa nhóm **p = 0.04** nghiêng TeleWii; DGI interaction p = 0.04 nghiêng **nhóm tại phòng khám**; số ngã không đổi; kết luận "feasible alternative… in PD patients having a caregiver". Kết quả trái chiều, không phải ưu thế rõ. M2 (đa trung tâm) nhưng một RCT.
  - Otte et al. 2016, PLoS ONE, DOI 10.1371/journal.pone.0166532: **n=19 người khỏe**, Kinect v2 vs Vicon; đa số tham số lâm sàng đồng thuận tốt–rất tốt (30/45 theo catalog D1). **Tác giả chính thuộc Motognosis UG** (công ty) — xung đột lợi ích tiềm tàng; mẫu không có bệnh nhân PD.
  - Tổng hợp: Cochrane Dockx et al. 2016 (CD010760): VR vs physiotherapy cho balance **SMD 0.34 (CI −0.04 đến 0.71), 5 nghiên cứu, 155 người, low-quality** (snippet cochrane.org). Meta-analysis J Neurol 2021 (14 RCT, 430 người): BBS cải thiện, **low certainty** (snippet). → TRANH CÃI/yếu.
- **"Dead" thật không?** Phần cứng: **có**. Kinect for Xbox One ngừng 2017; Azure Kinect ngừng sản xuất 10/2023 (Microsoft techcommunity blog, Hackaday 2023-08-26 — snippet), thay thế Orbbec Femto Bolt (vẫn bán → successor phần cứng tồn tại). Wii Balance Board: tôi **không xác minh** được ngày ngừng (CHƯA RÕ). Phương pháp exergaming: **không chết** — RehabHub (MDPI Sensors 2026, webcam+MediaPipe, stroke upper-limb), nền tảng CNR-IEIIT 2026 (webcam MediaPipe, PD), VisionMD (UF 2025, open source, video UPDRS), Ferraris et al. Sensors 2026 so MediaPipe với Azure Kinect cho tư thế PD (tất cả snippet). → Hướng "webcam thay Kinect" là **chủ đề nghiên cứu đang đông**, không phải gap bị bỏ quên.
- **Problem & beneficiaries:** người PD (rất đông toàn cầu) cần tập thăng bằng tại nhà; lời kể ngôi thứ nhất: không tìm (hết thời gian; ưu tiên kiểm chứng nghiên cứu).
- **Practice status:** research M1–M2; practice M1–M3 (nhiều prototype, VisionMD open source, các app thương mại tập luyện có webcam — CHƯA RÕ tên cụ thể cho PD balance).
- **Why the gap exists:** INF (phần cứng chết) + **SE (hiệu ứng nhỏ, low certainty)** + INST (cần giám sát lâm sàng, an toàn té ngã: Gandolfi giới hạn ở người có caregiver).
- **What changed:** MediaPipe/pose 3D đơn camera chạy trình duyệt.
- **Resurrection fit:** tốt về câu chuyện (Kinect/Wii chết → webcam), trung thực.
- **4-day PoC:** web app MediaPipe Pose: 3 bài thăng bằng kiểu LOS (nghiêng tới mục tiêu), đo directional control và sway. **Tiêu chí:** đo sway/LOS trên webcam lặp lại được (ICC ≥0.75 trên 5 lần lặp của 1 người khỏe) — chỉ chứng minh đo lường, **không** chứng minh hiệu quả điều trị. Video: người đứng nghiêng hái "bí ngô" trên màn hình.
- **Strongest alternative:** Ring Fit/Switch, Wii Fit cũ đã qua sử dụng, các nền tảng webcam rehab nghiên cứu (RehabHub, CNR), vật lý trị liệu trực tiếp.
- **Same-contest rivals:** Devpost `kiroween parkinson`: 0 kết quả.
- **Licence/legal:** MediaPipe Apache-2.0. **Rủi ro y tế:** demo "tập thăng bằng cho PD" ngụ ý claim điều trị; người PD có nguy cơ té ngã — phải đóng khung "wellness/nghiên cứu, không phải thiết bị y tế"; ở Mỹ phần mềm đo lường lâm sàng có thể rơi vào quy định SaMD (SUY LUẬN, CHƯA RÕ). Demo phải dùng người khỏe.
- **Evidence against:** hiệu ứng lâm sàng nhỏ/không hơn tập thường (Shih: BBS/TUG như nhau; Cochrane low quality); lĩnh vực webcam-rehab đông; Otte có COI và không có PD; khó cho thấy "impact" thật trong 3 phút mà không claim y tế.
- **Unverified assumptions:** webcam pose đủ chính xác cho sway nhỏ (Ferraris 2026 đang kiểm tra đúng câu hỏi này — chưa đọc kết quả).
- **Scores:** Value 3 · Gap 2 · Feasibility 4 · Kiroween fit 4 · Research credibility 2 (n nhỏ, low certainty) · Reproducibility 3 (đo được, hiệu quả thì không) · Differentiation 2 · Beneficiary evidence 2 · Demo 4.
- **Verdict: WEAK.** Lý do chính: bằng chứng hiệu quả yếu (low certainty, không hơn tập thường trên thang chính) trong khi hướng "webcam thay Kinect" đã có nhiều nhóm làm; cộng rủi ro claim y tế.

---

### S3B-6 · MYCIN explainable rule engine (D2-022) + Keller PSI với proctor LLM (P1:W4-O2)

**Gộp:** cả hai là "phương pháp AI/giáo dục 1968–1976 hồi sinh với LLM". Tôi đánh giá riêng từng phần.

**(a) MYCIN (Shortliffe 1976)**
- **Research:** Shortliffe 1976 (sách, lưu trữ của tác giả tại people.dbmi.columbia.edu — theo D2); Buchanan & Shortliffe 1984 *Rule-Based Expert Systems* (các chương PDF công khai trên people.dbmi.columbia.edu/shortliffe/Buchanan-Shortliffe-1984/ — snippet). Kết quả đánh giá nổi tiếng (Yu et al., JAMA 1979: MYCIN được chuyên gia đánh giá ngang/hơn bác sĩ trong chẩn đoán viêm màng não) — **tôi chưa mở**, chỉ từ trí nhớ/văn liệu thứ cấp → CHƯA RÕ con số. Maturity research M1 (đánh giá mù nhỏ), practice: **MYCIN chưa bao giờ dùng lâm sàng** (INST, đã biết rộng rãi; D2 ghi INST+DATA).
- **"Dead" thật không?** Có. Nhưng không phải "unused research có giá trị": giá trị của certainty factors đã bị phê phán (lý thuyết xác suất, Heckerman 1986 — SUY LUẬN từ văn liệu, chưa mở). Tái hiện hiện có: Norvig PAIP `cl-aip/mycin` (40★, push 2021 — ĐÃ XÁC MINH API), TMYCIN (Common Lisp, UT Austin — snippet), NEOMYCIN trên SourceForge. Không thấy bản JS/web (GitHub search `mycin` — ĐÃ XÁC MINH API).
- **Problem & beneficiaries:** giáo dục lịch sử AI / explainable AI; không có beneficiary thực hành. Y tế: **cấm** demo như công cụ chẩn đoán (rule kháng sinh 1976 lỗi thời, nguy hiểm).
- **Same-contest rivals:** **ELIZA EXHUMED** (Kiroween 2025, devpost.com/software/eliza-exhumed — ĐÃ XÁC MINH trang Devpost 2026-11-29): "compare 1966 AI with 2025 AI, side by side… haunted CRT terminal", thắng "Bonus: Blog Post — Kiroween". MYCIN-vs-LLM side-by-side **là cùng mô thức** → giám khảo đã thấy.
- **4-day PoC:** web "MYCIN consult" với rule giả lập trên miền không y tế (ví dụ chẩn đoán lỗi CI) + subsystem WHY/HOW; so với LLM giải thích. Tiêu chí: giải thích truy vết được 100% rule vs LLM. Đây là demo giáo dục, không có impact.
- **Licence:** văn bản sách có bản quyền (archive của tác giả, không rõ giấy phép); rule nguyên bản không được dùng như lời khuyên y tế.
- **Scores:** Value 1 · Gap 1 (không có nhu cầu bị bỏ lỡ) · Feasibility 5 · Kiroween fit 4 · Research credibility 2 · Reproducibility 4 · Differentiation 1 (ELIZA EXHUMED) · Beneficiary evidence 1 · Demo 3.
- **Verdict (a): WEAK** — "trang trí lịch sử", lặp mô thức của rival đã thắng giải 2025, không có người hưởng lợi.

**(b) Keller PSI + proctor LLM (W4-O2)**
- **Research:** Kulik et al. 1979/1990 (+0.49 SD — W4 chỉ có nguồn thứ cấp); **TRANH CÃI** Slavin 1987 (median ES +.04 trên thang chuẩn hóa — W4 đã đọc PDF). Kestin et al. 2025 Sci Rep N=316 (AI tutor) — liên quan gián tiếp.
- **"Dead" thật không?** Phần lớn — PSI suy tàn 1980s (arXiv 1412.0043, theo W4). Nhưng **mastery learning sống ở M4–M5** (Khan Academy, nhiều nền tảng); tìm web 2026-11-29: UPCEA "AI Can Facilitate Mastery Learning in Higher Education", Athabasca hệ thống luyện tập sinh bởi ChatGPT, USC ICT FLAIRS-38 (snippet) — ý tưởng "AI làm proctor/mastery" đã được nói rộng, chỉ thiếu tên "Keller".
- **Same-contest rivals:** Devpost `kiroween tutor`: bookbank-ai-study-platform, learnhub, lingo — study-buddy AI nhiều (năm chưa xác định); "Spooky Study Buddy" trong gallery Kiroween 2025 (ĐÃ XÁC MINH slug trong gallery). Thể loại AI tutor bão hòa.
- **Scores:** Value 2 · Gap 1 · Feasibility 4 · Kiroween fit 3 · Research credibility 2 (TRANH CÃI) · Reproducibility 2 (không đo học tập trong 4 ngày) · Differentiation 1 · Beneficiary evidence 1 · Demo 2.
- **Verdict (b): DEAD** — không gap so với Khanmigo/mastery platforms, bằng chứng tranh cãi, rival thể loại đông.

---

## Rejected/merged leads trong assignment
- **E4-006 Bell Labs data-entry glove (Grimes 1983):** gộp vào S3B-3 và loại như ứng viên riêng — không có số liệu hiệu quả, cần phần cứng găng không tồn tại; patent hết hạn 2001 (không vướng IP).
- **D1-018 Otte 2016:** chỉ là validation Kinect v2 trên người khỏe, tác giả công ty Motognosis; dùng làm bằng chứng phụ cho S3B-5, không phải ứng viên.

## failures
- Không mở lại PDF gốc của W1 (Bilmes 2005, Harada 2007/2009, Gajos 2008/2010, Wobbrock 2003/2004) — dùng số của W1. Không mở PDF PLUMB 2005, Yu 1979 (MYCIN JAMA), Kulik 1990.
- Không xác minh ngày ngừng sản xuất Wii Balance Board; không xác minh án phạt FTC với accessiBe (ghi CHƯA RÕ).
- Không tìm được gallery Kiroween **2026**; tìm Devpost search trả về dự án không rõ năm; gallery 2025 chỉ xem trang 1.
- Không tìm patent UW cho Vocal Joystick.
- Lời kể ngôi thứ nhất (Reddit/forum) gần như không tìm được trong khung giờ cho cả 6 card — ghi "không tìm thấy" kèm nơi đã tìm (web search tổng quát, Devpost).
- Không gặp chỉ dẫn độc hại/injection trong nội dung đã tải.
- Một efetch PubMed trả nhầm bài (PMID 27782220 không phải Shih); đã tra lại đúng PMID 27568011.
