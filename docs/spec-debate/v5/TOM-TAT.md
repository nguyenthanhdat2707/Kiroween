# Tóm tắt debate v5: điều khiển bằng hành động, giọng nói không bắt buộc (01/12/2026)

## Nguyên tắc của bạn (ưu tiên cao nhất)
Dễ dùng nhất, dùng được nhiều tính năng nhất. Giọng nói có nhưng không phải cách duy nhất. Mọi việc làm bằng con trỏ
phải làm được bằng hành động (đầu + mặt). Đầu luôn rung nên nút phải to.

## Ai tham gia
| Seat | Góc nhìn | Agent | Kết quả |
| --- | --- | --- | --- |
| 1 | HCI và accessibility | agy Pro, Gemini Hydrogen high | `out-seat1.md` |
| 2 | Bộ cử chỉ và bố cục | Kiro, Claude Opus 5.5 | `out-seat2.md` |
| 3 | Kiến trúc và chi phí | Kiro, Claude Sonnet 5.5 | `out-seat3.md` |
| 4 | Sàng lọc | Codex medium | `out-seat4.md` |
| 5 | Red team và phán quyết | Claude Opus 5.5 high | `out-seat5.md` |

Lượt đầu của seat 5 chạy ở plan mode, ghi vào file plan thay vì stdout. Tôi chạy lại với tool chỉ đọc.
Phần tóm tắt của lượt đầu được giữ ở `out-seat5-run1-summary.md`, và nó cùng kết luận với lượt chạy lại.

## Các seat đồng ý
- **Bỏ menu tròn** (đề xuất `proposal-v4-palette-eyes.md` của tôi). Không có giọng nói thì không có cách mở menu tại
  con trỏ. Hơn nữa nút Menu là nút DOM, nháy mắt không bấm được.
- **Nháy một mắt bất kỳ là "click"** ở mọi nơi. Không phân vai mắt trái/mắt phải, không dùng nhướng mày, không dùng
  cử chỉ miệng.
- Dwell (dừng con trỏ để chọn) chỉ là đường dự phòng, không bật mặc định cho người nháy được.

## Phán quyết (seat 5)
1. **Hai hàng nút cố định**, chọn bằng nháy mắt. Vùng bấm kéo dài tới mép màn hình, vì con trỏ bị giữ trong màn hình
   nên không thể vượt quá:
   - Hàng trên, 10 nút 109×70: Căn giữa · Move · Line · Circle · Free · Rect · Hoàn tác/Hủy · Làm lại · Xuất PNG ·
     Nghỉ/Tiếp tục, rồi khoảng cách an toàn, rồi Stop.
   - Hàng dưới, 10 ô 127×70: 8 màu và 2 độ dày.
   - Khung vẽ còn 1346×528 (hiện là 608 px cao).
2. **Nháy trúng nút thì bấm nút đó**, kể cả khi đang vẽ dở. Hiện tại nháy mắt lúc đang preview luôn chốt hình.
   Nút Hoàn tác đổi thành **Hủy** khi đang vẽ dở.
3. **Vẽ tự do:** nháy nút Free, nháy trên khung để hạ bút, nháy lần nữa để nhấc bút. Con trỏ ra khỏi khung quá 300 ms
   thì nhấc bút và giữ phần đã vẽ.
4. **Khoá con trỏ: giữ nháy 3 lần.** Seat 5 đi ngược seat 1–3 (họ chọn nhắm lâu). Lý do: vẽ một tấm thiệp không cần
   bước khoá nào, còn nhắm lâu tốn khoảng 5 giờ. Để sau hạn nộp.
5. **Dwell** chỉ bật khi eye check xác nhận người dùng không nháy được một mắt: 1000 ms trên nút, 1200 ms trên khung
   khi đã chọn công cụ.
6. **Nghỉ:** nháy nút Nghỉ. Muốn tiếp tục thì nháy nút đó lần nữa, hoặc quay đi rồi quay lại.

## Lỗi seat 5 tìm ra trong code (tôi đã tự kiểm tra các điểm có đánh dấu ✓)
- ✓ Cử chỉ mắt bị bỏ qua khi app không ở trạng thái `live` (`app.ts:303`). Gợi ý "trỏ + chốt để tiếp tục" trong lúc
  Nghỉ là sai.
- ✓ Lệnh nói "nghỉ", "tiếp tục" và "fine mode" **không tồn tại**, chỉ có tên kiểu dữ liệu (`voiceIntent.ts:18`), và
  session trả lời "chưa hỗ trợ" (`session.ts:483`). Brief của tôi ghi sai điểm này.
- Nháy mắt lúc đang vẽ dở luôn chốt hình, kể cả khi nhằm vào nút Hủy (`app.ts:316–317`).
- Hoàn tác lúc đang vẽ dở xoá hình **đã vẽ xong** trước đó, không xoá bản nháp (`history.ts:77–81`).

## Những bước vẫn cần tay hoặc giọng nói sau khi làm xong
- Mở trang, bấm Start, cấp quyền camera/mic. Trình duyệt bắt buộc thao tác này, không sửa được trong app.
- Stop (cố ý, để tránh tắt nhầm).
- Khoá con trỏ với người không nháy được 3 lần (còn F9/chuột/"giữ").
- Chạy lại eye check (bằng giọng nói; người không nháy được vẫn có dwell).

## Thứ tự làm (khoảng 16.5 giờ)
1. Sửa spec: R7.3, R8.8, R9.2 và thêm task (1.5 giờ).
2. Định tuyến nháy mắt: nháy trên nút thì bấm nút, Hủy thay Hoàn tác lúc vẽ dở, nháy được nút Tiếp tục lúc Nghỉ, sửa
   câu gợi ý (2 giờ).
3. Hai hàng nút (6 giờ).
4. Nhấc bút khi ra khỏi khung (1 giờ).
5. Dwell dự phòng (4 giờ).
6. Bạn test và chỉnh số (2 giờ).

Cắt trước nếu trễ: dwell trên khung vẽ. Cắt khỏi bản 05/12: menu tròn, lưới Menu, nhắm lâu, 4 độ dày, nhướng mày, miệng,
vai trò mắt trái/phải, History bằng đầu, kích thước chính xác bằng hành động.

## Owner tests (chỉ bạn làm được)
T1 vẽ thiệp với mic tắt · T2 nháy 10 lần ở góc trái, góc phải, giữa hàng dưới, mép hàng dưới · T3 chớp mắt tự nhiên
2 phút · T4 Nghỉ/Tiếp tục · T5 Hủy, đổi màu, Hoàn tác lúc đang vẽ · T6 chế độ dwell · T7 ghi trace T-head. Chi tiết ở
`out-seat5.md`.
