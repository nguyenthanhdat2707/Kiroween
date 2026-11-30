# M1 findings — Modalities, fatigue, users (2026-11-30)

## 1. Tóm tắt 5 dòng
1. Vowel joystick là **phát âm liên tục** → cộng thẳng vào vocal time dose; trần an toàn ≈17 phút phát âm liên tục (M1-C1). Không sửa được bằng tuning — phải bỏ voice làm kênh *pointing*.
2. Kênh pointing ít mỏi nhất, đủ chính xác cho vẽ, chạy webcam laptop: **head/nose pointing** (MediaPipe Face Landmarker). Mỏi cổ có thật nhưng mức "moderate" (2.67/5) và giảm được bằng gain cao/góc nhỏ (M1-C3, M1-C4).
3. Webcam gaze sai ~3.7–4° (~150–200 px) → **không vẽ được**, chỉ chọn vùng thô (M1-C5).
4. Chọn/click: dwell thua click chủ động (0.65 vs cao hơn khi có tap/ClickerAID; H2 cũng fail) → dùng **click ngắn không-phát-thanh** (pop/"tsk") hoặc **mouth-open giữ ngắn**; giọng chỉ còn xung <200 ms (M1-C2, M1-C6, M1-C7).
5. Top 1: **"VoiceDraw Resurrected, voice-light"** — đầu vẽ, miệng nhấc/hạ bút, giọng chỉ làm lệnh rời rạc. Innovation thấp-trung bình (modality có sẵn; Gameface archived 2024, không có bản web vẽ) → thắng nhờ Design + Presentation + story, không nhờ modality.

## 2. Bảng ứng viên

| Ứng viên | Point / Select / Draw | Bằng chứng mỏi | Robustness | 3 ngày browser | Ai cần | Đối thủ + điểm yếu | Impact/Tech/Design/Innov/Present | Verdict |
|---|---|---|---|---|---|---|---|---|
| A. Vowel joystick thuần (hiện tại) | vowel / dwell silence / vowel | Phát âm liên tục → dose (C1); owner khàn 5 phút | Classifier 99.3% nhưng dwell 3 vs 10 accidental (H2) | Đã có spec | ALS/SCI ít dùng giọng mạnh | VoiceDraw 2007 (đã chết) | 3/3/3/4/3 | **NO** (làm kênh chính) |
| B. Head point + click không-phát-thanh (pop/tsk) | đầu / pop / đầu + pop toggle bút | Cổ: moderate 2.67/5 (C3); EMG tăng theo góc (C4, snippet). Pop không rung dây thanh (C2, suy luận) | Pop dễ nhầm với plosive khi nói, tiếng gõ phím (C7); ánh sáng ảnh hưởng jitter (C8) | Cao: MediaPipe web + Web Audio onset detector | SCI, RSI, ALS giai đoạn đầu | Camera Mouse (Windows, dwell); Gameface (archived, không web); Talon+parrot (trả phí beta, desktop) | 4/4/4/2/4 | **GO** |
| C. Head point + facial switch (mouth-open / brow) | đầu / mouth-open giữ 300 ms / đầu | Không dùng giọng; mouth-open lặp → mỏi hàm (CHƯA RÕ, không thấy số liệu) | Gameface có threshold + hold delay riêng vì false trigger (C8); nói chuyện = mở miệng | Cao (blendshapes có sẵn) | Người không phát âm được (ALS bulbar) | Gameface (archived) | 4/4/4/2/3 | **GO như fallback switch trong B** |
| D. Webcam gaze (WebGazer-class) | mắt / dwell / — | Eye-gaze AAC "mệt hơn người ta tưởng" (TRẢI NGHIỆM, gián tiếp); ALS recalibrate tới 50 lần/ngày (C9, snippet) | 3.7–4° in-the-wild (C5), drift | Trung bình; calibration ăn demo | ALS muộn | Tobii, Windows Eye Control (cần phần cứng) | 3/3/2/2/2 | **NO** cho vẽ; MAYBE cho chọn 2×2 |
| E. Single-switch scanning (row/col, crosshair) | scan / 1 switch / scan | Effort thấp nhưng chậm, gây chán | Rất robust | Cao | Locked-in, CP nặng | Grid 3, Nomon | 3/2/3/1/2 | **NO** làm chính; MAYBE làm "safe mode" |
| F. Hybrid gaze coarse + head fine | mắt nhảy vùng + đầu tinh chỉnh | Gộp mỏi mắt + cổ | Phức tạp, 2 calibration | Thấp trong 3 ngày | — | Research prototypes | 3/4/3/3/2 | **NO** (rủi ro thời gian) |
| G. Humming (đóng miệng) thay vowel | hum pitch / — | Vẫn là phát âm (rung dây thanh) → vẫn tính dose; nhẹ hơn nếu nhỏ (SUY LUẬN) | Pitch tracking ổn | Cao | — | Vocal Joystick có pitch | 3/3/3/3/3 | **NO** làm kênh liên tục |

## 3. Top 1 — Head-draw + silent clicks ("voice-light VoiceDraw")

**Modality mix:** đầu/mũi = pointer liên tục (không âm thanh); pop/"tsk" không phát thanh = bút lên/xuống; mouth-open-hold = switch dự phòng (cho người không pop được); vowel ngắn (<0.5 s) chỉ làm lệnh rời rạc (đổi màu/undo) — tùy chọn, mặc định tắt. **Dwell tắt hoàn toàn.**

**Vì sao thắng voice thuần về strain:** di chuyển (chiếm phần lớn thời gian vẽ) chuyển từ phát âm liên tục sang cử động đầu nhỏ. Pop/tsk không rung dây thanh → time dose ≈ 0 (C1, C2). Rủi ro chuyển sang cổ → giảm bằng gain cao (±10–15° phủ toàn màn hình), recenter, vùng nghỉ (C4).

**Build 3 ngày**
- Ngày 1: MediaPipe Face Landmarker (web, GPU) → nose/forehead pointer, One-Euro filter, gain + recenter. Web Audio onset detector cho pop (năng lượng tăng vọt, ngắn <80 ms, phổ rộng, không có F0) + reject khi có voicing. Tái dùng pipeline mic/classifier từ H1.
- Ngày 2: Stroke model VoiceDraw (smoothing, pen toggle), dock Lantern chọn bằng hover + pop (không dwell), mouth-open fallback, mode "rest" (cúi đầu/tắt pointer).
- Ngày 3: Demo "repaint VoiceDraw 2007 painting in 10 min, no hands, no voice strain", số liệu so sánh A vs B từ chính log H1/H2, video, Kiro specs/hooks.

**Test ≤30 phút (xác nhận hoặc giết)** — chỉ cần prototype pointer + pop:
- 10 phút: vẽ lại 3 hình (vuông, tròn, chữ ký) + 30 lần pop nhắm vào 6 nút dock; trong lúc đó nói chuyện bình thường 1 phút và gõ phím 1 phút.
- **PASS:** ≥90% pop chủ ý được nhận; ≤1 kích hoạt nhầm / 2 phút (gồm lúc nói và gõ); chọn đúng nút ≥90%; pointer jitter khi giữ yên ≤8 px; owner tự đánh giá cổ ≤2/5, họng 0 triệu chứng.
- **FAIL:** accidental >1/2 phút hoặc cổ ≥3/5 → chuyển switch sang mouth-open; nếu vẫn fail → về K3/Synergy.

## 4. Phụ lục bằng chứng

| ID | Claim | Nguồn | Nhãn |
|---|---|---|---|
| M1-C1 | Time dose = tổng thời gian dây thanh rung; trần an toàn ≈17 phút phát âm liên tục / ≈35 phút đọc bình thường; pause kéo dài thời gian an toàn | https://pmc.ncbi.nlm.nih.gov/articles/PMC3158591/ (truy cập 2026-11-30) | ĐÃ XÁC MINH (abstract + intro) |
| M1-C2 | Âm vô thanh (pop, click, "s", "tsk") không rung dây thanh → không cộng time dose | Định nghĩa time dose (C1) + ngữ âm học cơ bản; chưa có nghiên cứu đo mỏi trực tiếp | SUY LUẬN |
| M1-C3 | CameraMouse+dwell throughput 0.65 bps vs touchpad+tap 2.30 bps; mức mỏi CameraMouse 2.67/5 (moderate); neck fatigue được đánh giá tích cực trong game | https://www.yorku.ca/mack/hcii2020a.html (2026-11-30) | ĐÃ XÁC MINH |
| M1-C4 | Tải cơ cổ (EMG) tăng theo góc xoay đầu, bất đối xứng (15 người, 67 tư thế, HMD) | Frontiers VR 2025, doi 10.3389/frvir.2025.1682866 | snippet → CHƯA RÕ (chưa mở; không dùng làm claim quyết định) |
| M1-C5 | WebGazer ~4.17° / median 3.72° in-the-wild vs 0.76° lab | Springer s13428-023-02237-8; arXiv 2611.04946 | snippet → TRANH CÃI về con số chính xác; hướng "~3–4°" nhất quán nhiều nguồn |
| M1-C6 | Dwell selection 1.76 bps cao hơn blink selection 51% (nháy mắt làm click kém) | yorku hcii2020a (trích related work) | ĐÃ XÁC MINH (thứ cấp trong bài) |
| M1-C7 | Talon + parrot.py dùng pop/click/hiss làm lệnh; plosive (p,t,k…) dễ gây false trigger; cần record nền; Talon beta trả phí | gist ghouston 609b771716c846029c8504ac70fd1de8 | snippet → CHƯA RÕ |
| M1-C8 | Gameface: threshold riêng mỗi biểu cảm, "hold trigger delay", iris không ổn khi chớp → dùng trán; ánh sáng/camera ảnh hưởng jitter | developers.googleblog.com/2023/06/project-gameface.html | snippet → CHƯA RÕ |
| M1-C9 | Gameface repo archived=true, pushed_at 2024-08-30, 631 stars | https://api.github.com/repos/google/project-gameface (2026-11-30) | ĐÃ XÁC MINH |
| M1-C10 | Người dùng ALS phải recalibrate eye-gaze tới 50 lần/ngày | arXiv 2307.15039 (EyeO) | snippet → CHƯA RÕ |
| M1-C11 | Single-switch scanning ~1.27 wpm trung bình; nhanh nhất ~6 wpm | PMC5967995 / arXiv 0909.2450 | snippet → CHƯA RÕ |
| M1-C12 | VoiceDraw (ASSETS 2007) dùng Vocal Joystick vowel cho 8 hướng, "ck" cho lệnh; tác giả vẽ 1 bức trong ~2.5 giờ | faculty.washington.edu/wobbrock/pubs/assets-07.03.pdf | snippet → CHƯA RÕ (chưa mở PDF) |

## failures
- Không tìm được trải nghiệm người dùng 2025–2026 first-person trên Reddit (r/ALS, r/RSI) về head mouse/eye gaze qua 1 lượt search; chưa search Talon Slack (cần login → không làm). "Không thấy" ≠ không tồn tại.
- Không tìm thấy nghiên cứu đo trực tiếp mỏi giọng của non-voiced sounds; C2 là suy luận.
- Chưa kiểm Apple Head Pointer, Windows Eye Control, Look to Speak, Enable Viacam status 2025–2026 (hết time box).
- Peer signals (m2/k3/r2) chưa có lúc đọc.
- Không phát hiện prompt injection trong nội dung đã fetch.
