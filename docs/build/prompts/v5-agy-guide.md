You write ONE file: docs/HUONG-DAN.md (Vietnamese user guide). Overwrite it. Edit no other file. Do not run builds or
installs, do not use the network. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config,
.env files; do not print environment variables.

Sources of truth (read them; do not invent features): docs/INTERACTION-FROZEN.md (final interaction, do not change or
question it), the current docs/HUONG-DAN.md (keep its tables, extend them), docs/spec-debate/v5/DECISION.md,
docs/spec-debate/v5/DECISION-shapes.md, docs/build/OWNER-TEST-V3.md §0 (setup commands), and the code for exact
labels and texts: apps/web/src/app.ts (controlFaces, CONTROL_HELP, guideLine), apps/web/src/ui/wordsCard.ts,
apps/web/src/calibration/eyeCheck.ts (eye-check steps), apps/web/src/draw/model/stamps.ts (shape names),
apps/web/src/model/voiceIntent.ts (spoken phrases).

Audience: a Vietnamese user who cannot use their hands, and the helper who sets it up. Plain Vietnamese, short
sentences, no jargon. Structure:
1. Ghostbrush là gì (3 câu).
2. Chuẩn bị (người giúp làm): máy, trình duyệt Chrome, camera, ánh sáng, ngồi cách màn hình; lệnh chạy cho người cài
   (scripts/fetch-vosk.sh, npm run dev) trong một khối riêng "Dành cho người cài đặt"; quyền camera/micro.
3. Lần đầu dùng: bấm "Bật camera và micro", nhìn giữa 1 giây, kiểm tra mắt (4 bước, nói rõ từng bước), kết quả.
4. Ba thao tác cơ bản (bảng hiện có): trỏ, chốt (nhắm giữ MỘT mắt tới khi thanh đầy), khoá (nhắm CẢ HAI mắt ~1 giây);
   chế độ dừng con trỏ cho người không nhắm được một mắt.
5. Màn hình: hàng nút trên (từng nút, đúng nhãn trong code), hàng nút dưới (màu, độ dày), vùng vẽ, dòng hướng dẫn,
   thẻ "Hướng dẫn", thanh chạy cạnh con trỏ.
6. Vẽ từng loại (bảng hiện có, chi tiết hơn): đường, tròn, chữ nhật, hình mẫu (liệt kê 13 hình + đường cong), bút chì,
   đổi màu/độ dày, hủy, hoàn tác/làm lại, xuất PNG, nghỉ/tiếp tục, bật/tắt hướng dẫn.
7. Lệnh nói (không bắt buộc): bảng lệnh đúng như parser chấp nhận, kể cả kích thước ("ngôi sao ba phân").
8. Mẹo và xử lý sự cố: không thấy mặt; con trỏ lệch (Căn giữa); thanh chạy không đầy (mở hẳn mắt kia, nhìn thẳng);
   ở mép màn hình lệnh mắt có thể không ăn — quay đầu vào giữa hơn, hoặc dùng nút Khoá / nói “giữ”; nhìn xuống hàng
   dưới; mỏi cổ thì Khoá hoặc Nghỉ; tắt camera chỉ bằng chuột (Stop).
9. Quyền riêng tư: âm thanh và hình ảnh không rời máy.
Keep it under ~250 lines. When done, print a 5-line summary to stdout.
