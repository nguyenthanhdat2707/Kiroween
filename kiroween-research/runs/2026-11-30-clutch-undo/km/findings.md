# km — Cải thiện nhận diện mở miệng mà không train model lớn

Ngày 2026-11-30. Phạm vi: trình duyệt, MediaPipe Face Landmarker đang chạy trong `docs/experiments/h4/app.js`. Không có số đo trên máy chủ dự án; mọi mức tăng dưới đây là **dự kiến** cho tới khi bài test 5 phút chạy.

## Tóm tắt (5 dòng)
1. Tracky Mouse (MIT) không dùng blendshape cho "mở miệng": nó dùng **tỉ lệ hình học khe môi trong / độ rộng khoé miệng**, ngưỡng hysteresis 0,25 mở / 0,15 giữ. Issue #97 (ngưỡng sai khi cúi đầu) là lỗi của **bộ dò hình học 2D này**, không phải bằng chứng cho việc `jawOpen` bị nén khi cúi. Đề bài gán nhầm, xem mục Sai lệch.
2. Đề xuất: giữ `jawOpen`, thêm 3 đặc trưng hình học (khe môi 3D / IOD, độ rộng khoé / IOD, MAR) từ landmark 13, 14, 78, 308 và hai cặp phụ; gộp với ~8 blendshape miệng thành vector ~11 chiều.
3. Huấn luyện **bộ phân loại tâm-gần-nhất cá nhân** ngay trong lúc hiệu chỉnh (~30 s, 6 lớp gồm 4 lớp phủ định: nghỉ, nói, cười, cúi đầu), kèm ngưỡng từ chối riêng cho mỗi lớp theo công thức Tokk (p95 × 1,5). Huấn luyện < 5 ms, suy luận < 0,05 ms/khung, khoảng 120 dòng JS, không thêm thư viện.
4. Lớp thời gian: hysteresis theo điểm tin cậy, thời gian mở tối thiểu, tốc độ mở, đếm lần đóng-mở (nói), từ chối khi đầu quay nhanh hoặc mặt nhỏ/tối. Ngáp bị loại bởi giới hạn thời gian mở đã có (`REST_OPEN_MAX_MS` 600 ms).
5. Bằng chứng mức tăng còn yếu: ngưỡng cá nhân hoá +2–3% (bài MAR/EAR, ĐÃ XÁC MINH tóm tắt); AdaptaFace 59,7% → 90,5% dùng cơ chế khác nên chỉ là bằng chứng gián tiếp. Cần bài test dưới đây để biết con số thật.

## Bảng chính

| # | Kỹ thuật | Bằng chứng | Mức tăng dự kiến | Chi phí | Rủi ro |
|---|---|---|---|---|---|
| T1 | Khe môi hình học: khoảng cách 3D trung bình 3 cặp (81–178, 13–14, 311–402) chia IOD 3D (33–263); độ rộng 78–308 / IOD; MAR = khe/độ rộng | Chỉ số nằm trong vòng môi trong của `FACEMESH_LIPS` (ĐÃ XÁC MINH). Tracky Mouse `detectMouthOpen` dùng cùng ý tưởng với hysteresis 0,25/0,15 (ĐÃ XÁC MINH). Ghép cặp 81–178 và 311–402 theo quy ước cộng đồng (SUY LUẬN). | Độc lập với bộ blendshape; giảm phụ thuộc vào lỗi MAD của `jawOpen` (SUY LUẬN) | 0,05 ms; ~30 dòng | z của landmark có thể nhiễu; 2D lại mất tỉ lệ khi cúi (issue #97). Phải đo ở bước "cúi đầu". |
| T2 | Bù pitch/yaw: dùng khoảng cách 3D thay vì 2D; chuẩn hoá bằng IOD/cos(yaw) khi dùng 2D | Issue #97 nêu 3 hướng: ngưỡng theo pitch, tọa độ 3D, camera thấp (ĐÃ XÁC MINH). Độ co hình học khi cúi 30° chỉ là cos 30° ≈ 0,87 (toán, SUY LUẬN), nên nếu sai nhiều hơn thế thì do lỗi landmark, không phải phép chiếu. | Giữ recall khi cúi ≥ 80% (GIẢ THUYẾT) | 0,02 ms; ~10 dòng | Nếu z kém thì T2 không giúp; khi đó dùng lớp "cúi đầu" ở T3 làm bù dữ liệu. |
| T3 | Phân loại tâm-gần-nhất cá nhân, 6 lớp (`rest`, `ah`, `ee`, `oo`, `talk`, `smile`) + cúi đầu như biến thể mẫu của các lớp | Tokk (MIT): lớp `background` bị loại khỏi thống kê chuẩn hoá, ngưỡng riêng mỗi nhãn = p95 khoảng cách láng giềng cùng nhãn × 1,5, k=3, tối thiểu 5 mẫu/nhãn, khuyến nghị 10 (ĐÃ XÁC MINH `core/classify/knn.ts`, `core/constants.ts`). AdaptaFace: cá nhân hoá phía đầu vào 59,7% → 90,5% hoàn thành tác vụ, n=16 (ĐÃ XÁC MINH tóm tắt; cơ chế khác). | Giảm kích hoạt nhầm khi nói/cười; mức cụ thể CHƯA ĐO | Huấn luyện < 5 ms với ~600 mẫu × 11 chiều (SUY LUẬN, tính nhẩm); ~50 dòng | Mẫu ít, người dùng làm sai tư thế lúc ghi. Cần kiểm tra tách lớp ngay sau hiệu chỉnh. |
| T4 | Thời gian: trung vị 3 khung, hysteresis điểm s (mở ≥ 0,2 trong 2 khung, đóng ≤ 0), tối thiểu 100 ms, tốc độ mở, đếm đóng-mở, loại khi đầu quay > 90°/s | Bài MAR/EAR dùng bộ đệm 15 khung để loại mở miệng thoáng qua (ĐÃ XÁC MINH); 15 khung ≈ 500 ms ở 30 fps, quá chậm cho lệnh, nên chọn 3 (GIẢ THUYẾT). Tracky Mouse: hysteresis 0,25/0,15 (ĐÃ XÁC MINH). | Loại ngáp, nói, nhấp nháy | 0,01 ms; ~40 dòng | Hằng số là giả thuyết, cần chỉnh theo log. |
| T5 | Cổng chất lượng: IOD ≥ 60 px, \|yaw\|,\|pitch\| ≤ 35°, độ sáng trung bình 32×24 trong [50, 230], nhiễu khe lúc nghỉ ≤ 0,01 IOD | Ý tưởng IOD tối thiểu đã có (`MIN_IOD_PX` 36). Các ngưỡng còn lại là GIẢ THUYẾT. | Tránh quyết định sai khi dữ liệu xấu | ~1 ms (lấy mẫu canvas nhỏ); ~25 dòng | Báo "tối" nhầm gây phiền. |
| T6 | Hợp nhất với tiếng: `ah` = có đoạn có cao độ (voiced) ≥ 120 ms ∧ điểm mở miệng s ≥ 0,2; `ee`/`oo` không cần hàm mở | Thiết kế hiện tại đã kiểm tra miệng trong cửa sổ ±200 ms (`mouthCheck` trong `app.js`). Đề xuất đổi vai trò từ cổng cứng sang bằng chứng cộng (SUY LUẬN). | Cứu `ah` khi MFCC không chắc trong ngày mưa | ~10 dòng | Che khẩu trang/râu làm miệng không đo được. |
| T7 | Học toàn bộ 52 blendshape bằng hồi quy logistic | Bài FER 2611.10097: blendshape mang tín hiệu phân biệt chính, landmark bổ sung (ĐÃ XÁC MINH tóm tắt; bài toán là cảm xúc, không phải mở miệng). | Không rõ | ~2–5 ms huấn luyện; ~40 dòng | Quá nhiều chiều so với ~600 mẫu. **Không chọn cho v1.** |

## Khuyến nghị cụ thể: pipeline

### Đặc trưng (mỗi khung, dữ liệu đã có từ `detectForVideo`)
- Đổi toạ độ chuẩn hoá sang px: `X = lm.x*vw, Y = lm.y*vh, Z = lm.z*vw`. Việc z cùng thang x là SUY LUẬN, chưa mở được tài liệu để xác minh.
- `iod = dist3(33, 263)`; `gap = mean(dist3(81,178), dist3(13,14), dist3(311,402))`; `wid = dist3(78, 308)`.
- `f1 = gap/iod`, `f2 = wid/iod`, `f3 = gap/wid` (MAR như Tracky Mouse).
- Blendshape (8 giá trị, lấy theo `categoryName`, trung bình trái/phải): `jawOpen`, `mouthClose`, `mouthFunnel`, `mouthPucker`, `mouthSmile`, `mouthStretch`, `mouthLowerDown`, `mouthPress`. Nếu tên nào thiếu thì dùng 0 và ghi log. (Tên theo bộ 52 kiểu ARKit; xác nhận lúc chạy.)
- Vector `x` có 11 chiều.

### Hiệu chỉnh ~30 s (nhãn hiển thị trên màn hình, đếm ngược, không đổi thứ tự)
1. `rest`: miệng khép, nhìn màn hình, 3 s.
2. `ah`: mở thoải mái 5 lần, giữ 0,8 s mỗi lần.
3. `ee` và `oo`: mỗi âm 3 lần (chỉ để hàm nhỏ không bị gọi là mở).
4. `talk`: đọc một câu 6 s.
5. `smile`: 3 s.
6. Lặp `rest` và `ah` với đầu cúi khoảng 20° (nhìn xuống đáy màn hình), mỗi nhãn 3 s. Các khung này gộp vào nhãn gốc, không tạo lớp mới.
- Bỏ 1 s đầu và 0,2 s cuối mỗi đoạn (chuyển tiếp). Tối thiểu 50 khung/lớp, đúng `CAL_MIN_FRAMES_PER_CLASS` hiện có.
- **Không** ghi lớp "ngáp": khó làm theo lệnh. Ngáp xử lý bằng thời gian (T4).

### Huấn luyện (< 5 ms)
- Chuẩn hoá: `mean` và `std` toàn bộ mẫu; sàn `std = max(0,05 × range, 0,01)` (cùng hằng số Tokk `STD_FLOOR_RANGE_FRACTION`, `STD_FLOOR_ABSOLUTE`).
- Tâm lớp `μ_c` trong không gian z. Khoảng cách Euclid.
- Ngưỡng từ chối: `τ_c = 1,5 × p95` của khoảng cách từ mỗi khung huấn luyện tới `μ_c` (Tokk dùng p95 và hệ số 1,5 trên khoảng cách láng giềng cùng nhãn; ở đây là tâm lớp, nên là điều chỉnh của chúng ta).
- Kiểm tra sau huấn luyện (leave-one-segment-out đơn giản: tách 20% khung cuối của mỗi lớp): nếu lớp `ah` nhầm sang `talk` hoặc `smile` > 10% thì báo "mở rộng hơn một chút" và ghi lại.

### Suy luận mỗi khung
```
z = (x - mean)/std
dc = ||z - μ_c|| cho từng lớp c
dOpen = d_ah;  dNeg = min(d_rest, d_ee, d_oo, d_talk, d_smile)
s = (dNeg - dOpen) / (dNeg + dOpen)          // -1..+1
valid = dOpen <= τ_ah                         // ngoài vùng mẫu thì không phải mở miệng
s = median3(s)
```

### Máy trạng thái (hằng số mặc định, tất cả là GIẢ THUYẾT cần chỉnh theo log)
| Hằng số | Giá trị | Ghi chú |
|---|---|---|
| `MOUTH_OPEN_S_ON` | 0,20, 2 khung liên tiếp | vào trạng thái mở |
| `MOUTH_OPEN_S_OFF` | 0,00 | hysteresis |
| `MOUTH_OPEN_MIN_MS` | 100 | ngắn hơn là nhiễu |
| `MOUTH_OPEN_MAX_MS` | 600 (Voice-Rest) | giữ giá trị `REST_OPEN_MAX_MS`; dài hơn là ngáp hoặc nói |
| `MOUTH_RISE_MAX_MS` | 250 | thời gian từ s = 0 đến s ≥ 0,5; chậm hơn là ngáp |
| `TALK_TOGGLES` | ≥ 3 lần đóng-mở trong 1,5 s | đặt cờ `talking`, chặn lệnh hàm im lặng 1 s |
| `HEAD_SPEED_MAX_DPS` | 90 °/s trong 100 ms | không bắt đầu mở mới khi đầu quay nhanh |
| `MOUTH_MIN_IOD_PX` | 60 | thay cho 36 chỉ riêng mục mở miệng |
| `YAW_PITCH_MAX_DEG` | 35 | ngoài đó hiển thị "miệng không đo được", không đoán |
| `LUMA_RANGE` | 50 đến 230 | nhắc bật đèn/giảm sáng cửa sổ |
| `GAP_NOISE_MAX` | 0,01 IOD | đo lúc `rest`; vượt thì cảnh báo râu/ánh sáng |
- Giữ luật hiện có `jawPeak − baseline ≥ 0,25 × amp` làm điều kiện AND ở bước đầu, để không làm kém hơn hiện trạng. Sau khi test, nếu bộ mới đạt thì mới bỏ.

### Hiển thị và nhắc người dùng
- Một thanh nhỏ cạnh con trỏ: giá trị `s`, màu theo trạng thái (đóng / mở / không đo được) kèm chữ, không chỉ màu.
- Thông điệp nhắc: "Tối quá, bật đèn" (luma < 50), "Mặt quá nhỏ, ngồi gần hơn" (IOD < 60 px), "Quay đầu quá nhiều, miệng không đo được" (|yaw| hoặc |pitch| > 35°), "Hàm hơi nhiễu: kiểm tra ánh sáng/râu" (nhiễu khe lúc nghỉ).

## Bài test chủ dự án ≤ 5 phút (có tiêu chí số)
Chạy hai lần liền: bộ cũ (`jawOpen` + 25%/50%) rồi bộ mới, cùng đèn, cùng ghế. Ghi log sự kiện `mouth-open` có thời điểm.

| Bước | Thao tác | Đạt khi |
|---|---|---|
| A (60 s) | Ứng dụng phát tiếng "tích" cứ 3 s, 20 lần; mở miệng "ah" rồi khép | ≥ 19/20 sự kiện trong 1 s sau tiếng "tích" (recall ≥ 95%); trễ từ khi `jawOpen` bắt đầu tăng tới sự kiện ≤ 150 ms ở trung vị |
| B (30 s) | Đọc to một đoạn văn, không dùng chủ ý "ah" | ≤ 1 sự kiện mở sai trong 30 s, và ít hơn bộ cũ ≥ 50% |
| C (40 s) | Cười rộng 10 lần; ngáp 3 lần (hoặc há miệng chậm > 1 s) | tổng sự kiện sai ≤ 1/13 |
| D (60 s) | Cúi đầu khoảng 20° (nhìn xuống đáy màn hình), mở "ah" 10 lần | ≥ 8/10 phát hiện; không tệ hơn bộ cũ |
| E (40 s) | Tắt đèn bàn tới khi mặt tối: kiểm tra nhắc | thông điệp "tối" hiện trong ≤ 2 s; số sự kiện sai trong 20 s ≤ 1 |
| F (30 s) | Quay đầu nhanh trái-phải 5 lần, miệng khép | 0 sự kiện mở sai |
Nếu bước A hoặc D không đạt, giữ bộ cũ và chỉ bật T4 + T5 (không cần dữ liệu cá nhân); báo log để chỉnh hằng số. Thời gian tổng ≈ 4,5 phút + 30 s hiệu chỉnh.

## Sai lệch so với đề bài
- **Issue #97**: đề bài ghi "jawOpen bị nén khi cúi (Tracky Mouse #97)". Mã Tracky Mouse `gestures.js` tính mở miệng từ **đường viền môi hình học**, không từ blendshape (ĐÃ XÁC MINH). Vì vậy #97 chứng minh hình học 2D bị ảnh hưởng bởi pitch. Chưa có nguồn nào mở được cho việc `jawOpen` blendshape bị nén khi cúi (CHƯA RÕ). Hệ quả: T1 phải dùng 3D hoặc có lớp mẫu cúi đầu (T3 bước 6), không thể coi hình học là "miễn nhiễm pitch".
- **MAD ≈ 0,2 của blendshape**: không mở được model card (PDF), nên số này CHƯA XÁC MINH.
- Mô hình blendshape của MediaPipe nhận một tập con khoảng 146 landmark 2D để ra 52 hệ số (nguồn thứ cấp: GitHub issue QtMeshEditor #870 và README py-feat; SUY LUẬN, chưa có nguồn gốc Google). Nếu đúng thì đặc trưng hình học **không** thêm thông tin mới; lợi ích đến từ cá nhân hoá, tỉ lệ vật lý rõ ràng và lớp phủ định, không từ "dữ liệu mới".

## Phụ lục bằng chứng (đã mở 2026-11-30)
| Nhãn | Nội dung | Nguồn |
|---|---|---|
| ĐÃ XÁC MINH | `FACEMESH_LIPS` vòng trong: 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191 | https://raw.githubusercontent.com/google-ai-edge/mediapipe/master/mediapipe/python/solutions/face_mesh_connections.py |
| ĐÃ XÁC MINH | Tracky Mouse `getAspectMetrics`, `detectMouthOpen` (0,25/0,15), `detectBlinks` (0,2/0,16; `blinkRejectDuration` 100 ms) | https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/gestures.js |
| ĐÃ XÁC MINH | Tracky Mouse suy ra `headTilt` pitch/yaw/roll từ keypoints 10, 2, 454, 234 rồi lọc One Euro; mouth dùng `annotations` (lipsUpperInner/lipsLowerInner) | https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/tracky-mouse.js |
| ĐÃ XÁC MINH | Issue #97: ngưỡng mở miệng sai khi cúi; 3 hướng giải | https://github.com/1j01/tracky-mouse/issues/97 |
| ĐÃ XÁC MINH | Tokk `trainVectors`, `classifyVector`: `background` loại khỏi thống kê; ngưỡng mỗi nhãn = p95 LOO × 1,5; `KNN_K` 3; `MIN_EXAMPLES_PER_LABEL` 5; `RECOMMENDED` 10; `BACKGROUND_WINDOW_MS` 300 với chồng 50%; `STD_FLOOR_*` | https://raw.githubusercontent.com/subniin/tokk/main/core/classify/knn.ts và `core/constants.ts` |
| ĐÃ XÁC MINH (tóm tắt) | Bài ngưỡng EAR/MAR cá nhân hoá: +2–3% so với ngưỡng cố định; CNN ngáp 98,8%; bộ đệm 15 khung; MAR dùng 68 điểm dlib | https://arxiv.org/html/2604.22479v1 |
| ĐÃ XÁC MINH (tóm tắt) | AdaptaFace: 16 người, 59,7% → 90,5% hoàn thành, tải công việc 5,61 → 4,21; chuyển giao giữa bộ nhận dạng yếu | https://arxiv.org/html/2610.19977v1 |
| ĐÃ XÁC MINH (tóm tắt) | FER 478 landmark + 52 blendshape: blendshape mang tín hiệu chính, landmark bổ sung | https://arxiv.org/abs/2611.10097 |
| ĐÃ XÁC MINH (đọc mã) | `app.js`: `jawOpen`, `mouthStretch*`, `mouthPucker` đã đọc; `IMPL.JAW_MIN_AMPLITUDE` 0,08; `mouthCheck` dùng 25% biên độ; Voice-Rest dùng `REST_ARM_FRACTION` 0,5 / `RESET` 0,25 / mở 250–600 ms | `ROOT/docs/experiments/h4/app.js` |
| SUY LUẬN | Cặp 81–178 và 311–402 là cặp dọc đối xứng (quy ước cộng đồng, không mở được tài liệu chính thức) | |

## Thất bại và giới hạn
- Chưa chạy mã nào: không có số đo; toàn bộ hằng số T4/T5 là GIẢ THUYẾT.
- Không đọc được model card Blendshape (PDF) và tài liệu Face Landmarker (chuyển hướng sang origin khác); không xác minh được thang z hay MAD 0,2.
- Gameface: URL cấu hình đoán sai (404); chưa có bằng chứng về cách Gameface xử lý mở miệng (nó dùng ngưỡng blendshape, CHƯA RÕ).
- Chưa đọc log `h4-log-2026-11-30T06-13-32-816Z.json`, nên chưa biết biên độ `jawOpen` thực của chủ dự án.
- Chỉ đọc được signals của `kc`; các agent khác chưa có tệp lúc kiểm tra.
- `kiroween-research/AGENTS.md` yêu cầu cập nhật `progress/*`; luật của run giới hạn ghi trong `RUN/km/`, nên không cập nhật. Điều phối viên cần ghi lại nếu muốn.
- Không tải được `steering::evidence` (lỗi quyền); tôi dùng nhãn bằng chứng ở common-rules.
