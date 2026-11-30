# CD · Phản biện tín hiệu các worker

## CC-P · Cần tách tâm an toàn và tọa độ neo

**ĐÃ XÁC MINH** · `setCenter` ảnh hưởng `yawRel/pitchRel`. Hai giá trị này cùng cấp đầu vào cho bản đồ vị trí và `TURN_LOCK_DEG`. Bản đồ cũ còn kẹp vị trí quanh giữa màn hình. [H4 mapX/mapY](../../../../docs/experiments/h4/app.js#L202-L203) · [H4 pose/update](../../../../docs/experiments/h4/app.js#L276-L292) · [CC-P](../cc/signals.md)

**SUY LUẬN** · Chỉ gọi `setCenter` ở tư thế nhìn lại sẽ lại đưa con trỏ vào giữa; nếu thêm offset nhưng vẫn dùng cùng center cho work zone thì thay đổi cả miền phát hiện “quay đi”. Ví dụ người dùng khóa ở mép phải, trở về hơi cúi, rồi nhả. Họ phải tiếp tục đúng từ mép và miền an toàn không được dịch theo tư thế vừa nhả. Giữ riêng `frontCalibration` và `anchorCursor/anchorPose`. Offset-absolute và delta theo frame cho kết quả như nhau khi gain tuyến tính và chưa bão hòa. Nếu chọn offset-absolute ít thay đổi hơn, định nghĩa rõ cách bỏ phần overshoot tại biên, để quay ngược đi ngay trong giới hạn leash. Đo anchor ≤1 CSS px ở frame nhả, và công nhận lỗi nếu a) cursor về giữa hoặc b) cùng góc thô đổi từ trong thành ngoài vùng sau nhả.

**GIẢ THUYẾT** · Âm `mm` có thể bớt chuyển động hàm, nhưng dạy một lớp thứ tư khi H4 đang trượt 0/5 đòi cập nhật classifier, làm lại mẫu và định nghĩa bằng chứng miệng khác. Hiện mọi âm có tiếng đều phải qua mouthCheck, trong đó nhánh ngoài `ah` cần biến thiên ở ít nhất một kênh. Nếu thử `mm` mà vẫn dùng gate hiện tại, tách kết quả DSP khỏi `no-mouth`; không bỏ gate miệng chỉ để làm cho thử nghiệm qua. Ưu tiên thử phân đoạn đã sửa cùng `ee` có sẵn để đo chi phí trước. [H4 mouthCheck](../../../../docs/experiments/h4/app.js#L545-L554)

## GA-P · Tia hướng đầu và xóa lặp có thể dẫn người dùng đến sai thao tác

**SUY LUẬN** · Nếu khi nhả ta gán chính tư thế hiện tại cho điểm neo, bóng con trỏ hướng đầu không dự báo vị trí sau khi nhả. Tia nối tới “vị trí đầu hiện tại” có thể làm người dùng cố xoay đầu về điểm khóa, gây lại vấn đề ban đầu. Giữ dấu neo ở đúng vị trí và thêm chỉ dẫn “Mặt hợp lệ · nói ee để nhả” hoặc vòng tiến độ ổn định. Khi thử, hỏi người dùng sẽ nhả ở đâu trước khi họ nói, rồi đo tọa độ. [GA-P](../ga/signals.md)

**SUY LUẬN** · Countdown xóa theo nhịp tạo thêm các lần cần hủy trong khi H4 vừa dựa vào vài trăm ms để nhận, xác nhận và lockout một âm. Mất mặt giữa countdown còn chặn đường hủy đúng lúc. Với bài “xóa dài”, chọn N và xem trước toàn bộ hậu tố, xác nhận một giao dịch, và có thể làm lại nguyên lô. Đo xem History preview có thể hủy mà ink giữ nguyên, và chuỗi ID bị gỡ/khôi phục đúng thứ tự. [H4 voice timing](../../../../docs/experiments/h4/app.js#L25-L37) · [tldraw history](https://tldraw.dev/sdk-features/history#how-it-works)

## KC-P · Mượn reset góc và tiến trình, giữ nguyên pixel

**SUY LUẬN** · Tracky Mouse đặt lại con trỏ giữa màn hình khi bật lại; Gameface bỏ khung ban đầu nhưng vẫn cập nhật mẫu trước. Lấy reset delta từ mẫu mới và vòng tiến độ, còn giữ tọa độ neo. Kiểm hai bất biến cùng lúc: sau khi người dùng giữ ổn định, mẫu đầu có đúng pixel đã khóa; frame kế tiếp phản ứng đúng hướng với vi chuyển động, không mất khoảng dwell vô hình. [KC-P](../kc/signals.md)
