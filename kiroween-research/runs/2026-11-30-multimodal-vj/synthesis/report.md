# Vocal Joystick đa kênh — chốt thiết kế (30/11/2026)
Nguồn chính: `r2/final-design.md` (Codex trọng tài), tranh luận `c1/c2/c3 round2.md`, R1 `{c1,c2,c3,g1,k1,k2,k3}/findings.md`, log `coordinator/execution-log.md`.

- Đầu trỏ vị trí tuyệt đối (gain cao, dải nhỏ ±15° ngang); "ah" ngắn có tiếng + camera thấy hàm mở = "làm ở đây" (đặt điểm/xác nhận), vị trí chốt tại onset − 100 ms; "ee" = menu (công cụ/màu/cỡ); "oo" = huỷ/hoàn tác; quay đầu ra ngoài 1 s = nghỉ.
- Chế độ Nghỉ giọng: mở–khép miệng không tiếng thay cho "ah"; hai chế độ loại trừ nhau; HUD giọng.
- Bỏ khỏi v1: ngân để lái, Classic, pop/tặc lưỡi, dwell, rate control, Freehand, Fitts, 4 khẩu hình.
- Owner test T1–T6 (30 phút + chấm họng sau 60 phút) quyết mặc định có tiếng hay câm.
- Rủi ro: 0 dòng code; camera tranh luồng với âm; MediaPipe telemetry (#6407, coordinator đã kiểm); âm ngắn chưa đo; hàm/pitch làm lệch click.
- Điểm dự báo 15/25 (SUY LUẬN).
