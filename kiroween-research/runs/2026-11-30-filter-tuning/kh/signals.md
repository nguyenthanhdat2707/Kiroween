# kh · signals (sớm, 2026-11-30)

Nhãn: ĐÃ XÁC MINH = đã mở nguồn gốc hôm nay (2026-11-30).

| # | Tín hiệu | Nhãn | Nguồn |
|---|---|---|---|
| 1 | Tracky Mouse mặc định **không** dùng góc tuyệt đối: `headTrackingTiltInfluence` default 0 (thanh 0–100%), nghĩa là chế độ mặc định là point tracking 2D tương đối. Góc 3D chỉ trộn vào khi kéo thanh. | ĐÃ XÁC MINH | `core/src/settings.js`, khoá `headTrackingTiltInfluence` (default: 0) |
| 2 | Khi dùng góc tuyệt đối 100%, dải mặc định là **yaw 60°** toàn màn hình, **pitch 25°**, lệch pitch +2,5°. Bench H4 đang dùng 30° (yaw) và 20° (pitch): gain gấp ~2 lần mặc định Tracky Mouse. | ĐÃ XÁC MINH | `settings.js`: `headTiltYawRange` default 60, `headTiltPitchRange` default 25, `headTiltPitchOffset` default 2.5; `app.js`: `C.YAW_RANGE_DEG=15`, `PITCH_UP_DEG=8`, `PITCH_DOWN_DEG=12` |
| 3 | Đường cong gia tốc Tracky Mouse: `delta/1 * |delta*5|^headTrackingAcceleration`, default 0,5 (thanh 0–1,8). Nhân độ nhạy: X 0,025, Y 0,05. | ĐÃ XÁC MINH | `core/src/tracky-mouse.js` (hàm `accelerate`), `settings.js` |
| 4 | Vùng chết kiểu eViacam "Motion Threshold": hạ về 0 nếu |delta px| < `headTrackingMinDistance` (0–10 px, default 0), áp **sau** gia tốc, theo từng trục. Tác giả ghi: gây "jump" tăng theo giá trị. | ĐÃ XÁC MINH | `tracky-mouse.js`, comment dẫn tới `eviacam/wxutil/mousecontrol.cpp#L310-L312` |
| 5 | Tracky Mouse chặn kéo nhầm khi bấm: bỏ qua chuyển động `delayBeforeDragging` ms sau mouse down. Tương đương "khoá con trỏ quanh lệnh" của H4. | ĐÃ XÁC MINH | `tracky-mouse.js` (`preventDragging`) |
| 6 | Hướng khuyến nghị sơ bộ: giữ tuyệt đối (đúng design), nhưng đổi sang **gain thấp + đường cong phi tuyến (độ nhạy theo vận tốc)** thay vì tuyến tính 25 px/° . Cần kiểm thêm Gameface/eViacam. | SUY LUẬN | — |

Chưa làm: Gameface, eViacam source, Camera Mouse, Apple/Windows docs, issues Tracky Mouse.
