# kh · Hàm chuyển đổi đầu trỏ từ mã nguồn mở sẵn có

Ngày đọc nguồn: 2026-11-30. Mã và thông số bên dưới lấy từ tệp gốc trên GitHub (`raw.githubusercontent.com`, `api.github.com`). Không chạy mã, không cài đặt. Số dòng không có (công cụ đọc không trả số dòng), nên trích theo tên tệp + tên hàm/khoá.

## 1. Tóm tắt (5 dòng)

1. Cả hai dự án đọc được đều **mặc định dùng chuyển động tương đối**: Tracky Mouse `headTrackingTiltInfluence` default 0 (đếm điểm 2D), Gameface tính vận tốc từ vị trí đã làm mượt. Góc tuyệt đối chỉ là tuỳ chọn (Tracky 100%) hoặc đi qua đường vận tốc (Gameface `use_transformation_matrix`, default false).
2. Khi Tracky Mouse dùng góc tuyệt đối, dải mặc định là **yaw 60°, pitch 25°** (`headTiltYawRange` 60, `headTiltPitchRange` 25, lệch pitch 2,5°). Bench H4 dùng yaw 30°, pitch 20°. Tính ra 25,3 px/° (ngang) và 27,2 px/° (dọc), gấp khoảng 2 lần Tracky Mouse (12,7 và 21,8 px/° nếu cùng sân khấu 760×544). Đây là nguyên nhân chính khiến đầu "nhạy quá" (SUY LUẬN).
3. Chống rung khi đứng yên có ba kiểu: ngưỡng chuyển động sau gia tốc (eViacam, Tracky `headTrackingMinDistance`), gia tốc làm chậm khi di chậm (Tracky `accelerate`, Gameface `SigmoidAccel`), và làm mượt (eViacam low-pass, Gameface Hamming `pointer_smooth=6`). Không dự án nào dùng bộ lọc One Euro.
4. Khuyến nghị cho H4: giữ vị trí tuyệt đối (đã quyết), **giảm gain** (yaw ±22°, pitch +10/−16°), thêm **"dây buộc" (leash) 4 px** quanh con trỏ để hấp thụ rung và dịch do mở hàm, tăng `beta` One Euro lên 0,05. Các số là giá trị khởi đầu, cần thử 10 phút với chủ dự án.
5. Chưa mở được: tài liệu Apple Head Pointer (trang trả về mục lục), Windows, Camera Mouse, "easy-stop" của eViacam. Ghi CHƯA RÕ. Không nguồn nào đọc được có chế độ "chậm/chính xác" giữ-để-giảm-gain.

## 2. Bảng chính

| Dự án | Giấy phép | Kiểu ánh xạ | Tham số (tên = mặc định) | Nên sao chép | Tệp / hàm |
|---|---|---|---|---|---|
| **Tracky Mouse** (web, JS) | MIT (API license: `mit`) | Mặc định tương đối (optical flow 2D). Trộn với góc 3D bằng `headTrackingTiltInfluence`. Ở 100% là tuyệt đối. | `headTrackingMovementMode`=`direct` (hoặc joystick 4/6/8 hướng); `headTrackingTiltInfluence`=0 (0–100%); `headTrackingSensitivityX`=25 (→0,025; 0–180); `headTrackingSensitivityY`=50 (→0,05); `headTrackingAcceleration`=50 (→0,5; 0–180 → 0–1,8); `headTrackingMinDistance`=0 px (0–10); `headTiltYawRange`=60°(10–90); `headTiltPitchRange`=25°(10–60); `headTiltYawOffset`=0°(±45); `headTiltPitchOffset`=2,5°(±30); `delayBeforeDragging` (mặc định chưa đọc) | Công thức chuẩn hoá góc → màn hình (`normalize(value,min,max)`); cách đặt dải = *range + offset* (issue #103); comment giải thích vì sao ngưỡng đặt **sau** gia tốc | `core/src/settings.js` (`getSettingsCategories`); `core/src/tracky-mouse.js` (khối `if (update)`: `accelerate`, `headTiltYawRange…`, `headTrackingMinDistance`, `preventDragging`) |
| **Tracky Mouse** (đường cong) | MIT | Gia tốc theo vận tốc, áp lên delta | `accelerate(delta) = delta · |delta·5|^headTrackingAcceleration` (đang dùng). Hai dòng cũ bị comment: `(delta/10)·distance^0.8`, `delta·|delta|^0.8` | Dạng luỹ thừa cho đường cong chậm khi nhỏ, nhanh khi lớn. Chỉ áp cho **tương đối** | `tracky-mouse.js`, biến `accelerate` |
| **Tracky Mouse** (vùng chết) | MIT | Ngưỡng theo trục, theo pixel/khung | `if (|deltaX·screenWidth| < headTrackingMinDistance) deltaX = 0` (tương tự Y). Tác giả ghi: gây **nhảy (jump)** càng nhiều khi tăng; TODO nghĩ tới "leash" hoặc kết hợp "motion threshold" + "leash distance" | Ý tưởng leash (tác giả chưa làm). Đây là điều H4 nên làm cho vị trí tuyệt đối | `tracky-mouse.js`, comment trước `headTrackingMinDistance` |
| **Project Gameface** (Windows, Python) | Apache-2.0 (tiêu đề tệp `smoothing.py`, `accel_graph.py`, `mouse_controller.py`) | Tương đối: vị trí điểm theo dõi → trung bình có trọng số Hamming → hiệu giữa hai khung = vận tốc → nhân tốc độ theo hướng → (tuỳ chọn) gia tốc → `pyautogui.move`. Chế độ ma trận: `R @ [0,0,1]`, lấy x,y ·0,3 rồi vẫn đi vào đường vận tốc. | `spd_up/down/left/right`=40; `pointer_smooth`=6 (số khung, kernel `np.hamming(2n)[:n]` chuẩn hoá); `shape_smooth`=10 (làm mượt blendshape); `tick_interval_ms`=16; `hold_trigger_ms`=500; `mouse_acceleration`=false; `use_transformation_matrix`=false; `tracking_vert_idxs`=[8]; `N_BUFFER`=100 (trễ 100 tick sau khi bật) | Kernel Hamming (4 dòng); `SigmoidAccel` làm "bộ giảm rung khi chậm"; tốc độ riêng cho 4 hướng (`spd_up/down/left/right`; có thể hữu ích khi cổ cúi khó hơn ngửa, SUY LUẬN). | `Windows/src/utils/smoothing.py` (`calc_smooth_kernel`, `apply_smoothing`); `Windows/src/accel_graph.py` (`SigmoidAccel`); `Windows/src/controllers/mouse_controller.py` (`main_loop`, `asymmetry_scale`); `Windows/src/detectors/facemesh.py` (`calc_track_loc`); `Windows/configs/default/cursor.json` |
| **Project Gameface** (đường cong) | Apache-2.0 | Hệ số nhân theo |vận tốc| sau khi nhân tốc độ | `SigmoidAccel(shift_x=5, slope=0.3, multiply=1.2)`: `multiply / (1+exp(−slope·(|x|−shift_x)))`. Tôi tính: hệ số ≈0,22 ở x=0; 0,60 ở x=5; 0,98 ở x=10; 1,19 ở x=20 (SUY LUẬN, số học từ hằng đã đọc). Mặc định **tắt**. | Dùng cho chế độ tương đối nếu sau này cần | `accel_graph.py` |
| **eViacam** | GPL-3.0 (API license) → **chỉ đọc ý tưởng** | Tương đối (`MovePointerRel`) và tuyệt đối (`MovePointerAbs`), cùng có bộ lọc thông thấp | `m_actualMotionWeight`(low-pass, 0–1; `SetLowPassFilterWeight`); `m_fDx/m_fDy` (hệ số tốc độ mỗi trục, `SetRelFactors`); `m_minDeltaThreshold` (≥0, mặc định khởi tạo 0.0f); `SetRelAcceleration2(delta0, factor0, delta1, factor1)` mặc định 9999,1.0,9999,1.0 (tức tắt); bảng `ACCEL_ARRAY_SIZE`=30 theo khoảng cách px/khung; vùng làm việc `Set{Left,Right,Top,Bottom}Percent` | Thứ tự xử lý: nhân hệ số → low-pass → gia tốc → ngưỡng → làm tròn → kẹp vùng. Không sao chép mã | `wxutil/mousecontrol.cpp` (commit `a4032ed`: `MovePointerRel`, `MovePointerAbs`, `SetRelAcceleration2`); `wxutil/mousecontrol.h` |
| **One Euro Filter** | BSD (JS, TS, Python), MIT (C) theo trang tác giả | Lọc tốc-độ-thích-ứng, dùng được cho cả tuyệt đối | `fcmin`/`mincutoff`, `beta`, `dcutoff`=1 | Quy trình tune 2 bước của tác giả (xem §3). Bench đã có bản tự viết (`OneEuro` trong `app.js`) | https://gery.casiez.net/1euro/ |
| **Apple Head Pointer** | — | **CHƯA RÕ** (trang hỗ trợ trả về mục lục, không có nội dung) | — | — | — |
| **Windows Eye/Head control, Camera Mouse** | — | **CHƯA RÕ** (không mở) | — | — | — |

## 3. Khuyến nghị cho bench H4

### 3.1 Trả lời các câu hỏi

| Câu hỏi | Trả lời | Nhãn |
|---|---|---|
| Tuyệt đối hay tương đối cho vẽ? | Giữ **tuyệt đối** như R3 đã chốt. Tracky Mouse mô tả chính xác ưu điểm: không cần đặt lại tâm bằng cách đẩy con trỏ ra mép. Nhược điểm tác giả nêu: góc 3D đã làm mượt nên kém nhạy hơn point tracking. | ĐÃ XÁC MINH (mô tả trong `settings.js`) + SUY LUẬN (áp dụng cho vẽ hai điểm) |
| Đường cong gia tốc nào? | Với tuyệt đối không cần gia tốc kiểu vận tốc. Dùng gain thấp + One Euro `beta` làm phần "nhanh khi đưa đi xa". Đường cong luỹ thừa của Tracky và sigmoid của Gameface chỉ chạy trên delta, không áp trực tiếp cho vị trí tuyệt đối. | SUY LUẬN |
| Vùng chết? | Dùng **leash** (4 px) thay cho ngưỡng delta. Ngưỡng delta kiểu eViacam/Tracky làm con trỏ bị nhảy; tác giả Tracky tự ghi điều đó và gợi ý leash. | ĐÃ XÁC MINH (comment) + SUY LUẬN (H4 chọn leash) |
| Chế độ chậm/chính xác? | Không nguồn nào đọc được có phím giữ để giảm gain. Với H4 chỉ giảm gain toàn cục + leash. Không thêm chế độ mới trong 3 ngày. | CHƯA RÕ cho nguồn khác; khuyến nghị là SUY LUẬN |
| Rung khi đứng yên | Tracky: ngưỡng + gia tốc. Gameface: Hamming 6 khung + sigmoid (tắt mặc định). eViacam: low-pass + ngưỡng. H4: One Euro 1 Hz + leash. | ĐÃ XÁC MINH (nguồn) |
| Overshoot | Không có cơ chế riêng trong ba dự án. Tracky giảm kéo nhầm sau click bằng `delayBeforeDragging`; H4 đã có khoá 400 ms và chốt vị trí tại `onset − 100 ms`. Với tuyệt đối thì overshoot chính là lỗi cơ cổ, nên giảm gain là biện pháp chính. | ĐÃ XÁC MINH (Tracky `preventDragging`) + SUY LUẬN |
| So H4 hiện tại | `app.js`: `mapX = (yaw/(2·15)+0.5)·760`, `mapY = (8−pitch)/(8+12)·544`. One Euro `ONE_EURO_MIN_CUTOFF_HZ`=1, `ONE_EURO_BETA`=0,02 (độ). Ở 40°/s cutoff chỉ lên 1,8 Hz nên bộ lọc gần như thông thấp cố định 1 Hz; "nhạy" nằm ở **gain**, không ở bộ lọc. | ĐÃ XÁC MINH (đọc `app.js`) + SUY LUẬN (kết luận) |

### 3.2 Thuật toán (mã giả ≤ 40 dòng)

```
// state: px,py (con trỏ), reset khi setCenter() / enterRest() / exitRest()
onFaceFrame(yawRaw, pitchRaw, t):                       // t giây
  yawRel   = yawSign   * (yawRaw   - center.yaw)        // độ
  pitchRel = pitchSign * (pitchRaw - center.pitch)
  fy = oneEuro_yaw  (yawRel,   t, FC_MIN, BETA, dcutoff=1)
  fp = oneEuro_pitch(pitchRel, t, FC_MIN, BETA, dcutoff=1)

  // 1. gain: góc -> [-1,1] (tuyệt đối, tương thích mapX/mapY hiện tại)
  u = clamp( fy / YAW_RANGE_DEG, -1, 1)
  v = clamp((fp - (PITCH_UP-PITCH_DOWN)/2) / ((PITCH_UP+PITCH_DOWN)/2), -1, 1)
  // 2. đường cong tuỳ chọn, p=1 là tuyến tính (tắt)
  u = sign(u) * |u|^CURVE_P ;  v = sign(v) * |v|^CURVE_P
  tx = (u*0.5 + 0.5) * STAGE_W
  ty = (0.5 - v*0.5) * STAGE_H                           // pitch dương = ngửa = lên

  // 3. leash: con trỏ chỉ đi theo khi đích cách xa hơn LEASH_PX
  d = hypot(tx-px, ty-py)
  if d > LEASH_PX:
     k = (d - LEASH_PX) / d
     px += (tx-px)*k ; py += (ty-py)*k                   // cách đích đúng LEASH_PX
  // d <= LEASH_PX: giữ nguyên px,py (không rung)

  // 4. từ tính và hit-test giữ như cũ
  (x,y) = magnet(px,py, MAGNET_PX)
  return (x,y)
```

Điều kiện: leash chỉ chạy khi `!S.restReason && !S.recentering`. Khi khung mất mặt thì giữ `px,py`. Độ lệch tối đa giữa đích và con trỏ là `LEASH_PX` nên vẫn đúng với bia 24 px.

### 3.3 Hằng số

| Hằng số | Hiện tại | Khởi đầu đề xuất | Khoảng cho phép | Ghi chú |
|---|---|---|---|---|
| `YAW_RANGE_DEG` (nửa dải) | 15 | **22** | 15–30 | 760/44 = 17,3 px/°. Tracky mặc định ±30° (12,7 px/° cùng sân khấu). |
| `PITCH_UP_DEG` | 8 | **10** | 6–15 | |
| `PITCH_DOWN_DEG` | 12 | **16** | 10–22 | Tổng 26° ≈ Tracky 25°. 544/26 = 20,9 px/°. Cúi nhiều gây khó mở hàm (Tracky issue #97). |
| `TURN_LOCK_DEG` | 20 | **30** | 25–40 | Phải lớn hơn nửa dải ít nhất 6°, nếu không ra mép là khoá lệnh (xung đột với 22°). |
| `ONE_EURO_MIN_CUTOFF_HZ` | 1 | **1.0** | 0.5–2 | Giữ. Giảm sẽ tăng độ trễ (hằng số thời gian ≈ 1/(2π·fc) = 0,16 s ở 1 Hz). |
| `ONE_EURO_BETA` (độ) | 0.02 | **0.05** | 0.005–0.3 | Tune theo Casiez: tăng đến khi quét nhanh hết trễ. |
| `LEASH_PX` (mới) | — | **4** | 0–12 | 0 = tắt. Hấp thụ rung khi đứng yên và dịch nhỏ do mở hàm. |
| `CURVE_P` (mới) | — | **1.0** | 1.0–1.6 | >1 = chậm gần tâm. Chỉ thử nếu leash chưa đủ. SUY LUẬN, không nguồn nào có đường cong cho vị trí tuyệt đối. |

### 3.4 Dùng lại gì

| Thành phần | Nguồn | Giấy phép | Kích thước | Ghi chú |
|---|---|---|---|---|
| Chuẩn hoá `(v−min)/(max−min)` và cặp range+offset | Tracky Mouse `settings.js` + `tracky-mouse.js` | MIT | vài dòng | H4 đã có tương đương (`mapX`/`mapY`). Chỉ cần thống nhất đơn vị. |
| Bộ lọc One Euro | Casiez, bản JS | BSD | ~40 dòng | `app.js` đã có `OneEuro`; không cần thêm. |
| Hamming kernel | Gameface `smoothing.py` | Apache-2.0 | 4 dòng | Không cần nếu giữ One Euro. |
| Leash | Ý tưởng từ TODO của Tracky Mouse | — | ~8 dòng | Tự viết (nguồn không có mã). Ghi rõ trong log. |
| Ngưỡng delta, low-pass, bảng gia tốc | eViacam | GPL-3.0 | — | Chỉ đọc ý tưởng, không chép. |

### 3.5 Kiểm tra 10 phút với chủ dự án

Ngay hôm nay có thể chỉnh `C.YAW_RANGE_DEG`, `C.PITCH_UP_DEG`, `C.PITCH_DOWN_DEG`, `C.TURN_LOCK_DEG` trong console vì `mapX`, `mapY` và `onDetection` (phép tính `P.outside`) đọc `C` mỗi lần gọi (ĐÃ XÁC MINH trong `app.js`). `ONE_EURO_*` được đưa vào constructor một lần, nên đổi bằng cách sửa `C` rồi tải lại trang. Leash cần thêm khoảng 8 dòng vào `onDetection`.

| Phút | Việc | Đạt (cổng prototype, n = 1, GIẢ THUYẾT) |
|---|---|---|
| 0–2 | Hiệu chỉnh tâm. Nhìn một chấm cố định 10 giây, không cố ý động. Log `P.x,P.y`. | p95 lệch so với trung vị ≤ 3 px |
| 2–6 | Ba mức `YAW_RANGE_DEG` = 30, 22, 18 (và pitch tương ứng). Mỗi mức: 8 bia 24 px (giữa, trái, phải, trên, dưới). | Chủ dự án chọn mức không phải cố hết cổ, ≥ 7/8 trúng |
| 6–8 | `LEASH_PX` = 0 rồi 4 rồi 8. Mở hàm 10 lần, đầu giữ yên trên dấu. | `rawShiftPx` p95 ≤ 24 và `aimToCommitPx` p95 ≤ 10 (cùng cổng T3 trong final-design) |
| 8–10 | Vẽ thử một vòng tròn bằng hai điểm. Chủ dự án chấm "nhạy" 1–5 (3 là vừa). | Điểm 3 hoặc 2–4, và không phàn nàn mỏi cổ |

Nếu mức gain thấp làm với mép khó (cần ngửa/cúi nhiều), thử `CURVE_P` 1.3 trước khi tăng `LEASH_PX` quá 8.

## 4. Phụ lục bằng chứng và thất bại

| Nguồn | Ngày mở | Nội dung dùng | Nhãn |
|---|---|---|---|
| https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/settings.js | 2026-11-30 | Mọi khoá/mặc định/khoảng của Tracky Mouse ở bảng 2. Ghi chú trong tệp: "min, max, and default are in INPUT value units". | ĐÃ XÁC MINH |
| https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/tracky-mouse.js | 2026-11-30 | `accelerate`, `normalize`, `headTrackingMinDistance`, `preventDragging`, mô tả thứ tự áp dụng. Đọc theo từng đoạn (chế độ selective); không có số dòng. | ĐÃ XÁC MINH |
| https://api.github.com/repos/1j01/tracky-mouse/license | 2026-11-30 | MIT, © 2021 Isaiah Odhner | ĐÃ XÁC MINH |
| https://raw.githubusercontent.com/google/project-gameface/main/Windows/src/controllers/mouse_controller.py | 2026-11-30 | `N_BUFFER`=100, vòng `main_loop`, `asymmetry_scale`, thứ tự: Hamming → vận tốc → bất đối xứng → gia tốc → `pyautogui.move` | ĐÃ XÁC MINH |
| https://raw.githubusercontent.com/google/project-gameface/main/Windows/configs/default/cursor.json | 2026-11-30 | Mọi mặc định Gameface ở bảng 2 | ĐÃ XÁC MINH |
| https://raw.githubusercontent.com/google/project-gameface/main/Windows/src/accel_graph.py, `utils/smoothing.py`, `detectors/facemesh.py`, `pipeline.py` | 2026-11-30 | `SigmoidAccel(5, 0.3, 1.2)`, kernel Hamming, `calc_track_loc` (đường ma trận: SVD → R → `R @ [0,0,1]` → ·0,3 → pixel) | ĐÃ XÁC MINH |
| https://raw.githubusercontent.com/cmauri/eviacam/a4032ed9c59def5399a93e74f5ea84513d2f42b1/wxutil/mousecontrol.cpp và `.h` | 2026-11-30 | `MovePointerRel` (thứ tự xử lý), `SetRelAcceleration2`, `m_actualMotionWeight`, `m_minDeltaThreshold`, `ACCEL_ARRAY_SIZE`=30 | ĐÃ XÁC MINH |
| https://api.github.com/repos/cmauri/eviacam/license | 2026-11-30 | GPL-3.0 | ĐÃ XÁC MINH |
| https://gery.casiez.net/1euro/ | 2026-11-30 | Quy trình tune hai bước, danh sách bản cài và giấy phép | ĐÃ XÁC MINH |
| https://github.com/1j01/tracky-mouse/issues/103 và #97 | 2026-11-30 | #103: đầu tuyệt đối được thiết kế cho camera phía trên màn hình, camera phía dưới phải cúi "unnaturally far"; đề xuất range + offset. #97: miệng không được nhận là mở khi cúi; nêu ba cách: ngưỡng theo pitch, ngưỡng theo toạ độ 3D, camera thấp. | ĐÃ XÁC MINH |
| `ROOT/docs/experiments/h4/app.js` (400 dòng đầu), `final-design.md` | 2026-11-30 | Hằng số `C`, `mapX`, `mapY`, `OneEuro`, `onDetection`, §2.1 | ĐÃ XÁC MINH |

Thất bại và giới hạn:
- Apple Head Pointer: trang `support.apple.com/guide/mac-help/use-head-pointer-accessibility-mchlc7c3b42c/mac` trả về trang mục lục, không có nội dung. CHƯA RÕ.
- Camera Mouse, Windows head control, "easy-stop" của eViacam, giá trị mặc định của eViacam (`CpointerSettings` / cấu hình): không mở. CHƯA RÕ.
- `raw.githubusercontent.com/.../core/tracky-mouse.js` (đường dẫn cũ) trả 404; đường đúng là `core/src/tracky-mouse.js`.
- `delayBeforeDragging` mặc định: có trong mã nhưng khoá chưa đọc.
- Phần còn lại của `app.js` (từ dòng 400) chưa đọc; không kiểm tra `applyDefault`, UI.
- Hai công cụ trả kết quả lưu ở thư mục phiên trong `~/.kiro/...`; tôi **không** đọc các tệp đó (đường dẫn bị cấm). Không dùng.
- Không thấy chỉ thị nhúng trong các trang đã mở.
- Các giá trị khởi đầu (22°, 10/16°, 4 px, 0,05) là đề xuất của tôi (SUY LUẬN), chưa đo trên laptop của chủ dự án.
