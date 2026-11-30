# C3 — Vòng 2: TRỌNG TÀI (Claude) · 30/11/2026

Đã đọc: signals/challenges/findings của c1, c2, c3, g1, k1, k3; signals + findings (phần liên quan) của k2. Thang 1–5, **5 = tốt nhất** (với "tải" thì 5 = ít tải nhất). Mọi điểm là **SUY LUẬN** của trọng tài dựa trên bằng chứng dẫn kèm; chưa ai đo trên owner.

## 0. Hai điều trọng tài phải nói thẳng trước
1. **Ngân sách "≤10 âm/phút, ≤5%" của chính C3 là quy ước thận trọng, không phải ngưỡng sinh lý đã đo.** Titze (17 phút phát âm liên tục; dẫn lại F1, K3 không kiểm được vì 403) cho thấy 10% duty × 15 phút = 90 s phát âm, xa dưới mức đó. Nhưng owner khàn ở H1 sau ~5 phút × 43% ≈ 2 phút phát âm — tức là **liều tổng không dự báo được owner**; nguyên nhân có thể là kiểu phát âm (giữ hơi, ép, to). Hệ quả: G1 đúng khi nói ngân sách của C3 không đủ lý do để bỏ click có tiếng; nhưng C2 cũng đúng là click có tiếng chưa được chứng minh an toàn. **Chỉ một bài đo trên owner phân xử được** (mục 3).
2. **Click câm bằng há miệng không mới — đã xác minh.** Tracky Mouse README: "Open mouth to click - This provides three-button mouse functionality" (raw.githubusercontent.com/1j01/tracky-mouse/main/README.md, mở 30/11/2026, dòng 14 — **ĐÃ XÁC MINH**, khớp G1-C3). Đặt jawOpen làm click mặc định = demo trông như Tracky Mouse + menu.

Ghi chú bằng chứng: Li et al. 2025 (tải cổ tăng theo góc, ngửa lên tệ hơn) — C3 xác minh phần phương pháp/giới thiệu; K3 mở lại thì trang trả rỗng → coi là **xác minh một phần**, số %MVC chưa kiểm.

## 1. Bảng chấm

| # | Phương án (nguồn) | Họng | Cổ/hàm | Chính xác & bền | Dễ học (≤5) | Làm trong 3 ngày | Sức hút demo | Tính mới | **Tổng /35** |
|---|---|---|---|---|---|---|---|---|---|
| G | **G1: Đầu trỏ + 4 nguyên âm ngắn ("ah" = click) + cổng mặt/miệng đơn giản + nút "Voice-Rest" jawOpen** | 4 · ~21 âm/phút ≈10% duty (C2 §2.5) nhưng có lối thoát sang click câm khi mỏi | 4 · gain cao ±15° (C3/G1 đồng thuận); jaw chỉ khi Voice-Rest | 4 · cổng jawOpen cho "ah" chặn TV (C2-C3); neo onset (C1, Kaur 2003 ~95%) | 4 · 5 thứ + 1 nút chế độ | 3 · `apps/` chưa có mã (K1-C1); 2 kiểu click + cổng | 5 · VJ 2005 vs 2.0 thấy ngay, nguyên âm là nhân vật chính | 4 · chưa thấy rival có giọng nguyên âm + đầu + vẽ trên web (G1-C9, CHƯA RÕ phủ toàn bộ) | **28** |
| A | **C2-A Say-to-Click** (≈ K2-P) | 3 · ~23 âm/thiệp, ~7 s phát âm, ~21/phút; không có lối thoát | 4 · như G | 3 · không có cổng miệng → giọng người khác/TV bấm được (C2 bài 4) | 5 · đúng 5 thứ | 4 · một đường DSP duy nhất (K1, R3.6) | 5 · như G | 4 · như G | **28** |
| O | **C1 onset-anchored + Luật 3** (mọi nguyên âm phải khớp hình miệng) | 3 · kênh click còn bỏ ngỏ (C1 §4) | 4 · vị trí, gain cao | 4 · neo onset có số (Kaur 2003, abstract); dư thừa âm↔miệng; nhưng nguy cơ từ chối sai 4 khẩu hình (G1→C1; AdaptaFace 59,7% trước cá nhân hoá) | 4 · thêm "nói rõ khẩu hình" | 2 · 4 ngưỡng blendshape/người chưa có dữ liệu | 4 · demo "TV nói 'ah' mà không bấm" rất trực quan | 5 · kiểm chéo âm↔khẩu hình chưa thấy ở rival (CHƯA RÕ) | **26** |
| K1 | **K1: Đầu tương đối gain thấp + lệnh nguyên âm chỉ khi đầu yên + jawOpen dự phòng/phiếu 2; rate-control giữ làm chế độ B** | 3 · như A | 3 · gain thấp = góc lớn hơn (C3, G1 phản đối; Li 2025) | 3 · head-still gate bỏ lệnh hợp lệ (C1, C2 phản đối; Oviatt kiểu ghép đồng thời — snippet) | 4 | 4 · kế hoạch ngày-giờ chi tiết nhất, CSP/18,8 MB đã tính | 4 | 4 | **25** |
| C | **C2-C Point · Mouth · Say** (jawOpen click mặc định, nguyên âm hiếm) | 5 · ~6 âm, ~2 s/thiệp | 3 · 17 lần há/thiệp, mỏi hàm CHƯA RÕ; pitch nhảy khi há (C3→C2, chưa đo) | 3 · nói/ngáp gây click nhầm (R2 chấm Nod & Chomp NO); fusion giảm một phần | 4 · 5 thứ | 4 · jawOpen là 1 blendshape có sẵn | 3 · trông như head-mouse | 2 · Tracky Mouse "Open mouth to click" ĐÃ XÁC MINH | **24** |
| P | **K3-P: Đầu + pop/tặc lưỡi click** | 4 · không rung dây thanh nhưng mỏi môi/lưỡi chưa đo (K3 tự nêu) | 4 | 3 · báo nhầm khi gõ phím/TV chưa đo; số 88,6% không kiểm được (K3-C12) | 4 | 2 · cần detector thứ hai ngoài MFCC (K1→K3) | 3 | 1 · Tokk (MIT, topic kiroween, tongue click/lip pop — K3-C6, G1-C1) | **21** |
| B | **C2-B Turtle** ("đầu thẳng + ah = đi tới", nghĩa đen) | 1 · ~75–80 âm/thiệp, ~25/phút (C2 §2.5) | 3 · giữ tư thế hướng | 2 · bước 48 px thô; hoặc rate-control → overshoot H2 | 3 · 6 thứ | 4 | 2 · vẽ bậc thang | 2 | **17** |

**Xếp hạng:** G (28) = A (28) > O (26) > K1 (25) > C (24) > P (21) > B (17). Chênh 1–3 điểm nằm trong sai số dự báo; ranh giới thật chỉ có hai: (i) B và P bị loại rõ (họng / đối thủ), (ii) giữa "click có tiếng" (G/A) và "click câm" (C) — quyết bằng bài test mục 3.

## 2. Lựa chọn cuối của trọng tài

**Chọn G, ghép thêm những phần đã được đồng thuận:**
- **Đầu = con trỏ vị trí**, gain cao (toàn canvas ≈ ±15° yaw, +8°/−12° pitch, lệch xuống), One Euro, recenter, hiệu chỉnh offset/range 5 s. *Không* gain thấp mặc định, *không* rate-control, *không* "đầu thẳng + ah = đi tới" (7/7 worker đồng ý hoặc đã rút).
- **"ah" ngắn mềm (≤400 ms) = đặt điểm/đồng ý**, chỉ tính khi **jawOpen tăng trong ±200 ms** (cổng một khẩu hình — nhận phản đối của G1 với Luật 3 đầy đủ của C1; ee/oo/er chỉ cần cổng có mặt người trong khung).
- **Vị trí lệnh = ring buffer, lấy mẫu t_onset − 100 ms** (K1 tính 300 ms = 66 px ở 220 px/s là quá dài; C1/C2 đúng là không đòi đầu yên).
- **ee = menu tròn (công cụ/màu/cỡ), oo = undo/huỷ, er = tuỳ chọn/để trống v1**; bảng âm→lệnh là dữ liệu trong Profile (K2).
- **Đồng hồ giọng + Voice-Rest:** HUD hiện giây phát âm/phút; khi > 10 âm/phút kéo dài 2 phút, hoặc owner bấm "họng mệt", app đề nghị chuyển click sang **há miệng câm** — *cùng khẩu hình "ah"*, không phải học lại (ý hay nhất của C2, giữ làm chế độ phụ). Thiết kế `CommandSource` trừu tượng ngay từ đầu (K1→K2, ~1 giờ).
- **Cắt trước nếu trễ:** Classic Mode 2005 (G1) → chỉ là đoạn video so sánh; cổng khẩu hình cho ee/oo.
- **Bắt buộc ngoài mapping:** chặn telemetry MediaPipe bằng CSP `connect-src 'self' blob:` (K2, issue #6407) — nếu không, cam kết "100% cục bộ" sai trước giám khảo.

Vì sao không chọn C dù họng tốt nhất: họng là rủi ro **có thể đo trong 30 phút và có lối lùi rẻ** (Voice-Rest dùng chung code), còn tính mới bị trùng Tracky Mouse là rủi ro **không sửa được** bằng kỹ thuật. Vì sao G hơn A: cùng điểm, nhưng G có cổng miệng chặn tiếng TV/người khác và có đường lùi khi họng mệt; A không có.

## 3. Bài test quyết định 30 phút cho owner (cần trang spike K1: MediaPipe tự host + mic worklet + HUD log)

| Phút | Bài | Đạt (tất cả) | Trượt → hành động |
|---|---|---|---|
| 0–4 | **T1 Máy:** mặt trong khung, mic mở, ngồi yên 60 s; DevTools Network | camera ≥ 24 fps; âm ≥ 98 khung/s; ≤ 3 lần khựng > 50 ms; **0 request ngoài origin** | camera < 15 fps → DSP vào worklet, đo lại; còn request ngoài → sửa CSP trước khi làm gì khác |
| 4–7 | **T2 Hiệu chỉnh:** 4 âm × 5 lần ~250 ms, mở âm mềm "ha"; 20 lệnh ngẫu nhiên | ≥ 18/20 đúng; nhận ≤ 150 ms sau onset | ≤ 16/20 → bỏ er, chỉ giữ ah/ee/oo |
| 7–12 | **T3 Đặt điểm có tiếng:** 20 mục tiêu 24 px, "ah" + cổng jawOpen + lấy mẫu onset − 100 ms | ≥ 18/20 trúng; lỗi trung vị ≤ 12 px; độ dịch con trỏ do há miệng (đầu giữ yên) p95 ≤ 24 px | < 15/20 → thêm snap 24 px; dịch > 24 px → cổng jawOpen chỉ dùng làm bộ lọc, không lấy thời điểm từ miệng |
| 12–24 | **T4 Họng (quyết định chính):** 12 phút liên tục vẽ thiệp bí ngô (lặp lại), click **có tiếng**; HUD ghi duty và âm/phút | duty ≤ 10% và ≤ 20 âm/phút; họng ≤ 1/10 ngay sau **và** sau 60 phút; không khàn khi nói câu thử "ah" 3 s trước/sau; cổ Borg ≤ 2; mỗi thiệp ≤ 90 s | **Họng ≥ 2/10 hoặc khàn → đổi mặc định sang C (click câm), giữ nguyên âm cho ee/oo** — code dùng chung, chỉ đổi cấu hình. Cổ > 2 → tăng gain / kiểm lại dải |
| 24–30 | **T5 Nhầm:** 2 phút video người nói (loa) + owner đọc to 60 s + 30 s phát đoạn có "ah" từ loa với miệng owner đóng | ≤ 1 lệnh nhầm tổng; **0 click** từ "ah" của loa | ≥ 3 nhầm → tăng ngưỡng ngắn ≤ 400 ms + im lặng trước ≥ 300 ms; còn click từ loa → cổng miệng hỏng, sửa cửa sổ ±200 ms |

**T4 là bài quyết định:** nó trả lời câu hỏi duy nhất còn tranh cãi giữa G/A và C. Đạt → G. Trượt họng → C với nguyên âm làm lệnh hiếm (chấp nhận Innovation thấp hơn, câu chuyện demo chuyển sang "Voice-Rest: Vocal Joystick biết bảo vệ họng bạn").

## 4. Sau tranh luận (vị trí của C3 đổi gì so với vòng 1)
- **Đổi:** C3-P vòng 1 nghiêng về click không dây thanh (theo C2). Sau khi xác minh Tracky Mouse và nhìn lại số Titze, C3 **không còn coi ≤10 âm/phút là ngưỡng cứng**; chấp nhận lập luận G1 (giới hạn ≤10% duty cho phiên ngắn) **với điều kiện T4 đạt**.
- **Giữ:** đầu = vị trí, gain cao, dải nhỏ lệch xuống; bác rate-control và "đầu thẳng + ah = đi tới"; mở âm mềm; đồng hồ giọng bắt buộc.
- **Chấp nhận từ người khác:** C1 neo onset (rút xuống 100 ms theo K1); C2 cổng "ah"↔jawOpen và Voice-Rest cùng khẩu hình; G1 bỏ Luật 3 đầy đủ trong v1; K2 chặn telemetry; K1 `CommandSource` + T1 làm cổng CPU.
- **Còn bác:** K1 gain thấp mặc định và head-still gate; K3 pop (Tokk); C2-B Turtle.

## 5. Phụ lục & failures
- C3-R1 · Tracky Mouse README dòng 12–14, 56–65 ("Dwell to click", "Blink to click", "Open mouth to click") — https://raw.githubusercontent.com/1j01/tracky-mouse/main/README.md — ĐÃ XÁC MINH 30/11/2026.
- Các số khác dẫn lại từ file worker (ID ghi trong bảng); trọng tài không mở lại nguồn gốc trong 15 phút.
- failures: Li 2025 chỉ xác minh một phần (K3 không mở được); Titze 17 phút không kiểm lại (403 theo K3); toàn bộ số đếm âm/thiệp là ước tính tay của C2; tất cả điểm là dự báo, chưa có đo trên owner. Không phát hiện prompt injection.
