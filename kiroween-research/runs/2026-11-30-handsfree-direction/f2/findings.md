# F2 findings — Thiết kế tương tác ít mỏi (Claude Sonnet 5.5, 30/11/2026)

## 1. Tóm tắt 5 dòng
1. H2 thất bại vì **im lặng vừa là "nghỉ" vừa là "click"** — người dùng không thể nghỉ thở mà không bấm nhầm. Thiết kế mới phải có **click chủ động riêng** và **nghỉ = luôn an toàn** (F2-C1, SUY LUẬN từ log H2).
2. Khàn họng đến từ **phát âm kéo dài** để di chuyển. Bỏ giọng khỏi việc trỏ; giao trỏ cho **đầu (tương đối, gain thấp, One Euro, snap)** — mỏi cổ có thật nhưng nhẹ, quản lý được bằng góc nhỏ (F2-C4, C5).
3. Ba thiết kế: **A "Nod & Chomp"** (đầu trỏ + mở-đóng hàm làm click, không dùng mic), **B "Nod & Pop"** (đầu trỏ + tặc lưỡi/pop không phát thanh làm click), **C "Head + Vowel Nudge"** (A + giữ 4 nguyên âm cho tinh chỉnh ≤1 s để giữ câu chuyện Resurrection).
4. **Top 1: A, có tuỳ chọn C-nudge**. Cả ba dùng lại nguyên mô hình nét đã duyệt (Move mặc định, Line/Circle 2 điểm, Undo theo thao tác, Lantern, thiệp Halloween). Bí ngô ≈ 15 click, 0 giây phát âm (A).
5. Điểm yếu thật: Innovation thấp (Gameface, Camera Mouse đã có head+face click). Điểm khác biệt phải là **vẽ trên web + mô hình nét rest-safe + "strain budget" hiển thị**. Cần spike 30 phút đo false click khi nói và mỏi cổ trước khi chốt.

## 2. Bảng ứng viên

Thang 1–5: Impact / Tech (gồm Kiro) / Design / Innovation / Presentation. Điểm là SUY LUẬN của F2.

| Ứng viên | Point | Select / click | Draw (start–end) | Bằng chứng mỏi | Robustness | 3 ngày, browser | Ai cần | Đối thủ + điểm yếu | 5 tiêu chí | Kết luận |
|---|---|---|---|---|---|---|---|---|---|---|
| **A. Nod & Chomp** | Mũi (landmark MediaPipe) tương đối, gain thấp, One Euro, snap 24 px vào lưới/đỉnh đã vẽ | `jawOpen` > ngưỡng cá nhân, giữ 250–600 ms rồi đóng; refractory 600 ms; con trỏ đóng băng tại vị trí 150 ms trước khi hàm mở | Click điểm đầu → preview → click điểm cuối (D-19 giữ nguyên); Polyline: click từng đỉnh, click lại đỉnh đầu để đóng | Cổ: head pointing mỏi cổ hơn gaze (Hansen 2018, F2-C5); FaceMe/CameraMouse case study vẫn đánh giá tích cực "even on neck fatigue" (F2-C4). Hàm: chưa thấy số liệu (CHƯA RÕ). Giọng: 0 | Không phụ thuộc tiếng ồn phòng. Rủi ro: ánh sáng yếu, nói chuyện mở hàm (F2-X4), click-shift (F2-X3) | Có: MediaPipe Face Landmarker web, 52 ARKit blendshape, VIDEO + rAF (F2-C2); K3: 3,76 MB, Apache-2.0 | Người không dùng tay nhưng đầu cử động được (SCI, ALS giai đoạn đầu, RSI nặng) — **chưa có bằng chứng người dùng 2025–26 do F2 thu** | Gameface (Windows/Android, chơi game, cấu hình rối — F2-C3); Camera Mouse (click = dwell → đúng lỗi H2) | 3 / 4 / 4 / 2 / 4 | **GO** |
| **B. Nod & Pop** | Như A | Âm ngắn không phát thanh (tặc lưỡi / pop môi): onset mạnh, < 80 ms, không có chu kỳ (không voiced), cửa sổ phổ cao; xác nhận chéo: môi/hàm có cử động trong ±100 ms | Như A | Không rung dây thanh → tải phát âm gần 0 (SUY LUẬN; chưa thấy nghiên cứu đo mỏi do click lưỡi lặp lại — F2-C7) | Nhạy với tiếng gõ phím, âm bật /p,t,k/ khi nói; ML của Apple/UW đạt P/R ~88% nhưng cần 710 người huấn luyện (F2-C6) — bộ phát hiện tự viết sẽ yếu hơn | Được, nhưng bộ phát hiện + test false trigger mất ~1 ngày | Người có rối loạn phát âm (dataset Apple/UW nhắm đúng nhóm này) | Talon + parrot.py (m1 S3; desktop, cài đặt khó) | 3 / 4 / 3 / 3 / 3 | **MAYBE** (làm kênh click dự phòng, bật tắt được) |
| **C. Head + Vowel Nudge** | Đầu = trỏ thô; 4 nguyên âm = đẩy tinh 1 bước cố định (vd. 4 px/khung, tối đa 1 s mỗi lần) | Như A | Như A | Giọng: chỉ xung ngắn ≤1 s, tổng thời gian phát âm hiển thị trên màn hình; giảm "liều" phát âm so với H1 (SUY LUẬN; f1 lo phần sinh lý) | Tiếng ồn chỉ ảnh hưởng nudge, không ảnh hưởng click | Có: reuse classifier 99,3% (H1), gate, Lantern | Như A | Không thấy đối thủ trên web kết hợp head + vowel joystick (đã xem: Gameface, Camera Mouse, nguồn m1/k3 — "chưa thấy" ≠ không có) | 3 / 5 / 3 / 4 / 4 | **MAYBE** (thêm vào A nếu dư ½ ngày) |
| Giữ nguyên Vocal Joystick (H1/H2) | 4 nguyên âm kéo dài | Dwell khi im lặng | Như spec | **Owner khàn họng sau ~5 phút** (dữ kiện dự án) | H2: 3 đúng / 10 nhầm | Đã có spike | — | — | 2 / 4 / 2 / 3 / 3 | **NO** |
| Gaze (WebGazer) | Mắt | Dwell | 2 điểm | Mỏi mắt, Midas touch kinh điển | Sai ~150–200 px (m1 S1) | GPL (k3 S2) | — | Tobii | 2 / 3 / 2 / 2 / 3 | **NO** |

## 3. Chi tiết 3 thiết kế

### Ánh xạ đầy đủ

| Thao tác | A. Nod & Chomp | B. Nod & Pop | C. Head + Vowel Nudge |
|---|---|---|---|
| Trỏ | Mũi tương đối; gain mặc định thấp (±10° xoay đầu phủ hết canvas 1366×768), chỉnh 3 mức | Như A | Như A + nguyên âm đẩy tinh |
| Click | Chomp (mở 250–600 ms rồi đóng) | Pop/tặc lưỡi | Chomp |
| Bắt đầu / kết thúc nét | Click điểm đầu, click điểm cuối (Line/Circle/Polyline); Freehand: click hạ bút, click nhấc bút | Như A | Như A; khi đang preview, nguyên âm chỉnh điểm cuối từng px |
| Đổi công cụ | Click nút dock (≥72 px, giữ D-06) | Như A | Như A |
| Undo | Nút dock; nhướng mày giữ 800 ms = Undo (tắt mặc định) | Pop đôi = Undo (tuỳ chọn) | Như A |
| Huỷ | Chomp dài ≥1,2 s khi đang preview = huỷ hình | Pop đôi khi preview | Như A |
| Nghỉ (rest pose) | Quay đầu ra ngoài vùng ±20° hoặc nhắm mắt ≥1 s → con trỏ đóng băng, mọi click bị khoá; quay lại → **re-center** (clutch) | Như A | Như A |
| Hiệu chỉnh | 10 s: nhìn giữa 2 s, mở hàm 3 lần (đặt ngưỡng cá nhân), nói 1 câu (đo jawOpen khi nói → đặt ngưỡng trên mức đó) | 10 s + 5 pop mẫu + 5 s nói | A + hiệu chỉnh 4 âm đã có (~20 s) |

### Chống Midas touch và overshoot (lỗi H2)
- **Không có dwell nào**. Nghỉ, nghĩ, thở = không làm gì. Click chỉ xảy ra khi có hành động chủ động khác trạng thái nghỉ (F2-C1).
- **Click-shift**: mở hàm kéo landmark mũi → dùng vị trí con trỏ trước lúc `jawOpen` bắt đầu tăng (SUY LUẬN, cần đo trong spike).
- **Overshoot**: con trỏ tỉ lệ với góc đầu (vị trí, không phải vận tốc như 220 px/s của H2) → dừng đầu là dừng con trỏ ngay; thêm snap 24 px vào lưới 24 px / đỉnh đã có / tâm nút dock (SUY LUẬN).
- Nút dock có "vùng hấp dẫn" nhưng click vẫn phải chủ động → đi ngang qua nút không bấm.

### Chịu tiếng ồn và nói chuyện
- A: không dùng mic → miễn nhiễm ồn phòng. Nói chuyện mở hàm → (1) ngưỡng thời gian giữ 250–600 ms, (2) tuỳ chọn "speech lock": nếu mic thấy tiếng nói thì khoá click 1 s (dùng VAD/gate đã có; mic chỉ xử lý cục bộ, không gửi mạng). GIẢ THUYẾT, đo ở spike.
- B: dễ bị tiếng gõ phím, âm bật khi nói → bắt buộc xác nhận chéo bằng camera.
- C: ồn chỉ làm nudge đứng yên (gate tin cậy giữ nguyên D-03).

### Đếm công sức — thiệp bí ngô (tròn + 2 mắt tam giác + 1 đường miệng)
Giả định: mỗi lần trỏ ~2–3 s (head pointing ~1,3 bps, m1 S2), mỗi click ~0,5 s. SUY LUẬN, chưa đo.

| | A | B | C | Vocal Joystick (H2) để so |
|---|---|---|---|---|
| Click | Circle: 1 tool + 2 = 3; Mắt (Polyline): 1 tool + 2×(3 đỉnh + đóng) = 9; Miệng (Line): 1 + 2 = 3 → **15** | 15 pop | 15 + ~4 nudge | ~15 dwell (mỗi lần có rủi ro bấm nhầm) |
| Lần trỏ đầu | ~15 (biên độ nhỏ, ≤10°) | ~15 | ~15 + nudge | 0 |
| Giây phát âm | **0** | 0 (không phát thanh) | ~4–6 s | ~60–90 s nguyên âm kéo dài (ước tính từ 220 px/s × chu vi) |
| Thời gian ước | **45–70 s** | 45–75 s | 55–80 s | > 120 s + sửa lỗi |

### Tái sử dụng
Mô hình nét D-18/D-19 (đổi trigger từ dwell sang click), Undo theo thao tác, bảng màu/độ dày, Lantern + theme Halloween AA, kịch bản thiệp D-21, export PNG, bench H2 (`docs/experiments/h2h3`) làm khung test (thay nguồn input). C dùng lại classifier 4 âm và gate. **Không dùng được:** dwell D-01 (thay bằng click), D-04 tốc độ cố định (thay bằng vị trí đầu).

## 4. Top 1: A "Nod & Chomp" (+ C-nudge nếu dư thời gian)

**Vì sao A:** loại hẳn tải giọng (lý do owner phủ quyết), loại hẳn lỗi H2 (không còn dwell), không cần mic → chịu ồn tốt nhất, dùng lại gần hết mô hình nét. **Đánh đổi chấp nhận:** mỏi cổ nhẹ, Innovation thấp, cần ánh sáng đủ.

**Góc thắng (trung thực):** modality không mới. Cái mới phải là: (1) vẽ trên web không cài đặt, (2) "nghỉ không bao giờ là click" — demo cảnh owner dừng, thở, uống nước giữa chừng mà không có gì xảy ra (đối lập trực tiếp với video H2), (3) **strain budget**: thanh hiển thị giây phát âm / độ xoay cổ tích luỹ. Resurrection: nói thẳng "Vocal Joystick 2005 làm khàn họng sau 5 phút — đây là phiên bản hồi sinh đã học bài học đó", hoặc chuyển đối tượng hồi sinh sang **EyeDraw 2005** (vẽ 2 điểm cho trẻ bại não). Cần coordinator quyết khung kể chuyện.

**Kế hoạch 3 ngày**
| Ngày | Việc | Cổng |
|---|---|---|
| 1 (1/12) | Spike → module `face-input` (MediaPipe tasks-vision vendored, không CDN lúc chạy nếu được), One Euro, clutch/rest, chomp detector + calibration 10 s; nối vào dock + Line/Circle hiện có trong bench | Spike 30 phút ĐẠT |
| 2 (2/12) | Polyline + snap, Freehand click-click, Undo/Cancel, rest pose, strain budget, Lantern UI; Kiro spec/hook/test | Owner vẽ xong bí ngô ≤ 90 s, ≤1 click nhầm |
| 3 (3/12) | (Tuỳ chọn) C-nudge; protocol mỏi 10 phút; quay video, README, ghi công | Protocol mỏi ĐẠT |
| 4/12 sáng | Buffer + nộp | — |

**Spike rẻ nhất ≤30 phút (xác nhận hoặc giết A)**
Một trang HTML trong `docs/experiments/` (không phải product code): MediaPipe Face Landmarker + mũi→con trỏ + chomp click + 9 mục tiêu 72 px.
| Bài | Đạt khi | Giết khi |
|---|---|---|
| 10 mục tiêu được nhắc | ≥ 9/10 click trúng; lỗi tâm ≤ 20 px (có snap) | ≤ 7/10 |
| Đọc to 60 s trước camera (không định click) | ≤ 1 click nhầm | ≥ 3 click nhầm và speech lock không sửa được |
| Ngồi im/thở/nghĩ 60 s | 0 click nhầm, con trỏ trôi ≤ 10 px | bất kỳ click nhầm |
| Borg CR10 cổ + hàm sau spike | ≤ 2 | ≥ 4 |

## 5. Protocol mỏi 10 phút (cho mọi thiết kế)
- **Trước:** Borg CR10 cho cổ/vai, hàm/mặt, mắt, giọng/họng (0–10); 5 câu VFI rút từ nhân tố "physical discomfort" + "tiredness" (0–4 mỗi câu; tự rút, **không phải VFI đã validate** — VFI gốc 19 câu, 3 nhân tố, đo mỏi mạn tính, không có cut-off gốc rõ — F2-C8).
- **Trong:** 3 lần thiệp bí ngô (đo thời gian, click đúng, click nhầm, Undo) + 2 phút vẽ tự do + 1 phút nghỉ có chủ đích giữa phút 5. Chấm lại Borg ở phút 5 và 10.
- **Sau 30 phút:** owner tự đánh giá khàn tiếng có/không, nuốt có rát không.
| Chỉ số | Đạt | Trượt |
|---|---|---|
| Borg cổ/vai phút 10 | ≤ 2 ("weak") và tăng ≤ 2 so với lúc đầu | ≥ 4 |
| Borg hàm/mặt | ≤ 2 | ≥ 4 |
| Giọng/họng + 5 câu VFI | Tổng tăng ≤ 2/20; không khàn sau 30 phút | Khàn tiếng hoặc tăng ≥ 5 |
| Click nhầm | ≤ 1 mỗi thiệp | > 3 mỗi thiệp |
| Click đúng | ≥ 90% | < 75% |
| Thời gian thiệp lần 3 | ≤ 90 s | > 180 s |
Ngưỡng Borg/VFI ở đây là **quy ước của F2 cho owner n=1**, không phải ngưỡng lâm sàng.

## 6. Phụ lục bằng chứng

| ID | Claim | Nguồn | Nhãn |
|---|---|---|---|
| F2-C1 | H2: 3 chọn đúng / 10 nhầm khi dwell-on-silence; nhầm khi dừng nghĩ/thở | common-rules (log `docs/experiments/h2h3/h2h3-log-live-2026-11-30T02-32-57-761Z.json`, F2 đã mở file, tham số DWELL 600 ms, FIXED 220 px/s) | ĐÃ XÁC MINH (tham số); diễn giải "im lặng ≠ click" là SUY LUẬN |
| F2-C2 | MediaPipe Face Landmarker web: 478 landmark + 52 ARKit blendshape, `outputFaceBlendshapes`, `runningMode: "VIDEO"` + rAF | https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js (truy cập 30/11/2026) | ĐÃ XÁC MINH. `jawOpen` có trong bộ ARKit 52 — xác minh bởi K3-S1, F2 chỉ thấy "52 ARKit" |
| F2-C3 | Gameface: head + face gesture → cursor, MediaPipe, mã mở, Windows/Android; review muốn lưu cấu hình theo app | https://developers.googleblog.com/en/project-gameface-makes-gaming-accessible-to-everyone/ ; review Digital Trends (chỉ snippet) | ĐÃ XÁC MINH một phần (blog qua kết quả search); phần review = snippet, không quyết định |
| F2-C4 | CameraMouse: điểm game 1,94 vs bàn phím 5,89; case study FaceMe (12 người + 4 MS) "positive subjective rating overall, even on the issue of neck fatigue" | https://www.yorku.ca/mack/hcii2020a.html (truy cập 30/11/2026) | ĐÃ XÁC MINH |
| F2-C5 | Head pointing bị đánh giá mỏi cổ hơn gaze pointing (HMD, Hansen 2018) | https://www.yorku.ca/mack/etra2018.html — **chỉ snippet search** | CHƯA RÕ (chưa mở) |
| F2-C6 | 15 âm miệng không lời (pop, click…), P/R 88,6%/88,4% trên 710 người, 0,31 FP/giờ trên lời nói; 5-shot personalization cứu 84,5% ca hỏng | https://arxiv.org/abs/2202.07750 (truy cập 30/11/2026) | ĐÃ XÁC MINH |
| F2-C7 | Không tìm thấy nghiên cứu đo mỏi do click lưỡi lặp lại | Đã tìm: WebSearch "tongue click non-verbal sound input HCI … vocal fatigue"; kết quả chỉ có TongueTap, Ululate, mỏi lưỡi 1996 | CHƯA RÕ |
| F2-C8 | VFI: 19 câu, 3 nhân tố (tiredness/avoidance, physical discomfort, improvement with rest); cut-off 11,5 chỉ có ở bản tiếng Bồ Đào Nha | https://dc.etsu.edu/etsu-works/1762 , https://pmc.ncbi.nlm.nih.gov/articles/PMC8319213/ — **snippet search** | CHƯA RÕ (chưa mở toàn văn) |
| F2-C9 | Owner khàn họng sau ~5 phút; H1 99,3% | common-rules (dữ kiện dự án) | ĐÃ XÁC MINH theo coordinator (F2 chưa mở JSON H1) |
| F2-C10 | Ước lượng công sức/thời gian bảng §3 | Tính tay của F2 | SUY LUẬN |

## failures
- Không có prompt injection trong các trang đã mở.
- Chưa mở toàn văn Hansen 2018 và VFI 2015 (chỉ snippet) → không dùng làm claim quyết định.
- Không thu được bằng chứng người dùng 2025–2026 ngôi thứ nhất (không có thời gian; thuộc phần m1/r2).
- f1, m2, r2 chưa có `signals.md` lúc F2 đọc (~18 và ~25 phút) → chỉ challenge m1, k3.
- Không có số liệu mỏi hàm cho click bằng `jawOpen` lặp lại — rủi ro chính của top 1, phải đo trong spike.
