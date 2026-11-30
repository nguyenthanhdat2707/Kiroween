# GA signals (~10 phút) — Live feedback UX ("máy đang nghe", khoá/clutch, Nghỉ giọng, undo)

**GA-P (vị trí):** Giữ layout Excalidraw-like của `PROMPT-v3-ui.md` (canvas toàn màn hình + panel nổi Lantern), nhưng nâng 4 điểm để xoá mù trạng thái và lỗi chế độ:
1. **Thẻ "Máy đang nghe" (`#listen`, góc trên phải) — 3 tầng rõ ràng:**
   - **Tầng nhãn lớn + độ tin cậy:** hiện nhãn đang thắng (`ah` / `ee` / `oo` / `~ tiếng ồn` / `? chưa chắc` / `· im lặng`) kèm `%` posterior và viền + biểu tượng chữ (không chỉ màu — WCAG 1.4.1).
   - **Tầng 3 thanh lớp (`ah · ee · oo`):** đọc `A.cls.post[0..2]` trực tiếp kèm vạch ngưỡng (`0.75`) và cờ `d² > 1.5×p95` để user thấy âm đang nghiêng về lớp nào hay bị loại vì lạ phổ (`unknown-d2`).
   - **Tầng ticker 3 sự kiện gần nhất + lý do bị từ chối kèm cách sửa** (lấy ý tưởng từ Talon HUD `HeadUpEventLog` có TTL ~9 s + Dragon Results Box): ví dụ `✗ quá dài (460 ms > 400 ms) — nói ngắn lại` hoặc `✗ chưa khớp mở hàm — há miệng khi nói ah`, thay cho 1 dòng mã lỗi kỹ thuật.
   - **Screen reader (WCAG 4.1.3 / ARIA22):** 1 vùng `role="status" aria-live="polite" aria-atomic="true"` chỉ đọc **sự kiện rời rạc** (chốt lệnh, bị từ chối, khoá/mở khoá, bước hiệu chỉnh, undo); không gắn `aria-live` lên meter từng khung.
2. **Phản hồi Khoá/Clutch ngay tại điểm nhìn (`#ov` + `#ctl`/`#listen`):**
   - **Dấu neo cố định** tại `(x_lock, y_lock)`: vòng nét đứt amber/candle + biểu tượng ổ khoá + nhãn chữ `KHÓA`.
   - **Đường nối từ neo → hướng đầu hiện tại:** vẽ tia nét đứt mảnh + bóng mờ con trỏ hướng đầu (`head aim ghost`) so với neo, để khi quay đầu lại nhìn màn hình user thấy ngay mình đang lệch neo bao nhiêu trước khi mở khoá.
   - Phân biệt tường minh **Khoá chủ động (clutch)** với **Nghỉ tự động (`rest-turn` / `rest-face-lost`)** ở cả con trỏ và `#stateMsg` để tránh mode error.
3. **Phản hồi Nghỉ giọng (Voice-Rest):**
   - Vòng tiến trình mở/khép hàm (`J.progress`) vẽ ngay quanh con trỏ kèm nhãn giai đoạn (`Há…` → `Khép để chốt`), cộng huy hiệu `Mic: chỉ chặn nói` trong `#listen` và flash `Bị tiếng nói chặn (speech-veto)` khi mic cắt ngang.
4. **Undo có xem trước & dải lịch sử (`#historyStrip`, góc dưới trái trên `#hud`):**
   - Lấy vị trí quen thuộc của Excalidraw (`Footer.tsx` bottom-left `UndoRedoActions`) và tldraw (`DefaultQuickActionsContent.tsx`): đặt **dải lịch sử thu gọn** gồm nút `Hoàn tác (N)` + **≤ 5 chip hình gần nhất** (icon Line/Circle + chấm màu + cỡ nét).
   - Khi hover nút `Undo` hoặc kích hoạt chế độ **Xóa nhiều (lặp `oo` / giữ đếm ngược)**: tô sáng hình sắp bị xoá trên canvas `#ov` (nét đứt đỏ `#FF7A7A` + halo) **và** hiện đồng hồ đếm ngược 1.5–2 s trước mỗi bước xoá tiếp theo khi xóa dài, để user huỷ kịp trước khi mất hình.

## Bằng chứng đã mở đến phút 10
- **ĐÃ XÁC MINH** mã nguồn H4 v3: `ROOT/docs/experiments/h4/{index.html,style.css,app.js}` (`#listen` chỉ có 1 dòng `#lastCmd` + 1 dòng `#lastRej`, `A.cls.post` và `A.cls.d` chưa hiển thị ra UI, `flashHear()` chỉ được test gọi, `undoOne()` pop thẳng `D.shapes` không có xem trước hay dải lịch sử).
- **ĐÃ XÁC MINH** Lantern design system: `ROOT/docs/clarification/product/design-system/{DESIGN-SYSTEM.md,tokens.css}` (contrast ≥ 4.5:1, text-first, không dùng màu đơn độc, không `aria-live` trên số từng khung).
- **ĐÃ XÁC MINH** Talon HUD (`chaosparrot/talon_hud`, `README.md`, `widgets/eventlog.py`, `CUSTOMIZATION.md`): event log lấy cảm hứng FPS HUD, mặc định TTL 9 s, có nút giữ/đóng băng, và hiển thị `rejected_commands` dưới dạng warning.
- **ĐÃ XÁC MINH** Excalidraw (`packages/excalidraw/components/footer/Footer.tsx`, `actions/actionHistory.tsx`) & tldraw (`DefaultQuickActionsContent.tsx`, `HistoryManager.ts`): Undo/Redo gắn với góc dưới-trái canvas, vô hiệu hoá (`disabled={isUndoStackEmpty}`) khi rỗng, chặn undo khi đang vẽ dở (`!appState.newElement` / `hasPendingGesture()`).
- **ĐÃ XÁC MINH** W3C WCAG 2.2 Understanding SC 4.1.3 Status Messages & Technique ARIA22 (`role="status"` = `aria-live="polite"` + `aria-atomic="true"` không cướp focus).

Đang tiếp tục: xác minh chi tiết Nuance Dragon Results Box + Apple Head Pointer / Voice Control overlay, rồi vào ~15–20 phút đọc `RUN/{cc,kc,cd}/signals.md` + `findings.md` để viết phản biện ở `challenges.md`.
