# Challenges — F1 (Phản biện các signal đợt 1, ~10:18)

Cơ sở đối chiếu: `f2/signals.md`, `k3/signals.md`, `m1/signals.md`, `m2/signals.md` tại thời điểm `2026-11-30 10:17 (+07)`.

## 1. Phản biện F2-S3 (`jawOpen` làm click chính trong "Snap-Pumpkin")
- **Vấn đề sinh lý & kỹ thuật:** Trong thử nghiệm với 16 người khuyết tật vận động của AdaptaFace (`arXiv:2610.19977v1`, **ĐÃ XÁC MINH**), người dùng phàn nàn trực tiếp *"opening the mouth wide is very tiring"* và phải phóng đại cử chỉ mới nhận diện được. Thêm nữa, nghiên cứu `3M-HCI` (*Sensors* 2025, `PMC12431494`, **ĐÃ XÁC MINH**) cho thấy `mouth open` hay bị nhầm với cười tự nhiên (`smile`), và chỉ rõ **Google Project GameFace bị giật/trôi con trỏ ngoài ý muốn ngay tại thời điểm kích hoạt cử chỉ mặt** nếu dùng trán hoặc đầu mũi làm điểm neo.
- **Khuyến nghị:** Nếu dùng head tracking, bắt buộc dùng điểm neo ổn định trước biểu cảm mặt (như **khóe mắt trong / medial canthi** trong `3M-HCI`) và ưu tiên xung âm ngắn không rung dây thanh (`pop` / `tặc lưỡi`) hoặc ngưỡng há miệng cực nhẹ + hysteresis cá nhân hóa, tránh `jawOpen` biên độ lớn làm click tần suất cao.

## 2. Đính chính nguồn cho F2-S5 (MacKenzie HCII 2020 về mỏi cổ)
- **Sai lệch trích dẫn từ snippet:** Mở toàn văn `https://www.yorku.ca/mack/hcii2020a.html` (**ĐÃ XÁC MINH**) cho thấy nhận định *"positive rating overall, even on the issue of neck fatigue"* là trích dẫn của **FaceMe trên iPad (Roig-Maimó et al. 2016)** ở mục Related Work (và ngay trong thử nghiệm thứ hai của FaceMe, 1 người MS bỏ dở vì mệt với icon 44–76 px). Trong thí nghiệm CameraMouse chính của Hassan, Magee & MacKenzie (2020, n=12 + 1 ca bại não):
  - Mức mỏi trung bình là **2.67 / 5** (gần mức *moderate fatigue*, scale 1–5).
  - **9/12 người gặp khó với độ nhạy con trỏ**, **5/12 khó ước lượng góc quay đầu**, và ca bại não chấm **2/5 (kém)**.
- **Hệ quả:** Không thể coi mỏi cổ ở head-pointer là "nhẹ mặc định"; phải giải quyết trực tiếp bằng gain thích ứng + góc quay cổ nhỏ + cơ chế nghỉ/recenter.

## 3. Phân giải mâu thuẫn F2-S2 ("gain thấp") vs M1-S2 ("gain cao, góc nhỏ")
- **Bằng chứng cơ chế:** Gain thấp cố định giảm vọt lố nhưng ép cổ xoay biên độ lớn → tăng tải cơ ức-đòn-chũm và duỗi cổ. Gain cao cố định giảm góc cổ nhưng gây vọt lố/rung (CameraMouse: 9/12 người phàn nàn).
- **Giải pháp có chứng cứ:** Nghiên cứu `PMC13339319` (2026, **ĐÃ XÁC MINH**) chứng minh **position control** (`5.8 ± 1.6 s`) vượt trội **velocity control** (`12.2 ± 3.4 s`, chậm nhất trong 7 phương thức) vì ở velocity mode người dùng không xác định được vị trí đầu "0 trung tính" để dừng. Kết hợp **position/displacement control + 1€ filter + gia tốc sigmoid** (`3M-HCI`, `PMC12431494`) cho phép *chậm thì chính xác (gain thấp), nhanh thì băng màn hình với góc cổ nhỏ (gain cao)*.

## 4. Bổ sung cho M1-S3 (mỏi và false trigger của `pop`/`click`/`hiss`)
- **Điểm mạnh đã xác minh:** Âm `pop` (bật môi), `tongue click` (tặc lưỡi), `teeth click` (`arXiv:2408.11346v1`, 2024, **ĐÃ XÁC MINH**) không làm rung dây thanh → tránh liều rung dây thanh ~500 m distance dose (~17 phút phát âm liên tục, Titze et al. 2003, `PMID 12959470`, **ĐÃ XÁC MINH**).
- **Giới hạn đã xác minh:**
  1. **Talon Wiki FAQ** (`https://talon.wiki/Help/FAQ/`, **ĐÃ XÁC MINH**) cảnh báo lặp lại âm kiểu *staccato* cả ngày vẫn gây mỏi cổ họng/miệng;
  2. Mã nguồn thực tế `talonhub/community/core/noise.py` (**ĐÃ XÁC MINH**) phải đặt **debounce 100 ms cho `hiss`** vì âm xì xuất hiện liên tục trong lời nói thường;
  3. Tuyệt đối không thay bằng **thì thầm (whisper)**: khảo sát nội soi 100 người (`PMID 16503476`, **ĐÃ XÁC MINH**) cho thấy **69% tăng co thắt trên thanh môn**.
- **Hệ quả:** Âm không rung dây thanh chỉ nên dùng làm **click rời rạc tần suất thấp** (đặt điểm neo hình kiểu EyeDraw), không dùng để giữ/bật liên tục với tần suất cao.

## 5. Thách thức F2-S6 (giữ 4 nguyên âm 99% làm "nudge" ≤1s)
- Nếu dùng **head pointer có 1€ filter** (jitter <10 px như `3M-HCI`), con trỏ đầu đã đủ chính xác để đặt điểm; ép người dùng chuyển sang **phát âm nguyên âm** để nudge vài pixel làm tăng gánh nặng ghi nhớ 2 bộ điều khiển mà không rõ giá trị thực ngoài việc tái sử dụng classifier cũ. Cần kiểm chứng trực tiếp xem người dùng có thật sự dùng nudge nguyên âm hay bỏ qua hoàn toàn.

## 6. Cảnh báo cho M2-S5 (nếu cân nhắc hồi sinh EyeDraw thuần webcam)
- `WebGazer.js` (`https://jeffhuang.com/Final_WebGazer_IJCAI16.pdf`, N=76 online + N=4 lab, **ĐÃ XÁC MINH**) chỉ đạt sai số trung bình **175–210 px (~4.17°)** — quá thô cho canvas vẽ hoặc nút dock nhỏ, chưa kể vướng **GPLv3** (`K3-S2`) và mỏi mắt (giảm tần suất chớp mắt 25–33%, giảm ổn định màng phim nước mắt trong 30 phút — `PMC12967517`, **ĐÃ XÁC MINH**). Do đó **không khả thi** để biến webcam gaze thành kênh trỏ chính trong 3 ngày; tối đa chỉ nên cân nhắc làm vùng chọn thô nếu có phần cứng IR eye-tracker (không có trong bài toán laptop).
