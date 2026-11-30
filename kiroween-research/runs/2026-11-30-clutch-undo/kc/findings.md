# kc · Clutch/khoá/đặt lại tâm và Undo của app vẽ, đọc từ mã nguồn mở

Ngày đọc nguồn: 2026-11-30. Chỉ GET qua `raw.githubusercontent.com` và `api.github.com`. Không chạy, không cài mã. Công cụ đọc không trả số dòng, nên trích bằng **tên tệp + tên hàm/khoá**.

## 1. Tóm tắt (5 dòng)

1. Không dự án nào đọc được có "khoá con trỏ, quay lại nhìn, rồi mở khoá". Cái chung là **công tắc tạm dừng hiển thị trạng thái** (Tracky Mouse Start/Stop + F9, Gameface `toggle_active`, Talon `control mouse` / `control off`).
2. Cả Tracky Mouse lẫn Gameface đều **đặt lại mốc khi tiếp tục**: Tracky đưa con trỏ về giữa màn hình (`mouseNeedsInitPos`), Gameface bỏ qua `N_BUFFER = 100` vòng đầu mà vẫn cập nhật `prev_x/prev_y` nên không có bước nhảy. Đây là cơ chế lõi để "khoá rồi quay đầu lại" không làm con trỏ nhảy. Với con trỏ **tuyệt đối** của ta cần một bước tương đương: bù độ lệch (offset) lúc mở khoá (SUY LUẬN, §3).
3. Cử chỉ bật/tắt của Tracky Mouse là **giữ có thanh tiến trình**: nhắm hai mắt 2000 ms, tiến trình tăng/giảm cùng tốc độ, kèm âm quét `SleepSweep`. Mẫu này dùng lại được cho "giữ nguyên âm dài hơn lệnh ngắn" để tránh khoá nhầm.
4. Undo của Excalidraw và tldraw đều là **hai ngăn xếp (undo/redo), một mục = một thao tác người dùng đã hoàn tất**, không ghi từng khung kéo. Excalidraw chặn Undo khi đang vẽ/kéo dở; tldraw có mốc (`mark`) và `bailToMark` để quay về một điểm dài mà không bấm nhiều lần. Cả hai chưa có bằng chứng nào về xác nhận trước khi Undo.
5. Khuyến nghị: tách **Khoá** (đóng băng con trỏ, giữ nguyên bản xem trước) khỏi **Nghỉ** (huỷ bản xem trước, khoá lệnh); Undo = một hình, thêm dải lịch sử có "về mốc này" thay vì lặp `oo`. Mọi số là giá trị khởi đầu chưa đo.

## 2. Bảng chính

| Dự án · giấy phép | Cơ chế | Tên · mặc định | Tệp / hàm | Ý tưởng tái dùng cho ta |
|---|---|---|---|---|
| **Tracky Mouse** · MIT (kh đã xác minh LICENSE) | Công tắc `paused`. Nút Start/Stop và phím `F9` đều gọi `handleShortcut("toggle-tracking")`. Mặc định bắt đầu ở trạng thái **dừng**. | `startEnabled`=`false`; `F9` (không kèm Ctrl/Alt/Shift/Meta) | `core/src/settings.js` (`startEnabled`), `core/src/tracky-mouse.js` (`handleShortcut`, `handleKeydown`, `updateStartStopButton`) | Trạng thái dừng/chạy là một biến duy nhất, có nút văn bản "Start/Stop" + `aria-pressed`. Bắt đầu ở trạng thái an toàn (dừng). |
| Tracky Mouse | **Giữ để bật/tắt**: nhắm cả hai mắt. Tiến trình tăng `deltaTime/2000` khi nhắm, giảm cùng tốc độ khi mở. Phản hồi âm thanh liên tục. | `closeEyesToToggle`=`false`; `sleepGestureEyesClosedDuration`=2000 ms; `SleepSweep.effectStartFraction`=0,5; sóng sin, lọc thông thấp 800 Hz | `core/src/gestures.js` (`detectGestures`), `core/src/audio.js` (`SleepSweep.update`), `tracky-mouse.js` | Mẫu "giữ + vòng tiến trình + giảm dần khi thả sớm" cho lệnh Khoá. Âm quét báo tiến trình cho người không nhìn màn hình, đúng ca của chủ dự án khi đã quay đầu. |
| Tracky Mouse | **Tiếp tục = đặt lại mốc.** `updatePaused()` luôn đặt `mouseNeedsInitPos = true`; khung kế con trỏ về giữa màn hình. Có TODO "option to get preexisting mouse position". | — | `tracky-mouse.js` (`updatePaused`, khối `if (mouseNeedsInitPos)`) | Dạng tối thiểu của "đặt lại tâm". Ta không muốn về giữa; ta muốn **giữ vị trí đã khoá** (chính TODO của họ). |
| Tracky Mouse | Chống kích hoạt vô ý: lọc nháy mắt, ngưỡng có trễ. Giữ nút tới khi miệng khép. | `blinkRejectDuration`=100 ms; miệng `thresholdHigh/Low`=0,25/0,15; mắt 0,2/0,16; `mouseButtonUntilMouthCloses` | `core/src/gestures.js` (`detectBlinks`, `detectMouthOpen`) | Hysteresis hai ngưỡng cho mọi cổng vào/ra chế độ, để chế độ không nhấp nháy. |
| **Project Gameface** · Apache-2.0 | `MouseController.toggle_active()` → `set_active(not is_active)`. Khi bật lại: `delay_count = 0`; vòng lặp bỏ qua `N_BUFFER` vòng đầu **nhưng vẫn cập nhật `prev_x/prev_y`**, nên delta đầu tiên sau khi tiếp tục bằng 0. Mặc định bắt đầu dừng. | `N_BUFFER`=100; `auto_play`=`false`; `tick_interval_ms`=16 | `Windows/src/controllers/mouse_controller.py` (`set_active`, `toggle_active`, `main_loop`), `Windows/configs/default/cursor.json` | Quy tắc "tiếp tục không được tạo bước nhảy": cập nhật mốc trong lúc bỏ qua, không phải sau. Ta cũng cần reset bộ lọc One Euro lúc mở khoá. |
| Gameface | Chuyển động tương đối: `pyautogui.move(vel_x, vel_y)` từ vận tốc đã làm mượt. Vì vậy dừng rồi quay đầu lại **không** làm con trỏ OS nhảy: con trỏ ở lại chỗ cũ. | `spd_up/down/left/right`=40; `pointer_smooth`=6 | cùng tệp + `configs/default/cursor.json` | Đây là lý do chế độ tương đối có sẵn "khoá miễn phí": pause = nhấc chuột. |
| **Talon community** (script) · MIT (đọc LICENSE) · lõi Talon đóng nguồn | `control mouse` bật/tắt theo dõi; `control off` gọi `user.mouse_sleep`; `zoom mouse` bật/tắt kính lúp quanh con trỏ; `touch` click tại chỗ đồng thời đóng zoom/lưới. `mouse_sleep` **lưu trạng thái** các chế độ đang bật, tắt chúng, hiện lại con trỏ, dừng cuộn, **thả mọi nút kéo**; `mouse_wake` khôi phục đúng các chế độ đã lưu. | lệnh nói: `control mouse`, `control off`, `zoom mouse`, `touch`, `run calibration`; âm `pop` có tuỳ chọn `user.mouse_enable_pop_stops_drag` | `plugin/mouse/mouse.talon`, `plugin/mouse/mouse.py` (`mouse_sleep`, `mouse_wake`) | (a) Nghỉ = lưu trạng thái rồi tắt, đánh thức = khôi phục; (b) lệnh hành động dọn các chế độ phụ đang mở; (c) `zoom mouse` là câu trả lời có sẵn cho "nhìn xuống điểm đã khoá để chỉnh tinh". Chỉ dùng lại ý tưởng; lõi Talon không dùng được. |
| **eViacam** · GPL-3.0 (kh) → chỉ đọc ý tưởng | Vùng làm việc theo phần trăm (`Set{Left,Right,Top,Bottom}Percent`), có cả tương đối lẫn tuyệt đối, low-pass. | xem `kh/findings.md` | `wxutil/mousecontrol.cpp` (commit `a4032ed`) | Vùng làm việc có biên cho phép "thu hẹp dải" thay vì quay đầu hết cỡ. **Không** tìm được tính năng bật/tắt hay "wait time" trong lượt này (CHƯA RÕ). |
| **Excalidraw** · MIT (CHƯA RÕ: không mở LICENSE lượt này) | `History` có `undoStack` và `redoStack` (mảng `HistoryDelta`, **không thấy giới hạn độ dài** trong tệp). `record(delta)` bỏ delta rỗng, đẩy bản đảo ngược vào undo; **chỉ xoá redo khi delta có thay đổi phần tử** ("a simple click (unselect) could lead to losing all the redo entries"). `undo/redo` bỏ qua mục không tạo thay đổi nhìn thấy và lặp tới mục đầu tiên có thay đổi. | `CaptureUpdateAction.IMMEDIATELY / NEVER / EVENTUALLY`; `HistoryChangedEvent(isUndoStackEmpty, isRedoStackEmpty)`; phím `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y` | `packages/excalidraw/history.ts` (`History.record/undo/redo/perform`), `packages/excalidraw/actions/actionHistory.tsx`, `packages/element/src/store.ts` (`CaptureUpdateAction`) | (1) Một mục = một cập nhật `IMMEDIATELY`; tài liệu mã: dùng cho hầu hết cập nhật cục bộ "**except ephemerals such as dragging or resizing**". (2) Nút Undo/Redo `disabled` khi ngăn trống. (3) **Chặn Undo khi đang tương tác dở** (`multiElement`, `newElement`, `resizingElement`, `selectedElementsAreBeingDragged`, `editingTextElement`, `selectionElement`). (4) Lịch sử không bị ghi lại lần nữa khi chính Undo/Redo chạy (`CaptureUpdateAction.NEVER`). |
| **tldraw** · giấy phép CHƯA RÕ (không mở; chỉ đọc ý tưởng, không chép mã) | `HistoryManager` giữ `undos` và `redos`; mục là `diff` hoặc `stop` (mốc). Mọi thay đổi người dùng gộp vào `pendingDiff` cho tới khi có mốc. `undo()` hoàn tác **mọi thứ từ mốc gần nhất**. `bailToMark(id)` quay về một mốc mà **không** đẩy sang redo (dùng để huỷ thao tác dở). `squashToMark(id)` gộp nhiều bước thành một. Thay đổi mới ở chế độ `record` xoá redo; `record-preserveRedoStack` giữ redo. | `editor.markHistoryStoppingPoint(name)`; `history.batch(fn,{history:'record' / 'record-preserveRedoStack' / 'ignore'})`; `getNumUndos()`, `getNumRedos()` | `packages/editor/src/lib/editor/managers/HistoryManager/HistoryManager.ts`, `packages/editor/src/lib/editor/Editor.ts` (`markHistoryStoppingPoint`) | Mốc + `bailToMark` = "hủy xem trước" và "về mốc N" dùng cùng một cơ chế. `squashToMark` = gộp một chuỗi (ví dụ đổi công cụ + vẽ) thành một bước Undo. |

## 3. Khuyến nghị cụ thể

Phần này là **SUY LUẬN** từ các mẫu ở bảng 2. Chưa có phép đo nào trên máy chủ dự án.

### 3.1 Vì sao con trỏ tuyệt đối cần "khoá + bù offset"

`final-design.md` dùng góc đầu tuyệt đối (`YAW_RANGE_DEG` 22°). Muốn tới mép phải thì phải xoay ≥ 22°, lúc đó màn hình ra khỏi tầm nhìn (vấn đề 1 của chủ dự án). Hai dự án đọc được tránh vấn đề này bằng chuyển động tương đối + tạm dừng (như nhấc chuột). Giữ tuyệt đối thì cần phép tương đương nhấc chuột:

```
LOCK (đóng băng):   Lpos = pointer hiện tại; giữ nguyên bản xem trước A (nếu có)
UNLOCK:             offset = Lpos − map(headAngleNow)        // bù, không có bước nhảy
                    pointer = map(headAngle) + offset        // tiếp tục từ điểm đã khoá
                    reset One Euro (yaw, pitch); bỏ lệnh trong RESUME_GRACE_MS
                    kẹp offset để pointer luôn nằm trong canvas
```

`offset` chính là thứ Gameface làm bằng cách cập nhật `prev_x/prev_y` trong lúc bỏ qua, và Tracky làm bằng `mouseNeedsInitPos` (nhưng về giữa). Sau một lần mở khoá, dải với tới còn lại tính từ điểm khoá; có thể phải khoá lần nữa để đi tiếp (kiểu "nhấc chuột nhiều lần").

### 3.2 Máy trạng thái (thêm vào, không thay `Move → Armed → Preview`)

| Trạng thái | Nhìn thấy trên màn hình | Con trỏ | Lệnh nhận | Vào | Ra |
|---|---|---|---|---|---|
| **Theo dõi** (mặc định) | viền xanh, nhãn "ĐANG TRỎ" | theo đầu = `map(head)+offset` | `ah`, `ee`, `oo` ngắn | mở khoá xong | giữ nguyên âm dài (xem dưới), hoặc **tự đóng băng** khi \|yaw\| > `TURN_LOCK_DEG`=28° |
| **Đang giữ khoá** (tiến trình) | vòng tiến trình + âm quét tăng dần (mẫu `SleepSweep`) | vẫn theo đầu cho tới khi đủ | không | bắt đầu âm dài | đủ `CLUTCH_HOLD_MS` thì Khoá; thả sớm thì tiến trình **giảm cùng tốc độ** về 0 (mẫu Tracky) |
| **Khoá** | viền vàng, nhãn lớn "ĐÃ KHOÁ", con trỏ vẽ thành **vòng rỗng + ổ khoá**, bản xem trước A giữ nguyên | đứng yên tại `Lpos` | `ah` = đặt điểm **tại `Lpos`** rồi tự mở khoá; âm Khoá lần nữa hoặc nút "Mở khoá" = mở khoá không đặt; `oo` = huỷ preview (không đổi trạng thái khoá) | Đủ giữ, hoặc tự đóng băng do quay đầu | Mở khoá, hoặc vào Nghỉ |
| **Mở khoá** (≤ `RESUME_GRACE_MS`) | viền chuyển vàng→xanh | tính `offset`, reset lọc | không | lệnh mở khoá | hết `RESUME_GRACE_MS` → Theo dõi |
| **Nghỉ** (có sẵn) | viền xám | ẩn | không | giữ ngoài vùng 1 s / nút Tạm dừng | như thiết kế cũ |

Quy tắc kèm theo:
- **Khoá khác Nghỉ.** Nghỉ huỷ bản xem trước (thiết kế cũ); Khoá giữ A. Talon `mouse_sleep` thả mọi nút kéo vì "ngủ" nghĩa là bỏ việc đang làm, còn khoá của ta nghĩa là "tôi đang làm tiếp".
- **Không có chế độ ẩn.** Trạng thái Khoá có viền, nhãn, hình con trỏ riêng và còn nghe được (âm xác nhận khi vào/ra); đây là lý do phần mềm gốc có `aria-pressed` và nhãn Start/Stop thay vì chỉ đổi con trỏ.
- **Mọi khoá thoát được bằng hai đường độc lập:** âm Khoá lần nữa và nút "Mở khoá" bằng con trỏ/bàn phím (Tracky: nút + `F9`). Thêm phím tắt bàn phím (ví dụ `F9`, theo Tracky) cho dự phòng.
- **Khoá tự động khi quay quá ngưỡng** là một lưới an toàn, không thay cho lệnh có chủ ý: con trỏ đóng băng tại giá trị cuối trước khi quay, chứ không trượt ra mép.
- Lệnh `ah` ngắn khi đang Khoá đặt điểm ngay tại `Lpos`, nên nếu chủ dự án thấy con trỏ nằm đúng chỗ thì không cần mở khoá rồi lại nhắm.

### 3.3 Hằng số khởi đầu (đặt tên trong `C`, hiển thị trong bảng chỉnh)

| Hằng số | Giá trị | Căn cứ |
|---|---|---|
| `CLUTCH_HOLD_MS` | **700** | Phải lớn hơn `BURST_MAX_MS`=400 để không lẫn với lệnh ngắn. Tracky dùng 2000 ms cho mắt; giọng ngắn hơn để đỡ mỏi họng. SUY LUẬN, chưa đo. |
| `CLUTCH_PROGRESS_START_MS` | 250 | Sau nguyên âm ngắn thông thường, vòng tiến trình mới hiện, tránh nhấp nháy với lệnh ngắn (tương tự `effectStartFraction` 0,5 của Tracky). |
| tốc độ giảm tiến trình | bằng tốc độ tăng | Tracky `sleepGestureProgress` giảm `deltaTime/duration`. |
| `RESUME_GRACE_MS` | **200** | Gameface bỏ qua 100 vòng (mỗi vòng ngủ 1 ms, tức vào cỡ 0,1–0,2 s: SUY LUẬN từ mã, chưa chạy). |
| `UNLOCK_NEEDS_FACE_MS` | 300 | Chỉ mở khoá khi mặt hợp lệ ≥ 300 ms trong vùng làm việc, để `offset` tính trên pose ổn định. |
| ngưỡng tự đóng băng | `TURN_LOCK_DEG` 28° (đã có) | `PROMPT-v2.md` §A.1. Dùng cùng giá trị cho tự đóng băng và khoá lệnh, trễ 4° khi quay lại. |
| `ONE_EURO` lúc mở khoá | reset trạng thái bộ lọc | Gameface: mốc cũ không được rò vào delta đầu tiên. |

### 3.4 Undo: ngữ nghĩa đề xuất

| Câu hỏi | Đề xuất | Căn cứ |
|---|---|---|
| Một Undo xoá gì? | **Một hình đã lưu** (một mục = một thao tác hoàn tất; bản xem trước không tính). | Excalidraw `CaptureUpdateAction.IMMEDIATELY` "except ephemerals"; tldraw `pendingDiff` gộp tới mốc. |
| `oo` khi đang xem trước? | Huỷ xem trước (**không** đụng lịch sử). Khi rảnh mới xoá hình cuối. | Excalidraw `executeHistoryAction` chặn Undo khi `newElement`/`multiElement`; tldraw `bailToMark` huỷ không đẩy sang redo. |
| Đổi màu/cỡ, Khoá/Mở khoá có vào lịch sử không? | **Không** (là thiết lập công cụ, không phải nội dung). Nếu sau này muốn, gộp với hình kế tiếp. | Excalidraw: thay đổi chỉ ở `appState` không xoá redo; tldraw `squashToMark`. SUY LUẬN cho ta. |
| Lùi bao xa? | Không giới hạn trong phiên (số hình ≤ vài chục). | Cả `history.ts` lẫn `HistoryManager.ts` không có giới hạn độ dài trong tệp đã đọc. |
| Xoá "dài" thì sao? | **Dải lịch sử** (menu → "Lịch sử"): các ô nhỏ theo thứ tự vẽ, trỏ vào ô N rồi `ah` = "về mốc này" (xoá mọi hình sau N, một bước, có thể Redo). Thêm "Xoá hết" cần hai lần xác nhận. Không dùng lặp `oo` vì khoá 400 ms sau mỗi lệnh. | tldraw `bailToMark` / `squashToMark`. SUY LUẬN cho giao diện. |
| Redo? | **Có, chỉ bằng nút trên màn hình** (và mục trong menu). Không thêm âm. Redo chỉ xoá khi có hình mới được lưu, không xoá khi đổi màu/khoá. | Excalidraw `record`: "don't reset redo stack on local appState changes". Vocab ≤ 5 lệnh. |
| Xác nhận trước Undo? | **Không** cho một bước (vì có Redo). Chỉ có xác nhận cho "Xoá hết". | CHƯA RÕ: không tìm thấy bằng chứng nguồn mở về hộp xác nhận. Quy tắc này là thiết kế của ta. |
| Dấu hiệu rõ ràng? | Nút **Undo** cố định, hiện số hình còn lại, **mờ khi ngăn trống**; toast "Đã xoá hình 5" kèm nút Redo ~4 s. | Excalidraw `disabled={isUndoStackEmpty}` + `HistoryChangedEvent`. |

### 3.5 Bài thử chủ dự án (≤ 10 phút, cổng prototype n = 1, GIẢ THUYẾT)

Cần bản bench đã gắn Khoá. Mỗi phép có số đạt/trượt.

| Phút | Bài | Đạt | Trượt thì |
|---|---|---|---|
| 0–1 | Chuẩn bị: hiệu chỉnh, mở log. | — | — |
| 1–4 · **L1** | 10 lần: xoay phải ≥ 25° (màn hình ra khỏi tầm nhìn), giữ nguyên âm Khoá, quay lại nhìn màn hình, mở khoá. | ≥ 9/10 Khoá thành công trong ≤ 1,2 s từ lúc bắt đầu âm. Dịch con trỏ sau khi Khoá: ≤ 8 px (p95). **Bước nhảy lúc mở khoá** (khoảng cách con trỏ so với `Lpos` trong 300 ms đầu): ≤ 6 px (p95). | Giảm `CLUTCH_HOLD_MS` xuống 500 hoặc kiểm segment theo voiced run; nếu bước nhảy lớn, kiểm reset One Euro/`offset`. |
| 4–6 · **L2** | 8 bia 24 px ở mép phải: Khoá → quay lại nhìn → `ah` tại `Lpos` (hoặc mở khoá + nhắm). | ≥ 7/8 trúng. Trung vị từ lúc bắt đầu Khoá tới điểm đặt ≤ 6 s. | Nếu hay trượt, thử zoom quanh `Lpos` (kiểu Talon `zoom mouse`) trước khi chỉnh gain. |
| 6–7 · **L3** | Đọc to 60 giây (không dùng lệnh). | ≤ 1 Khoá nhầm. | Tăng `CLUTCH_HOLD_MS` hoặc buộc voiced-run ≥ 600 ms liên tục. |
| 7–9 · **U1** | Vẽ 5 hình, `oo` ba lần. Rồi vẽ hình thứ 6, vào Preview, `oo` một lần. | Sau ba `oo`: đúng 2 hình. Ở Preview: `oo` huỷ preview và **không xoá hình đã lưu** (5/5 lần thử). Bấm Redo: hình quay lại đúng 1 hình mỗi lần. | Đảo thứ tự ưu tiên `oo` (menu > preview > undo) như `final-design.md` §Huỷ. |
| 9–10 · **U2** | Mở Lịch sử, chọn ô số 2 từ 6 hình, `ah`. | Còn đúng 2 hình, thời gian ≤ 10 s, Redo đưa về 6. | Làm đơn giản dải lịch sử (hiện ≤ 8 ô). |

## 4. Phụ lục bằng chứng

| Nguồn (mở 2026-11-30) | Nội dung dùng | Nhãn |
|---|---|---|
| `https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/settings.js` | `startEnabled` (default `false`, comment "opposite, 'Start paused', might be clearer, especially if I add a 'pause' button"), `closeEyesToToggle` (default `false`, mô tả "holding both your eyes shut for a few seconds"). | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/gestures.js` | `detectGestures`: `sleepGestureProgress += deltaTime / sleepGestureEyesClosedDuration` khi hai mắt nhắm, `-=` khi mở; `sleepGestureTriggered` chỉ khi `s.closeEyesToToggle`. `blinkRejectDuration`=100; ngưỡng có trễ. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/tracky-mouse.js` | `sleepGestureEyesClosedDuration = 2000`; `paused`, `updatePaused` (đặt `mouseNeedsInitPos=true`), `handleShortcut("toggle-tracking")`, `F9`; khối `if (mouseNeedsInitPos)` đưa con trỏ về giữa; `cameraVideo` `ended`/`error` → tự dừng; hủy khi không có quyền camera thì dừng thay vì "chạy" không có luồng. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/audio.js` | `SleepSweep`: sóng sin, lọc thông thấp 800 Hz, `effectStartFraction`=0,5, `maxEffectDurationAfterGestureTrigger`=2,0 s. Chỉ đọc phần mở đầu của `update`. | ĐÃ XÁC MINH (một phần) |
| `https://raw.githubusercontent.com/google/project-gameface/main/Windows/src/controllers/mouse_controller.py` | `N_BUFFER=100`, `set_active`/`toggle_active`, `delay_count`, `main_loop` (đọc toàn bộ). Tiêu đề Apache-2.0. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/google/project-gameface/main/Windows/configs/default/cursor.json` | `auto_play=false`, `spd_*`=40, `pointer_smooth`=6, `tick_interval_ms`=16, `hold_trigger_ms`=500. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/talonhub/community/main/plugin/mouse/mouse.talon` và `mouse.py` | Lệnh `control mouse`, `control off`, `zoom mouse`, `touch`; `mouse_sleep` lưu trạng thái, tắt, thả kéo; `mouse_wake` khôi phục; `noise_trigger_pop` tuỳ chọn dừng kéo. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/talonhub/community/main/LICENSE` | MIT, "Copyright (c) 2021 Jeff Knaus, Ryan Hileman, Zach Dwiel, Michael Arntzenius, and others". Lõi Talon đóng nguồn, không có trong repo này. | ĐÃ XÁC MINH (repo community); lõi: SUY LUẬN từ cấu trúc repo (chỉ có `.talon`/`.py` kịch bản) |
| `https://raw.githubusercontent.com/excalidraw/excalidraw/master/packages/excalidraw/history.ts` | Toàn bộ `History`: hai ngăn xếp, `record`, `undo/redo/perform`, `HistoryChangedEvent`. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/excalidraw/excalidraw/master/packages/excalidraw/actions/actionHistory.tsx` | `executeHistoryAction` (danh sách trạng thái chặn), phím tắt, nút `disabled`. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/excalidraw/excalidraw/master/packages/element/src/store.ts` | `CaptureUpdateAction` và comment "except ephemerals such as dragging or resizing". Đọc theo đoạn khớp `EVENTUALLY`. | ĐÃ XÁC MINH (một phần) |
| `https://raw.githubusercontent.com/tldraw/tldraw/main/packages/editor/src/lib/editor/managers/HistoryManager/HistoryManager.ts` | Toàn bộ: `pendingDiff`, `_mark`, `_undo`, `redo`, `bail`, `bailToMark`, `squashToMark`, trạng thái ghi `recording / recordingPreserveRedoStack / paused`. | ĐÃ XÁC MINH |
| `https://raw.githubusercontent.com/tldraw/tldraw/main/packages/editor/src/lib/editor/Editor.ts` | `markHistoryStoppingPoint` (comment: "Creating a mark will clear any redos"), `squashToMark`. Đọc theo đoạn khớp. | ĐÃ XÁC MINH (một phần) |
| `ROOT/kiroween-research/runs/2026-11-30-filter-tuning/kh/findings.md`, `ROOT/.../multimodal-vj/r2/final-design.md`, `ROOT/docs/experiments/h4/PROMPT-v2.md` | `TURN_LOCK_DEG` 28, hằng `YAW_RANGE_DEG` 22, quy tắc Nghỉ/đặt lại tâm hiện tại, `BURST_MAX_MS` 400, kết quả Tracky/Gameface/eViacam đã có. | ĐÃ XÁC MINH (đọc tệp) |

## 5. Thất bại và phần chưa kiểm

- **eViacam:** không tìm thấy mã bật/tắt hay "wait time". Hai đường dẫn đoán (`src/configmanager.cpp`) trả 404; `api.github.com/search/code` trả 401 (cần đăng nhập). Chỉ có dữ liệu `mousecontrol` của kh. CHƯA RÕ.
- **Gameface:** không tìm thấy cử chỉ hay phím nào gọi `toggle_active` (đoán `page_select_gestures.py` → 404; `README.md` không chứa "Pause"). Biết hàm có tồn tại, chưa biết người dùng kích hoạt thế nào. Cũng chưa tìm thấy "reset cursor to centre" trong Gameface; `mouse_bindings.json` mặc định rỗng (`{}`).
- **Camera Mouse, Apple Head Pointer, Windows Eye Control:** không thử trong lượt này (kh đã báo không mở được). CHƯA RÕ.
- **Giấy phép Excalidraw/tldraw:** không mở LICENSE. Tldraw: chỉ đọc ý tưởng, không chép mã, cho tới khi kiểm. Tracky Mouse (MIT) và Talon community (MIT) đã xác nhận (kh cho Tracky).
- **Số dòng:** công cụ không trả; trích theo tên hàm/khoá.
- **Excalidraw:** không tìm thấy mã gộp thao tác kéo trong `App.tsx` (tìm `history.undo` không khớp); kết luận "một mục = một cập nhật IMMEDIATELY, kéo là ephemeral" dựa trên comment trong `store.ts`, không dựa trên đọc `pointerUp`. Không có bằng chứng về hộp xác nhận khi Undo hoặc về "xoá hết" của họ.
- **`SleepSweep.update`:** chỉ đọc phần mở đầu (trước `effectStartFraction`); không biết đường cong cao độ cụ thể.
- **Gameface 0,1–0,2 s** cho `RESUME_GRACE_MS` là suy ra từ số vòng lặp và `time.sleep(0.001)`, chưa chạy mã.
- **Mọi hằng số §3.3 và bài thử §3.5** là đề xuất, chưa đo trên laptop chủ dự án (n = 1). Chưa kiểm xem `ah`/`ee`/`oo` + âm Khoá dài có làm mỏi họng hơn các lệnh ngắn.
- **Không tìm được tệp `signals.md` của agent khác** ở các đường dẫn đoán (`ka`, `kb`, `ku`); thư mục lệnh liệt kê không dùng được trong công cụ có sẵn. Thách thức viết nhắm vào `final-design.md` thay vì vào tuyên bố của đồng nghiệp.
- Hai lần thử nạp `steering::evidence` bị lỗi quyền, nên nhãn bằng chứng theo bản liệt kê trong `common-rules`.
- Không thấy chỉ thị nhúng nào trong các trang đã mở. Không đọc tệp kết quả lưu trong thư mục phiên (`~/.kiro/...`).
