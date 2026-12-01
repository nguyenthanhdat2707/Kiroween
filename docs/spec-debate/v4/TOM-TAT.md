# Tóm tắt debate v4 — công cụ vẽ rảnh tay (01/12/2026, 00:30–00:45)

## Ai tham gia
| Seat | Góc nhìn                                          | Agent                     | Kết quả        |
| ---- | ------------------------------------------------- | ------------------------- | -------------- |
| 1    | HCI và Accessibility                              | agy, Gemini Hydrogen high | `out-seat1.md` |
| 2    | Thiết kế công cụ vẽ                               | agy, Gemini Neon high     | `out-seat2.md` |
| 3    | Kiến trúc và chi phí làm                          | Kiro, Claude Sonnet 5.5   | `out-seat3.md` |
| 4    | Sàng lọc, chọn bộ tối thiểu                       | Codex, effort medium      | `out-seat4.md` |
| 5    | Red team và phán quyết (có phản hồi thật của bạn) | Claude Opus 5.5 high      | `out-seat5.md` |

Seat 1–4 mỗi seat viết một lượt độc lập (2–4 phút), không đọc câu trả lời của nhau. Seat 5 đọc cả 4 câu trả lời, đối chiếu với code rồi phân xử.

## Các seat đồng ý
- "Nói hoặc trỏ đều được" là hướng đúng về lâu dài. Bảng màu trên màn hình thì bị cắt khỏi bản 05/12 (seat 5).
- Hiện màu và độ dày đang chọn ngay ở con trỏ.
- Làm mượt nét vẽ tự do, và cắt phần nét bị vẽ thêm trong lúc nói "xong".
- Không làm thùng sơn, bình xịt, hút màu, di chuyển hay đổi kích thước hình.

## Phán quyết (seat 5), xét phản hồi thật của bạn
1. **Nói "chốt" làm hình lệch:** điểm đang được chốt quá muộn. Hiện nó được ước tính từ lúc Vosk trả kết quả tạm, trừ 250 ms (con số đoán, chưa đo), trong khi lệch 1° đầu là lệch khoảng 30 px. **Sửa:** chốt điểm tại lúc bắt đầu có tiếng, trừ 200 ms, dùng phép đo âm lượng mà app đã làm sẵn.
2. **Khóa con trỏ hỏng ở 3 chỗ:**
   - "giữ" khóa con trỏ ở giữa màn hình, vì vị trí con trỏ trong session không được cập nhật.
   - Pipeline không biết trạng thái khóa.
   - "thả" làm app kẹt mãi ở trạng thái re-anchor.

   **Sửa:** dùng `stepClutch` đã có test sẵn. Sau khi "thả", app chờ đầu đứng yên rồi đi tiếp từ điểm đã khóa, không nhảy. "Căn giữa" (Recentre) xóa độ lệch còn lại.
3. **Giọng nói:** giữ Vosk tiếng Việt nhưng làm chắc hơn. Thử grammar theo cụm, và tách riêng trường hợp "từ bị bỏ vì độ tin cậy thấp" với "nghe nhầm". Không chuyển sang tiếng Anh, không đổi sang model lớn hay sherpa-onnx trước 05/12 (thêm dependency, khoảng 2 ngày).
4. **Nháy mắt:** seat 5 đi ngược cả 4 seat kia: dùng **nháy dài bằng cả hai mắt (400–1200 ms) để bật/tắt khóa con trỏ**, và chỉ việc đó. Tính năng này mặc định tắt, làm sau cùng, và cắt trước tiên nếu thiếu thời gian. Không dùng nháy 3 lần: dễ nhầm với chớp tự nhiên và mỏi mắt. Khóa nhầm thì nhìn thấy ngay, không làm mất nét, nháy lại là mở.

## Các seat nói sai (seat 5 kiểm tra)
- Seat 1 và 2: "Voice-Rest là đường dự phòng không cần giọng". Sai: app không nhận cử chỉ hàm nào, nên chuyển sang Voice-Rest thì không còn lệnh nào dùng được.
- Seat 1, 2, 3: "giữ/thả tạm dừng nét vẽ". Sai: khóa không chạy.
- Seat 1: "tẩy làm hỏng undo". Sai: mỗi nét được vẽ lại từ danh sách thao tác.

## Thứ tự làm (khoảng 17.5 giờ code và 5 giờ test, chốt phạm vi trước 04/12 05:00)
1. Chốt điểm tại lúc bắt đầu có tiếng (2.5 giờ)
2. Khóa con trỏ chạy thật, có re-anchor (5 giờ)
3. Làm chắc nhận dạng giọng (2.5 giờ)
4. Sửa nét vẽ tự do: làm mượt, cắt đuôi lúc nói "xong" (2.5 giờ)
5. Đầu cọ ở con trỏ: hiện màu và độ dày (1.5 giờ)
6. Khóa bằng nháy dài, mặc định tắt (3.5 giờ)

Cắt khỏi bản 05/12: bảng màu và menu trên màn hình, cọ mới, xóa hình đang trỏ, đổi model ASR.
