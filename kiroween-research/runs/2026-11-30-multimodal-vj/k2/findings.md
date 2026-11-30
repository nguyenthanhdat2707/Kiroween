# K2 findings — Bản đồ ảnh hưởng lên spec (Kiro, 30/11/2026)

Phạm vi: ánh xạ ứng viên dẫn đầu "đầu điều khiển + nguyên âm ngắn làm lệnh" lên `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md`, `docs/spec/08-quyet-dinh.md` (D-00…D-22) và `docs/interaction-research/BAO-CAO.md`. Nguồn chính là các file đó, đọc 30/11/2026 (ĐÃ XÁC MINH). Số đếm là K2 tự đếm từ file; công sức giờ là SUY LUẬN.

## 1. Tóm tắt 5 dòng
1. **Thiết kế cộng thêm, không sửa đè.** Giữ nguyên `createFrameProcessor`, gate, classifier, calibration, parity, fixture, theme. Thêm 3 mô-đun TS thuần (`command` burst detector, `head` pointer, `fusion` latch) và 1 adapter camera. 107/135 tiêu chí và 40/45 property giữ nguyên. Sửa chữ 23 tiêu chí, gắn nhãn lại 5 (R4.2–R4.6 thành "Classic mode, P1"), thêm 26 tiêu chí mới (R13 head pointer 8, R14 command burst 10, bổ sung R1/R3/R5/R12 8).
2. **Spec hiện chưa có D-18…D-21** (đã 🔒 30/11). R9, P27, P28, R8 vẫn là mô hình Pen_Mode + bút theo gate. Phần lớn việc viết lại R9 là nợ có sẵn, không do đa kênh gây ra. Nên sửa một lần cho cả hai lý do.
3. **Phát hiện mới ảnh hưởng R12:** `@mediapipe/tasks-vision` Web gửi số liệu sử dụng về Google (ToS xác nhận; issue #6407 mô tả POST mỗi 60 s tới `odml.pa.googleapis.com`). Xung đột trực tiếp với R12.2–R12.4, `tech.md` và AGENTS.md. Cách chặn đã thử bởi bên thứ ba: CSP `connect-src 'self' blob:`. Cần quyết định của owner và sửa R12.
4. **Tất cả 43 task trong `tasks.md` đang chưa tick** (ĐÃ XÁC MINH). Thêm 8 task mới (~29 h SUY LUẬN) vào một kế hoạch chưa có dòng code nào. Còn ~3 ngày build, nên bản đóng băng hôm nay phải kèm danh sách cắt phạm vi (mục 7).
5. **Rủi ro thiết kế mới do ghép kênh:** nói "ah" làm hàm và đầu rung, con trỏ nhảy đúng lúc xác nhận. Cần "cursor latch" (giữ vị trí trước onset). Chưa có số đo. Test 30 phút ở mục 8 đo cái này cùng độ chính xác lệnh và lệnh giả khi nói chuyện.

## 2. Các ánh xạ ứng viên và chi phí spec

| ID | Ánh xạ | Kênh | Chi phí spec (so với spec hiện tại) | Ghi chú |
|---|---|---|---|---|
| M1 | **Đầu = con trỏ; nguyên âm ngắn = lệnh rời rạc** (ví dụ owner) | đầu + giọng | R13 + R14 mới, ~23 sửa chữ, +8 task | **K2-P.** Tái dùng toàn bộ R1–R6 |
| M2 | Đầu + mở hàm/`jawOpen` xác nhận, không dùng giọng | đầu + mặt | R14 thay bằng "facial switch"; R1, R2, R3, R5 (≈55 tiêu chí đã viết) thành mã chết | Trái quyết định owner "vowels stay"; chỉ giữ làm kênh P1 dự phòng |
| M3 | Đầu chọn hướng, nguyên âm ngắn = "đi một bước" (ví dụ "đầu thẳng + ah = tiến") | đầu + giọng | Viết lại R4 (velocity theo bước), mất đơn vị pixel/giây | Đường vẽ thành bậc thang; nếu nói để giữ chuyển động thì quay lại phát âm kéo dài |
| M4 | M1 + 4 nguyên âm đẩy tinh (nudge) ≤1 s | đầu + giọng | M1 + R15 (≈4 tiêu chí) + 1 task; xung đột bảng nguyên âm→lệnh vì dùng hết 4 âm | P1, chỉ khi dư giờ (ý tưởng "C" của F2 vòng trước) |
| M5 | Vocal Joystick gốc nguyên bản | giọng | 0 | Đã bị loại (khàn họng, H2). Giữ code làm "Classic mode" P1 để kể dòng dõi |

**Lập luận cho M3 → bỏ (SUY LUẬN):** đường chéo và nét liền cần chuyển động liên tục. Bước rời rạc mỗi lần "ah" buộc nói lặp lại hàng chục lần cho một nét. Nếu thêm quy tắc "giữ ah để tiếp tục đi", đó là phát âm kéo dài và đem lại đúng cái đã bị loại.

## 3. Bản đồ yêu cầu (R1–R12) · giữ / sửa / nhãn lại / mới

K = giữ nguyên chữ và test. E = sửa chữ (extend). L = nhãn lại thành Classic mode P1, chữ giữ. N = mới.

| ID | Quyết định | Vì sao | Chữ mới (EARS, ngắn) |
|---|---|---|---|
| R1.1–1.9, 1.11–1.18 | K | Calibration 4 âm với 20 voiced frame (200 ms) vốn đã là âm ngắn. Phiên 20 s không đụng tới họng | — |
| R1.10 | E | Mỗi Sound_Class gán thêm một Command | "THE Calibration_Wizard SHALL assign each Sound_Class exactly one Command from {CONFIRM, CANCEL, NEXT_TOOL, NEXT_STYLE} and one Direction (Classic mode), and SHALL allow the user to reassign so that no Command is used twice." |
| R1.19 N | N | Neutral pose lấy trong đoạn silence 2 s (không tốn thêm giây) | "WHEN the silence segment is recorded, THE Calibration_Wizard SHALL also record the Neutral_Pose as the median Head_Sample over that segment." |
| R1.20 N | N | Camera cần đồng ý riêng | "IF no face is found in at least 80% of the silence segment, THEN THE Calibration_Wizard SHALL display the cause in text and SHALL not save the Neutral_Pose." (80% = initial) |
| R2 (1–9) | K | 4 nguyên âm lệnh phải tách nhau, quan trọng hơn trước | — |
| R3.1–3.8, 3.10, 3.11 | K | Pipeline âm thanh giữ nguyên | — |
| R3.9 | E | Chẩn đoán độ trễ đổi từ "đến khi velocity đúng hướng" sang "burst onset đến Command_Event" | "...THE harness SHALL report the time from each labelled segment start to the Command_Event of that segment, with miss counts." |
| R3.12 N | N | Độ trễ đầu | "THE Head_Pointer latency (camera frame time to cursor commit) SHALL have a 95th percentile of at most Head_Latency_Max_Ms (initial 120 ms; no measurement behind it)." |
| R3.13 N | N | Camera đứng | "IF no camera frame arrives for Camera_Stall_Timeout, THEN THE Web_App SHALL hold the cursor and SHALL display that camera input has stalled." |
| R4.1, 4.9, 4.10 | K | Frame_Energy, hiển thị, hysteresis dùng cho burst | — |
| R4.2–4.6 | L | Là đường velocity bằng giọng. Giữ code và property (P16–P20 vẫn đúng). Mặc định sản phẩm không nối velocity vào con trỏ | Thêm nhãn "[Classic mode, P1]" |
| R4.7 | E | Im lặng không sinh lệnh | "...THE Web_App SHALL produce zero Command_Events and zero cursor displacement for each Fixture." |
| R4.8 | E | Danh sách tham số quét thêm Min/Max_Burst_Ms, Pre_Silence_Ms; bỏ Speed_Range khỏi bản mặc định | "THE Confidence_Threshold, Gate_Margin, Min_Burst_Ms, Max_Burst_Ms and Pre_Silence_Ms SHALL be swept on Tuning_Takes and frozen before any Held_Out_Take is scored." |
| R5.1–5.3, 5.5–5.13, 5.16, 5.17 | K | Định dạng Fixture, round-trip, verdict, tách take | — |
| R5.4 | E | Loại 100 ms đầu quá lớn cho burst 200–300 ms | "...at least Onset_Exclusion_Ms (initial 100 ms for Classic Fixtures, 50 ms for burst Fixtures) after that segment's `start_ms`." |
| R5.14, 5.15 | E | Recorder nhắc burst ngắn: 12 burst/âm cho Tuning, 12 cho Held_Out, mỗi burst 0,3 s, cách ≥ 1,5 s | "THE Fixture_Recorder SHALL prompt burst segments of 300 ms..." (đếm đặt ở hàng "Owner takes" của design) |
| R5.18 N | N | Đo ở mức lệnh, không chỉ khung | "THE Evaluator SHALL report Command_Accuracy (Command_Events with the labelled class / labelled bursts) and the Spurious_Command_Rate (Command_Events outside any labelled burst per minute)." |
| R5.19 N | N | Fixture nói chuyện | "THE Fixture_Recorder SHALL record a 60 s read-aloud Fixture labelled `speech-negative`; THE Evaluator SHALL report Spurious_Command_Rate on it." |
| R6 (1–9) | K | Parity, gate verdict, Kiro hook | — |
| R7.1, 7.3, 7.5–7.7 | K | 3 màn hình, kẹp biên, hover | — |
| R7.2, 7.4 | E | Nguồn con trỏ có hai loại | "WHEN the cursor source is the Head_Pointer, THE Web_App SHALL set the cursor position to the pointer output clamped to the stage; WHILE the head pose is unchanged, THE Web_App SHALL keep the cursor position unchanged." |
| R7.8 | K | Không cần hiệu chỉnh lại khi chuyển màn | — |
| R8.1 | E | Selection_Event từ CONFIRM là chính; dwell là dự phòng | "THE Web_App SHALL raise one Selection_Event when a CONFIRM Command_Event occurs while a target is hovered, and, as a fallback, when the Dwell_Detector fires. Dwell for Stop Mic, Clear and Export SHALL be disabled when Command input is live." |
| R8.2–8.9 | K | Dwell reset, routing, ring, Stop Mic, next-screen | — |
| R9.1, 9.2, 9.10 | E (nợ D-18/19/20 + lệnh) | Pen_Mode switch và "bút theo gate" thay bằng máy trạng thái nét | Xem R9' ngay dưới bảng |
| R9.3–9.9, 9.11–9.13 | K | Vẽ đoạn, Undo, Clear, Freeze, Export PNG, trạng thái bút | — |
| R10.1–10.7 | K (P1) | Công thức Fitts độc lập nguồn input | — |
| R10.8, 10.9, 10.10 | E (P1) | Mốc Harada 1,64/1,17 bits/s là của joystick giọng; đầu + lệnh không so được | "...SHALL state that the reference values were measured with voice-only steering and are not a comparison for head pointing." |
| R11 (1–9) | K | Theme AA | Thêm cặp tương phản cho Camera_Indicator vào `CONTRAST_PAIRS` (không đổi chữ R11) |
| R12.1, 12.4, 12.6, 12.11, 12.12 | K | Tĩnh, không analytics, tự bắt đầu hiệu chỉnh, lưu chỉ Profile, thông báo | — |
| R12.2 | E | Cho phép tải model/wasm cùng origin trước khi mở camera; cấm mọi request ra ngoài kể cả telemetry | "...THE Playwright network log SHALL show no request to a non-same-origin host and no request that carries audio samples, video frames, landmarks, head poses, MFCC_Vectors, classes, Profile data, drawings or Trial logs. Same-origin static asset fetches before the start gesture are allowed." |
| R12.3 | E | MediaPipe có logger gửi ra ngoài | "THE Web_App SHALL serve the MediaPipe wasm and model from its own origin, and SHALL set a Content-Security-Policy with `connect-src 'self' blob:`." |
| R12.5 | E | Camera cùng cử chỉ | "...THE Web_App SHALL call `getUserMedia` for audio and video only after one pointer or switch gesture on the start control." |
| R12.7 | E | Camera_Indicator | "WHILE a camera stream is active, THE Web_App SHALL display a Camera_Indicator stating "Camera live" in text on every Screen." |
| R12.8 | E | Một stream camera cho cả app | "THE Web_App SHALL own one microphone stream, one camera stream and one audio context for the whole app." |
| R12.9 | E | Dừng camera | "WHEN Stop Mic is activated or the page closes, THE Web_App SHALL stop all microphone and camera tracks and close the audio context." |
| R12.10 | E | Từ chối/không có camera | "IF camera permission is denied or no camera exists, THEN THE Web_App SHALL display the cause and SHALL offer Classic mode if a Profile exists." |
| R12.13 N | N | Không lưu video | "THE Web_App SHALL keep camera frames and landmarks in memory only and SHALL store only the Neutral_Pose and pointer settings in the Profile." |
| R12.14 N | N | Thông báo telemetry nếu không chặn được | "THE Web_App SHALL display a notice that states whether the vision library's usage metrics are blocked." (xem rủi ro P-1, mục 6) |

### R9' (viết lại, gộp D-18/D-19/D-20 và lệnh) — đề xuất

- R9.1': "WHILE the Stroke_State is Idle, THE VoiceDraw SHALL hold the pen up and SHALL draw nothing (Move default, D-18)."
- R9.2': "WHEN a NEXT_TOOL Command_Event occurs, THE Voice_Studio SHALL set Armed_Tool to the next value of {none, freehand, line, circle} and SHALL show it as text."
- R9.3': "WHEN a CONFIRM Command_Event occurs, no target is hovered and Armed_Tool is freehand, THE VoiceDraw SHALL lower the pen at the Latched_Position; WHEN CONFIRM or CANCEL occurs while the pen is down, THE VoiceDraw SHALL lift the pen and SHALL record one Stroke."
- R9.4': "WHEN Armed_Tool is line or circle, the first CONFIRM SHALL set point A at the Latched_Position, the VoiceDraw SHALL show a live preview to the cursor, and the second CONFIRM SHALL commit one shape. CANCEL SHALL abort the pending shape."
- R9.5': "WHEN CANCEL occurs and the Stroke_State is Idle, THE VoiceDraw SHALL perform Undo of the most recent operation (a Stroke or a shape)."
- R9.6': "WHEN a NEXT_STYLE Command_Event occurs, THE VoiceDraw SHALL select the next preset colour; width is selected by a target (D-20)."
- Giữ nguyên R9.3–9.9 cũ (đoạn chỉ khi dịch chuyển, Stroke chỉ khi có đoạn khác 0, Undo n lần ra canvas trống, Clear, Freeze, Export, trạng thái bút).

### R13 Head pointer (P0) — mới

1. "WHEN the Head_Tracker is running, THE Head_Tracker SHALL deliver a Head_Sample {tMs, yawDeg, pitchDeg, faceFound} per camera frame, computed in the browser from the MediaPipe facial transformation matrix."
2. "THE Head_Pointer SHALL map (yaw, pitch) minus the Neutral_Pose to a stage position with a gain of Head_Gain_Px_Per_Deg (initial), a Dead_Zone_Deg (initial) and a One-Euro filter (initial parameters), and SHALL clamp it to the stage."
3. "FOR ALL pose sequences, the mapped position SHALL stay inside the stage (clamp property) and SHALL equal the stage centre for the Neutral_Pose."
4. "FOR ALL pose pairs whose difference is below Dead_Zone_Deg, the mapped position SHALL be identical (dead-zone property)."
5. "IF faceFound is false for longer than Face_Lost_Timeout_Ms, THEN THE Head_Pointer SHALL hold the last position, SHALL suppress CONFIRM Command_Events, and SHALL display that the face is not found."
6. "WHEN the user activates the Recentre target or turns the head out of the Rest_Zone_Deg for Rest_Hold_Ms, THE Head_Pointer SHALL freeze the cursor until the head returns, then SHALL re-anchor the Neutral_Pose." (P1, tương tự clutch/rest của F2 vòng trước)
7. "THE Web_App SHALL display yaw, pitch and faceFound as text on every Frame."
8. "THE Head_Pointer SHALL be a pure function of Head_Sample history, with no DOM access, and SHALL live in the DSP_Library."

### R14 Command bursts và fusion (P0) — mới

1. "A Burst SHALL begin when the Voice_Gate opens and end when it closes."
2. "WHEN a Burst ends with a voiced duration in [Min_Burst_Ms, Max_Burst_Ms], the gate had been closed for at least Pre_Silence_Ms before it began, and the mean Confidence is at least Confidence_Threshold, THE Command_Detector SHALL emit exactly one Command_Event whose class is the majority argmax class over the Burst's voiced Frames." (Min 120 ms, Max 600 ms, Pre_Silence 400 ms: tất cả initial)
3. "A Burst longer than Max_Burst_Ms SHALL emit no Command_Event." (chặn tiếng nói liên tục)
4. "AFTER a Command_Event, THE Command_Detector SHALL emit none for Refractory_Ms (initial 400 ms)."
5. "FOR ALL Frame sequences with the Voice_Gate closed throughout, THE Command_Detector SHALL emit zero Command_Events (silence property)."
6. "THE Profile SHALL map each Sound_Class to one Command; the mapping is a bijection (assignment property)."
7. "WHEN a Command_Event is emitted, THE Fusion SHALL return the Latched_Position, defined as the cursor position at Burst onset minus Latch_Lead_Ms (initial 100 ms; swept over {100, 150, 250} in the owner test), and SHALL hold the cursor there from Burst onset until Burst end plus Latch_Release_Ms (initial 100 ms)."
7a. "THE Fusion SHALL accept a CONFIRM Command_Event only if the cursor speed stayed below V_still (initial 40 px/s) during the 200 ms before Burst onset." (từ thách thức của K1)
8. "THE Web_App SHALL display the last Command_Event, the Burst state and the Spurious-lock state as text."
9. [P1] "WHERE the facial channel is enabled, THE Fusion SHALL accept CONFIRM only if `jawOpen` exceeded Jaw_Threshold during the Burst."
10. "THE Command_Detector SHALL be a pure function of FrameDecisions and SHALL live in the DSP_Library."
11. "A Command_Event SHALL carry {tMs, command, source} with source in {voice, mouth}; only the voice source is implemented in the frozen spec." (từ thách thức của K1)

Mọi tham số trong R13/R14 mang nhãn *initial*: không có số đo của dự án đứng sau. Spec phải ghi như vậy (evidence.md).

## 4. Bản đồ quyết định D-00…D-22

| D | Hiện tại | Trong thiết kế đa kênh | Chữ cần sửa |
|---|---|---|---|
| D-00 | ⏸ | Giữ | — |
| D-01 | ⏸ dwell chỉ khi im lặng | **Đổi vai.** Im lặng là trạng thái mặc định, nên điều kiện không còn lọc gì. CONFIRM là chọn chính, dwell là dự phòng và tắt cho Stop Mic/Clear/Export. H2 (3 đúng/10 nhầm) đo trên steering bằng giọng, không áp trực tiếp cho đầu | Sửa R8.1 như trên; P24 giữ |
| D-02 | ⏸ gate hai mức | Giữ, dùng để phát hiện burst | — |
| D-03 | ⏸ gate top-1 | Giữ, áp lên mean Confidence của burst | — |
| D-04 | ✏️ tốc độ cố định | **Hết đối tượng** cho mặc định (không còn velocity bằng giọng). Giữ cho Classic mode | Đánh dấu "Classic mode" |
| D-05 | ⏸ C1 | Giữ. Trọng tâm: vẽ có chủ đích bằng đầu + lệnh giọng ngắn | Sửa mô tả sản phẩm |
| D-06 | ⏸ ≤5 nút, 1366×768 | Giữ. Bớt nút nhờ NEXT_TOOL/NEXT_STYLE cuộn công cụ/màu bằng giọng | — |
| D-07 | ⏸ Stop Mic góc riêng 1,5 s | Giữ. Dừng cả camera | R12.9 |
| D-08 | thay bởi D-18 | — | — |
| D-09 | ⏸ Fitts hai số | P1; đổi cách so | R10.8–10.9 |
| D-10 | ⏸ Lantern | Giữ | — |
| D-11 | ⏸ 0 dependency runtime | **Đổi.** Dependency chạy đầu tiên: `@mediapipe/tasks-vision@1.2.3` (Apache-2.0, 31,4 MB unpacked, wasm xuất được từ `exports`). Cần 1 dòng biện minh (tech.md) và CSP | Sửa D-11, tech.md |
| D-12 | ⏸ DSP port | Giữ; thêm adapter camera cạnh worklet | — |
| D-13 | ⏸ Node replay | Giữ và mở rộng: replay `Head_Sample[]` từ JSON, không cần camera thật trong CI | — |
| D-14 | ⏸ RawFrame receivedAtMs | Giữ | — |
| D-15 | ⏸ | Không liên quan | — |
| D-16 | 🔒 cắt Fitts trước | Giữ và thêm dòng cắt (mục 7) | — |
| D-17 | ⏸ | Giữ (độc lập) | — |
| D-18 | 🔒 nét kết thúc sau 500 ms im lặng | **Đổi cơ chế kết thúc.** Im lặng là mặc định nên không thể kết thúc nét. Nét kết thúc bằng CONFIRM/CANCEL/ra khỏi canvas. Giữ: Move mặc định, công cụ theo từng nét, Undo một thao tác | Sửa D-18 |
| D-19 | 🔒 2 điểm, xem trước | Giữ. Khớp tự nhiên: CONFIRM đặt A, đầu di chuyển có xem trước, CONFIRM đặt B. Không còn bài toán "nghỉ thở khi đang xem trước" | — |
| D-20 | 🔒 bảng màu/độ dày | Giữ; thêm NEXT_STYLE cuộn màu | — |
| D-21 | 🔒 thiệp Halloween | Giữ | — |
| D-22 | 🔒 chạy H1–H3 | H1 giữ. H2, H3 hết đối tượng. Thay bằng bài test mục 8 | Thay H2/H3 |
| D-23 đề xuất | — | Phân công kênh: đầu = vị trí; giọng = lệnh rời rạc; mặt = P1 | Thẻ mới |
| D-24 đề xuất | — | Con trỏ theo **vị trí tương đối** (gain + One-Euro), không theo vận tốc. Lý do: dừng đầu là dừng con trỏ, tránh overshoot như H2 (ý của F2 vòng trước, SUY LUẬN) | Thẻ mới; đổi R7.2 như trên |
| D-25 đề xuất | — | Bảng nguyên âm→lệnh là dữ liệu trong Profile, gán lại được | Thẻ mới |
| D-26 đề xuất | — | Quyền riêng tư camera và telemetry MediaPipe (mục 6) | Thẻ mới, owner quyết |

## 5. Property và test

| Nhóm | Số | Ghi chú |
|---|---|---|
| Giữ nguyên | 37 | P1–P7, P11–P16 (gồm hysteresis), P17–P20 (đường velocity, nhãn Classic), P21–P24, P29–P33, P35–P45 |
| Giữ, chỉ đổi generator | 3 | P8, P9, P10 (Profile schema v2: thêm lệnh và Neutral_Pose; parser sẵn có từ chối schema cũ theo R1.17) |
| Đổi | 5 | P25, P26 (mode: thêm sự kiện camera/lệnh), P27 (bỏ nửa Pen_Mode vì D-18, giữ Freeze), P28 (bút theo gate → bút theo máy trạng thái), P34 (thêm Command_Accuracy, Spurious rate) |
| Mới | ~11 | Lệnh gán song ánh; burst hợp lệ → đúng 1 lệnh; burst > Max → 0 lệnh; thiếu Pre_Silence → 0 lệnh; refractory; gate đóng suốt → 0 lệnh; neutral → tâm màn hình; dead zone; kẹp biên + đơn điệu theo gain; latch giữ vị trí trong burst; face-lost → giữ vị trí + chặn CONFIRM; hình học Line/Circle hai điểm |

**File test vẫn đúng không sửa:** `packages/vj-dsp/test/{parity,constants,framer,energy,gaussian,separability,gates,runtime}*.test.ts` (không đổi vì `createFrameProcessor` và `FrameDecision` không đổi), `capture*`, `labelTrack*`, `verdict*`, `tuning*` (thêm tham số burst vào quét là phần mở rộng), `fitts*`, `apps/web/e2e/unit/{cursor,layout,dwell,contrast,themeImports}*.test.ts`, các test frameSource/stores. Test parity (≤1e-5) hoàn toàn không bị ảnh hưởng.
**Cần sửa:** `mode*`, `draw*`, `calibrationController*`, `evaluation*`, Playwright latency/silence/privacy specs.

## 6. Rủi ro mới phát sinh khi đọc spec và nguồn

| ID | Rủi ro | Nhãn | Bằng chứng | Xử lý đề xuất |
|---|---|---|---|---|
| P-1 | Thư viện Web gửi số liệu sử dụng về Google; xung đột R12.2–R12.4, `tech.md` ("no network call carrying audio-derived data"), AGENTS.md | ĐÃ XÁC MINH (ToS) / TRANH CÃI (hành vi cụ thể theo bản) | ToS cập nhật 7/4/2026: "MediaPipe Solution APIs also send metrics ... to Google", gồm "App ID and general characteristics of processed media"; input không gửi. Issue #6407: v1.2.2 POST mỗi 60 s tới `odml.pa.googleapis.com/v1/log`, không có cờ tắt (báo cáo của người dùng, chưa đọc mã). Bài của bên thứ ba (Zenn) đã chặn bằng CSP `connect-src 'self' blob:` ở v1.0.1, detection vẫn chạy; ToS có điều khoản "không can thiệp giám sát" và tác giả bài viết không xác định CSP có vi phạm hay không | CSP chặn + hiển thị thông báo (R12.14). Owner quyết D-26. Chưa mở mã nguồn v1.2.3 nên chưa biết đường gửi còn giống không |
| P-2 | Test mạng của Playwright (R12.2) sẽ thấy yêu cầu bị CSP chặn | CHƯA RÕ | Chưa chạy; có thể báo `requestfailed` hoặc lỗi console | Spec phải nói "không có request ra origin khác hoàn tất"; test đếm riêng yêu cầu bị chặn |
| P-3 | Gói 31,4 MB unpacked, nhưng chỉ cần `vision_wasm_internal.wasm` + `.task` (3,76 MB, theo vòng trước) | ĐÃ XÁC MINH (npm registry 30/11) | `unpackedSize` 31 398 574 B; `exports` có 4 file wasm/js | Copy đúng file cần vào `apps/web/public/`; đặt 1 dòng biện minh dependency |
| P-4 | Nói làm đầu/hàm rung, xác nhận lệch vị trí | GIẢ THUYẾT | Chưa đo; ý tưởng latch trước 150 ms từ F2 vòng trước (SUY LUẬN, chưa kiểm) | Test mục 8, khối A |
| P-5 | Nói chuyện tạo burst giả | GIẢ THUYẾT | Bộ phát hiện âm miệng ML đạt 0,31 FP/giờ trên lời nói nhưng cần 710 người huấn luyện (F2-C6 vòng trước, ĐÃ XÁC MINH); bộ của mình là luật đơn giản, chắc chắn kém hơn | Pre_Silence + Max_Burst + test đọc to 60 s |
| P-6 | Chromium fake camera cho CI | CHƯA RÕ | Chưa kiểm cờ `--use-file-for-fake-video-capture` | Dùng Node replay `Head_Sample[]` thay camera thật (D-13); e2e camera để P1 |
| P-7 | Chưa có dòng code nào, tất cả 43 task chưa tick | ĐÃ XÁC MINH | `tasks.md` | Cắt phạm vi, mục 7 |

## 7. Task: giữ, sửa, mới; ước lượng; spec tối thiểu đóng băng hôm nay

### 7.1 43 sub-task hiện có

| Nhóm | Số | Task |
|---|---|---|
| Giữ nguyên | 24 | 1.1, 2.2, 2.3, **3.1, 3.2**, 4.1, **4.2**, 5.3\*, 6.3\*, 7.1, 8.1, 9.3\*, 9.4\*, 10.3\*, 10.4\*, 11.1, 11.4\*, 12.1, 13.1, 13.5\*, 13.6\*, 14.1, 14.2, 14.4 |
| Sửa | 19 | 1.2, 1.3 (thêm stub), 2.1 (recorder burst), 5.1 (R1.10 + Profile v2 + Neutral_Pose), 5.2 + 6.2 (metric lệnh), 6.1 (P7 + lệnh), 7.2 + 8.2 (pha neutral), 9.1 + 10.1 (mode reducer), 9.2 + 10.2 (máy trạng thái nét, nợ D-18/19/20), 11.2, 11.3, 13.2, 13.3, 13.4\*, 14.3 |
| Mới | 8 | N1–N8 dưới đây |

(\* = P1 hoặc tùy chọn.) Gói "Giữ" gồm 3.1, 3.2, 4.2 vì thiết kế cộng thêm không đụng velocity/gate.

### 7.2 8 task mới

| Task | Loại | Nội dung | Giờ (SUY LUẬN) | Phụ thuộc |
|---|---|---|---|---|
| N1 | impl | `command.ts`: burst detector, vocabulary, refractory, Pre_Silence (vj-dsp) | 4 | 3.2 |
| N2 | test | Property: 1 burst → 1 lệnh; >Max → 0; im lặng → 0; refractory; gán song ánh | 3 | N1 stub |
| N3 | impl | `head.ts`: ma trận → yaw/pitch, neutral, dead zone, gain, One-Euro, face-lost (vj-dsp) | 4 | 1.2 |
| N4 | test | Property: neutral→tâm, dead zone, kẹp biên, đơn điệu, face-lost | 2 | N3 stub |
| N5 | impl | `apps/web/src/camera/`: `getUserMedia({video})` sau cử chỉ, MediaPipe FaceLandmarker (wasm+model cùng origin), CSP, watchdog, stop, nguồn mảng để replay | 8 | 1.3, 9.1 |
| N6 | test | Camera giả (deps), cùng origin, CSP, stop dừng track, Node replay | 3 | N5 stub |
| N7 | impl | `fusion.ts`: bộ đệm tư thế ~300 ms, latch, giữ trong burst | 3 | N1, N3 |
| N8 | test | Property: trong burst con trỏ đứng ở Latched_Position; vị trí khớp mẫu trước onset | 2 | N7 stub |
| Tổng | | | **29** | |

Cộng thêm 25% công sức cho 19 task sửa ≈ **+10–12 h** (SUY LUẬN). Con số tham chiếu duy nhất có sẵn: Codex ước ~20 h cho P0 cũ (BAO-CAO §7). Tổng mới ~60 h agent-giờ, không phải giờ người. Đường găng: N5 (camera + wasm + CSP).

### 7.3 Spec tối thiểu đóng băng hôm nay (30/11)

Đóng băng **giao diện và luật**, để **mặc định** cho owner test:

| Đóng băng hôm nay | Để mặc định theo kết quả test / tranh luận |
|---|---|
| R13, R14 (chữ như mục 3), tham số nhãn *initial* | Bảng nguyên âm→lệnh mặc định (dữ liệu Profile, gán lại được) |
| `Head_Sample`, `Command`, `Command_Event`, `Latched_Position` và chữ ký `createCommandDetector`, `createHeadPointer`, `createFusion` | Gain, dead zone, One-Euro, Latch_Lead_Ms, Min/Max_Burst_Ms, Pre_Silence_Ms |
| R9' (máy trạng thái nét) | Vị trí tương đối (D-24) so với vận tốc: mặc định vị trí; chỉ đổi nếu test mục 8 khối C trượt |
| R12 sửa (camera, CSP, telemetry) | Có bật kênh `jawOpen` hay không (P1) |
| Profile schema v2 | Classic mode (P1) |
| Cắt phạm vi bên dưới | |

**Cắt để vừa 3 ngày (đề xuất, theo thứ tự):** (1) Fitts: 5.3, 6.3, 9.3, 10.3, 13.4 và R10. (2) Mọi mục `*`. (3) Chế độ Rest/Recentre (R13.6), kênh `jawOpen` (R14.9), Classic mode. (4) Playwright camera (P-6). (5) Độ dày thứ hai và Circle theo thứ tự D-16 nếu vẫn trễ. **Không cắt:** parity, gate verdict, ledger, property tests, vì đó là bằng chứng dùng Kiro (tiêu chí Technological Implementation).

### 7.4 Kích thước sửa spec (SUY LUẬN, chưa chạy)

| Tài liệu | Phần việc | Ước lượng cho `vj-spec` |
|---|---|---|
| requirements.md | R13, R14, 26 tiêu chí mới + 23 sửa chữ + 5 nhãn + bảng Numbers | ~3 h |
| design.md | mục "Head pointer and command fusion", chữ ký, bảng tham số, Profile v2, sửa P25–P28, P34, +11 property, mục lỗi camera | ~3 h |
| tasks.md | 19 sửa, 8 mới, đồ thị phụ thuộc, bảng property | ~1,5 h |
| Sổ quyết định + steering | D-01, D-04, D-11, D-18, D-22 sửa; D-23…D-26 mới; `tech.md` dependency | ~1 h |
| **Tổng** | | **~8–9 h agent**, ~1 ngày nếu chạy tuần tự, ~3 h nếu chia 3 agent |

## 8. Khuyến nghị và test owner ≤ 30 phút

**Khuyến nghị (K2-P):** M1, thiết kế cộng thêm. Đầu điều khiển vị trí con trỏ. Nguyên âm ngắn (burst 120–600 ms, cô lập sau ≥400 ms im lặng) phát ra 4 lệnh: CONFIRM, CANCEL/UNDO, NEXT_TOOL, NEXT_STYLE. Con trỏ giữ tại vị trí trước onset trong lúc burst. Mặt/hàm là P1.
**Lý do (SUY LUẬN, có số đếm của spec):** (a) giữ 107/135 tiêu chí và 40/45 property, kể cả toàn bộ đường parity và verdict mà dự án dùng làm bằng chứng Kiro; (b) lệnh giọng 4 lớp bỏ nhu cầu nhiều nút dock (D-06) và khớp D-19: CONFIRM đặt điểm A, đầu kéo xem trước, CONFIRM đặt điểm B; (c) tổng thời gian phát âm có chủ ý chỉ vài giây mỗi phút, không nối với liều rung dây thanh của vòng trước. Bất đồng với ví dụ owner: "đầu thẳng + ah = tiến" (M3) không nên làm vì nét vẽ thành bậc thang, hoặc phải giữ âm kéo dài.

**Test 30 phút** (trang HTML trong `docs/experiments/`, không phải mã sản phẩm; dùng `vj-core.js` + MediaPipe + 2 bộ phát hiện tự viết; chặn kết nối ngoài bằng CSP):

| Khối | Việc | Phút | PASS | FAIL → hành động |
|---|---|---|---|---|
| 0 | Neutral 2 s + hiệu chỉnh 4 nguyên âm (đã có) | 5 | — | — |
| A | 40 burst có nhắc (10 mỗi âm, mỗi burst ≈0,3 s, cách 3 s), đầu giữ yên trên dấu chữ thập | 6 | ≥ 36/40 lệnh đúng lớp; p95 độ lệch con trỏ từ (onset − Latch_Lead) đến cuối burst: **có latch ≤ 10 px** (thử Latch_Lead 100/150/250, chọn nhỏ nhất đạt); báo thêm số khi tắt latch | <36/40 → đổi âm hoặc hạ Min_Burst; latch >10 px ở cả 3 mức → chuyển CONFIRM sang `jawOpen` (M2) |
| B | Đọc to 60 s văn bản tự nhiên + 60 s im lặng thở/gõ phím | 4 | ≤ 2 lệnh giả khi đọc; 0 lệnh giả khi im lặng/gõ | >2 → tăng Pre_Silence lên 600 ms; vẫn >2 → thêm xác nhận `jawOpen` |
| C | 10 mục tiêu 72 px: đầu trỏ + "ah" xác nhận; sau đó 10 mục tiêu với dwell 600 ms | 8 | ≥ 9/10 trúng trong ≤ 5 s/mục, 0 chọn nhầm; vị trí-tương-đối không overshoot (0 lần vượt quá >20 px rồi quay lại) | <9/10 → thử chế độ vận tốc (D-24 đổi) |
| D | Nghỉ 3 phút, đánh giá họng và cổ 0–10 trước/sau; khàn có/không | 4 | họng tăng ≤ 1, cổ ≤ 2, không khàn sau 15 phút | họng tăng ≥ 3 → giảm tần suất lệnh giọng, chuyển CONFIRM sang `jawOpen` |
| Tổng | | 27 | | |

Ngưỡng PASS là **đề xuất của K2**, không có nguồn ngoài (nhãn *proposed*). Tổng phát âm có chủ ý trong cả buổi ≈ 40×0,3 s + 10×0,3 s ≈ 15 s, so với ~5 phút liên tục làm khàn họng (dữ kiện dự án).

## 9. Sau tranh luận

Đã đọc `k1/{signals,challenges,findings}.md` và `k3/signals.md`. Chưa có file của m1, m2, f1, f2 (thử hai lần). Chi tiết ở `challenges.md`.

| Lập trường | K2 chấp nhận | K2 còn bác hoặc giữ ý kiến |
|---|---|---|
| K1-P (đầu = vị trí tương đối; âm ngắn = lệnh; chỉ nhận khi đầu yên; `jawOpen` dự phòng) | Gần trùng K2-P. Nhận: head-still gate (thêm R14.7a); giao diện `CommandSource` (R14.11); `Latch_Lead_Ms` mặc định 100 ms; con trỏ vị trí tương đối làm mặc định, chế độ vận tốc chỉ để so; camera tự host ~18,8 MB và CSP `'self'` + `'wasm-unsafe-eval'` | Bắn lệnh sau 2/3 khung kèm quy tắc loại > 600 ms tự mâu thuẫn (lệnh đã bắn không thu hồi). Hai gói `vj-fusion`/`vj-head` đòi sửa `structure.md`, `tech.md`, `gate.sh`: K2 đặt trong `vj-dsp`. `jawOpen` làm cơ chế bút xung đột với "ah" |
| K1 hiệu chỉnh bằng 5 burst × 250 ms thay vì 20 khung liền | Chấp nhận có điều kiện: chỉ đổi R1.4–R1.7, Glossary `Capture_Window` và P6 nếu khối A cho < 90% đúng với hiệu chỉnh 20 khung hiện có. Nếu không, bỏ (YAGNI) | — |
| K3-P (pop/tặc lưỡi hoặc há miệng bấm; âm ngắn là lệnh) | Đầu = con trỏ; nguyên âm ≤ 0,3 s làm lệnh; không dwell | Pop/tặc lưỡi ngang hàng với nguyên âm: thêm một chương DSP (~10 tiêu chí, 4 task), bộ phát hiện tự viết yếu hơn ML 88% P/R (F2-C6 vòng trước) |
| Ví dụ owner "đầu thẳng + ah = tiến" | Dùng nguyên âm ngắn; đầu cho vị trí | Chuyển động chốt (K1 và K2 cùng bác): nét thành bậc thang hoặc phải giữ âm |
| F2-prev "Nod & Chomp" | Latch trước onset; không dwell; nghỉ không phải là click | `jawOpen` làm kênh chính: trùng cử chỉ với "ah", cần speech lock |
| M1-prev "head + pop + mouth fallback" | Đầu = con trỏ | Dwell và pop tự viết làm chính |

**Khuyến nghị hợp nhất test:** chạy `k1` T1 (CPU) và T5 (họng) cùng khối A, B, C của K2 trong một buổi. T2/T4 của K1 trùng ~60% với khối A/B của K2. Hai khối riêng của K2: B (lệnh giả khi đọc to và gõ phím, chạy trước khi quyết bắn sớm hay cuối burst) và C (so vị trí-tương-đối với dwell).

## 10. Phụ lục bằng chứng

| ID | Claim | Nguồn | Nhãn |
|---|---|---|---|
| K2-C1 | `tasks.md` có 14 task cấp trên, 43 sub-task, tất cả `[ ]` | `.kiro/specs/vocal-joystick/tasks.md` (đọc 30/11/2026) | ĐÃ XÁC MINH |
| K2-C2 | requirements có 12 requirement, 135 tiêu chí (R1 18, R2 9, R3 11, R4 10, R5 17, R6 9, R7 8, R8 9, R9 13, R10 10, R11 9, R12 12); 45 property trong design | `requirements.md`, `design.md` (K2 đếm) | ĐÃ XÁC MINH (số đếm tay) |
| K2-C3 | R9 hiện là Pen_Mode + bút theo gate; design chưa có D-18…D-21; D-08 ghi "thay bằng D-18" và BAO-CAO §10 nói spec chỉ được sửa ở bước G4 | `requirements.md` R9, `08-quyet-dinh.md`, `BAO-CAO.md` | ĐÃ XÁC MINH |
| K2-C4 | `createFrameProcessor`, `FrameDecision`, `velocityOf`, `speedFromEnergy` có thể giữ nguyên khi thêm detector phía sau | `design.md` Components and Interfaces | SUY LUẬN (thiết kế K2) |
| K2-C5 | `@mediapipe/tasks-vision` mới nhất 1.2.3, Apache-2.0, unpacked 31 398 574 B, `exports` có wasm | https://registry.npmjs.org/@mediapipe/tasks-vision/latest (30/11/2026) | ĐÃ XÁC MINH |
| K2-C6 | ToS MediaPipe (cập nhật 7/4/2026): input không gửi; có gửi số liệu hiệu năng/sử dụng gồm App ID và đặc điểm chung của media; app tự chịu trách nhiệm xin đồng ý | https://developers.google.com/edge/mediapipe/legal/tos (30/11/2026) | ĐÃ XÁC MINH |
| K2-C7 | Báo cáo: v1.2.2 POST mỗi 60 s và khi đóng task tới `odml.pa.googleapis.com/v1/log`, không có cờ tắt | https://github.com/google-ai-edge/mediapipe/issues/6407 (30/11/2026) | TRANH CÃI (báo cáo người dùng, chưa đọc mã) |
| K2-C8 | Bên thứ ba chặn bằng CSP `connect-src 'self' blob:` ở v1.0.1, detection vẫn chạy; lo ngại về điều khoản "không can thiệp giám sát" | https://zenn.dev/surume1go/articles/92176f00db5f30 (30/11/2026; tiếng Nhật, đọc phần đầu) | TRANH CÃI (nguồn thứ cấp, bản cũ hơn) |
| K2-C9 | Mô hình burst + latch được F2 vòng trước đề xuất (đóng băng tại vị trí 150 ms trước khi hàm mở) | `PREV/f2/findings.md` §3 | ĐÃ XÁC MINH là đề xuất; hiệu quả là GIẢ THUYẾT |
| K2-C10 | Ước lượng giờ, kích thước sửa spec | K2 tự tính | SUY LUẬN |

## failures
- Chưa đọc mã nguồn `vision_bundle.mjs` v1.2.3, nên không xác nhận được logger telemetry còn tồn tại và gửi gì (K2-C7 chỉ là báo cáo).
- Không thấy trang Privacy Notice của npm; ToS đã mở trực tiếp.
- `goo.gle/mediapipe-privacy` và `ai.google.dev/.../tos` chuyển hướng sang origin khác nên không theo; đã mở `developers.google.com/.../tos` (một cuộc gọi riêng).
- Không chạy bất kỳ mã nào. Mọi con số giờ công và ngưỡng PASS là đề xuất, không phải số đo.
- Không phát hiện prompt injection trong các trang đã mở.
- Tại thời điểm viết chỉ có `k1` và `k3` (signals) trong `RUN/`; không liệt kê được thư mục (không có công cụ), chỉ thử đọc các tên đã biết. K1-C1 (độc lập) cũng ghi `packages/` và `apps/` không có mã, khớp K2-C1.
