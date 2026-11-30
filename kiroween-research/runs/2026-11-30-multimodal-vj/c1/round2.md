# C1 · Vòng 2 · PROPOSER — Thiết kế tương tác cuối "Point · Say-or-Mouth" (30/11/2026)

Đã đọc: signals/challenges/findings của c1, c2, c3, g1, k1, k2, k3 (k2 không có challenges.md). Mọi tham số số học dưới đây là *initial* (SUY LUẬN), chỉnh bằng test §6.

## 1. Tóm tắt (5 dòng)
1. **Đầu = vị trí con trỏ** (gain cao, toàn canvas trong ±15° yaw / +8°…−12° pitch, One Euro, snap 24 px). 7/7 worker hội tụ; ví dụ "đầu thẳng + ah = đi tới" bị loại dưới mọi dạng di chuyển.
2. **Một động từ duy nhất "ah = làm ở đây"**, nhận qua **hai đường tương đương**: "ah" ngắn có tiếng **hoặc** há miệng hình "ah" không tiếng (giữ ≥250 ms). Cùng một khẩu hình → chuyển từ có tiếng sang câm khi họng mệt mà không học lại. Đây là điểm hoà giải G1/K2 (giữ giọng làm bản sắc) với C2/C3 (ngân sách họng).
3. **Chỉ 3 nguyên âm trong v1:** `ah` = đặt/xác nhận, `ee` = menu tròn (công cụ · màu · cỡ), `oo` = huỷ/undo. `er` để trống (dễ lẫn với `ah`/`ee` khi ngắn — C3). ≤5 điều phải nhớ.
4. **Năm luật hợp nhất:** chia vai kênh; chốt vị trí tại onset − 100 ms; luật burst (120–600 ms, im ≥300 ms trước, trơ 400 ms); cổng mặt + chuyển động miệng cho mọi lệnh có tiếng; ngân sách giọng có HUD.
5. Rủi ro chưa đo: độ chính xác nguyên âm **ngắn** thật (H1 99,3% là âm kéo dài), jawOpen có làm lệch con trỏ không, mỏi hàm, CPU main thread. Một test 30 phút (§6) quyết cả bốn và quyết mặc định có tiếng hay câm.

## 2. Bảng ánh xạ đầy đủ

| Thao tác | Đầu vào chính | Đường câm / dự phòng | Ghi chú & nguồn |
|---|---|---|---|
| **Di chuyển con trỏ** | Đầu → vị trí tuyệt đối (yaw/pitch − tư thế trung tính) × gain; One Euro; snap 24 px tới điểm/handle/nút gần nhất | — (đầu luôn bật, 0 phát âm) | C3 (gain/dải, Li 2025), C2 (snap), K2 R13. **Move không bao giờ vẽ** (BAO-CAO, D-18) |
| **Đặt điểm / xác nhận / bấm nút** | `ah` ngắn có tiếng (burst 120–600 ms) | Há miệng hình "ah" không tiếng, `jawOpen` > ngưỡng cá nhân giữ ≥250 ms; onset = lúc jawOpen **bắt đầu** tăng | Cùng ngữ nghĩa trên canvas, ô menu, nút dock (C2 "một động từ"). Vị trí = vị trí đã chốt (Luật 2) |
| **Bắt đầu / kết thúc nét** | Line/Circle: `ah` #1 = điểm A → preview theo đầu → `ah` #2 = điểm B, ghi 1 hình. Freehand: `ah` = hạ bút, `ah` lần nữa = nhấc bút | Như trên bằng há miệng | K2 R9.3'/R9.4'; giữa A và B người dùng được nghỉ, thở tự do (G1 §3.1). Không cần giọng trong lúc vẽ nét |
| **Chọn công cụ** | `ee` → menu tròn tại con trỏ, vòng trong = {Move, Freehand, Line, Circle}; trỏ đầu tới ô → `ah` | `ee` không có đường câm trực tiếp → **nút "Menu" trên dock** (72 px) bấm bằng há miệng | C2 (menu tròn). Bỏ "NEXT_TOOL vòng lặp" của K2: vòng lặp tốn nhiều âm hơn và người dùng phải đếm |
| **Màu** | Vòng giữa của cùng menu: 8 màu Halloween cố định | Như trên | Giữ ý chủ dự án "nguyên âm cho màu", nhưng qua 1 menu (2 lệnh/lần đổi) |
| **Cỡ nét** | Vòng ngoài của menu: S / M / L | Như trên | Như trên |
| **Huỷ** (hình đang preview, menu đang mở) | `oo` | Quay đầu ra ngoài vùng nghỉ cũng huỷ preview/menu | K2 R9.4', C2 |
| **Undo** (khi rảnh) | `oo` + toast "↶ undo Circle" 1,5 s | Nút "Undo" trên dock | **Cổng chặt hơn** cho lệnh phá huỷ: trong v1 yêu cầu chuyển động môi (Luật 4); P1: khớp khẩu hình tròn môi `mouthPucker/Funnel` riêng cho `oo` |
| **Redo** (P1) | Nút dock "Redo" | — | Làm undo nhầm trở nên rẻ (C1 vòng 1) |
| **Nghỉ / tạm dừng** | Quay đầu ra ngoài ±20° yaw hoặc cúi > 20° trong ≥1 s → con trỏ đóng băng, khoá mọi lệnh, mic "không nghe" | Mất mặt > 500 ms cũng tự nghỉ (K2 R13.5) | C2/C3 (bỏ "nhắm mắt = nghỉ" vì chớp lâu gây nhầm). Không có dwell nào trên canvas (H2: 3 đúng/10 nhầm) |
| **Neo lại tâm (recenter)** | Tự động khi quay về từ nghỉ: giữ đầu yên 1 s → tư thế hiện tại thành tâm mới | Nút dock "Tâm" | C3 N3 (Tracky Mouse #103: người hạn chế cổ cần offset/dải cấu hình), K2 R13.6 |
| **Hiệu chỉnh** | 2 s tâm + 4 góc; 3 âm × 5 lần ~250 ms (không giữ 2,5 s); 3 lần há miệng; đọc 1 câu (đo jawOpen khi nói để đặt ngưỡng) | Bỏ qua phần âm nếu chọn chế độ câm | K1 (hiệu chỉnh âm ngắn), C2 onboarding 60 s. Ghi blendshape song song → dữ liệu cho P1 khớp khẩu hình |
| **Classic Mode 2005** (P1, chỉ demo) | Giữ nguyên âm = hướng (VJ gốc) 3 s, HUD đỏ 43% | — | G1 §3.1 — câu chuyện Resurrection; K2 gắn nhãn R4.2–R4.6 "Classic, P1" |

**Số thứ phải nhớ: 5** — đầu trỏ · `ah`/há miệng = làm ở đây · `ee` = menu · `oo` = huỷ/undo · quay đi = nghỉ.

## 3. Luật hợp nhất

| # | Luật | Chi tiết (initial) | Nguồn |
|---|---|---|---|
| L1 | **Chia vai kênh** | Đầu chỉ làm vị trí liên tục + vùng nghỉ. Âm/miệng chỉ làm lệnh rời rạc. Không gật/lắc làm lệnh. Không âm nào di chuyển con trỏ | C1 R1, VJ 2005 "discrete but not continuous" (ĐÃ XÁC MINH), Talon wiki |
| L2 | **Chốt vị trí theo onset** | Ring buffer 1 s vị trí con trỏ, timestamp chung `performance.now()` (âm: thời điểm quyết định − trễ khung/hàng đợi; video: `captureTime`). Lệnh dùng vị trí tại **t_on − 100 ms**, giữ con trỏ tới hết burst + 100 ms. **Không** có cổng "đầu phải yên" | K1 (100 ms, căn đồng hồ), C2/C3 (bỏ cổng đầu yên), K2 R14.7 (khung chốt — lead 150→100 ms theo K1: 300 ms = 66 px ở 220 px/s). Kaur 2003: lệch thật 150–1200 ms với gaze → Δ chỉnh được theo người |
| L3 | **Luật burst có tiếng** | Burst 120–600 ms; cổng đóng ≥300 ms trước onset; >600 ms bị bỏ (chặn ngân và nói liên tục); trơ 400 ms sau mỗi lệnh; nhãn = đa số argmax các khung có tiếng | K2 R14.2–R14.4 (pre-silence 400→300 ms theo C3 C2), K1 §5 |
| L4 | **Cổng nghe-nhìn** | Lệnh có tiếng chỉ tính khi: mặt có trong khung **và** có chuyển động miệng (max Δ của `jawOpen`, `mouthPucker`, `mouthFunnel`, `mouthStretch` so với nền vượt ngưỡng cá nhân) trong [t_on − 200, t_on + 300] ms. Lệnh câm (`jawOpen` giữ ≥250 ms) không cần âm. Âm + miệng cùng lúc → bắn ngay ở onset (nhanh hơn đường câm) | C2-S4/C2-C3, C1 R3 **thu hẹp theo G1** (bỏ ép 4 khẩu hình riêng trong v1) |
| L5 | **Ngân sách giọng** | HUD: giây phát âm/phút, âm/phút, % thời gian. Vàng ở >10 âm/phút (C3), đỏ ở >10% thời gian phát âm trong 2 phút (G1) → toast gợi ý "đổi sang há miệng câm"; chế độ "Họng nghỉ" bật 1 chạm | C3 V1, G1 thách C3, f1 (≤5%) |

Kiến trúc: `HeadPointer`, `CommandDetector`, `Fusion` là hàm thuần TS trong `vj-dsp`/`vj-fusion` (K1, K2); nguồn lệnh trừu tượng `CommandSource = voiceBurst | mouthHold` (K1 thách K2) — cả hai **P0**.

## 4. Dự phòng

| Tình huống | Dự phòng | Nhãn |
|---|---|---|
| **Phòng ồn / TV / người khác nói** | (1) L4 chặn âm không kèm miệng người dùng. (2) Hiệu chỉnh nền ồn 3 s khi mở app; nếu SNR thấp hoặc >2 lệnh bị L4 chặn/phút → banner "Phòng ồn — dùng há miệng câm", tắt nghe giọng nhưng giữ đường câm. (3) Quay đi = mic không nghe | SUY LUẬN, test bài T4 |
| **Họng mệt / khàn** | L5 → chế độ câm; mọi thao tác vẫn làm được (ah→há miệng, ee→nút Menu, oo→nút Undo) | SUY LUẬN |
| **Không há miệng được** (liệt mặt, TMJ, khó cử động hàm) | Chế độ "Chỉ giọng": tắt điều kiện miệng của L4, bù bằng L3 chặt hơn (pre-silence 500 ms, burst ≤400 ms) + chỉ nhận khi mặt hướng vào màn hình (yaw trong vùng làm việc). Xác nhận câm thay thế: **nhướn mày** (`browInnerUp` giữ ≥300 ms) — GIẢ THUYẾT, chưa đo nhầm | GIẢ THUYẾT |
| **Không nói được và không há miệng được** | Nhướn mày = xác nhận; dock có nút Menu/Undo/Tâm cỡ ≥72 px; dwell **chỉ** trên nút dock (800 ms, có vòng đếm), không bao giờ trên canvas | GIẢ THUYẾT; ngoài phạm vi chính |
| **Mất mặt / thiếu sáng** | Giữ vị trí cuối, khoá xác nhận (K2 R13.5), banner "Không thấy mặt" | K2 |
| **CPU yếu (camera < 15 fps)** | Chuyển MFCC vào AudioWorklet (K1 T1); vẫn trượt → giảm độ phân giải video; vẫn trượt → chỉ giọng | K1 |

## 5. Giữ / bỏ theo từng worker

| Worker | Giữ | Bỏ / sửa | Vì sao |
|---|---|---|---|
| **C1** (tôi) | L1 chia vai; L2 chốt onset + ring buffer; ý cổng dư thừa nghe-nhìn | Luật 3 bản đầy đủ (khớp 4 khẩu hình riêng) hạ xuống P1 và chỉ cho `oo`; C1-S3 "ah bật chạy" (đã rút) | G1 đúng: chưa có ngưỡng blendshape cho từng âm, false reject cao; AdaptaFace 59,7% trước cá nhân hoá |
| **C2** | Đầu vị trí; "một động từ làm ở đây"; menu tròn `ee`; `oo` huỷ/undo theo ngữ cảnh; há miệng câm khi giữ 250 ms, onset theo lúc bắt đầu tăng; fusion "ah"+jawOpen; quay đi = nghỉ; snap 24 px; onboarding; HUD | **Không** đặt há miệng câm làm mặc định duy nhất | G1: 17/23 thao tác bằng há miệng trông như Tracky Mouse/Gameface (Innovation 2); K2: bỏ phí ~55 tiêu chí MFCC. Giải: hai đường **ngang nhau**, test quyết mặc định |
| **C3** | Gain cao, dải ±15°/+8…−12°, recenter, onset mềm "ha", ≤5 thứ nhớ, dùng 3 âm thay 4, Midas test, bảng nhóm người dùng → mọi lệnh giọng có đường thay thế | Ngân sách ≤10 âm/phút **không** là luật cứng | G1 chỉ ra phiên ngắn với âm có tiếng ≈ 10% duty vẫn giảm 4–8× so với H1; giữ 10/phút làm ngưỡng cảnh báo, không chặn |
| **K1** | Căn đồng hồ hai kênh; lead 100 ms; cửa sổ ghép [−200, +100]; `CommandSource` trừu tượng; hiệu chỉnh âm ngắn; T1 CPU; CSP `'wasm-unsafe-eval'`; tự host 18,8 MB; kế hoạch 3 ngày + danh sách cắt | "Gain thấp" mặc định; cổng "đầu phải yên"; chế độ B rate-control (chỉ giữ nếu T3 cần so) | C3/G1: gain thấp tăng góc cổ; C2: cổng đầu yên mất lệnh hợp lệ; rate-control = overshoot H2 + cổ tĩnh |
| **K2** | Thiết kế cộng thêm (107/135 tiêu chí giữ); R13 head pointer; R14 burst + latch; R9' (Move mặc định, 2 điểm, CANCEL=undo khi rảnh); tham số *initial*; **phát hiện telemetry MediaPipe → CSP `connect-src 'self' blob:`** | Lead 300→100 ms; NEXT_TOOL/NEXT_STYLE → MENU (radial); jawOpen từ P1 → **P0** (đường câm + cổng L4 cần blendshape, MediaPipe đã trả sẵn, ~1–2 h) | K1 tính 66 px; menu ít âm hơn vòng lặp khi có 4 công cụ + 8 màu + 3 cỡ; đường câm là an toàn họng, không phải tuỳ chọn |
| **K3** | Đầu = con trỏ; tự host WASM (ví dụ chính thức dùng CDN `@latest`); One Euro BSD; không dwell; WebGazer NO (GPLv3); nguyên âm ≤0,3 s | Pop/tặc lưỡi làm click | Tokk (MIT, Kiroween 2026) trùng cơ chế; cần detector thứ hai ngoài MFCC (K1) |
| **G1** | Giữ 4-vowel engine làm bản sắc; giọng có tiếng là đường được dạy đầu tiên trong demo; cổng mặt/miệng đơn giản; Classic Mode 2005 (P1); kịch bản 90 s; HUD liều rung làm câu chuyện | `er` = màu/cỡ (bỏ: dùng menu); chấm Innovation "B = 2" chỉ đúng nếu câm là đường **duy nhất** | Với "Say-or-Mouth" demo vẫn là giọng + đầu; đường câm là an toàn, hiện ở phút cuối ("họng mệt? cùng khẩu hình, không tiếng") |
| **Chủ dự án** | Nguyên âm làm lệnh ngắn; màu/cỡ/xác nhận bằng nguyên âm; "ah = đồng ý"; đầu cho hướng | "Đầu thẳng + ah = đi tới" | Mọi dạng di chuyển bằng âm: bước = ~75–80 âm/thiệp (C2), bật chạy = rate-control (H2 overshoot) |

## 6. Test ≤30 phút cho chủ dự án (một trang spike trong `docs/experiments/`, chạy K1+K2+C2)

| Bài | Phút | Cách làm | Đạt | Trượt → hành động |
|---|---|---|---|---|
| T1 CPU + mạng | 4 | Ngồi yên 60 s, mic + camera bật; DevTools Network | camera ≥24 fps; âm ≥98 khung/s; ≤3 lần khựng >50 ms; **0 request ngoài origin** | CPU: MFCC vào worklet. Mạng: sửa CSP trước khi code tiếp |
| T2 Âm ngắn | 6 | Hiệu chỉnh 3 âm × 5. Rồi 30 lệnh (10 mỗi âm, ~250 ms, cách 2 s) | ≥27/30 đúng; trễ bắn p50 ≤150 ms | <24/30 → đổi bộ âm; vẫn trượt → mặc định câm |
| T3 Đặt điểm + chốt | 6 | 10 mục tiêu 24 px bằng `ah` có tiếng, rồi 10 bằng há miệng câm; log độ lệch có/không chốt | Mỗi đường ≥9/10, lỗi trung vị ≤20 px; jawOpen 0→0,6 với đầu cố định làm dịch ≤24 px sau chốt | Câm <8/10 → câm thành P1, dùng nhướn mày cho người không nói |
| T4 Ồn | 5 | 2 phút loa phát người nói + 1 phút chủ dự án đọc to, không định ra lệnh | ≤1 lệnh nhầm với L4 bật (ghi số khi tắt) | ≥3 → tăng pre-silence 500 ms; vẫn ≥3 → bắt buộc khớp khẩu hình |
| T5 Thiệp bí ngô | 6 | Vẽ 2 lần: (a) có tiếng, (b) câm | (a) ≤90 s, ≤1 lỗi; HUD phát âm ≤10% | (a) >150 s → xem lại menu |
| T6 Tải | 3 | Borg CR10 họng / cổ / hàm ngay sau và sau 1 giờ | họng ≤1, cổ ≤2, hàm ≤2 | **Họng ≥2 → mặc định đổi sang câm** (0 dòng code, chỉ đổi onboarding); hàm ≥4 → câm chỉ là dự phòng |

**Quy tắc chọn mặc định:** T3 cả hai đạt + T6 họng ≤1 → dạy có tiếng trước (bản sắc VJ). T6 họng ≥2 → dạy câm trước, giọng cho `ee`/`oo`. T2 trượt → câm là chính, sản phẩm mất phần lớn tính "Vocal" — báo chủ dự án trước khi build thêm.

## 7. Sau tranh luận (vị trí cuối của C1)
- **Chấp nhận:** đầu vị trí gain cao (C3/G1); bỏ cổng đầu yên (C2); lead 100 ms (K1); jawOpen câm (C2) như đường ngang hàng; giữ giọng có tiếng làm bản sắc (G1); spec cộng thêm R13/R14/R9' + CSP chặn telemetry (K2); pop bị loại (G1/K1/K3).
- **Vẫn bác:** mọi dạng "âm = di chuyển"; dwell trên canvas; gain thấp mặc định; pop làm click; một kênh duy nhất làm click (câm-only hoặc tiếng-only).
- **Còn mở (test quyết):** mặc định có tiếng hay câm (T3/T6); có cần khớp khẩu hình cho `oo` (T4); nhướn mày có dùng được cho người không há miệng (chưa ai đo — GIẢ THUYẾT).

## 8. Phụ lục bằng chứng & failures
- Nguồn dùng: C1-C1 (Bilmes 2005, ĐÃ XÁC MINH), C1-C3 (Kaur 2003, ĐÃ XÁC MINH abstract), C2-C1 (danh sách blendshape MediaPipe, ĐÃ XÁC MINH bởi C2), C3-C3/C5 (Li 2025, Tracky Mouse #103, ĐÃ XÁC MINH một phần bởi C3), K2 (spec counts, telemetry issue #6407 — ĐÃ XÁC MINH bởi K2), K3-C1…C6 (giấy phép/đối thủ, ĐÃ XÁC MINH bởi K3), G1-S1…S3 (đối thủ, ĐÃ XÁC MINH bởi G1). Tôi **không mở lại** các nguồn của worker khác trong vòng này.
- Toàn bộ bảng ánh xạ, luật L1–L5, ngưỡng và dự phòng là **SUY LUẬN/GIẢ THUYẾT** của C1, tổng hợp từ các worker; chưa có số đo nào trên nguyên âm ngắn thật, jawOpen click, nhướn mày hay CPU chung.
- failures: không truy cập mạng vòng này; không phát hiện prompt injection trong file đã đọc; k2 không có challenges.md.
