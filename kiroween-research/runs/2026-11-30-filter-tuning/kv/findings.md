# kv — Verifier findings (2026-11-30)

## 1. Tóm tắt
1. Chưa có findings/signals nào của kh, ka, cl trong RUN khi kiểm tra, nên không có claim nào của họ để xác minh.
2. Log H4 có **89** candidate, không phải 86 như owner nói.
3. Cả 89 candidate bị loại vì `not-calibrated-sound`. Log không chứa bằng chứng về tiếng ồn phòng. Kết luận đó là suy luận.
4. Đa số burst ngắn: khoảng 54/89 dưới 400 ms, chỉ 16/89 từ 1 s trở lên. Mô tả "đa số 1–5 s" là sai.
5. Các hằng số gate, yaw và chiều rộng canvas khớp với mã nguồn.

## 2. Bảng xác minh

| # | Claim | Nguồn đã mở | Kết quả | Tác động nếu sai |
|---|---|---|---|---|
| 1 | Log có 86 candidate | `docs/experiments/h4/h4-log-2026-11-30T05-02-00-289Z.json`, mảng `candidates` | **Sai**: 89 (id 1–89) | Thấp, nhưng số liệu báo cáo phải đúng |
| 2 | Cả candidate bị loại vì chưa hiệu chỉnh | Cùng file, trường `reason` | **Đúng** 89/89 là `not-calibrated-sound`. `calibration: null` | Cao: nguyên nhân thật là thiếu hiệu chỉnh, không phải lọc ồn |
| 3 | Đa số là burst 1–5 s, nguyên nhân là tiếng phòng | Cùng file, trường `durMs` | **Sai**: 54/89 ≤400 ms, 16/89 ≥1000 ms. Mục "tiếng phòng" là suy luận, log không có dữ liệu âm thanh nền | Cao: thiết kế lọc theo độ dài sai hướng |
| 4 | Pre-silence khoảng 10 ms | Cùng file, `preSilenceMs` | **Partly**: ids 1 và 4 có 10 ms; nhiều candidate có 70–400 ms, một số ≥1 s (ví dụ id 74: 44452 ms) | Trung bình: pre-silence 300 ms có thể không đủ để lọc |
| 5 | Gate mặc định −45 dBFS | `docs/experiments/h4/app.js`, `IMPL.GATE_DEFAULT_OPEN_DB` = -45 | **Đúng** | Cao: gate mở với nền ồn cao |
| 6 | Mic tắt noiseSuppression/echoCancellation/AGC | Log, `perf.micSettings` | **Đúng**: cả ba `false`; `sampleRate` 48000 | Cao: không có lọc phần cứng |
| 7 | Yaw ±15° toàn chiều rộng, canvas 760 px | `app.js`, `C.YAW_RANGE_DEG` = 15, `IMPL.STAGE_W` = 760 | **Đúng**. 760/30 ≈ 25,3 px/độ | Cao: đây là nguồn nhạy đầu |
| 8 | `PRE_SILENCE_MS` = 300, `BURST_MIN_MS` = 120, `BURST_MAX_MS` = 400 | `app.js`, `C` | **Đúng** | Cao: ngưỡng lọc mặc định |
| 9 | Ngưỡng hiệu chỉnh, `CAL_SAMPLES_PER_SOUND` = 5, `CAL_SOUND_MS` = 250 | `app.js`, `C` | **Đúng** | Trung bình |
| 10 | Kết quả `kh`, `ka`, `cl` (paper, licence, kích thước) | Không có file `RUN/kh|ka|cl/signals.md` hay `findings.md` | **Unverifiable**: chưa có nguồn để mở | Không đánh giá được |

## 3. Khuyến nghị cho bench H4 (từ phần tôi kiểm chứng)
- Không dựa vào "lọc tiếng phòng theo độ dài" như nguyên nhân chính. Log không chứng minh điều đó.
- Trước khi đếm candidate, bắt buộc chạy hiệu chỉnh (`calibration`) để có lý do loại thật. Khi chưa hiệu chỉnh, mọi candidate đều bị loại vì cùng một lý do.
- Thử: `GATE_DEFAULT_OPEN_DB` cao hơn, hoặc gate theo nền đo được (`GATE_OPEN_DB_ABOVE_FLOOR` = 12 đã có trong `IMPL`).
- Yaw: giảm độ nhạy bằng cách tăng `YAW_RANGE_DEG` (ví dụ 25–30°) hoặc thêm vùng chết. Đây là đề xuất để thử, chưa đo.
- Kiểm tra nhanh (≤10 phút với owner): chạy lại có hiệu chỉnh, đếm `reason` theo loại, và so `durMs` với `BURST_MIN_MS` = 120.

## 4. Phụ lục bằng chứng và lỗi
- Lệnh đọc: `read_file` trên `docs/experiments/h4/app.js` (dòng đầu, phần `C`/`IMPL`) và log JSON.
- Đếm `durMs` ≤400 và ≥1000 là đếm tay từ mảng `candidates`. Có thể sai ±2 mục. Nên đếm bằng script trước khi báo cáo số chính xác.
- Lỗi: hai file steering `common-rules.md` và `kv.md` không tồn tại tại đường dẫn RUN; tôi dùng nội dung steering đã có trong chỉ dẫn hệ thống.
- Lỗi: các file `RUN/kh|ka|cl/signals.md` không tồn tại khi kiểm tra, nên không đối chiếu được mục 10.
- Không chạy mã, không cài đặt, không ghi ngoài `RUN/kv/`.
