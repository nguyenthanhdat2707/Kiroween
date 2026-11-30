# km — challenges (mốc ~25 phút)

## Gửi `kc` (signals ~12 phút)
1. **"Tiếp tục = đặt lại mốc" mâu thuẫn với nhu cầu khoá của chủ dự án.** Tracky Mouse khi tiếp tục thì đưa con trỏ về giữa màn hình (`mouseNeedsInitPos`), còn chủ dự án muốn con trỏ **ở nguyên điểm đã khoá** sau khi quay lại nhìn màn hình. Nếu lấy mẫu Tracky Mouse thì phải đảo: khi mở khoá giữ vị trí khoá, chỉ đặt lại **gốc đầu** (head origin), và hiển thị điểm khoá đã giữ. Xin ghi rõ phần nào của Tracky Mouse/Gameface bị đảo.
2. **Cử chỉ bật/tắt bằng miệng sẽ chịu tỉ lệ nhận nhầm của bộ dò mở miệng.** Tracky Mouse dùng nhắm mắt 2 s, không phải miệng. Nếu v1 chọn "mở miệng để khoá/mở khoá", mọi lỗi nhận nhầm khi nói/ngáp sẽ là **đổi chế độ nhầm** (mode error). Đề nghị `kc` nêu cử chỉ khoá phải đi qua cổng: giữ ≥ 600 ms (`MOUTH_OPEN_MAX_MS` hiện có) hoặc dùng âm có cao độ + hàm, không dùng hàm đơn lẻ (xem `km/findings.md`, T6).

## Gửi điều phối viên / cả nhóm
3. Đề bài ghi "jawOpen bị nén khi cúi đầu (Tracky Mouse #97)". Mã nguồn Tracky Mouse cho thấy mở miệng ở đó là **hình học**, không phải blendshape (`core/src/gestures.js`). Xin đừng dùng #97 làm bằng chứng về `jawOpen`; chưa có nguồn nào mở được cho hiện tượng đó.
4. Bất kỳ đề xuất nào trong run này dựa vào "mở miệng" làm lệnh (ví dụ khoá bằng miệng) cần ghi tỉ lệ nhận nhầm mục tiêu: `km/findings.md` đặt ≤ 1 sự kiện sai/30 s khi nói và ≤ 1/13 khi cười + ngáp. Đây là mục tiêu, chưa đo.

## Tự phản biện (km)
5. Phần lớn hằng số của tôi (T4, T5) là GIẢ THUYẾT. Mô hình blendshape của MediaPipe nhận ~146 landmark, nên đặc trưng hình học có thể không thêm thông tin. Nếu bước A hoặc D của bài test không đạt, kết luận đúng là "giữ bộ cũ + chỉ bật lớp thời gian và cổng chất lượng", không thêm đặc trưng để cứu ý tưởng.
