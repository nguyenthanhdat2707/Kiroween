# CC findings — Clutch/khoá cho con trỏ đầu (HCI) · 30/11/2026

## Tóm tắt 5 dòng
1. Vấn đề của chủ dự án chính là **clutching** (nhấc chuột đặt lại). Nghiên cứu trackpad cho thấy clutch không phải kẻ thù: bỏ clutch thì "harder to perform, caused more errors, required more preparation time, and were not faster" (Nancel et al. CHI 2015). → Thêm clutch là đúng hướng.
2. **Khuyến nghị: giữ ánh xạ tuyệt đối theo góc, thêm offset khi nhả khoá** (offset-absolute / ratchet), KHÔNG đổi mặc định sang tương đối vận tốc trong 3 ngày. Đây là cái Apple gọi là "Relative to head … similar to how you move a mouse", nhưng giữ được ưu điểm không trôi của head-tilt (Tracky Mouse).
3. Khoá = con trỏ đứng yên, đầu tự do; Nhả = lấy tư thế đầu ổn định hiện tại làm gốc mới cho đúng điểm đang khoá → không nhảy. Huỷ khoá (`oo`) = về lại offset cũ (hoàn tác khoá).
4. Lệnh khoá: **một âm riêng, ngân `mm` miệng ngậm** (toggle), dự phòng nút Khoá to. Không chồng nghĩa lên `ee`/`oo` (Sellen 1992: chế độ latching dễ gây lỗi chế độ → phải có chỉ báo thị giác mạnh). Tổng 4 âm (`ah`,`ee`,`oo`,`mm`) ≤ 5.
5. Trong Khoá vẫn cho `ah` xác nhận **tại điểm khoá** → chủ dự án quay về nhìn, thấy đúng chỗ thì đặt luôn, không cần nhả. Kiểm tra Nghỉ (quay đi) phải dùng góc thô so với màn hình, không dùng góc đã bù.

## Bảng chính
| Kỹ thuật | Bằng chứng | Hợp vấn đề chủ dự án? | Rủi ro |
|---|---|---|---|
| Tuyệt đối thuần (hiện tại, ±22°) | `app.js:202-203` mapX/mapY; Tracky: head tilt "never need to recenter" (ĐÃ XÁC MINH) | Không: muốn tới mép phải quay 22°, mất nhìn màn hình — đúng lời chủ dự án (TRẢI NGHIỆM NGƯỜI DÙNG) | Giảm gain thì mất chính xác (cl/kh filter-tuning) |
| **Tuyệt đối + clutch/offset (ratchet)** | Nancel 2015 (ĐÃ XÁC MINH abstract); Apple "Relative to head" kiểu chuột (ĐÃ XÁC MINH); mã có `setCenter`/`recenter` (ĐÃ XÁC MINH `app.js:315-343`) | **Có**, khớp từng bước lời chủ dự án: khoá → quay về → nhìn → nhả → tiếp | Offset dồn làm tư thế lệch → cần lệnh Lấy lại tâm (đã có) + cảnh báo offset lớn (SUY LUẬN) |
| Tương đối vận tốc (Tracky point tracking, Gameface mặc định) | Tracky README: "can get out of sync … requiring you to recenter by pushing the cursor to the edge" (ĐÃ XÁC MINH); kh: mặc định tương đối (filter-tuning) | Một phần: quay nhỏ cũng tới mép, nhưng vẫn cần clutch/recenter | Trôi, phải tune gia tốc lại từ đầu, 3 ngày (SUY LUẬN) |
| Tốc độ/joystick có vùng chết (Apple "When facing screen edges" + "Distance to edge") | Apple Pointer Control (ĐÃ XÁC MINH) | Ít: phải giữ đầu quay lệch lâu để con trỏ chạy → vẫn không nhìn được màn hình | Chậm, overshoot; throughput thường thấp hơn vị trí (GIẢ THUYẾT, không mở được nguồn số) |
| Đẩy quá mép để neo lại (Tracky edge recenter) | Tracky README "moving your head past where the cursor meets the edge" (ĐÃ XÁC MINH) | Ngầm, không rõ ràng; không giữ được con trỏ ở mép phải khi quay về | Chế độ ẩn; xung đột `TURN_LOCK_DEG` Nghỉ |
| Pause/toggle toàn bộ (Apple switch/biểu cảm; Tracky F9; Talon `control mouse`/`control off`) | Apple, Tracky README, talonhub `mouse.talon` (ĐÃ XÁC MINH) | Gần: là "đóng băng", nhưng resume của Apple/Tracky không nói là neo lại tại điểm cũ (CHƯA RÕ) | Nếu resume không neo → con trỏ nhảy |
| Recalibrate về giữa (Apple: "reposition the pointer in the middle of the screen and reset your default face or head position", đếm 3) | Apple (ĐÃ XÁC MINH) | Bổ trợ: xoá offset dồn | Mất điểm đang trỏ → chỉ dùng khi muốn về giữa |
| Thô–tinh lai (MAGIC 1999: warp thô rồi tinh bằng tay; Kytö 2018 head+eye) | Abstract (ĐÃ XÁC MINH) | Ý tưởng tốt cho v2 (ví dụ menu "nhảy tới góc"), không cần cho v1 | Thêm chế độ, vượt 5 lệnh |
| Khoá do người dùng giữ (quasimode, ngân liên tục) | Sellen 1992: "user-maintained mode states prevent mode errors more effectively" (ĐÃ XÁC MINH abstract) | Về lý thuyết tốt nhất, nhưng ngân suốt lúc quay về = tải họng, vượt burst 400 ms | Mỏi họng (final-design T6); không dùng |

## Khuyến nghị cụ thể

### Mô hình ánh xạ
- Giữ `mapX/mapY` tuyệt đối nhưng trên góc đã bù: `yawEff = yawRel − OFF.yaw`, `pitchEff = pitchRel − OFF.pitch`.
- `yawRel/pitchRel` (so với tâm màn hình) **vẫn** dùng cho `P.outside` / Nghỉ / `TURN_LOCK_DEG`. Hai gốc tách biệt: tâm màn hình (an toàn) và offset (ánh xạ).
- `|OFF.yaw| ≤ OFF_MAX_YAW_DEG = 18`, `|OFF.pitch| ≤ 10` (để mép đối diện vẫn với tới trong `TURN_LOCK_DEG 28` với vài lần khoá; SUY LUẬN). Nếu nhả khoá cần offset vượt mức → kẹp và hiện "Đã chạm giới hạn — nói Lấy lại tâm".

### Máy trạng thái (trục con trỏ, trực giao với Move/Armed/Preview/Menu)
```
Tracking --mm | nút Khoá--> Locked        (chốt điểm tại onset−100 ms, như click)
Locked   --mm | nút Khoá--> Reanchoring   (chờ mặt hợp lệ + yên ≤3° trong 300 ms)
Reanchoring --đủ 300 ms--> Tracking       (OFF = median(góc 300 ms) − invMap(điểm khoá); reset One Euro)
Reanchoring --lệch >3° / mất mặt--> đếm lại (vẫn Locked về hiển thị)
Locked   --oo--> Tracking                  (Huỷ khoá: OFF về giá trị trước khoá; con trỏ theo đầu ngay)
Locked   --ah | hàm câm--> xác nhận tại điểm khoá, VẪN Locked
Locked   --ee--> Menu cạnh điểm khoá (khi đóng menu vẫn Locked)
Locked   + quay ra ngoài / mất mặt --> KHÔNG vào Nghỉ, KHÔNG huỷ A (khoá đã an toàn); chỉ chặn lệnh như hiện tại
Tracking --Lấy lại tâm (menu/nút)--> OFF = 0, recenter hiện có
```
- Ưu tiên của `oo` (đồng ý CD về "lớp trên cùng"): Locked → Menu → Preview(A) → Undo hình cuối.
- Khoá giữ nguyên A/preview (đúng kịch bản: đặt A ở trái, khoá ở mép phải để đặt B).

### Hằng số khởi đầu (SUY LUẬN, chỉnh trong panel tuning)
| Tên | Giá trị | Ghi chú |
|---|---|---|
| `LOCK_SOUND` | `mm` | dạy 5 mẫu như 3 âm khác; nếu dạy < 4/5 → chỉ dùng nút Khoá |
| `REANCHOR_STABLE_MS` | 300 | ngắn hơn `RECENTER_HOLD_MS` 1 s vì chỉ cần hướng, không cần tâm |
| `REANCHOR_STABLE_DEG` | 3 | = `STABLE_RANGE_DEG` |
| `OFF_MAX_YAW_DEG` / `OFF_MAX_PITCH_DEG` | 18 / 10 | |
| `LOCK_TIMEOUT` | không có | không tự nhả (tránh nhảy bất ngờ); chỉ nhắc sau 20 s |

### UI tối thiểu (phối hợp GA)
- Locked: con trỏ thành **vòng to có ổ khoá**, viền canvas màu khoá, nhãn chữ "ĐANG KHOÁ — nói mm để nhả, oo để huỷ" (không chỉ dùng màu).
- Trong Locked vẽ **chấm ma** theo hướng đầu + đường đứt nối về điểm khoá → người dùng thấy đầu vẫn được đọc nhưng không điều khiển (giảm lỗi chế độ theo Sellen).
- Reanchoring: vòng tiến trình 300 ms quanh điểm khoá.

## Bài thử chủ dự án ≤10 phút (số pass/fail)
1. (3') Đặt A ở mép trái; quay phải tới mép phải, `mm` khoá; quay về nhìn màn hình; `mm` nhả. **Pass:** lệch con trỏ sau nhả ≤ 8 px so với điểm khoá ở 10/10 lần; 0 lần vào Nghỉ trong khi khoá.
2. (2') Giống 1 nhưng `ah` ngay khi đang khoá để đặt B. **Pass:** 10/10 đặt tại điểm khoá (≤ 4 px), 0 lần mất A.
3. (2') `mm` 10 lần + đọc to 30 s + `ah/ee/oo` mỗi âm 5 lần. **Pass:** ≥9/10 `mm` đúng; ≤1 lần khoá nhầm khi đọc; 0 lần `ah/ee/oo` bị nhận thành `mm`.
4. (2') Khoá rồi `oo`. **Pass:** 5/5 trở về hành vi trước khoá, hình đã vẽ không đổi.
5. (1') Sau 5 lần khoá liên tiếp về một phía: hỏi chủ dự án cổ có mỏi/lệch tư thế không; `Lấy lại tâm` đưa OFF về 0. **Pass:** 1/1, tự đánh giá cổ ≤ mức ban đầu +1/10.
Fail ở 3 → khoá chỉ bằng nút (+ đề xuất dùng hàm câm giữ 1 s, cần thiết kế riêng). Fail ở 1 → tăng `REANCHOR_STABLE_MS` 500.

## Phụ lục bằng chứng
- Nancel et al. (danh sách tác giả đầy đủ CHƯA RÕ — OpenAlex không trả về trong truy vấn), "Clutching Is Not (Necessarily) the Enemy", CHI 2015, doi 10.1145/2702123.2702134 — abstract qua api.openalex.org (30/11). ĐÃ XÁC MINH abstract; số liệu chi tiết CHƯA RÕ (hal.science chặn fetch tự động).
- Sellen, Kurtenbach, Buxton 1992, HCI 7(2), doi 10.1207/s15327051hci0702_1 — abstract OpenAlex. ĐÃ XÁC MINH.
- Zhai et al., MAGIC pointing, CHI 1999, doi 10.1145/302979.303053 — abstract. ĐÃ XÁC MINH.
- Kytö et al., Pinpointing, CHI 2018, doi 10.1145/3173574.3173655 — abstract (không có số). ĐÃ XÁC MINH.
- Betke et al., Camera Mouse, IEEE TNSRE 2002, doi 10.1109/tnsre.2002.1021581 — abstract: 12 người bại não/chấn thương não thử, 9 thành công; không nói về clutch. ĐÃ XÁC MINH.
- Apple: https://support.apple.com/guide/mac-help/change-pointer-control-settings-accessibility-unac899/mac và …/use-head-pointer-mchlb2d4782b/mac — "Pointer moves:" "When facing screen edges" / "Relative to head"; "Distance to edge"; pause/resume và recalibrate bằng switch hoặc biểu cảm; recalibrate đặt con trỏ giữa màn hình, đếm 3. ĐÃ XÁC MINH (qua web-fetch).
- Tracky Mouse README (raw main): F9 start/stop/pause; "Tilt influence"; point tracking lệch theo thời gian, recenter bằng đẩy quá mép; head tilt tuyệt đối không cần recenter, không gia tốc. ĐÃ XÁC MINH.
- Talon community `plugin/mouse/mouse.talon`: `control mouse` → `tracking.control_toggle()`, `control off` → `user.mouse_sleep()`, `zoom mouse`, `run calibration`. ĐÃ XÁC MINH. Talon wiki Tobii 4C: chuyển động đầu khoá con trỏ trong vùng cho tới khi mắt nhìn vùng mới (ĐÃ XÁC MINH qua web-fetch).
- Mã H4: `docs/experiments/h4/app.js:12-14,46,202-203,281,315-343`. ĐÃ XÁC MINH (đọc).
- Roig-Maimó (gain 1.0 > 1.5): dùng lại từ filter-tuning/cl, không mở lại.

## Thất bại / chưa làm
- Không mở được: Casiez & Roussel UIST 2011 (hal.science chặn, DNS lỗi), toàn văn Nancel 2015 (số clutch cụ thể), Gameface Android README (404) nên **chưa xác minh cử chỉ pause/reset của Gameface**, Windows Eye Control / head tracking (không thử), talon.wiki eye_tracking (404), Semantic Scholar (429).
- Không có số throughput cho rate-control so với position-control của head pointer trong phiên này.
- `mm` là GIẢ THUYẾT: chưa đo MFCC/YIN phân biệt `mm` với nguyên âm trong mưa; hum có năng lượng thấp hơn nguyên âm mở, có thể khó qua gate (ảnh hưởng vấn đề 2).
