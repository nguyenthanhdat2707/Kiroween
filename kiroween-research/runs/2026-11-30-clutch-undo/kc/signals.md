# kc · signals (mốc ~12 phút) · 2026-11-30

**Vị trí `kc-P`:** Mã nguồn mở đọc được tới giờ coi "clutch" là một công tắc **Start/Stop hiển thị trạng thái**, không có chế độ "khoá con trỏ rồi quay lại nhìn". Cái đáng tái dùng là ba chi tiết: (1) cử chỉ giữ-để-bật/tắt có thanh tiến trình và âm thanh, (2) **khi tiếp tục phải đặt lại mốc** (Tracky Mouse đặt lại vị trí, Gameface bỏ qua N khung đầu), (3) trạng thái tạm dừng luôn nhìn thấy. Phần Undo (Excalidraw, tldraw) chưa mở nguồn nên chưa có vị trí.

## Đã xác minh (mở nguồn 2026-11-30)

| # | Dự án · giấy phép | Phát hiện | Nguồn (tên tệp, khoá/hàm; công cụ đọc không trả số dòng) | Nhãn |
|---|---|---|---|---|
| 1 | Tracky Mouse · MIT | Tạm dừng là một biến `paused`. Nút Start/Stop và phím `F9` cùng gọi `handleShortcut("toggle-tracking")`. Mặc định **bắt đầu ở trạng thái dừng**: `startEnabled` default `false`. | `core/src/settings.js` (`startEnabled`), `core/src/tracky-mouse.js` (`handleShortcut`, `handleKeydown`, `updateStartStopButton`) | ĐÃ XÁC MINH |
| 2 | Tracky Mouse · MIT | Cử chỉ nhắm cả hai mắt để bật/tắt: `closeEyesToToggle` default `false`, mô tả "holding both your eyes shut for a few seconds". `sleepGestureEyesClosedDuration = 2000` ms. Tiến trình `sleepGestureProgress` tăng `deltaTime/2000` khi hai mắt nhắm, **giảm cùng tốc độ** khi mở mắt (không reset đột ngột). | `core/src/gestures.js` (`detectGestures`), `core/src/tracky-mouse.js` (`sleepGestureEyesClosedDuration`) | ĐÃ XÁC MINH |
| 3 | Tracky Mouse · MIT | Phản hồi cho cử chỉ trên: lớp `SleepSweep` trong `audio.js` phát sóng sin qua lọc thông thấp 800 Hz, **cao độ/độ lớn theo tiến trình**, bắt đầu từ `effectStartFraction = 0.5`. Chính mã còn ghi nhận trong comment cũ: "no visual or auditory feedback" từng là điểm yếu (đã được thêm). | `core/src/audio.js` (`SleepSweep.update`), `core/src/settings.js` (comment nhãn `closeEyesToToggle`) | ĐÃ XÁC MINH |
| 4 | Tracky Mouse · MIT | **Tiếp tục = đặt lại mốc.** `updatePaused()` luôn đặt `mouseNeedsInitPos = true`; ở khung kế, con trỏ bị đặt về **giữa màn hình** (`mouseX = screenOffsetX + screenWidth/2`), kèm TODO "option to get preexisting mouse position". | `core/src/tracky-mouse.js` (`updatePaused`, khối `if (mouseNeedsInitPos)`) | ĐÃ XÁC MINH |
| 5 | Tracky Mouse · MIT | Lọc nháy mắt vô ý: `blinkRejectDuration = 100` ms. Ngưỡng có trễ (hysteresis) cho mở miệng: `thresholdHigh 0.25 / thresholdLow 0.15`, nháy mắt `0.2 / 0.16`. Giữ nút chuột đến khi miệng khép: `mouseButtonUntilMouthCloses`. | `core/src/gestures.js` (`detectBlinks`, `detectMouthOpen`) | ĐÃ XÁC MINH |
| 6 | Project Gameface (Windows) · Apache-2.0 | Bật/tắt: `MouseController.toggle_active()` gọi `set_active(not is_active)`. Khi bật lại `set_active(True)` đặt `delay_count = 0`, vòng lặp bỏ qua `N_BUFFER = 100` lần lặp đầu **nhưng vẫn cập nhật `prev_x/prev_y`**, nên không có bước nhảy khi tiếp tục. `auto_play` default `false` (bắt đầu ở trạng thái dừng). | `Windows/src/controllers/mouse_controller.py` (`set_active`, `toggle_active`, `main_loop`, `N_BUFFER`), `Windows/configs/default/cursor.json` (`auto_play`) | ĐÃ XÁC MINH |

## Còn phải làm (trước mốc 20 phút)
Gameface: cử chỉ nào gọi `toggle_active` (tệp binding/gesture), "reset cursor"; Talon (head tracking pause/resume, zoom/`control mouse`); eViacam (enable/disable, vùng làm việc); Excalidraw `History`; tldraw `markId`/history; Camera Mouse nếu mở được.
