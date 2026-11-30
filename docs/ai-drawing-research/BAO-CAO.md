# Luồng nghiên cứu AI-assisted Drawing — kết luận

|                         |                                                                                                                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ngày                    | 30/11/2026                                                                                                                                                                          |
| Trạng thái              | Xong. Luồng độc lập, không chặn dự án chính, không sửa spec hay code                                                                                                                |
| Báo cáo gốc (tiếng Anh) | [`out/a1-landscape.md`](out/a1-landscape.md) (Claude) · [`out/a2-feasibility.md`](out/a2-feasibility.md) (agy tuyến API) · [`out/a3-critique.md`](out/a3-critique.md) (Kiro sonnet) |

## Kết luận: **không tích hợp ngôn ngữ tự nhiên trước 05/12**

| Việc | Mô hình đã duyệt | Thêm NL | Lợi ích ròng |
|---|---|---|---|
| Chọn công cụ, màu | Dwell trên nút cố định | Dwell vào chế độ nghe → nói → xác nhận | Không: vẫn phải dwell, thêm lỗi nhận dạng |
| Đường thẳng, tròn | 2 điểm (D-19) | "vẽ tròn ở đây" | Không |
| Cung tròn | Chưa có | "cung ở đây" | **Có**, nhưng một công cụ dwell "Arc" cũng làm được |
| Sửa vật thể ("tô cam cái này", "xoá cái kia") | Chưa có | Động từ + vật thể đang chọn | **Lớn nhất**, nhưng cần mô hình vật thể chọn được — dự án chưa có |
| Di chuyển bằng lời ("trái… dừng") | Vocal Joystick | — | **Âm**: vẽ đường tròn 155 s so với 49 s (✅ Harada 2006) |

**Lý do không làm bây giờ:**
1. P0 khoảng 20 giờ; H1 chưa đo. Nếu H1 trượt, mọi thứ phải xem lại.
2. Thiệp Halloween đã đủ với vẽ tự do, thẳng, tròn, màu, Undo.
3. Chưa có nghiên cứu nào về kết hợp lệnh nói + con trỏ bằng âm không lời (❓).
4. Rủi ro quyền riêng tư: Web Speech mặc định có thể gửi âm thanh lên server (✅ MDN: chỉ `processLocally = true` mới buộc chạy cục bộ); Playwright không thấy được lưu lượng nội bộ của trình duyệt.
5. Tranh chấp mic: lời nói cũng là nguyên âm → con trỏ chạy theo khi người dùng ra lệnh.

**Bằng chứng trực tiếp duy nhất:** Aziz et al. 2021 (ICMI), ✅ đọc toàn văn: 6 người khuyết tật vận động, SUS 85,4, ~1 lần đặt vật thể mỗi phút, lỗi nhận dạng 6,9%; người tham gia không bị rối loạn phát âm.

**Nếu chủ dự án vẫn muốn một lát cắt nhỏ:** thanh lệnh gõ chữ sau `?helper=1`, ngữ pháp ≤ 8 động từ, không ASR, không dependency — chỉ bắt đầu khi P0 READY, H1 đạt và còn ≥ 10 giờ; không đưa vào video như thao tác của người dùng.

## Lộ trình sau hackathon
1. Vật thể chọn được (danh sách `DrawOp`, chọn bằng dwell, đổi màu/di chuyển/xoá bằng nút).
2. Công cụ Arc và thư viện stamp bằng dwell.
3. Ngữ pháp gõ (~30 từ) có xem trước, xác nhận, Undo.
4. Lệnh nói chỉ với `processLocally = true`, không fallback lên server; đóng băng con trỏ khi nghe.
5. Thử với người dùng thật, gồm người có rối loạn phát âm.
