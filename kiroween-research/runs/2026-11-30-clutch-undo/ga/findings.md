# GA findings — UX phản hồi trực tiếp ("máy đang nghe", khoá/clutch, Nghỉ giọng, undo) · 30/11/2026

## Tóm tắt 5 dòng
1. Giao diện H4 v3 hiện có khung Excalidraw-like tốt (`PROMPT-v3-ui.md`, token Lantern) nhưng **mù trạng thái ở 4 chỗ**: `#listen` ẩn phân bố lớp `ah/ee/oo` và gợi ý sửa khi bị loại; không có hình thái **Khoá/Neo**; Nghỉ giọng thiếu nhãn pha quanh con trỏ; và Undo không có xem trước hay dải lịch sử.
2. **Máy đang nghe (`#listen`, 280 px):** nâng lên 3 tầng — nhãn lớn + `%` độ tin cậy + viền hình dạng; 3 thanh lớp `ah/ee/oo` (`A.cls.post`) có vạch `0,75` và cờ `d²`; ticker 3 sự kiện gần nhất (kiểu Talon HUD `HeadUpEventLog`) kèm **gợi ý sửa lỗi cụ thể** ngay cả trong bước dạy âm 0/5 và hiển thị SFM tương đối (`M` vs nền `B`).
3. **Khoá/Clutch & Nghỉ giọng (`#ov`):** tách rạch ròi `KHÓA` (vòng kép amber + ổ khoá tại neo `Lpos`, **giữ A**, gắn **kim vector hướng đầu ≤ 48 px** ngay tại neo để chứng minh camera sống mà không đánh lừa vị trí sau nhả như bóng ma toàn màn hình) khỏi `NGHỈ` (vòng rỗng ash, huỷ A). Nghỉ giọng hiển thị 4 pha mở–khép hàm và flash `VETO: Có tiếng` ngay tại con trỏ.
4. **Undo (`#historyStrip`, góc dưới-trái trên `#hud`):** đặt dải 5 chip hình gần nhất theo mẫu Excalidraw/tldraw (được `floatingRects()` tự tránh), **tô sáng nét đứt đỏ `#FF7A7A` trực tiếp trên `#ov`** mọi hình sắp mất khi hover nút Undo hoặc chip `#k`, kèm **thanh đếm ngược nối chuỗi `UNDO_CHAIN_MS = 3000 ms` không tự xoá** sau `oo` và đường xác nhận 1 lần cho "xoá dài".
5. **Tiếp cận & quy tắc dự án:** giữ 100% token Lantern (tương phản ≥ 4,5:1 văn bản, ≥ 3:1 đồ hoạ theo WCAG 1.4.11), luôn ghép **chữ + hình dạng/nét + màu** (WCAG 1.4.1), **tuyệt đối không phát âm thanh loa** vì mic tắt AEC (`DESIGN-SYSTEM.md`), và chỉ dùng một vùng `role="status" aria-live="polite"` cho sự kiện rời rạc (WCAG 4.1.3 / ARIA22).

---

## Bảng chính — Bằng chứng tham chiếu cho UI/UX

| Nguồn | Cơ chế UX đã mở & xác minh | Nhãn | Áp dụng cho Vocal Joystick / H4 |
|---|---|---|---|
| **Talon HUD** (`chaosparrot/talon_hud`, `README.md`, `CUSTOMIZATION.md`, `widgets/eventlog.py`, `cursortracker.py`) | `HeadUpEventLog`: hiển thị lịch sử lệnh gần nhất kiểu FPS HUD, tự ẩn theo `ttl_duration_seconds = 9`, có nút `Keep alive` / `Lock entries` / `Clear logs`, tách kiểu `command` / `warning` (kể cả `rejected_commands`) / `error` / `success`; `StatusBar` luôn thể hiện chế độ `sleep` bằng đổi diện mạo toàn thanh. | **ĐÃ XÁC MINH** (mã nguồn & README GitHub) | Dùng mẫu ticker 3 dòng có TTL (12 s) trong `#listen` để vừa hiện lệnh vừa hiện lý do bị từ chối dạng `warning`/`error`, có nút xoá/đóng băng trong tab Tín hiệu; đổi toàn diện mạo pill/con trỏ khi Khoá/Nghỉ. |
| **Apple Voice Control, Head Pointer & Dwell** (`support.apple.com/guide/mac-help/use-voice-control-commands-mh40719/mac`, `use-head-pointer-mchlb2d4782b/mac`, `use-dwell-mchl437b47b0/mac`, `change-pointer-control-settings-accessibility-unac899/mac`) | Voice Control tách `Stop listening`/`Start listening`, có `Show hints` (gợi ý lệnh gần đúng), `Show grid`/`Show numbers` làm neo thị giác; Head Pointer tách `Relative to head` vs `When facing screen edges`, báo đèn camera, tự tạm dừng khi chuột/trackpad di chuyển, `Recalibrate` đếm 3 đưa về giữa; Dwell vẽ **vòng đếm ngược cạn dần quanh con trỏ** cho mọi thao tác. | **ĐÃ XÁC MINH** (trang hướng dẫn Apple) | Tách rõ **Khoá** (neo tại chỗ) với **Nghỉ** và **Đặt lại tâm**; dùng vòng đếm ngược quanh con trỏ cho tiến trình giữ yên (`Reanchor` / Nghỉ giọng), có chữ gợi ý sửa thay cho im lặng khi bị loại. |
| **Nuance Dragon** (`nuance.com/.../options_dialog_view_tab.htm` — DragonBar & Results Box) | `DragonBar` luôn hiện trạng thái mic; `Results Box` có tuỳ chọn **Anchor** (ghim cố định hoặc nổi gần vùng làm việc), **Show preliminary results** (hiện dự đoán tạm trước khi chốt kết quả cuối), **Beep after recognition**, **Auto-hide delay**. | **ĐÃ XÁC MINH** (trang tài liệu Nuance) | Giữ `#listen` ghim cố định ở góc trên-phải (hoặc thu gọn thành pill); hiện **nhãn tạm đoán** trong lúc burst đang chạy riêng biệt với **kết quả chốt/loại** (khớp đề xuất CD); **bỏ Beep** vì xung đột quy tắc `AEC off`. |
| **Excalidraw** (`packages/excalidraw/components/footer/Footer.tsx`, `actions/actionHistory.tsx`, `components/Toast.tsx`) | `UndoRedoActions` đặt ở **góc dưới-trái** canvas (`footer-left`), giữ hiển thị cả trong Zen Mode; nút Undo đọc `isUndoStackEmpty` để `disabled`; `executeHistoryAction` **chặn Undo khi đang vẽ dở** (`newElement`, `multiElement`, `hasPendingGesture()`); `Toast` hỗ trợ `duration` + `action` nút bấm phụ. | **ĐÃ XÁC MINH** (mã nguồn MIT GitHub) | Đặt `#historyStrip` ở **góc dưới-trái** ngay trên `#hud`; vô hiệu hoá nút Undo khi rỗng hoặc khi đang có `Menu`/`Preview` (hoặc đổi nhãn rõ sang `Huỷ xem trước`); dùng banner/toast nối chuỗi sau `oo`. |
| **tldraw** (`DefaultQuickActionsContent.tsx`, `HistoryManager.ts`) | `DefaultQuickActions` nhóm Undo/Redo/Delete ở góc cố định; `HistoryManager` gom thao tác tới `mark`, có `bailToMark` (huỷ thao tác dở không đẩy redo) và `history: 'ignore'` cho di chuyển con trỏ. | **ĐÃ XÁC MINH** (mã nguồn GitHub) | Mọi thay đổi tạm (`Preview(A)`, `Menu`, `Locked`) không ghi vào lịch sử hình; chip trên `#historyStrip` ánh xạ thẳng tới chỉ số mảng `D.shapes` để "về mốc #k" trong 1 xác nhận. |
| **W3C WCAG 2.2** (`status-messages.html` SC 4.1.3, `ARIA22`, `use-of-color.html` SC 1.4.1, `non-text-contrast.html` SC 1.4.11) & **Lantern** (`DESIGN-SYSTEM.md`) | **SC 4.1.3 / ARIA22:** `role="status"` mặc định `aria-live="polite"` + `aria-atomic="true"`, thông báo không cướp focus và không đọc liên tục; **SC 1.4.1:** màu không bao giờ là phương tiện duy nhất; **SC 1.4.11:** thành phần UI & đồ hoạ trạng thái ≥ 3:1; **Lantern §1, §6, §8:** **không earcon loa (AEC off)**, chỉ đọc sự kiện rời rạc. | **ĐÃ XÁC MINH** (tài liệu W3C & tệp repo) | 100% trạng thái dùng cặp **màu Lantern + nét vẽ (liền/đứt/kép) + chữ/glyph**; 1 vùng `#srStatus` ẩn chỉ báo sự kiện rời rạc; mọi phản hồi thuần thị giác. |
| **H4 v3 hiện hành** (`docs/experiments/h4/{index.html,style.css,app.js,tests.js}`) | `#listen` đã có `#hearBox`, `lvlBar`, `yinBar`, `hearSfm`, nhưng **chưa vẽ `A.cls.post` và `d²`**, chưa có ticker lịch sử lệnh/loại, `flashHear()` mới chỉ dùng trong test; `floatingRects()` lấy mọi `.fl` trừ `#drawer` để né khi đặt bia T3/R. | **ĐÃ XÁC MINH** (đọc mã nguồn) | Mọi panel nổi mới (như `#historyStrip`) **bắt buộc mang `class="fl"`** để `floatingRects()` tự chừa vùng đặt bia; giữ nguyên CSS token Lantern và bố cục `PROMPT-v3-ui.md`. |

---

## Đặc tả giao diện (UI Spec trên layout `PROMPT-v3-ui.md`)

### 1. Sơ đồ đặt chỗ & Fit màn hình (`1366×768`, `1920×1080`, `≤ 1100 px`)

Giữ nguyên cấu trúc full-viewport của `PROMPT-v3-ui.md` (`html, body { height: 100%; overflow: hidden; }`), mọi panel nổi mang `class="fl"` và chỉ dùng biến màu Lantern trong `style.css`:

| Vùng trên viewport | Thành phần | Kích thước & neo toạ độ | Quy tắc không chồng lấn & Responsive |
|---|---|---|---|
| **Nền toàn màn hình** (`z: 0`, `90`) | `#ink` (nét đã vẽ) · `#ov` (con trỏ, neo, vector đầu, xem trước xoá, preview A→B) | `inset: 0; 100% × 100%` | Đổi kích thước cùng viewport; `floatingRects()` tự động trừ mọi `.fl` khi đặt bia T3/R. |
| **Trên-giữa** (`z: 20`) | `#toolbar` (pill công cụ) | `top: 12px`, `height: 64px`, `width: max-content`, căn giữa giữa `--tb-l` và `--tb-r` | Thêm 1 nút **Khoá con trỏ** (`data-id="dock:lock"`, `F9`) cạnh `Undo` / `PNG` với hint `nút / F9`; trên `≤ 1060 px` ẩn `.hint`, chỉ giữ icon + nhãn. |
| **Trên-trái** (`z: 20`) | `#ctl` (Start/Pause/Stop/Recenter/JSON, `Có tiếng ↔ Nghỉ giọng`, 4 chip, `#stateMsg`, `#sysStatus`) | `top: var(--ctl-top); left: 12px; width: 244px` | Giữ nguyên theo `style.css` (`1340+` cùng hàng toolbar; `1101–1339` dưới toolbar). |
| **Trên-phải** (`z: 20`) | `#listen` ("Máy đang nghe", thu gọn được) | `top: var(--listen-top); right: var(--right-inset); width: 280px` | Khi `#drawer` mở (`1101+`), tự dịch sang trái `#drawer`. Trên `≤ 1100 px` thu gọn thành 1 pill `Máy đang nghe: [nhãn · %]` để không che canvas. Tổng chiều cao tối đa `≤ 340 px` ở `768 px` (không chạm `#hud`/`#drawer`). |
| **Phải** (`z: 30`) | `#drawer` (`Kiểm thử · Tinh chỉnh · Tín hiệu`) | `width: clamp(300px, 26vw, 380px); height: calc(100vh - 24px)` | `overflow-y: auto` trong `.dbody`; mở/đóng bằng nút và phím `D`; `≤ 1100 px` thành overlay. |
| **Dưới-trái** (`z: 20`) | **`#historyStrip` (MỚI, `class="fl"`)** đặt ngay trên `#hud` | `bottom: 50px; left: 12px; width: 232px` (= `--hud-w`), `max-height: 170px` | Nằm hoàn toàn bên trái `--bn-l: 256px` nên **không bao giờ chạm `#banner`** hay `#calCard`; cách đáy `#ctl` > 260 px ở `768 px`. Trên `≤ 1100 px` hoặc `max-height: 700px`, thu gọn chỉ giữ hàng nút `Hoàn tác (N)` + `Xóa nhiều` (ẩn 5 chip). |
| **Dưới-trái đáy** (`z: 20`) | `#hud` (tải giọng 120 s) | `bottom: 12px; left: 12px; width: 232px; height: ~30px` | Giữ nguyên `style.css:282`; khi cảnh báo dùng nền amber + viền 2 px + biểu tượng vuông. |
| **Dưới-giữa** (`z: 20`) | `#banner` (chỉ hiện khi chạy bài thử) | `bottom: 12px`, `left: 256px`, `right: var(--bn-r)`, `max-width: 640px` | Giữ nguyên `style.css:267`. |
| **Giữa tự do / Con trỏ** (`z: 40, 60`) | `#calBanner`, `#calCard`, `#menu` | Giữa vùng trống / cạnh con trỏ `±28 px` | `#menu` thêm ô **Khoá con trỏ** (`menu:lock`, `≥ 72×72 px`) và ô **Xóa nhiều** (`menu:undoMulti`, chỉ bật khi `D.shapes.length > 1`) nếu còn slot trong lưới 3 cột (12 ô = 3×4 đối xứng!). |
| **Ẩn trực quan** | `#srStatus` (`role="status" aria-live="polite" aria-atomic="true"`), `#srAlert` (`role="alert"`) | `.sr-only` (1×1 px clip) | Đã mount sẵn trong DOM từ lúc tải trang (WCAG ARIA22). |

---

### 2. Đặc tả "Máy đang nghe" (`#listen`) — Hiện trạng âm thanh & Lý do từ chối

Mục tiêu: người dùng nhìn 1 cái là phân biệt được **(a) Mic đang nghe gì ngay lúc này**, **(b) Lớp `ah/ee/oo` đang nghiêng về đâu & bao nhiêu %**, và **(c) Lệnh vừa rồi được nhận hay bị chặn vì sao + sửa thế nào**.

#### A. Cấu trúc 4 khối trong `#listen` (rộng 280 px)
1. **Header (`.lh`):** Tiêu đề `Máy đang nghe` + `#stateInd` pill (`Sẵn sàng` · moss / `Khoá` · amber / `Hàm câm` · class-up / `Nghỉ` · ash) + nút thu gọn (`#listenToggle`).
   - Khi thu gọn thành pill (hoặc ở màn hình `≤ 1100 px`): hiện ngay **`Máy đang nghe · [nhãn hiện tại]`** (ví dụ `Máy đang nghe · ah 91%`) để không mù trạng thái ngay cả khi thu thẻ.
2. **Hộp nhãn lớn & độ tin cậy (`#hearBox` + `#clsMeters`):**
   - **Dòng chính (`#hear` + `#hearConf`):**
     - Im lặng (`!gateOpen`): `· im lặng` · `—` (viền `2px solid --vj-border`).
     - Có năng lượng nhưng không cao độ (`gateOpen && !voicedNow`): `~ tiếng ồn` · `SFM 0.74` · phụ đề `Ồn nền (mưa/quạt/gõ phím)` (viền `2px dashed --vj-state-warn`).
     - Chưa hiệu chỉnh âm (`!soundReady`): `có tiếng` · `YIN 0.91` · phụ đề `Chưa có mẫu âm (làm Tab 0)`.
     - Đang nghe tiếng có cao độ (`voicedNow && soundReady`, lấy 2/3 hoặc 5 hop gần nhất giống CD đề xuất): **`ah · 91%`** (cỡ 24–28 px, mono cho số `%`, kèm tag `tạm đoán` nhỏ khi burst chưa đóng; khi burst vừa quyết định trong 1,5 s thì flash `✓ ah · ĐÃ NHẬN` nền moss hoặc `✗ ah · BỊ LOẠI` nền blood + ký hiệu `✓`/`✗`).
   - **3 thanh từng lớp (`#clsMeters`):** 3 cột bằng nhau (`ah`, `ee`, `oo`) nằm ngay dưới `#hearCap`:
     - Mỗi cột: nhãn (`ah`) + `%` (`91%`) + thanh cao `6 px` có **vạch ngưỡng `75%`** (`MEAN_POSTERIOR_MIN = 0.75`).
     - Nếu `d²_k > D2_FACTOR × d2p95[k]`: thanh đổi sang kiểu gạch sọc/viền đứt amber + nhãn **`! lạ`** (`unknown-d2`), giúp user thấy ngay *"máy đoán `ah` 82% nhưng âm này phát âm khác xa mẫu đã dạy (`d² = 2.1×`)"*.
   - Trong **Chế độ Nghỉ giọng (`S.mode === 'rest'`)**: `#hearBox` hiện `Nghỉ giọng · Mic chỉ chặn nói` (nếu có 3 hop voiced `≥ +3 dB, YIN ≥ 0.72` thì nháy viền blood `⚠ Phát hiện tiếng nói — đang chặn hàm`).
3. **Lưới Camera + Thanh đo (`#lgrid`):**
   - Trái: khung webcam lật gương `120×90` + pill góc dưới (`Có mặt` / `Mất mặt` / `Mặt quá nhỏ (IOD)`).
   - Phải:
     - **Mức âm:** `−34 dB (+9 dB)` · thanh có vạch chấm `sàn` và vạch đậm `mở (+8 dB)`.
     - **Cao độ YIN:** `0.89 · ~145 Hz` · thanh có vạch giữ (`0.72`) và vạch mở (`0.82`).
     - **Phổ SFM:** `SFM 0.38 · nền 0.71` (khi áp dụng SFM tương đối `M vs B − 0.10`, ghi rõ `ngưỡng < 0.61`; nếu nền chưa đủ mẫu thì ghi `SFM 0.38 · chưa đủ nền`).
4. **Ticker 3 sự kiện gần nhất (`#listenTicker`):**
   - Thay `#lastCmd` + `#lastRej` bằng danh sách cố định tối đa **3 dòng** (mới nhất ở trên, TTL `12 s` giảm độ đục sang `muted`, không tự xoá biến mất hẳn dòng mới nhất để user luôn đọc kịp lý do vừa bị từ chối):
     - Dòng nhận: **`✓ ah (92%) → đặt điểm A · 95 ms`** (icon `✓`, chữ moss).
     - Dòng từ chối: **`✗ ah · Quá dài (460 ms) → nói ngắn < 0,4 s`** (icon `✗`, chữ blood/amber).
   - **Phản hồi ngay trong Hiệu chỉnh (Tab 0 — Bước dạy âm `ah/ee/oo`):** Khi đang ở `#calCard` Bước 4, mỗi lần người dùng thử nói 1 mẫu mà burst trượt (ví dụ `too-long`, `unvoiced`, `flat-spectrum-relative`), `#calMsg` + `#hearBox` **hiển thị ngay lý do burst đó bị loại + cách sửa** kèm tiến trình `0/5` — tuyệt đối không để user nói 2 lần mà vẫn chỉ thấy `0/5` mù thông tin.

#### B. Từ điển thông điệp từ chối tiếng Việt (đủ mọi lý do + gợi ý hành động)

| Mã lỗi (`reason`) | Nhãn ngắn trên ticker (`≤ 45 ký tự`) | Gợi ý hành động cho người dùng (hiển thị ngay dưới hoặc tooltip) |
|---|---|---|
| `not-calibrated-sound` | `Chưa hiệu chỉnh âm` | `Mở Tab 0 (Hiệu chỉnh nhanh) để dạy ah, ee, oo` |
| `not-calibrated-mouth` | `Chưa hiệu chỉnh hàm` | `Hoàn thành bước 5 (Mở–khép hàm) ở Tab 0` |
| `low-energy` | `Quá nhỏ so với tiếng ồn nền` | `Nói rõ/gần mic hơn một chút (vượt sàn +8 dB)` |
| `unvoiced` | `Không có cao độ giọng (ồn/gió?)` | `Phát âm có thanh (ah/ee/oo rõ tiếng), tránh hơi thở mạnh` |
| `flat-spectrum` / `flat-spectrum-relative` | `Giống tiếng mưa/quạt (SFM cao)` | `Âm có phổ phẳng như nền; thử nói vang hơn hoặc chuyển Nghỉ giọng` |
| `sfm-skipped` (flag log, không loại) | `Bỏ qua SFM (nền chưa ổn)` | *(Chỉ ghi thông tin chẩn đoán, không chặn lệnh)* |
| `unknown-d2` | `Âm lạ, khác mẫu đã dạy` | `Phát âm giống lúc dạy hoặc dạy lại bước âm ở Tab 0` |
| `label-majority` / `posterior` | `Chưa rõ ah / ee / oo` | `Nói dứt khoát một âm, xem thanh lớp ah/ee/oo đang nghiêng đâu` |
| `pre-silence` | `Chưa ngắt quãng trước lệnh` | `Ngừng nói ≥ 0,3 s trước khi phát âm lệnh` |
| `burst-short` | `Quá ngắn (< 120 ms)` | `Kéo nhẹ thêm chút (~0,25 s)` |
| `too-long` | `Quá dài (> 400 ms)` | `Nói ngắn gọn dứt khoát hơn (< 0,4 s)` |
| `no-mouth` | `Chưa thấy cử động miệng` | `Mở hàm rõ khi nói "ah" (hoặc khép/mở môi với ee/oo)` |
| `lockout` | `Đang chờ giãn cách (0,4 s)` | `Đợi nửa giây sau lệnh trước rồi nói lại` |
| `locked:*` / `outside-zone` / `face-lost` | `Đang khoá / Mất mặt / Ngoài vùng` | `Nhìn vào màn hình hoặc mở khoá trước khi ra lệnh` |
| `voice-veto` | `Bị tiếng nói chặn (veto)` | `Giữ im lặng trong lúc mở–khép hàm ở Nghỉ giọng` |
| `open-short` / `open-long` | `Mở hàm quá nhanh / quá lâu` | `Mở vừa phải và khép lại trong 0,25–0,60 s` |

---

### 3. Đặc tả chỉ báo Khoá / Clutch & Nghỉ giọng (`#ov` + `#ctl` + `#listen`)

#### A. Bảng trạng thái con trỏ & hình vẽ trên `#ov` (WCAG 1.4.1: Màu + Hình/Nét + Chữ)

| Trạng thái hệ thống | Vòng con trỏ (`#ov`) | Nhãn chữ cạnh con trỏ | Dấu neo & Vector hướng đầu | Thanh `#stateMsg` (`#ctl`) |
|---|---|---|---|---|
| **Tracking · Move** | Vòng tròn `22 px`, nét liền `3 px`, màu `--vj-focus` (`#FFD166`) + halo tối | *(không tag hoặc tên công cụ)* | Không | *(ẩn)* |
| **Tracking · Armed** | Vòng `22 px`, nét liền `3 px`, `--vj-state-open` (`#5EE6A8`) + chấm tâm | **`A`** | Không | *(ẩn)* |
| **Tracking · Preview** | Vòng `22 px`, nét liền `3 px`, `--vj-accent` (`#FF8A3D`) + đoạn/tròn nét đứt tới B | **`B`** | Chấm đặc tại A (`r=5 px`) | *(ẩn)* |
| **Locked (Clutch chủ động)** | Tại `Lpos`: **vòng kép `26 px`** (ngoài nét đứt, trong nét liền `3 px`), màu `--vj-state-warn` (`#FFC24B`) + **biểu tượng ổ khoá SVG** giữa vòng | **`KHÓA`** (nền tối, chữ `#FFC24B`) | **Dấu neo chữ thập tại `Lpos`** + **kim vector ngắn giới hạn `≤ 48 px`** xuất phát từ `Lpos` theo hướng `(yawRel, pitchRel)` với đầu mũi tên rỗng `#BDB7CC`. Nếu sắp chạm ngưỡng lệch cổ (`\|OFF\| ≥ 12°` hoặc ngoài vùng), mũi tên đổi amber/blood + nhãn **`Sắp hết dải · Đặt lại tâm`** / **`Đầu ngoài vùng`**. | **`ĐÃ KHÓA tại (x,y) — Quay về nhìn màn hình rồi mở khoá (A vẫn giữ)`** |
| **Reanchoring (Đang giữ yên để nhả)** | Vòng `26 px` màu `--vj-state-open` + **vòng cung tiến trình ngoài `r=18 px`** đầy dần `0→100%` | **`NEO LẠI…`** (hoặc **`Giữ yên`** nếu mới bị reset rung) | Giữ neo cố định tại `Lpos`; kim hướng đầu mờ dần về `0` khi sắp khớp | **`Giữ đầu yên ~0,3 s để mở khoá tại neo… 65%`** |
| **Rest (Nghỉ tự động/thủ công)** | Vòng `24 px`, nét đứt `2 px`, `--vj-state-closed` (`#A39DB5`), dấu gạch chéo / ẩn nếu tắt cam | **`NGHỈ`** | Nếu `Rest` tự động: hiện vòng tiến trình 1 s khi đầu quay lại vùng làm việc (`Mở nghỉ… 40%`). **A đã bị huỷ.** | **`Tạm dừng`** hoặc **`Nghỉ (quay đầu/mất mặt) — Nhìn thẳng yên 1 s`** |
| **SafetyHold (Mất mặt/Ngoài vùng thoáng qua)** | Vòng đứt `--vj-state-error` (`#FF7A7A`) + chữ `×` | **`MẤT MẶT`** / **`NGOÀI VÙNG`** | Đóng băng tại điểm cuối (`≤ 500 ms` trước khi sang Rest) | **`Khoá tạm: mất mặt / ngoài vùng`** |
| **Voice-Rest (Nghỉ giọng — đang cử động hàm)** | Bọc quanh vòng con trỏ hiện tại: **vòng cung `r=17 px`** màu `--p-class-up` (`#8FB8FF`) khi `arming`, đổi sang `--vj-state-open` khi đủ 250 ms sẵn sàng khép, chớp `--vj-state-error` khi bị veto/quá 600 ms | **`Há…`** → **`Khép chốt`** → **`VETO!`** / **`>0,6 s`** | Không | Nếu bị veto: flash `#listen` + ticker `✗ Hàm câm · Bị tiếng nói chặn` |

*Lưu ý thiết kế quan trọng (đã tiếp thu phản biện từ CD):*
- **Tuyệt đối KHÔNG vẽ con trỏ ma thứ hai chạy khắp màn hình theo `map(head)`** khi đang `Locked`, vì sẽ đánh lừa người dùng cố xoay đầu đưa bóng về điểm khoá (ngược mục đích clutch). Thay vào đó, **kim vector gắn tại neo dài tối đa `48 px`** luôn thể hiện camera vẫn đang đọc góc đầu sống và cho biết đầu đã quay về tư thế thoải mái chưa.

---

### 4. Đặc tả Undo, Dải lịch sử (`#historyStrip`), Xem trước & Đếm ngược lặp

Mục tiêu: giải quyết câu hỏi *"chỉ báo/affordance Undo ở đâu, xoá một hình thế nào, và muốn xóa dài thì sao"* mà **không gây xoá nhầm**.

#### A. Thành phần & vị trí `#historyStrip` (`class="fl"`, góc dưới-trái, `232 px`)
1. **Hàng điều khiển trên:**
   - Nút **`Hoàn tác (N)`** (`data-id="dock:undo"`, `min-height: 36px`, icon `undo` + số lượng `N` trong ngăn).
     - Khi `N === 0` hoặc đang `D.menuOpen` / `D.phase === 'Preview'`: nút đặt `disabled` (hoặc khi `Preview`/`Menu` đang mở, đổi nhãn gợi ý phụ sang **`oo → huỷ đang vẽ`** để không lẫn với xoá hình đã lưu — theo chuẩn Excalidraw `executeHistoryAction`).
   - Nút/badge phụ **`Xóa nhiều`** (`data-id="dock:undoMulti"`, bật/tắt chế độ chọn mốc xoá dài, `disabled` khi `N < 2`).
2. **Dải chip hình gần nhất (`≤ 5` chip mới nhất, sắp theo thứ tự vẽ `#1 … #N`):**
   - Mỗi chip (`data-id="hist:<idx>"`, `min-height: 28px`, kích thước lớn hơn nếu dùng con trỏ đầu ở chế độ `Xóa nhiều`: `height: 44px` hoặc bấm trực tiếp khi mở panel) hiển thị: **số thứ tự `#5` + icon `Line`/`Circle` + chấm màu nét + độ dày**.
   - Nếu `N > 5`, hiện pill nhỏ bên trái **`+ (N−5) hình cũ`**.
   - Chip cuối cùng (`#N`) luôn có đánh dấu tinh tế **`Kế tiếp`** (viền trái `3 px solid --vj-state-error`) để người dùng luôn biết `oo` kế tiếp sẽ xoá hình nào.

#### B. Xem trước hình sắp bị xoá trên `#ov` (Preview Before Removal)
- **Khi trỏ (head pointer `.hov` hoặc chuột) lên nút `Undo`**, hoặc **khi trỏ lên chip `#k` trong `#historyStrip`**, hoặc **trong lúc đếm ngược nối chuỗi sau `oo`**:
  - Trên `#ov`, vẽ **viền bao nét đứt đôi `6 px` màu `--vj-state-error` (`#FF7A7A`)** đè lên đúng hình `#N` (nếu trỏ `Undo`) hoặc toàn bộ các hình từ `#k+1` đến `#N` (nếu trỏ chip `#k`), kèm một thẻ nhỏ tại trung điểm hình cuối: **`✕ Sẽ xóa 1 hình (#5)`** hoặc **`✕ Sẽ xóa K hình (#3–#5)`**.
  - Hình trên `#ink` không đổi cho đến khi lệnh xoá thực sự được xác nhận — nếu người dùng dời con trỏ ra ngoài hoặc nói `oo` để đóng `Xóa nhiều`, lớp xem trước biến mất nguyên vẹn.

#### C. Xử lý "muốn xóa dài" & Đếm ngược lặp (`UNDO_CHAIN_MS = 3000 ms`)
Vì `final-design.md` hiện để `redo` ngoài phạm vi v1 (nếu sau `spec-debate` có thêm nút `Làm lại` thì gắn ngay cạnh `Hoàn tác (N)`), mọi thao tác xoá dài phải **chống xoá lố** bằng hai cơ chế kết hợp:
1. **Đếm ngược nối chuỗi không tự xoá (sau mỗi lần `oo` thành công):**
   - Ngay khi `oo` vừa xoá 1 hình (và vẫn còn `N ≥ 1`), một thanh tiến trình mảnh màu `--vj-state-warn` (`3,0 s` → `0`) hiện ngay dưới nút `Hoàn tác` kèm chữ: **`Đã xóa #5 · Nói "oo" tiếp để xóa #4 (2.4 s)`** (hình `#4` lập tức sáng viền xem trước `#FF7A7A` trên `#ov`).
   - **An toàn tuyệt đối:** khi hết `3,0 s`, thanh đếm ngược **chỉ tắt đi chứ KHÔNG tự xoá thêm hình** (tránh bẫy timeout/lockout mà CD đã chỉ ra). Người dùng chỉ cần nói `oo` lặp mỗi lần 1 hình khi đã nhìn thấy đúng hình sáng đỏ trên canvas.
2. **Về mốc `#k` bằng một lần xác nhận (cho xoá 3–10+ hình nhanh):**
   - Bấm/chọn **`Xóa nhiều`** (hoặc chọn mục `Lịch sử` trong Menu `ee`), các chip lịch sử phóng to thành hàng dễ nhắm (`≥ 44–72 px`).
   - Rê đầu qua chip `#k` → canvas lập tức tô sáng `#FF7A7A` toàn bộ hậu tố `#k+1..#N` và hiện nhãn **`Về mốc #k · Xoá K hình? (nói ah để xác nhận · oo để huỷ)`**.
   - Chỉ cần **1 lệnh `ah` (hoặc mở–khép hàm)** để xoá cả `K` hình trong một giao dịch duy nhất, không lặp họng nhiều lần.

---

### 5. Khả năng tiếp cận (`aria-live`, không chỉ màu, tương phản)

| Quy tắc | Cách triển khai trong H4 / v1 |
|---|---|
| **WCAG 4.1.3 & ARIA22 (`role="status"`)** | Tạo 1 thẻ `#srStatus` (`class="sr-only"`, `role="status"`, `aria-live="polite"`, `aria-atomic="true"`) gắn sẵn từ đầu trong `index.html`. Chỉ cập nhật text khi có **sự kiện rời rạc**: nhận lệnh (`"Đã đặt điểm A"`, `"Đã hoàn tác hình 5"`), từ chối (`"Không nhận ah: quá dài"`), đổi chế độ (`"Đã khoá con trỏ"`, `"Chuyển sang Nghỉ giọng"`), xong bước hiệu chỉnh. **Cấm tuyệt đối** ghi các số đổi theo từng khung (dB, YIN, SFM, toạ độ con trỏ, % tiến trình) vào `aria-live`. |
| **WCAG `role="alert"`** | Dùng `#srAlert` riêng (`role="alert"`) chỉ cho sự cố chặn hoạt động (mất camera/mic, stall > 500 ms, hết phiên), giới hạn tối đa 1 lần / 2 s. |
| **WCAG 1.4.1 (Không dùng màu đơn độc)** | Mọi trạng thái trong `#listen`, `#ctl`, `#ov`, `#historyStrip` đều có **chữ + glyph/nét** (`✓` / `✗` / `🔒` / `A` / `B` / `NGHỈ`; viền liền vs nét đứt vs vòng kép). |
| **WCAG 1.4.11 & Lantern** | Dùng bộ token `#0B0A12` / `#16141F` / `#6E6884` / `#F4F1EA` / `#FF8A3D` / `#FFD166` / `#5EE6A8` / `#FFC24B` / `#FF7A7A` đã kiểm tương phản ≥ 3:1 (đồ hoạ) và ≥ 6:1 (văn bản). Hỗ trợ `prefers-reduced-motion: reduce` (tắt chuyển động trang trí, giữ cập nhật tiến trình chức năng theo `DESIGN-SYSTEM.md` §7) và `forced-colors: active`. |
| **Không phát âm thanh loa (`AEC off`)** | Toàn bộ phản hồi khoá, đếm ngược và nhận/từ chối dùng thị giác + `aria-live`; không phát beep hay sine sweep. |

---

## Bài thử chủ dự án ≤ 10 phút (UI & Feedback UX · n = 1, GIẢ THUYẾT)

| Phút | Kịch bản kiểm tra | Tiêu chí ĐẠT (số đo) | Tiêu chí TRƯỢT → hướng sửa |
|---|---|---|---|
| **0–2 · U-Fit** | Mở app ở **1366×768** (cả khi `#drawer` đóng, mở và đang mở `#calCard` / `#banner` / `#historyStrip` đủ 5 chip). Chạy bài T3 để kiểm tra đặt bia. | `scrollHeight <= innerHeight` và `scrollWidth <= innerWidth` (**0 px** tràn); **0 cặp** `.fl` đè lên nhau; **0 bia T3** nằm dưới `#historyStrip` hoặc `#listen`. | Thu gọn chiều cao `#listen` hoặc tự ẩn 5 chip `#historyStrip` chỉ còn nút `Hoàn tác (N)` ở `< 780 px`. |
| **2–4 · U-Hear** | Trong tiếng mưa/quạt, cố tình nói 10 mẫu (5 `ah` chuẩn + 2 quá dài >500 ms + 2 thì thầm không cao độ + 1 nói `ah` không mở hàm). Quan sát `#listen` (cả khi chưa bấm vào tab Tín hiệu). | **10/10** lượt thấy nhãn/thanh lớp `ah/ee/oo` phản hồi sống; **≥ 4/5** lượt bị loại hiển thị đúng lý do + gợi ý sửa tiếng Việt ở ticker `#listen` trong ≤ 200 ms sau khi dứt tiếng; chủ dự án tự đọc hiểu lý do mà không cần mở tab Tín hiệu. | Tăng cỡ chữ dòng mới nhất của `#listenTicker` từ 12 px lên 13–14 px và giữ flash `#hearBox` 1,5 s. |
| **4–6 · U-Lock** | Bật `Line`, đặt A ở trái, quay sang phải khoá con trỏ, quay đầu về nhìn màn hình (nghiêng đầu qua lại nhẹ trước khi mở khoá), rồi mở khoá. Sau đó thử quay quá 28° không khoá để vào `Rest`. | Phân biệt đúng **5/5** lần giữa `KHÓA` (A giữ nguyên, thấy neo + kim vector hướng đầu ≤ 48 px) và `NGHỈ` (A bị huỷ); **0 lần** chủ dự án cố quay đầu ngược ra mép phải vì tưởng nhầm kim hướng đầu là vị trí nhảy. | Rút kim vector xuống 32 px hoặc đổi thành vòng la bàn nhỏ quanh neo nếu vẫn gây nhầm hướng. |
| **6–8 · U-Rest** | Chuyển `Nghỉ giọng`, mở–khép hàm 5 lần (4 lần im lặng, 1 lần vừa nói vừa mở hàm). | **5/5** thấy rõ pha `Há…` → `Khép chốt` ngay quanh con trỏ; lần có tiếng hiện ngay `VETO!` và ticker lý do `voice-veto` trong ≤ 200 ms. | Đưa nhãn chữ pha `Há…/Khép chốt` thành pill cố định ngay trên `#listen` nếu chữ quanh con trỏ di chuyển khó đọc. |
| **8–10 · U-Undo** | Vẽ 5 hình; (a) rê lên nút `Undo` kiểm tra xem trước hình #5, nói `oo`; (b) quan sát đếm ngược `3 s` nối chuỗi và thử không nói thêm để xem có tự xoá không; (c) chọn chip `#2` ở chế độ Xóa nhiều → xem trước `#3–#4` sáng đỏ trên canvas → xác nhận 1 lần. | Thấy đúng hình #5 sáng đỏ trước khi `oo`; hết `3 s` đếm ngược **0 hình bị xoá tự động**; bước (c) tô sáng đúng 2 hình `#3–#4` trên `#ov` trước khi xác nhận và còn lại đúng **2 hình** sau 1 lệnh xác nhận. | Nếu chip trên `#historyStrip` quá nhỏ để nhắm bằng đầu (< 44 px), bật chế độ mở rộng thành lưới `72 px` tương tự `#menu`. |

---

## Phụ lục bằng chứng

Ngày truy cập / đối chiếu: **30/11/2026**.

| Nguồn & đường dẫn đã mở trực tiếp | Nội dung xác minh được | Nhãn |
|---|---|---|
| `ROOT/docs/experiments/h4/{index.html,style.css,app.js,tests.js}` | Cấu trúc DOM `#toolbar`, `#ctl`, `#listen`, `#drawer`, `#banner`, `#hud`, `#calCard`, `#menu`, `#ov`; biến `A.cls.post`, `A.cls.d`, `REASON_VI` (24 mã), `floatingRects()`, `undoOne()`, `flashHear()`. | **ĐÃ XÁC MINH** |
| `ROOT/docs/experiments/h4/PROMPT-v3-ui.md` | Yêu cầu Excalidraw-like, fit 1366×768 & 1920×1080, ≤1100 px collapse, inline SVG, token Lantern, `floatingRects()`. | **ĐÃ XÁC MINH** |
| `ROOT/docs/clarification/product/design-system/{DESIGN-SYSTEM.md,tokens.css}` | Bảng màu Lantern và độ tương phản đo sẵn (≥ 4,5:1 text, ≥ 3:1 border), quy tắc text-first, cấm speaker earcons (`AEC off`), chỉ `role="status"` cho sự kiện rời rạc. | **ĐÃ XÁC MINH** |
| `ROOT/kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md` | Bộ lệnh `ah/ee/oo` + hàm câm, `Move → Armed → Preview → Move`, phân biệt Nghỉ, `redo` ngoài v1. | **ĐÃ XÁC MINH** |
| `ROOT/docs/clarification/architecture/ARCHITECTURE-v2.md` | Ràng buộc pure reducer, tắt AEC/NS/AGC, `RejectionReason`, quy tắc cập nhật HUD theo rAF và thông báo rời rạc. | **ĐÃ XÁC MINH** |
| `https://raw.githubusercontent.com/chaosparrot/talon_hud/master/README.md`, `CUSTOMIZATION.md`, `widgets/eventlog.py`, `widgets/cursortracker.py` | Kiến trúc `HeadUpEventLog` (TTL 9 s, giữ/xoá, 5 kiểu log có `rejected_commands`), đổi diện mạo `StatusBar` theo mode `sleep`. | **ĐÃ XÁC MINH** |
| `https://support.apple.com/guide/mac-help/use-voice-control-commands-mh40719/mac`, `use-head-pointer-mchlb2d4782b/mac`, `use-dwell-mchl437b47b0/mac`, `change-pointer-control-settings-accessibility-unac899/mac` | Voice Control (`Stop/Start listening`, lưới/số overlay); Head Pointer (`Relative to head` vs `When facing screen edges`, pause khi chuột chạy, `Recalibrate`); Dwell (vòng đếm ngược cạn dần). | **ĐÃ XÁC MINH** |
| `https://www.nuance.com/products/help/dragon/dragon-for-pc/enx/dps/main/Content/DialogBoxes/options/options_dialog_view_tab.htm` | `DragonBar` + `Results Box` (`Anchor`, `Show preliminary results`, `Beep after recognition`, `Auto-hide delay`). | **ĐÃ XÁC MINH** |
| `https://raw.githubusercontent.com/excalidraw/excalidraw/master/packages/excalidraw/components/footer/Footer.tsx`, `actions/actionHistory.tsx`, `components/Toast.tsx` | Đặt `UndoRedoActions` ở góc dưới-trái, `disabled={isUndoStackEmpty}`, chặn undo khi đang vẽ dở (`newElement`/`hasPendingGesture()`), `Toast` có action + timer. | **ĐÃ XÁC MINH** |
| `https://raw.githubusercontent.com/tldraw/tldraw/main/packages/editor/src/lib/editor/managers/HistoryManager/HistoryManager.ts`, `packages/tldraw/src/lib/ui/components/QuickActions/DefaultQuickActionsContent.tsx` | `DefaultQuickActions` ở góc UI; `HistoryManager` với `pendingDiff`, `bailToMark`, `squashToMark`, `history:'ignore'`. | **ĐÃ XÁC MINH** |
| `https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html`, `https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22`, `https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html`, `https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html` | Tiêu chuẩn WCAG 2.2 SC 4.1.3 / ARIA22 (`role="status"` = polite + atomic, không cướp focus), SC 1.4.1 (không chỉ màu), SC 1.4.11 (tương phản ≥ 3:1). | **ĐÃ XÁC MINH** |
| `RUN/{cc,kc,cd}/findings.md` & `cd/challenges.md` | Đối chiếu vị trí state machine (Held/Reanchor, SFM tương đối, Undo theo giao dịch). | **ĐÃ XÁC MINH** |

---

## Thất bại và phần chưa kiểm
- **Liên kết Apple phụ:** URL đoán `change-voice-control-settings-mchl2c5c6449/mac` tự chuyển hướng về trang chủ hướng dẫn Mac (`/welcome/mac`), nên chi tiết tuỳ chọn `Show hints` / `Fade overlay` chỉ thấy qua tóm tắt tìm kiếm chứ chưa trích trực tiếp từ HTML gốc (chỉ dùng các trang Apple đã mở trực tiếp ở Phụ lục).
- **Nuance Dragon:** Đường dẫn đoán `results_box.htm` trả 404; đã xác minh thay thế qua trang chính thức `options_dialog_view_tab.htm` (mục `Results Box`).
- **Chưa chạy trình duyệt kiểm tra thực tế:** Chưa render giao diện đề xuất trên Chromium ở 1366×768 / 1920×1080 để đo rect thực tế của `#listen` (khi thêm 3 thanh lớp + ticker 3 dòng) và `#historyStrip`, cũng chưa kiểm thử đọc màn hình (NVDA/VoiceOver) với `#srStatus`.
- **Chưa đo bài thử 10 phút trên máy chủ dự án:** Mọi ngưỡng UX (`UNDO_CHAIN_MS = 3000 ms`, vector hướng đầu `≤ 48 px`, chiều dài ticker 3 dòng) đều là **GIẢ THUYẾT** cần kiểm qua bài thử 10 phút ở trên.
