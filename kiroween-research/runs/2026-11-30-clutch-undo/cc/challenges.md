# CC challenges (~20 phút)

## C1 → CD-P: dùng `ee` để khoá là quá tải lệnh, dễ lỗi chế độ
- CD-P: "`ee` khóa tại điểm latch, rồi `ee` hoặc `oo` yêu cầu nhả". Nhưng `ee` đang là **mở menu** (final-design.md dòng 1, bảng "Công cụ"). Một âm có hai nghĩa tuỳ trạng thái = đúng loại "mode error" mà luật chung cấm.
- Sellen, Kurtenbach & Buxton 1992 (HCI 7(2), doi 10.1207/s15327051hci0702_1, ĐÃ XÁC MINH abstract qua OpenAlex): chế độ do hệ thống giữ (latching) gây lỗi chế độ nhiều hơn chế độ do người dùng giữ; phản hồi thị giác giúp nhưng kém hơn. Khoá bằng giọng là latching không tránh được → càng không nên chồng nghĩa lên âm đã có.
- Đề xuất: âm riêng cho khoá (CC: ngân `mm` miệng ngậm, không mở hàm nên không làm dịch con trỏ lúc khoá) hoặc, nếu chỉ được 3 âm, khoá qua **nút Khoá to** + auto-freeze ở mép. `oo` khi Locked = **huỷ khoá (hoàn tác khoá)**, khác với nhả-có-neo.

## C2 → CD-P: "dịch chuyển tương đối theo delta" thay vì giữ tuyệt đối + bù lệch
- Tracky Mouse README (ĐÃ XÁC MINH, raw README main): point tracking (tương đối) "can get out of sync with your head orientation over time, requiring you to recenter by pushing the cursor to the edge"; head tilt (tuyệt đối) "you never need to recenter". Tracky còn ghi "Acceleration does not apply, as movement is absolute based on head tilt".
- Chuyển sang delta = phải thêm gia tốc + xử lý trôi, bỏ công tune filter-tuning vừa xong. **Tuyệt đối + offset khi nhả khoá** cho đúng hành vi "không nhảy" mà vẫn giữ ánh xạ góc→pixel ổn định giữa hai lần khoá. Cùng kết quả cho chủ dự án, ít rủi ro hơn.
- Điểm CD cần nói rõ: kiểm tra "quay ra ngoài → Nghỉ" (`TURN_LOCK_DEG`) phải dùng **góc thô so với tâm màn hình**, không dùng góc đã bù offset; nếu không, sau vài lần khoá, nhìn thẳng màn hình có thể bị coi là "quay đi".
