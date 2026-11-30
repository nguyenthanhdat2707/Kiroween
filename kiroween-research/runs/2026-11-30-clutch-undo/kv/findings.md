# KV — Kiểm chứng nguồn (clutch/khoá, âm thanh, undo)

Ngày kiểm: 2026-11-30. Phạm vi: kiểm các khẳng định quyết định nhất trong tín hiệu và số liệu có sẵn.

## Tóm tắt 5 dòng
1. Chỉ có `cc/signals.md` tồn tại lúc kiểm. `kc`, `cd`, `ga` chưa có `signals.md`, `findings.md` nên không kiểm được claim của họ.
2. Vị trí toạ độ cốt lõi của CC đúng: `mapX` là ánh xạ tuyệt đối tuyến tính ở `docs/experiments/h4/app.js:202`, nên chưa có clutch trong mã.
3. Số liệu log H4 khớp: sàn −43.28 dBFS, ngưỡng mở −35.28 dBFS, `TURN_LOCK_DEG` = 28, burst tối đa 400 ms; nhiều candidate dài 1.0–1.5 s.
4. Lỗi ở chỗ "0/5 lần hai lần" chưa xác minh được: chỉ đọc một log, và log cho thấy `calFramesPerClass` = [0,0,0], không phải kết quả 0/5.
5. Tham số 1€ filter trong mã (`ONE_EURO_BETA` 0.05) cao hơn điểm khởi đầu của bài báo khoảng 50–500 lần. Đơn vị có thể khác, cần kiểm trước khi tin mức làm mượt.

## Bảng kiểm chứng

| # | Claim | Nguồn | Nhãn | Tác động |
|---|---|---|---|---|
| 1 | Ánh xạ đầu → con trỏ là tuyệt đối tuyến tính, không có clutch | `docs/experiments/h4/app.js:202` (`const mapX = yaw => clamp((yaw / (2*C.YAW_RANGE_DEG) + 0.5) * STAGE.W, 0, STAGE.W)`) | ĐÃ XÁC MINH | Cao. Đúng là cần cơ chế khoá/neo lại; CC-P hợp lý. |
| 2 | Có `setCenter` và `recenter` để neo lại | cc/signals.md dẫn; đoạn file tôi đọc (dòng ~181–240) không chứa hai hàm này | CHƯA RÕ | Trung bình. Nếu có, neo lại rẻ như CC nói. Cần mở đúng chỗ khai báo. |
| 3 | `TURN_LOCK_DEG` = 28, `TURN_REST_HOLD_MS` = 1000 | `docs/experiments/h4/h4-log-...-06-13-32-816Z.json`, khối `constants.fusion` | ĐÃ XÁC MINH | Cao với thiết kế khoá. Quay đầu quá 28° hiện kích hoạt Nghỉ; CC đề xuất khoá không kích hoạt Nghỉ. |
| 4 | Sàn ồn −43.28 dBFS; ngưỡng mở −35.28; đóng −38.28 | log, `calibration.floorDb/gateOpenDb/gateCloseDb` | ĐÃ XÁC MINH | Cao. Xác nhận nền ồn cao. Khoảng cách 8 dB khớp `ENERGY_OPEN_DB` = 8. |
| 5 | Burst vượt 400 ms (`BURST_MAX_MS`) | log `candidates`: durMs 1510, 1453, 1288, 1540, 1513 ... | ĐÃ XÁC MINH | Cao. Một số candidate có cờ `stuck: true`, tức đúng lỗi mà coordinator mô tả. |
| 6 | Hiệu chỉnh âm thanh thất bại "0/5", "hai lần" | log: `calibration.calFramesPerClass` = [0,0,0], `soundReady` = false, `burstsMouth` = []. Chỉ đọc một log. | CHƯA RÕ | Trung bình. Trạng thái "chưa đủ mẫu" đã xác minh. Con số "0/5" và "hai lần" chưa xác minh. |
| 7 | Phổ phẳng (SFM) trung vị 0.6–0.8, vượt veto 0.5 | log candidates `sfmMedian`: phần lớn 0.65–0.83; có vài mẫu 0.455, 0.511, 0.599. `SFM_VETO` = 0.5 đã xác minh. | ĐÃ XÁC MINH (một phần) | Trung bình. Lý do bị loại ghi là `not-calibrated-sound`, nên SFM chưa chắc là nguyên nhân chính. Cần test riêng sau khi có hiệu chỉnh. |
| 8 | Tham số 1€: bài báo khuyến nghị bắt đầu fcmin = 1 Hz, beta = 0, rồi chỉnh beta theo bậc 0.001 hoặc 0.0001 | https://gery.casiez.net/1euro/ (mục "Tuning the filter"), tải ngày 2026-11-30 | ĐÃ XÁC MINH | Cao với tinh chỉnh. `ONE_EURO_BETA` = 0.05 nằm ngoài dải gợi ý khi đơn vị là pixel. Đơn vị đầu vào của mã cần đối chiếu. GIẢ THUYẾT: cần tinh chỉnh lại. |
| 9 | Gameface: đầu điều khiển con trỏ | https://github.com/google/project-gameface (README đã tải) | ĐÃ XÁC MINH | Thấp với thiết kế này. Chứng minh nền tảng có tồn tại. |
| 10 | Gameface dùng giấy phép Apache-2.0 | https://github.com/google/project-gameface/blob/main/LICENSE | CHƯA RÕ | Trung bình nếu sẽ tái dùng mã. Lần tải trả HTTP 503, chưa thử lại. |
| 11 | Gameface và Tracky Mouse mặc định chuyển động tương đối | cc không nêu; kh findings (chưa đọc được, thư mục không phải file) | CHƯA RÕ | Cao với lựa chọn tuyệt đối/tương đối. README Gameface không nói điều này. |
| 12 | Tracky Mouse giấy phép MIT | Đoán URL `mauricebranagan/trackymouse` trả 404. Không suy ra được repo đúng. | CHƯA RÕ | Trung bình. Không ghi nguồn cho đến khi tìm đúng URL. |
| 13 | Casiez & Roussel về "clutch" | cc nêu; chưa mở nguồn | CHƯA RÕ | Thấp đến trung bình. Cần đúng tiêu đề bài báo trước khi trích. |

## Khuyến nghị cho các nhánh còn lại
- Trước khi dùng giấy phép, mở lại LICENSE của Gameface và tìm đúng repo Tracky Mouse.
- Với claim tương đối/tuyệt đối, cần đọc mã mặc định của Gameface hoặc Tracky Mouse thay vì suy từ kh.
- Với `ONE_EURO_BETA`, cần kiểm đơn vị đầu vào (pixel, độ, hay chuẩn hoá) trước khi đổi giá trị.

## Ghi chú về tệp
- `kiroween-research/runs/2026-11-30-clutch-undo/kv/.probe` do tôi tạo nhầm khi kiểm tra quyền ghi. Công cụ hiện không xoá được tệp. Tệp là một dòng `probe`; có thể xoá tay.

## Lỗ hổng bằng chứng
- Không có `signals.md` hay `findings.md` của kc, cd, ga, nên không kiểm được claim của họ.
- Không đọc được toàn bộ log H4 (bị cắt ở giới hạn ký tự), nên số lần "cổng đóng cưỡng bức 37 lần" và "mở 54%" chưa kiểm.
- Không đọc được `setCenter`/`recenter`.
