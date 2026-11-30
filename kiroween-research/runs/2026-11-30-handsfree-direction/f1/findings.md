# F1 — Sinh lý mệt mỏi và giới hạn các kênh tương tác không dùng tay

Tác giả: F1 (agy Gemini Pro) · Ngày truy cập nguồn: `2026-11-30` · Quy ước nhãn: **ĐÃ XÁC MINH** (đã mở nguồn sơ cấp) · **TRẢI NGHIỆM NGƯỜI DÙNG** (lời kể người dùng thật có URL + ngày) · **SUY LUẬN** · **GIẢ THUYẾT** · **TRANH CÃI** · **CHƯA RÕ**.

---

## 1. Tóm tắt 5 dòng

1. **Nguyên âm kéo dài thất bại về sinh lý:** Thử nghiệm H1/H2 (43% khung phát âm + tới 58 xung/100s khi sửa lỗi dwell) đẩy dây thanh vào quá tải cơ học; chuẩn liều rung an toàn chỉ ~17 phút phát âm liên tục (`PMID 12959470`) và hồi phục 90% mất 4–6 giờ (`PMID 19663377`).
2. **"Thì thầm" là bẫy nguy hiểm, không phải lối thoát:** Nội soi 100 bệnh nhân (`PMID 16503476`) cho thấy 69% tăng co thắt trên thanh môn khi thì thầm; chỉ có **âm không rung dây thanh dạng xung ngắn** (`lip pop`, `tongue click`) mới triệt tiêu liều rung dây thanh.
3. **Webcam gaze + dwell bị loại trực tiếp:** Mắt tụt 25–33% tần suất chớp mắt và rách màng phim nước mắt dưới 30 phút (`PMC12967517`); WebGazer sai 175–210 px (`4.17°`) lại dính GPLv3, còn dwell 500 ms gây 23–28% lỗi Midas Touch (`EyeTAP`).
4. **Top 1 (GO) — Acoustic-Head Hybrid (Đầu trỏ khóe mắt trong + Xung âm không thanh điệu click + Mô hình neo EyeDraw/VoiceDraw):** Tách *pointing* sang đầu vị trí (lọc 1€, gia tốc sigmoid giữ góc cổ nhỏ) và *select/commit* sang `lip pop`/`tongue click` rời rạc giữ tải thanh quản ~0–5%, tránh mỏi hàm của `jawOpen` (`AdaptaFace`) và xóa lỗi Midas Touch của H2.
5. **Thử nghiệm rẻ nhất ≤30 phút (Kill Test):** Cho chủ dự án vẽ 1 thiệp (Line + Circle + Freehand) và làm 15 phút tác vụ liên tục bằng prototype MediaPipe `medial canthi` + `pop` click; ĐẠT nếu đau họng ≤ 1/10, mỏi cổ Borg CR10 ≤ 2/10, và ≤ 1 click nhầm/15 phút.

---

## 2. Phân tích sinh lý & bằng chứng theo từng kênh (`f1.md` mục 1–5)

### 2.1. Giọng nói & âm thanh (Tại sao 5 phút đã khàn? So sánh các loại âm)

**Vì sao chủ dự án khàn cổ chỉ sau ~5 phút ở H1+H2 (`F1-C1`–`F1-C5`):**
- **Liều rung tích lũy & mật độ gắng sức:** Trong log H1 (`h1-quiet-2026-11-30T02-31-01-897Z.json`), tỷ lệ khung có tiếng chiếm ~43% cửa sổ 4 giây; sang log H2 (`h2h3-log-live-2026-11-30T02-32-57-761Z.json`), ở thử nghiệm `FIXED` dài `100.72 s`, người dùng phải phát tới **58 xung giọng** (`correctionBursts: 57`) để chống vọt lố 220 px/s và dwell 600 ms nhưng vẫn 0 đúng / 8 bấm nhầm (**ĐÃ XÁC MINH**).
- **Cơ sở sinh lý dây thanh:** Titze, Švec & Popolo (2003, *JSLHR*, `PMID 12959470`, **ĐÃ XÁC MINH**) quy đổi ngưỡng phơi nhiễm rung an toàn (distance dose ~500 m) tương đương chỉ **~17 phút phát âm liên tục** (hoặc ~35 phút đọc có ngắt thở). Nghiên cứu trên 57 giáo viên (Titze & Hunter 2015, `PMID 26172434`, **ĐÃ XÁC MINH**) cho thấy **năng lượng va chạm (collision stress)** tăng vọt theo độ to và lực khép thanh môn.
- **Suy giảm cấp tính ≤10 phút & hồi phục chậm:** Chỉ **10 phút** đọc tải âm >80 dB(A) ở 30 cm làm giảm chỉ số Dysphonia Severity Index (DSI) 1.2 điểm do tăng ngưỡng áp suất phát âm (`PMID 32107614`, n=21, **ĐÃ XÁC MINH**). Thở miệng ngắn hạn làm khô niêm mạc cũng làm tăng Phonation Threshold Pressure (PTP) (`PMID 18664688`, n=16, **ĐÃ XÁC MINH**; `PMID 11021502`, **ĐÃ XÁC MINH**). Khi đã quá tải, hồi phục diễn ra như lành vết thương da: đạt **90% sau 4–6 giờ** và hoàn toàn sau **12–18 giờ** (`Hunter & Titze 2009`, `PMID 19663377`, n=86, **ĐÃ XÁC MINH**).

| Dạng âm thanh | Cơ chế thanh quản | Bằng chứng tải & mỏi | Mức rủi ro mỏi họng | Phù hợp cho |
|---|---|---|---|---|
| **Nguyên âm kéo dài** (`/a/, /i/, /u/`) | Dây thanh khép & va chạm liên tục; họng mở không có hồi áp | 5 phút đã khàn ở H1/H2; `VoiceDraw 2007` giới hạn hơi 1–2s, người dùng phải uống nước liên tục; ngưỡng an toàn ~17 phút liên tục (`F1-C1`–`F1-C3`) | **Rất cao** | Không dùng cho trỏ liên tục |
| **Xung nguyên âm ngắn** (≤0.3–0.5s) | Vẫn khép-va chạm dây thanh mỗi lần khởi âm (*glottal attack*) | Giảm tổng distance dose so với kéo dài, nhưng bật âm *staccato* nhiều lần/phút vẫn gây mỏi thanh quản (`Talon FAQ`, `F1-C6`); `CHI 2009` ghi nhận nhiễu onset gây giật con trỏ | **Trung bình** | Tối đa làm shortcut rời rạc (<5% duty cycle) |
| **Ngân môi kín / SOVT** (`humming`, `/v/`, `/z/`) | Bán tắc đường âm (SOVT) tạo áp suất miệng 0.1–1.0 kPa (`PMID 24865621`), khớp trở kháng thanh môn | Giảm PTP & giảm va chạm mô dây thanh (`Titze 2006`, `PMID 16671856`, **ĐÃ XÁC MINH**); `PMC13385862` (n=114, 2026, **ĐÃ XÁC MINH**) chứng minh 5p nghỉ + 5p thổi ống cải thiện VTD/PPE sau tải 1h; `Sporka 2006` (n=4, **TRANH CÃI/THỨ CẤP**) thấy humming đỡ mệt hơn huýt sáo | **Thấp–Trung bình** | Giữ ngắn (≤1s) hoặc làm điều hướng phụ nếu người dùng thích âm |
| **Thì thầm** (*forced whisper*) | Không rung toàn bộ dây thanh nhưng thường **siết sụn phễu / băng thanh thất** | `Rubin & Sataloff 2006` (`PMID 16503476`, n=100, **ĐÃ XÁC MINH**): **69% tăng co thắt trên thanh môn (hình chữ Y ngược)**; `PMC12986274` (2026, n=8) không thấy xấu thêm cấp tính trong 10p → **TRANH CÃI** | **Cao (69% rủi ro)** | **LOẠI BỎ** — không dùng làm kênh "giọng nhẹ" |
| **Âm không rung dây thanh** (`lip pop`, `tongue click`, `teeth click`, hơi `shh/fff`) | **0 chu kỳ rung dây thanh**; chỉ dùng áp lực môi/lưỡi/răng hoặc luồng khí thở ra | `Igarashi 2001` (**ĐÃ XÁC MINH**): *"breathed sound is less straining"*; `EyeTAP` (`arXiv:2002.08455v2`, N=33, **ĐÃ XÁC MINH**): chịu ồn tới 70 dB; `STEALTHsense` (`arXiv:2408.11346v1`, N=21): teeth click đạt 93%. Rủi ro: `Talon FAQ` cảnh báo *staccato* cả ngày vẫn mỏi cơ miệng; `hiss` phải debounce 100 ms vì lẫn tiếng nói (`noise.py`) | **Rất thấp (họng = ~0)** | **Click / đặt điểm neo rời rạc (tần suất thấp)** |

- **Chu kỳ làm việc an toàn (Safe Duty Cycle):** Một phân tích gộp về khuếch đại giọng ở giáo viên (`PMID 40609491`, 2025, **ĐÃ XÁC MINH**) và tài liệu liều rung của Titze (`PMID 12959470`) nhấn mạnh khoảng nghỉ không phát âm giữa các câu là yếu tố kéo dài thời gian sử dụng an toàn. Con số ~17% duty cycle ở giáo viên chỉ xuất hiện trong kết quả tóm tắt tìm kiếm (**SUY LUẬN / CHƯA XÁC MINH** từ toàn văn); với tương tác phần mềm thay thế chuột, nguyên tắc an toàn nhất là giữ tỷ lệ rung dây thanh **≤ 5%** (hoặc **0%** khi dùng `pop/click` không thanh điệu cho click rời rạc).

---

### 2.2. Đầu & Cổ (Head Pointer)

- **Chế độ điều khiển quyết định mỏi và hiệu năng (`F1-C9`):** Nghiên cứu so sánh 7 kênh rảnh tay năm 2026 (`Hasse et al.`, `PMC13339319`, n=10, **ĐÃ XÁC MINH**) cho thấy **head position control** (`5.8 ± 1.6 s`) nhanh tương đương tay cầm joystick (`6.3 ± 2.3 s`, p=0.99), trong khi **head velocity control** chậm nhất trong tất cả (`12.2 ± 3.4 s`, p<0.0001) vì người dùng mất cảm giác vị trí "0 trung tính" và phải quay đầu ngược lại để phanh con trỏ.
- **Số liệu Borg CR10 & thời lượng phiên (`F1-C10`–`F1-C12`):**
  - Thử nghiệm 30 phút chia 3 block 10 phút dùng **Borg CR10** (`PMID 42247302`, n=32, 2026, **ĐÃ XÁC MINH**): tác vụ đòi hỏi quay đầu liên tục tăng mạnh điện cơ duỗi cổ (EMG) và biên độ quay cổ (ROM), nhưng **gò bó không cho cổ cử động lại làm tăng đau cổ và lắc thân**; giải pháp là giảm ROM cần thiết mà không khóa cứng tư thế.
  - Đo Borg CR10 mỗi 10 phút trên 24 nha sĩ (`PMID 36125183`, 2022, **ĐÃ XÁC MINH**): tư thế cổ xấu (`r = 0.43, p = .04`, tới `r = 0.75` ở bước căng thẳng) và thời lượng làm việc (`r = 0.58, p = .005`) tương quan trực tiếp với đau cổ.
  - Đánh giá trên người dùng thực tế CameraMouse (`Hassan, Magee & MacKenzie`, HCII 2020, n=12 + 1 bại não, **ĐÃ XÁC MINH**): điểm mệt mỏi trung bình **2.67/5 (moderate)**; **9/12** người vướng độ nhạy con trỏ và **5/12** khó ước lượng góc quay đầu; ca bại não chấm trải nghiệm **2/5**. Trong `VoiceDraw 2007` và `EyeDraw 2005` (**ĐÃ XÁC MINH**), 1 họa sĩ SCI từ chối head tracker vì đau cổ-vai và 1 người bại não bỏ vẽ bằng head-pointer vì nhức đầu.
- **Cách triệt tiêu mỏi cổ trên webcam (`F1-C13`):** Hệ `3M-HCI` (`Bui et al.`, *Sensors* 2025, `PMC12431494`, n=8, **ĐÃ XÁC MINH**) dùng (1) **điểm neo khóe mắt trong (medial canthi)** tránh trôi khi cử động mặt, (2) **lọc 1€** giảm jitter từ >120 px (CameraMouseAI) và ~80 px (Project GameFace) xuống **<10 px**, và (3) **gia tốc sigmoid** (`K=1.2, slope=0.1, offset=12`) để quay cổ nhẹ thì ngắm mịn còn lắc nhanh thì băng ngang màn hình mà không quá biên độ cổ thoải mái. Điểm thoải mái/mỏi đạt **7.25 ± 1.79/10** so với **2.62 ± 1.93** của CameraMouseAI.

---

### 2.3. Mắt (Gaze Control & Dwell)

- **Midas Touch là lỗi cấu trúc, không chỉ do ngưỡng thời gian (`F1-C14`):** Nghiên cứu `Dastgheib & Pourmahdian 2026` (`arXiv:2603.15991v1`, N=69, ISO 9241-9, **ĐÃ XÁC MINH**) ghi nhận gaze có tỷ lệ lỗi **19.1%** (so với tay 1.8%), trong đó **99.2% là lỗi kích hoạt nhầm (slips)**; giải pháp declutter giao diện không giải quyết được tỷ lệ slips.
- **Dwell gây lỗi cao và mỏi mắt (`F1-C15`–`F1-C16`):** Trong `EyeTAP` (`arXiv:2002.08455v2`, N=33 trên Tobii, **ĐÃ XÁC MINH**), dwell 500 ms có lỗi **0.28** (ribbon) và **0.23** (circle), và nhiều người tham gia phàn nàn mỏi mắt giữa phiên. Tổng quan 128 nghiên cứu về Digital Eye Strain (`PMC12967517`, 2026, **ĐÃ XÁC MINH**) cho thấy tải nhận thức làm **giảm tần suất chớp mắt 25–26%** (còn 7–10 lần/phút), tác vụ nhanh giảm tới **~33% mức nền**, và làm giảm thời gian vỡ màng phim nước mắt (NIBUT) **trong vòng 30 phút**.
- **Giới hạn phần cứng laptop (`F1-C17`):** `WebGazer.js` (`Papoutsaki et al. IJCAI 2016`, N=76 online + N=4 lab, **ĐÃ XÁC MINH**) chỉ đạt sai số **175–210 px (~4.17°)** — vô dụng cho vẽ hoặc nút nhỏ, đồng thời dùng giấy phép **GPLv3** (`K3`).

---

### 2.4. Cử chỉ mặt (Mouth Open, Brow Raise, Smile, Blink)

- **Mỏi cơ & ép phóng đại (`F1-C18`):** Nghiên cứu `AdaptaFace` (`Zhang et al. 2026`, `arXiv:2610.19977v1`, N=16 PwM, **ĐÃ XÁC MINH**) ghi nhận nhận diện Action Unit chuẩn chỉ đạt tỷ lệ hoàn thành **59.7%** và NASA-TLX **5.61**; người dùng phản ánh trực tiếp *"opening the mouth wide is very tiring"* và phải mở miệng quá rộng để qua ngưỡng.
- **Kích hoạt nhầm & kéo lệch con trỏ (`F1-C19`–`F1-C20`):**
  - `3M-HCI` (`PMC12431494`, **ĐÃ XÁC MINH**): cười tự nhiên kích hoạt nhầm `mouth open`; **Project GameFace** bị giật con trỏ khi nhướng mày/cử động mặt làm lệch điểm neo trán/mũi.
  - `Kim et al. 2020` (`PMC7766087`, n=20, **ĐÃ XÁC MINH**): tách được nháy một bên mắt có chủ đích khỏi chớp mắt phản xạ (<1% lỗi) nhưng cần tới 6 cảm biến hồng ngoại áp sát da mặt (webcam thường không phân biệt tốt bằng EAR đơn thuần nếu mắt khô/chớp nhanh), và tác giả cảnh báo nháy mắt liên tục vẫn gây mỏi, phải luân phiên hai mắt.
  - `MediaPipe Face Landmarker` có sai số tuyệt đối trung bình **MAD = 0.199** trên 511 người (`K3-S5`), đòi hỏi ngưỡng + hysteresis cá nhân hóa.

---

### 2.5. Kênh kết hợp (Cross-Modal Load Splitting)

- **Bằng chứng phân tải làm giảm mỏi & Midas Touch (`F1-C21`–`F1-C22`):**
  1. `EyeTAP` (`arXiv:2002.08455v2`, N=33, **ĐÃ XÁC MINH**): giữ pointing ở kênh nhìn và chuyển click sang **xung âm miệng ngắn (acoustic pulse)** giảm lỗi ribbon từ **0.28** (dwell) xuống **0.18**, chịu ồn tới **70 dB**, workload NASA-TLX thấp hơn nhận dạng giọng nói và được **36.4%** người dùng chọn (so với **9.1%** giọng nói).
  2. `3M-HCI` (`PMC12431494`, n=8, **ĐÃ XÁC MINH**): dùng đầu (medial canthi + 1€ + sigmoid) để trỏ + cử chỉ nhẹ tự chọn để click + cổng kiểm tra chéo (chỉ nhận lệnh thoại khi miệng mở) triệt tiêu hoàn toàn kích hoạt nhầm khi hai người nói chuyện bên cạnh, đạt **8.88/10** độ nhạy và **7.25/10** thoải mái.
  3. Lưu ý từ `PMC13339319` (**ĐÃ XÁC MINH**): không bắt người dùng kích hoạt đồng thời hai kênh dễ nhiễu nhau; tách bạch **điều khiển liên tục (đầu)** với **xác nhận rời rạc (xung âm không thanh điệu)** là sạch nhất.

---

## 3. Ngân sách gắng sức (Strain Budget Table — `f1.md` mục 6)

| Kênh (Modality) | Cơ quan / cơ nào bị mỏi | Mỏi sau bao lâu (bằng chứng) | Biện pháp giảm tải (Mitigation) | Rủi ro tồn dư (Residual Risk) |
|---|---|---|---|---|
| **Nguyên âm kéo dài** | Dây thanh, cơ nhẫn-giáp, hô hấp | **~5 phút** (H1/H2 chủ dự án khàn); ngưỡng an toàn ~17 phút liên tục (`PMID 12959470`); DSI tụt sau 10p tải lớn (`PMID 32107614`) | Loại bỏ khỏi di chuyển liên tục; tối đa shortcut ≤0.5s với duty cycle <5% | Hồi phục mất 4–6h (`PMID 19663377`) nếu người dùng lạm dụng lúc hiệu chỉnh sai |
| **Thì thầm (Whisper)** | Cơ trên thanh môn (băng thanh thất) | Ngay trong 1–10 phút (`PMID 16503476`: 69% tăng co thắt trên thanh môn) | **Cấm dùng** | Nguy cơ khàn tiếng & căng cơ thanh quản cao |
| **Ngân nhẹ (SOVT Hum)** | Dây thanh (tải thấp hơn nguyên âm mở) | Dài hơn nguyên âm nhờ hồi áp (`PMID 16671856`), nhưng vẫn tích chu kỳ rung nếu kéo dài >10–15p liên tục | Giới hạn làm âm phụ ≤1s hoặc kích hoạt chế độ | Dễ bị nhiễu bởi nói chuyện xung quanh nếu không có cổng phụ |
| **Âm không rung dây thanh** (`lip pop`, `tongue click`) | Cơ vòng môi (*orbicularis oris*), đầu lưỡi, khô miệng | Không gây tải dây thanh; dùng kiểu *staccato* cả ngày mới mỏi cơ miệng (`Talon FAQ`) | Chỉ dùng cho **click rời rạc tần suất thấp** (đặt điểm Line/Circle, ~10–25 lần/tranh) | Nói chuyện/ho/tiếng vỗ tay có thể kích hoạt nhầm → cần nút Park/Mute + lọc phổ xung <60 ms |
| **Đầu (Head Position)** | Cơ duỗi cổ, ức-đòn-chũm, vai | Mỏi mức trung bình ~2.67/5 trong phiên ngắn (`MacKenzie 2020`); đau cổ tăng dần theo thời gian & góc quay mỗi 10–30p (`PMID 42247302`, `36125183`) | Position mode (`PMC13339319`), neo khóe mắt trong, lọc 1€, gia tốc sigmoid (chỉ quay ±8–12°), nút Recenter & Park | Đeo kính dày/ánh sáng tối làm mất tracking; người đau cổ mãn tính cần chuyển sang phím/switch phụ |
| **Mắt (Gaze + Dwell)** | Màng phim nước mắt, cơ vận nhãn, mỏi điều tiết | Chớp mắt giảm 25–33%, rách màng phim nước mắt **<30 phút** (`PMC12967517`); mỏi mắt ngay trong phiên thí nghiệm (`EyeTAP`) | **Không dùng gaze làm con trỏ chính** trên webcam laptop | Sai số webcam 175–210 px (`WebGazer`) không sửa được bằng UI nhỏ |
| **Cử chỉ mặt** (`jawOpen`, `browRaise`, `wink`) | Cơ nhai/hàm, cơ trán, cơ vòng mắt | Mỏi nhanh nếu phải há to/nhướng lặp lại (`AdaptaFace`: 59.7% completion); mỏi mắt nếu nháy một bên (`PMC7766087`) | Chỉ làm **tùy chọn phụ** trong môi trường quá ồn, dùng cử chỉ nhỏ đã cá nhân hóa + hysteresis | Cười/nói tự nhiên kích hoạt nhầm (`3M-HCI`); MAD 0.199 giữa người dùng (`K3`) |

---

## 4. Bảng so sánh ứng viên (Common Format)

| Ứng viên (Tổ hợp kênh) | Input Mapping (Point / Select / Draw) | Bằng chứng mỏi | Độ vững (Noise / Light / Jitter / Midas) | Khả thi 3 ngày trên trình duyệt | Ai cần (2025–2026) | Đối thủ + điểm yếu | 5 tiêu chí Kiroween (1–5) | Verdict |
|---|---|---|---|---|---|---|---|---|
| **1. Acoustic-Head Hybrid (Top 1)** | **Point:** Đầu vị trí (neo khóe mắt trong, 1€ + sigmoid) · **Select:** `lip pop` / `tongue click` (fallback `jawOpen` nhẹ) · **Draw:** 2-điểm Line/Circle kiểu EyeDraw + Freehand giữ-bật/tắt + Undo từng nét + tùy chọn 4 nguyên âm nudge ≤0.5s | Họng ~0% cho click (không rung dây thanh); cổ nhẹ nhờ ROM nhỏ ±8–12° & Park; không mỏi mắt (`F1-C9`,`C13`,`C21`) | 1€ filter cắt jitter <10 px (`3M-HCI`); `pop` chịu ồn tới 70 dB (`EyeTAP`); tách click khỏi im lặng xóa hoàn toàn lỗi H2; cần Park khi nói chuyện | **Cao:** MediaPipe Face Landmarker (Apache-2.0, 3.76 MB) + 1€ BSD (30 dòng) + WebAudio DSP sẵn có + UI Lantern & spec EyeDraw/VoiceDraw | Người liệt chi trên (ALS ~33k, SCI tetraplegia ~50% SCI — `PMC12431494`, `PMC13339319`); dev/designer bị RSI (`Talon FAQ`); user GameFace bị kẹt khâu setup không chuột (`Issue #60`, 2025-01) | **Project GameFace** (archived `2024-08`, chỉ Win/Android, giật con trỏ khi nhăn mặt, không có model vẽ); **CameraMouse** (Win32 đóng mã, jitter >120 px, dwell lỗi); **Talon** (cài desktop, mỏi họng nếu nói cả ngày) | Impact: 4 · Tech/Kiro: 4 · Design: 4 · Innovation: 3.5 · Demo: 4.5 | **GO** |
| **2. Head Pose + `jawOpen` / `browRaise` (Snap-Pumpkin thuần camera)** | **Point:** Đầu vị trí · **Select/Draw:** `jawOpen` hoặc `browRaise` (MediaPipe blendshape) | Cổ nhẹ nếu có sigmoid; **mỏi hàm/trán** nếu mở miệng rộng (`AdaptaFace` 2026: *"opening the mouth wide is very tiring"*) | Cười/nói kích hoạt nhầm `mouthOpen` (`3M-HCI`); MAD 0.199 (`K3-S5`); có rủi ro giật con trỏ nếu neo không tách khỏi biểu cảm | **Cao:** 100% MediaPipe, không cần xử lý mic | Người ở phòng quá ồn (>75 dB) không dùng được mic | Trùng rất sát **Google Project GameFace** và đụng **InteractionKit** (Overall 1st Kiroween 2025, `M2-S1`) | Impact: 3.5 · Tech: 3.5 · Design: 4 · Innovation: 2.5 · Demo: 3.5 | **MAYBE** (chỉ giữ làm fallback chế độ "Silent Room") |
| **3. Gaze (WebGazer) + Dwell (Browser EyeDraw)** | **Point:** Mắt qua webcam · **Select/Draw:** Dwell 500 ms đặt 2 điểm | Mỏi mắt & rách màng phim <30p (`PMC12967517`); người dùng EyeTAP than mỏi mắt | **Kém:** sai số 175–210 px (`WebGazer`), lỗi Midas Touch 23–28% (`EyeTAP`) & 99.2% slips (`arXiv:2603.15991v1`) | **Không hợp lý:** vướng giấy phép **GPLv3** (`K3-S2`), độ chính xác không đủ vẽ | Người chỉ còn cử động mắt (cần phần cứng IR Tobii, không có trên laptop) | **EyeDraw 2005** dùng Tobii chuyên dụng; webcam thường không thay được | Impact: 2 · Tech: 2 · Design: 2.5 · Innovation: 3 · Demo: 1.5 | **NO** |
| **4. Thuần giọng 4 nguyên âm / SOVT Hum + Dwell-on-Silence (Hiện tại)** | **Point:** 4 nguyên âm · **Select:** im lặng 600 ms · **Draw:** giữ nguyên âm | **Thất bại:** chủ dự án khàn sau 5p; ngưỡng liều ~17p liên tục (`PMID 12959470`); hồi phục 4–6h | H1 99.3% yên tĩnh nhưng **H2 trượt 3/10** vì thở/ngừng suy nghĩ kích hoạt nhầm dwell | Đã có spike, nhưng không sửa được lỗi sinh lý căn bản nếu giữ 100% tải vào giọng | Họa sĩ chuyên dùng Vocal Joystick (chấp nhận uống nước & nghỉ nhiều) | **VoiceDraw 2007** (cần 1–2s mỗi đoạn, ngắt hơi liên tục) | Impact: 2 · Tech: 3.5 · Design: 3 · Innovation: 3.5 · Demo: 2 | **NO** |
| **5. Thì thầm / Hơi thở 4 âm không đầu** | **Point:** 4 âm thì thầm/thổi · **Select:** âm ngắn/dwell | **Bẫy y khoa:** 69% tăng co thắt trên thanh môn khi thì thầm (`PMID 16503476`); thổi kéo dài gây khô họng/choáng | Âm yếu dễ sụp dưới ồn phòng; `hiss` lẫn tiếng nói | Thấp-TB (classifier cũ train cho nguyên âm có thanh điệu) | Không an toàn cho người có tiền sử mỏi giọng | — | Impact: 1.5 · Tech: 2.5 · Design: 2 · Innovation: 2.5 · Demo: 1.5 | **NO** |

---

## 5. Tổ hợp khuyến nghị cho Demo 2–3 phút vs Sử dụng thật 20–30 phút (`f1.md` mục 6)

| Bối cảnh | Tổ hợp khuyến nghị | Tại sao khác nhau & lý do sinh lý |
|---|---|---|
| **Demo 2–3 phút (Video thi Kiroween)** | **Đầu vị trí (medial canthi + 1€ + sigmoid) + `lip pop` (click/neo) + Tùy chọn 1–2 phím tắt/nudge bằng nguyên âm hoặc `hum` ngắn ≤0.5s + Bảng vẽ neo 2 điểm (Line/Circle/Freehand) + Đồng hồ "Vocal Strain Budget" hiển thị trực tiếp** | Trong 2–3 phút, cổ và họng đều chưa chạm ngưỡng mỏi; tuy nhiên giữ một cảnh dùng **1 xung âm/ngân ngắn** (tận dụng classifier 99.3% sẵn có làm *Resurrection bridge* từ UW Vocal Joystick 2005) giúp kể trọn câu chuyện *"chúng tôi hồi sinh Vocal Joystick & EyeDraw, đo được vì sao bản 2005 làm đau họng ở phút thứ 5, và giải quyết bằng phân tải đa kênh giữ tải thanh quản <5%"*. |
| **Sử dụng thật 20–30 phút (RSI / Người khuyết tật vận động)** | **Đầu vị trí (ROM tối đa ±8–12°, có nút `Recenter` + `Park/Pause`) + `lip pop` / `tongue click` tần suất thấp (hoặc `lipPress` nhẹ trong phòng ồn) + Bắt buộc chế độ neo hình (Line/Circle/Polygon) + Nhắc micro-break sau mỗi 15 phút** | Ở phút 20–30: (1) loại bỏ **100%** phát âm rung dây thanh giúp voice dose = 0, tránh hồi phục 4–6h; (2) giữ gaze tự do loại bỏ tụt chớp mắt 25–33% và vỡ màng phim nước mắt ở mốc 30 phút (`PMC12967517`); (3) **vị trí cổ vẫn tích mỏi sau 10–30 phút** (`PMID 42247302`, `36125183`), nên buộc phải có **Park mode** để người dùng thả lỏng cổ lúc ngắm tranh và **Recenter** nhanh nếu đổi tư thế ngồi. |

---

## 6. Top 1 đề xuất + Kế hoạch build 3 ngày + Kill Test ≤30 phút

### Top 1: **Vocal-Safe Canvas (Acoustic-Head Hybrid: Hồi sinh EyeDraw + VoiceDraw không đau họng)**
- **Lõi Resurrection tránh đụng InteractionKit:** Không bán "vẽ tự do bằng đầu/tay giữa không trung", mà kể đúng câu chuyện kỹ thuật có chứng cứ: *UW Vocal Joystick (2005) giúp vẽ không cần tay nhưng gây rát họng sau 5 phút; Oregon EyeDraw (2005) giải quyết Midas Touch bằng đặt điểm neo nhưng đòi hỏi máy đo mắt; bản Web 2026 kết hợp **MediaPipe Head Pose (khóe mắt trong)** + **xung âm không thanh điệu (`pop`/`click`)** + **mô hình neo 2 điểm & hoàn tác từng nét**, kèm bảng đo trực tiếp **Voice Dose / Strain Budget**.*
- **Tái sử dụng tài sản hiện có:** Giao diện **Lantern**, đặc tả **Line/Circle 2 điểm + Freehand + Undo cả nét** (`BAO-CAO.md`), và classifier **WebAudio** đã đạt 99.3% (tái dụng phát hiện xung âm ngắn/cổng ồn, hoặc giữ chế độ "Classic 4-Vowel Nudge" có bộ đếm cảnh báo liều giọng).

### Phác thảo build 3 ngày (trình duyệt 100%, không phần cứng ngoài)
- **Ngày 1 (Pipeline đầu + âm thanh + Kill Test):** Tích hợp `@mediapipe/tasks-vision` Face Landmarker (Apache-2.0) tính trung điểm 2 khóe mắt trong (`medial canthi`) + **1€ filter** (30 dòng BSD) + đường cong **sigmoid CD gain** + nút `Recenter` & `Park`. Viết bộ phát hiện xung **`lip pop` / `tongue click`** trên `AudioWorklet` (ngưỡng năng lượng tức thời + tỷ lệ phổ cao + thời lượng <60 ms + lock-out 180 ms chống dội). Chạy ngay **Kill Test 30 phút** trên laptop chủ dự án.
- **Ngày 2 (Canvas vẽ chống Midas Touch + fallback):** Nối vào engine vẽ: mặc định ở trạng thái **Aim/Move** (không mực), `pop` đặt neo A → ngắm → `pop` chốt Line/Circle hoặc giữ `Freehand` bật/tắt; tích hợp **Undo 1 thao tác**; thêm fallback `jawOpen` nhẹ / `lipPress` cho chế độ "Phòng ồn" (chỉ bật khi user chọn, dùng calib cá nhân theo `K3`).
- **Ngày 3 (Theme Lantern, Strain Budget HUD, Demo & Gate):** Hoàn thiện UI Halloween (bảng màu cố định, nút to thưa kiểu Camera Canvas), thêm đồng hồ **Voice Dose Saved (%) & Neck Recenter Cue**, Export PNG, quay demo vẽ Thiệp Halloween 2–3 phút + log bằng chứng Kiro.

### Thử nghiệm rẻ nhất ≤30 phút để xác nhận hoặc giết hướng này (Kill Test)
- **Giao thức:** Trên 1 trang web prototype tối giản (chỉ cần chấm con trỏ đầu + bộ phát hiện `pop` + 5 nút dock 96 px + canvas vẽ Line/Circle/Freehand), chủ dự án tự chạy:
  1. **Bài A (5 phút):** Thực hiện 20 lần chọn nút dock + vẽ 3 hình (Line, Circle, Freehand) trong phòng bình thường (có nói 1 câu thử nghiệm giữa chừng sau khi bấm `Park`).
  2. **Bài B (15 phút liên tục):** Vẽ tự do/hoàn thiện 1 bức thiệp Halloween đơn giản, ghi lại cảm giác ở mốc 5, 10, 15 phút.
- **Ngưỡng PASS / KILL rõ ràng:**
  - **ĐẠT (GO):** Đau/rát họng **≤ 1/10**; mỏi cổ Borg CR10 **≤ 2/10** (rất nhẹ) ở phút 15; tỷ lệ chọn đúng nút **≥ 19/20**; kích hoạt nhầm (`false trigger`) **≤ 1 lần/15 phút**; độ rung khi giữ yên **≤ 12 px**.
  - **TRƯỢT (KILL chuyển fallback K3/Synergy ngay):** Đau họng/mỏi hàm **≥ 3/10** HOẶC mỏi cổ **≥ 4/10** ở phút 15 HOẶC tỷ lệ false trigger từ tiếng phòng/thở **≥ 3 lần/5 phút** không lọc được bằng ngưỡng năng lượng + phổ.

---

## 7. Phụ lục bằng chứng & Failures

| Claim ID | Tóm tắt bằng chứng | Nguồn & Đường dẫn (truy cập `2026-11-30`) | Nhãn |
|---|---|---|---|
| `F1-C1` | H1 đạt 43% khung có tiếng (n=1121); H2 trial FIXED `100.72 s` có 58 bursts, 57 lần sửa, 0 đúng / 8 nhầm | `ROOT/docs/experiments/h1/h1-quiet-2026-11-30T02-31-01-897Z.json`, `h2h3-log-live-2026-11-30T02-32-57-761Z.json` | **ĐÃ XÁC MINH** |
| `F1-C2` | Liều rung an toàn quy đổi (~500 m distance dose) ≈ 17p phát âm liên tục / 35p đọc; pauses kéo dài thời gian an toàn | Titze, Švec & Popolo (2003), *JSLHR*, `https://pubmed.ncbi.nlm.nih.gov/12959470/` | **ĐÃ XÁC MINH** |
| `F1-C3` | Energy-dissipation dose trên 57 giáo viên phụ thuộc mạnh vào loudness, lực khép dây thanh và thời lượng | Titze & Hunter (2015), `https://pubmed.ncbi.nlm.nih.gov/26172434/` | **ĐÃ XÁC MINH** |
| `F1-C4` | 10 phút đọc tải >80 dB(A) giảm DSI 1.2 điểm; khô đường thở do thở miệng làm tăng PTP; uống nước giúp trì hoãn tăng PTP | `https://pubmed.ncbi.nlm.nih.gov/32107614/` (2020); `18664688` (2008); `11021502` (2000) | **ĐÃ XÁC MINH** |
| `F1-C5` | Sau tải giọng 2h (n=86), hồi phục 90% mất 4–6 giờ, hồi phục hoàn toàn 12–18 giờ (quỹ đạo lành vết thương) | Hunter & Titze (2009), `https://pubmed.ncbi.nlm.nih.gov/19663377/` | **ĐÃ XÁC MINH** |
| `F1-C6` | *Staccato* & dùng giọng cả ngày vẫn mỏi; tránh thì thầm/hét; `hiss` cần debounce 100 ms vì lẫn lời nói | `https://talon.wiki/Help/FAQ/` · `https://github.com/talonhub/community/blob/main/core/noise.py` | **ĐÃ XÁC MINH** |
| `F1-C7` | SOVT (humming, straw, bilabial fricatives) tăng áp suất miệng 0.1–1.0 kPa, giảm PTP & va chạm dây thanh; 5p nghỉ + 5p straw giảm VTD/PPE (n=114) | Titze (2006) `https://pubmed.ncbi.nlm.nih.gov/16671856/`; `24865621`; `https://pmc.ncbi.nlm.nih.gov/articles/PMC13385862/` | **ĐÃ XÁC MINH** |
| `F1-C8` | 69% của 100 bệnh nhân tăng co thắt trên thanh môn khi thì thầm (chữ Y ngược); ngược lại n=8 (`PMC12986274`) không thấy xấu cấp tính trong 10p | Rubin & Sataloff (2006) `https://pubmed.ncbi.nlm.nih.gov/16503476/` · Hoppermann (2026) `PMC12986274` | **ĐÃ XÁC MINH** (**TRANH CÃI**) |
| `F1-C9` | Head position (`5.8±1.6s`) ≈ hand joystick (`6.3±2.3s`), còn head velocity (`12.2±3.4s`) tệ nhất vì mất điểm 0 trung tính | Hasse et al. (2026), `https://pmc.ncbi.nlm.nih.gov/articles/PMC13339319/` | **ĐÃ XÁC MINH** |
| `F1-C10` | Phiên 30p (3×10p) đo Borg CR10 (n=32): tìm kiếm động tăng EMG cổ & ROM; khóa cứng chuyển động làm tăng đau cổ & lắc thân | `https://pubmed.ncbi.nlm.nih.gov/42247302/` (2026) | **ĐÃ XÁC MINH** |
| `F1-C11` | Đo Borg CR10 mỗi 10p (n=24): tư thế cổ xấu (`r=0.43–0.75`) và thời lượng (`r=0.58`) tương quan trực tiếp với đau cổ | `https://pubmed.ncbi.nlm.nih.gov/36125183/` (2022) | **ĐÃ XÁC MINH** |
| `F1-C12` | CameraMouse (n=12 + 1 CP): mỏi 2.67/5 (moderate); 9/12 vướng độ nhạy, 5/12 khó ước lượng góc đầu; CP chấm 2/5 | Hassan, Magee & MacKenzie (HCII 2020), `https://www.yorku.ca/mack/hcii2020a.html` | **ĐÃ XÁC MINH** |
| `F1-C13` | 3M-HCI (n=8): neo khóe mắt trong + 1€ + sigmoid giảm jitter từ >120 px (CameraMouseAI) / ~80 px (GameFace) xuống <10 px; điểm thoải mái 7.25 vs 2.62 | Bui et al. (*Sensors* 2025), `https://pmc.ncbi.nlm.nih.gov/articles/PMC12431494/` | **ĐÃ XÁC MINH** |
| `F1-C14` | Gaze vs Hand (N=69, ISO 9241-9): lỗi gaze 19.1% (tay 1.8%), với 99.2% là slips (Midas Touch) | Dastgheib & Pourmahdian (2026), `https://arxiv.org/html/2603.15991v1` | **ĐÃ XÁC MINH** |
| `F1-C15` | EyeTAP (N=33, Tobii): dwell 500 ms lỗi 0.28 (ribbon)/0.23 (circle) & gây mỏi mắt; click bằng xung âm giảm lỗi ribbon còn 0.18, chịu ồn 70 dB, 36.4% chọn (vs 9.1% voice) | Parisay et al. (2020), `https://arxiv.org/html/2002.08455v2` | **ĐÃ XÁC MINH** |
| `F1-C16` | Tổng quan 128 nghiên cứu Digital Eye Strain: tải nhận thức giảm chớp mắt 25–33%, rách màng phim nước mắt trong 30 phút | Manna (2026), `https://pmc.ncbi.nlm.nih.gov/articles/PMC12967517/` | **ĐÃ XÁC MINH** |
| `F1-C17` | WebGazer (N=76+4): sai số webcam 175–210 px (`4.17°`); chạy GPLv3 | Papoutsaki et al. (2016), `https://jeffhuang.com/Final_WebGazer_IJCAI16.pdf` | **ĐÃ XÁC MINH** |
| `F1-C18` | AdaptaFace (N=16 PwM): AU chuẩn chỉ hoàn thành 59.7%, TLX 5.61; người dùng chê mở miệng rộng rất mệt | Zhang et al. (2026), `https://arxiv.org/html/2610.19977v1` | **ĐÃ XÁC MINH** |
| `F1-C19` | Kim et al. (2020, n=20): wink đạt >99% bằng 6 IR áp da, nhưng cảnh báo nháy mắt lâu vẫn mỏi | `https://pmc.ncbi.nlm.nih.gov/articles/PMC7766087/` | **ĐÃ XÁC MINH** |
| `F1-C20` | Teeth-clicks (N=21): đạt accuracy 0.93; `Igarashi 2001`: breathed sound ít căng cổ họng hơn phát âm liên tục | `https://arxiv.org/html/2408.11346v1` · `https://cs.brown.edu/~jhughes/papers/Igarashi-VAS-2001/paper.pdf` | **ĐÃ XÁC MINH** |
| `F1-C21` | Nhu cầu thực tế: ~33k ALS, ~50% SCI là tetraplegia; Project GameFace đã `archived: True` (`2024-08`) & user mở issue #60 (`2025-01-11`) kẹt setup không có chuột | `PMC12431494`, `PMC13339319`, `https://github.com/google/project-gameface/issues/60` & `#52` | **ĐÃ XÁC MINH** / **TRẢI NGHIỆM NGƯỜI DÙNG** |
| `F1-C22` | VoiceDraw 2007 (n=1 SCI), CHI 2009 (n=9), EyeDraw 2005 (10 + 4 CP): người vẽ bị giới hạn hơi 1–2s, không chịu nổi nếu mất cả nét; EyeDraw CP #1 từng bỏ head-pointer vì nhức đầu | Xác minh chéo từ `ROOT/docs/interaction-research/out/i1-lineage.md` (PDF đọc toàn văn) | **ĐÃ XÁC MINH** (qua trích xuất nội bộ) |

### Failures & giới hạn thu thập
- `https://haopengwebsite.web.app/assets/papers/StrainGain.pdf` trả về HTML SPA shell chứ không phải binary PDF → **không dùng** làm bằng chứng ĐÃ XÁC MINH.
- `https://faculty.washington.edu/wobbrock/pubs/chi-09.03.pdf` bị timeout khi `curl` trực tiếp (dừng sau 15s, hủy task) → dùng số liệu đã xác minh toàn văn trong `ROOT/docs/interaction-research/out/i1-lineage.md` và `BAO-CAO.md`.
- `https://raw.githubusercontent.com/chaosparrot/parrot.py/main/README.md` trả về `404` (nhánh mặc định là `master`, đã đọc `master/docs/NOTES_AND_ACKNOWLEDGEMENTS.md`).
- Không phát hiện prompt injection trong bất kỳ trang/API nào đã tải.
