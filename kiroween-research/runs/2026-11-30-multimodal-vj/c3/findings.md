# C3 — Tải giọng, tải cổ, tải nhận thức, ai cần (Claude) · 30/11/2026

## 1. Tóm tắt 5 dòng
1. **Nguyên âm ngắn an toàn nếu có ngân sách:** mỗi âm 150–400 ms, trung bình ≤10 âm/phút → ≤5% thời gian phát âm (H1 là ~43%) → liều rung giảm ~8 lần. Mapping nào cần >20 âm/phút là sai thiết kế (C3-C1).
2. **Cổ: trỏ vị trí tuyệt đối, gain cao, dải nhỏ, lệch về phía cúi.** Rate-control (nghiêng = joystick) bắt giữ cổ lệch tĩnh; EMG cổ tăng theo góc và tăng mạnh khi ngửa lên (Li 2025) (C3-C3, C3-C4).
3. **Nhận thức: tuần tự "trỏ rồi bấm", ≤5 thứ phải nhớ, mỗi kênh một vai.** Combo đồng thời (đầu + âm cùng lúc làm một lệnh) khó cho người mới/người già (SUY LUẬN, C3-C6).
4. **Nhóm hợp nhất: RSI/đau tay và SCI C5–C6 (giọng + cổ còn tốt). ALS thể hành tủy và CP thể múa vờn khớp kém** (khó nói, đầu run) → giọng phải là kênh phụ, có lối thay thế (C3-C7).
5. **Bằng chứng người dùng thật 2024–2026 mỏng:** tìm được maintainer Tracky Mouse (có "limited neck mobility") đòi dải nghiêng cấu hình được (2026-01-19); không tìm được bài Reddit/diễn đàn ALS/SCI trực tiếp trong time box.

## 2. Bảng chính: rủi ro · bằng chứng · giới hạn thiết kế · test 30 phút

| # | Rủi ro | Bằng chứng (nhãn) | Giới hạn thiết kế đề xuất | Test ≤30 phút |
|---|---|---|---|---|
| V1 | Liều rung tích lũy (khàn) | H1: 43% khung có tiếng, khàn sau ~5 phút (TRẢI NGHIỆM NGƯỜI DÙNG). Titze 2003 ~17 phút phát âm liên tục là mức an toàn; hồi phục 90% sau 4–6 h (dẫn lại F1, F1 ghi ĐÃ XÁC MINH) | Âm 150–400 ms; **≤10 âm/phút trung bình, ≤3 âm/5 s**; thời gian phát âm ≤5%/phiên; UI hiện "đồng hồ giọng" (giây phát âm/phút) | Log: tổng giây có tiếng / thời gian vẽ. Đạt ≤5% |
| V2 | Mở âm cứng (hard glottal attack) | Hard onset có open quotient chu kỳ đầu thấp hơn soft onset (nghiên cứu photoglottography, chỉ đọc tóm tắt kết quả tìm kiếm → **CHƯA RÕ** mức chứng cứ); ca sĩ thường được dặn tránh hard attack (poster UNT, snippet) | Hướng dẫn "**ha**" hoặc "ah" nhẹ, không bật "ʔa"; ngưỡng mic nhạy để không phải nói to; không thưởng tốc độ onset | Chủ dự án tự nghe: 20 âm "ha" nhẹ vẫn nhận ≥95% |
| V3 | Âm lượng to | Năng lượng va chạm tăng theo độ to (Titze & Hunter 2015, dẫn lại F1) | Ngưỡng RMS thấp + AGC; cảnh báo nếu dB cao liên tục | Đo RMS trung bình; đạt nếu nhận ổn ở giọng nói thường |
| N1 | Giữ cổ lệch tĩnh (rate-control) | Li et al. 2025: giữ đầu trên đường chân trời → EMG tăng "slowly and steadily"; khối >15 phút gây khó chịu (ĐÃ XÁC MINH phần phương pháp, 30/11/2026) | **Không dùng nghiêng = vận tốc làm chế độ chính.** Vị trí tuyệt đối: dừng = cổ về trung tính | So sánh 2 phút vẽ mỗi chế độ, Borg CR10 cổ |
| N2 | Góc xoay lớn, ngửa lên | Li 2025: tải tăng theo góc, ngửa lên tăng mạnh hơn cúi; vùng thấp ≈ yaw −30…+20°, cúi luôn thấp (phần kết quả là tóm tắt từ trang, **cần kiểm hình**) | Gain sao cho **toàn canvas ≈ ±15° yaw, +8°/−12° pitch**; tâm dải lệch xuống; giới hạn cứng ≤±25° | Đo góc max trong log khi vẽ thiệp; đạt nếu 95% mẫu trong ±15°/±12° |
| N3 | Vị trí camera/tư thế làm lệch dải | Tracky Mouse #103 (2026-01-19, maintainer): mapping cố định khiến "tilt your head unnaturally far down"; muốn dải + offset cấu hình "for users with limited neck mobility (such as myself)" (TRẢI NGHIỆM NGƯỜI DÙNG, ĐÃ XÁC MINH github.com/1j01/tracky-mouse/issues/103, 30/11/2026) | Hiệu chỉnh 5 giây (nhìn tâm + 4 góc) đặt **offset + range**; lệnh "neo lại tâm" (recenter) bất kỳ lúc nào | Đổi tư thế ngồi giữa phiên; recenter ≤2 s, không cần hiệu chỉnh lại |
| N4 | Rung/trôi con trỏ khi bấm | K1-S4, C2-S5 (SUY LUẬN) | One Euro; **đóng băng con trỏ ±150 ms quanh onset** giọng/miệng; dead zone chỉ ~0,5–1° cho jitter (vị trí tuyệt đối không cần dead zone lớn) | 20 lần đặt điểm vào ô 24 px; đạt ≥18/20 |
| M1 | Tải hàm khi click bằng há miệng | F1 dẫn AdaptaFace (mỏi hàm); C2 đề xuất jawOpen click | Nếu dùng: ngưỡng thấp (há nhẹ), giữ ≥250 ms; ≤15 click/phút | Borg hàm sau 10 phút |
| C1 | Tải nhận thức combo | SUY LUẬN (không mở nguồn sơ cấp trong time box; C1 đang lo phần Oviatt) | **≤5 lệnh**; tuần tự; bảng nhắc luôn hiện; v1 dùng **2–3 nguyên âm** dù bộ phân loại có 4 (ee/er dễ lẫn với người mới — GIẢ THUYẾT) | Người chưa thấy app: vẽ bí ngô với bảng nhắc, ≤2 lần hỏi |
| C2 | Midas touch (bấm nhầm khi nói chuyện/ho) | H2: 10 nhầm/3 đúng (TRẢI NGHIỆM NGƯỜI DÙNG) | Lệnh giọng chỉ nhận khi âm ngắn (≤500 ms) và có im lặng trước ≥300 ms; lệnh "tạm dừng nghe" | Nói chuyện 60 s cạnh máy; đạt ≤1 lệnh nhầm |

## 3. Khuyến nghị
**C3-P (giữ nguyên, đã đối chiếu C1/C2/K1):** Đầu = trỏ vị trí tuyệt đối (gain cao, dải nhỏ lệch xuống, recenter). Bấm tần suất cao (đặt điểm) = kênh ít phát âm nhất có thể; nguyên âm ngắn mềm cho lệnh ít (công cụ/màu/cỡ/undo/xác nhận), ngân sách ≤10/phút. Không dùng "đầu thẳng + ah = đi tới" theo kiểu bước/rate.

**Test rẻ nhất cho chủ dự án (≤30 phút, cần prototype K1):**
1. 3 phút hiệu chỉnh + recenter.
2. 15 phút vẽ 2 thiệp bí ngô liên tục, app log: giây phát âm, số âm/phút, góc đầu, lỗi đặt điểm, lệnh nhầm.
3. 5 phút nói chuyện bình thường cạnh máy (test Midas).
4. Tự chấm ngay sau và sau 1 giờ.

**Đạt khi:** thời gian phát âm ≤5% và ≤10 âm/phút; đau/khàn họng ≤1/10 (cả sau 1 giờ); Borg CR10 cổ ≤2; 95% mẫu góc đầu trong ±15° yaw / ±12° pitch; đặt điểm đúng ≥90%; ≤1 lệnh nhầm trong 5 phút nói chuyện. **Trượt họng hoặc cổ → đổi click sang miệng/không phát âm trước khi đổi mapping khác.**

## 4. Ai cần (SUY LUẬN từ kiến thức lâm sàng chung; chưa có nguồn sơ cấp mở trong time box)
| Nhóm | Đầu | Giọng ngắn | Phù hợp | Ghi chú thiết kế |
|---|---|---|---|---|
| RSI / đau tay mạn | Tốt | Tốt | **Cao** | Dễ thử nhất cho demo; lo nhất là họng |
| SCI C5–C6 | Tốt | Tốt (hơi thở có thể yếu) | Cao | Âm nhỏ, ngưỡng mic nhạy |
| SCI C4 trở lên | Có thể hạn chế | Hơi thở yếu (máy thở?) | Trung bình | Cần dải đầu cấu hình (N3) |
| ALS thể chi, sớm | Tốt | Tốt lúc đầu | Trung bình | Giọng suy dần → cần đường thay thế |
| ALS thể hành tủy | Tốt | Kém (dysarthria) | Thấp cho giọng | Giọng không được là bắt buộc |
| CP thể múa vờn | Run/không tự chủ | Thường khó nói | Thấp | Lọc mạnh, mục tiêu lớn |
→ Hệ quả: **mọi lệnh giọng phải có đường thay thế** (miệng/blendshape hoặc bảng chọn bằng đầu) — vừa là an toàn họng, vừa mở rộng người dùng.

## 5. Sau tranh luận
- **Chấp nhận:** C1-P và C2-P (đầu = vị trí, giọng = lệnh rời rạc, không giữ âm). C2: tách click tần suất cao sang kênh không dây thanh — khớp ngân sách V1. K1-S4: đóng băng quanh onset.
- **Bác bỏ:** K1 "gain thấp" làm mặc định (tăng góc cổ, N2). C1-S3 "'ah' bật chế độ chạy + đầu lái" (rate-control, N1). Ví dụ của chủ dự án "đầu thẳng + ah = đi tới" nếu là bước/rate.
- **Còn nghi:** C2 click bằng há miệng — có thể làm pitch đầu nhảy lúc bấm và mỏi hàm; cần K1 đo trước khi chốt.
- C2 thách C3 (nguyên âm làm click → ~19 âm/phút): **concede** hệ quả, giữ ngân sách; đặt điểm phải sang kênh không dây thanh. Chấp nhận đề xuất "đóng băng ngược ~150 ms trước onset" của C2 thay cho "chỉ nhận khi đầu yên" của K1.
- g1, k2, k3 chưa có file ở mốc ~22 phút.

## 6. Phụ lục bằng chứng
- C3-C1 (SUY LUẬN): 10 × 0,3 s = 3 s/60 s = 5%; H1 43% (common-rules, TRẢI NGHIỆM NGƯỜI DÙNG).
- C3-C2: Titze 2003 PMID 12959470; Hunter & Titze 2009 PMID 19663377; Titze & Hunter 2015 PMID 26172434 — **dẫn lại PREV/f1, tôi không mở lại**.
- C3-C3/C4 (ĐÃ XÁC MINH phần đầu bài, 30/11/2026): Li, Weidner, Hu, Gellersen, "Quantifying neck muscle activity during head fixation in VR", Front. Virtual Real. 6:1682866 (2025), n=15, 67 tư thế, 80° yaw × 50° pitch, giữ 30 s. Trích: "stronger increase for upward movements than for downward movements"; pilot "blocks longer than 15 min lead to muscle discomfort and fatigue". Phần số %MVC và vùng góc thấp tải lấy từ tóm tắt → **CẦN KIỂM** (K3). https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2025.1682866/full
- C3-C5 (ĐÃ XÁC MINH, 30/11/2026): https://github.com/1j01/tracky-mouse/issues/103 (2026-01-19); https://github.com/1j01/tracky-mouse/issues/45 (2024-04-13, cạnh màn hình giúp "calibrating on the fly to a more comfortable range").
- C3-C6 (CHƯA RÕ): hard vs soft onset — chỉ có snippet tìm kiếm (katalog.lib.cas.cz cmedm,38582725; MDPI Bioengineering 12(2):155). Không dùng làm bằng chứng quyết định; khuyến nghị "onset mềm" dựa trên thực hành vệ sinh giọng phổ biến.
- C3-C7 (SUY LUẬN): bảng nhóm người dùng.
- Diễn đàn NaturalPoint (snippet, không mở): một người dùng nói đau cổ với mọi lựa chọn head-mouse; bên thứ hai kể nhà vật lý trị liệu biết 2 người bỏ head mouse vì đau cổ — **chỉ snippet, không dùng làm quyết định**.

### failures
- Không tìm được bài Reddit/diễn đàn ALS/SCI 2024–2026 kể trực tiếp về head mouse (2 lượt tìm, filter site:reddit không hoạt động).
- StrainGain.pdf (head-pointing gain theo strain): HTTP 509, không đọc được.
- Không mở lại nguồn Titze (dẫn lại F1). Không phát hiện prompt injection.
