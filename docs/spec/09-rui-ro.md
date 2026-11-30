# 09 — Rủi ro và câu hỏi mở

| | |
|---|---|
| Trạng thái duyệt | ⏸ Chờ duyệt |
| Spec kỹ thuật | [requirements.md · Assumptions](../../.kiro/specs/vocal-joystick/requirements.md) · [tasks.md · Notes](../../.kiro/specs/vocal-joystick/tasks.md#notes) (cut order, mục chưa phủ) · [`STACK.md` §6](../clarification/architecture/STACK.md#6-risks-and-unresolved-evidence) · [review kiến trúc](../clarification/architecture/review.json) · [review1](../spec-debate/review1.json) |
| Ngày viết | 30/11/2026 · hạn nộp **05/12/2026 05:00** giờ Việt Nam |
| Quyết định liên quan | D-04, D-13, D-14, D-16, D-17, D-18, D-22 |

Nhãn bằng chứng theo [`00-README` §2](00-README.md#2-ký-hiệu). Khả năng / tác động: **C** cao · **TB** trung bình · **T** thấp — đây là đánh giá 💡 của người viết, không phải số đo.

## Một câu

**Rủi ro lớn nhất là H1: chưa có một lần đo nào trên mic thật, giọng bạn, laptop demo — và mọi phần còn lại đứng trên nó.**

## Bản đồ

```mermaid
graph TD
    H1[P1 · H1 mic thật chưa đo] --> P3[P3 · điểm Impact]
    H1 --> T1[T1 · latency]
    H1 --> S1[S1 · lịch]
    T2[T2 · tranh chấp main thread] --> T1
    Q1[Q1 · spec quá lớn] --> S1
    Q4[Q4 · quota Codex / credit Kiro] --> S1
    Q2[Q2 · sự cố agent] --> S1
```

## 1. Sổ rủi ro

### Sản phẩm

| # | Rủi ro | Bằng chứng | Khả năng | Tác động | Giảm thiểu | Ai | Khi nào phải hành động |
|---|---|---|---|---|---|---|---|
| P1 | Mic thật không đạt: dưới 85% khung đúng, nhiều khung bị bỏ, hoặc im lặng vẫn dịch chuyển | ❓ H1 chưa có số đo; lần chạy gần nhất lỗi `H1_ERROR … browser has been closed` (`docs/experiments/h1/h1.status`). 📄 spike: 93,6% trên 1.913 khung proxy, 8 người; babble 0 dB tụt còn 83,6% | TB | C — cả sản phẩm | Chạy lại H1 ngay; chọn 4 âm dễ tách; tinh chỉnh trên Tuning_Take; kiểm tra khả năng tách âm, hiệu chỉnh và gate trước khi nghĩ đến đổi mô hình | Chủ dự án + coordinator | H1 trượt → dừng build, xem lại âm/gate (`BAO-CAO.md` §6) |
| P2 | Mệt giọng khi phải giữ âm và nói to lâu | 📄 Harada CHI 2009: người dùng làm tốt với tốc độ cố định, kém khi điều khiển bằng độ to (`interaction-research` I1). ❓ chưa đo trên bạn | TB | TB | D-04 ✏️: tốc độ cố định mặc định; H3 so hai chế độ; tập demo 2 lần (H4) | Chủ dự án | H3 báo mệt, hoặc tập H4 không xong trong thời lượng video |
| P3 | Điểm Impact thấp | 📄 Seat E (judge) chấm Impact 4/10 ở vòng 1 debate (`BUILD-ROOM.md`) | TB | C cho kết quả thi | Demo thiệp Halloween (D-21); báo số trên giọng thật thay vì số tự đặt (D-09) | Chủ dự án | Kịch bản demo chưa chốt sau H1–H3 |
| P4 | Lần chạy đầu bị kẹt: cần chọn nút trước khi có Profile dùng được | 💡 `STACK.md` §6 (HYPOTHESIS) | TB | TB | Test lần chạy đầu cả nhánh thành công và nhánh tách âm kém | Coordinator | Trước khi viết task 11 |

### Kỹ thuật

| # | Rủi ro | Bằng chứng | Khả năng | Tác động | Giảm thiểu | Ai | Khi nào phải hành động |
|---|---|---|---|---|---|---|---|
| T1 | Latency p95 > 100 ms, hoặc bị báo thấp hơn thật | ✅ review kiến trúc (block): `RawFrame` thiếu thời điểm nhận → `processingMs` bỏ sót DSP. 📄 spike: khung xử lý chậm nhất 48,8 ms | TB | C | D-14; đo các thành phần latency tách riêng | Coordinator | Trước task 3 |
| T2 | Tranh chấp main thread làm rơi khung | ✅ spike: chạy bị tranh chấp còn 93,8 khung/s, điểm chính xác tụt còn 70,4% | TB | TB | Không làm việc UI trong hot path; đo với tải UI thật; `flock` bước trình duyệt; chỉ tách thread khi có trace chứng minh | Coordinator | p95 > 100 ms lặp lại trên máy chủ dự án |
| T3 | Trình duyệt/hosting: Safari/Firefox, ràng buộc mic bị bỏ qua, CSP + Blob worklet, Node 26 trên Vercel chưa thử | ❓ `STACK.md` §2, §6 (UNKNOWN) | TB | C nếu demo không lên | Chỉ cam kết Chromium desktop; smoke test build Vercel ngày đầu (task 1) | Chủ dự án (tài khoản Vercel) | Task 1 không build được trên Vercel |
| T4 | Giấy phép fixture Hillenbrand | ❓ chưa xác minh; task 2.2 đang commit `m01_cal.wav` | TB | TB (pháp lý, repo công khai) | Giữ proxy local; fixture parity tự sinh (xem [06 §3](06-kiem-thu.md#3-fixture)) | Coordinator | Trước task 2.2 |
| T5 | Probe debug lọt vào bản public | 💡 review kiến trúc (concern) | T | TB | Xác nhận chế độ build tắt probe | Coordinator | Task 11.3 |

### Quy trình

| # | Rủi ro | Bằng chứng | Khả năng | Tác động | Giảm thiểu | Ai | Khi nào phải hành động |
|---|---|---|---|---|---|---|---|
| Q1 | Spec quá lớn, agent đọc tốn và lệch | ✅ bản sửa 144 KB, lớn hơn bản nháp ~120 KB dù prompt đòi rút gọn; 45 property, 14 task | C | TB | G4 rút gọn; Human Review là nơi duyệt (D-00) | Coordinator | Khi G4 chạy |
| Q2 | Sự cố agent | ✅ `BUILD-ROOM.md`: worker giết server H1 không do nó khởi động; runner Kiro không cập nhật task Orca (thiếu `--run`); coordinator không thấy W1.3 xong suốt ~35 phút; seat A chạy chồng hai vòng; ~45 terminal để mở | C | TB | Luật: không kill tiến trình người khác; `--run` + log trong `run-kiro.sh`; watch hoàn thành ngay khi launch; chờ marker thoát, không chờ file | Coordinator | Mỗi sự cố mới → ghi vào AGENTS.md ở G4 |
| Q3 | Gate không khớp spec | ✅ `gate.sh` chạy test toàn repo, không kiểm test ghép cặp (xem [06 §4](06-kiem-thu.md#4-gate-theo-task-và-file-verdict)) | C | TB — READY có thể sai | Sửa gate trước sprint | Coordinator | Trước task 1 |
| Q4 | Hết quota | ✅ Codex đã dùng 69% quota tuần (I4, `BUILD-ROOM.md`). ❓ credit Kiro còn bao nhiêu chưa biết | TB | C nếu hết giữa sprint | Phân tầng model; Kiro dùng Haiku cho review; kiểm tra `/usage` Kiro trước sprint | Chủ dự án | Codex > 85%, hoặc credit Kiro không đủ cho số task còn lại |
| Q5 | Lỗi runner | ✅ `run-i3.sh` bỏ output `task-update` vào `/dev/null`, I4 bị chặn | TB | T | Runner fail rõ ràng, có log | Coordinator | Lặp lại lần nữa |

### Lịch

| # | Rủi ro | Bằng chứng | Khả năng | Tác động | Giảm thiểu | Ai | Khi nào phải hành động |
|---|---|---|---|---|---|---|---|
| S1 | Không kịp hạn 05/12 05:00 | 💡 P0 ~20 giờ (`ai-drawing-research/BAO-CAO.md`); spec chưa chốt (G4, H1–H3 đang chạy); hạn quyết định Phase C 30/11 12:00 | TB | C | Cắt theo D-16 🔒: **Fitts → thêm độ dày → đường tròn**; sau đó P1 sub-task (`tasks.md` Notes) | Chủ dự án | Hết ngày 3 chưa có lát dọc mic → con trỏ |
| S2 | Bản ghi ngày 1 trễ → không có verdict owner | ✅ R5.6/R5.7 chỉ PASS từ bản ghi `owner` | TB | C — không được ghi R5.6/R5.7 trong bài nộp | Phiên ghi ~15 phút ngay sau khi chốt âm | Chủ dự án | Hết ngày 1 sprint chưa ghi |

### Riêng tư

| # | Rủi ro | Bằng chứng | Khả năng | Tác động | Giảm thiểu | Ai | Khi nào phải hành động |
|---|---|---|---|---|---|---|---|
| V1 | Dữ liệu từ âm thanh rời khỏi máy | 💡 R12; CSP `connect-src 'none'` đề xuất; Playwright kiểm không có request sau khi tải (task 13.3) | T | C | 0 dependency runtime, không telemetry; test mạng toàn phiên | Coordinator | Bất kỳ request nào trong test 13.3 |
| V2 | Nhận dạng lời nói (Web Speech) gửi âm thanh lên server | ✅ MDN: chỉ `processLocally = true` mới buộc chạy cục bộ; Playwright không thấy lưu lượng nội bộ của trình duyệt | T (NL đã bị loại trước 05/12) | C | Không tích hợp NL trước hạn | Chủ dự án | Có đề xuất thêm lệnh nói |
| V3 | Bản ghi giọng bạn bị commit | 💡 `.gitignore` chưa có mục cho `tools/harness/fixtures/` | TB | TB | Thêm ignore trước khi ghi | Coordinator | Trước phiên ghi ngày 1 |

## 2. Câu hỏi mở cho chủ dự án

| # | Câu hỏi | Vì sao cần | Chặn việc gì |
|---|---|---|---|
| 1 | Chạy lại H1 khi nào? Lần trước dừng vì trình duyệt bị đóng | P1 là rủi ro lớn nhất; D-22 cần kết quả | Chốt spec (G4) |
| 2 | Laptop, mic, phòng và trình duyệt nào cho demo? | Ngưỡng tinh chỉnh chỉ đúng cho môi trường đó | Bản ghi ngày 1, T3 |
| 3 | Bạn còn bao nhiêu credit Kiro? (`/usage`) | Q4 chưa biết | Lập sprint (S3) |
| 4 | Chấp nhận fixture parity tự sinh thay vì commit file Hillenbrand? | T4 | Task 2.2 |
| 5 | Duyệt D-13, D-14, D-17 trước sprint? | T1, Q3 là block | Task 1, 3, 13 |
| 6 | Chỉ cam kết Chromium desktop? | T3 | Phạm vi test trình duyệt |
| 7 | Mốc nào thì kích hoạt cắt Fitts (D-16)? Đề xuất: hết ngày 3 chưa có lát dọc | S1 | Kế hoạch `07` |
| 8 | Nếu Vercel không build được với Node 26: đổi Node hay upload bản build sẵn? | T3 | Demo công khai |

## Ý kiến chủ dự án

> _(ghi phản biện / sửa đổi ở đây)_
