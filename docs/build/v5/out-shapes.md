Đã triển khai **13 hình được nêu tên**, đường cong 3 điểm, Bút chì và bảng Hình mẫu. Quyết định ghi “14 stamps” nhưng chỉ liệt kê 13; tôi không tự thêm hình.

Thiết kế dùng chung dữ liệu nét viền cho thumbnail, preview và ảnh xuất; độ dày nét không đổi theo kích thước hình. Panel có target thật và chặn nền. Tại 1366×768: hàng trên **80×70 px**, khoảng bảo vệ Stop **101 px**, ô panel **180×112 px**.

14 tệp thay đổi trong `apps/web/src`:

- `app.ts`, `audio/spoken.ts`
- `model/{index,voiceIntent}.ts`
- `draw/model/{stamps,operations,voiceShapes}.ts`
- `draw/render/index.ts`
- `core/{session,commandTable}.ts`, `layout/index.ts`
- `ui/{screens,overlay,wordsCard}.ts`

Kiểm chứng:

- Hai lệnh typecheck yêu cầu đều sạch; kiểm tra import/purity sạch.
- Unit toàn bộ: **835 pass, 12 fail, 1 skip**. [Log](/tmp/kiroqeen-shapes-unit.log).
- Lỗi dự kiến: `wordsCard.test.ts:78` vẫn mong “vẽ tự do (hạ bút)”, nay là “bút chì (hạ bút)”.
- 11 lỗi `eyeCheck.test.ts` liên quan thay đổi đồng thời về thời gian giữ mắt; tôi giữ nguyên phần đó.
- Chạy lại hai bộ face/words-card: **44 pass**, chỉ còn lỗi đổi tên trên.
- Kiểm tra bổ sung cho hình, curve, Hủy, undo/redo và luồng xuất PNG đã pass.

Không sửa test/spec, thêm dependency, dùng mạng hay commit/push. Chưa kiểm tra trực quan/camera thực tế hoặc chạy gate `READY`.