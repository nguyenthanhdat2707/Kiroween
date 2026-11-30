# 01 — Sản phẩm và phạm vi

| | |
|---|---|
| Trạng thái | ⏸ Phụ thuộc D-05 (chọn concept C1) |
| Spec kỹ thuật | [requirements.md · Introduction](../../.kiro/specs/vocal-joystick/requirements.md#introduction), R1, R7, R12 · [`.kiro/steering/product.md`](../../.kiro/steering/product.md) |
| Nguồn khác | `docs/clarification/product/concepts.md` (Concept 1) · spike `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md` |
| spec-hash lúc viết | requirements `ae61560c84bd` |

## 1. Sản phẩm trong một đoạn

Vocal Joystick Web là một trang web. Người dùng tự chọn bốn âm thanh giữ đều được (gợi ý "ee", "ah", "oo", "er"), mỗi âm ứng với một hướng. Phát âm thì con trỏ trên trang đi theo hướng đó; phát to hơn thì đi nhanh hơn; im lặng thì con trỏ đứng yên. Muốn bấm một nút, người dùng đưa con trỏ vào nút và dừng ở đó (dwell). Với cách điều khiển này, người dùng vẽ tranh trong Voice Studio và đo tốc độ trỏ của mình bằng bài Fitts.

Ứng dụng hồi sinh **Vocal Joystick** của Đại học Washington (Bilmes et al., 2005–2011; VoiceDraw, Harada et al. 2007). Bản gốc là engine C++ gắn với driver Windows XP và không còn bản phát hành nào 📄. Bản mới chạy trong trình duyệt, không cần cài đặt, và âm thanh không rời khỏi máy.

## 2. Người dùng và việc cần làm

| | Nội dung | Bằng chứng |
|---|---|---|
| Người dùng mục tiêu | Người không dùng được tay và khó dùng head tracking (liệt cổ hoặc mặt, nằm ngửa, ánh sáng kém) | 📄 Suy ra từ paper và cộng đồng điều khiển bằng âm rời (Parrot.PY). ❓ **Không tìm được lời kể trực tiếp nào** của người cần điều khiển liên tục bằng nguyên âm |
| Người demo | Chủ dự án, đóng vai người dùng | Quyết định của chủ dự án |
| Việc 1 | Vẽ hình nhiều nét bằng giọng (demo: bí ngô Halloween) | 📄 VoiceDraw 2007 (nghiên cứu n = 1 hoạ sĩ) |
| Việc 2 | Tự đo tốc độ trỏ (bits/s) qua nhiều lần luyện | 📄 Giao thức CHI 2009 |
| Việc 3 | Cho thấy công nghệ 2005 chạy lại được trong trình duyệt 2026 | 💡 Giả thuyết về giá trị trình diễn |

**Không hứa:** hiệu quả lâm sàng; thay thế công cụ trợ năng hiện có; điều khiển con trỏ của hệ điều hành.

## 3. Phạm vi

| Có trong MVP (P0) | Làm nếu kịp (P1) | Không làm |
|---|---|---|
| Hiệu chỉnh 4 âm, tự chạy ≤ 30 s | Glide (đi chéo), chỉ sau khi thử bằng mic thật | Con trỏ hệ điều hành |
| Voice Studio: Draw/Move, Freeze, Undo, Clear, Export PNG | Hình bí ngô mờ để đồ theo | Gõ chữ (EdgeWrite) |
| Bài Fitts 12 lượt, bits/s đặt cạnh paper 2009 | Chế độ Rest, chỉnh thời gian dwell và tốc độ | Âm thứ 5 để "bấm" |
| Theme Halloween đạt WCAG AA, dòng "revives UW Vocal Joystick" | Tắt animation khi hệ thống yêu cầu giảm chuyển động | Backend, tài khoản, telemetry |
| Không gửi dữ liệu ra ngoài; chỉ bật mic khi người dùng bấm | | Hứa hẹn lâm sàng |

Thứ tự cắt khi trễ tiến độ: xem **D-16**.

## 4. Hành trình người dùng

```mermaid
flowchart TD
    A[Mở trang<br/>đọc dòng Resurrection + 'không phải thiết bị y tế'] --> B[Bấm Start Mic<br/>thao tác tay duy nhất]
    B --> C[2 s im lặng: đo tiếng ồn phòng]
    C --> D[4 âm lần lượt, tự chuyển<br/>đếm ngược · thu ≤ 2,5 s · nghỉ 2 s]
    D --> E{Đủ 20 khung có tiếng?}
    E -- không --> F[Nói rõ âm nào yếu<br/>thu lại 1 lần]
    F --> G{Lần 2 đủ?}
    G -- không --> H[Dừng, giải thích bằng chữ<br/>không lưu hồ sơ]
    G -- có --> I
    E -- có --> I[Báo cặp âm giống nhau nhất<br/>cảnh báo nếu quá giống]
    I --> J[Voice Studio: di chuyển, vẽ, Undo, Export PNG]
    J --> K[Fitts Benchmark: 12 mục tiêu → bits/s]
    K --> L[Stop Mic]
    J -. Next screen .-> K
    K -. Next screen .-> I
```

Mic bật liên tục khi chuyển màn hình. Sau cú bấm Start Mic, mọi nút đều bấm được bằng dwell (chi tiết tương tác: [05-ui-ux.md](05-ui-ux.md)).

## 5. Tiêu chí thành công

| Tiêu chí | Mục tiêu | Trạng thái | Spec |
|---|---|---|---|
| Độ chính xác trên giọng chủ dự án, mic laptop | ≥ 85% khung có tiếng đúng âm | 💡 mục tiêu. ✅ spike: 93,6% trên mic giả, 8 người. ❓ giọng thật chưa đo | R5.6 |
| Khung bị bỏ qua (gate đóng dù đang nói) | ≤ 20% | 💡 | R5.7 |
| Độ trễ xử lý p95 | ≤ 100 ms | 💡 mục tiêu. ✅ spike ~43 ms | R3.8 |
| Im lặng 10 s | 0 pixel dịch chuyển | 💡 | R4.7 |
| Tốc độ trỏ trong demo | ≥ 0,8 bits/s (mục tiêu mở rộng, không phải gate) | ❓ chưa đo | R10.10 |
| Quyền riêng tư | 0 request mạng sau khi tải trang | 💡 | R12.2 |

So sánh với paper: 1,64 bits/s (không khuyết tật vận động), 1,17 bits/s (có khuyết tật vận động), chuột 3,9–6,2 bits/s. 📄 Harada et al., CHI 2009, n = 9, sau 10 buổi luyện. Một lần đo trong demo không so trực tiếp được với con số này.

## 6. Video demo dưới 3 phút (dự kiến, theo concept C1)

| Thời điểm | Nội dung |
|---|---|
| 0:00–0:35 | Vocal Joystick UW 2005 đã "chết" → bản trình duyệt 2026; 20 giây hiệu chỉnh |
| 0:35–1:40 | Vẽ bí ngô bằng giọng, chuyển Draw/Move, xuất PNG |
| 1:40–2:30 | Bài Fitts 12 lượt, bits/s cạnh paper 2009, ghi chú trung thực |
| 2:30–3:00 | Không request mạng; Kiro spec, property test, gate |

Critique của giám khảo nhấn mạnh: **quay bằng mic laptop thật**, không quay bằng bộ giả lập phím.

## 7. Điều chưa biết

- ❓ Giọng chủ dự án qua mic laptop có đạt 85% không. Đây là rủi ro lớn nhất, và buổi ghi âm ngày 1 sẽ trả lời.
- ❓ Âm "er" có khó giữ đều với người không nói giọng Mỹ không. Cách giảm rủi ro: cho phép chọn bất kỳ âm nào (R1.2).
- ❓ Giám khảo có xem đây là công cụ trợ năng hay đồ chơi. Critique dự đoán Potential Impact ~5/10.

## Ý kiến chủ dự án

> _…_
