# C1 findings — Bằng chứng về hợp nhất đa kênh (giọng + đầu/gaze) — 30/11/2026

## 1. Tóm tắt (5 dòng)
1. Mọi hệ thống có bằng chứng (Vocal Joystick 2005, Talon, Put-That-There, gaze+speech của Kaur 2003) đều chia **kênh không gian = liên tục, kênh âm = rời rạc**. VJ gốc tự viết: lệnh nói "useful for discrete but not for continuous operations".
2. Lệnh âm phải **gắn vào vị trí con trỏ tại onset âm** (nhìn ngược thời gian), không phải lúc nhận dạng xong: gaze đúng đích trước onset trung bình 630 ms (150–1200 ms tuỳ người), chọn theo onset cho ~95% đúng (Kaur 2003, ĐÃ XÁC MINH).
3. Combo đồng thời kiểu "giữ tư thế đầu + giữ/lặp âm để di chuyển" là rate control: lặp lại lỗi overshoot H2 và tải cổ tĩnh. **Loại.** C1 rút đề xuất "ah = bật/tắt chạy" sau tranh luận.
4. Mutual disambiguation (Oviatt: giảm lỗi ~19–41%, chỉ có snippet) chỉ có lợi khi hai kênh **cùng mô tả một ý định**. Trong VJ Web chỗ đó là **nguyên âm ↔ hình miệng** (ah↔jawOpen, oo↔pucker, ee↔stretch): dùng để chặn kích hoạt nhầm.
5. Đề xuất 3 luật hợp nhất (mục 3). Nhóm Claude/K1 đã hội tụ: đầu = vị trí, âm ngắn = lệnh thưa; còn tranh luận là click tần suất cao đi kênh nào (miệng câm hay âm ngắn).

## 2. Bảng chính — mẫu hợp nhất
| # | Mẫu hợp nhất | Bằng chứng (số) | Hợp với đầu + nguyên âm ngắn để vẽ? | Rủi ro |
|---|---|---|---|---|
| F1 | **Chia kênh theo vai**: không gian liên tục = đầu; lệnh rời rạc = âm | VJ 2005: lệnh nói "useful for discrete but not for continuous operations"; VJ tự dùng âm rời rạc [k]=click, [ch]=toggle kéo (C1-C1, ĐÃ XÁC MINH). Talon wiki: nhìn → xoay đầu đặt con trỏ → click bằng "voice command or physical button" (C1-C2, ĐÃ XÁC MINH) | **Cao** — nền của mọi mapping | Thấp |
| F2 | **Deictic "Put-That-There"**: lệnh âm + vị trí trỏ tại onset | Kaur 2003: điểm nhìn đúng trước onset 630 ms TB, 150–1200 ms giữa người, ổn định trong người; chọn theo onset ≈95% đúng (C1-C3, ĐÃ XÁC MINH). Bolt 1980 là gốc (CHƯA mở bản gốc) | **Cao** — đặt điểm 1/2 của Line/Circle, đặt màu tại chỗ | Lấy mẫu sai mốc (lúc xác nhận thay vì onset) → lệch 60–80 ms chuyển động |
| F3 | **Tuần tự vs đồng thời** | Oviatt: mỗi người có kiểu ghép trội ổn định ~95–96%, khó đổi; người ghép tuần tự lỗi ít ~½ (snippet CACM, trang 403 — C1-C4, CHƯA XÁC MINH bản gốc) | **Cao** — bộ hợp nhất phải chấp nhận cả nói-khi-đầu-còn-trôi và nói-sau-khi-dừng | Ép một nhịp → người dùng kiểu kia lỗi nhiều |
| F4 | **Mutual disambiguation** (hai kênh dư thừa) | Oviatt/QuickSet: giảm lỗi tổng 19–41% (người nói giọng lạ 41%; môi trường di động 19–35%) — snippet + trích lại trong Kaiser et al. (C1-C5, CHƯA XÁC MINH bản gốc, không dùng làm số quyết định) | **Cao nếu** áp vào nguyên âm ↔ hình miệng (MediaPipe blendshapes) | Ngưỡng blendshape theo người, CHƯA RÕ; người khó nói (ALS) có thể không tạo hình miệng rõ |
| F5 | Gaze thô + tay/đầu tinh (MAGIC, Talon) | Talon: đầu "locks your cursor to the current region until you look to a new part of the screen" (ĐÃ XÁC MINH). MAGIC (Zhai 1999) không mở được | **Thấp** bây giờ — không có eye tracker; WebGazer đã loại | — |
| F6 | Combo đồng thời **giữ đầu + giữ âm = di chuyển** | H1: chỉ giữ âm ~43% cửa sổ; khàn sau ~5 phút; H2 overshoot (đã có) | **Loại** | Khàn họng, overshoot, tải cổ tĩnh |
| F7 | "Đầu thẳng + 'ah' ngắn = đi tới" (ví dụ chủ dự án) | Mỗi "ah" = 1 bước → hàng chục âm/nét; hoặc "ah" = bật chạy → cần lệnh dừng (rate control) (SUY LUẬN, khớp C2/C3) | **Loại** dưới dạng di chuyển; giữ ý "ah ngắn = xác nhận" | Vượt ngân sách ≤10 âm/phút (C3) |
| F8 | Cử chỉ đầu rời rạc (gật/lắc) làm lệnh khi đầu đang trỏ | Không có nguồn trực tiếp; xung đột kênh hiển nhiên (SUY LUẬN) | **Loại**, trừ "quay đầu ra ngoài ±20° = nghỉ" (C2) | Kéo lệch con trỏ đúng lúc ra lệnh |
| F9 | Lựa chọn rảnh tay sau head-pointing: dwell / blink / voice | Meng et al. 2022, n=24, VR: "Blink outperforms Dwell and Voice in completion time" (C1-C6, ĐÃ XÁC MINH abstract) | **Trung bình** — ủng hộ click bằng kênh mặt (C2), nhưng "Voice" ở đó là lệnh nói, không phải nguyên âm ngắn | Khác bối cảnh (VR, text) |

## 3. Khuyến nghị — 3 luật hợp nhất
- **Luật 1 · Chia kênh theo vai và tần suất.** Đầu = vị trí con trỏ (absolute, gain cao, luôn bật, 0 phát âm). Âm = lệnh rời rạc, thưa (≤10/phút theo ngân sách C3). Không kênh nào làm hai vai: đầu không ra lệnh bằng cử chỉ khi đang trỏ; âm không điều khiển chuyển động. Click tần suất cao đi kênh ít phát âm nhất (miệng/jawOpen, theo C2) **nếu** spike K1 chứng minh jawOpen không làm lệch con trỏ; nếu không, dùng "ah" ngắn.
- **Luật 2 · Neo thời gian theo onset âm, nhìn ngược.** Giữ ring buffer ~1 s vị trí con trỏ (timestamp chung audio/video). Lệnh áp vào vị trí tại `onset − Δ`, Δ hiệu chỉnh theo người (mặc định ~100–150 ms, trần 600 ms). Chấp nhận cả kiểu tuần tự lẫn đồng thời.
- **Luật 3 · Dư thừa cho lệnh có hậu quả.** Lệnh chỉ thực thi khi âm và hình miệng khớp (ah↔jawOpen, oo↔mouthPucker/Funnel, ee↔mouthStretch/Smile) và có mặt người dùng trong khung; lệnh phá huỷ luôn hoàn tác được. Mục tiêu: chặn TV/người khác/tiếng ho, không phải tăng độ đúng nguyên âm (đã 99,3%).

### Test ≤30 phút cho chủ dự án (cần spike K1 chạy được đầu-trỏ + âm ngắn)
| Bài | Cách làm | Đạt |
|---|---|---|
| A. Neo onset | 10 mục tiêu 24 px, đặt bằng "ah" ngắn; chạy 2 lượt: có/không nhìn ngược | Có nhìn ngược ≥9/10 trúng, lỗi trung vị ≤20 px **và** tốt hơn lượt không nhìn ngược ≥2 lần trúng |
| B. Dư thừa | Bật video có người nói/hát 2 phút + chủ dự án nói chuyện bình thường 1 phút, không ra lệnh | Kích hoạt nhầm ≤1 khi bật Luật 3 (ghi số khi tắt để so) |
| C. Tải | Vẽ thiệp bí ngô 5 phút | Thời gian phát âm ≤5%, ≤10 âm/phút (đồng hồ V1), Borg họng ≤1 |
Trượt A → Luật 2 cần Δ riêng/snap. Trượt B → bỏ lệnh phá huỷ khỏi âm.

## 4. Sau tranh luận
- **Chấp nhận:** C2/C3 — đầu điều khiển **vị trí**, không rate control (C1 rút C1-S3). C2 — có dư thừa thật giữa "ah" và jawOpen (C1 mở rộng ra 4 nguyên âm). C3 — ngân sách ≤10 âm/phút, ≤5% phát âm. K1 — đóng băng con trỏ quanh onset; gộp với đề xuất "đóng băng ngược" của C2.
- **Vẫn phản đối:** K1 "chỉ nhận lệnh khi đầu yên" (bỏ lệnh hợp lệ; Oviatt F3 — người ghép đồng thời sẽ bị phạt). C2 "oo = undo" bằng một âm đơn không có cổng hình miệng. Ví dụ chủ dự án "đầu thẳng + ah = đi tới" dưới dạng điều khiển di chuyển.
- **Còn mở:** click tần suất cao bằng jawOpen (C2) hay "ah" ngắn — quyết bằng số đo độ lệch con trỏ khi há miệng (C3/K1 đề xuất ngưỡng 24 px).

## 5. Phụ lục bằng chứng
- C1-C1 · Bilmes et al. 2005, "The Vocal Joystick…", HLT/EMNLP — https://aclanthology.org/H05-1125.pdf (mở PDF, pdftotext, 30/11/2026). Trích: "Standard spoken language commands are useful for discrete but not for continuous operations"; "left button clicks (press and release, using the consonant [k]) as well as left button toggles (using consonant [ch]) to allow dragging"; đánh giá có đếm "false positives (system interprets a click when the user did not make a click sound)". ĐÃ XÁC MINH.
- C1-C2 · Talon community wiki, tobii_4c_tips.md — https://github.com/Samikay/talonwiki/blob/main/tobii_4c_tips.md (30/11/2026): "use some method of clicking (like a voice command or physical button)"; "moving your head locks your cursor to the current region until you look to a new part of the screen". ĐÃ XÁC MINH (wiki cộng đồng, không phải tài liệu chính thức).
- C1-C3 · Kaur et al. 2003, ICMI, "Where is 'it'? Event synchronization in gaze-speech input systems" — https://digitalcommons.njit.edu/fac_pubs/14266 (abstract, 30/11/2026): 630 ms TB trước onset, 150–1200 ms, ~95% đúng. ĐÃ XÁC MINH (abstract).
- C1-C4 · Oviatt 1999 "Ten myths of multimodal interaction", CACM 42(11) — trang CACM trả 403; số liệu chỉ từ snippet tìm kiếm. CHƯA XÁC MINH.
- C1-C5 · Oviatt, "Taming recognition errors with a multimodal interface" (CACM) / UIST 2000 — 403; số 19–41% từ snippet + trích lại trong Kaiser et al. (graphics.cs.columbia.edu/projects/Multimodal/p128-kaiser.pdf, không mở). CHƯA XÁC MINH.
- C1-C6 · Meng, Xu, Liang 2022, arXiv 2209.06825 (abstract, 30/11/2026): n=24, head pointing + Dwell/Blink/Voice; "Blink outperforms Dwell and Voice in completion time". ĐÃ XÁC MINH (abstract). Snippet nói Voice tệ nhất về lỗi — chưa mở PDF.
- SUY LUẬN của C1: F4 áp vào nguyên âm↔hình miệng; F7/F8 loại; Luật 1–3.

### failures
- CACM (2 bài Oviatt) 403; dl.acm.org 403; almaden.ibm.com (MAGIC) từ chối kết nối → Oviatt và MAGIC không có số đã xác minh.
- Hai PDF của Wobbrock tải về nhầm bài (Angle Mouse, Area Pointing vs Goal Crossing) — URL `assets-07.01.pdf`/`chi-09.01.pdf` không phải VoiceDraw/nghiên cứu dọc VJ → **VoiceDraw 2007 và nghiên cứu VJ dài hạn chưa được đọc**.
- Talon docs chính thức (trang index) không có nội dung về noise pop/hiss.
- Không thấy injection trong trang đã mở. Trễ: signals viết sớm, nhưng challenges chỉ một vòng (~24 phút), không có vòng ~12 phút.
