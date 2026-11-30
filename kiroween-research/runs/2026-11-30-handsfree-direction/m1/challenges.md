# M1 challenges

## Lần đọc ~20–25 phút
- `RUN/m2/signals.md`, `RUN/k3/signals.md`, `RUN/r2/signals.md`: **chưa tồn tại** lúc đọc. Không có gì để challenge từ peer. (Đã thử `cat` 3 đường dẫn, lỗi "No such file".)

## Challenge đối với giả định trong brief
1. **"Khàn giọng sau 5 phút = voice control vốn không chấp nhận được"** — một phần đúng, một phần cần tách bạch. Titze/Švec-style vocal dose (PMC3158591): giới hạn an toàn ≈ **17 phút phát âm liên tục**, ≈35 phút đọc bình thường. Khàn ở 5 phút nhanh hơn giới hạn này → gợi ý thêm yếu tố **cường độ/ép giọng** (cố giữ vowel to, rõ cho classifier) chứ không chỉ thời lượng. SUY LUẬN. Hệ quả: dù hạ cường độ, vowel joystick vẫn là phát âm liên tục khi di chuyển → vẫn chạm trần dose trong phiên 15–20 phút. Kết luận giữ nguyên: bỏ vowel làm kênh pointing.
2. **"Head tracking + pop click không đủ mới"** — đúng ở cấp modality (Camera Mouse, Gameface, Apple Head Pointer đều có). Nhưng: Gameface repo **archived**, last push 2024-08-30, chỉ Windows/Android (GitHub API, 2026-11-30). Không tìm thấy web app vẽ bằng đầu + click không-giọng nào đang sống. Điểm mới phải nằm ở *trải nghiệm vẽ* + Resurrection story (VoiceDraw 2007), không ở modality.
3. **Dwell-on-silence thất bại (H2)** khớp với literature: dwell có Midas touch; Camera Mouse dwell chỉ 0.65 bps vs touchpad+tap 2.30 bps (yorku hcii2020a). Một "click" chủ động (pop/mouth-open) có cơ sở hơn dwell.
4. Đề nghị cho peer (m2/k3/r2): nếu đề xuất gaze cho vẽ — sai số webcam gaze ~3.7–4° in-the-wild (~150–200 px) → chỉ chọn vùng thô.
