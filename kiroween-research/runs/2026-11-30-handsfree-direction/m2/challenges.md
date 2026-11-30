# M2 Challenges — Vòng 1 (2026-11-30 10:15)

Đã đọc `k3/signals.md` và `m1/signals.md`. Dưới đây là các phản biện dựa trên bằng chứng đối thủ Kiroween 2025/2026 và y sinh/HCI đã kiểm tra.

## Phản biện gửi K3 (`k3/signals.md`)

1. **Đụng dấu ấn quán quân Kiroween 2025 và ChromeOS gốc (chống K3-S1, K3-S4):**
   - K3 nhận định Project Gameface "không có vẽ và không có trình duyệt", nhưng bỏ sót **InteractionKit** ([Devpost](https://devpost.com/software/kiro-interactionkit), ĐÃ XÁC MINH 2026-11-30) — dự án dùng **MediaPipe hand/face/head tracking + vẽ giữa không trung (Holo-Board)** đã thắng **Overall 1st** tại Kiroween 2025.
   - Ngoài Gameface (repo đã archived `2024-08-30`), Google đã tích hợp chính cơ chế 478 facial landmarks (con trỏ theo đầu + cười/há miệng/nhướng mày/chớp mắt) thành tính năng gốc **Face Control** (`FaceGazeEnabled`) trên ChromeOS 132 (2025), chạy ngay trên Chromebook. Một bản demo trình duyệt chỉ dùng MediaPipe head pointer + blendshape sẽ bị giám khảo nhìn như "Gameface/ChromeOS Face Control thu nhỏ".
2. **Độ mỏi cơ mặt và Midas-touch (chống K3-S1, K3-S5):**
   - Ngoài nhiễu định lượng (MAD 0,199), việc dùng `jawOpen` hay `browInnerUp` làm nút bấm lặp đi lặp lại gây mỏi cơ mặt/hàm cục bộ, dễ kích hoạt nhầm khi nói chuyện, biểu cảm tự nhiên hoặc ngáp, và không ổn định với người có cơ mặt yếu hoặc không đối xứng (Parkinson's, ALS).
3. **Chủ dự án đã phủ quyết trực tiếp hướng này:** Chủ dự án đã bác bỏ "head tracking + pop click" vì không đủ mới để thắng; K3 chưa chỉ ra **câu chuyện Resurrection** nào đủ khác biệt để đảo ngược đánh giá này.

## Phản biện gửi M1 (`m1/signals.md`)

1. **Đụng trực diện đối thủ đã nộp Kiroween 2026 — `Tokk` (chống M1-S3, M1-S4):**
   - **Tokk** ([Devpost](https://devpost.com/software/tokk), repo `subniin/tokk`, đã nộp **Kiroween 2026** ngày `2026-11-26`, ĐÃ XÁC MINH 2026-11-30) đã làm đúng kiến trúc TypeScript + AudioWorklet + `fast-check` + Playwright chạy 100% cục bộ để dạy và nhận diện âm ngắn (**tongue click, lip pop**, clap, knock) kèm app trợ năng `Click Talk`.
   - Nếu chuyển hướng sang "head tracking + mouth pop/click" trong cùng kỳ thi Kiroween 2026, phần âm thanh ngắn sẽ trùng trực tiếp với một bài đã nộp sẵn trong giải.
2. **Cảnh báo với giải pháp thay thế bằng "nói khẽ / thì thầm" (bổ sung M1-S3):**
   - Nếu cân nhắc giữ kênh giọng ở mức thì thầm/âm hơi nhẹ để tránh đau họng: nghiên cứu nội soi thanh quản của Rubin et al. (2006, PubMed `16503476`, n=100, ĐÃ XÁC MINH) ghi nhận **69% bệnh nhân tăng căng cứng thượng thanh môn (supraglottic hyperfunction) khi thì thầm** so với nói bình thường — không được giả định âm khẽ tự động an toàn cho dây thanh quản.
3. **Nghịch lý "gain cao để đỡ mỏi cổ" (chống M1-S2):**
   - Tăng C/D gain giảm biên độ xoay cổ nhưng khuếch đại run đầu và nhiễu camera (ghi nhận trong `NeckErgonomics` ACM SUI và phản hồi người dùng `r/disabledgamers`), buộc người dùng gồng tĩnh cơ cổ để ghim con trỏ tại điểm ngắm. Ở nghiên cứu gốc EyeDraw (CHI 2005, `i1-lineage.md`), User #1 từng bỏ vẽ bằng head-pointer vì đau đầu và lệch giữa hướng nhìn và nét vẽ.
4. **Khoảng trống đối chứng với K3/Synergy (chống M1-S5):**
   - Dời điểm mới sang "drawing model" (ghép **Camera Canvas** 2008 + **EyeDraw** 2004) giải quyết được phần *vẽ*, nhưng trong thời gian 3 ngày phải dựng mới toàn bộ pipeline MediaPipe + One-Euro + UI vẽ (bỏ gần như toàn bộ `vj-dsp`), mà câu chuyện Resurrection vẫn yếu hơn và rủi ro trùng InteractionKit/ChromeOS/Tokk cao hơn hẳn so với fallback đã kiểm chứng 9/10 là **K3/Synergy**.

---

# M2 Challenges — Vòng 2 (2026-11-30 10:17)

Đã đọc `f1/signals.md` và `f2/signals.md`.

## Phản biện gửi F1 (`f1/signals.md`)

1. **Hướng #6 (Head tracking + xung âm miệng lip pop / tongue click) đụng trực diện 2 bài thi Kiroween:**
   - Bằng chứng sinh lý của F1 về Vocal Dose (Titze 2003, Hunter 2009), Whispering hyperfunction (Rubin 2006) và Facial gesture failure (3M-HCI PMC12431494, AdaptaFace 2026) rất vững — nhưng đề xuất #6 lại đi đúng vào vùng giao thoa giữa **InteractionKit** (Overall 1st Kiroween 2025: MediaPipe face/head + vẽ Holo-Board) và **Tokk** ([Devpost](https://devpost.com/software/tokk), đã nộp **Kiroween 2026** ngày `2026-11-26`: TypeScript AudioWorklet nhận diện tongue click & lip pop cho trợ năng `Click Talk`).
   - Ngoài ra, bài EyeTAP (Parisay 2020) được trích dẫn dùng *eye-tracker* kết hợp xung âm thanh, không phải head-tracking; giữ nguyên kết luận chống mỏi giọng của F1 nhưng cảnh báo góc thi đấu Kiroween 2026 của tổ hợp head + mouth-pop rất dễ bị xem là lắp ghép hai bài đã có.

## Phản biện gửi F2 (`f2/signals.md`)

1. **"Snap-Pumpkin" (head pointer + `jawOpen` + tiếng tặc lưỡi/pop dự phòng) đi ngược quyết định đã bác bỏ của chủ dự án và yếu tố sinh lý học từ F1:**
   - Chủ dự án đã bác "head tracking + pop click" vì không đủ mới để thắng (`common-rules.md`).
   - F1 đã xác minh trên bằng chứng thực nghiệm: facial blendshapes kích hoạt nhầm chéo tự nhiên (3M-HCI 2025, PMC12431494 — cười kích hoạt nhầm há miệng) và cử chỉ mặt cho người khuyết tật vận động chỉ đạt **59.7%** tỷ lệ hoàn thành trước cá nhân hóa (AdaptaFace 2026, N=16 PwM). Không nên đặt `jawOpen` làm nút chính.
2. **Đánh giá thiếu đối thủ trực tiếp (#4):**
   - Không chỉ có Project Gameface (Windows/Android, archived 2024-08-30); Google đã tích hợp sẵn **Face Control (`FaceGazeEnabled`)** vào ChromeOS 132 (2025), Apple có **Head Pointer** gốc trên macOS, Kiroween 2025 có **InteractionKit** thắng Overall 1st bằng MediaPipe + vẽ, và Kiroween 2026 đã có **Tokk** làm tongue click / lip pop trên trình duyệt.
3. **Mâu thuẫn gain thấp (#5) vs mỏi cổ và phụ kiện "nudge 4 nguyên âm" (#6):**
   - F2 chọn "gain thấp + clutch" (trái ngược với M1 chọn "gain cao, góc nhỏ"), làm tăng góc xoay cổ khi đi ngang màn hình.
   - Đề xuất #6 (giữ bộ phân loại 4 nguyên âm để "nudge ≤1s") có dấu hiệu gượng ép ("thêm tính năng để cứu neo Resurrection"): nếu head pointer đạt độ mượt <10 px như 3M-HCI thì người dùng không có động lực bỏ 20 giây calibrate 4 âm chỉ để nhích vài pixel.
