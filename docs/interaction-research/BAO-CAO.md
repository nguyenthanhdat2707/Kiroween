# Nghiên cứu thiết kế tương tác cho VoiceDraw — báo cáo

| | |
|---|---|
| Ngày | 30/11/2026 |
| Trạng thái | ⏸ Chờ chủ dự án duyệt hướng tương tác (gate trên task I5, Orca run `run_d1f572f75626`) |
| Phạm vi | Chỉ nghiên cứu. Chưa sửa spec, chưa implement |
| Báo cáo gốc (tiếng Anh) | [`out/i1-lineage.md`](out/i1-lineage.md) · [`out/i2-assisted.md`](out/i2-assisted.md) · [`out/i6-transfer.md`](out/i6-transfer.md) · [`out/i3-verify.md`](out/i3-verify.md) · [`out/i4-critique.md`](out/i4-critique.md) |

**Nhãn bằng chứng:** ✅ **Đã kiểm** (đọc trong nguồn gốc) · 📄 **Theo tóm tắt / nguồn thứ cấp** · 💡 **Suy luận** · ❓ **Chưa rõ**.

## 1. Ai đã làm gì

| Bước | Agent / model | Việc | Kết quả |
|---|---|---|---|
| I1 | Claude Sonnet 5.5 medium | Dòng nghiên cứu vẽ bằng giọng, âm, mắt, đầu, switch | Đọc toàn văn 7 PDF gốc; 14 cơ chế, bảng các khó khăn người dùng gặp |
| I2 | agy Gemini Hydrogen high (tuyến Pro) | Vẽ có hỗ trợ, công cụ sáng tạo dễ tiếp cận | 16 cơ chế, 3 thiết kế kết hợp |
| I6 | agy Gemini Neon medium (tuyến API) | Chuyển giao từ game, nhạc cụ, AAC, con trỏ dễ tiếp cận | 5 ý tưởng chuyển giao tốt nhất |
| I3 | Kiro claude-haiku-5.5 | Kiểm 15 claim quan trọng | 1 xác nhận trọn, 10 một phần, 4 không kiểm được (ACM chặn, Kiro không đọc được PDF) |
| I4 | Codex gpt-6.2-sol medium | Phản biện, chọn lọc, kế hoạch thử nghiệm | Tự đọc lại PDF Harada 2009, Bilmes 2005, EyeDraw 2005: xác nhận các claim then chốt |
| Kiểm tra lần ba | Coordinator | Tải PDF gốc, đọc đúng đoạn văn | ✅ VoiceDraw 2007 §4.2.1: "the default mapping was changed … speed is based on the brush itself … and loudness controls stroke thickness" · ✅ CHI 2009: "most of the participants did well in the VoiceDraw tracing task where the brush was set to be at a fixed speed, but had difficulty with the steering task where the pointer speed was controlled by loudness" |

## 2. Kết luận chính

1. **Thiết kế hiện tại giải đúng bài toán "điều khiển con trỏ", nhưng chưa giải bài toán "vẽ".** Bằng chứng từ chính dòng nghiên cứu mà dự án hồi sinh cho thấy ba điểm cần đổi.
2. **Bỏ "to hơn thì nhanh hơn" làm mặc định.** ✅ VoiceDraw (2007) bắt đầu với độ to → tốc độ, rồi **đổi sang 4 tốc độ cố định**, còn độ to chuyển sang điều khiển **độ dày nét**. Người hoạ sĩ thấy cách này cho "cảm giác kiểm soát nghệ thuật lớn hơn". ✅ Trong nghiên cứu dài hạn CHI 2009 (n = 9, 5 người khuyết tật vận động), người dùng "làm tốt bài đồ hình khi bút đặt tốc độ cố định, nhưng gặp khó ở bài lái khi tốc độ do độ to điều khiển". Hai bài này khác nhau, nên vẫn cần thử trên chính giọng bạn (giả thuyết H3).
3. **Tách "di chuyển" khỏi "vẽ".** ✅ Người hoạ sĩ VoiceDraw bị giới hạn mỗi lần phát âm 1–2 giây vì dung tích phổi, nên nét vẽ là những đoạn ngắn. Câu than phiền được trích: "phải vẽ lại cả nét chỉ vì một lỗi ở cuối thì cực kỳ khổ". ✅ EyeDraw (vẽ bằng mắt) gặp lỗi Midas touch ("không nhấc bút được mà không để lại mực") và giải quyết bằng cách **không vẽ tự do**: đặt điểm đầu, đặt điểm cuối, rồi xác nhận hình.
4. **Hình học đến từ việc đặt điểm, không đến từ điều khiển chính xác từng pixel.** Bốn âm chỉ cho bốn hướng. Muốn có đường chéo và đường tròn sạch thì đặt hai điểm (kiểu EyeDraw) rẻ và chắc hơn nhiều so với lái liên tục. 💡
5. **Nhiều cơ chế "vẽ có hỗ trợ" hấp dẫn nhưng không đáng làm lúc này** (mục 4): nhận dạng hình khi giữ yên, tô màu vùng, đối xứng, autocomplete bằng AI.

## 3. Các cơ chế có bằng chứng

| Cơ chế | Giải quyết vấn đề gì | Nguyên lý | Bằng chứng | Nguồn |
|---|---|---|---|---|
| Tốc độ cố định, độ to → độ dày | Khó giữ độ to đều; tốc độ không đều giữa các hướng | Người dùng chọn tốc độ có sẵn; giọng chỉ lo hướng | ✅ VoiceDraw n = 1 hoạ sĩ khuyết tật; ✅ quan sát CHI 2009 n = 9 | [Harada 2007](https://faculty.washington.edu/wobbrock/pubs/assets-07.03.pdf), [Harada 2009](https://faculty.washington.edu/wobbrock/pubs/chi-09.03.pdf) |
| Âm riêng cho hạ/nhấc bút | Di chuyển mà không để lại mực | VoiceDraw dùng âm "ch" | ✅ n = 1 | Harada 2007 |
| Hoàn tác dần dọc theo nét | Lỗi ở cuối nét bắt vẽ lại cả nét | Giữ âm "lên" để xoá dần từ cuối, âm "xuống" để khôi phục | ✅ n = 1, có trích lời người dùng | Harada 2007 |
| Trộn hướng theo xác suất | 4 âm chỉ có 4 hướng | Hướng = tổng các vector của từng âm, nhân với xác suất | ✅ phương trình 1 của engine gốc | [Bilmes 2005](https://aclanthology.org/H05-1125.pdf) |
| Đặt điểm → xác nhận hình (đường thẳng, tròn) | Midas touch; tay/mắt run | Dwell đặt điểm đầu, dwell đặt điểm cuối, có thời gian huỷ | ✅ EyeDraw: 10 người không khuyết tật + 4 người bại não | [Hornof 2005](https://ix.cs.uoregon.edu/~hornof/downloads/CHI05_EyeDraw.pdf) |
| Ít công cụ, nút to và cố định, bảng màu có sẵn | Đi lại nhiều thì mỏi; ô màu nhỏ khó chọn | 8 màu × 8 sắc có sẵn; nút lớn, cách xa | 📄 Camera Canvas, n = 20 (không rõ tình trạng khuyết tật) | [Kim 2008](https://www.cs.bu.edu/faculty/betke/papers/2008-010-camera-canvas.pdf) |
| Lệnh bằng lời ("move left… stop") cho nét | Bằng chứng ngược: chậm, chạy quá, chỉ 8 góc | — | ✅ Speech Cursor chậm nhất, gây bực nhất; vẽ đường tròn 155 s, so với 49 s bằng Vocal Joystick | Harada 2006 |
| Âm thở, âm ngân (humming) | Mỏi họng khi phát âm liên tục | Âm thở ít căng hơn; humming đỡ mệt hơn huýt sáo | ✅ Igarashi 2001 (chưa có nghiên cứu chính thức); 📄 Sporka 2006 n = 4 | [Igarashi 2001](https://cs.brown.edu/~jhughes/papers/Igarashi-VAS-2001/paper.pdf) |

**Giới hạn của bằng chứng:**
- Mọi kết quả về *vẽ bằng giọng* chỉ dựa trên **một hoạ sĩ** cùng vài quan sát tại triển lãm.
- Nghiên cứu dài hạn đo tốc độ trỏ chuột, không đo chất lượng tranh.
- Con số "3 giờ so với 9 giờ" của VoiceDraw dùng mốc 9 giờ là **ước lượng**.
- Bài chép tranh mẫu còn **chậm hơn** công cụ cũ: khoảng 1 giờ so với 45 phút.

## 4. So sánh các cơ chế ứng viên

```mermaid
quadrantChart
    title Lợi ích cho người dùng so với chi phí và rủi ro
    x-axis "Chi phí/rủi ro thấp" --> "Chi phí/rủi ro cao"
    y-axis "Lợi ích thấp" --> "Lợi ích cao"
    quadrant-1 "Đáng cân nhắc sau"
    quadrant-2 "Làm ngay"
    quadrant-3 "Bỏ qua"
    quadrant-4 "Tránh"
    "Bút an toàn + Undo cả nét": [0.25, 0.9]
    "Đường thẳng/tròn 2 điểm": [0.35, 0.8]
    "Tốc độ cố định": [0.1, 0.7]
    "Bảng màu/độ dày cố định": [0.15, 0.55]
    "Làm mượt nhẹ": [0.35, 0.4]
    "Tô màu vùng": [0.55, 0.6]
    "Đối xứng gương": [0.25, 0.35]
    "Glide (trộn hướng)": [0.6, 0.55]
    "Giữ yên để nhận dạng hình": [0.6, 0.45]
    "Âm thứ 5": [0.75, 0.4]
    "AutoDraw/Sketch-RNN": [0.95, 0.3]
```

*Vị trí trên biểu đồ là đánh giá của Codex và coordinator (💡), không phải số đo.*

| Cơ chế | Kết luận | Lý do | Giờ ước lượng |
|---|---|---|---:|
| **Bút an toàn khi di chuyển + nét kết thúc sau 500 ms im lặng + Undo cả nét** | **Làm** | Sửa hai lỗi đã thấy trong prototype: nét kéo ngang canvas khi đi tới nút, và Undo chỉ xoá từng mảnh vụn | 3–4 |
| **Đường thẳng / tròn bằng 2 điểm (rubber-band)** | **Làm** | Đường chéo và đường tròn sạch từ 4 hướng; được nghỉ thở trong lúc ngắm | 3–4 |
| **Tốc độ cố định** trong Voice Studio | **Thử trước** (H3) | Bằng chứng mạnh nhất; nhưng phải so trên giọng bạn | 1 |
| **Bảng màu và độ dày có sẵn** (vài lựa chọn, nút cố định) | **Làm** | Có màu sắc mà không cần vòng màu hay menu bằng âm | 1–2 |
| Làm mượt nhẹ, giữ góc | Hoãn | Không tốn thêm thao tác, nhưng có thể làm méo góc người dùng cố ý vẽ | 2–3 |
| Tô màu vùng (flood fill) | Hoãn | Tô nhanh, nhưng outline hở là màu tràn ra ngoài, dọn còn lâu hơn vẽ | 4–6 |
| Đối xứng gương, khuôn mẫu, stamp | Hoãn | Tiết kiệm nét, nhưng chỉ hợp vài loại tranh; stamp có thể che việc người dùng không điều khiển được | 1–4 |
| Glide (trộn hướng theo xác suất) | Hoãn | Có bằng chứng từ engine gốc, nhưng với 4 âm tự chọn bất kỳ, xác suất giữa hai âm có thể không mượt; lại xung đột gate tin cậy (D-03) | 4–8 |
| Giữ yên để nhận dạng hình (kiểu OneNote) | Bỏ | Hơi thở và "giữ yên để nhận dạng" trông giống hệt nhau, dễ biến nét người dùng cố ý vẽ thành hình khác | 5–8 |
| Âm thứ 5 để hạ/nhấc bút (kiểu VoiceDraw) | Bỏ trong đợt này | Đúng với bản gốc, nhưng cần phát hiện âm ngắn, hiệu chỉnh thêm và test bấm nhầm | 6–10 |
| Lưới chia đệ quy, turtle, pitch | Bỏ | Đổi cách điều khiển đã học; pitch làm sai nhận dạng âm (✅ VoiceDraw) | 3–12 |
| AutoDraw, Sketch-RNN, ShadowDraw | Bỏ | Mất quyền tác giả; cần model nặng; kém với nét bắt đầu lệch | 25–40+ |

## 5. Hướng thiết kế tương tác đề xuất

**Ý tưởng:** *Đi thì không vẽ, vẽ thì có chủ đích.* Mặc định canvas ở chế độ **Move**. Mỗi nét bắt đầu bằng một lựa chọn rõ ràng và kết thúc khi bạn im lặng. Đường thẳng và đường tròn được tạo bằng hai điểm. Giọng chỉ lo hướng; tốc độ cố định.

```mermaid
stateDiagram-v2
    [*] --> Move
    Move --> ChonCongCu: dwell nút công cụ (khi im lặng)
    ChonCongCu --> NgamDiemDau: Freehand / Line / Circle
    NgamDiemDau --> VeTuDo: Freehand — dwell tại điểm đầu
    VeTuDo --> VeTuDo: phát âm = có mực; im lặng ngắn = dừng, bút vẫn hạ
    VeTuDo --> Move: im lặng ≥ 500 ms → nét được lưu (1 lần Undo)
    NgamDiemDau --> XemTruoc: Line/Circle — dwell tại điểm đầu
    XemTruoc --> XemTruoc: di chuyển, nghỉ thở thoải mái, thấy hình xem trước
    XemTruoc --> Move: dwell tại điểm cuối → hình được lưu
    XemTruoc --> Move: ra khỏi canvas / chọn Move → huỷ
    VeTuDo --> Move: ra khỏi canvas → kết thúc nét
```

```
 Vẽ mái nhà nghiêng bằng Line (4 âm chỉ có ↑↓←→):

   1. chọn Line          2. tới điểm A, im lặng 0,6 s     3. đi tới B (lên, phải… nghỉ thở được)     4. im lặng 0,6 s tại B
      [Line] ◔              A●                              A●- - - - - - - - ◎ (xem trước)            A●━━━━━━━━━━━━━●B  ✓ lưu
```

| Thành phần | Thiết kế | Thay cho |
|---|---|---|
| Di chuyển | 4 âm → 4 hướng, **tốc độ cố định** (nếu H3 đạt); im lặng hoặc không chắc → đứng yên | D-04 (tốc độ theo độ to) |
| Bấm nút | Dwell chỉ đếm khi im lặng; nút thường 0,6 s, Stop Mic 1,5 s đặt riêng | Giữ D-01, D-07 |
| Vẽ tự do | Mỗi nét: chọn Freehand → dwell điểm đầu → phát âm để vẽ → im lặng ≥ 500 ms để kết thúc → tự quay về Move | Thay D-08 (nút bật/tắt Draw/Move) |
| Đường thẳng, tròn | Hai điểm, có xem trước, nghỉ thở thoải mái; ra khỏi canvas thì huỷ | Mới |
| Màu, độ dày | Vài màu và 2–3 độ dày có sẵn, trên một trang nút cố định | Mới |
| Hoàn tác | Một Undo = một thao tác (một nét hoặc một hình) | Giữ ý D-08 |
| Bố cục | ≤ 5 nút hiện, vừa 1366×768 | Giữ D-06 |

**Fitts:** chuyển thành phần phụ ("phòng thí nghiệm"), chỉ giữ nếu còn thời gian (liên quan D-16).

## 6. Giả thuyết phải thử trước khi chốt

Thứ tự thử theo đề xuất của Codex. Tất cả đều chạy trên laptop demo với giọng của bạn.

| # | Giả thuyết | Cách thử | Đạt khi | Nếu trượt |
|---|---|---|---|---|
| H1 | Mic thật hoạt động | Dùng spike: chọn 4 âm thoải mái; tách bản ghi hiệu chỉnh, tinh chỉnh, chấm điểm | ≥ 85% khung có tiếng đúng âm; ≤ 20% khung bị bỏ; p95 ≤ 100 ms; 10 s im lặng không dịch chuyển | Đổi âm dễ nhầm, tinh chỉnh lại, thử bản ghi mới |
| H2 | Dừng và di chuyển an toàn | Thử luồng tương tác | 5/5 lần bấm có chủ đích thành công; 0 lần bấm nhầm khi lướt qua 5 lần; 0 mực thừa sau 3 lần di chuyển; Undo sau một hơi thở chỉ xoá đúng 1 nét | Chỉnh thời gian im lặng / dwell |
| H3 | Tốc độ cố định tốt hơn tốc độ theo độ to | Cùng một đường thẳng, đường tròn, đường tới nút; xen kẽ hai chế độ | Điểm đầu/cuối lệch ≤ 20 px; ít lần sửa hơn; không chậm hơn; bạn thấy đỡ mệt hơn | Giữ tốc độ theo độ to |
| H4 | Bức tranh demo làm được trong thời lượng video | Tập 2 lần | Xong trong khung thời gian đã định; ghi lại thời gian, số lần sửa, độ mệt | Đơn giản hoá tranh |

H1 là cổng quyết định của cả sản phẩm. Nếu H1 trượt, mọi thiết kế phía sau đều phải xem lại.

## 7. Phạm vi MVP

| Làm (P0) | Làm nếu kịp (P1) | Hoãn hoặc bỏ |
|---|---|---|
| Hiệu chỉnh 4 âm | Fitts như "phòng thí nghiệm" phụ | Tô màu vùng, đối xứng, stamp, khuôn mẫu |
| Con trỏ, tốc độ cố định (hoặc theo độ to nếu H3 trượt) | Làm mượt nhẹ | Glide, giữ yên để nhận dạng hình |
| Dwell chỉ đếm khi im lặng; Stop Mic riêng | Thêm độ dày | Âm thứ 5, pitch, lệnh bằng lời |
| Vẽ tự do từng nét + Undo theo thao tác | | AutoDraw / AI |
| Đường thẳng và đường tròn 2 điểm | | Sửa/kéo đối tượng sau khi vẽ |
| Vài màu, 2 độ dày, Export PNG | | |
| Theme Halloween AA, dòng Resurrection | | |

Codex ước khoảng **20 giờ** cho phần P0, gồm: port spike, thu âm và hiệu chỉnh 7 h; bút, dwell và lịch sử thao tác 4 h; hình học 3 h; bố cục, kiểu và export 2 h; thử mic thật và sửa lỗi 4 h. Nếu thiếu giờ thì cắt bớt độ dày trước, sau đó cắt đường tròn.

## 8. Đánh giá lại kịch bản demo

**Bí ngô:** gợi đúng chủ đề Halloween, nhưng đồ theo một đường viền có sẵn chủ yếu kiểm tra khả năng **bám đường**. Đó lại chính là việc khó nhất với 4 hướng, và không cho thấy người dùng tự quyết định điều gì. 💡

| | A. Thiệp Halloween (đề xuất) | B. Vẽ đường đi trong phòng |
|---|---|---|
| Ý nghĩa | Một tấm thiệp gửi cho ai đó: có người nhận, có lựa chọn cá nhân | Chỉ đường cho người khác: có mục đích thực tế |
| 0:00–0:35 | Nguồn gốc UW Vocal Joystick; hiệu chỉnh trực tiếp | Giống A; nêu nhu cầu chỉ đường |
| 0:35–1:30 | Đặt mặt trăng (đường tròn), mái nhà nghiêng (đường thẳng), có một lần nghỉ thở rõ ràng; khói ống khói vẽ tự do | Tường thẳng, lối đi chéo, khoanh tròn đích; đánh dấu lối vào bằng nét tự do |
| 1:30–2:20 | Undo một chi tiết đặt sai; chọn màu; thêm dấu cá nhân; xuất thiệp | Undo một ngã rẽ sai; đổi màu đoạn đúng; xuất ảnh |
| 2:20–3:00 | Thiệp đã xuất; tóm tắt số bước và số lần sửa; ghi công bản gốc; bằng chứng Kiro | Ảnh cạnh đề bài; tóm tắt; bằng chứng Kiro |

**Đề xuất: A.** Thiệp vẫn mang chủ đề Halloween (mặt trăng, ngôi nhà ma), dùng đủ cả ba kiểu nét (thẳng, tròn, tự do), có một lần sửa lỗi thật, và tạo ra một sản phẩm có người nhận. Quay bằng mic laptop thật, hiện cả âm thanh lẫn con trỏ.

## 9. Ảnh hưởng tới sổ quyết định (`docs/spec/08-quyet-dinh.md`)

| Quyết định | Đổi thế nào |
|---|---|
| D-01 dwell chỉ khi im lặng | Giữ; có thêm bằng chứng từ EyeDraw |
| D-04 tốc độ theo độ to | **Đổi:** mặc định tốc độ cố định, tuỳ kết quả H3 |
| D-05 concept C1 | Giữ hướng C1, nhưng trọng tâm chuyển từ "vẽ + Fitts" sang "vẽ có chủ đích"; Fitts thành phần phụ |
| D-08 bút nhấc sau 500 ms | **Thay** bằng mô hình nét: mặc định Move, chọn công cụ cho từng nét |
| D-09 màn Fitts | Giữ, nếu Fitts còn trong phạm vi |
| D-16 thứ tự cắt | Cập nhật: cắt Fitts trước, rồi độ dày, rồi đường tròn |
| **Mới D-18** | Mô hình nét: Move mặc định, chọn công cụ, nét kết thúc khi im lặng ≥ 500 ms |
| **Mới D-19** | Đường thẳng và đường tròn 2 điểm |
| **Mới D-20** | Bảng màu và độ dày có sẵn |
| **Mới D-21** | Kịch bản demo: thiệp Halloween thay vì bí ngô |

## 10. Bạn cần quyết

1. Duyệt **hướng tương tác** ở mục 5 ("đi thì không vẽ, vẽ thì có chủ đích")?
2. Đồng ý **chạy H1–H3 trước khi chốt spec**? H1 cần khoảng 20–30 phút của bạn với mic laptop.
3. Kịch bản demo: **A. Thiệp Halloween**, B, hay giữ bí ngô?
4. Fitts: hạ xuống làm phần phụ?

Sau khi bạn duyệt, tôi sẽ cập nhật sổ quyết định (D-04, D-08, D-16, cộng D-18 → D-21) và các file `01`, `05` của bộ spec cho người đọc. Spec Kiro chỉ được sửa ở bước G4.
