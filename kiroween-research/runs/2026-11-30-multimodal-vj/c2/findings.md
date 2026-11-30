# C2 findings — Sơ đồ tương tác kết hợp đầu + nguyên âm ngắn + miệng (Claude Sonnet 5.5, 30/11/2026)

## 1. Tóm tắt 5 dòng
1. Ba sơ đồ đầy đủ: **A "Say-to-Click"** (đầu trỏ, mọi lệnh kể cả click là nguyên âm ngắn), **B "Turtle"** (ví dụ của owner hiểu theo nghĩa đen: đầu chọn hướng, "ah" = đi một bước), **C "Point · Mouth · Say"** (đầu trỏ, há miệng hình "ah" = click, có tiếng hay không đều được; nguyên âm ngắn chỉ cho lệnh hiếm).
2. Nguyên tắc chọn: **giao việc theo tần suất × số loại cần phân biệt**. Trỏ (liên tục) → đầu. Đặt điểm (nhiều nhất, 1 loại) → kênh 0 phát âm. Lệnh (ít, nhiều loại) → nguyên âm, vì đó là chỗ classifier 99,3% (H1) mạnh nhất. SUY LUẬN.
3. Đếm công sức thiệp bí ngô: A ≈ 23 nguyên âm ≈ 7 s phát âm (~21/phút); B ≈ 75–80 nguyên âm ≈ 23 s, ~3 phút; **C ≈ 6 nguyên âm ≈ 2 s (~5/phút)** + 17 lần há miệng. Chỉ C nằm dưới ngân sách ≤10 nguyên âm/phút (C3-S1) và ≤5% duty (f1). SUY LUẬN (tính tay).
4. **Đề xuất C**, có fusion: "ah" có tiếng chỉ được tính khi camera thấy chính miệng người dùng mở → chặn giọng người khác/TV; "ah" câm vẫn tính khi giữ 250–600 ms. Ví dụ "đầu thẳng + ah = đi tới" của owner bị bác nếu hiểu là vận tốc: B tốn ~3,5× số nguyên âm của A và ~13× của C.
5. Rủi ro lớn nhất của C: há miệng khi nói/ngáp gây click nhầm (R2 chấm Nod & Chomp = NO vì lý do này). Phải qua spike 30 phút §4; nếu trượt thì lùi về A với hình 2 điểm cho mắt tam giác để giảm số click.

## 2. Bảng chính

### 2.1 Ánh xạ đầy đủ

| Thao tác | A. Say-to-Click | B. Turtle (ví dụ owner, nghĩa đen) | **C. Point · Mouth · Say (đề xuất)** |
|---|---|---|---|
| Trỏ / di chuyển | Đầu → con trỏ **vị trí** (tương đối, One Euro, gain sao cho toàn canvas nằm trong ±15° yaw, +8°/−12° pitch theo C3; chế độ tinh gain thấp bật bằng lệnh, snap 24 px) | Nghiêng đầu chọn 1 trong 8 hướng (mũi tên hiện quanh con trỏ); **"ah" ngắn = nhảy 1 bước 48 px**; giữ "ah" = chạy liên tục (bị cấm vì là phát âm kéo dài) | Như A |
| Đặt điểm / click / "đồng ý" | "ah" ngắn (≤400 ms) | "er" ngắn = đặt điểm tại con trỏ | **Há miệng hình "ah"** (`jawOpen` > ngưỡng cá nhân, giữ 250–600 ms rồi đóng); nếu đồng thời có "ah" có tiếng → xác nhận ngay khi onset (nhanh hơn) |
| Bắt đầu / kết thúc nét | Mô hình nét đã duyệt: Move mặc định không vẽ; Line/Circle = điểm đầu → preview → điểm cuối | Như A, điểm do "er" đặt | Như A |
| Chọn công cụ | "ee" → menu tròn 8 ô tại con trỏ → nghiêng đầu nhẹ chọn ô → "ah" | "ee" chuyển vòng công cụ kế tiếp | "ee" → menu tròn → nghiêng đầu → **há miệng** |
| Cỡ nét | Trong menu tròn (vòng "cỡ": S/M/L) | "ee" vòng | Như A (menu tròn) |
| Màu | Trong menu tròn (8 màu Halloween cố định) | "ee" vòng | Như A |
| Xác nhận hình | Điểm cuối = xác nhận (không có bước confirm riêng) | Như A | Như A |
| Huỷ | "oo" khi đang preview = huỷ hình | "oo" | "oo" khi đang preview |
| Undo | "oo" khi không preview = undo thao tác cuối | "oo" | "oo" |
| Đổi chế độ / nghỉ | Quay đầu ra ngoài ±20° (bỏ "nhắm mắt 1 s" theo C3: chớp lâu gây nghỉ nhầm) → đóng băng + khoá mọi lệnh; quay lại → recenter | Như A | Như A |
| Tinh chỉnh (tuỳ chọn) | — | (bản thân B là tinh chỉnh) | "er" giữ ≤1 s = khoá con trỏ, nghiêng đầu dịch 1 px/khung (chế độ tinh, gain /8). Tắt mặc định |
| Số thứ phải nhớ | 5: đầu trỏ, ah, ee, oo, quay đi = nghỉ | 6: hướng, ah bước, er đặt, ee vòng, oo, nghỉ | **5: đầu trỏ, há miệng/ah, ee, oo, quay đi = nghỉ** |

### 2.2 Combo hoạt động thế nào
- **Tuần tự, không đồng thời** (khớp C1-S2, C3-S3): trỏ trước, ra lệnh sau. Không có lệnh nào đòi giữ đầu + giữ âm cùng lúc.
- **Ý nghĩa lệnh = nguyên âm + ngữ cảnh con trỏ**, không phải tư thế đầu: "ah"/há miệng trên canvas = đặt điểm; trên ô menu = chọn ô; trên nút dock = bấm nút. Một động từ "làm ở đây" cho mọi chỗ → giảm số thứ phải nhớ.
- **Đóng băng ngược**: lệnh dùng vị trí con trỏ ~150 ms trước onset (âm) hoặc tại thời điểm `jawOpen` **bắt đầu** tăng, không phải lúc vượt ngưỡng (miệng; C3 đồng ý) → mở miệng kéo landmark mũi không làm lệch điểm (click-shift, F2).
- **Fusion "ah"** (chỉ C): âm "ah" + jawOpen trong cửa sổ ±200 ms → xác nhận nhanh; chỉ âm, không thấy miệng mở → **bỏ qua** (giọng người khác); chỉ miệng, không âm → xác nhận sau khi giữ đủ 250 ms (chế độ câm). C2-C3.

### 2.3 Chống lỗi H2
| Lỗi H2 | Nguyên nhân | Cách A / C chặn | B |
|---|---|---|---|
| Midas touch (dwell khi im lặng: 3 đúng / 10 nhầm) | Im lặng vừa là nghỉ vừa là click | **Không có dwell**. Im lặng, thở, ngồi yên = không làm gì | Như A |
| Overshoot 220 px/s | Điều khiển vận tốc, dừng trễ | Đầu điều khiển **vị trí**: dừng đầu = dừng con trỏ; snap 24 px | Bước rời rạc 48 px → không overshoot, nhưng độ phân giải thô và tốn rất nhiều lệnh |
| Phát âm kéo dài → khàn | Giọng làm việc di chuyển | Giọng không bao giờ di chuyển con trỏ | Muốn đi xa phải nhiều "ah" hoặc giữ "ah" → quay lại lỗi gốc |

### 2.4 Phản hồi (feedback) và học
- **Bảng nhắc 5 dòng cố định** góc màn hình, mỗi dòng 1 icon: 🙂↔ trỏ · 😮 đặt/đồng ý · "ee" menu · "oo" undo/huỷ · 🙈 nghỉ.
- **Vòng con trỏ đổi trạng thái**: trắng = trỏ; vòng đếm 250 ms quanh con trỏ khi miệng mở (đầy = click, đóng sớm = không gì); xám = đang nghỉ.
- **Toast tại con trỏ** khi nhận nguyên âm: "ee → menu", "oo → undo Circle" trong 800 ms, kèm độ tin cậy.
- **Strain budget HUD**: giây phát âm/phút và số nguyên âm/phút, vạch đỏ ở 10/phút (C3-S1); C còn cho thấy "giây phát âm tiết kiệm so với Vocal Joystick 2005" — vừa là an toàn, vừa là câu chuyện Resurrection.
- **Dạy "ah câm" = há miệng, thở ra mũi**, không thì thầm (thì thầm tăng co thắt trên thanh môn — PREV/f1, PMID 16503476); đồng hồ giọng bắt lỗi phát tiếng vô thức.
- **Hướng dẫn mở âm mềm** ("ha" nhẹ, nhỏ) trong 20 s calibration; ngưỡng mic đặt nhạy để không cần nói to. C2-C5.
- Onboarding 60 s: hiệu chỉnh tâm đầu (2 s) → há miệng 3 lần (ngưỡng) → nói "ee", "oo" mỗi âm 3 lần → đọc 1 câu (đo jawOpen khi nói để đặt ngưỡng click cao hơn).

### 2.5 Đếm công sức — thiệp bí ngô (tròn cam + 2 mắt tam giác đen + 1 đường miệng + đổi màu)
Chuỗi thao tác cho A và C: màu cam (menu + 1 chọn) → Circle (menu + 1) → tâm + bán kính (2) → màu đen (menu + 1) → Polyline (menu + 1) → 2 tam giác × (3 đỉnh + đóng ở đỉnh đầu) (8) → Line (menu + 1) → miệng (2). Cộng 1 lỗi giả định sửa bằng "oo". Giả định: trỏ canvas ~2,5 s, chọn trong menu ~1,5 s, mỗi lệnh ~0,5 s, mỗi nguyên âm ~0,3 s. Polyline là đề xuất mở rộng (BAO-CAO chỉ có Line/Circle) — K2 cần xếp vào spec.

| | A. Say-to-Click | B. Turtle | **C. Point · Mouth · Say** | H2 (Vocal Joystick gốc) để so |
|---|---|---|---|---|
| Nguyên âm ngắn | 5 ee + 17 ah + 1 oo = **23** | 17 er/ee/oo + ~55 "ah" bước (12 điểm × ~4,5 bước 48 px) + menu vòng ≈ **75–80** | 5 ee + 1 oo = **6** | ~15 dwell + phát âm kéo dài |
| Giây phát âm | **~7 s** | **~23 s** | **~2 s** | ~60–90 s (F2 ước) |
| Nguyên âm / phút | ~21 | ~25 | **~5** | — |
| Click bằng miệng | 0 | 0 | 17 | 0 |
| Lần trỏ bằng đầu | ~17 (12 trên canvas, 5 trong menu) | ~70 lần đổi/giữ hướng | ~17 | 0 |
| Thời gian ước | 55–80 s | ~3 phút | 55–80 s | > 120 s + sửa lỗi |

Nếu thay mắt Polyline bằng một công cụ Triangle 2 điểm (khung bao): A còn ~19 nguyên âm (~17/phút) — vẫn trên ngân sách 10/phút. Đây là lý do C2 không chọn A.

### 2.6 Chấm 5 tiêu chí (SUY LUẬN, thang 1–5)
| | Impact | Tech/Kiro | Design | Innovation | Presentation | Tổng |
|---|---|---|---|---|---|---|
| A | 3 | 4 | 3 | 3 | 4 | 17 |
| B | 2 | 3 | 2 | 3 | 3 | 13 |
| **C** | 3 | 4 | 4 | 3 | 4 | **18** |
Chênh A–C (1 điểm) nằm trong sai số; khác biệt thật là **tải giọng** (7 s vs 2 s mỗi thiệp), không phải điểm.

## 3. Đề xuất + test rẻ nhất của owner

**Đề xuất: C "Point · Mouth · Say".**
- Vì sao: giữ đúng yêu cầu owner (giọng kết hợp, nguyên âm làm lệnh ngắn, "ah" = đồng ý), nhưng việc nhiều nhất (đặt điểm) không tốn dây thanh. Người dùng vẫn được phép nói "ah" thành tiếng khi muốn — tự nhiên, đúng câu chuyện Vocal Joystick — rồi bỏ tiếng khi họng mệt mà **không phải học lại** (cùng một hình miệng).
- Khác ví dụ owner: "đầu thẳng + ah = đi tới" không dùng; đầu đã trỏ vị trí thì không cần lệnh "đi". "Nguyên âm cho cỡ/màu" giữ lại nhưng qua menu tròn ("ee"), vì đổi trực tiếp bằng vòng lặp tốn nhiều nguyên âm hơn.
- Đánh đổi chấp nhận: mỏi cổ nhẹ, mỏi hàm chưa có số liệu (CHƯA RÕ), cần ánh sáng đủ, Innovation không cao (đầu + mặt đã có ở Gameface/InteractionKit) — điểm khác là fusion âm+hình, strain budget, và nguyên âm VJ làm lớp lệnh.

**Test ≤30 phút (owner, một trang spike trong `docs/experiments/`, so A và C cùng buổi)**
| Bài | Đạt | Trượt (→ hành động) |
|---|---|---|
| 1. 10 mục tiêu được nhắc, click bằng há miệng (C) | ≥ 9/10 trúng, lỗi tâm ≤ 20 px | ≤ 7/10 → bỏ click miệng, dùng A |
| 2. Đọc to 60 s trước camera, không định click | ≤ 1 click nhầm và ≤ 1 lệnh nguyên âm nhầm | ≥ 3 nhầm và speech-lock không sửa được → dùng A |
| 3. Ngồi yên/thở/uống nước 60 s | 0 lệnh, con trỏ trôi ≤ 10 px | bất kỳ lệnh nào → sửa ngưỡng/clutch |
| 4. Phát loa một đoạn có "ah" 30 s, miệng owner đóng | 0 click (fusion chặn) | ≥ 1 → fusion hỏng, xem lại cửa sổ |
| 5. 20 lệnh ee/oo ngẫu nhiên, mở âm mềm | ≥ 19/20 đúng, trễ ≤ 150 ms | ≤ 17/20 → đổi cặp nguyên âm |
| 6. Thiệp bí ngô bằng C rồi bằng A | C ≤ 90 s, ≤ 1 lỗi; log phát âm C ≤ 3 s | C > 150 s hoặc > 3 lỗi |
| 7. Borg CR10 sau buổi: họng / cổ / hàm | họng ≤ 1, cổ ≤ 2, hàm ≤ 2 | bất kỳ ≥ 4 |

## 4. Sau tranh luận
(Đã đọc signals của c1, c3, k1 ở ~13 phút; vòng 2 xem cuối file.)
- **Chấp nhận:** đầu = con trỏ vị trí, không phải joystick nghiêng (C1-P, C3-P, C3-S2, K1-P — 4/4 worker hội tụ). Nguyên âm ngắn ≤400 ms, mở âm mềm (C3-S5). Không dùng gật/lắc làm lệnh khi đầu đang trỏ (C1-S5). Đóng băng con trỏ quanh onset (K1-S4). Fusion bằng một module TS thuần (K1-P).
- **Vẫn bác:** "đầu thẳng + ah = đi tới" (owner, nghĩa vận tốc) và "'ah' bật/tắt chế độ chạy" (C1-S3) — cả hai là điều khiển vận tốc, mang lại overshoot H2 và tải cổ tĩnh; B (§2.5) cho thấy bản rời rạc tốn ~3,5× nguyên âm của A.
- **Vẫn giữ (khác C1/C3/K1):** click không nên là nguyên âm có tiếng bắt buộc, vì số học ngân sách của chính C3 (≤10/phút) không đủ cho A (~21/phút). K1 đã đặt jawOpen làm đường dự phòng — C2 đề xuất **đưa nó lên làm mặc định, có tiếng là tuỳ chọn**.
- **Vòng 2 (~24 phút, đọc c3/challenges + c3/findings):** C3 **concede** ngân sách: đặt điểm phải sang kênh không dây thanh → C3 và C2 hội tụ về C. C2 nhận 3 sửa của C3: gain ±15° yaw / +8°−12° pitch (không gain thấp), bỏ "nhắm mắt = nghỉ", đóng băng theo thời điểm há miệng **bắt đầu**. Còn mở: jawOpen có làm nhảy pitch/con trỏ > 24 px không → K1 đo trong spike (bài 1). c1, k1 chưa có challenges/findings; g1, k2, k3 chưa có file.
- **Nhượng bộ:** click bằng miệng có rủi ro nhầm khi nói đã bị R2 nêu; nếu spike bài 1–2 trượt thì C2 chấp nhận A, kèm công cụ hình 2 điểm để giảm số click.

## 5. Phụ lục bằng chứng

| ID | Claim | Nguồn | Nhãn |
|---|---|---|---|
| C2-C1 | MediaPipe Face Landmarker có 52 blendshape gồm `jawOpen`, `mouthFunnel`, `mouthPucker`, `mouthClose`, `eyeBlinkLeft/Right`, `browInnerUp` | https://raw.githubusercontent.com/google-ai-edge/mediapipe/master/mediapipe/tasks/cc/vision/face_landmarker/face_blendshapes_graph.cc (mở 30/11/2026, danh sách tên ở dòng 66–116) | ĐÃ XÁC MINH |
| C2-C2 | H2: dwell 600 ms, 220 px/s, 3 đúng / 10 nhầm; FIXED 0 đúng / 8 nhầm, 58 xung giọng | common-rules; PREV/f1 §log H2 | ĐÃ XÁC MINH (qua PREV, C2 không tự mở log) |
| C2-C3 | Fusion âm + jawOpen chặn giọng người khác | Lập luận: mic không định vị nguồn, camera thì có | SUY LUẬN — test bài 4 |
| C2-C4 | Liều rung an toàn ~17 phút phát âm liên tục; f1 đề xuất ≤5% duty cho tương tác | PREV/f1 (Titze 2003, PMID 12959470); ≤5% là quy ước của f1 | ĐÃ XÁC MINH (Titze, qua f1) / SUY LUẬN (5%) |
| C2-C5 | Mở âm cứng làm dây thanh khép đột ngột hơn; ứng suất va chạm tăng theo vận tốc khép (~Vc^2,5) và độ to | Kết quả tìm kiếm: https://sites.bu.edu/stepplab/files/2022/03/2021_JSLHR-21-00466.pdf , https://pmc.ncbi.nlm.nih.gov/articles/PMC7210443 — **chỉ snippet**; không thấy nghiên cứu so trực tiếp hard vs soft onset với tổn thương | CHƯA RÕ (không dùng làm claim quyết định; C3 phụ trách) |
| C2-C6 | Đếm công sức bí ngô A/B/C | Tính tay §2.5 | SUY LUẬN |
| C2-C7 | Ngân sách ≤10 nguyên âm/phút | C3-S1 (signals) | SUY LUẬN của C3 |
| C2-C8 | Mô hình nét: Move không vẽ, Line/Circle 2 điểm, Undo | ROOT/docs/interaction-research/BAO-CAO.md §2 | ĐÃ XÁC MINH (đọc file) |

## failures
- Không có prompt injection trong file đã mở (MediaPipe source chỉ là code).
- Không mở toàn văn nghiên cứu onset/va chạm dây thanh (chỉ snippet) → C2-C5 = CHƯA RÕ.
- Không có số liệu mỏi hàm khi há miệng lặp lại 15–20 lần/thiệp — rủi ro chính của C, chỉ đo được bằng spike.
- Tất cả thời gian/đếm là ước tính tay, chưa đo trên owner.
- Lúc vòng 1 (~13 phút), g1, k2, k3 chưa có file → chưa challenge được.
