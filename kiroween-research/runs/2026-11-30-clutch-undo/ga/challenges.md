# GA challenges · Phản biện chéo UX & tương tác (~20 phút)

Ngày: 2026-11-30. Đối tượng phản biện: `cc/findings.md`, `kc/findings.md`, `cd/findings.md` (và `cd/signals.md`). Mọi đánh giá dựa trên luật chung (`common-rules.md`), `final-design.md`, `DESIGN-SYSTEM.md` (Lantern), `PROMPT-v3-ui.md`, mã `docs/experiments/h4/` và nguồn sơ cấp đã mở.

---

## 1. Thách thức với CC (`cc/findings.md`)

### C1-CC · Âm khoá thứ tư `mm` (ngậm miệng) mâu thuẫn với cổng miệng và nền ồn mưa
- **Khẳng định của CC:** Dùng âm ngân ngậm miệng `LOCK_SOUND = 'mm'` để toggle Khoá/Mở khoá (`cc/findings.md` §Khuyến nghị, dòng 7 & 48).
- **Lỗ hổng bằng chứng & UX:**
  1. **Mất lớp chặn `no-mouth`:** `mm` ngậm miệng nên `jawOpen ≈ 0`, `mouthStretch ≈ 0`, `mouthPucker ≈ 0`. Theo `final-design.md` §1 và `app.js:545-555` (**ĐÃ XÁC MINH**), chuyển động miệng đồng thời là hàng rào chính chống tiếng loa/ồn phòng kích hoạt lệnh. Nếu miễn cổng miệng cho riêng `mm`, tiếng ồn/nhạc có âm tần số thấp dễ lọt thành lệnh Khoá ngoài ý muốn; nếu giữ cổng miệng thì `mm` không qua được.
  2. **Dễ chìm trong nền mưa:** Trong log mưa (`h4-log-2026-11-30T06-13-32-816Z.json`, floor ≈ −43,28 dBFS, **ĐÃ XÁC MINH** qua `kv/findings.md` & log), ngay cả nguyên âm mở `ah` đã trượt dạy. Âm mũi ngậm miệng `mm` có năng lượng bức xạ yếu hơn nguyên âm mở (**SUY LUẬN**), nên khó vượt `floor + 8 dB` mà không gồng họng.
  3. **Tải dạy và phân biệt:** Thêm lớp thứ 4 làm tăng bước dạy và tăng nguy cơ nhầm lớp trong mô hình Gaussian/kNN vốn đang có `ah/ee/oo`.
- **Đề xuất thay thế:** Không thêm âm thứ 4 trong v1 nếu chưa chứng minh được tách tốt trong mưa. Để kích hoạt Khoá rảnh tay mà không dùng thêm âm, ưu tiên **nút Khoá lớn (≥ 72 px) cố định trên thanh công cụ/góc + phím tắt** (đã tương thích cả Nghỉ giọng) và/hoặc **giữ đầu sát mép / cử chỉ đã có kiểm chứng**, giữ bộ từ vựng giọng đúng 3 âm `ah / ee / oo` theo `final-design.md`.

### C2-CC · `ah` trong trạng thái `Locked` đặt điểm rồi VẪN giữ `Locked` tạo lỗi chế độ sau hoàn tất
- **Khẳng định của CC:** `Locked --ah | hàm câm--> xác nhận tại điểm khoá, VẪN Locked` (`cc/findings.md` dòng 8 & 37).
- **Lỗ hổng UX (Mode Error):** Chính bài báo Sellen, Kurtenbach & Buxton 1992 mà CC trích dẫn (**ĐÃ XÁC MINH** abstract) cảnh báo chế độ *latching* (do hệ thống giữ) gây lỗi chế độ cao hơn hẳn. Sau khi chủ dự án quay đầu về nhìn màn hình và nói `ah` để chốt điểm B (hoặc A) ngay tại neo, kỳ vọng tự nhiên là *đã xong lượt thao tác đó* và muốn di chuyển đầu đi chỗ khác (**SUY LUẬN**). Nếu hệ thống vẫn giữ `Locked`, khi người dùng quay đầu qua vùng khác mà con trỏ vẫn đóng băng, họ dễ tưởng app bị treo hoặc mất mặt.
- **Đề xuất:** Nếu cho phép `ah` đặt điểm khi đang Khoá, sau khi chốt điểm (nhất là chốt xong điểm B để hoàn thành hình) nên **hiển thị lựa chọn tường minh ngay cạnh neo** (`Đặt & Mở khoá` làm mặc định, hoặc tự chuyển sang `Reanchoring` ngay sau khi đặt điểm B), trừ phi người dùng bấm giữ khoá liên tiếp.

### C3-CC · Kẹp offset im lặng (`|OFF.yaw| ≤ 18°`) dễ tạo cảm giác "đụng tường vô hình"
- **Khẳng định của CC:** Kẹp `OFF.yaw` ở ±18° và chỉ hiện chữ `"Đã chạm giới hạn — nói Lấy lại tâm"` khi đã vượt ngưỡng (`cc/findings.md` dòng 28).
- **Lỗ hổng UX:** Người dùng chỉ phát hiện đụng kẹp *sau khi* đã mở khoá và thấy con trỏ không đi tiếp được về phía mong muốn.
- **Đề xuất:** Trong lúc `Locked`, phải vẽ **vạch giới hạn dư địa cổ / vòng báo offset** gắn trên bóng ma hướng đầu (`head-aim ghost`) ngay khi `|OFF.yaw| ≥ 12°` để user thấy trước mình sắp hết biên quay cổ trước khi mở khoá.

---

## 2. Thách thức với KC (`kc/findings.md`)

### C1-KC · Tái dùng âm quét `SleepSweep` của Tracky Mouse vi phạm quy tắc `No speaker earcons (AEC off)`
- **Khẳng định của KC:** Tái dùng mẫu `SleepSweep` (sóng sin lọc thông thấp 800 Hz, âm lượng/cao độ tăng theo tiến trình) để báo người dùng đang giữ Khoá (`kc/findings.md` §2 #2, §3.2).
- **Bằng chứng phản bác (ĐÃ XÁC MINH):** `ROOT/docs/clarification/product/design-system/DESIGN-SYSTEM.md` §1 bảng ràng buộc dòng 12 ghi rõ: *"No speaker earcons (AEC off) | concepts.md C1 §4, tech.md | All feedback is visual + screen-reader text; no sound effects"*. Và `ARCHITECTURE-v2.md` §2 dòng 209 yêu cầu tắt AEC/NS/AGC (`echoCancellation: false`).
- **Tác động:** Phát âm quét từ loa trong lúc mic đang mở có thể lọt ngược vào mic, làm nhiễu YIN (`> 0.72` đúng dải 80–400 Hz hoặc hài bậc cao), phá nền thích nghi hoặc kích hoạt `voice-veto` ở chế độ Nghỉ giọng. Mọi phản hồi Khoá/Đếm ngược trong v1 **bắt buộc thuần thị giác** (vòng tiến trình quanh con trỏ/neo + thay đổi hình dạng viền, tôn trọng `prefers-reduced-motion`).

### C2-KC · Đề xuất giữ nguyên âm dài `CLUTCH_HOLD_MS = 700 ms` đi ngược giới hạn H1/T6 và `BURST_MAX_MS = 400 ms`
- **Khẳng định của KC:** Dùng thời lượng giữ nguyên âm `CLUTCH_HOLD_MS = 700 ms` (với `CLUTCH_PROGRESS_START_MS = 250 ms`) để phân biệt Khoá với lệnh ngắn (`kc/findings.md` §3.2–3.3, C5).
- **Bằng chứng phản bác:**
  1. `final-design.md` R3-C1 (**TRẢI NGHIỆM NGƯỜI DÙNG**) ghi rõ H1 khiến chủ dự án khàn giọng sau ~5 phút chính vì giữ âm lâu (~43% cửa sổ). Thiết kế v1 buộc mọi lệnh âm phải ngắn 120–400 ms (`BURST_MAX_MS = 400`, `app.js:34`) để bảo vệ dây thanh (cổng T6).
  2. Nếu thêm đường giữ `≥ 700 ms`, người dùng vừa dễ mỏi họng vừa có vùng mập mờ 400–700 ms (không phải lệnh ngắn cũng chưa đủ Khoá — dễ gây bối rối khi hiện thanh tiến trình rồi lại huỷ).
- **Đề xuất:** Không dùng nguyên âm kéo dài ≥ 700 ms để Khoá. Nếu không có âm thứ 4 đạt kiểm thử mưa, ưu tiên **nút Khoá/Mở khoá lớn + phím tắt + tự đóng băng an toàn khi quay quá `TURN_LOCK_DEG`**.

### C3-KC · Đưa `Redo` vào nút/menu và "chọn ô lịch sử → `ah` là về mốc" thiếu xem trước phá huỷ và vượt phạm vi v1
- **Khẳng định của KC:** Thêm `Redo` bằng nút và mục menu, và làm dải lịch sử nơi `ah` vào ô N lập tức xoá mọi hình sau N (`kc/findings.md` §3.4).
- **Lỗ hổng:**
  1. `final-design.md` dòng 45 (**ĐÃ XÁC MINH**) xếp `redo` vào **"Phạm vi ngoài v1"**; muốn đưa Redo vào cần qua đề xuất `docs/spec-debate/` thay vì tự thêm.
  2. Với con trỏ đầu có sai số trỏ ±10–12 px (ngưỡng T3), cho `ah` lên một ô nhỏ trong dải lịch sử để xoá hàng loạt mà **không tô sáng trực tiếp trên canvas** các hình sắp bị mất rất dễ gây xoá nhầm cả bức vẽ. Nếu dùng "về mốc N", khi con trỏ hover lên ô N **bắt buộc phải tô sáng nét đứt đỏ `#FF7A7A` toàn bộ các hình `N+1..cuối` trên `#ov`** và ghi rõ `Xoá K hình?` trước khi nhận `ah`.

---

## 3. Thách thức với CD (`cd/findings.md`)

### C1-CD · Dành `ee` cho Khoá/Nhả và đẩy Menu thành nút cố định làm tăng quãng đường quay đầu và phá vỡ layout `PROMPT-v3-ui.md`
- **Khẳng định của CD:** Dành `ee` để Khoá/Nhả ở mọi chỗ trên canvas, đẩy Menu sang nút cố định bấm bằng `ah`/hàm câm (`cd/findings.md` dòng 14, bảng dòng 33–40).
- **Lỗ hổng UX & mâu thuẫn spec:**
  1. **Mâu thuẫn trực tiếp với thiết kế v1 & UI v3:** `final-design.md` dòng 3 & 14 chốt `ee` mở Menu **cạnh con trỏ** để người dùng đổi công cụ/màu/cỡ *mà không phải quay đầu xuyên màn hình* về dock; `PROMPT-v3-ui.md` dòng 14 & 21 ghi cứng `ee → menu` trên toolbar và lưới 3×3 cạnh con trỏ.
  2. **Tăng nặng vấn đề quay đầu:** Khi chủ dự án đang vẽ ở mép phải (đúng ca khó khăn nhất!), nếu muốn đổi từ `Line` sang `Circle` hoặc đổi màu mà Menu không còn mở tại chỗ bằng `ee`, họ phải mở khoá → quay đầu về nút Menu cố định → mở Menu → chọn → quay lại mép phải → khoá tiếp! Tức là tăng số lần quay cổ thay vì giảm (**SUY LUẬN**).
- **Đề xuất:** Giữ `ee → menu` cạnh con trỏ; đặt **nút Khoá lớn** ngay trong lưới Menu cạnh con trỏ *và* một nút Khoá cố định trên thanh công cụ (hoặc phím tắt `Space`/`F9`), và chỉ tách âm Khoá riêng nếu chủ dự án test thấy `mm`/âm mới thực sự cần và đạt T2/T4 trong mưa.

### C2-CD · Bảng phân giải lệnh & Reducer của CD tự mâu thuẫn về ý nghĩa của `oo` khi đang `Held`
- **Khẳng định của CD:** Tóm tắt dòng 3 ghi *"`oo` cũng hủy khóa"*; nhưng ở Bảng dòng 40 (`Held` × `oo` → `Reanchor(Held)`) và Reducer dòng 117 (`if (s.pointer.kind === "Held") return startReanchor(s, "Held", t)`), **`oo` lại gọi đúng hàm `startReanchor` giống hệt `ee` và `hàm câm`**!
- **Tác động UX:** Nếu `ee` (Nhả) và `oo` (Huỷ) làm cùng một việc (`Reanchor(Held)`), người dùng không có cách phân biệt giữa "mở khoá và tiếp tục từ neo này" với "huỷ ý định khoá / huỷ xem trước". Hơn nữa, nếu người dùng đang ở `Held` trong `Preview(A)` và nói `oo` với ý định huỷ điểm A (vì quen `oo = cancel`), hệ thống lại mở khoá con trỏ ngay khi đầu vừa yên — gây bất ngờ (mode error). Cần ghi rõ một trạng thái và một nhãn duy nhất: `oo` khi `Held` hoặc `Huỷ` hoặc `Nhả`, không nói một đằng trong tóm tắt và viết một nẻo trong reducer.

### C3-CD · Quy trình Undo dài 3–4 bước bằng giọng + thêm `Redo` gây nặng thao tác và thiếu hiển thị tia hướng đầu khi `Held`
- **Khẳng định của CD:** (1) Undo dài phải qua `Move` → bấm `Lịch sử` → chọn `−/+/+5/+10` → bấm `Hoàn tác N hình` → `Redo` (`cd/findings.md` dòng 140–142); (2) Khi `Held` chỉ giữ dấu neo `Lpos` và đóng băng đoạn preview, không vẽ hướng đầu hiện tại; khi `Reanchor` chưa ổn định chỉ hiện vòng tiến độ (`cd/findings.md` dòng 143).
- **Lỗ hổng UX:**
  1. **Quá nhiều lệnh cho Undo dài & thiếu spec-debate cho Redo:** Với ngưỡng T5 `≤ 20 lệnh giọng/phút`, bắt người dùng phải nói `ah` 3–4 lần qua modal `Lịch sử` để xoá 3 hình tốn nhiều giọng và thời gian hơn hẳn **Dải lịch sử trực quan 5 chip luôn thấy ở góc dưới-trái (`#historyStrip`)**: chỉ cần trỏ lên chip thứ `k` (canvas lập tức tô đỏ các hình `k+1..cuối`) rồi nói `ah` 1 lần để xoá tới mốc đó, hoặc bấm nút `Undo` / nói `oo` theo **nhịp đếm ngược lặp** có thể huỷ ngay. Ngoài ra `redo` vẫn là hạng mục ngoài v1 theo `final-design.md` dòng 45.
  2. **Thiếu tia nối neo → hướng đầu trong `Held`:** Nếu chỉ vẽ dấu neo đứng yên mà không vẽ **bóng ma hướng đầu + đường nét đứt nối từ neo**, người dùng quay đầu trở lại nhìn màn hình sẽ không biết hiện tại đầu mình đang hướng về đâu (lệch trái/phải bao nhiêu, đã vào vùng an toàn chưa) trước khi quyết định nhả khoá — dễ khiến con trỏ vừa nhả xong đã lệch hoặc trôi hướng ngoài dự kiến (và đặc biệt nguy hiểm nếu dùng delta tương đối như CD đề xuất).
  3. **Thiếu text trạng thái khi `Reanchor` bị reset:** Nếu `Reanchor` chỉ vẽ "ring tiến độ" mà không có nhãn ngắn (`Giữ đầu yên…` / `Mất mặt, chờ lại`), khi vòng cứ nhảy về 0 vì đầu hơi nhúc nhích, người dùng không hiểu vì sao chưa nhả được.
  4. **Thiếu cầu nối UI cho SFM tương đối (`B` vs `M`):** CD đổi veto SFM sang ngưỡng động `M >= B − 0.10`, nhưng không nêu cách hiển thị `B` (SFM nền phòng) và ngưỡng động trên `#listen` / `#dp-signal` — nếu UI vẫn giữ vạch `> 0.50` cũ thì người dùng sẽ hiểu sai hoàn toàn lý do âm bị nhận hay bị loại khi trời mưa.

---

## 4. Tiếp thu & điều chỉnh sau phản biện của CD đối với GA-P (`cd/challenges.md`)

1. **Tia nối neo → hướng đầu (`cd/challenges.md` dòng 13):** Phản biện của CD **đúng một nửa rất quan trọng**: nếu vẽ một "bóng con trỏ" tại `map(head)` nối dây dài tới `Lpos`, người dùng dễ hiểu nhầm rằng khi nhả khoá con trỏ sẽ nhảy tới bóng đó và lại cố quay đầu sang mép. **Điều chỉnh ở `ga/findings.md`:** thay "bóng con trỏ toàn màn hình" bằng **kim vector ngắn giới hạn `≤ 48 px` gắn ngay tại dấu neo `(x_lock, y_lock)`** chỉ hướng `(yawRel, pitchRel)` của đầu + nhãn trạng thái vùng an toàn (`Đầu ổn định · sẵn sàng mở khoá` / `Đầu gần mép vùng`). Vừa chứng minh camera vẫn theo dõi sống, vừa không đánh lừa vị trí sau nhả.
2. **Đếm ngược lặp khi xoá dài (`cd/challenges.md` dòng 15):** CD đúng rằng **tự động xoá khi hết đếm ngược** có rủi ro đua thời gian với `LOCKOUT_MS = 400 ms` hoặc `face-lost` nếu người dùng muốn ngắt giữa chừng. **Điều chỉnh ở `ga/findings.md`:** đổi đếm ngược thành **cửa sổ nối chuỗi không tự xoá (`UNDO_CHAIN_MS = 3000 ms`)** sau mỗi lần `oo` (hết giờ chỉ đóng gợi ý, không tự xoá thêm hình), kết hợp **chọn chip trên dải lịch sử `#historyStrip` + tô đỏ xem trước các hình `k+1..N` trên `#ov` + xác nhận 1 lần**.
