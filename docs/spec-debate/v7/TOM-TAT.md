# v7 — Bản chờ duyệt: hoàn thiện nét và lưới chấm

Đây là đề xuất, chưa triển khai. Ưu tiên giúp hoàn thiện nét trước, thêm lưới sau. Mọi con số mới đều tạm thời, sẽ chỉnh theo bản ghi thao tác và lần dùng thật của anh.

## Anh sẽ thấy và làm gì?

Khi dùng **Bút chì**, nét tay vẫn hiện bình thường. Nếu đủ rõ hình, app hiện đường nét đứt có viền tương phản và chữ **“Chốt để hoàn thiện: hình tròn…”**. Nó không kéo con trỏ hay bắt nét bút chạy theo lưới.

App chỉ gợi ý sau khi đã có nhiều bằng chứng: khoảng ba phần tư vòng tròn, hoặc ba cạnh chữ nhật rồi bắt đầu cạnh cuối. Chữ L không tự biến thành hộp; nét cong bất kỳ không tự nối thành hình. Tam giác vẫn được chỉnh khi vẽ khép kín. Nét thẳng không tự kéo dài đến chấm xa.

Anh chốt bằng cách đang dùng: nhắm giữ mắt bấm, dừng con trỏ nếu đã bật cách chọn này, chuột hoặc nói “chốt/xong”. Không thêm động tác hay đổi hàng nút. Hình được giữ từ lúc bắt đầu chốt; lệch đầu khi nhắm mắt hoặc nói không được đổi sang gợi ý khác.

**Cần duyệt rõ:** với cách chọn bằng dừng, đứng yên xem gợi ý cũng có thể chốt theo thời gian dừng hiện tại. App báo **“Giữ yên sẽ chốt hình”** kèm tiến độ; không tự tăng thời gian chờ.

- **Đang vẽ:** Hủy/mắt quay lại bỏ cả nét dở, không chỉ bỏ gợi ý.
- **Đã chốt và được sửa hình:** Hoàn tác lần đầu trả lại nét tay; lần tiếp theo xóa nét. Làm lại khôi phục hình đã chỉnh.
- Vẽ tiếp không chắc làm mất gợi ý: đi tiếp cho kín vòng tròn có thể giữ nó. Muốn giữ nét tay, **chốt rồi Hoàn tác**.

Nếu gợi ý không còn hợp lệ khi kiểm tra thời điểm chốt, app giữ nét tay. Gợi ý tắt khi tẩy, khóa trỏ, nghỉ hoặc mất khuôn mặt. Nét ghì sát mép không được dùng để đoán cạnh hình.

## Lưới và cài đặt

Chấm nền cách nhau tạm **0,5 cm theo đơn vị bản vẽ**, không phải số đo thật trên màn hình. Đầu/cuối đường và tâm hình có thể hút vào điểm của hình có sẵn trước, rồi đến chấm lưới. Vòng nhỏ chỉ điểm sẽ đặt; điểm hút được giữ ổn định để tránh nhảy. Bút chì và nét tẩy không hút từng chấm. Lưới và gợi ý không vào PNG.

Trong **Cài đặt ▾**, đề xuất bật mặc định **Lưới chấm** và **Gợi ý hoàn thiện**. Tắt gợi ý vẫn giữ tự chỉnh hình khi nhấc bút hiện nay. Tắt **Tự chỉnh hình** tắt cả sửa hình lẫn hút điểm; có thể tắt lưới riêng.

Codex đã kiểm tra: app hiện vẽ được elip đúng. Nhận định trước đó về lỗi bộ vẽ elip là sai và đã rút lại.

Xem [DECISION-v7.md](DECISION-v7.md) để duyệt chi tiết, đặc biệt việc **dừng xem có thể chốt** và **chốt rồi Hoàn tác để giữ nét tay**.
