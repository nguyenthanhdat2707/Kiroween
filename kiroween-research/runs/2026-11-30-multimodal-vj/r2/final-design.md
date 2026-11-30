# Vocal Joystick Web · Phán quyết R3 · 30/11/2026

1. Chọn đầu trỏ vị trí tuyệt đối, `ah` ngắn ghép với mở hàm để đặt điểm, `ee` mở menu, `oo` huỷ hoặc hoàn tác.
2. Giữ chế độ Nghỉ giọng. Cùng khẩu hình `ah` xác nhận khi khép miệng sau một lần mở có chủ ý. Hai chế độ xác nhận loại trừ nhau.
3. Build ba ngày tập trung vào Move, Line/Circle hai điểm, menu màu và cỡ, Undo và xuất một thiệp PNG.
4. Bài thử 30 phút trên laptop của chủ dự án quyết định click mặc định, độ lệch khi click và ngưỡng chống nhầm. Chấm họng lần nữa sau 60 phút.
5. GO có điều kiện. App sản phẩm chưa có mã. Cần chứng minh đường chạy dùng cả camera lẫn mic, không có lưu lượng ngoài origin và có verdict Kiro trước khi quay demo.

| Thao tác | Chế độ Có tiếng | Chế độ Nghỉ giọng / điều khiển dự phòng |
|---|---|---|
| Di chuyển | Xoay đầu để trỏ theo vị trí tuyệt đối. Move là trạng thái lúc mở app và sau mỗi hình. | Cùng con trỏ đầu. Bàn phím/chuột vận hành các điều khiển web nếu camera không dùng được. |
| Đặt điểm / xác nhận | Trỏ rồi nói `ah` nhẹ. App kiểm tra `jawOpen` đồng thời và lấy vị trí trước khởi âm. | Mở miệng nhẹ rồi khép trong cửa sổ §2. Cùng một hành động xác nhận. |
| Bắt đầu / kết thúc hình | Chọn Line hoặc Circle để chuẩn bị. Xác nhận A để xem trước. Xác nhận B để lưu một hình. Circle dùng A làm tâm, B làm bán kính. | Cùng luồng A → B. Người dùng có thể thở giữa hai điểm. |
| Công cụ | `ee` mở menu cạnh con trỏ. Chọn Move, Line hoặc Circle bằng xác nhận. | Xác nhận nút **Menu** cố định để mở cùng menu. |
| Màu | Menu → xác nhận một trong bốn màu. | Cùng menu, màu có tên hiển thị. |
| Cỡ nét | Menu → xác nhận cỡ mảnh hoặc dày. | Cùng menu, có mẫu nét. |
| Hoàn tác | `oo` khi đang rảnh xoá đúng một hình đã lưu. | Nút **Undo** khi rảnh. |
| Huỷ | `oo` đóng menu trước, hoặc bỏ hình đang xem trước. Nếu cả hai cùng mở, xử lý menu trước. | Nút **Huỷ** trong menu hoặc trên thanh công cụ khi đang xem trước. |
| Nghỉ | Quay ra ngoài vùng làm việc và giữ 1 giây. Khoá lệnh, giữ ảnh đã vẽ, bỏ phần xem trước. | Cùng cử chỉ hoặc nút **Tạm dừng**. **Dừng camera và mic** là nút riêng, dùng được bằng bàn phím/chuột. |
| Đặt lại tâm | Xác nhận **Đặt lại tâm** trong menu rồi nhìn giữa màn hình 1 giây. | Cùng nút. Khi chưa thể trỏ sau khi đổi tư thế, giữ đầu yên lúc trở về vùng nhận diện để lấy lại tâm hoặc dùng nút bằng bàn phím/chuột. |

## 1. Phán quyết tranh luận

| Bất đồng | Chốt ở R3 | Chủ dự án quyết bằng số đo |
|---|---|---|
| **`ah` có tiếng + hàm hay há miệng câm** | Chọn nhánh G của C3, thêm đường câm của C1. Ưu tiên Có tiếng khi dạy lần đầu. JawOpen câm cần chế độ riêng vì ngáp, lời nói và mở hàm làm dịch con trỏ đã được báo ở Tracky Mouse. Cổng hàm cho `ah` là giả thuyết giảm bấm nhầm do tiếng loa, chưa phải nhận dạng người nói. R3-C1, C3. | T2–T6 chọn mặc định. Câm thắng nếu Có tiếng trượt và Câm qua các cổng tương ứng. Nếu cả hai trượt, dừng phần demo hands-free và báo blocker. |
| **Tuyệt đối hay tương đối, dải pitch** | Vị trí tuyệt đối theo góc so với tâm đã hiệu chỉnh. Gain cao và dải nhỏ. Khởi đầu lệch xuống nhẹ. Bỏ tích luỹ dịch chuyển, tốc độ theo độ nghiêng và cổng bắt đầu phải đứng yên. H2 làm yếu phương án vận tốc. Li 2025 chỉ cho căn cứ định tính về góc. Issue #97 làm dải cúi trở thành tham số phải thử. R3-C1, C3–C5. | T3 so giữa/cúi/ngửa. Nếu cúi trượt, đặt camera ngang mắt, thử dải đối xứng và kiểm ngưỡng hàm theo pitch trước khi quyết định dải cuối. T6 quyết gain theo tải cổ. |
| **`ee` mở menu hay phím vòng / lệnh riêng** | `ee` mở một menu có vùng chọn lớn cạnh con trỏ và nút cố định dự phòng. Dùng một lưới đơn giản cho công cụ, màu và cỡ. Menu tròn nhiều vòng của C1/C2 tăng công vẽ UI và dễ chật ở mép. Lệnh “mục kế” có thể buộc lặp âm. Bỏ `er` khỏi v1. R3-C8, C10. | T2 chọn có bật đường tắt `ee`. T5 định lượng có cần đơn giản hoá menu hoặc giảm số lần đổi công cụ trong bài demo. |
| **Khớp bốn khẩu hình** | Dùng `jawOpen` riêng cho `ah`. `ee` và `oo` dùng mặt hiện diện cùng chuyển động môi chung. Ngưỡng riêng cho bốn âm tự dạy thiếu bằng chứng và tăng hiệu chỉnh. `oo` không được gây Undo nhầm trong bài nói. R3-C3, C8, C10. | T2/T4 chọn giữ đường tắt nào. Nếu `oo` gây hành động nhầm sau khi siết ngưỡng, chỉ để Huỷ/Undo trên giao diện. |
| **Classic điều hướng bằng nguyên âm** | Ngoài v1. H1 có khàn thật, H2 có bấm nhầm thật. Kể lịch sử bằng hình bài báo và log H1/H2 có ghi ngữ cảnh. Cần hướng khác cho người không điều khiển được đầu. R3-C1, C2, C10. | Owner test chỉ kiểm thiết kế mới. |
| **HUD theo dõi giọng và tự đổi chế độ** | Hiện giây có tiếng/phút và số lệnh giọng/phút. Cảnh báo nhẹ theo cửa sổ 2 phút. Người dùng chọn chuyển chế độ qua nút luôn thấy trên HUD, có thể kích hoạt bằng con trỏ hoặc bàn phím/chuột. Chuyển tự động có thể đổi ý nghĩa của một lần mở hàm ngay khi người dùng đang nói. Mốc 5% hay 10% đều là quy ước giao diện. R3-C1, C9, C10. | T5/T6 quyết mặc định và dải cảnh báo. Điểm họng và dấu hiệu khàn có quyền loại nhánh Có tiếng dù HUD chưa báo. |

## 2. Thiết kế v1 cho ba ngày

**Hợp nhất.** Các con số sau là giá trị khởi đầu, chưa đo trên bản ghép. R3-C9, C10.

1. **Trỏ.** Face Landmarker VIDEO, một mặt, ma trận pose + blendshape. Khởi đầu camera 640×480 ở 30 fps. Lấy tâm trung vị trong 2 giây, sau đó xác nhận dải vừa sức bằng bốn hướng. Dải thử toàn canvas là yaw ±15°, pitch ngửa +8° đến cúi −12°. Lọc One Euro với tần số cắt tối thiểu 1 Hz và `beta=0.02` trên góc tính bằng độ. Kẹp con trỏ trong vùng canvas và dock. Từ tính tối đa 24 CSS px dùng cho tâm nút đang hover và bản xem trước. Vị trí đã chốt phải nằm trong vùng hợp lệ mới được chọn. Trên canvas tự do dùng toạ độ liên tục.
2. **Căn giờ và chốt.** Giữ khoảng 1 giây lịch sử con trỏ và mặt. Quy đổi dấu thời gian âm theo vị trí mẫu worklet sang cùng đồng hồ đơn điệu với video. Ưu tiên thời điểm chụp nếu trình duyệt có, nếu thiếu dùng timestamp khung và đo độ lệch proxy. Khi phát hiện ứng viên mở âm hoặc mở hàm, chốt mẫu con trỏ tại `onset − 100 ms`. Gắn cả toạ độ và mục tiêu đang hợp lệ lúc đó. Giữ hiển thị tới khi chấp nhận hoặc loại ứng viên, tối đa thêm 100 ms sau quyết định. Bỏ ứng viên nếu thiếu mẫu lịch sử hợp lệ hoặc màn hình/chế độ/luồng đầu vào đã đổi. Log cả vị trí thô và vị trí commit. Mốc 100 ms là giả thuyết cho đầu trỏ. Nghiên cứu gaze–speech chỉ ủng hộ dùng onset làm mốc. R3-C2.
3. **Có tiếng.** Dạy ba mẫu âm, mỗi mẫu 5 lần nhẹ khoảng 250 ms. Dùng lại MFCC, classifier và gate có hysteresis. Ứng viên cần gate đóng ít nhất 300 ms trước onset. Burst từ 120 đến 400 ms, xác nhận kết thúc sau 60 ms gate đóng liên tục. Nhãn lấy theo đa số khung có tiếng với ít nhất 60% phiếu và posterior trung bình của nhãn thắng ≥0,75. Chấm nhãn sau khi burst kết thúc. Vượt 400 ms thì loại cả burst. Cần mặt hợp lệ ở onset và lúc commit, cùng chuyển động miệng trong `[onset − 200, onset + 200] ms`. `ah` dùng đỉnh `jawOpen` trên nền cá nhân. `ee`/`oo` dùng biến thiên trên nền của ít nhất một kênh `jawOpen`, `mouthStretch` hoặc `mouthPucker`. Khởi đầu ngưỡng chuyển động mỗi kênh là 25% biên độ thoải mái quan sát được của người dùng. Log lý do loại. Sau một lệnh, khoá mọi nguồn lệnh 400 ms và đòi gate đóng trước khi nhận tiếp.
4. **Nghỉ giọng.** Chế độ này vô hiệu lệnh giọng. Mic chỉ làm veto cục bộ cho lời nói. Dạy ba lần mở hàm dễ chịu, đo nền miệng đóng. Khởi đầu arm ở 50% biên độ trên nền và reset ở 25%. Mở trên ngưỡng trong 250–600 ms rồi khép về dưới reset ít nhất 100 ms mới commit. Bất kỳ âm có tiếng nào từ 300 ms trước onset tới lúc khép, mất mặt hoặc ra vùng nghỉ đều huỷ ứng viên. Khoảng mở quá 600 ms bị loại đến lần khép tiếp theo. Veto và giới hạn thời lượng giảm nguy cơ, còn ngáp ngắn hoặc lời nói lọt gate phải đo ở T4. `ah` có tiếng và câm không thể cùng phát một lệnh. HUD có vòng tiến trình và lý do từ chối. Nút Menu và Undo giữ đầy đủ đường câm.
5. **Tạm dừng và máy trạng thái.** `Move → Armed(Line/Circle) → Preview(A) → Move`. Chỉ điểm B hợp lệ tạo một mục lịch sử, rồi quay về Move. Mở menu giữ A và đóng băng preview. Xác nhận đổi màu/cỡ giữ A. Xác nhận đổi công cụ bỏ A. Nếu ra khỏi canvas, khoá đặt B và giữ A cho tới khi quay lại hoặc huỷ. Khi quay ngoài |yaw| 20° hoặc cúi quá 20° so với tâm, khoá lệnh ngay. Giữ 1 giây thì vào nghỉ và huỷ hình tạm. Mất mặt hoặc thiếu mẫu mặt mới quá 120 ms thì khoá lệnh và giữ vị trí cuối. Mất mẫu hợp lệ quá 500 ms thì vào nghỉ. Khi mặt trở lại vùng làm việc, giữ tư thế ổn định 1 giây để lấy lại tâm. Xoá lịch sử ứng viên khi đổi chế độ hoặc tạm dừng. Nút Dừng giải phóng cả hai track và audio context. HUD dùng 120 giây dữ liệu gần nhất, báo khi tốc độ >10 lệnh giọng/phút hoặc gate mở >10% thời gian hoạt động. Số giây có tiếng đo từ cổng năng lượng và có thể gồm lời nói thường. Đây là chỉ báo dùng giọng, không phải liều rung dây thanh hay ngưỡng an toàn.

**Dự phòng.** Ánh sáng yếu hoặc biên độ hàm nhỏ: báo lý do, thử camera ngang mắt rồi hiệu chỉnh lại. Nếu còn trượt, dùng điều khiển web chuẩn để vẽ và giữ chế độ rảnh tay ở trạng thái thử nghiệm. Nếu nhận âm ngắn kém, thử lại một lần bằng bộ âm dễ tách. Nếu chỉ `ee`/`oo` trượt, dùng nút trực quan cho hành động tương ứng. Nếu phòng ồn làm click có tiếng nhầm, thử Nghỉ giọng khi veto vẫn cho phép đặt điểm. Nếu ồn liên tục giữ gate mở, tạm dừng hoặc dùng điều khiển web chuẩn. Người dùng cần điều khiển được đầu và ít nhất một đường xác nhận đã đạt.

**Phạm vi ngoài v1.** Classic, steer bằng âm, rate control, dwell, pop/tặc lưỡi, đối sánh bốn khẩu hình, gán lại cử chỉ mặt, Freehand, Fitts, redo, gaze, OS pointer, backend, tài khoản và telemetry. Đề xuất sửa D-01, D-18, R8/R9/R12 và bổ sung R13/R14. Giữ D-19 hai điểm. Đề xuất giữ A khi con trỏ đi qua dock để có thể chỉnh màu, thay hành vi huỷ ngay khi ra khỏi canvas trong BAO-CAO. Spec và steering cần được cập nhật theo phân quyền trước khi build.

| Ngày | Việc và tiêu chí ra ngày |
|---|---|
| **1/12** | `vj-spec` cập nhật phạm vi trước. Dựng trang thử với DSP spike, camera tự host, CSP, cùng đồng hồ và log cục bộ. Chạy T1–T6 khi có luồng tối thiểu. Chốt mặc định sau chấm họng +60 phút. Nếu thiếu đường ghép để thử, ưu tiên làm T1–T4 trước khi thêm UI. |
| **2/12** | Nối reducer hai điểm, palette, Undo, PNG và đường click đã đạt. Test builder kiểm parity MFCC, burst quá dài không commit, đúng một lệnh trên mỗi ứng viên, không phát lệnh khi mất mặt và Undo một hình. Chạy `scripts/gate.sh <task-id>` theo task đã cập nhật. |
| **3/12** | Áp Lantern, kiểm bản tĩnh với tải nguội, làm lại bài thiệp và bằng chứng mạng. Quay một lượt thật. Mỗi tác vụ tuyên bố hoàn thành cần verdict READY và đường dẫn trong `docs/evidence/gates/`. Hạn nộp trong brief là 05:00 giờ Việt Nam ngày 05/12. R3-C10, C11. |

## 3. Bài thử chủ dự án · 30 phút chủ động

Một laptop, camera và mic thật. Dùng cùng kích thước canvas, độ sáng và bài thiệp cho hai chế độ. Vẽ một tròn và ba đoạn, đổi màu một lần, Undo một hình vẽ sai rồi vẽ lại, xuất PNG. Log cục bộ các ứng viên, lệnh, vị trí thô/chốt, điểm đích, thời lượng gate mở và lý do từ chối. Các ngưỡng là cổng của prototype, với n = 1. Chấm họng/cổ/hàm 0–10 trước khi thử. Nếu có khó chịu mới hoặc khàn, dừng nhánh đang thử và ghi trượt. Hẹn lần chấm +60 phút, mất dưới một phút, tách khỏi 30 phút chủ động.

| Phút | Bài | Đạt | Trượt dẫn tới quyết định |
|---|---|---|---|
| **0–4 · T1** | Bật mic và camera. Đo 90 giây hoạt động, rồi đóng tracker và dừng media. Giữ DevTools Network log. | Trong cửa sổ 60 giây ổn định: ≥24 kết quả camera/s, ≥98 khung âm/s, p95 suy luận video ≤25 ms và ≤3 lần khựng >50 ms. Suốt bài có **0 request ra ngoài origin được gửi**, 0 upload dữ liệu dẫn xuất, và 0 track còn chạy lúc dừng. Log CSP đếm riêng lần thử bị chặn. | CPU: MFCC sang worklet, giảm độ phân giải và xử lý khung mới nhất, đo lại cùng máy. Lưu lượng ngoài hoặc upload: chặn phát hành cho đến khi sửa và kiểm lại. |
| **4–7 · T2** | Dạy ba âm và hàm. Sau đó thử 30 lệnh trộn, 10 mỗi âm, ngoài mẫu dạy. | ≥27/30 đúng, từng âm ≥9/10. Mỗi lần đúng chỉ có một lệnh. p50 commit ≤150 ms **sau offset thật của burst**. | Đổi nhãn/mẫu âm hoặc siết cổng rồi đo bằng vết mới. Nếu `ah` vẫn trượt, nhánh Có tiếng mất điều kiện làm mặc định. Nếu đường tắt trượt, khoá riêng đường đó. |
| **7–13 · T3** | 12 click mỗi chế độ vào bia 24 CSS px: 4 giữa, 4 gần −12°, 4 gần +8°. Log cùng vết để so offset 0/100/150 ms. Thử vài lượt giữ đầu trên dấu chuẩn trong lúc mở hàm. | Mỗi chế độ ≥11/12 trúng, mỗi dải ≥3/4. Sai số commit so tâm bia trung vị ≤12 px. p95 dịch thô do ra lệnh đo trên các lượt giữ đầu ≤24 px, p95 từ vị trí ngắm trước lệnh tới điểm commit ≤10 px. | Nếu cúi trượt, thử camera ngang mắt, dải đối xứng rồi mới dùng ngưỡng hàm theo pitch. Nếu commit lệch, chọn offset nhỏ nhất đạt trên replay và kiểm lại bằng lượt mới. Nếu dịch thô vẫn >24 px, đo pose nửa trên mặt trước khi giữ nhánh bị lỗi. |
| **13–17 · T4** | Đọc to 60 giây mỗi chế độ khi canvas đang bắt lệnh, có sẵn một hình thử để lộ cả Undo nhầm. Đếm sự kiện sinh ra kể cả khi đích vô hiệu. Phát loa 30 giây có `ah` khi miệng đóng. Dùng thời gian còn lại để thở, cười, mô phỏng một lần ngáp và thử quay ra vùng nghỉ. | Trong **mỗi** lượt đọc: ≤1 click nhầm, ≤1 lệnh nhầm tổng và 0 Undo nhầm. Với loa, thở/ngáp và khi nghỉ: 0 click. | Siết pre-silence tới 500 ms và kiểm cổng hàm cho Có tiếng. Siết veto/đóng–mở cho Câm. Khoá đường tắt `oo` nếu nhầm Undo. Nhánh nào còn trượt sau lần đo lại không làm mặc định. |
| **17–29 · T5** | Làm một thiệp Nghỉ giọng, sau đó lặp bài Có tiếng trong phần thời gian còn lại, tối thiểu 10 phút thực hành Có tiếng để kết luận về nhánh này. Ghi thời gian hoàn thành đầu tiên của mỗi chế độ và điểm hàm ngay sau thiệp câm. | Mỗi chế độ hoàn thành thiệp đầu ≤90 giây, ≤1 thao tác nhầm, có PNG. Phiên Có tiếng ≤10% thời gian gate mở và ≤20 lệnh giọng/phút. | Rút số ô/lần đổi công cụ nếu vướng menu. Nếu Có tiếng vượt ngân sách, Nghỉ giọng có lợi thế nếu đã qua cổng và đạt T6. |
| **29–30 và +60 phút · T6** | Tự chấm họng, cổ, hàm ngay sau T5. Chấm lại họng sau 60 phút tính từ khi dừng. Kiểm có khàn khi nói bình thường. | Họng ≤1/10 ngay và sau 60 phút, tăng tối đa 1 điểm so với nền, không khàn. Cổ ≤2/10, hàm ≤2/10 ngay sau. | Họng ≥2 hoặc khàn: loại Có tiếng khỏi mặc định. Cổ >2: giảm dải góc và thử lại. Hàm >2: hiệu chỉnh mở nhẹ hơn và thử lại đường câm. Nếu cả hai đường đều không đạt, ghi NO-GO cho demo rảnh tay. |

Chọn **Có tiếng** khi đạt các cổng tương ứng của T1–T6. Giữ **Nghỉ giọng** khi nhánh này qua T3–T5 và mức tải chấp nhận được. T6 là phép đo tích luỹ của cả buổi. Nếu họng trượt cuối buổi, chuyển mặc định sang Nghỉ giọng chỉ sau khi nhánh này đạt một lượt vẽ riêng với điểm cổ/hàm/họng đạt cùng ngưỡng. Đo lượt đó sau khi trở về mức khó chịu ban đầu. Thiếu lần chấm +60 phút thì quyết định về họng còn mở.

## 4. Năm rủi ro và thứ tự cắt

| # | Rủi ro | Giảm thiểu / cổng |
|---|---|---|
| 1 | **App sản phẩm có 0 mã nguồn.** Chỉ có README, còn 43 subtask chưa đánh dấu ở mốc K2. Ước tính ghép thêm 26–29 giờ-agent thuộc hai phạm vi khác nhau. R3-C6. | Cắt Freehand/Fitts ngay. Dựng một lát cắt trỏ → A/B → Undo → PNG. Tái dùng MFCC spike, Lantern và mô hình hai điểm. Ưu tiên đường găng camera/CSP ngày đầu. |
| 2 | **Tranh chấp main thread.** `detectForVideo` đồng bộ. Spike cũ đã mất nhịp audio khi tranh chấp dù chưa ghép camera. R3-C7. | Chỉ xử lý khung mới, bỏ khung cũ và bỏ render UI chẩn đoán liên tục. Qua T1. Nếu trượt, chuyển MFCC vào AudioWorklet và đo lại. |
| 3 | **Telemetry MediaPipe và dữ liệu riêng tư.** Coordinator đã kiểm issue #6407. Báo cáo nêu POST định kỳ và khi đóng task trên v1.2.2; bản sẽ pin còn phải kiểm. R3-C6. | Pin bản dùng thật, tự host model và WASM, không CDN. CSP enforce `connect-src 'self' blob:` và CSP cho WASM khi cần. Ghi camera đang bật, xin quyền sau thao tác Start, dữ liệu cảm biến chỉ ở bộ nhớ cục bộ. Test chạy >60 giây và qua shutdown, kiểm request thất bại do CSP riêng với request thực ra mạng. Nếu chính sách thư viện hoặc bản chạy thực tế xung đột với cam kết riêng tư, dừng phát hành cho đến khi có adapter phù hợp. |
| 4 | **Độ đúng âm ngắn chưa đo, có thể mỏi họng.** H1 99,3% là accuracy theo khung có tiếng trong bài giữ âm. R3-C1, C7. | T2 chấm theo event ngoài mẫu dạy. T5–T6 đo tải và chọn mặc định. Có cơ chế Nghỉ giọng, không đặt ngưỡng HUD thành tuyên bố y khoa. |
| 5 | **Click lệch hoặc nhầm do hàm/pitch/nói; cổ và hàm có thể mỏi.** R3-C3–C5. | T3 đo cả dịch thô lẫn commit. T4 tách đọc to của chủ dự án và tiếng loa. Thử camera ngang mắt, dải pitch đối xứng, ngưỡng hàm theo pitch hoặc pose nửa trên mặt theo đúng lỗi đo được. T6 kiểm tải ngay sau buổi. |

**Thứ tự cắt nếu trễ.** (1) Bỏ hoạt ảnh và HUD chẩn đoán chi tiết khỏi giao diện người dùng, giữ HUD giọng và log test. (2) Giảm số preset, giữ ít nhất hai màu và hai cỡ nếu cần chứng minh menu. (3) Nếu `oo` chưa đạt hoặc thiếu giờ kiểm, chuyển Huỷ/Undo chỉ qua nút. (4) Hoãn thiết lập góc nâng cao và kiểm camera giả end-to-end, giữ replay, đặt lại tâm và bài thử camera thật. (5) Nếu mốc ngày 2 vẫn trượt, giữ **một** công cụ hai điểm, ưu tiên Circle cho thiệp, và ghi Line đã cắt. Bảo toàn đường ghép `ah` có tiếng, đường Nghỉ giọng nếu đạt, ít nhất một lệnh nguyên âm thưa, Undo, PNG, kiểm mạng, parity và verdict gate. Nếu cổng bắt buộc trượt thì thu hẹp tuyên bố demo theo kết quả thực tế.

## 5. Điểm dự báo và khác biệt khi demo

| Tiêu chí Kiroween, mỗi mục 20% | Điểm dự báo | Lý do |
|---|---:|---|
| Potential Impact | **3/5** | Một luồng tạo ảnh rảnh tay có phạm vi cụ thể. Đòi khả năng trỏ bằng đầu. Chưa thử đa dạng người dùng. |
| Technological Implementation, gồm Kiro | **2/5** | Có spike DSP và spec, app ghép còn 0 mã. Có thể lên 3 nếu chạy ổn trên máy demo, kiểm CSP và đưa verdict Kiro thật. |
| Design | **3/5** | Một động từ xác nhận, phản hồi khi bị chặn, hình hai điểm có preview. Menu và ngưỡng hàm cần T3/T5. |
| Innovation | **3/5** | Tổ hợp nguyên âm ngắn được dạy, xác nhận ghép mở hàm và workflow vẽ bằng đầu có khác biệt nhìn thấy được. Các cơ chế riêng đều có tiền lệ. Nếu mặc định câm, điểm dự báo 2/5. |
| Presentation | **4/5** | Có thể kể nguồn gốc và thao tác với một lượt vẽ thật. Điểm phụ thuộc bản quay đạt trong 90 giây. |
| **Tổng dự báo** | **15/25** | **SUY LUẬN**, có điều kiện hoàn tất lát cắt. Không phải điểm bản build hiện tại. |

| Đối thủ | Cảnh quay cho thấy khác biệt |
|---|---|
| **InteractionKit** | Holo-Board dùng cử chỉ ngón tay trên desktop. VJ chạy trong tab: đầu trỏ A, `ah` đặt điểm, thở giữa preview, rồi `ah` chốt B. R3-C8. |
| **Tokk** | Tokk kích hoạt bằng âm không lời như tặc lưỡi hoặc pop. VJ dùng ba mẫu nguyên âm tự dạy, camera cho trỏ liên tục và mở hàm làm phiếu xác nhận `ah`. Cho thấy một lần loa phát `ah` khi người dùng khép miệng, nếu T4 đạt. R3-C8. |
| **Tracky Mouse** | Tracky Mouse đã có đầu trỏ và há miệng click. VJ cho thấy click có tiếng ghép mở hàm, `ee` chuyển công cụ và hình hai điểm xuất PNG. Nghỉ giọng là đường dự phòng, có trùng cơ chế rõ ràng. R3-C3, C8. |

**Video 90 giây đề xuất.** 0–15 giây: nguồn UW/VoiceDraw và log chủ dự án. 15–30: dạy âm ngắn và hiệu chỉnh đầu. 30–65: hai điểm, khoảng thở, đổi công cụ, Undo. 65–90: chuyển Nghỉ giọng nếu nhánh đạt, xuất PNG, hiện HUD thật và verdict Kiro đã chạy. Chỉ nêu số phát âm của lượt quay hoặc số đã đo trên đúng bài test. H1 và H2 là dữ liệu prototype cũ của chủ dự án. Không gán cho người dùng UW.

## Phụ lục bằng chứng

Ngày truy cập hoặc đối chiếu **30/11/2026**. Các mục đã xác minh qua báo cáo vòng trước ghi người mở nguồn. R3 đọc hồ sơ, chưa chạy spike.

| Claim | Nhãn, nguồn và giới hạn |
|---|---|
| **R3-C1** · H1/H2 | **TRẢI NGHIỆM NGƯỜI DÙNG** · H1 99,3% trên khung có tiếng, giữ âm khoảng 43% cửa sổ, chủ dự án báo khàn sau khoảng 5 phút. H2 có 3 bấm đúng và 10 bấm nhầm ở chế độ dwell, overshoot tại 220 px/s. [Brief chung](../prompts/common-rules.md) · [Tổng hợp vòng trước](../../2026-11-30-handsfree-direction/synthesis/report.md). |
| **R3-C2** · Dòng dõi và mốc onset | **ĐÃ XÁC MINH qua C1 và R2 vòng trước** · Vocal Joystick 2005 có lệnh rời rạc bằng âm. VoiceDraw dùng nguyên âm trỏ và âm `ch` đổi trạng thái bút. Kaur kiểm đồng bộ **gaze–speech** trong bối cảnh nghiên cứu riêng. Mốc 100 ms của v1 là **GIẢ THUYẾT**. [Bilmes et al.](https://aclanthology.org/H05-1125.pdf) · [VoiceDraw, §4.2](https://course.ccs.neu.edu/isu692/readings/harada.pdf) · [Kaur et al., tóm tắt](https://digitalcommons.njit.edu/fac_pubs/14266) · [C1](../c1/findings.md). |
| **R3-C3** · Lỗi mở hàm ngoài lab | **ĐÃ XÁC MINH qua C2 R2 và C3 R2** · Tracky Mouse báo click làm dịch trỏ, nghiêng xuống khó nhận, ngáp có thể click. Suy rộng từ phương pháp theo dõi 2D của Tracky Mouse sang pose MediaPipe là **GIẢ THUYẾT**. [Tracky Mouse README](https://github.com/1j01/tracky-mouse#readme) · [#34](https://github.com/1j01/tracky-mouse/issues/34) · [#73](https://github.com/1j01/tracky-mouse/issues/73) · [#97](https://github.com/1j01/tracky-mouse/issues/97) · [#106](https://github.com/1j01/tracky-mouse/issues/106) · [C2 R2](../c2/round2.md). |
| **R3-C4** · Góc cổ và dải tuỳ chỉnh | **ĐÃ XÁC MINH một phần qua C3** · Li và cộng sự nghiên cứu giữ đầu trong VR, không suy ngưỡng cho webcam. **TRẢI NGHIỆM NGƯỜI DÙNG** · maintainer Tracky Mouse cần đổi dải vì hạn chế cổ. [Li et al.](https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2025.1682866/full) · [Tracky Mouse #103](https://github.com/1j01/tracky-mouse/issues/103) · [C3](../c3/findings.md) · [K3](../k3/findings.md). |
| **R3-C5** · Mỏi khi dùng con trỏ đầu | **ĐÃ XÁC MINH qua K3** · mỏi 2,67/5, n = 12, CameraMouse trong trò Snake. Đây là ngữ cảnh khác v1. [Bài York, §6.2](https://www.yorku.ca/mack/hcii2020a.html) · [K3](../k3/findings.md). |
| **R3-C6** · Repo, spec và telemetry | **ĐÃ XÁC MINH** · R3 liệt kê `apps/` và `packages/`, chỉ thấy hai README. K2 đếm task và đối chiếu D-18/D-19. ToS xác nhận có số liệu sử dụng. Coordinator mở #6407. Nội dung issue là báo cáo bên ngoài về v1.2.2. **CHƯA RÕ** với bản build cuối. [Log coordinator](../coordinator/execution-log.md) · [K2](../k2/findings.md) · [MediaPipe ToS](https://developers.google.com/edge/mediapipe/legal/tos) · [Issue #6407](https://github.com/google-ai-edge/mediapipe/issues/6407). |
| **R3-C7** · Trình duyệt và hiệu năng | **ĐÃ XÁC MINH qua K1/K3** · API web có ma trận, blendshapes và suy luận video đồng bộ. Khoảng 18,8 MB là phép cộng tài sản của K1, trước khi đo bản build. Spike âm trong Chromium headless thấy 93,8 khung/s và 57 khựng >25 ms trong lượt tranh chấp, chưa có MediaPipe. [Docs Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js) · [One Euro](https://gery.casiez.net/1euro/) · [K1](../k1/findings.md). |
| **R3-C8** · Đối thủ | **ĐÃ XÁC MINH qua G1/K3** · Kiểm các tính năng có trong nguồn đã mở. **CHƯA RÕ** độ phủ toàn gallery Kiroween. [InteractionKit](https://devpost.com/software/kiro-interactionkit) · [Tokk](https://devpost.com/software/tokk) · [Tracky Mouse](https://github.com/1j01/tracky-mouse#readme) · [G1](../g1/findings.md). |
| **R3-C9** · Ngân sách giọng | **SUY LUẬN** · Ngưỡng HUD và cổng thoải mái phục vụ thử nghiệm prototype. Chưa có số đo mỏi từ burst lặp trên chủ dự án. [C3 R2](../c3/round2.md) · [K1](../k1/findings.md). |
| **R3-C10** · Ánh xạ và giá trị khởi đầu | **SUY LUẬN / GIẢ THUYẾT** · Tổng hợp tranh luận, ngưỡng ban đầu, lịch build, điểm và bài test ở báo cáo này. C2 đếm tay công sức trên thiệp có Polyline, v1 dùng bài thiệp khác. [C1 R2](../c1/round2.md) · [C2](../c2/findings.md) · [C2 R2](../c2/round2.md) · [C3 R2](../c3/round2.md). |
| **R3-C11** · Tiêu chí và hạn nộp | **ĐÃ XÁC MINH qua R2 vòng trước** · Nguồn thể lệ mục 1, 4, 6 theo R2 và hạn từ brief hiện hành. [Thể lệ Kiroween](https://kiroween.devpost.com/rules) · [Quyết định vòng trước](../../2026-11-30-handsfree-direction/r2/decision.md). |

### Failures và phần chưa kiểm

- Chưa chạy build, spike, bài thử camera/mic hoặc gate sản phẩm. Mọi kết quả T1–T6 đang chờ đo. Chưa kiểm telemetry của đúng phiên bản sẽ dùng.
- K3 không đọc lại được kết quả định lượng Li 2025 hoặc mốc 17 phút của Titze. Không dùng các mốc ấy để kết luận về ngưỡng an toàn. Số 0,65 bits/s trong vòng cũ cũng không được dùng.
- Chưa có dữ liệu hiệu năng hàm theo ánh sáng, kính hoặc râu, trường hợp hạn chế điều khiển đầu và tải hàm lặp dài. Chưa kiểm toàn bộ gallery.
- `rg --files` bị wrapper chuyển sang grep trong lần liệt kê app. Đã kiểm lại bằng `/usr/bin/find`. Không thấy prompt injection trong các đầu vào đã đọc.
