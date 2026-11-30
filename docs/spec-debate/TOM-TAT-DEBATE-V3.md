# Tóm tắt debate tương tác v3 (đầu, giọng nói, khẩu hình, nháy mắt)

Thời gian: 30/11/2026, 20:10–20:40 (phân tích và red team A), 22:00–22:30 (red team B và sửa theo phản biện).
Tài liệu gốc (tiếng Anh): `INTERACTION-V3-DEBATE.md`, `redteam-v3-A.md`, `redteam-v3-B.md`, `proposal-v3.md`.

## Ai đã tham gia

| Ai | Vai trò |
|---|---|
| Claude (session điều phối) | Viết phân tích 5 góc nhìn (HCI, CV, Audio/ASR, ML local, kiến trúc), chạy spike, chọn phương án |
| agy, Gemini Neon high | Red team A: đầu, state machine, phạm vi |
| agy, Gemini Hydrogen high | Red team B: ASR, parser tiếng Việt, đơn vị, độ trễ |

Giới hạn: 5 góc nhìn do một agent viết, chỉ phần phản biện là độc lập. Nếu cần debate đầy đủ hơn, chạy lại với 5 agent độc lập.

## Quyết định

**1. Điều khiển bằng đầu**
- Giữ ánh xạ tuyệt đối và bộ lọc One Euro. Thêm lớp "đứng yên thích nghi": khi đầu gần như không cử động, con trỏ đứng im. Con trỏ di chuyển lại khi lệch quá bán kính tự học theo độ rung của camera, hoặc khi đầu quay nhanh. Chỉ đứng yên khi bộ lọc đã đuổi kịp, nên không làm con trỏ trễ thêm.
- Mô phỏng: lúc giữ yên con trỏ trôi 0 px (cũ 3.5 px). Đây là số mô phỏng, cần dữ liệu đầu thật (phím T).
- Loại: vùng chết cố định lớn (mất độ chính xác), ánh xạ tương đối có gia tốc (viết lại quá nhiều), chế độ tinh chỉnh (xung đột với ánh xạ tuyệt đối, dễ mỏi cổ; để sau 05/12).

**2. Lời nói**
- Vosk tiếng Việt chạy trong trình duyệt, chỉ cho nhận các từ của bộ lệnh, sau đó parser theo luật, rồi kiểm tra hợp lệ, rồi mới đến hệ thống lệnh của app. Không LLM, không train, không gửi dữ liệu ra ngoài.
- Loại Web Speech API (gửi audio lên Google), Whisper (chậm, yếu với tiếng Việt), LLM nhỏ (thêm 0.2–2 s mỗi lệnh mà không cần thiết với bộ lệnh đóng), EC2 (luật cấm, thêm độ trễ mạng).
- "Hình vuông bốn phân": hình vuông 4 cm, tâm tại điểm đã chốt. Thiếu kích thước thì dùng công cụ hai điểm. "cm" là cm theo bản vẽ (1 cm = 37.8 px).

**3. Nói làm lệch đầu**
- Chốt vị trí tại lúc bắt đầu từ đầu tiên, trừ 100 ms. Không đóng băng con trỏ khi đang nói.
- Không dùng nháy mắt: chớp tự nhiên 10–20 lần/phút gây kích hoạt nhầm, mỏi mắt, kém khi đeo kính.
- Nếu muốn khoá chủ động: nói "giữ" / "thả".

**4. Luật tương tác**
- Ba chế độ loại trừ nhau: Lời nói (mặc định), Âm thanh (ah/ee/oo, cần calibration), Voice-Rest.
- Ưu tiên: mất mặt hoặc ra khỏi vùng làm việc > hủy > lệnh khác. Mỗi câu nói tối đa một lệnh.
- Lệnh vẽ, màu, hoàn tác chạy khi con trỏ đang theo dõi hoặc đang giữ. Khi nghỉ hoặc mất mặt thì không chạy.

## Số đo (máy Ryzen 5 7535HS)

| Đo | Kết quả |
|---|---|
| Tốc độ Vosk (native) | nhanh hơn thời gian thực 22 lần |
| Tải model trong Chromium | 5–10 s lần đầu |
| Vosk chờ im lặng trước khi trả kết quả | 0.9–2.8 s → đã thêm đường tắt: 150 ms cho lệnh một từ, 350 ms cho lệnh dài |
| Câu nói chuyện bị biến thành lệnh | 4/10 → 0/10 sau khi siết luật parser (giọng tổng hợp, chỉ là chỉ báo) |
| Độ chính xác với giọng thật | **chưa biết**, cần bạn test (phím L) |

## Red team A — điểm chính và xử lý

| Phản biện | Xử lý |
|---|---|
| Lớp đứng yên làm khựng, nuốt cử động chậm | Đo lại: bước nhảy lúc thoát chỉ khoảng 2 px. Giữ lớp đứng yên, sửa spec R13.12 |
| Chốt vị trí sai với phụ âm vô thanh ("h" trong "hình") | Chốt theo thời điểm từ đầu tiên của ASR, không theo bộ dò nguyên âm |
| Hai kênh (âm thanh và lời nói) tranh nhau, bắn hai lệnh | Tách thành chế độ loại trừ nhau |
| "nghỉ" bằng lời thì không thoát ra được bằng lời; dwell không tồn tại | Bỏ "nghỉ"/"tiếp tục"; bỏ nhắc tới dwell |
| Các phần Ngày 2 chưa nối vào app | Đúng. Chế độ Lời nói không phụ thuộc vào chúng |
| Chế độ tinh chỉnh gây mỏi cổ | Bỏ khỏi bản 05/12 |

## Red team B — điểm chính và xử lý

| Phản biện | Xử lý |
|---|---|
| Grammar dạng túi từ khiến câu nói chuyện ra từ lệnh, độ tin cậy vô dụng | Đúng (spike xác nhận). Parser bắt cụm lệnh đầy đủ ("hình vuông", "màu đỏ"), bỏ các từ quá phổ biến, chỉ cho từ đệm quanh lệnh |
| Thời điểm chốt lệch sau Stop rồi Start; lấy vị trí cũ 5 s | Reset khi tắt; không còn trả vị trí cũ |
| "chốt" phải chờ Vosk khoảng 1 s | Đường tắt dùng kết quả tạm khi người dùng đã im |
| "một trăm rưỡi", "một trăm hai" đọc sai | Sửa thành 150 và 120 |
| Kích thước chữ nhật trùng lặp ("rộng... rộng...") | Từ chối |
| Màu không có sẵn (trắng, nâu, xám) | Bỏ khỏi bộ từ |
| ASR chạy cả khi đang nghỉ hoặc calibration | Chỉ nghe khi ở màn vẽ, đang hoạt động, chế độ Lời nói |
| cm không có thước tham chiếu | Chưa làm (để sau) |

## Còn mở
- Độ chính xác với giọng thật, câu nói chuyện thật, độ thoải mái: cần bạn test (`docs/build/OWNER-TEST-V3.md`).
- Ngưỡng của lớp đứng yên: chỉnh lại theo file ghi đầu thật.
- tasks.md chưa có task v3 (Kiro spec không ghi được, xem `tasks-v3-pending.md`).
