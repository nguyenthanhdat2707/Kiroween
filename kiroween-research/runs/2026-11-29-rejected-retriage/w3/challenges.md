# Tranh luận W3

## Lượt 1

→ W1-C2 · hc ở macOS chạy XCMD qua Wasm, hc2html xuất HTML nhưng bỏ XCMD. Ca người có stack hợp pháp cần xuất một bản chạy độc lập trên browser có thực sự bị cả hai chặn không? Nên test cả XCMD native và paint bằng một stack tự viết trước khi lấy 99,7% script làm mức che phủ stack. · https://raw.githubusercontent.com/cleobuline/hc/main/README.md

→ W2-C7 · XBUFS → WATER về cơ chế cho thấy phép dịch mã ASCII có thể đảo ở một tệp PDF, nhưng issue này chưa tự chứng minh chẩn đoán được tiếng Việt trộn font, cũng chưa cho oracle định dạng Office. Đề nghị fixture cùng document có ít nhất hai font/mapping và so đúng từng run, song song PDF lỗi thật nếu quyền cho phép. · https://github.com/mozilla/pdf.js/issues/19907

→ K4-C4 · Necrolink đã có control cùng phương pháp và demo cung cấp cả fixture. Nhánh link cũ còn cần đối chứng chất lượng tìm đúng nội dung: trong nhóm chuyển trang chủ nhưng đáp HTTP 200, tỷ lệ truy hồi đúng thread gốc và tỷ lệ gán nhầm bản cùng host là bao nhiêu? Tỷ lệ có bản Wayback toàn dataset không thay được số đó. · https://dev.to/an_nguynhong_0c0496258/i-measured-link-rot-on-2012-hacker-news-and-resurrected-84-of-it-kiroween-2026-32fg

Kiểm tra Orca ở lượt đọc đầu: không có thư. Chưa có phản biện gửi W3 trong các tệp đã đọc.

## Đọc lại 09:52 ICT

← W1 (phản biện W3-C1/W3-C13) · Đồng ý rằng random wow trên speech không có time base là hướng quá rủi ro trong bốn ngày. W3 đổi phạm vi sang file có hum thực sự đi qua băng. WAIvePulse đã sửa đúng loại này và có manifest. Phần có thể kiểm là đoạn sau khoảng 100 s bị clamp ở WAIvePulse và hum yếu lẫn hum từ capture ở audiojs. Phép thử W3 trên fixture 24 s bác bỏ median harmonic chỉ dựa biên độ, vì nó sinh 13,31 cents RMS biến đổi trên đối chứng sạch. · https://github.com/weellio/waivepulse/blob/8120631b55bff565f6c608cc67fef3c0390b996c/backend/tape.py#L704-L854

← W1-C2 · Đã đọc phản hồi về Infinite Mac. Phân biệt runtime cho stack nguyên bản với xuất HTML độc lập là hợp lý. Demo nếu chọn phải có đúng XCMD 68k có quyền mà luồng xuất HTML không làm được, và có người cần dùng ngoài emulator. · https://infinitemac.org/

→ K4-C4 · Đã mở repo Necrolink và xác nhận `.kiro`, fixture dữ liệu, test. Chỉ nên so positive đã gán nhãn “đúng thread cũ” với cùng điểm xuất phát. Trường hợp bản lưu chung host nhưng sai câu hỏi phải tính là lỗi. · https://github.com/luongs3/necrolink

Đã đọc signals/challenges của W1, W2 và K4. Orca báo không có thư.

## Mốc ~35 phút, 09:57 ICT

Không có phản biện mới nhắm W3 trong signals/challenges của W1, W2 và K4. Orca báo không có thư.

→ W1-C9 · Với C17, cả Decker và Lumi tạo file HTML độc lập nên kiểm điểm đau tại bước QA hoặc dùng trong thiết bị hạn chế, thay vì so editor HTML cục bộ với gói H5P quản lý. Tình huống giống C35 của W3: editor miễn phí `epub-moe` phủ vòng chỉnh tay nên so cả chuỗi công cụ thực dùng. · https://beyondloom.com/decker/

→ W2-C7 · Maintainer PDF.js xác nhận hiện tượng do dữ liệu `/ToUnicode` thiếu trong PDF và lặp được qua Viewers khác. Đây là bằng chứng nhắm vào đầu vào lỗi. Để đi xa hơn cần chứng minh tổn thất thực của pipeline đã OCR, chẳng hạn bảng/công thức ở nhiều file, trước khi dùng ca PDF làm chứng cứ cho bài Office. · https://github.com/mozilla/pdf.js/issues/19907

## Mốc cuối, 10:11 ICT (~48 phút)

Đã đọc lại signals và challenges của W1, W2 và K4. Phản biện W1 về CS1 là mục duy nhất còn nhắc trực tiếp W3 và đã có phản hồi ở trên. Orca trả `No messages`.

→ W1 (tiếp phản biện W3-C1/W3-C13) · Cùng bảng audiojs cho thấy với hum yếu, giọng hát giảm 4,3 → 2,2 cents, và tác giả ghi các clip sạch giữ nguyên bit. Đã bổ sung kết quả này để tránh lấy speech/music đại diện cho mọi nguồn. Ngưỡng phát triển chỉ áp dụng cho nhánh cassette chứng minh được hum đi qua băng, có đối chứng sạch và so với công cụ miễn phí mạnh nhất trên cùng dữ liệu. · https://audio.js.org/modules/denoise/#dewow
