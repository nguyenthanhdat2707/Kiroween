# H4 v4 · Bàn thử đa phương thức (throw-away, không phải mã sản phẩm)

Trang tĩnh để chủ dự án chạy **bài thử T1–T6** của `kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md`, **bài độ bền R** và, từ v4, **bài V4** (bài thử chủ dự án 9:45 và bài hàm 5 phút) trên laptop thật (webcam + mic, Chromium). Mọi dữ liệu nằm trong bộ nhớ trang; không có API mạng nào được gọi.

Lịch sử phiên bản: v2 (đầu bớt nhạy, cổng âm nhiều lớp) · v3 (giao diện vẽ toàn màn hình) · v3b (nền sáng) · **v4** (`PROMPT-v4.md`): khoá/nhả con trỏ, cắt đoạn âm chịu mưa dùng chung cho bước dạy, bộ phân loại hàm cá nhân, phản hồi "máy nghe thấy gì" trực tiếp, lịch sử hình hai ngăn xếp. Thiết kế nằm ở `kiroween-research/runs/2026-11-30-clutch-undo/{cd,ga,km,kc,cc,kv}/findings.md`; `cd` là đặc tả chính.

**Chưa chạy lần nào.** Phiên viết v4 chỉ có công cụ đọc/ghi tệp và tìm theo cấu trúc mã (không shell, không trình duyệt, không máy chủ ngôn ngữ JS). Xem mục [Chưa kiểm](#chưa-kiểm) trước khi tin bất cứ con số nào.

## Quyết định của chủ dự án (ràng buộc) và nơi thực hiện

| # | Quyết định | Thực hiện |
|---|---|---|
| 1 | `ee` = **Khoá / Nhả**. Giọng vẫn là `ah` (xác nhận), `ee` (khoá/nhả), `oo` (hủy/undo); mở–khép hàm câm thay `ah` ở Nghỉ giọng. **Menu không còn mở bằng giọng**: là nút cố định trên thanh công cụ, chọn bằng trỏ + `ah` (hoặc chuột) | `app.js` `accept` (`ee → clutch`), `route`, nút `dock:menu` trong `index.html` |
| 2 | Clutch: Tracking → `ee` → **Held** (con trỏ đóng băng, dấu neo, bản xem trước giữ, kim hướng đầu + dư địa cổ, cảnh báo ≥ 12°) → quay về nhìn màn hình → `ee`/`oo` → **Reanchor** (chờ tư thế yên) → tiếp tục từ điểm giữ, không nhảy (ánh xạ tuyệt đối + offset mới) | `app.js` `holdAt`, `clutchSample`, `startReanchor`, `drawClutch` |
| 3 | Âm chịu mưa: cắt đoạn theo chuỗi có cao độ (năng lượng + YIN, mở/giữ), không ép đóng, SFM **so với nền phòng**; **bước dạy dùng cùng bộ cắt và cùng luật** (trước đây bỏ qua: 0/5 trong mưa) | `voicing.js` `createSegmenter`, `app.js` `judgeShared`, `tests.js` `calSound` |
| 4 | Hiện cái nghe được dù lệnh có được nhận hay không: nhãn lớn + độ tin cậy, thanh ah/ee/oo, ticker 3 dòng có lý do và cách sửa bằng tiếng Việt | `index.html` `#listen`, `app.js` `listenView`, `TICKER`, `REASON_VI`/`HINT_VI` |
| 5 | Undo: một `oo` ở Move gỡ đúng một hình đã hoàn tất (hai ngăn xếp). Dải lịch sử góc dưới trái; hình sắp mất được tô nét đứt đỏ trước khi gỡ. Undo dài: nút **Lịch sử** → "Về mốc này" → xác nhận một lần. **Làm lại** khôi phục đúng lô vừa gỡ. `oo` lặp trong 3 s nối chuỗi có đếm ngược | `history.js`, `app.js` (`undoN`, `redoOp`, `openHistory`, `undoPreview`), `#historyStrip`, `#history` |
| 6 | Hàm: bộ phân loại cá nhân (km) huấn luyện lúc hiệu chỉnh từ các đoạn: khép, mở (hình `ah`), nói, cười, cúi đầu; dùng cho cổng hàm của `ah` và cho cú click của Nghỉ giọng; hiện lớp + độ tin cậy trong thẻ nghe | `mouth.js`, `tests.js` bước 7, `app.js` `mouthCheck`, `jawStep` |
| 7 | Hiệu chỉnh vừa màn hình, tổng ≲ 90 s (nhanh ≲ 60 s), mỗi bước có tiến độ và nút làm lại | `tests.js` `runCal` (đồng hồ `#calClock`), `style.css` `#calCard` |

## Máy trạng thái con trỏ (bảng)

Hai nhóm độc lập: **Draw** = Move · Armed(tool) · Preview(tool, A) và **Pointer** (bảng dưới). Overlay (Menu, Lịch sử) chỉ mở khi Tracking, và Lịch sử chỉ mở từ Move. Chế độ giọng (Có tiếng / Nghỉ giọng) chọn *nguồn* lệnh; Nghỉ (an toàn) là trạng thái khác với Nghỉ giọng.

| Trạng thái | Biến trong mã | Con trỏ | Vào | Ra | Hiển thị |
|---|---|---|---|---|---|
| **Tracking** | `S.clutch = null` | `map(yawRel − off)` qua One Euro + dây buộc 4 px | khởi động; nhả xong; hết Nghỉ | `ee` / nút Khoá / F9 → Held; ra ngoài vùng → SafetyHold/Nghỉ | vòng 22 px + nhãn `A` / `B` |
| **Held** | `S.clutch.kind = 'Held'` | đóng băng tại điểm latch (onset − 100 ms), A và bản xem trước giữ nguyên | `ee` ở Tracking (mọi vị trí, kể cả canvas trống), nút Khoá, F9 | `ee`, `oo`, hàm câm, nút Nhả → Reanchor. Không tự nhả. Mất mặt hoặc quay ra ngoài vùng **không** vào Nghỉ, không huỷ A | vòng kép + ổ khoá + nhãn "KHÓA", kim hướng đầu ≤ 48 px, "Lệch … / giới hạn 22° · còn …°", cảnh báo vàng ≥ 12° |
| **Reanchor** | `S.clutch.kind = 'Reanchor'` | vẫn đóng băng | `ee`/`oo`/hàm câm/nút ở Held | đủ `REANCHOR_STABLE_MS` 250 ms yên + ≥ 5 mẫu → Tracking từ điểm giữ (offset mới); `oo`, hết 7 s → về Held | vòng cung tiến độ + lý do chờ ("giữ đầu yên", "khép miệng", "đang có tiếng", "đầu quá xa điểm khóa") |
| **SafetyHold** | `lockReason()` = `face-lost` / `outside-zone` | giữ vị trí cuối, chặn lệnh | mất mặt > 120 ms, hoặc \|yaw\| > 28° / cúi > 28° (ngoài Held) | trở lại vùng; quá 500 ms mất mặt / 1 s ngoài vùng → Nghỉ | nhãn "MẤT MẶT" / "NGOÀI VÙNG", vòng đứt |
| **Rest** | `S.restReason` | đóng băng, A huỷ, overlay đóng, về Move; hình đã vẽ giữ | `turn`, `face-lost`, nút Tạm dừng (`manual`) | đầu yên 1 s trong vùng → đặt lại tâm (offset về 0); `manual` chỉ thoát bằng nút Tiếp tục | nhãn "NGHỈ" + vòng tiến độ |
| **Inactive** | `!S.mediaOn` | ẩn | chưa Bắt đầu / Dừng | Bắt đầu | không vẽ con trỏ |

Tách hai tâm (cd): `yawRel/pitchRel` (so với tâm hiệu chỉnh, **không** trừ offset) dùng cho vùng an toàn, Nghỉ và kiểm tra yên của Reanchor; `yawRel − off.yaw` dùng cho bản đồ ra màn hình. Offset chỉ đổi lúc nhả và về 0 khi đặt lại tâm. **Cách tính offset khi nhả (sửa theo review v4):** cửa sổ yên 250 ms chỉ quyết định *khi nào* nhả. Lúc nhả, bộ lọc One Euro và dây buộc được đặt lại, rồi ở **khung tự do đầu tiên** `onDetection` tính `off = (tư thế đã lọc đầu tiên sau nhả) − invMap(điểm giữ)`. Vì bộ lọc vừa đặt lại, tư thế đã lọc đầu tiên chính là mẫu thô của khung đó, nên khung ấy ánh xạ đúng vào điểm giữ (không dùng trung vị cửa sổ, không áp từ tính). Khung đó ghi `firstFrameJumpPx` (kỳ vọng ≈ 0) và `off` thực dùng vào `__h4.clutch`; `offEstimate` là ước lượng lúc nhả (từ mẫu mới nhất, dùng cho kiểm giới hạn 22°/14°). Nhả bị chen ngang (Nghỉ, đặt lại tâm, khóa lại) thì bỏ chờ khung đầu tiên.

### Kiểm số: nhả không nhảy

Tính tay (chưa chạy mã), W = 1366, H = 768, `YAW_RANGE_DEG` 22, `PITCH_UP/DOWN_DEG` 10/14, điểm giữ (1100, 200). 1° yaw ≈ 31,045 px.

| Đại lượng | Giá trị |
|---|---|
| `invMapX(1100)` = (1100/1366 − 0,5) × 44 | 13,4319° |
| `invMapY(200)` = 10 − 200/768 × 24 | 3,75° |
| Tư thế đã lọc đầu tiên sau nhả (ví dụ) | yaw 0,70°, pitch −0,20° |
| **Cách mới**: `off.yaw` = 0,70 − 13,4319; `off.pitch` = −0,20 − 3,75 | −12,7319°; −3,95° |
| `mapX(0,70 − off.yaw)` = `mapX(13,4319)` = (13,4319/44 + 0,5) × 1366 | **1100,000** |
| `mapY(−0,20 − off.pitch)` = `mapY(3,75)` = (10 − 3,75)/24 × 768 | **200,000** |
| Lệch so với điểm giữ | **0 px** (sai số số học ≈ 1e-13; log làm tròn 0,001) |
| **Cách cũ** (trung vị cửa sổ yaw 0,55°, mẫu mới nhất 0,70°): khung đầu tiên | x = 1100 + 0,15° × 31,045 = 1104,66 → sau dây buộc 4 px còn nhảy **0,66 px** |
| Cách cũ, chênh 0,30° | 9,31 − 4 = **5,31 px** |
| Cách cũ, chênh 3° (mép cửa sổ yên) | 93,1 − 4 = **89,1 px**, cộng từ tính nếu gần nút |

Ca biên: điểm giữ ở mép phải (x = 1366) cho `invMapX` = 22°, `off.yaw = fy − 22`, `mapX(22)` = 1366 (không kẹp lệch). Kiểm trên máy thật sau một lần nhả: `__h4.clutch.filter(e => e.kind === 'reanchor').map(e => e.firstFrameJumpPx)` phải gần 0; bài V4 chặng 3 chấm ≤ 1 px. Kiểm công thức trong console (cùng cửa sổ trình duyệt): `const { H } = await import('./app.js'); const x = 1100, y = 200, fy = 0.7, fp = -0.2, oy = fy - H.invMapX(x), op = fp - H.invMapY(y); [H.mapX(fy - oy), H.mapY(fp - op)]` trả về `[x, y]` (với `STAGE.W/H` hiện tại).

## Bảng lệnh (cd "Bảng phân giải lệnh")

Một lệnh có một nguồn, một ID và một nhánh. Khi Voice, hàm câm bị bỏ qua; khi Nghỉ giọng, ba nhãn có tiếng chỉ làm **veto**. "—" = giữ nguyên trạng thái và hình, ghi `noop:*` vào `rec.effect` và hiện ở ticker.

| Trạng thái | `ah` · Xác nhận | `ee` · Khoá/Nhả | `oo` · Hủy/Undo | Hàm câm · Xác nhận |
|---|---|---|---|---|
| Tracking / Move | chọn nút trúng; canvas trống → — | **Held** tại latch | Undo 1 hình; trống: "Chưa có hình" | như `ah` |
| Tracking / Armed | canvas → Preview(A); nút trúng → hành động nút | Held (vẫn Armed) | về Move | như `ah` |
| Tracking / Preview | canvas hợp lệ → **lưu 1 hình** rồi Move; B lỗi giữ A; nút trúng → hành động nút | Held (giữ A, B đóng băng) | về Move, huỷ A | như `ah` |
| Tracking / Menu | chọn công cụ / màu / nét / Đặt lại tâm / Huỷ | — | đóng Menu | như `ah` |
| Tracking / Lịch sử | chọn mốc, đổi N, xác nhận Hoàn tác N, Làm lại, đóng | — | đóng Lịch sử, giữ hình | như `ah` |
| Held | — | **Reanchor** | **Reanchor** (nhả) | **Reanchor** |
| Reanchor | — | — | về Held | — |
| SafetyHold, Rest, Inactive | — | — | — | — |

Ghi chú: (1) Nút chuột/bàn phím luôn có hành động tương ứng khi nút khả dụng; nút **Undo** đổi nhãn theo ưu tiên (Hủy khóa → Hủy menu → Đóng lịch sử → Hủy hình đang tạo → Về Move → Hoàn tác (N)). (2) Nút **Khoá/Nhả** (và F9) dùng tọa độ hiển thị cuối, **không** là bia của con trỏ đầu. Vì thế chưa có cách *bắt đầu* khoá bằng hàm câm ở điểm bất kỳ (cd chỉ định nhả được bằng hàm câm): giới hạn đã biết. (3) Khi có overlay, mọi bia nền bị vô hiệu: chỉ Menu hoặc chỉ Lịch sử trúng được (`refreshTargets`).

## Âm thanh chịu mưa (cd)

Mỗi hop 10 ms, trên PCM thô (trước pre-emphasis):

- **strong** = `db ≥ sàn + 8` và `YIN ≥ 0,82`; **hold** = `db ≥ sàn + 5` và `YIN ≥ 0,72`.
- 2 hop strong liên tiếp **bắt đầu** một lượt tại hop strong đầu; lượt sống khi còn hop hold; 6 hop không hold thì kết thúc. Thời lượng = từ hop đầu tới hop hold cuối (kể cả đoạn hụt bên trong). **Không còn ép đóng 1,5 s** (v3 `BURST_STUCK_MS`).
- Quá 40 hop mà vẫn còn hop hold: loại **một lần** (`too-long`) rồi **cách ly** tới khi 6 hop liền không hold. Thiếu im lặng trước (≥ 300 ms tính từ hop hold cuối *trước* chuỗi strong): loại một lần (`pre-silence`) rồi cách ly. Đọc dài hay tiếng mưa dai dẳng không sinh lệnh lặp.
- Chỉ các **hop hold** đóng góp SFM, MFCC (dạy), phiếu nhãn, posterior, d². Phân số có cao độ = hop hold / độ dài lượt (≥ 0,6).
- **Sàn nền**: vòng ≤ 200 hop (2 s) chỉ chứa hop **không có tiếng** (không đang chạy, không cách ly, YIN < 0,72, đã qua 60 ms từ hop hold cuối). Mỗi 100 ms sàn theo p70 của vòng (≥ 100 mẫu): hạ ngay, dâng theo EMA 1 s. Thiếu mẫu thì giữ sàn cũ (hạt giống = p70 của 2 s im lúc hiệu chỉnh).
- **SFM tương đối**: `B` = trung vị SFM của vòng, `MAD`. Nền chỉ dùng được khi ≥ 100 mẫu, `B ≥ 0,55`, `MAD ≤ 0,15` (chốt lúc bắt đầu lượt). Cuối lượt, nếu ≥ 80% hop hold có SFM và nền dùng được: loại `flat-spectrum-relative` khi trung vị `M ≥ B − 0,10`. Không đủ điều kiện thì **bỏ qua** (`sfmState` = `sfm-skipped:baseline|coverage`, không loại). Thay luật tuyệt đối 0,5 của v3.
- **Veto hàm câm** độc lập với lượt và nhãn: 3 hop liền `YIN ≥ 0,72` và `db ≥ sàn + 3`. Mưa không có cao độ không còn làm hỏng cử chỉ hàm câm (v3 dùng "có năng lượng").
- **Bước dạy** nhận đúng sự kiện của bộ cắt (kể cả `too-long`, `pre-silence`) và cùng `judgeShared` (độ dài ≥ 12 hop, phân số có cao độ, SFM tương đối). Chưa có mô hình nên bỏ posterior / phiếu / d² / latch. Không hạ ngưỡng riêng cho bước dạy. Lý do trượt hiện ngay ở dòng bước, ticker và thẻ nghe; 3 lần liền cùng lý do thì ghi rõ.

## Hàm cá nhân (km)

11 số mỗi khung: khe môi 3D (trung bình 3 cặp 81–178, 13–14, 311–402) / IOD 3D (33–263), rộng 78–308 / IOD, MAR = khe / rộng, và 8 blendshape (`jawOpen`, `mouthClose`, `mouthFunnel`, `mouthPucker`, `mouthSmile`, `mouthStretch`, `mouthLowerDown`, `mouthPress`; cặp trái/phải lấy trung bình; tên thiếu thì 0 và ghi `perf.mouthMissing`). Lớp: `rest`, `open`, `talk`, `smile`; đoạn cúi đầu gộp vào `rest`/`open` (cờ `down`). Chuẩn hoá z (sàn độ lệch chuẩn `max(5% khoảng, 0,01)`), tâm lớp, ngưỡng loại mỗi lớp = p95 × 1,5. Điểm mở `s = (dNeg − dOpen)/(dNeg + dOpen)` (−1 nếu ngoài vùng mẫu `open`). Thời gian: trung vị 3 khung, BẬT khi `s ≥ 0,2` 2 khung liền, TẮT khi `s ≤ 0`, ≥ 3 lần mở trong 1,5 s đặt cờ "đang nói" 1 s chặn cử chỉ câm, không bắt đầu mở khi đầu quay > 90°/s. Cổng chất lượng: IOD ≥ 60 px, \|yaw\|,\|pitch\| ≤ 35°, độ sáng 32×24 trong [50, 230] (nhắc "Tối quá, bật đèn", "Mặt quá nhỏ…", "Quay đầu quá nhiều…"), nhiễu khe lúc nghỉ ≤ 0,01 IOD.

Dùng ở hai nơi, vẫn **AND** với luật v3 (km: không làm kém hơn hiện trạng): `ah` cần `jawPeak − nền ≥ 25% biên độ` **và** bộ phân loại thấy `open` trong cửa sổ ±200 ms; cử chỉ câm cần `jaw > ngưỡng arm` **và** `open`. Ba lớp phủ định (rest/talk/smile) cùng cổng chất lượng nên "đang nói chuyện" và "miệng không đo được" hiện ở ticker như lý do từ chối của hàm, **không** bị báo như lỗi dạy Voice.

## Lịch sử hình (history.js)

`shapes` là ngăn undo; `redoStack` là mảng các **lô**. `commit` (hình đã xong, chỉ khi đặt B) gán id và xoá Redo; không gì được ghi lúc kéo hay xem trước, đổi màu, khóa, menu. `undo(n)` gỡ n hình cuối thành **một lô**; `redo()` trả đúng lô đó, đúng thứ tự và id. Chuỗi `oo`: sau mỗi Undo 1 hình có cửa sổ 3 s với thanh đếm ngược "nói oo tiếp để xóa #k"; hết giờ chỉ tắt gợi ý, **không bao giờ tự xóa**. Lịch sử có `revision`; xác nhận với revision cũ bị từ chối và phải xem lại. Vùng tô viền nằm trên canvas phủ (`#ov`) nên không vào PNG.

## Bố cục (khác v3b)

Thanh công cụ: Move · Line · Circle │ 4 màu │ 2 nét │ **Khoá** · **Menu** · **Lịch sử** · PNG │ nút ngăn kéo. Undo và Làm lại chuyển sang **dải lịch sử** (góc dưới trái, trên chip tải giọng): nút Hoàn tác (N), Làm lại, 5 hình thu nhỏ (hình kế tiếp bị gỡ viền đỏ), đếm ngược chuỗi. Dòng gợi ý giọng dưới nút công cụ ẩn khi cửa sổ ≤ 1500 px (câu đầy đủ ở tooltip) để thanh vừa ngay cạnh ngăn kéo ở 1366 px. Thẻ nghe: nhãn lớn, độ tin cậy, thanh ah/ee/oo (vạch 75%, `! lạ` khi d² vượt), ảnh camera + thanh mức/cao độ/SFM-nền, dòng miệng, ticker 3 dòng. Thẻ **Lịch sử** (`#history`) hiện giữa vùng trống như thẻ hiệu chỉnh. Không có âm thanh loa (AEC tắt); phản hồi thị giác + `#srStatus` (`aria-live="polite"`, một câu cho mỗi sự kiện rời rạc) và `#srAlert` (chỉ sự cố chặn).

## Tab V4 trong ngăn kéo

Tự chấm PASS/FAIL; ngưỡng là **giả thuyết** của vòng nghiên cứu.

| Bài cd (9:45) | Làm gì | PASS |
|---|---|---|
| 1 · Dạy nhanh | chạy hiệu chỉnh nhanh | ≤ 135 s; 5/5 mỗi âm; ≥ 50 khung/âm; log có sàn + SFM nền |
| 2 · Nói ×30 (1:30) | 10 × ah/ee/oo ngẫu nhiên, mỗi 2,8 s; 1 âm kéo dài | mỗi âm ≥ 9/10 đúng và ≥ 9/10 có nhãn tạm hoặc lý do; âm dài ≤ 1 lệnh |
| 3 · Khóa/nhả ×5 (2:30) | khóa ở mép phải/đáy, quay về, nhả; 2 chu kỳ đang Preview(A); 1 chu kỳ che camera 0,6 s; 1 lần nhả bằng `oo`; cuối cùng quay ra ngoài vùng | trôi khi khóa ≤ 1 px; khung nhả đầu tiên lệch ≤ 1 px (5/5); ≥ 4/5 về bia 24 px trong 2 s; giữ A 2/2; che camera vẫn khóa; `oo` nhả được; 0 hình ngoài ý muốn; ngoài Held vào Nghỉ `turn` |
| 4 · Lịch sử (1:30) | 5 hình đánh số; hủy bản nháp, hủy menu, undo, xem 3 rồi hủy, xem 3 rồi xác nhận, Làm lại, undo, vẽ hình mới | số hình 5 → 5 → 4 → 4 → 1 → 4 → 3 → 4; 3 id mất = 3 id được tô; Redo = 0 sau hình mới |
| 5 · Nền, gõ, đọc, hàm câm (2:00) | 30 s mưa, 30 s gõ, 30 s đọc (Voice), 30 s Nghỉ giọng (15 s đọc rồi 5 lần mở–khép câm) | 0 lệnh / 0 khóa / 0 sửa hình ở ba đoạn đầu; 0 lệnh khi đọc ở Nghỉ giọng; ≥ 4/5 xác nhận câm; 0 lỗi `not-calibrated-sound` sau khi báo sẵn sàng; hàm câm không báo lỗi dạy Voice |

| Bài km (≈ 4,5 phút + hiệu chỉnh) | PASS |
|---|---|
| A · 20 lần mở "ah" (tín hiệu **thị giác**, không có tiếng "tích") | ≥ 19/20 trong 1 s; trễ trung vị ≤ 150 ms |
| B · đọc to 30 s | ≤ 1 sự kiện sai và ít hơn luật cũ ≥ 50% |
| C · cười ×10, ngáp ×3 | ≤ 1 sự kiện sai |
| D · cúi 20°, "ah" ×10 | ≥ 8/10 và không tệ hơn luật cũ |
| E · thiếu sáng | "Tối quá" hiện ≤ 2 s sau khi tối; ≤ 1 sự kiện sai trong 20 s |
| F · quay đầu nhanh ×5 | 0 sự kiện mở |

Bài hàm so luật mới với luật v3 (cùng khung, cùng đèn) ngay trong lần chạy, và hiển thị tỉ lệ "mở bị nhầm nói/cười" trên phần giữ lại lúc huấn luyện.

## Hằng số: v3 → v4

Tất cả trong `C` / `IMPL` (`app.js`); những dòng có "panel" chỉnh được ở tab Tinh chỉnh.

| Hằng số | v3 | v4 | Ghi chú |
|---|---|---|---|
| `ENERGY_HYST_DB` | 3 (đóng ở mở − 3) | **bỏ** | thay bằng `ENERGY_HOLD_DB` |
| `ENERGY_OPEN_DB` | 8 | 8 | nay là ngưỡng hop **strong** (panel) |
| `ENERGY_HOLD_DB` | — | **5** | giữ lượt khi `db ≥ sàn + 5` (panel) |
| `ONSET_HOPS` | — (mở ở hop đầu có năng lượng) | **2** | |
| `END_CONFIRM_HOPS` | `BURST_END_CONFIRM_MS` 60 ms | **6** hop | cũng là điều kiện thả cách ly |
| `BURST_STUCK_MS` | 1500 (ép đóng) | **bỏ** | thay bằng `too-long` + cách ly |
| `BURST_MIN_MS` / `BURST_MAX_MS` | 120 / 400 | 120 / 400 | = 12 / 40 hop, tính bằng hop |
| `VOICED_FRAC_MIN` | 0,6 (trên khung có năng lượng) | 0,6 (hop hold / độ dài lượt) | panel |
| `SFM_VETO` (tuyệt đối) | 0,5 | **bỏ** | thay bằng `SFM_REL_MARGIN` |
| `SFM_REL_MARGIN` | — | **0,10** | loại khi `M ≥ B − margin` (panel) |
| `SFM_BASE_MIN` / `SFM_BASE_MAD_MAX` / `SFM_COVERAGE_MIN` | — | **0,55 / 0,15 / 0,8** | điều kiện dùng SFM |
| `SFM_VETO_ON` | bật | bật | nay bật/tắt luật tương đối (panel) |
| `NOISE_WINDOW_MS` / `NOISE_UPDATE_MS` / `NOISE_MIN_SAMPLES` | — | **2000 / 100 / 100** | vòng nền không-có-tiếng |
| `FLOOR_RISE_MS` | 1000 | 1000 | panel |
| `FLOOR_WARMUP_*` | 1000 / 100 | **bỏ** | thiếu mẫu thì giữ sàn hạt giống |
| `VETO_DB` / `VETO_HOPS` | veto bằng "có năng lượng" | **3 dB / 3 hop**, `YIN ≥ 0,72` | veto hàm câm |
| `YIN_OPEN_SCORE` / `YIN_CLOSE_SCORE` | 0,82 / 0,72 | 0,82 / 0,72 | strong / hold (panel) |
| `REANCHOR_STABLE_MS` / `_SWING_DEG` / `_MIN_SAMPLES` / `_TIMEOUT_MS` | — | **250 / 3° / 5 / 7000** | 250 ms và 5 mẫu là giả thuyết (cd) |
| `OFF_MAX_YAW_DEG` / `OFF_MAX_PITCH_DEG` / `OFF_WARN_DEG` | — | **22 / 14 / 12** | xem "Khác với thiết kế" |
| `UNDO_CHAIN_MS` / `HIST_THUMBS` / `RESULT_HOLD_MS` | — | **3000 / 5 / 1500** | |
| `LABEL_HOP_WINDOW` / `LABEL_HOP_AGREE` | — | **5 / 2** | nhãn tạm đoán |
| `MOUTH_OPEN_S_ON` / `_OFF` | — | **0,20 / 0** | panel (ON) |
| `TALK_TOGGLES` / `TALK_WINDOW_MS` / `TALK_BLOCK_MS` | — | **3 / 1500 / 1000** | |
| `HEAD_SPEED_MAX_DPS` | — | **90** | |
| `MOUTH_MIN_IOD_PX` / `MOUTH_YAW_PITCH_MAX_DEG` / `LUMA_MIN` / `LUMA_MAX` / `GAP_NOISE_MAX` | — (`MIN_IOD_PX` 36 chỉ để loại người lạ) | **60 / 35° / 50 / 230 / 0,01** | cổng chất lượng miệng |
| `MOUTH_TAU_FACTOR` | — | **1,5** (× p95) | |
| `IMPL.MOUTH_CAL_MIN_FRAMES` | — | **30** | km nêu 50; đoạn cười/nói ngắn |
| Giữ nguyên | | | `YAW_RANGE_DEG` 22, `PITCH_UP/DOWN_DEG` 10/14, `ONE_EURO_MIN_CUTOFF_HZ` 0,5, `ONE_EURO_BETA` 0,05, `LEASH_PX` 4, `MAGNET_PX` 24, `TURN_LOCK_DEG` 28, `PRE_SILENCE_MS` 300, `LOCKOUT_MS` 400, `LABEL_MAJORITY` 0,6, `MEAN_POSTERIOR_MIN` 0,75, `D2_FACTOR` 1,5, `REST_*` |

**Đơn vị của One Euro beta** (kv #8): bộ lọc chạy trên **góc, đơn vị độ**, thời gian giây, nên `beta` có đơn vị 1/độ: `cutoff = min-cutoff + beta × |tốc độ góc| (°/s)`. Một độ ≈ `W/44` px (≈ 31 px ở 1366 px), nên `0,05 /độ` ≈ `0,0016 /px`, nằm trong khoảng 0,001–0,007 của bài báo 1€ khi tính theo pixel. Kết luận: **không** cao hơn 50–500 lần như kv nghi ngờ; giữ 0,05 và chỉnh trực tiếp. Ghi chú này cũng nằm cạnh hằng số trong `app.js`. (Kết luận là tính nhẩm, chưa đo cảm giác.)

## Khác với thiết kế (có lý do)

- **Giới hạn offset 22° / 14°, không phải 18° / 10° của cc.** Nếu khoá ở mép phải rồi quay về nhìn giữa màn hình, offset cần là 22°; giới hạn 18° sẽ cấm nhả đúng ca chính. Quá giới hạn thì **không nhảy** mà chờ ("đầu quá xa điểm khóa") và hết 7 s về Held. Hệ quả: sau khi nhả ở xa, phía đối diện có thể vượt vùng 28° (con trỏ kẹp ở mép) cho tới lần khoá kế tiếp hoặc "Đặt lại tâm"; chip trạng thái nhắc khi lệch ≥ 12°.
- **Rest tự thoát vẫn đặt lại tâm** (v3), không Reanchor từ vị trí cuối như bảng cd; Tiếp tục sau Tạm dừng thủ công không đặt lại tâm và giữ offset. Chưa làm.
- **`oo` ở Held** nhả khóa giống `ee` (đúng bảng cd và chủ dự án); ga C2-CD nêu mâu thuẫn tóm tắt/bảng, chủ dự án đã chọn "ee (hoặc oo) → Reanchor".
- **Không có âm thứ tư và không earcon** (chủ dự án + ga). Không dùng giữ nguyên âm dài để khoá (kc), không chuỗi `mm` (cc).
- **Menu không còn là phím tắt giọng** (chủ dự án). Ô "Khoá con trỏ" và "Xóa nhiều" trong lưới menu (ga) không làm: Khoá có nút riêng, Lịch sử có nút riêng.
- Ticker giữ 3 dòng mới nhất, mờ sau 12 s nhưng không tự xoá dòng mới nhất (ga). Nút "Xóa nhiều" của ga = nút **Lịch sử** của chủ dự án.
- **Thêm so với cd**: veto câm ghi `J.vetoFlashUntil` hiện "VETO! có tiếng" cạnh con trỏ; tick `talking` / `mouth-unmeasurable` / `head-fast` làm lý do từ chối của hàm (`head-fast` = đầu quay > 90°/s; trước đây bị báo nhầm là "miệng không đo được").

## Chạy

```
cd docs/experiments/h4
python3 -m http.server 8772 --bind 127.0.0.1
```

Mở `http://127.0.0.1:8772/` bằng Chromium. Bấm **Bắt đầu**, rồi tab **0** (hoặc "Hiệu chỉnh nhanh"), rồi tab **V4**. Cần có sẵn (không sửa, không có trong repo này nếu thiếu): `vendor/mediapipe/vision_bundle.mjs`, `vendor/mediapipe/wasm/`, `vendor/mediapipe/face_landmarker.task`. Phím: `D` mở/đóng ngăn kéo, `F9` khoá/nhả.

## Tệp

| Tệp | Việc |
|---|---|
| `index.html` | khung trang + CSP; thanh công cụ; thẻ điều khiển; thẻ nghe (3 tầng, thanh lớp, ticker); dải lịch sử + thẻ Lịch sử; ngăn kéo; banner; chip tải giọng; thẻ hiệu chỉnh; menu; `#srStatus`, `#srAlert` |
| `app.js` | hằng số, camera/mic, con trỏ + offset + clutch, cổng âm (dùng `voicing.js`), fusion + bảng lệnh, vẽ + lịch sử, render, `window.__h4` |
| `voicing.js` | hàm thuần: YIN, SFM, `updateFloor`, d²; **v4**: `createNoiseModel`, `createSegmenter` |
| `history.js` | **mới (v4)**: hai ngăn xếp, lô Undo/Redo |
| `mouth.js` | **mới (v4)**: đặc trưng hàm, huấn luyện tâm-gần-nhất, trạng thái mở/nói |
| `tests.js` | hiệu chỉnh (7 bước), T1–T6, R, **V4** |
| `icons.js`, `tap-worklet.js`, `style.css` | biểu tượng, worklet, hai giao diện (sáng mặc định) |
| `vj-core.js`, `vendor/`, `run-h4.cjs`, log, `v*-backup/` | **không sửa** |

## Credits

Ý tưởng được **viết lại**, không sao chép tệp; mỗi hàm có chú thích nguồn và giấy phép trong mã.

| Nơi dùng | Ý tưởng từ | Giấy phép |
|---|---|---|
| `createYin`, `updateFloor`, vòng nền, `mahalanobis2`/p95 × 1,5 (`voicing.js`) | Tokk `core/continuous/pitch.ts`, `core/segment.ts`, `core/classify/knn.ts` — https://github.com/subniin/tokk | MIT |
| `createFlatness` | Meyda `spectralFlatness` — https://github.com/meyda/meyda | MIT |
| Dây buộc, dải góc → màn hình (`onDetection`) | Tracky Mouse `core/src/tracky-mouse.js` — https://github.com/1j01/tracky-mouse | MIT |
| Khoá/nhả: tiếp tục không nhảy (`clutchSample`, `holdAt`) | Tracky Mouse (`updatePaused` → `mouseNeedsInitPos`) và Project Gameface `Windows/src/controllers/mouse_controller.py` (giữ `prev_x/prev_y` khi bỏ qua vòng đầu) — https://github.com/google/project-gameface | MIT / Apache-2.0 |
| Hình học khe môi + MAR + trễ hai ngưỡng (`mouth.js`) | Tracky Mouse `core/src/gestures.js` (`detectMouthOpen`) | MIT |
| Phân loại cá nhân, lớp phủ định, loại theo lớp p95 × 1,5, sàn độ lệch chuẩn (`mouth.js`) | Tokk `core/classify/knn.ts`, `core/constants.ts` | MIT |
| Hai ngăn xếp, mục = một thao tác hoàn tất, redo xoá khi có thay đổi mới (`history.js`) | Excalidraw `packages/excalidraw/history.ts` — https://github.com/excalidraw/excalidraw | MIT |
| "Về mốc" = bỏ nguyên đuôi thành một lô (`history.js`) | tldraw `HistoryManager` (marks, `bailToMark`) — https://github.com/tldraw/tldraw; **giấy phép chưa kiểm, chỉ lấy ý tưởng** | chưa rõ |
| Ticker lệnh nghe, kiểu HUD | Talon HUD `widgets/eventlog.py` — https://github.com/chaosparrot/talon_hud | MIT (theo ga; chưa mở LICENSE) |
| One Euro (`OneEuro`) | Casiez, Roussel, Vogel, CHI 2012 — https://gery.casiez.net/1euro/ | BSD (bản tham chiếu) |

Việc đọc nguồn do vòng nghiên cứu `kiroween-research/runs/2026-11-30-clutch-undo` và `…-filter-tuning` thực hiện; phiên v4 không mở lại các repo (không có mạng), mô tả dựa vào `findings.md` của các vòng đó.

## Chưa kiểm

**Không có dòng mã nào của v4 (kể cả bản sửa v4-fix) đã chạy.** Phiên này không có shell, trình duyệt, hay máy chủ ngôn ngữ. Tôi chỉ đọc lại mã; không có công cụ bắt lỗi chạy hay lỗi chính tả tên biến. Mở console ở lần chạy đầu. Cụ thể:

**Bản sửa theo review v4 (`review-v4.json`): đã sửa trong mã, chưa chạy**
- *Block, nhả khóa nhảy:* offset nay tính ở khung tự do đầu tiên từ tư thế đã lọc đầu tiên, không dùng trung vị; từ tính tắt ở khung đó (xem "Kiểm số: nhả không nhảy", số tính **tay**, không chạy). Chưa kiểm trên máy thật: (a) bộ lọc One Euro đặt lại thì mẫu đầu tiên có đúng bằng mẫu thô không (đọc mã: `filter` trả `v` khi `x === null`); (b) khung đầu tiên bị chen bởi mất mặt: chờ khung hợp lệ kế tiếp, chưa thử; (c) khung đầu có thể vượt giới hạn 22°/14° vài phần mười độ so với ước lượng lúc nhả, chỉ ghi `offOverLimit`, không chặn; (d) đổi cỡ cửa sổ giữa lúc nhả và khung đầu tiên: điểm chờ được co giãn, chưa thử.
- *Concern, V4 chặng 3 kẹt khóa:* thêm `H.clearClutch` (mới, xuất ra `H`); gọi ở đầu mỗi chu kỳ và trong `finally` của mọi chặng V4. Chưa thử chặng timeout 45 s.
- *Concern, chuỗi `oo` sau hình mới:* `addShape` và `clearDrawing` đặt `UNDO.chainUntil = 0`. Chưa nhìn bằng mắt.
- *Concern, `preSilenceMs` ≈ 1e9:* `lastHoldT` và `streakPre` khởi tạo −Infinity, lượt đầu tiên sau reset có `preSilence = Infinity`, `app.js` ghi `null` (dòng `isFinite` giữ nguyên). Chưa kiểm mọi nơi đọc `preSilence`: phần `tests.js` tôi đọc không dùng nó; phần sau dòng ~820 chưa đọc lại.
- *Nit, `head-fast`:* thêm lý do và gợi ý tiếng Việt; chưa thử quay đầu nhanh với hàm câm.
- *Nit, `announce` trùng lặp:* câu giống câu trước nay xóa vùng đọc rồi đặt lại ở khung kế tiếp. Chưa thử với trình đọc màn hình thật (một số cần > 1 khung để đọc lại).
- *Nit, `ONSET_HOPS` ≠ 2:* `held` của lượt lấy từ mảng hop của chuỗi strong. Chỉ đúng nếu mọi hop strong cũng là hop hold (YIN mở ⇒ YIN giữ): đọc mã thấy đúng, chưa thử với `ONSET_HOPS` khác 2 (không có trong panel).
- Review nêu **chưa kiểm** và vẫn chưa kiểm: `style.css` không tràn ở 1366×768 và 1920×1080; phần đuôi bài hàm km (E/F) của `tests.js`; `VJ.mfcc` có trả mảng mới mỗi khung không (`frames[]` của burst dựa vào đó); thang `z` của landmark thật trong `mouthFeatures`.

**Trang và bố cục**
- Chưa đo tràn trang ở 1366×768 và 1920×1080. Ước lượng tay: thanh công cụ ~640 px (≤ 1500 px, đã ẩn dòng gợi ý) so với 719 px dành cho nó khi ngăn kéo mở ở 1366; thẻ nghe ~390 px cao; dải lịch sử + chip tải giọng chiếm ~190 px cột trái dưới thẻ điều khiển ~250 px. `html, body { overflow: hidden }` giữ nguyên nên trang không cuộn dù tính sai, nhưng thẻ có thể đè nhau. Bia T3/R tránh mọi `.fl` kể cả dải lịch sử.
- Mọi tỉ số tương phản mới dùng lại token cũ (không thêm màu); chưa kiểm lại bằng công cụ. Thanh `.cb` của thanh lớp, chip lịch sử, chữ ticker 11–12 px chưa nhìn bằng mắt.
- Chưa thử `localStorage` và đổi giao diện giữa phiên: bia T3/R, V4 đọc token màu lúc tải (như v3b).

**Con trỏ và khoá**
- Chưa thử Held/Reanchor trên máy thật. Giả thuyết cần đo: 250 ms / 3° / 5 mẫu có hợp tư thế ngồi thật không; một lần quay sang mép phải rồi về giữa có cần ≥ 2 lần khoá không; 12° là mốc cảnh báo của chủ dự án (chưa biết cổ chịu được bao nhiêu).
- `OFF_MAX` 22°/14° và việc "chờ thay vì nhảy" là lựa chọn của tôi (mục trên). Chưa thử trường hợp đầu về phía ngược chiều điểm giữ.
- Kim hướng đầu dùng ánh xạ không offset từ góc đã lọc; dài tối đa 48 px; chưa xem có gây hiểu nhầm là con trỏ thứ hai (rủi ro cd/ga đã nêu).
- Đổi cỡ cửa sổ khi đang khoá: điểm giữ co giãn theo tỉ lệ cửa sổ (cd), nhưng hình đã vẽ **không** co giãn (v3). Hai thứ có thể lệch nhau.
- Rest tự thoát và Tạm dừng/Tiếp tục: xem "Khác với thiết kế".

**Âm thanh**
- Cả bộ cắt đoạn mới **chưa chạy dưới mưa thật**. Hằng số (2 hop onset, 6 hop kết thúc, hold +5 dB, YIN hold 0,72, SFM margin 0,10, nền ≥ 0,55, MAD ≤ 0,15, coverage 80%) là giả thuyết của cd. Log cũ (`h4-log-…06-13-32…json`) không có nhãn từng lần nói nên không dùng để chạy lại; chưa chứng minh nó tách `ah` khỏi mưa.
- Tính liên tục của dòng khung dùng hiệu số mẫu tuyệt đối (> 2 hop = gián đoạn); nếu `idx` của `VJ.Framer` không mang nghĩa "mẫu cuối của khung" như tôi giả định (theo cách `rawWindow` dùng ở v2), mọi hop sẽ bị coi là rời nhau và không bao giờ có lượt. Kiểm đầu tiên: `__h4.audioSec[*].gateOpenFrac` > 0 và có `candidates` mới.
- SFM nền tính trên phổ khung pre-emphasis (như v2); trong phòng yên `B` có thể < 0,55 nên luật SFM bị bỏ qua (`sfm-skipped`), đúng ý cd nhưng nghĩa là chỉ còn YIN/posterior/d² làm cổng.
- Veto câm cần 3 hop YIN ≥ 0,72: nếu đọc to vẫn gây click nhầm, cd gợi ý bỏ demo câm; chưa đo.
- Phiếu nhãn dùng hop hold thay vì mọi hop mở: posterior/d² trên mẫu dạy lấy cùng cách, nhưng `D2_FACTOR` 1,5 chưa kiểm lại.

**Hàm cá nhân**
- Thang `z` của landmark (giả định cùng thang `x`) và tên blendshape (`mouthSmile*`, `mouthPress*`…) chưa xác minh; thiếu tên thì 0 và ghi log. 11 chiều với ~300 khung/lớp chưa tách thử.
- Ngưỡng 30 khung/lớp (km nêu 50) và hiệu chỉnh nhanh ≈ 15 s cho bước hàm là ước tính, chưa đo đồng hồ. Tổng thời gian hiệu chỉnh ≤ 90 s / ≤ 60 s chỉ là mục tiêu: đồng hồ trong thẻ sẽ cho biết, và lượt trượt âm kéo dài thêm.
- Độ sáng lấy mẫu từ `<video>` qua canvas 32×24; chưa kiểm khi thẻ nghe thu gọn (video ẩn `visibility`).
- Cổng chất lượng có thể báo "không đo được" quá nhạy ở tư thế bình thường (IOD 60 px ở camera 640×480).

**Lịch sử và bài thử**
- Thumbnail vẽ lại mỗi khi `revision`/giao diện đổi; chưa thử với > 50 hình. Dải lịch sử ẩn thumbnail khi cao ≤ 700 px hoặc rộng ≤ 1100 px.
- Chặng 3 của V4 đặt A bằng cách gán `D.A` trực tiếp (người thử không đặt A bằng giọng); chặng 4 đếm các `hist-op` theo đúng thứ tự, nên một thao tác thừa trong danh sách liên quan làm FAIL.
- "Hàm câm xác nhận ≥ 4/5" đếm lệnh `jaw` được ghi nhận trong 3,2 s sau mỗi gợi ý, **không** xác nhận nút an toàn (lệnh bị chặn khỏi canvas).
- Bài km đọc `mouthopen` của bộ phân loại và luật cũ (`jaw − nền ≥ 25% biên độ`) tự cài lại trong `tests.js`; không phải đúng mã `mouthCheck`.
- `tests.js` đọc ba token màu một lần khi tải (như v3b).

**Giữ từ v3/v3b/v2, vẫn chưa kiểm**: trang chưa mở trong Chromium; CSP với worklet và WASM; dấu/trục ma trận pose; căn giờ âm–hình; `posterior` nhiệt độ 1 gần như luôn > 0,75; từ tính; khựng đo bằng rAF; "0 upload dữ liệu dẫn xuất" chỉ kiểm bằng đếm tài nguyên + đọc mã + DevTools; ánh sáng thấp, kính, râu; n = 1.

**Kiểm tĩnh đã làm (v4)**: tìm theo cấu trúc mã trong `app.js`, `tests.js`, `voicing.js`, `mouth.js`, `history.js` không có `fetch(`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`; `index.html`/`style.css` không có URL ngoài, `@import`, `url(…)`, web font; `vj-core.js`, `vendor/`, `run-h4.cjs`, log không bị sửa. Các URL GitHub chỉ nằm trong chú thích ghi nguồn.

**Đọc lại lần 2 (run 2, vẫn không chạy mã)**: đối chiếu các mục của `PROMPT-v4.md` với phần mã đã đọc và không thấy mục nào bỏ dở trong phần đó. **Chưa đọc lại lần này**: logic các chặng V4 và bài hàm trong `tests.js` (từ khoảng dòng 620), `mouth.js`, `history.js`, `style.css`; bố cục 1366×768 / 1920×1080 chưa kiểm. Đã đọc tay `app.js` (hằng số, `onDetection`, clutch, `onBurstEnd`/`judgeShared`, `jawStep`, lịch sử, `activate`/`route`, `drawClutch`), `tests.js` (hiệu chỉnh 7 bước, tab V4 có trong `TABS`/`PANES`), `voicing.js` (`createSegmenter`: `running`, `last`, `vetoT`, `noise` là getter/thuộc tính đúng như `app.js` dùng) và `index.html` (nút Khoá, Menu, Lịch sử cố định trên thanh công cụ; dải lịch sử; thẻ nghe). Mọi thành viên của `H` mà `tests.js` lấy ra đều có trong `export const H`; `index.html` chỉ nạp `vj-core.js` và `tests.js` (module), còn `app.js`, `voicing.js`, `history.js`, `mouth.js`, `icons.js` được `import` nối tiếp. Việc đọc này **không** bắt được lỗi chạy; không sửa mã ở lần này. `icons.js` có từ run 1 nằm ngoài danh sách tệp được sửa của prompt, nên để nguyên.
