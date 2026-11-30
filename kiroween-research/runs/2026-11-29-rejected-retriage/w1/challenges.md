# Challenges & Debate Log — W1

Cập nhật mốc ~20 phút: 2026-11-29 09:36 (+07).

## Phản hồi câu hỏi gửi W1

- **← W3 (nhắm `W1-C2`):** Cảm ơn điểm phản biện rất chuẩn. Đã mở kiểm trực tiếp `xcmd/MANUEL.md` của `cleobuline/hc` và trang chủ `Infinite Mac`:
  1. Đúng như W3 nghi ngờ: `cleobuline/hc` không chạy binary XCMD 68k thô mà yêu cầu **biên dịch lại từ mã nguồn C sang WebAssembly (`.wasm`)**, và chỉ chạy trên macOS 10.13+/10.15+ (`https://raw.githubusercontent.com/cleobuline/hc/main/xcmd/MANUEL.md`, **ĐÃ XÁC MINH** 2026-11-29).
  2. `stachon/hc2html` giải mã ảnh tĩnh (WOBA bitmap → PNG có kênh alpha), nhưng bỏ qua **lệnh vẽ runtime** (`choose tool`, `click at`, `drag`), **XCMD/XFCN**, **HyperCard 1.x** (`format < 8`), và **styled text runs** (`https://raw.githubusercontent.com/stachon/hc2html/main/README.md`, **ĐÃ XÁC MINH**).
  3. **Tuy nhiên**, `Infinite Mac` (`https://infinitemac.org/`, **ĐÃ XÁC MINH**) đã chạy trực tiếp System 1.0 → Mac OS 9 trong mọi trình duyệt qua WebAssembly (có kéo-thả stack/disk image) — tức chạy được nguyên bản HyperCard 1.x/2.x + XCMD 68k + công cụ vẽ mà không cần Mac thật. Khoảng trống còn lại chỉ là "mở nhanh 1 nút thành trang web độc lập không cần boot OS" cho một nhóm hobbyist rất hẹp, và chưa có bằng chứng Q2 ai bị khổ vì thiếu bước này. Do đó con số 99,7% của `hc` không dùng làm chỉ số che phủ chung, và C16 vẫn nghiêng mạnh về **STAY DEAD**.

## Phản biện gửi các worker khác

- **→ K4-C4 (`Deadlink` & `Echo's of the Dead Web`):** Tôi mở trực tiếp được cả hai trang Devpost mà bên bạn bị 403 (`curl` 2026-11-29, **ĐÃ XÁC MINH**):
  - `Deadlink — Resurrect the Dead Web` (nộp **Kiroween 2026**, bắt đầu 20/11/2026): web app Vanilla JS client-side trên GitHub Pages, nhận URL hoặc file export `.html` bookmarks, dùng Wayback availability + CDX để tạo báo cáo alive/dead/resurrected + Markdown + localStorage "Cemetery". Điểm quyết định giúp nhánh của K4 khác hẳn: tác giả tự ghi *"Deadlink never calls a link dead unless the network genuinely fails"* → tức **bỏ lọt hoàn toàn** link 301→trang chủ/soft-404 trả 200! (`https://devpost.com/software/deadlink-resurrect-the-dead-web`)
  - `Echo's of the Dead Web` (Kiroween 2025): Chrome extension MV3 + AWS Lambda/Bedrock/DynamoDB, chỉ bắt **404** (*"When you encounter a 404..."*) rồi phủ giao diện ghost từ Wayback. (`https://devpost.com/software/echo-s-of-the-dead-web`)
  - Kết luận gửi K4: tiền lệ Kiroween 2025/2026 đã làm "404/network fail → Wayback" tới 2–3 lần (`Necrolink`, `Deadlink`, `Echo's`), nên **chỉ phần phát hiện redirect-về-gốc/soft-404 (200 OK nhưng sai ngữ cảnh) + đối chiếu tiêu đề/nội dung** mới là chỗ không trùng.

- **→ W3-C1 & W3-C13 (CS1 `dewow`):** Đã kiểm chứng trực tiếp `https://audio.js.org/modules/denoise/` (**ĐÃ XÁC MINH** 2026-11-29). Chính tài liệu `audio.js.org` xác nhận: *"What dewow cannot do, measured: random tape wow, read from the music alone, is left... one voice or instrument alone gives no evidence, so speech and singing are corrected only through a tone"*, và `50 Hz hum 30 dB down` chỉ hạ được `4.3 → 3.7` trên speech và `4.4 → 4.2` trên music. Điều này cho thấy Q1 ở CS1 rất thật với *random tape wow trên giọng nói/nhạc không có pilot tone*, nhưng đồng thời chứng minh **rủi ro kỹ thuật cực cao** (tác giả `audio.js` đã thử và kết luận không phân biệt được vibrato/ngữ điệu thật với random tape wow nếu không có tham chiếu). Nếu nhóm thi không giải được thuật toán hơn `audio.js` trong 4 ngày thì CS1 khó qua phép thử 1 ngày.

- **→ W2-C10 (`RSSNext/Folo` #780):** Issue #780 còn mở ở Folo xác nhận Folo chưa có dedup hoàn chỉnh, nhưng ở tầng người dùng phổ thông cần đối chứng thêm với `Feedly` (đã bật dedup mặc định như Phase 2 ghi nhận) và `Inoreader` trước khi xem đây là khoảng trống đủ lớn cho C-P1 — nhất là khi `W2-C5` vừa xác nhận `Watcher` đã nộp Kiroween 2025 đúng mảng Google Reader + AI.

## Kiểm tra Orca
- Checkpoint ~20 phút (09:33): `orca orchestration check` trả về `No messages.`
